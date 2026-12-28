<div align="center">

# Wilt: Which Web Pages Are Missing Out on Clicks?

A ranking of web pages by the clicks they miss compared with other pages at a similar search position.
It gives an editor a monthly list of 50 pages to review first, with a reason for each,
tested over six months and once on a sealed month against a simple cutoff and four machine learning models.

[![Read the paper](https://img.shields.io/badge/Read_the_paper-live-BE185D?style=flat-square&logo=githubpages&logoColor=white)](https://kishiagaytano.github.io/wilt/)
[![Smoke test](https://img.shields.io/github/actions/workflow/status/kishiagaytano/wilt/smoke-test.yml?branch=main&style=flat-square&label=smoke%20test)](https://github.com/kishiagaytano/wilt/actions/workflows/smoke-test.yml)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![DuckDB](https://img.shields.io/badge/Queries-DuckDB-475569?style=flat-square&logo=duckdb&logoColor=white)
![scikit-learn](https://img.shields.io/badge/Models-scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![Validation](https://img.shields.io/badge/Validation-unseen_clients_%2B_sealed_month-16A34A?style=flat-square)
[![Code licence: MIT](https://img.shields.io/badge/Code-MIT-7C3AED?style=flat-square)](LICENSE)

*FlyRank Machine Learning Internship · Capstone · Kishia Gaytano, 2026*

</div>

---

## Overview

| | |
|---|---|
| **The problem** | An editor looks after thousands of pages and can review a few dozen a month. A simple filter, click rate under 0.5% at positions 1 to 20, flagged 63% to 77% of eligible pages, so it gives no order to work in. |
| **The solution** | A **rule an editor can check by hand**: work out the clicks a page should get at its search position, subtract the clicks it got, and rank by the gap. |
| **The data** | Nine months of real, pseudonymised search data (October 2025 to June 2026): **69,201 pages from 49 clients**, from a warehouse of about 79 million daily rows. |
| **Testing** | Every list is judged on the **next month**. Models score only clients they have never seen. June 2026 was sealed and scored once. |
| **Result** | Over six months the rule's top 50 held **3.61%** of the next month's missed clicks on average, against **2.96%** for the simple cutoff. The best possible 50 would have held 6.25%. The best model only tied the rule. |
| **What it is not** | Proof that editing a page brings clicks back. Nobody changed a title in this data. |

Diagram colours:
![Data](https://img.shields.io/badge/Data-475569?style=flat-square)
![The rule](https://img.shields.io/badge/The_rule-16A34A?style=flat-square)
![Models](https://img.shields.io/badge/Models-2563EB?style=flat-square)
![Testing](https://img.shields.io/badge/Testing-7C3AED?style=flat-square)
![Output](https://img.shields.io/badge/Output-BE185D?style=flat-square)

---

## Demo

The [paper](https://kishiagaytano.github.io/wilt/) is an interactive page written for readers with no technical background. Each flower is a real web page: the taller it is, the more clicks it should get, and the more it wilts, the more it missed.

[![Wilt demo: the garden, picking pages, the method, the model race and the final list](docs/demo/wilt-demo.gif)](https://kishiagaytano.github.io/wilt/)

---

## How it works

```mermaid
flowchart LR
    W[("FlyRank warehouse<br/>~79M daily rows")] --> PM["Page-month totals<br/>1,000+ impressions"]

    PM --> EXP["Expected click rate<br/>10 position bands"]
    EXP --> SC["Score<br/>expected minus actual clicks,<br/>shrunk for thin evidence"]

    PM --> ML["4 models<br/>logistic · ridge · forest · boosting"]
    SC -->|features| ML

    SC --> T1{{"6 monthly tests<br/>judged on the next month"}}
    ML --> T2{{"Unseen clients<br/>April pages, May outcome"}}
    T1 --> J{{"Sealed June 2026<br/>scored once"}}
    T2 --> J

    J --> Q["Monthly list of 50 pages<br/>reason + next step"]
    Q --> E([Editor decides])

    classDef data fill:#475569,stroke:#1E293B,color:#FFFFFF
    classDef rule fill:#16A34A,stroke:#166534,color:#FFFFFF
    classDef model fill:#2563EB,stroke:#1E40AF,color:#FFFFFF
    classDef test fill:#7C3AED,stroke:#5B21B6,color:#FFFFFF
    classDef out fill:#BE185D,stroke:#831843,color:#FFFFFF
    classDef user fill:#F8FAFC,stroke:#475569,color:#111827

    class W,PM data
    class EXP,SC rule
    class ML model
    class T1,T2,J test
    class Q out
    class E user
```

### The rule, on one real page

| Step | What happens | Example (March 2026) |
|:-:|---|---|
| 1 | Count how often the page was seen in search | 203,497 times, at average position 3.5 |
| 2 | Take the click rate of all pages in the same position band | About 0.41%, so about **843** clicks expected |
| 3 | Subtract the clicks it got | 289 clicks, so about **554** missed |
| 4 | Shrink the gap when the evidence is thin, then rank | Largest gap that month, so it is first on the list |

```text
score = (expected clicks − actual clicks) × impressions ÷ (impressions + 1,000)
```

The code is [`baseline_score`](work/scripts/page_months.py) in `work/scripts/page_months.py`.

### What the editor gets

The June 2026 list has 50 pages from 9 clients, with at most 10 pages per client.

| Reason | Pages | Next step |
|---|:-:|---|
| **Steady shortfall** | 35 | Review the title and snippet. |
| **New page** | 6 | Review it too, then compare next month. |
| **Almost no clicks** | 6 | Look at the search results page first. |
| **One-day spike** | 3 | Wait a month. |
| **Deep position** | 0 | Work on content and ranking first. |

---

## Results

### The rule against simpler lists

Average of six monthly tests, November 2025 to April 2026. "Share" is how much of the next month's missed clicks the top 50 pages held.

| Top 50 chosen by | Share | Still below expectation next month |
|---|:-:|:-:|
| **The rule** | **3.61%** | **95%** |
| Simple cutoff (click rate under 0.5%, positions 1 to 20) | 2.96% | 76% |
| Impressions only | 2.35% | 54% |
| Best possible 50 | 6.25% | |
| Any eligible page (base rate) | | 65% |

The rule was ahead of the cutoff in five of the six months. March went to the cutoff, 3.51% to 3.27%.

<details open>
<summary><b>Chart: the rule and the cutoff, month by month</b></summary>

![Share of next month's missed clicks held by the best possible 50, the rule and the flat cutoff, November 2025 to April 2026](work/figures/rule_by_month.png)
</details>

### The rule against machine learning

April 2026 pages with their May outcome: 44,312 pages, 40 clients, base rate 60.7%. The model was chosen on January and February.

| Top pages chosen by | Share, top 50 | Precision, top 50 | Share, top 100 |
|---|:-:|:-:|:-:|
| **The rule** | 5.22% | 98% | **8.53%** |
| Logistic regression (chosen) | 5.36% | 98% | 8.27% |
| Ridge regression | 5.33% | 98% | 8.38% |
| Random forest | 5.29% | 98% | 7.63% |
| Gradient boosting | 5.05% | 98% | 8.18% |
| Simple cutoff | 5.02% | 92% | 7.78% |
| Best possible | 8.62% | 100% | 12.79% |

The gap between the chosen model and the rule has a 95% interval from −0.40 to +0.56 points. **That is a tie, so the simpler rule stays the recommendation.**

### The sealed June test

The rules for this test were committed before any June data was read, and June was scored once.

| Top 50 chosen by | As recorded | After leaving out two odd pages |
|---|:-:|:-:|
| **The rule** | 23.28% | 6.92% |
| Chosen model | 23.30% | 6.96% |
| Simple cutoff | 18.89% | 6.71% |
| Impressions only | 27.47% | 5.80% |

> **Read this one with care.** Two pages from one client had click rates above 50%, which inflated every recorded figure. The second column was worked out after seeing the result, so it is not a blind test. The rule's lead over the cutoff has a 95% interval from −0.24 to +9.10 points and could be chance.

<details>
<summary><b>Chart: click rate by search position</b></summary>

Click rate does not fall steadily with position. In March 2026, positions 1 and 2 earned less than position 3.

![Clicks per 100 impressions by average search position, March 2026](work/figures/expected_click_rate.png)
</details>

<details>
<summary><b>Chart: how much of a shortfall is left a month later</b></summary>

One-day spikes nearly vanish. Shortfalls on new pages do not, which was a surprise.

![Typical share of the shortfall still missed the next month, by reason](work/figures/shortfall_kept_by_reason.png)
</details>

Every number here comes from the saved results in [`work/outputs/`](work/outputs/).

---

## Limits

| Limit | What it means |
|---|---|
| **No experiment** | The data shows where clicks are missing, not that a new title would bring them back. A randomised title test would answer that. |
| **A few clients dominate** | Two clients supply 27 to 37 of the top 50 each month before the limit of 10 per client. |
| **The list changes** | Only 9 to 20 of the 50 pages stay on the list from one month to the next. |
| **Deleted pages are missing** | Pages deleted later are absent from the earlier months too. |
| **Safeguards came later** | The 10-page client limit and the click-rate check were added after testing, and no later month exists to test them on. |

A person should check every page on the list. Titles should not be changed automatically.

---

## Data

| | Warehouse release | Starter sample |
|---|---|---|
| **Used for** | Every result above | Early exploration and the reference pipeline |
| **Source** | `FlyRank/internship-warehouse` on Hugging Face, restricted access | [`data/raw/content_refresh_anonymized.csv`](data/raw/), in this repository |
| **One row is** | One page on one day | One page over 90 days |
| **Size** | About 79 million rows | 30,000 rows, 44 columns, 32 clients |

- **Private by design.** No client names, page addresses or search queries appear in this repository. IDs are pseudonyms, used only to group and join.
- **Left out on purpose.** The 90-day query table, because its window overlaps later months, and product scores and trend fields, because they may come from the outcome.
- **Leak check.** Adding the answer on purpose raised AUC from 0.797 to 0.999, so a leak would show.
- **Rates are percentages.** In the starter sample, `ctr = 0.76` means 0.76%, not 76%.

Column reference: [`docs/data-dictionary.md`](docs/data-dictionary.md). Rules for using the data: [`DATA_USE.md`](DATA_USE.md).

---

## Notebooks

Each one is saved with its outputs, so you can read it without running it.

| Notebook | What it covers | Open |
|---|---|:-:|
| [Research question](work/notebooks/w01_research_question.ipynb) | Why this problem, and what was ruled out | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w01_research_question.ipynb) |
| [Task framing](work/notebooks/w02_ml_task_framing.ipynb) | Target, metric and unit of analysis | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w02_ml_task_framing.ipynb) |
| [Data contract](work/notebooks/w03_data_contract.ipynb) | Checks on the warehouse data and the leak test | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w03_data_contract.ipynb) |
| [Baseline](work/notebooks/w04_baseline_score.ipynb) | The rule | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w04_baseline_score.ipynb) |
| [Models](work/notebooks/w05_model.ipynb) | Four models on unseen clients | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w05_model.ipynb) |
| [Validation](work/notebooks/w06_validation_audit.ipynb) | Six months, the sealed June test and what went wrong in it | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w06_validation_audit.ipynb) |
| [Action playbook](work/notebooks/w07_action_playbook.ipynb) | Reasons, next steps and stop signs | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/w07_action_playbook.ipynb) |
| [Capstone](work/notebooks/capstone.ipynb) | Everything together, behind the paper | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/kishiagaytano/wilt/blob/main/work/notebooks/capstone.ipynb) |

Prefer one document? Read the [paper](https://kishiagaytano.github.io/wilt/) or the [written report](work/capstone_report.md).

---

## Running the project

> **Prerequisites:** Python 3.12 or later. The results also need approved access to `FlyRank/internship-warehouse` on Hugging Face. The starter sample and the paper page do not.

<details open>
<summary><b>1 · Set up and run the sample</b> (no sign-in needed)</summary>

```bash
git clone https://github.com/kishiagaytano/wilt
cd wilt
python -m venv .venv
source .venv/bin/activate                # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python scripts/run_all.py                # reference pipeline on the bundled sample
```

This is FlyRank's reference pipeline. It checks that your setup works and writes to `outputs/`. **Those files are not this project's results.**
</details>

<details>
<summary><b>2 · Reproduce the results</b> (needs warehouse access)</summary>

```bash
hf auth login                            # or set HF_TOKEN; never commit it
```

Run these in `work/notebooks/`, in order: `w04_baseline_score`, `w05_model`, `w06_validation_audit`, `w07_action_playbook`, `capstone`.

The seed is 42. The saved results used Python 3.12, DuckDB 2.0.1, pandas 3.1.2, scikit-learn 1.10.0 and matplotlib 3.11.2.
</details>

<details>
<summary><b>3 · Rebuild the paper page</b></summary>

```bash
python work/scripts/build_paper.py       # redraws docs/index.html from work/outputs/
python -m http.server -d docs            # then open http://localhost:8000
```
</details>

---

## Design notes

| Decision | Reason |
|---|---|
| **Rank pages instead of labelling them** | Nothing in the data says which pages were reviewed or fixed. A made-up label would only test how well a model copies my own rule. |
| **Judge each list on the next month** | Pages picked for being extreme tend to drift back anyway. Asking who is still short of clicks later avoids rewarding that. |
| **Pool clicks and impressions within a position band** | Averaging each page's click rate gives a page seen 1,000 times the same say as one seen 600,000 times. |
| **Shrink small pages toward their band** | Zero clicks from 1,000 views is weak evidence. Zero clicks from 50,000 is not. |
| **Hold out whole clients** | Pages from one client look alike, so a random split would let a model score well by recognising the client. |
| **Seal the last month** | The June rules were committed first ([`ead91e8`](https://github.com/kishiagaytano/wilt/commit/ead91e8)), and the script stops if a result already exists. |
| **Keep the rule after the models tied it** | It does as well, and an editor can check any score by hand. |

---

## Project structure

```text
wilt/
├── work/                          this project
│   ├── notebooks/                 w01 to w07 and the capstone, saved with outputs
│   ├── scripts/
│   │   ├── page_months.py         page-month totals, the rule, the model and the reason codes
│   │   ├── sealed_june.py         the June test, run once
│   │   ├── build_paper.py         draws the paper from the saved results
│   │   └── paper_template.html    the paper's text and layout
│   ├── outputs/                   saved results behind every number
│   ├── figures/                   charts
│   └── capstone_report.md         written report
├── docs/                          the paper page (GitHub Pages), demo and data dictionary
├── data/raw/                      anonymised starter sample, the only dataset here
├── notebooks/ · scripts/ · outputs/   FlyRank's starter notebooks, reference pipeline and its output
├── skills/ · GUIDE.md · SETUP.md  FlyRank's internship guides (provided)
├── submission/paper_url.txt       link to the paper
├── .github/workflows/             smoke test, data checks and Colab links
└── CITATION.cff · DATA_USE.md · LICENSE · requirements.txt
```

`w03_feature_leakage_check` and `w04_signal_audit` are optional course templates that were not used.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Sign in with hf auth login, or set HF_TOKEN…` | The notebooks found no Hugging Face token. Sign in, or add `HF_TOKEN` as an environment variable or Colab Secret. |
| A 401 or 403 error from Hugging Face | Your account does not have access to `FlyRank/internship-warehouse` yet. Request it on the dataset page. |
| `sealed_june_metrics.json already exists` | Expected. June was scored once and stays that way. |
| `build_paper.py` stops with a syntax error | It needs Python 3.12 or later. |
| The checks reject a commit | A dataset file was probably included. Only the starter sample may be committed. |

---

## Citation

Use **Cite this repository** in the sidebar, or:

```bibtex
@misc{gaytano2026wilt,
  author = {Gaytano, Kishia},
  title  = {Wilt: Which web pages are missing out on clicks?},
  year   = {2026},
  url    = {https://kishiagaytano.github.io/wilt/}
}
```

---

<div align="center">

**Built on** the FlyRank ML Internship dataset, from [flyrank.ai](https://flyrank.ai)

**Built with** [DuckDB](https://duckdb.org/) · [pandas](https://pandas.pydata.org/) · [scikit-learn](https://scikit-learn.org/) · [Matplotlib](https://matplotlib.org/) · [GSAP](https://gsap.com/) · [Three.js](https://threejs.org/)

Code is MIT licensed, see [LICENSE](LICENSE) · The data has its own rules, see [DATA_USE.md](DATA_USE.md)

</div>
