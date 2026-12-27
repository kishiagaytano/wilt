"""Draws the paper, docs/index.html, from the saved metrics. Run after the capstone notebook. Needs Python 3.12 or later."""
import html
import json
import os

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))


def saved(name):
    with open(f"work/outputs/{name}.json", encoding="utf-8") as fh:
        return json.load(fh)


fig, model, june, after, play = (saved(n) for n in (
    "paper_figures", "model_metrics", "sealed_june_metrics", "june_after_the_fact_check", "playbook_summary"))
REPO = "https://github.com/kishiagaytano/wilt"
LABEL = {"2025-11": "Nov", "2025-12": "Dec", "2026-01": "Jan", "2026-02": "Feb", "2026-03": "Mar", "2026-04": "Apr"}


def tip(text):
    return f'data-tip="{html.escape(text)}" tabindex="0"'


def stems(rows, width, cls):
    """Each stem rises to the clicks expected; its flower hangs at the clicks received."""
    H, top, ground = 330, 40, 300
    step = width / len(rows)
    y = lambda v: ground - v / max(r["expected"] for r in fig["hero"]) * (ground - top)
    out = [f'<svg class="stems {cls}" viewBox="0 0 {width} {H}" role="img" aria-label="Expected and actual clicks for {len(rows)} pages in March 2026. '
           'The numbers are in the table below the chart.">']
    for i, r in enumerate(rows):
        x, bend = step * i + step * 0.3, min(17, step * 0.22)
        ye, ya = y(r["expected"]), min(y(r["clicks"]), ground - 15)
        fx = x + 2 * bend
        d = f"M{x:.1f} {ground} C{x - 5:.1f} {ground - (ground - ye) * .5:.1f} {x:.1f} {ye + bend + 20:.1f} {x:.1f} {ye + bend:.1f} A{bend:.1f} {bend:.1f} 0 0 1 {fx:.1f} {ye + bend:.1f} L{fx:.1f} {ya - 8:.1f}"
        out.append(f'<g {tip(f"Average position {r["position"]}: {r["clicks"]:,} clicks, about {r["expected"]:,} expected, from {r["impressions"]:,} impressions")} style="--i:{i}">'
                   f'<rect x="{step * i:.1f}" y="0" width="{step:.1f}" height="{H}" fill="transparent"/>'
                   f'<path class="stem" pathLength="1" d="{d}"/>'
                   f'<g class="flower" transform="translate({fx:.1f} {ya:.1f})">'
                   '<ellipse cx="-5" cy="3" rx="4.2" ry="10" transform="rotate(24 -5 -4)"/><ellipse cx="5" cy="3" rx="4.2" ry="10" transform="rotate(-24 5 -4)"/>'
                   '<ellipse class="mid" cx="0" cy="4" rx="4.4" ry="11"/><circle class="cap" cx="0" cy="-7" r="4.5"/></g>'
                   f'<text x="{x + bend:.1f}" y="{ye - 8:.1f}" text-anchor="middle">{r["expected"]:,}</text>'
                   f'<text class="got" x="{fx:.1f}" y="{H - 8}" text-anchor="middle">{r["clicks"]:,}</text></g>')
    return "".join(out) + "</svg>"


def columns(data, width, cls):
    narrow = width < 500
    H, left, base, top = 312 if narrow else 290, 40, 235, 22
    step, peak = (width - left) / len(data), 0.45
    y = lambda v: base - v / peak * (base - top)
    out = [f'<svg class="{cls}" viewBox="0 0 {width} {H}" role="img" aria-label="Click rate by average search position, March 2026">']
    for g in (0, .1, .2, .3, .4):
        out.append(f'<line class="grid" x1="{left}" x2="{width}" y1="{y(g):.1f}" y2="{y(g):.1f}"/><text x="{left - 8}" y="{y(g) + 4:.1f}" text-anchor="end">{g:.1f}%</text>')
    for i, (name, v) in enumerate(data.items()):
        w = min(24, step * .55); x = left + step * i + (step - w) / 2; h = base - y(v); r = min(4, h)
        out.append(f'<g {tip(f"Position {name}: {v:.2f}% of impressions became clicks")}><rect x="{left + step * i:.1f}" y="{top}" width="{step:.1f}" height="{base - top}" fill="transparent"/>'
                   f'<path class="bar" d="M{x:.1f} {base} V{y(v) + r:.1f} q0 {-r} {r} {-r} H{x + w - r:.1f} q{r} 0 {r} {r} V{base} Z"/></g>')
        if name == "3" or (name == "51+" and not narrow):
            out.append(f'<text class="strong" x="{x + w / 2:.1f}" y="{y(v) - 7:.1f}" text-anchor="middle">{v:.2f}%</text>')
        lx, ly = x + w / 2, base + 18
        turn = f' transform="rotate(-45 {lx:.1f} {ly})" text-anchor="end"' if narrow else ' text-anchor="middle"'
        out.append(f'<text x="{lx:.1f}" y="{ly}"{turn}>{name}</text>')
    out.append(f'<text x="{left + (width - left) / 2}" y="{H - 6}" text-anchor="middle">Average search position</text>')
    return "".join(out) + "</svg>"


def lines(rows, width, cls):
    H, left, right, base, top = 320, 36, 118 if width > 500 else 12, 270, 16
    months = list(rows); span = width - left - right
    x = lambda i: left + 14 + (span - 28) * i / (len(months) - 1)
    y = lambda v: base - v / 9 * (base - top)
    series = (("best_share", "best", "Best possible 50"), ("rule_share", "rule", "The rule"), ("cutoff_share", "cutoff", "Simple cutoff"))
    out = [f'<svg class="{cls}" viewBox="0 0 {width} {H}" role="img" aria-label="Share of next month\'s missed clicks held by each top 50, by month">']
    for g in (0, 2, 4, 6, 8):
        out.append(f'<line class="grid" x1="{left}" x2="{width - right}" y1="{y(g):.1f}" y2="{y(g):.1f}"/><text x="{left - 8}" y="{y(g) + 4:.1f}" text-anchor="end">{g}%</text>')
    for key, c, name in series:
        pts = [(x(i), y(rows[m][key])) for i, m in enumerate(months)]
        out.append(f'<polyline class="line {c}" points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}"/>')
        out += [f'<circle class="dot {c}" cx="{a:.1f}" cy="{b:.1f}" r="4.5"/>' for a, b in pts]
        if right > 50:
            nudge = {"best": 4, "rule": -2, "cutoff": 14}[c]
            out.append(f'<text class="strong" x="{pts[-1][0] + 12:.1f}" y="{pts[-1][1] + nudge:.1f}">{name}</text>')
    for i, m in enumerate(months):
        half = (span - 28) / (len(months) - 1) / 2
        r = rows[m]
        out.append(f'<rect {tip(f"{LABEL[m]}: rule {r["rule_share"]:.2f}%, cutoff {r["cutoff_share"]:.2f}%, best possible {r["best_share"]:.2f}%")} x="{x(i) - half:.1f}" y="{top}" width="{2 * half:.1f}" height="{base - top}" fill="transparent"/>')
        out.append(f'<text x="{x(i):.1f}" y="{base + 20}" text-anchor="middle">{LABEL[m]}</text>')
    out.append(f'<text x="{left + span / 2}" y="{H - 6}" text-anchor="middle">Month the list was built, 2025 to 2026</text>')
    return "".join(out) + "</svg>"


NAMES = {"new_page": "New page", "deep_position": "Deep position", "steady_shortfall": "Steady shortfall",
         "almost_no_clicks": "Almost no clicks", "one_day_spike": "One-day spike"}


def bars(data, width, cls):
    left, row = 128, 42
    H = row * len(data) + 34
    scale = (width - left - 52) / 110
    out = [f'<svg class="{cls}" viewBox="0 0 {width} {H}" role="img" aria-label="Typical share of the shortfall still missed a month later, by reason">']
    for i, (code, r) in enumerate(sorted(data.items(), key=lambda kv: -kv[1]["median_kept_pct"])):
        v, y0 = r["median_kept_pct"], row * i + 10
        w = max(v * scale, 5)
        out.append(f'<g {tip(f"{NAMES[code]}: {v}% still missed, from {r["picks"]} past picks")}><rect x="0" y="{row * i}" width="{width}" height="{row}" fill="transparent"/>'
                   f'<text class="strong" x="{left - 10}" y="{y0 + 15}" text-anchor="end">{NAMES[code]}</text>'
                   f'<path class="bar" d="M{left} {y0} H{left + w - 4:.1f} q4 0 4 4 V{y0 + 16} q0 4 -4 4 H{left} Z"/>'
                   f'<text class="strong" x="{left + w + 8:.1f}" y="{y0 + 15}">{v}%</text></g>')
    out.append(f'<line class="grid" x1="{left}" x2="{left}" y1="0" y2="{H - 28}"/><text x="{width / 2}" y="{H - 8}" text-anchor="middle">Share of the shortfall still missed a month later</text>')
    return "".join(out) + "</svg>"


def hbars(rows, peak):
    """Bars drawn in HTML so they can grow and change. Each row: name, style, value, optional second value."""
    out = []
    for name, kind, *vals in rows:
        second = f' data-b="{vals[1]:.2f}"' if len(vals) > 1 else ""
        out.append(f'<div class="hb k-{kind}" data-a="{vals[0]:.2f}"{second} data-peak="{peak}"><span class="n">{name}</span>'
                   f'<span class="track"><i style="--v:{vals[0] / peak:.4f}"></i><b>{vals[0]:.2f}%</b></span></div>')
    return f'<div class="hbars">{"".join(out)}</div>'


def both(draw, data, wide, narrow, short=None):
    return draw(data, wide, "wide") + draw(short or data, narrow, "narrow")


def table(head, rows, bold=None):
    h = "".join(f'<th scope="col">{c}</th>' for c in head)
    b = "".join(f'<tr{" class=pick" if r[0] == bold else ""}><th scope="row">{r[0]}</th>' + "".join(f"<td>{c}</td>" for c in r[1:]) + "</tr>" for r in rows)
    return f'<div class="scroll" tabindex="0" role="region" aria-label="Data table"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'


def details(inner):
    return f"<details><summary>Show the numbers</summary>{inner}</details>"


t, months, avg = model["test"], fig["by_month"], fig["average"]
chosen = model["chosen_model"]
one = fig["hero"][0]
flags = fig["flat_filter_flags_%"].values()
values = {
    "STEMS": both(stems, fig["hero"], 1000, 350, fig["hero"][:5]),
    "RATES": both(columns, fig["expected_rate_%"], 700, 340),
    "RATES_TABLE": details(table(["Position", "Clicks per 100 impressions"], [[k, f"{v:.3f}"] for k, v in fig["expected_rate_%"].items()])),
    "MONTHS": both(lines, months, 700, 340),
    "MONTHS_TABLE": details(table(["Month", "The rule", "Simple cutoff", "Best possible", "Rule still below", "Base rate"],
                                  [[LABEL[m], f'{r["rule_share"]:.2f}%', f'{r["cutoff_share"]:.2f}%', f'{r["best_share"]:.2f}%', f'{r["rule_precision"]:.0f}%', f'{r["base_rate"]:.1f}%'] for m, r in months.items()])),
    "KEPT": both(bars, play["past_picks_by_reason"], 700, 340),
    "KEPT_TABLE": details(table(["Reason", "Past picks", "Still missed"], [[NAMES[k], r["picks"], f'{r["median_kept_pct"]}%'] for k, r in sorted(play["past_picks_by_reason"].items(), key=lambda kv: -kv[1]["median_kept_pct"])])),
    "MODEL_TABLE": table(["Top pages chosen by", "Share, top 50", "Still below, top 50", "Share, top 100"],
                         [[name, f'{t[k]["share@50_%"]:.2f}%', f'{t[k]["precision@50_%"]:.0f}%', f'{t[k]["share@100_%"]:.2f}%'] for name, k in (
                             ("The rule", "ML-07 baseline"), ("Logistic regression (chosen model)", chosen), ("Ridge regression", "ridge regression"),
                             ("Random forest", "random forest"), ("Gradient boosting", "gradient boosting"), ("Simple cutoff", "flat CTR cutoff"), ("Best possible", "best possible"))], "The rule"),
    "JUNE_TABLE": table(["Top 50 chosen by", "Recorded result", "Checked afterwards"],
                        [[name, f'{june["results"][k]["share_%"]:.2f}%', f'{after["results"][k]["share_%"]:.2f}%'] for name, k in (
                            ("The rule", "ML-07 rule"), ("Chosen model", "ML-08 model"), ("Simple cutoff", "flat CTR cutoff"),
                            ("Impressions only", "impressions only"), ("Best possible", "best possible"))], "The rule"),
    "RULE_AVG": f'{avg["rule_share"]:.2f}%', "CUT_AVG": f'{avg["cutoff_share"]:.2f}%', "BEST_AVG": f'{avg["best_share"]:.2f}%',
    "RULE_N": f'{avg["rule_precision"]:.0f}', "CUT_N": f'{avg["cutoff_precision"]:.0f}', "BASE_N": f'{avg["base_rate"]:.0f}',
    "ONE_IN": round(model["pages"] / 50), "TIMES": round(t["ML-07 baseline"]["share@50_%"] / (100 * 50 / model["pages"])),
    "ONE_IMP": f'{one["impressions"]:,}', "ONE_EXP": one["expected"], "ONE_CLK": one["clicks"], "ONE_GAP": one["expected"] - one["clicks"],
    "ONE_PER": round(1000 * one["expected"] / one["impressions"]),
    "MODEL_BARS": hbars([("The rule", "rule", t["ML-07 baseline"]["share@50_%"]), ("Logistic regression", "ml", t[chosen]["share@50_%"]),
                         ("Ridge regression", "ml", t["ridge regression"]["share@50_%"]), ("Random forest", "ml", t["random forest"]["share@50_%"]),
                         ("Gradient boosting", "ml", t["gradient boosting"]["share@50_%"]), ("Simple cutoff", "cut", t["flat CTR cutoff"]["share@50_%"]),
                         ("Best possible", "best", t["best possible"]["share@50_%"])], 9),
    "JUNE_BARS": hbars([(name, kind, june["results"][k]["share_%"], after["results"][k]["share_%"]) for name, kind, k in (
        ("The rule", "rule", "ML-07 rule"), ("Simple cutoff", "cut", "flat CTR cutoff"), ("Machine learning", "ml", "ML-08 model"),
        ("Impressions only", "ml", "impressions only"), ("Best possible", "best", "best possible"))], 45),
    "DATA": json.dumps({"hero": fig["hero"], "game": fig["game"], "codes": fig["queue"]["codes"]}),
    "M_RULE": f'{t["ML-07 baseline"]["share@50_%"]:.2f}%', "M_MODEL": f'{t[chosen]["share@50_%"]:.2f}%',
    "J_RULE": f'{june["results"]["ML-07 rule"]["share_%"]:.2f}%', "J_CUT": f'{june["results"]["flat CTR cutoff"]["share_%"]:.2f}%',
    "A_RULE": f'{after["results"]["ML-07 rule"]["share_%"]:.2f}%', "A_CUT": f'{after["results"]["flat CTR cutoff"]["share_%"]:.2f}%',
    "J_LO": f'{june["gap_95_interval_points"]["rule minus flat"][0]:.2f}', "J_HI": f'{june["gap_95_interval_points"]["rule minus flat"][1]:.2f}',
    "FLAG_LO": f"{min(flags)}%", "FLAG_HI": f"{max(flags)}%",
    "PAGES": f'{fig["pages_all_months"]:,}', "CLIENTS": fig["clients_all_months"], "T_PAGES": f'{model["pages"]:,}', "T_CLIENTS": model["clients"],
    "KEEP_LO": min(fig["top50_kept_next_month"]), "KEEP_HI": max(fig["top50_kept_next_month"]),
    "TWO_LO": min(fig["largest_two_clients"]), "TWO_HI": max(fig["largest_two_clients"]),
    "Q_CLIENTS": fig["queue"]["clients"], "Q_READY": fig["queue"]["ready"], "REPO": REPO,
    **{f"N_{k.upper()}": fig["queue"]["codes"].get(k, 0) for k in NAMES},
}
with open("work/scripts/paper_template.html", encoding="utf-8") as fh:
    page = fh.read()
for k, v in values.items():
    assert f"[[{k}]]" in page, f"{k} is not used in the template"
    page = page.replace(f"[[{k}]]", str(v))
assert "[[" not in page, page[page.index("[["):][:60]
assert "https://flyrank.ai" in page
os.makedirs("docs", exist_ok=True)
with open("docs/index.html", "w", encoding="utf-8", newline="\n") as fh:
    fh.write(page)
print(f"wrote docs/index.html ({len(page) // 1024} KB)")
