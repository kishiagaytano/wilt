"""Shared pieces for ML-07 onward: page-month totals, position-expected CTR and the frozen baseline.

One row = one page in one calendar month.
"""
import os

import duckdb
import numpy as np
import pandas as pd

REL = "hf://datasets/FlyRank/internship-warehouse"
KEY = ["client_hash_id", "content_hash_id"]
FLOOR = 1000   # a page needs this many impressions in the feature month to enter the queue
K = 1000       # impressions' worth of weight given to the position's expected rate
EDGES = [-np.inf, 2.5, 3.5, 5.5, 7.5, 10.5, 15.5, 20.5, 30.5, 50.5, np.inf]
BANDS = ["1-2", "3", "4-5", "6-7", "8-10", "11-15", "16-20", "21-30", "31-50", "51+"]


def connect():
    from huggingface_hub import get_token   # env var, Colab Secret or `hf auth login`
    token = get_token()
    if not token:
        raise RuntimeError("Sign in with `hf auth login`, or set HF_TOKEN as an environment variable or Colab Secret.")
    con = duckdb.connect()
    con.execute("SET enable_progress_bar = false")
    con.execute(f"CREATE OR REPLACE SECRET hf (TYPE huggingface, TOKEN '{token}')")
    return con


def load_month(month, cache, rel=REL, con=None):
    """Totals per page for one month (YYYY-MM). Scans the release once, then reads the local cache."""
    path = os.path.join(cache, f"page_month_{month}.parquet").replace("\\", "/")
    if not os.path.exists(path):
        con = con or connect()
        con.execute(f"""
            COPY (
                WITH m AS (
                    SELECT client_hash_id, content_hash_id,
                           SUM(gsc_impressions) AS impressions,
                           SUM(gsc_clicks)      AS clicks,
                           -- sum_position counts from zero, so the average position needs + 1
                           1 + SUM(gsc_sum_position) / SUM(gsc_impressions)   AS position,
                           COUNT(*) FILTER (WHERE gsc_impressions > 0)        AS days,
                           MAX(gsc_impressions) / SUM(gsc_impressions)        AS peak_day_share
                    FROM read_parquet('{rel}/fact_content_daily_performance/month={month}/*.parquet')
                    WHERE gsc_data_available IS TRUE
                    GROUP BY 1, 2
                    HAVING SUM(gsc_impressions) > 0
                )
                SELECT m.*, d.content_type, d.content_created_date
                FROM m JOIN read_parquet('{rel}/dim_content.parquet') d USING (client_hash_id, content_hash_id)
                WHERE d.is_deleted IS NOT TRUE
                ORDER BY 1, 2
            ) TO '{path}' (FORMAT parquet)""")
    return duckdb.connect().sql(f"SELECT * FROM '{path}'").df()


def band(position):
    return pd.cut(position, EDGES, labels=BANDS)


def expected_table(pages):
    """Clicks divided by impressions, pooled over every page in a position band."""
    g = pages.groupby(band(pages["position"]), observed=False)[["clicks", "impressions"]].sum()
    return g["clicks"] / g["impressions"].replace(0, np.nan)


def expected_ctr(pages, table):
    return band(pages["position"]).map(table).astype(float)


def baseline_score(pages, table):
    """The frozen ML-07 rule: missed clicks against the page's position, discounted when evidence is thin."""
    p = pages.copy()
    p["expected_ctr"] = expected_ctr(p, table)
    p["ctr"] = p["clicks"] / p["impressions"]
    p["shrunk_ctr"] = (p["clicks"] + K * p["expected_ctr"]) / (p["impressions"] + K)
    p["score"] = p["impressions"] * (p["expected_ctr"] - p["shrunk_ctr"])
    return p


FEATURES = ["log_impressions", "log_expected_clicks", "log_clicks", "log_missed", "ctr_ratio", "position",
            "days", "peak_day_share", "age_days", "log_impressions_prev", "ctr_ratio_prev", "had_prev",
            "client_ctr_ratio"]


def model_frame(before, now, after, month):
    """One row per eligible page in `month`: features up to that month, outcome from the month after.

    `before`, `now` and `after` are the page totals of three consecutive months.
    """
    pages = now[now["impressions"] >= FLOOR]
    p = baseline_score(pages, expected_table(pages)).reset_index(drop=True)
    expected = p["impressions"] * p["expected_ctr"]

    p["log_impressions"] = np.log1p(p["impressions"])
    p["log_expected_clicks"] = np.log1p(expected)
    p["log_clicks"] = np.log1p(p["clicks"])
    p["log_missed"] = np.log1p(p["score"].clip(lower=0))
    p["ctr_ratio"] = (p["clicks"] + 1) / (expected + 1)
    first_day = pd.Timestamp(f"{month}-01")
    created = pd.to_datetime(p["content_created_date"]).dt.tz_localize(None)
    p["age_days"] = (first_day + pd.offsets.MonthEnd(0) - created).dt.days

    # the month before, for pages that already had search data then
    b = before[KEY + ["impressions", "clicks", "position"]].copy()
    b_expected = b["impressions"] * expected_ctr(b, expected_table(before[before["impressions"] >= FLOOR]))
    b["log_impressions_prev"] = np.log1p(b["impressions"])
    b["ctr_ratio_prev"] = (b["clicks"] + 1) / (b_expected + 1)
    p = p.merge(b[KEY + ["log_impressions_prev", "ctr_ratio_prev"]], on=KEY, how="left")
    p["had_prev"] = p["log_impressions_prev"].notna().astype(int)
    p["log_impressions_prev"] = p["log_impressions_prev"].fillna(0)
    p["ctr_ratio_prev"] = p["ctr_ratio_prev"].fillna(1)

    # how the client's other pages do against expectation in the same month
    totals = p.assign(e=expected).groupby("client_hash_id")[["clicks", "e"]].transform("sum")
    p["client_ctr_ratio"] = (totals["clicks"] - p["clicks"] + 10) / (totals["e"] - expected + 10)

    # outcome: clicks missed in the next month, zero when the page is at or above expectation
    a = after[KEY + ["impressions", "clicks", "position"]].copy()
    a_expected = expected_ctr(a, expected_table(after[after["impressions"] >= FLOOR]))
    a["missed_next"] = (a["impressions"] * a_expected - a["clicks"]).clip(lower=0)
    p = p.merge(a[KEY + ["missed_next"]], on=KEY, how="left")
    p["missed_next"] = p["missed_next"].fillna(0)
    p["below_next"] = (p["missed_next"] > 0).astype(int)
    p["month"] = month
    return p


def logistic_score(train, test):
    """The model chosen in ML-08: chance of staying below expectation, times this month's missed clicks."""
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    m = make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)).fit(train[FEATURES], train["below_next"])
    return m.predict_proba(test[FEATURES])[:, 1] * test["score"].clip(lower=0)


def unseen_client_score(train, test, seed=None):
    """Score each page with a model that never saw its client. A seed shuffles the client groups."""
    clients = np.array(sorted(test["client_hash_id"].unique()))
    if seed is not None:
        clients = np.random.default_rng(seed).permutation(clients)
    out = pd.Series(np.nan, index=test.index)
    for held in np.array_split(clients, 5):
        fold = test[test["client_hash_id"].isin(held)]
        out.loc[fold.index] = logistic_score(train[~train["client_hash_id"].isin(held)], fold)
    return out


def flat_cutoff_score(pages):
    """The simple alternative: CTR under 0.5% at positions 1-20, ordered by impressions."""
    return ((pages["position"] <= 20) & (pages["ctr"] < 0.005)) * pages["impressions"]


def pick_top(pages, score, k=50, per_client=None):
    """Index of the top k pages, with at most `per_client` pages from one client."""
    order = score.sort_values(ascending=False, kind="stable").index
    if per_client:
        rank_in_client = pages.loc[order].groupby("client_hash_id").cumcount()
        order = order[(rank_in_client < per_client).to_numpy()]
    return order[:k]


def evaluate(pages, picked):
    return {"share_%": 100 * pages.loc[picked, "missed_next"].sum() / pages["missed_next"].sum(),
            "precision_%": 100 * pages.loc[picked, "below_next"].mean(),
            "clients": int(pages.loc[picked, "client_hash_id"].nunique())}


ODD_CTR = 0.10   # pages above this click rate are left out of the expected rates (added after the June test)
ACTIONS = {
    "steady_shortfall": "review_title_and_snippet",
    "almost_no_clicks": "check_search_results_page_first",
    "deep_position": "review_content_and_ranking_first",
    "new_page": "review_title_and_snippet",
    "one_day_spike": "wait_one_more_month",
}


def reason_codes(pages):
    """Why a page is in the queue, in the order an editor should rule things out. Does not change the ranking."""
    ratio = pages["ctr"] / pages["expected_ctr"]
    codes = np.select([pages["peak_day_share"] >= 0.25, pages["age_days"] < 60, ratio < 0.10, pages["position"] > 20],
                      ["one_day_spike", "new_page", "almost_no_clicks", "deep_position"], "steady_shortfall")
    return pd.Series(codes, index=pages.index)


def working_queue(month_pages, month, k=50, per_client=10):
    """The queue an editor would get for one month: the ML-07 rule, checked rates, a client limit and reason codes."""
    pages = month_pages[month_pages["impressions"] >= FLOOR]
    normal = pages[pages["clicks"] / pages["impressions"] <= ODD_CTR]
    q = baseline_score(pages, expected_table(normal))
    created = pd.to_datetime(q["content_created_date"]).dt.tz_localize(None)
    q["age_days"] = (pd.Timestamp(f"{month}-01") + pd.offsets.MonthEnd(0) - created).dt.days
    q = q.loc[pick_top(q, q["score"], k, per_client)].copy()
    q["reason_code"] = reason_codes(q)
    q["action"] = q["reason_code"].map(ACTIONS)
    q.insert(0, "rank", range(1, len(q) + 1))
    return q
