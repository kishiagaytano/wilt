"""The sealed June 2026 test. Run once.

Fixed before any June row was read:
- Pages: at least 1,000 impressions in May 2026, search data available, not deleted.
- Outcome: clicks missed in June 2026, zero for pages at or above expectation.
- Main ranking: the ML-07 rule, top 50, no limit per client.
- Main metric: share of June's missed clicks held by the top 50. Second metric: precision@50, beside the base rate.
- Compared with: the flat CTR cutoff, impressions only, the ML-08 model on unseen clients (trained on pages
  from November 2025 to April 2026), and the rule with at most 10 pages per client.
- The rule holds up if its share beats the flat CTR cutoff and its precision beats the base rate.

The script stops if the results file already exists, so June cannot be scored again by accident.
"""
import json
import os
import sys

import numpy as np
import pandas as pd

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, "work/scripts")
import page_months as pm  # noqa: E402

OUT = "work/outputs/sealed_june_metrics.json"
MONTHS = ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]
K, CAP, SEED = 50, 10, 42

if os.path.exists(OUT):
    raise SystemExit(f"{OUT} already exists. June was scored once and stays that way.")

raw = {m: pm.load_month(m, "work/outputs") for m in MONTHS}
frames = {MONTHS[i]: pm.model_frame(raw[MONTHS[i - 1]], raw[MONTHS[i]], raw[MONTHS[i + 1]], MONTHS[i])
          for i in range(1, len(MONTHS) - 1)}
test = frames.pop("2026-05")
train = pd.concat(frames.values(), ignore_index=True)

flat = pm.flat_cutoff_score(test)
model = pm.unseen_client_score(train, test)
picks = {
    "ML-07 rule": pm.pick_top(test, test["score"], K),
    "flat CTR cutoff": pm.pick_top(test, flat, K),
    "impressions only": pm.pick_top(test, test["impressions"], K),
    "ML-08 model": pm.pick_top(test, model, K),
    "ML-07 rule, at most 10 per client": pm.pick_top(test, test["score"], K, CAP),
}
results = {name: {k: round(float(v), 2) for k, v in pm.evaluate(test, idx).items()} for name, idx in picks.items()}
results["best possible"] = {"share_%": round(100 * test["missed_next"].nlargest(K).sum() / test["missed_next"].sum(), 2)}

# how much each gap moves when clients are resampled
data = pd.DataFrame({"c": test["client_hash_id"], "y": test["missed_next"], "rule": test["score"], "flat": flat, "model": model})
groups = [g[["y", "rule", "flat", "model"]].to_numpy() for _, g in data.groupby("c")]
rng = np.random.default_rng(SEED)
draws = {"rule minus flat": [], "model minus rule": []}
for _ in range(500):
    d = np.concatenate([groups[i] for i in rng.integers(0, len(groups), len(groups))])
    share = [100 * d[np.argsort(-d[:, j], kind="stable")[:K], 0].sum() / d[:, 0].sum() for j in (1, 2, 3)]
    draws["rule minus flat"].append(share[0] - share[1])
    draws["model minus rule"].append(share[2] - share[0])

report = {
    "feature_month": "2026-05", "outcome_month": "2026-06", "k": K,
    "pages": len(test), "clients": int(test["client_hash_id"].nunique()),
    "base_rate_%": round(100 * float(test["below_next"].mean()), 1),
    "results": results,
    "gap_95_interval_points": {k: [round(float(x), 2) for x in np.percentile(v, [2.5, 97.5])] for k, v in draws.items()},
    "rule_held_up": bool(results["ML-07 rule"]["share_%"] > results["flat CTR cutoff"]["share_%"]
                         and results["ML-07 rule"]["precision_%"] > 100 * test["below_next"].mean()),
}
with open(OUT, "w") as f:
    json.dump(report, f, indent=2)
print(json.dumps(report, indent=2))
