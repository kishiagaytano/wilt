# Capstone Report: CTR opportunity scoring

- **Author:** Kishia Gaytano
- **Lane:** CTR / Engagement Opportunity Scoring
- **Repo:** https://github.com/kishiagaytano/wilt
- **Paper:** https://kishiagaytano.github.io/wilt/
- **Date:** December 2026

## 0. Abstract

An editor with thousands of web pages can review only a few dozen each month, so which should come first? I used nine months of search data from the FlyRank ML internship, covering 69,201 pages from 49 clients. A simple rule ranks pages by the clicks they miss compared with others at a similar search position, and I tested it against a flat click-rate cutoff and four machine learning models. Over six monthly tests, the rule's top 50 pages held an average of 3.61% of the next month's missed clicks, against 2.96% for the cutoff, and the best model only tied it. The result is a monthly worklist that helps an editor choose where to look, not proof that editing those pages will bring clicks back.

## 1. Problem framing

- **Decision:** which 50 pages an editor reviews this month.
- **Unit:** one page in one calendar month, with at least 1,000 impressions.
- **Output:** a ranked list with a reason and a suggested action for each page.
- **Cost of a wrong call:** a bad pick wastes scarce editor time. A missed page stays unfixed and nobody notices. The first is more costly, so accuracy at the top of the list matters most.
- **Why data helps:** a "click rate under 0.5%" filter flags 63% to 77% of eligible pages, which gives no order to work in.

## 2. Data safety

- **Used:** `fact_content_daily_performance` and `dim_content`, October 2025 to June 2026.
- **Left out:** the 90-day query table, because its window overlaps the later months. Product flags such as health scores and trend fields, because they may be derived from the outcome. Pages marked as deleted.
- **IDs:** used only to group and join, never as features.
- **Leak check:** adding the answer on purpose raised AUC from 0.797 to 0.999, so a leak would show.
- **Public safety:** no client names, page addresses or search queries appear in `work/` or in the paper.

## 3. Baseline

Pages are grouped into ten position bands. A page's expected clicks are its impressions times the band's click rate. The score is expected minus actual clicks, shrunk for pages with few impressions.

It is compared on the same pages and outcome with a flat cutoff: click rate under 0.5% at positions 1 to 20, sorted by impressions. Over six months:

| Top 50 chosen by | Share of next month's missed clicks | Still below expectation |
|---|---|---|
| The rule | 3.61% | 95% |
| Flat cutoff | 2.96% | 76% |
| Impressions only | 2.35% | 54% |
| Best possible | 6.25% | |
| All pages (base rate) | | 65% |

## 4. Model / analysis

**Target:** clicks missed next month, which is expected minus actual clicks, set to zero for pages at or above expectation.

**Models:** logistic regression (its probability times the current shortfall), ridge regression, random forest and gradient boosting.

**Features:** `log_impressions`, `log_expected_clicks`, `log_clicks`, `log_missed`, `ctr_ratio`, `position`, `days`, `peak_day_share`, `age_days`, `log_impressions_prev`, `ctr_ratio_prev`, `had_prev`, `client_ctr_ratio`.

## 5. Evaluation

Models train on earlier months and score clients they have never seen. I chose the model on January and February, then tested it on April pages and their May outcome: 44,312 pages, 40 clients, base rate 60.7%.

| Top pages chosen by | Share, top 50 | Precision, top 50 | Share, top 100 |
|---|---|---|---|
| The rule | 5.22% | 98% | 8.53% |
| Logistic regression (chosen) | 5.36% | 98% | 8.27% |
| Ridge regression | 5.33% | 98% | 8.38% |
| Random forest | 5.29% | 98% | 7.63% |
| Gradient boosting | 5.05% | 98% | 8.18% |
| Flat cutoff | 5.02% | 92% | 7.78% |
| Best possible | 8.62% | 100% | 12.79% |

The gap between the model and the rule has a 95% interval from -0.40 to +0.56 points, so this is a tie.

**Sealed June test.** The rules were committed before June was read, and June was scored once. The rule held 23.28% against the cutoff's 18.89%, with a 95% interval for the gap from -0.24 to +9.10 points.

**Error analysis.** Every June figure was inflated. Two pages from one client had click rates above 50% and pushed the expected rate at position 3 from about 0.6% to 6.1%. A check made afterwards, which is not a blind test, leaves them out of the expected rates and gives 6.92% against 6.71%.

## 6. Interpretation

- **The current shortfall carries most of the signal.** On its own it separates pages with an AUC of 0.787, against 0.797 for the full model.
- **Click rate does not fall steadily with position.** In March 2026, positions 1 and 2 earned less than position 3.
- **Shortfalls fade at different speeds.** One-day spikes nearly vanish within a month. Shortfalls on new pages do not, which was a surprise.
- **Negative result:** four models gave no measurable gain over a rule an editor can check by hand.

## 7. Recommendation

Use the rule, with two safeguards added after testing: leave pages with a click rate above 10% out of the expected rates, and take at most 10 pages per client. The June worklist has 50 pages from 9 clients:

1. **Steady shortfall (35 pages):** review the title and snippet.
2. **New page (6):** review it too, then compare next month.
3. **Almost no clicks (6):** look at the search results page first.
4. **Deep position (0 in June):** work on content and ranking first.
5. **One-day spike (3):** wait a month.

**Confidence:** good that listed pages will still be short of clicks next month. Moderate that the rule beats the cutoff, since it led in five of six months but the June lead could be chance. None that an edit brings clicks back, because nobody changed a title in this data. A randomised title test would answer that.

**Other limits:** two clients supply 27 to 37 of the uncapped top 50 each month, only 9 to 20 pages stay on the list from one month to the next, and pages deleted later are missing from earlier months.

## 8. Reproducibility

```bash
git clone https://github.com/kishiagaytano/wilt
cd wilt
pip install -r requirements.txt
hf auth login   # needs approved access to FlyRank/internship-warehouse
```

Run `w04`, `w05`, `w06`, `w07` and `capstone` in `work/notebooks/`, then `python work/scripts/build_paper.py` to redraw the paper.

- **Seed:** 42.
- **Environment:** Python 3.12, DuckDB 2.0.1, pandas 3.1.2, scikit-learn 1.10.0, matplotlib 3.11.2.
- **Sealed test:** built by `work/scripts/sealed_june.py`, committed in `ead91e8` before June was read. Its result is `work/outputs/sealed_june_metrics.json`, and the script refuses to run again while that file exists.

## 9. Acknowledgments & data credit

Built on the FlyRank ML Internship dataset, from [flyrank.ai](https://flyrank.ai).
