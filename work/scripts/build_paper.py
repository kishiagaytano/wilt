"""Draws the paper, docs/index.html, from the saved metrics. Run after the capstone notebook. Needs Python 3.12 or later."""
import html
import json
import math
import os
import random
import re

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))


def saved(name):
    with open(f"work/outputs/{name}.json", encoding="utf-8") as fh:
        return json.load(fh)


fig, model, june, after, play = (saved(n) for n in (
    "paper_figures", "model_metrics", "sealed_june_metrics", "june_after_the_fact_check", "playbook_summary"))
REPO = "https://github.com/kishiagaytano/wilt"
LABEL = {"2025-11": "Nov", "2025-12": "Dec", "2026-01": "Jan", "2026-02": "Feb", "2026-03": "Mar", "2026-04": "Apr"}


def tip(text):
    return f'data-tip="{html.escape(text)}" tabindex="0" role="img" aria-label="{html.escape(text)}"'


def stems(rows, width, cls):
    """Each stem rises to the clicks expected; its flower hangs at the clicks received."""
    H, top, ground = 330, 40, 300
    step = width / len(rows)
    y = lambda v: ground - v / max(r["expected"] for r in fig["hero"]) * (ground - top)
    out = [f'<svg class="stems {cls}" viewBox="0 0 {width} {H}" role="group" aria-label="Expected and actual clicks for {len(rows)} pages in March 2026. '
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


def tulips(data, width, cls):
    """Click rate by position: each tulip opens at its value."""
    narrow = width < 500
    H, left, base, top = 330 if narrow else 330, 40, 252, 34
    step, peak = (width - left) / len(data), 0.45
    y = lambda v: base - v / peak * (base - top)
    out = [f'<svg class="tulips {cls}" viewBox="0 0 {width} {H}" role="group" aria-label="Click rate by average search position, March 2026">']
    for g in (0, .1, .2, .3, .4):
        out.append(f'<line class="grid" x1="{left}" x2="{width}" y1="{y(g):.1f}" y2="{y(g):.1f}"/><text x="{left - 8}" y="{y(g) + 4:.1f}" text-anchor="end">{g:.1f}%</text>')
    size = 10 if narrow else 15
    for i, (name, v) in enumerate(data.items()):
        x, t = left + step * (i + .5), y(v)
        leaf = min(base - t, 70) * .8
        out.append(f'<g {tip(f"Position {name}: {v:.2f}% of impressions became clicks")}><rect x="{left + step * i:.1f}" y="{top - 20}" width="{step:.1f}" height="{base - top + 20}" fill="transparent"/>'
                   f'<g class="tulip"><path d="M{x:.1f} {base}V{t:.1f}" stroke="#1a8a55" stroke-width="{size * .3:.1f}"/>'
                   f'<path d="M{x:.1f} {base}q{-size * 1.3:.1f} {-leaf * .3:.1f} {-size * .9:.1f} {-leaf:.1f}q{size * 1.1:.1f} {leaf * .4:.1f} {size * .9:.1f} {leaf:.1f}q{size * 1.2:.1f} {-leaf * .25:.1f} {size:.1f} {-leaf * .75:.1f}q{-size * 1.2:.1f} {leaf * .3:.1f} {-size:.1f} {leaf * .75:.1f}Z" fill="#2fa066"/>'
                   f'<g transform="translate({x:.1f} {t + size * .9:.1f}) scale({size / 10:.2f})"><path d="M-7 -9Q-10 4 0 4T7 -9L3.5 -4 0 -10-3.5 -4Z" fill="#e8457c"/><path d="M0 -10Q-5 0 0 4 5 0 0 -10Z" fill="#f98bb0"/></g></g></g>')
        if name == "3" or (name == "51+" and not narrow):
            out.append(f'<text class="strong" x="{x:.1f}" y="{t - 9:.1f}" text-anchor="middle">{v:.2f}%</text>')
        ly = base + 22
        turn = f' transform="rotate(-45 {x:.1f} {ly})" text-anchor="end"' if narrow else ' text-anchor="middle"'
        out.append(f'<text x="{x:.1f}" y="{ly}"{turn}>{name}</text>')
    out.append(f'<text x="{left + (width - left) / 2}" y="{H - 14}" text-anchor="middle">Average search position</text>')
    return "".join(out) + "</svg>"


def lines(rows, width, cls):
    H, left, right, base, top = 380 if width > 500 else 320, 40, 150 if width > 500 else 12, 326 if width > 500 else 270, 20
    months = list(rows); span = width - left - right
    x = lambda i: left + 14 + (span - 28) * i / (len(months) - 1)
    y = lambda v: base - v / 9 * (base - top)
    series = (("best_share", "best", "Best possible 50"), ("rule_share", "rule", "The rule"), ("cutoff_share", "cutoff", "Simple cutoff"))
    out = [f'<svg class="{cls}" viewBox="0 0 {width} {H}" data-left="{x(0):.1f}" data-step="{x(1) - x(0):.1f}" role="group" aria-label="Share of next month\'s missed clicks held by each top 50, by month">']
    for g in (0, 2, 4, 6, 8):
        out.append(f'<line class="grid" x1="{left}" x2="{width - right}" y1="{y(g):.1f}" y2="{y(g):.1f}"/><text x="{left - 8}" y="{y(g) + 4:.1f}" text-anchor="end">{g}%</text>')
    for key, c, name in series:
        pts = [(x(i), y(rows[m][key])) for i, m in enumerate(months)]
        out.append(f'<polyline class="line {c}" points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}"/>')
        if c == "rule":  # a leaf on each side of the vine, between the months
            for (a, b), (e, f) in zip(pts, pts[1:]):
                for k, side in ((.33, 1), (.67, -1)):
                    turn = math.degrees(math.atan2(f - b, e - a)) - 48 * side
                    out.append(f'<g transform="translate({a + (e - a) * k:.1f} {b + (f - b) * k:.1f}) rotate({turn:.0f})"><path class="vine-leaf" d="M0 0C5 -9 16 -9 22 0 16 7 5 7 0 0Z"/></g>')
        out += [f'<circle class="dot {c}" cx="{a:.1f}" cy="{b:.1f}" r="4.5"/>' for a, b in pts]
        if right > 50:
            nudge = {"best": 4, "rule": -2, "cutoff": 14}[c]
            out.append(f'<text class="strong" x="{pts[-1][0] + 26:.1f}" y="{pts[-1][1] + nudge:.1f}">{name}</text>')
    for i, m in enumerate(months):
        half = (span - 28) / (len(months) - 1) / 2
        r = rows[m]
        out.append(f'<rect {tip(f"{LABEL[m]}: rule {r["rule_share"]:.2f}%, cutoff {r["cutoff_share"]:.2f}%, best possible {r["best_share"]:.2f}%")} x="{x(i) - half:.1f}" y="{top}" width="{2 * half:.1f}" height="{base - top}" fill="transparent"/>')
        out.append(f'<text x="{x(i):.1f}" y="{base + 20}" text-anchor="middle">{LABEL[m]}</text>')
    out.append(f'<text x="{left + span / 2}" y="{H - 6}" text-anchor="middle">Month the list was built, 2025 to 2026</text>')
    return "".join(out) + "</svg>"


NAMES = {"new_page": "New page", "deep_position": "Deep position", "steady_shortfall": "Steady shortfall",
         "almost_no_clicks": "Almost no clicks", "one_day_spike": "One-day spike"}


def jars(data, width, cls):
    """A jar for each reason, filled with fallen petals to the share still missed a month later."""
    rows, narrow = sorted(data.items(), key=lambda kv: -kv[1]["median_kept_pct"]), width < 500
    step = width / len(rows)
    w, h, top, base = step * (.78 if narrow else .66), 150 if narrow else 210, 62, 212 if narrow else 272
    rnd = random.Random(42)
    out = [f'<svg class="jars {cls}" viewBox="0 0 {width} {base + 62}" role="group" aria-label="Typical share of the shortfall still missed a month later, by reason">']
    for i, (code, r) in enumerate(rows):
        v, x = r["median_kept_pct"], step * i + (step - w) / 2
        fill, size = v / 100 * h, 7 if narrow else 10
        petals = []
        for _ in range(max(3, round(w * fill / (size * size * 3.4)))):
            px, py = x + size + rnd.random() * (w - 2 * size), base - size * .6 - rnd.random() * max(0, fill - size * 1.2)
            petals.append((py, f'<ellipse class="fall" cx="{px:.1f}" cy="{py:.1f}" rx="{size:.0f}" ry="{size * .55:.1f}" transform="rotate({rnd.randrange(180)} {px:.1f} {py:.1f})" fill="{rnd.choice(["#c76a86", "#b5566f", "#d98aa0", "#a94c66"])}"/>'))
        petals.sort(key=lambda p: -p[0])
        first, *rest = NAMES[code].split(" ")
        out.append(f'<g class="jar" {tip(f"{NAMES[code]}: {v}% still missed, from {r["picks"]} past picks")}>'
                   f'<rect x="{x:.1f}" y="{base - h}" width="{w:.1f}" height="{h}" rx="{w * .16:.1f}" fill="#fff" opacity=".75"/>'
                   f'<rect x="{x + 2:.1f}" y="{base - fill:.1f}" width="{w - 4:.1f}" height="{fill:.1f}" rx="{min(w * .14, fill / 2):.1f}" fill="#e7b3c1"/>{"".join(p for _, p in petals)}'
                   f'<path d="M{x + w * .06:.1f} {base - h}h{w * .88:.1f}M{x:.1f} {base - h + w * .16:.1f}V{base - w * .16:.1f}q0 {w * .16:.1f} {w * .16:.1f} {w * .16:.1f}h{w * .68:.1f}q{w * .16:.1f} 0 {w * .16:.1f} {-w * .16:.1f}V{base - h + w * .16:.1f}" class="glass"/>'
                   f'<path d="M{x + w * .14:.1f} {base - h + w * .3:.1f}v{h * .42:.1f}" class="shine"/>'
                   f'<text class="pct" x="{x + w / 2:.1f}" y="{min(base - h, base - fill) - 14:.1f}" text-anchor="middle">{v}%</text>'
                   f'<text class="strong" x="{x + w / 2:.1f}" y="{base + 24}" text-anchor="middle">{first}</text><text class="strong" x="{x + w / 2:.1f}" y="{base + 43}" text-anchor="middle">{" ".join(rest)}</text></g>')
    return "".join(out) + "</svg>"


SNAIL = ('<svg class="snail" viewBox="0 0 64 44" aria-hidden="true"><path class="foot" d="M3 41Q8 32 22 34T46 30Q47 16 55 15T62 23Q61 41 48 42H6Q2 43 3 41Z"/>'
         '<path class="foot-line" d="M54 16L51 6M58 16L60 6"/><circle cx="51" cy="5" r="2.4"/><circle cx="60" cy="5" r="2.4"/><circle class="shell" cx="27" cy="21" r="17"/>'
         '<path class="whorl" d="M27 21q4-5 7 0t-6 8-13-6 9-15 17 9"/></svg>')


def race(rows, peak, best):
    """Snails that stop at each method's score. The flag stands at the best possible score."""
    out = [f'<div class="lane k-{kind}" data-v="{v:.2f}"><span class="n">{name}</span><span class="run"><i style="--v:{v / peak:.4f}">{SNAIL}</i><b style="--v:{v / peak:.4f}">{v:.2f}%</b></span></div>' for name, kind, v in rows]
    return f'<div class="race" id="race" style="--best:{best / peak:.4f}">{"".join(out)}<div class="lane flag"><span class="n"></span><span class="run"><em>Best possible: {best:.2f}%</em></span></div></div>'


PACKETS = [("2025-10", "Oct", "Background only: it gives November a month to look back on."), ("2025-11", "Nov", "The first list of 50, checked against December."),
           ("2025-12", "Dec", "The second list, checked against January."), ("2026-01", "Jan", "Used with February to choose the model."),
           ("2026-02", "Feb", "Used with January to choose the model."), ("2026-03", "Mar", "The month behind every example flower on this page."),
           ("2026-04", "Apr", "The main model test, checked against May."), ("2026-05", "May", "The list for the sealed test was built here."),
           ("2026-06", "Jun", "Opened once, at the very end, to score May's list.")]


def packets():
    out = []
    for i, (m, name, use) in enumerate(PACKETS):
        n = fig["eligible"][m]["eligible (1,000+ impressions)"] if m in fig["eligible"] else None
        front = f"<b>{n:,}</b><small>pages to judge</small>" if n else "<small>Sealed until the last test</small>"
        out.append(f'<li><button type="button" class="packet p{i}{" sealed" if m == "2026-06" else ""}" aria-pressed="false"><span class="flip"><span class="face front"><strong>{name}</strong><span class="art" data-art="{i}"></span>{front}</span>'
                   f'<span class="face back"><strong>{name}</strong><span>{use}</span></span></span></button></li>')
    return "".join(out)


def edge(kind, colour):
    """The top edge of a section: grass, hills, petals or soil. Each one is drawn differently."""
    rnd, W, H = random.Random(kind), 1440, 80
    if kind == "grass":
        d, x = f"M0 {H}V50", 0
        while x < W:
            w = 7 + rnd.random() * 9
            d += f"L{x + w * .5 + rnd.uniform(-5, 5):.0f} {rnd.uniform(4, 44):.0f} {x + w:.0f} {rnd.uniform(52, 64):.0f}"
            x += w
        d += f"L{W} {H}Z"
    elif kind == "hills":
        d = f"M0 {H}V46C180 4 330 10 520 40S860 74 1040 34 1330 14 {W} 40V{H}Z"
    elif kind == "petals":
        d = f"M0 {H}" + "".join(f"V40C{x + 4} {2 + (x // 72) % 3 * 9} {x + 68} {2 + (x // 72) % 3 * 9} {x + 72} 40" for x in range(0, W, 72)) + f"V{H}Z"
    else:
        d, x = f"M0 {H}V38", 0
        while x < W:
            w = 40 + rnd.random() * 70
            d += f"Q{x + w / 2:.0f} {rnd.uniform(6, 34):.0f} {x + w:.0f} {rnd.uniform(34, 48):.0f}"
            x += w
        d += f"L{W} {H}Z"
    return f'<svg class="edge" viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true"><path d="{d}" fill="{colour}"/></svg>'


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
    "RATES": both(tulips, fig["expected_rate_%"], 1000, 340),
    "RATES_TABLE": details(table(["Position", "Clicks per 100 impressions"], [[k, f"{v:.3f}"] for k, v in fig["expected_rate_%"].items()])),
    "MONTHS": both(lines, months, 1000, 340),
    "MONTHS_TABLE": details(table(["Month", "The rule", "Simple cutoff", "Best possible", "Rule still below", "Base rate"],
                                  [[LABEL[m], f'{r["rule_share"]:.2f}%', f'{r["cutoff_share"]:.2f}%', f'{r["best_share"]:.2f}%', f'{r["rule_precision"]:.0f}%', f'{r["base_rate"]:.1f}%'] for m, r in months.items()])),
    "KEPT": both(jars, play["past_picks_by_reason"], 640, 340),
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
    "MODEL_RACE": race([("The rule", "rule", t["ML-07 baseline"]["share@50_%"]), ("Logistic regression", "ml", t[chosen]["share@50_%"]),
                         ("Ridge regression", "ml", t["ridge regression"]["share@50_%"]), ("Random forest", "ml", t["random forest"]["share@50_%"]),
                         ("Gradient boosting", "ml", t["gradient boosting"]["share@50_%"]), ("Simple cutoff", "cut", t["flat CTR cutoff"]["share@50_%"])], 9, t["best possible"]["share@50_%"]),
    "JUNE_BARS": hbars([(name, kind, june["results"][k]["share_%"], after["results"][k]["share_%"]) for name, kind, k in (
        ("The rule", "rule", "ML-07 rule"), ("Simple cutoff", "cut", "flat CTR cutoff"), ("Machine learning", "ml", "ML-08 model"),
        ("Impressions only", "ml", "impressions only"), ("Best possible", "best", "best possible"))], 45),
    "DATA": json.dumps({"hero": fig["hero"], "game": fig["game"], "codes": fig["queue"]["codes"], "rates": fig["expected_rate_%"],
                         "months": [[LABEL[m], round(r["rule_share"], 2), round(r["cutoff_share"], 2), round(r["best_share"], 2)] for m, r in months.items()]}),
    "PACKETS": packets(), "MONTH_LAST": len(months) - 1,
    "EDGE_GRASS": edge("grass", "#e4f3e3"), "EDGE_HILLS": edge("hills", "#e4f3e3"), "EDGE_PETALS": edge("petals", "#fde6ee"), "EDGE_SOIL": edge("soil", "#0b2a2e"),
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
assert not re.search(r"\[\[[A-Z_]+\]\]", page), re.search(r"\[\[[A-Z_]+\]\]", page)[0]
assert "https://flyrank.ai" in page
os.makedirs("docs", exist_ok=True)
with open("docs/index.html", "w", encoding="utf-8", newline="\n") as fh:
    fh.write(page)
print(f"wrote docs/index.html ({len(page) // 1024} KB)")
