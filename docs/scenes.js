// One scene for each part of the paper. Every number comes from the data block in index.html.
import { data, gsap, ScrollTrigger, calm, $, $$, clamp, mix, num, clicks, wilt, dice, run, once, pin, press, make, canvas, KINDS, Flower, butterfly } from "./flowers.js";

const text = (parent, x, y, words, o = {}) => { const t = make("text", { x, y, ...o }, parent); t.textContent = words; return t; };
const live = (el, tween) => { if (calm) return; tween.pause(); ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onToggle: t => tween[t.isActive ? "play" : "pause"]() }); };   // endless motion rests while off screen

/* ---------- How to read the garden ---------- */
{
  const s = canvas($("#plate"), 400, 250), hill = make("path", { d: "M0 250V214Q120 188 230 206T400 200V250Z", fill: "#8fd08c" }, s); hill.style.opacity = .9;
  const sun = make("g", { transform: "translate(66 62)" }, s), rays = make("g", {}, sun); for (let i = 0; i < 10; i++) make("path", { d: "M-4 -36L0 -54 4 -36Z", fill: "#ffc92e", transform: `rotate(${i * 36})` }, rays); const core = make("circle", { r: 29, fill: "#ffd84d" }, sun);
  const f = new Flower(s, { x: 176, y: 214, L: 150, r: 38, lw: 7 });
  // The gardener's list: a clipboard with room for fifty pages, and a straw hat
  const list50 = make("g", { transform: "translate(322 152)" }, s), board = make("g", {}, list50);
  make("rect", { x: -40, y: -52, width: 80, height: 106, rx: 8, fill: "#9a6b43" }, board); make("rect", { x: -32, y: -40, width: 64, height: 86, rx: 3, fill: "#fff" }, board); make("rect", { x: -15, y: -60, width: 30, height: 15, rx: 5, fill: "#12352a" }, board);
  text(board, 0, -12, "50", { "text-anchor": "middle", style: "font:800 27px var(--head);fill:#12352a" }); const ticks = [4, 20, 36].map(y => { make("path", { d: `M-4 ${y}H24`, stroke: "#c4d6cc", "stroke-width": 5, "stroke-linecap": "round" }, board); return make("path", { d: `M-25 ${y}l5 5 9 -11`, fill: "none", stroke: "#1a8a55", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 1" }, board); });
  const hat = make("g", {}, make("g", { transform: "translate(34 -50) rotate(16)" }, list50)); make("path", { d: "M-17 0Q-17 -24 0 -24T17 0Z", fill: "#f4d98e" }, hat); make("path", { d: "M-17 -6H17V0H-17Z", fill: "#d6336c" }, hat); make("ellipse", { rx: 33, ry: 7, fill: "#e9c46a" }, hat);
  const act = {
    flower: () => run(.02, 1, v => f.set(0, v), { duration: 1.4, ease: "back.out(1.5)" }),
    sun: () => { f.to(0); if (!calm) { gsap.fromTo(core, { scale: .6 }, { scale: 1, duration: 1.1, ease: "elastic.out(1, .4)" }); gsap.fromTo(pin(rays, "0 0"), { rotation: 0, scale: .5 }, { rotation: 180, scale: 1, duration: 1.6, ease: "power3.out" }); } },
    wilt: () => f.to(.95, { duration: 1.7 }),
    list: () => { if (!calm) { gsap.fromTo(ticks, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .35, stagger: .28, delay: .3 }); gsap.fromTo(pin(board, "0 54"), { rotation: -9 }, { rotation: 0, duration: 1.3, ease: "elastic.out(1.2, .35)" }); gsap.fromTo(hat, { y: -46 }, { y: 0, duration: .8, ease: "bounce.out" }); } },
  };
  const list = $("#parts"), go = b => { if (b.getAttribute("aria-pressed") === "true") return; press(list, b); act[b.dataset.part](); };
  $$("button", list).forEach(b => { b.setAttribute("aria-pressed", "false"); b.onclick = () => { b.setAttribute("aria-pressed", "false"); go(b); }; b.addEventListener("pointerenter", e => e.pointerType === "mouse" && go(b)); });
  once(list, "top 85%", () => go($("button", list)));
}

/* ---------- The potting shelf: pick three ---------- */
{
  const game = $("#game"), mixed = [3, 0, 5, 1, 4, 2].map(i => data.game[i]), kinds = ["poppy", "daisy", "tulip", "aster", "button", "cosmos"], chosen = new Set(); let done = false;
  game.innerHTML = `<div class="pots"></div><div class="game-foot"><div class="flags" aria-hidden="true"><i></i><i></i><i></i></div><button type="button" class="go" disabled>Place 3 flags</button><p aria-live="polite">Tap a pot to flag it. Tap again to take the flag back.</p></div>`;
  const pots = $(".pots", game), go = $(".go", game), say = $("p", game), flags = $$(".flags i", game);
  const clay = [["M22 176L14 128H106L98 176Z", "M10 114H110V130H10Z", "#c8683f"], ["M20 176Q4 146 20 116H100Q116 146 100 176Z", "M16 108H104V120H16Z", "#3f7f9e"], ["M26 176V116H94V176Z", "M20 108H100V120H20Z", "#d9a13b"], ["M34 176Q10 160 18 116H102Q110 160 86 176Z", "M12 108H108V121H12Z", "#7a5aa8"], ["M18 176L26 116H94L102 176Z", "M22 108H98V120H22Z", "#b5523f"], ["M28 176Q18 140 14 116H106Q102 140 92 176Z", "M8 108H112V122H8Z", "#4f8a5b"]];
  const cards = mixed.map((p, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "pot"; b.setAttribute("aria-pressed", "false");
    const s = make("svg", { viewBox: "-6 0 132 176", preserveAspectRatio: "xMidYMax meet", "aria-hidden": "true" }), f = new Flower(s, { x: 54, y: 122, L: 88, r: 25, lw: 5, kind: kinds[i] });
    const [bowl, rim, c] = clay[i]; make("path", { d: bowl, fill: c }, s); make("path", { d: rim, fill: c }, s); make("path", { d: rim, fill: "#fff", opacity: .22 }, s);
    if (i % 3 === 0) [138, 150].forEach(y => make("path", { d: `M20 ${y}l8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6`, fill: "none", stroke: "#fff", "stroke-width": 2.5, opacity: .5 }, s)); else if (i % 3 === 1) [34, 52, 70, 88].forEach(x => make("circle", { cx: x - 1, cy: 146, r: 4.5, fill: "#fff", opacity: .5 }, s));
    const flag = make("g", { transform: "translate(88 120)" }, s), cloth = make("g", { class: "flag" }, flag); make("path", { d: "M0 0V-62", stroke: "#12352a", "stroke-width": 4, "stroke-linecap": "round" }, cloth); make("path", { d: "M1 -62Q16 -68 34 -56 20 -46 1 -38Z", fill: "#ffd84d", stroke: "#12352a", "stroke-width": 2 }, cloth);
    b.append(s); b.insertAdjacentHTML("beforeend", `<span class="plank"></span><span class="tag"><b>${num(p.impressions)}</b><small>times seen</small><b>${num(p.clicks)}</b><small>${p.clicks === 1 ? "click" : "clicks"}</small><b>Spot ${Math.round(p.position)}</b><small>in the results</small><span class="gap"></span></span>`); pots.append(b);
    if (!calm) b.addEventListener("pointerenter", () => done || gsap.fromTo(pin(f.g, "54 122"), { rotation: -4 }, { rotation: 0, duration: 1.3, ease: "elastic.out(1.3, .3)" }));
    b.onclick = () => {
      if (done) return; const had = chosen.has(i); if (!had && chosen.size === 3) { if (!calm) gsap.fromTo(flags, { x: -4 }, { x: 0, duration: .5, ease: "elastic.out(1.5, .2)" }); return; }
      had ? chosen.delete(i) : chosen.add(i); b.setAttribute("aria-pressed", String(!had));
      if (!calm && !had) { gsap.fromTo(pin(cloth, "0 0"), { y: -70, rotation: 25 }, { y: 0, rotation: 0, duration: .7, ease: "bounce.out" }); gsap.fromTo(s, { transformOrigin: "50% 100%", rotation: -4 }, { rotation: 0, duration: 1, ease: "elastic.out(1.4, .35)", transformOrigin: "50% 100%" }); }
      count();
    };
    return { b, f, p, i };
  });
  const count = () => { const n = 3 - chosen.size; go.disabled = n > 0; go.textContent = n ? `Place ${n === 3 ? "3 flags" : `${n} more`}` : "See what the rule picks"; flags.forEach((f, i) => f.classList.toggle("used", i >= n)); };
  const notes = { busy: "Popular and healthy", deep: "Low clicks are normal down here", small: "Hardly anyone saw it" };
  go.onclick = () => {
    if (done) { done = false; chosen.clear(); cards.forEach(({ b, f }) => { b.className = "pot"; b.disabled = false; b.setAttribute("aria-pressed", "false"); $(".gap", b).textContent = ""; f.to(0, { ease: "back.out(1.6)" }); }); say.textContent = "Tap a pot to flag it. Tap again to take the flag back."; return count(); }
    done = true; let hit = 0; if (innerWidth < 821) pots.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    cards.forEach(({ b, f, p, i }, n) => {
      const gap = p.expected - p.clicks, rule = p.kind === "pick", g = $(".gap", b); if (rule && chosen.has(i)) hit++;
      b.disabled = true; b.classList.toggle("is-rule", rule); g.className = `gap ${rule ? "bad" : "ok"}`;
      g.textContent = rule ? `About ${num(gap)} clicks missing` : gap > 0 ? `${notes[p.kind]}: only about ${num(gap)} missing` : `${notes[p.kind]}: ${num(-gap)} more than expected`;
      f.to(rule ? wilt(p) : gap > 0 ? .12 : 0, { duration: 1.5, delay: n * .1 });
    });
    say.innerHTML = `<strong>You matched ${hit} of the rule's 3.</strong> The page with 0 clicks looks worst, but almost nobody saw it. The page with ${num(data.game[0].clicks)} clicks looks fine, but it should have had about ${num(data.game[0].expected)}. The rule ranks by <mark>how many clicks are missing</mark>, not by how few there are.`;
    go.textContent = "Try again"; if (!calm) ScrollTrigger.refresh();
  };
  if (!calm) ScrollTrigger.create({ trigger: pots, start: "top 80%", once: true, onEnter: () => cards.forEach(({ f, b }, i) => { run(.02, 1, v => f.set(f.w, v), { duration: 1.2, delay: .15 + i * .09, ease: "back.out(1.5)" }); gsap.from($(".tag", b), { rotation: i % 2 ? 9 : -9, transformOrigin: "50% 0", duration: 1.8, delay: i * .07, ease: "elastic.out(1.2, .25)" }); }) });
}

/* ---------- Tulips open, jars fill ---------- */
if (!calm) {
  $$(".tulips").forEach(s => gsap.from($$(".tulip", s), { scaleY: 0, transformOrigin: "50% 100%", duration: 1.1, stagger: .07, ease: "back.out(1.5)", scrollTrigger: { trigger: s, start: "top 78%", once: true } }));
  $$(".jars").forEach(s => $$(".jar", s).forEach((j, i) => {
    gsap.from($$(".fall", j), { y: -230, opacity: 0, duration: 1, stagger: { amount: 1.1 }, delay: i * .15, ease: "bounce.out", scrollTrigger: { trigger: s, start: "top 72%", once: true } });
    gsap.from($$("rect", j)[1], { opacity: 0, duration: 1, delay: .8 + i * .15, scrollTrigger: { trigger: s, start: "top 72%", once: true } });
    j.addEventListener("pointerenter", () => gsap.fromTo(j, { transformOrigin: "50% 100%", rotation: -3 }, { rotation: 0, transformOrigin: "50% 100%", duration: .9, ease: "elastic.out(1.5, .25)", overwrite: "auto" }));
  }));
}

/* ---------- Seed packets ---------- */
{
  const row = $("#packets"), all = $$(".packet", row), names = ["button", "daisy", "poppy", "aster", "cosmos", "daisy", "tulip", "poppy", "aster"];
  $$(".art", row).forEach((a, i) => { const s = canvas(a, 80, 74), f = new Flower(s, { x: 38, y: 74, L: 48, r: 17, lw: 3.5, kind: names[i] }); if (names[i] === "cosmos") f.g.style.filter = "drop-shadow(0 0 1px #c98ba3)"; });
  row.onclick = e => { const b = e.target.closest(".packet"); if (!b) return; const open = b.getAttribute("aria-pressed") !== "true"; all.forEach(x => x.setAttribute("aria-pressed", String(x === b && open))); if (open) b.classList.remove("sealed"); };
  if (!calm) {
    gsap.from(all, { y: -90, rotation: i => i % 2 ? 14 : -14, opacity: 0, duration: 1.5, stagger: .07, ease: "elastic.out(1, .45)", scrollTrigger: { trigger: row, start: "top 82%", once: true } });
    const lis = $$("li", row), swing = lis.map((l, i) => gsap.quickTo(l, "rotation", { duration: .9 + i % 3 * .2, ease: "power2.out" })); gsap.set(lis, { transformOrigin: "50% 0" });
    ScrollTrigger.create({ trigger: row, start: "top bottom", end: "bottom top", onUpdate: t => { swing.forEach(s => s(clamp(t.getVelocity() / 260, -9, 9))); clearTimeout(row.t); row.t = setTimeout(() => swing.forEach(s => s(0)), 90); } });
  }
}

/* ---------- One page, step by step ---------- */
{
  const p = data.hero[0], s = canvas($("#scene"), 600, 620, "xMidYMid meet"), base = 500, full = 300, green = "#5cc28d";
  const cloud = (x, y, k) => { const g = make("g", { opacity: .16 }, s); make("path", { d: "M0 0a22 22 0 0 1 6-43 34 34 0 0 1 64-8 26 26 0 0 1 36 51Z", fill: "#fff", transform: `translate(${x} ${y}) scale(${k})` }, g); if (!calm) live("#scene", gsap.to(g, { x: 60, duration: 14, repeat: -1, yoyo: true, ease: "sine.inOut" })); };
  cloud(330, 230, 1); cloud(20, 300, .7);
  const sunG = make("g", { transform: "translate(118 118)" }, s), rays = make("g", {}, sunG);
  for (let i = 0; i < 12; i++) make("rect", { x: -4, y: -88, width: 8, height: 22, rx: 4, fill: "#ffd84d", transform: `rotate(${i * 30})` }, rays); make("circle", { r: 54, fill: "#ffd84d" }, sunG);
  const label = (x, y, big, small, anchor = "start") => { const g = make("g", {}, s), a = text(g, x, y, big, { class: "num", "text-anchor": anchor }); text(g, x, y + 25, small, { "text-anchor": anchor }); return { g, a }; };
  const seen = label(222, 116, "0", "times seen");
  // Under the ground: soil, stones, roots and a worm
  make("path", { d: `M-600 ${base}H1200V1200H-600Z`, fill: "#2b7a4f" }, s); make("path", { d: `M-600 ${base + 16}Q-300 ${base + 6} 0 ${base + 16}T600 ${base + 14} 1200 ${base + 16}V1200H-600Z`, fill: "#5b3b2a" }, s); make("path", { d: `M-600 ${base + 92}Q-200 ${base + 70} 100 ${base + 92}T700 ${base + 84} 1200 ${base + 92}V1200H-600Z`, fill: "#472c20" }, s);
  [[40, 58, 9], [186, 104, 12], [420, 64, 7], [566, 106, 10], [330, 112, 6], [-120, 70, 12], [720, 60, 11]].forEach(([x, y, r]) => make("ellipse", { cx: x, cy: base + y, rx: r * 1.4, ry: r, fill: "#8a6a55" }, s));
  const worm = make("path", { d: `M400 ${base + 96}q9 -12 18 0t18 0 18 0`, fill: "none", stroke: "#e79aa4", "stroke-width": 7, "stroke-linecap": "round" }, s); if (!calm) live("#scene", gsap.to(worm, { x: 46, scaleX: 1.15, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" }));
  const roots = ["q-6 40 -34 58t-30 40", "q2 46 -4 66t10 46", "q12 34 40 50t26 44", "q-16 22 -48 26", "q18 20 52 22"].map(d => make("path", { d: `M262 ${base}${d}`, fill: "none", stroke: "#d8b995", "stroke-width": 4, "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": "1 1" }, s));
  const near = make("g", {}, s); const others = [52, 108, 164].map((x, i) => new Flower(near, { x, y: base, L: 140 + (i % 2) * 34, r: 25, lw: 6, stem: green }));
  const nearLab = text(s, 24, base + 52, "Its neighbours");
  const main = new Flower(s, { x: 262, y: base, L: 285, r: 50, lw: 11, stem: green });
  const bee = butterfly(s, "#ff9a3d");
  const bar = make("g", {}, s), got = p.clicks / p.expected * full;
  make("rect", { x: 502, y: base - full, width: 58, height: full, rx: 10, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "3 8", "stroke-linecap": "round" }, bar);
  const fill = make("rect", { x: 502, width: 58, rx: 10, fill: "#ee4b86" }, bar), expect = label(531, base - full - 44, num(p.expected), "clicks expected", "middle"), gotL = label(531, base + 52, num(p.clicks), "clicks received", "middle");
  const miss = make("g", {}, s); make("rect", { x: 502, y: base - full, width: 58, height: full - got - 6, rx: 10, fill: "#ffd84d" }, miss);
  text(miss, 0, 0, `${num(p.expected - p.clicks)} missed`, { "text-anchor": "middle", transform: `translate(538 ${base - got - (full - got) / 2}) rotate(-90)`, style: "fill:#12352a;font-size:22px;font-weight:800" });
  const st = { sun: 0, w: 0, lv: 0, near: 0, bar: 0, miss: 0, got: 0, fx: 420, fy: 330 };
  const paint = () => {
    seen.a.textContent = num(p.impressions * st.sun); sunG.setAttribute("transform", `translate(118 118) scale(${mix(.55, 1, st.sun)})`);
    near.setAttribute("opacity", st.near); nearLab.setAttribute("opacity", st.near); others.forEach(o => o.set(.05, Math.max(.02, st.near)));
    main.set(st.w, mix(.5, 1, Math.max(st.bar, st.sun * .3))); roots.forEach(r => r.setAttribute("stroke-dashoffset", 1 - Math.max(st.sun * .4, st.bar)));
    fill.setAttribute("height", Math.max(0, st.lv)); fill.setAttribute("y", base - st.lv); bar.setAttribute("opacity", st.bar); expect.g.setAttribute("opacity", st.bar); miss.setAttribute("opacity", st.miss); gotL.g.setAttribute("opacity", st.got);
    bee.setAttribute("transform", `translate(${st.fx} ${st.fy}) rotate(${(st.fx - 300) / 12})`);
  };
  const steps = { 1: { sun: 1, w: 0, lv: 0, near: 0, bar: 0, miss: 0, got: 0, fx: 420, fy: 330 }, 2: { sun: 1, w: 0, lv: 0, near: 1, bar: 0, miss: 0, got: 0, fx: 130, fy: 290 }, 3: { sun: 1, w: 0, lv: full, near: 1, bar: 1, miss: 0, got: 0, fx: 372, fy: 170 }, 4: { sun: 1, w: wilt(p), lv: got, near: 1, bar: 1, miss: 1, got: 1, fx: 448, fy: 60 } };
  if (calm) { Object.assign(st, steps[4]); paint(); }
  else {
    paint(); live("#scene", gsap.to(pin(rays, "0 0"), { rotation: 360, duration: 60, repeat: -1, ease: "none" }));
    $$(".steps li").forEach((li, i, all) => ScrollTrigger.create({ trigger: li, start: () => innerWidth < 821 ? "top 88%" : "top 62%", end: () => innerWidth < 821 ? "bottom 88%" : "bottom 62%", onToggle: t => { if (!t.isActive) return; all.forEach(x => x.classList.toggle("on", x === li)); gsap.to(st, { ...steps[li.dataset.step], duration: 1.25, ease: "power2.inOut", overwrite: true, onUpdate: paint }); } }));
    $(".steps li").classList.add("on");
  }
}

/* ---------- Grow your own page ---------- */
{
  const bands = Object.entries(data.rates), pos = $("#lab-pos"), imp = $("#lab-imp"), clk = $("#lab-clk"), say = $("#lab-say"), out = id => $(`#${id}-out`);
  const s = canvas($("#lab-art"), 420, 460); make("ellipse", { cx: 210, cy: 424, rx: 176, ry: 26, fill: "#0b2d22" }, s); make("path", { d: "M52 404H368L352 436H68Z", fill: "#c8683f" }, s); make("path", { d: "M40 388H380V410H40Z", fill: "#dd7d50" }, s); make("path", { d: "M76 389Q210 352 344 389Z", fill: "#5b3b2a" }, s);
  let f = null, now = { L: 0, w: 0 }; const flower = make("g", {}, s);
  make("path", { d: "M70 388V176C70 40 350 40 350 176V388", fill: "#fff", "fill-opacity": .07, stroke: "#fff", "stroke-opacity": .75, "stroke-width": 4 }, s); make("path", { d: "M96 330V190Q98 122 150 100", fill: "none", stroke: "#fff", "stroke-opacity": .5, "stroke-width": 7, "stroke-linecap": "round" }, s); make("circle", { cx: 210, cy: 60, r: 13, fill: "none", stroke: "#fff", "stroke-width": 4 }, s);
  const guest = butterfly(s, "#ffd84d"); guest.setAttribute("opacity", 0);
  f = new Flower(flower, { x: 196, y: 380, L: 240, r: 48, lw: 10, stem: "#5cc28d", kind: "poppy" });
  const draw = () => { f.set(now.w, now.L); guest.setAttribute("transform", `translate(${f.tip[0].toFixed(1)} ${(f.tip[1] - 62).toFixed(1)})`); };
  const seenAt = v => { const n = 1000 * Math.pow(600, v / 100), r = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / r) * r; };
  const update = first => {
    const [band, rate] = bands[+pos.value], seen = seenAt(+imp.value), want = seen * rate / 100, got = Math.round(want * clk.value / 100), gap = want - got;
    out("lab-pos").textContent = band; out("lab-imp").textContent = num(seen); out("lab-clk").textContent = num(got); pos.setAttribute("aria-valuetext", `position ${band}`); imp.setAttribute("aria-valuetext", `${num(seen)} times`); clk.setAttribute("aria-valuetext", clicks(got));
    say.innerHTML = Math.round(gap) > 0 ? `Pages like this usually get <strong>about ${clicks(want)}</strong>. Yours is missing <mark>about ${num(gap)}</mark>.` : `Pages like this usually get <strong>about ${clicks(want)}</strong>. Yours is <mark>doing fine</mark>.`;
    const to = { L: mix(.42, 1, clamp(Math.log10(want + 1) / 3.4)), w: clamp(gap / Math.max(want, 1)) * .97 };
    if (calm || first) { Object.assign(now, to); draw(); } else gsap.to(now, { ...to, duration: .7, ease: "back.out(1.4)", overwrite: true, onUpdate: draw });
    if (calm) guest.setAttribute("opacity", gap <= 0 ? 1 : 0); else gsap.to(guest, { opacity: Math.round(gap) <= 0 ? 1 : 0, duration: .5 });
  };
  [pos, imp, clk].forEach(i => i.addEventListener("input", () => update())); update(true);
}

/* ---------- Dandelion clock: one hundred picks ---------- */
{
  const box = $("#hundred"), sw = $("#hundred-switch"), s = canvas(box, 680, 600, "xMidYMid meet"), note = document.createElement("p"), cx = 236, cy = 236, R = 192, rand = dice(7); note.className = "clock-say"; note.setAttribute("aria-live", "polite"); sw.after(note);
  make("path", { d: `M${cx} ${cy}C${cx + 6} 380 ${cx - 34} 470 ${cx - 14} 640`, fill: "none", stroke: "#5f9d57", "stroke-width": 12, "stroke-linecap": "round" }, s);
  make("path", { d: "M218 602C150 560 96 566 40 520 84 604 150 640 218 640ZM224 602C280 548 340 566 396 536 360 610 300 640 224 640Z", fill: "#3f8f57" }, s);
  const back = make("g", {}, s), seeds = Array.from({ length: 100 }, (_, i) => {
    const a = i * 2.39996, r = Math.sqrt((i + .6) / 100) * R, g = make("g", {}, back), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, deg = a * 57.3 + 90;
    const stalk = make("line", { x1: 0, y1: 0, x2: 0, y2: Math.min(r - 16, 46), stroke: "#8c5b69", "stroke-width": 1.6 }, g), tuft = make("path", { d: "M0 0L-11 -9M0 0L-6 -14M0 0L0 -16M0 0L6 -14M0 0L11 -9", fill: "none", stroke: "#a04e68", "stroke-width": 2.4, "stroke-linecap": "round" }, g), dot = make("circle", { r: 2.6, fill: "#6d3246", cy: Math.min(r - 16, 46) }, g);
    return { g, tuft, stalk, dot, x, y, deg, i, t: 0 };
  });
  make("circle", { cx, cy, r: 19, fill: "#7d9a55" }, s);
  // Loose seeds hang in rows on the right, so they can be counted
  seeds.forEach(d => { const k = 99 - d.i, col = k % 5, row = Math.floor(k / 5); d.fx = 462 + col * 45 + (row % 2) * 14 + (rand() - .5) * 8; d.fy = 40 + row * 74 + col * 8 + (rand() - .5) * 8; d.fa = 10 + (rand() - .5) * 34; });
  const put = d => { const t = d.t, arc = Math.sin(t * Math.PI) * -60; d.g.setAttribute("transform", `translate(${mix(d.x, d.fx, t).toFixed(1)} ${(mix(d.y, d.fy, t) + arc).toFixed(1)}) rotate(${mix(d.deg, d.deg > 200 ? 360 + d.fa : d.fa, t).toFixed(1)})`); d.tuft.setAttribute("stroke", t > .5 ? "#d6336c" : "#a04e68"); };
  seeds.forEach(d => { d.deg = ((d.deg % 360) + 360) % 360; put(d); });
  const show = n => { seeds.forEach(d => { const to = d.i < n ? 0 : 1; if (d.to === to) return; d.to = to; run(d.t, to, v => { d.t = v; put(d); }, { duration: to ? 1.7 + rand() : 1.2, delay: rand() * .7, ease: to ? "power1.inOut" : "power2.inOut" }); }); note.textContent = `${n} still missing clicks a month later, ${100 - n} back to normal.`; };
  sw.onclick = e => { const b = e.target.closest("button"); if (b) { press(sw, b); show(+b.dataset.n); } };
  note.textContent = "\u00a0"; once(box, "top 65%", () => show(+$("[aria-pressed=true]", sw).dataset.n));
  if (!calm) { live(box, gsap.to(pin(back, `${cx} ${cy}`), { rotation: 2.2, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut" })); box.addEventListener("pointerdown", () => gsap.fromTo(back, { x: 0 }, { x: 14, duration: .16, yoyo: true, repeat: 3, ease: "sine.inOut" })); }
}

/* ---------- The ladybird on the vine ---------- */
{
  const fig = $("#months"), slide = $("#crawl"), say = $("#crawl-say"), full = { Nov: "November", Dec: "December", Jan: "January", Feb: "February", Mar: "March", Apr: "April" };
  const bugs = $$("svg.wide, svg.narrow", fig).map(s => {
    const pts = $(".line.rule", s).getAttribute("points").split(" ").map(p => p.split(",").map(Number)), g = make("g", {}, s), k = s.classList.contains("narrow") ? .8 : 1.15;
    g.innerHTML = `<g transform="scale(${k}) translate(0 -13)"><path d="M-9 9l-3 6M0 10v6M9 9l3 6" stroke="#12352a" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="2" r="6.5" fill="#12352a"/><path d="M17 -3l6 -7M14 -4l1 -8" stroke="#12352a" stroke-width="1.8" stroke-linecap="round"/><path d="M-15 10A15 15 0 0 1 15 10Z" fill="#e23b3b"/><path d="M0 -5V10" stroke="#12352a" stroke-width="2"/><circle cx="-7" cy="3" r="2.8" fill="#12352a"/><circle cx="7" cy="1" r="2.8" fill="#12352a"/><circle cx="-3.500" cy="-1" r="2" fill="#12352a"/></g>`;
    return { s, g, pts };
  });
  let at = 0, way = 1;
  const crawl = v => {
    way = v < at ? -1 : v > at ? 1 : way; at = v; const i = Math.min(Math.floor(v), data.months.length - 2), t = v - i;
    bugs.forEach(({ g, pts }) => { const [a, b] = [pts[i], pts[i + 1]]; g.setAttribute("transform", `translate(${mix(a[0], b[0], t).toFixed(1)} ${mix(a[1], b[1], t).toFixed(1)}) rotate(${(Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3).toFixed(1)}) scale(${way} 1)`); });
    const [m, rule, cut, best] = data.months[Math.round(v)], line = `${full[m]}: the rule's 50 held <strong class="t-rule">${rule.toFixed(2)}%</strong>, the cutoff's <strong class="t-cut">${cut.toFixed(2)}%</strong>, and the best possible ${best.toFixed(2)}%.`; if (say.dataset.m !== m) { say.dataset.m = m; say.innerHTML = line; slide.setAttribute("aria-valuetext", say.textContent); }
  };
  const walk = to => run(at, to, v => { crawl(v); slide.value = v; }, { duration: .5 + Math.abs(to - at) * .45, ease: "sine.inOut", overwrite: true });
  let trip = null; slide.oninput = () => { trip?.kill?.(); crawl(+slide.value); };
  bugs.forEach(({ s }) => s.addEventListener("click", e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * s.viewBox.baseVal.width; trip?.kill?.(); trip = walk(clamp(Math.round((x - s.dataset.left) / s.dataset.step), 0, data.months.length - 1)); }));
  crawl(0); once(slide, "top 95%", () => { trip = walk(data.months.length - 1); });
  if (!calm) bugs.forEach(({ s }) => {
    const when = { trigger: s, start: "top 72%", once: true };
    $$(".line:not(.best)", s).forEach(l => { const n = 1400; gsap.fromTo(l, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, duration: 2.2, ease: "power1.inOut", scrollTrigger: when }); });
    gsap.from($$(".vine-leaf, .dot", s), { scale: 0, transformOrigin: "0% 50%", duration: .6, stagger: .06, delay: .3, ease: "back.out(2)", scrollTrigger: when });
  });
}

/* ---------- Snail race ---------- */
{
  const lanes = $$("#race .lane[data-v]"), again = $("#again"), rand = Math.random; let off = [];
  const go = () => {
    off.forEach(t => t.kill()); off = [];
    lanes.forEach(l => { const i = $("i", l), b = $("b", l), v = +l.dataset.v, sn = $(".snail", l), set = x => { i.style.setProperty("--v", x / 9); b.style.setProperty("--v", x / 9); b.textContent = `${x.toFixed(2)}%`; }; if (calm) return set(v); set(0); const T = 3.2 + rand() * 1.2;   // each snail stops at its own score, so only the pace is random
      off.push(run(0, v, set, { duration: T, ease: ["sine.inOut", "power1.inOut", "power1.out"][Math.floor(rand() * 3)] }), gsap.fromTo(sn, { transformOrigin: "0% 100%", scaleX: 1 }, { scaleX: 1.14, transformOrigin: "0% 100%", duration: .34, repeat: Math.floor(T / .34 / 2) * 2 - 1, yoyo: true, ease: "sine.inOut" })); });
  };
  if (calm) again.hidden = true; else { lanes.forEach(l => { $("i", l).style.setProperty("--v", 0); $("b", l).style.setProperty("--v", 0); }); again.onclick = go; once("#race", "top 70%", go); }
}

/* ---------- Two giant weeds ---------- */
{
  const s = canvas($("#weeds"), 640, 300), base = 246, bits = make("g", {}, s); let out = 0;
  const small = Array.from({ length: 13 }, (_, i) => new Flower(bits, { x: 26 + i * 49, y: base + 4, L: 44 + (i * 17 % 16), r: 12, lw: 3.2, side: i % 2 ? 1 : -1, kind: ["daisy", "cosmos", "button"][i % 3] }));
  const weed = (x, k) => {
    const hold = make("g", { transform: `translate(${x} ${base}) scale(${k})` }, s), g = make("g", { style: "cursor:pointer" }, hold);
    make("path", { d: "M0 0q-8 24 -26 36M0 0q0 30 4 48M0 0q10 22 28 30", fill: "none", stroke: "#8a6a55", "stroke-width": 5, "stroke-linecap": "round" }, g); make("path", { d: "M0 2C-6 -60 8 -120 0 -196M0 -90C20 -104 36 -122 42 -150M0 -70C-22 -84 -34 -100 -40 -124", fill: "none", stroke: "#56753a", "stroke-width": 9, "stroke-linecap": "round" }, g);
    [[0, 1], [0, -1], [-46, 1], [-60, -1]].forEach(([y, d]) => make("path", { d: `M0 ${y}l${18 * d} -20 2 9 ${20 * d} -16 0 11 ${22 * d} -8 ${-8 * d} 14 ${10 * d} 4 ${-22 * d} 6 ${-18 * d} 2Z`, fill: "#6b8f48" }, g));
    [[0, -196, 1], [42, -150, .72], [-40, -124, .66]].forEach(([a, b, z]) => { const h = make("g", { transform: `translate(${a} ${b}) scale(${z})` }, g); for (let i = -4; i <= 4; i++) make("path", { d: "M-4 0L0 -44 4 0Z", fill: i % 2 ? "#8d55c9" : "#a978dd", transform: `rotate(${i * 13})` }, h); make("ellipse", { cy: 6, rx: 17, ry: 15, fill: "#56753a" }, h); make("path", { d: "M-12 2l6 6 6 -6 6 6 6 -6", fill: "none", stroke: "#a9c97f", "stroke-width": 2.5 }, h); });
    if (!calm) live("#weeds", gsap.fromTo(pin(hold, `${x} ${base}`), { rotation: -1.6 }, { rotation: 1.6, duration: 2.4 + k, repeat: -1, yoyo: true, ease: "sine.inOut" })); return g;
  };
  const weeds = [weed(236, 1), weed(396, .86)];
  make("path", { d: `M0 ${base}Q160 ${base - 8} 320 ${base}T640 ${base - 2}V300H0Z`, fill: "#5b3b2a" }, s); make("path", { d: `M0 ${base}Q160 ${base - 8} 320 ${base}T640 ${base - 2}V${base + 12}Q480 ${base + 6} 320 ${base + 12}T0 ${base + 12}Z`, fill: "#4c9a5c" }, s);
  const sign = make("g", { transform: "translate(548 60)" }, s); make("path", { d: "M-4 60H4V190H-4Z", fill: "#9a6b43" }, sign); make("path", { d: "M-84 -34H84V66H-84Z", fill: "#fff6df", stroke: "#9a6b43", "stroke-width": 5 }, sign); text(sign, 0, -10, "Expected rate", { "text-anchor": "middle", class: "strong" }); const rate = text(sign, 0, 38, "6.1%", { "text-anchor": "middle", class: "big-num" });
  const pull = to => {
    if (to === out) return; run(out ? .6 : 6.1, to ? .6 : 6.1, v => { rate.textContent = `${v.toFixed(1)}%`; }, { duration: 1.1, delay: .4 }); out = to; small.forEach((f, i) => f.to(to ? 0 : .7, { duration: 1, delay: .5 + i * .03, ease: "back.out(1.6)" }));
    weeds.forEach((g, i) => { if (calm) return g.setAttribute("opacity", to ? 0 : 1); gsap.killTweensOf(g); to ? gsap.timeline({ delay: i * .18 }).to(g, { x: 5, duration: .06, repeat: 7, yoyo: true }).to(g, { y: -70, duration: .28, ease: "power3.out" }).to(g, { x: i ? 220 : -220, y: 90, rotation: i ? 80 : -80, opacity: 0, duration: .75, ease: "power1.in" }) : gsap.fromTo(g, { x: 0, y: 230, rotation: 0, opacity: 1 }, { y: 0, duration: 1.1, delay: i * .15, ease: "back.out(1.3)" }); });
  };
  small.forEach(f => f.set(.7));
  const sw = $("#june-switch"), pick = b => { press(sw, b); pull(b.dataset.june === "b" ? 1 : 0); $$("[data-b]").forEach(r => { const t = +r.dataset[b.dataset.june], o = $("b", r), from = parseFloat(o.textContent); $("i", r).style.setProperty("--v", t / r.dataset.peak); run(from, t, v => { o.textContent = v.toFixed(2) + "%"; }, { duration: .9 }); }); };
  sw.onclick = e => { const b = e.target.closest("button"); if (b) pick(b); }; weeds.forEach(g => g.addEventListener("click", () => pick($("[data-june=b]", sw))));
  if (!calm) { const g = $(".hbars"), v = $$("i", g).map(i => [i, i.style.getPropertyValue("--v")]); v.forEach(([i]) => i.style.setProperty("--v", 0)); once(g, "top 85%", () => v.forEach(([i, x], n) => setTimeout(() => i.style.setProperty("--v", x), n * 80))); gsap.from(weeds, { y: 230, duration: 1.3, stagger: .2, ease: "back.out(1.2)", scrollTrigger: { trigger: "#weeds", start: "top 75%", once: true } }); }
}

/* ---------- A rose drops one petal for each limit ---------- */
{
  const s = canvas($("#vase"), 420, 560), items = $$("#drops li"), tones = ["#c2255c", "#e64980", "#d6336c", "#f06595", "#b91f52", "#e8588d"];
  make("path", { d: "M10 520H410", stroke: "#c98ba3", "stroke-width": 6, "stroke-linecap": "round" }, s);
  const top = make("g", {}, s); make("path", { d: "M212 380C206 320 222 262 208 196", fill: "none", stroke: "#4b7f4d", "stroke-width": 9, "stroke-linecap": "round" }, top); make("path", { d: "M211 318C160 316 130 286 118 250 168 250 204 272 211 318ZM214 290C258 286 284 256 292 224 250 226 220 250 214 290Z", fill: "#5f9157" }, top);
  const bloom = make("g", { transform: "translate(208 160)" }, top); make("path", { d: "M-30 26Q0 56 30 26L18 44 0 38-18 44Z", fill: "#4b7f4d" }, bloom);
  const P = "M0 24C-46 10 -50 -38 -20 -56 -4 -64 4 -64 20 -56 50 -38 46 10 0 24Z", outer = items.map((_, i) => { const g = make("g", {}, bloom); make("path", { d: P, fill: tones[i], transform: `rotate(${i * 60 + 30}) translate(0 -20)` }, g); return g; });
  [["#a61e4d", 1], ["#d6336c", .74], ["#8f1740", .46]].forEach(([c, k], j) => [0, 120, 240].forEach(a => make("path", { d: P, fill: c, opacity: .95, transform: `rotate(${a + j * 40}) scale(${k * .72}) translate(0 -12)` }, bloom))); make("path", { d: "M-9 2a9 9 0 1 1 13 7 6 6 0 1 1-6-9", fill: "none", stroke: "#ffb3cb", "stroke-width": 3, "stroke-linecap": "round" }, bloom);
  make("path", { d: "M160 372H260C250 402 292 430 292 470 292 506 262 520 210 520S128 506 128 470C128 430 170 402 160 372Z", fill: "#fff" }, s); make("path", { d: "M133 452Q210 478 287 452M131 474Q210 500 289 474", fill: "none", stroke: "#f3a6c0", "stroke-width": 5 }, s); make("path", { d: "M152 366H268", stroke: "#fff", "stroke-width": 12, "stroke-linecap": "round" }, s);
  const land = [[52, 506], [352, 510], [96, 500], [388, 498], [20, 496], [316, 500]], down = outer.map(() => 0);
  const pose = (i, t) => { const [x, y] = land[i], sway = Math.sin(t * 9 + i) * 26 * (1 - t) * Math.min(1, t * 4); outer[i].setAttribute("transform", `translate(${((x - 208) * t + sway).toFixed(1)} ${((y - 160) * t * t).toFixed(1)}) rotate(${(t * (i % 2 ? 210 : -190)).toFixed(1)}) scale(${mix(1, .62, t).toFixed(3)} ${mix(1, .36, t).toFixed(3)})`); };
  const drop = i => { if (down[i]) return; down[i] = 1; items[i].classList.add("down"); run(0, 1, v => pose(i, v), { duration: 2.1, ease: "sine.in" }); if (!calm) gsap.fromTo(pin(top, "210 380"), { rotation: i % 2 ? 2.5 : -2.5 }, { rotation: down.filter(Boolean).length * .9, duration: 1.6, ease: "elastic.out(1, .4)", overwrite: true }); };
  items.forEach((li, i) => { li.style.setProperty("--c", tones[i]); once(li, "top 72%", () => drop(i)); });
}

/* ---------- The garden map: fifty pages from above ---------- */
{
  const s = canvas($("#plot"), 640, 640, "xMidYMid meet"), list = $("#actions"), whole = [0, 0, 640, 640]; $("#plot").classList.add("map");
  make("rect", { width: 640, height: 640, rx: 34, fill: "#a7d3a0" }, s); for (let i = 0; i < 8; i++) make("rect", { x: i * 80, width: 40, height: 640, fill: "#9ccb95", opacity: .7 }, s);
  make("path", { d: "M-10 392H650M418 -10V392M218 392V650M432 392V650", fill: "none", stroke: "#efdcb8", "stroke-width": 26 }, s); make("circle", { cx: 418, cy: 392, r: 44, fill: "#efdcb8" }, s); make("circle", { cx: 418, cy: 392, r: 30, fill: "#9fd4e8" }, s); const rip = make("circle", { cx: 418, cy: 392, r: 10, fill: "none", stroke: "#fff", "stroke-width": 2.5 }, s); if (!calm) live("#plot", gsap.fromTo(rip, { attr: { r: 4 }, opacity: 1 }, { attr: { r: 27 }, opacity: 0, duration: 2.6, repeat: -1, ease: "power1.out" }));
  const leafy = (g, n, r, c, w = .4) => { for (let i = 0; i < n; i++) make("ellipse", { cy: -r * .58, rx: r * w, ry: r * .48, fill: Array.isArray(c) ? c[i % c.length] : c, transform: `rotate(${i * 360 / n})` }, g); };
  const plant = {
    steady_shortfall: g => { leafy(g, 5, 25, "#4f8f55", .3); leafy(g, 7, 19, ["#b5566f", "#c76a86"], .5); leafy(g, 5, 11, "#94405a", .5); },
    new_page: g => { make("ellipse", { cx: -9, rx: 11, ry: 7, fill: "#7cc84f", transform: "rotate(-22)" }, g); make("ellipse", { cx: 9, rx: 11, ry: 7, fill: "#93d765", transform: "rotate(-22)" }, g); make("circle", { r: 3, fill: "#4f8f3a" }, g); },
    almost_no_clicks: g => { for (let i = 0; i < 7; i++) make("path", { d: "M0 0L3 -12 0 -25-3 -12Z", fill: i % 2 ? "#8d8a78" : "#a8a390", transform: `rotate(${i * 51.4})` }, g); make("circle", { r: 4, fill: "#6c6553" }, g); },
    one_day_spike: g => { for (let i = 0; i < 14; i++) make("path", { d: "M-4 0L0 -30 4 0Z", fill: i % 2 ? "#ffb21f" : "#ffd84d", transform: `rotate(${i * 25.7})` }, g); make("circle", { r: 9, fill: "#a5681a" }, g); },
  };
  const beds = { steady_shortfall: [22, 22, 366, 340, 7, "#6a4531"], new_page: [452, 22, 166, 340, 2, "#7a543c"], almost_no_clicks: [22, 424, 172, 194, 3, "#8a6a4d"], deep_position: [242, 424, 166, 194, 1, "#5d4030"], one_day_spike: [456, 424, 162, 194, 1, "#6a4531"] }, parts = {};
  for (const [code, [x, y, w, h, cols, soil]] of Object.entries(beds)) {
    const g = make("g", { style: "cursor:pointer" }, s), n = data.codes[code] || 0, rows = Math.ceil(n / cols) || 1; make("rect", { x: x - 5, y: y - 5, width: w + 10, height: h + 10, rx: 20, fill: "#d9c39a" }, g); make("rect", { x, y, width: w, height: h, rx: 16, fill: soil }, g);
    const frame = make("rect", { x: x - 5, y: y - 5, width: w + 10, height: h + 10, rx: 20, fill: "none", stroke: "#ffd84d", "stroke-width": 7, opacity: 0 }, g), tops = [];
    for (let r = 0; r < rows * 2; r++) make("path", { d: `M${x + 12} ${y + (r + .5) * h / rows / 2}h${w - 24}`, stroke: "#000", "stroke-opacity": .12, "stroke-width": 4, "stroke-linecap": "round" }, g);
    for (let i = 0; i < n; i++) { const spot = make("g", { transform: `translate(${(x + (i % cols + .5) * w / cols).toFixed(1)} ${(y + (Math.floor(i / cols) + .5) * h / rows).toFixed(1)}) rotate(${i * 37 % 90})` }, g), t = make("g", {}, spot); plant[code](t); tops.push(t); }
    if (!n) text(g, x + w / 2, y + h / 2 + 7, "Empty bed", { "text-anchor": "middle", class: "bed-name" });
    parts[code] = { g, frame, tops, view: [Math.max(0, x - 46), Math.max(0, y - 46), w + 92, h + 92] }; g.addEventListener("click", () => pick($(`[data-code=${code}]`, list)));
  }
  const hat = make("g", {}, s), hatIn = make("g", {}, hat); make("ellipse", { rx: 25, ry: 23, fill: "#e9c46a", stroke: "#12352a", "stroke-width": 2.5 }, hatIn); make("circle", { r: 13, fill: "#f4d98e" }, hatIn); make("circle", { r: 13, fill: "none", stroke: "#d6336c", "stroke-width": 4 }, hatIn);   // the gardener's hat
  let view = whole, spot = [418, 392], zoomed = false; const look = to => { const from = view.slice(); run(0, 1, t => { view = to.map((v, i) => mix(from[i], v, t)); s.setAttribute("viewBox", view.map(v => v.toFixed(1)).join(" ")); }, { duration: 1.2, ease: "power3.inOut" }); };
  const show = (code, zoom) => {
    const [x, y, w, h] = beds[code], from = spot, to = [x + w - 6, y + h - 2]; spot = to;
    for (const k in parts) { parts[k].frame.setAttribute("opacity", k === code ? 1 : 0); if (calm) parts[k].g.setAttribute("opacity", k === code ? 1 : .72); else gsap.to(parts[k].g, { opacity: k === code ? 1 : .72, duration: .5 }); }
    if (!calm) gsap.fromTo(pin(parts[code].tops, "0 0"), { scale: .4, rotation: -50 }, { scale: 1, rotation: 0, duration: .9, stagger: { amount: .5 }, ease: "back.out(2)", overwrite: true });
    run(0, 1, t => hat.setAttribute("transform", `translate(${mix(from[0], to[0], t).toFixed(1)} ${mix(from[1], to[1], t).toFixed(1)}) rotate(${(Math.sin(t * 20) * 9 * (1 - t)).toFixed(1)})`), { duration: 1.2, ease: "power1.inOut" });
    zoomed = zoom; if (zoom) { const [a, b, c, d] = parts[code].view, z = Math.max(c, d); look([clamp(a + c / 2 - z / 2, 0, 640 - z), clamp(b + d / 2 - z / 2, 0, 640 - z), z, z]); } else look(whole);
  };
  const pick = b => { const same = b.getAttribute("aria-pressed") === "true"; press(list, b); show(b.dataset.code, same ? !zoomed : true); };
  list.onclick = e => { const b = e.target.closest("button"); if (b) pick(b); };
  hat.setAttribute("transform", "translate(418 392)"); once("#plot", "top 65%", () => show("steady_shortfall", false));
}

/* ---------- Copy the commands ---------- */
$("#copy").onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($(".code code").textContent.trim()); b.textContent = "Copied"; } catch { b.textContent = "Press Ctrl+C"; getSelection().selectAllChildren($(".code code")); } setTimeout(() => { b.textContent = "Copy"; }, 2200); };

/* ---------- Night garden ---------- */
{
  const box = $("#night"), s = make("svg", { viewBox: "0 0 1400 420", preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true" }), rand = dice(11), names = Object.keys(KINDS), made = []; box.prepend(s);
  const stars = Array.from({ length: 70 }, () => make("circle", { cx: rand() * 1400, cy: rand() * 250, r: .8 + rand() * 1.5, fill: "#fff", opacity: .25 + rand() * .6 }, s));
  const moon = make("g", { transform: "translate(1010 84)" }, s); make("circle", { r: 62, fill: "#fff6d6", opacity: .09 }, moon); make("circle", { r: 42, fill: "#fff1c2" }, moon); [[-12, -8, 8], [14, 10, 6], [4, -20, 4]].forEach(([x, y, r]) => make("circle", { cx: x, cy: y, r, fill: "#ecd998" }, moon));
  make("path", { d: "M0 420V300Q230 220 520 282T1000 262 1400 290V420Z", fill: "#123f39" }, s); make("path", { d: "M0 420V350Q350 292 720 342T1400 326V420Z", fill: "#1a5a42" }, s); const bed = make("g", {}, s);
  const sow = (x, L, end, kind, grow) => { const f = new Flower(bed, { x, y: 424, L, r: 20 + rand() * 6, lw: 5, side: rand() > .5 ? 1 : -1, stem: "#3fae78", kind }); f.end = end; f.set(end, grow); made.push(f); return f; };
  for (let i = 0; i < 22; i++) sow(28 + i * 63 + rand() * 20, 90 + rand() * 90, [0, .1, .85, .05, .5, 0][i % 6], names[i % 6], calm ? 1 : .01);
  const glow = Array.from({ length: 14 }, () => { const g = make("g", {}, s); make("circle", { r: 9, fill: "#ffe98a", opacity: .22 }, g); make("circle", { r: 3, fill: "#fff3b0" }, g); return { g, x: rand() * 1400, y: 180 + rand() * 180, a: rand() * 6, v: .4 + rand() * .6 }; });
  const aim = { x: 0, y: 0, on: 0 }, spot = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; };
  const fly = t => glow.forEach((b, i) => { if (aim.on && i % 2) { b.x += (aim.x + Math.cos(b.a * 3) * 60 - b.x) * .012; b.y += (aim.y + Math.sin(b.a * 5) * 40 - b.y) * .012; } b.g.setAttribute("transform", `translate(${(b.x + Math.sin(t * b.v + b.a) * 46).toFixed(1)} ${(b.y + Math.cos(t * b.v * 1.3 + b.a) * 24).toFixed(1)})`); b.g.setAttribute("opacity", (.45 + Math.sin(t * 1.8 * b.v + b.a * 4) * .5).toFixed(2)); });
  const grow = x => { const f = sow(x, 110 + Math.random() * 100, 0, names[Math.floor(Math.random() * 6)], calm ? 1 : .01); run(.01, 1, v => f.set(0, v), { duration: 1.5, ease: "back.out(1.6)" }); if (made.length > 60) made.shift().g.remove(); };
  $("#plant").onclick = () => { const r = s.getBoundingClientRect(), [a] = spot({ clientX: r.left, clientY: r.top }), [b] = spot({ clientX: r.right, clientY: r.top }); grow(mix(a, b, .06 + Math.random() * .88)); };
  s.addEventListener("click", e => grow(spot(e)[0])); s.addEventListener("pointermove", e => { [aim.x, aim.y] = spot(e); aim.on = 1; }); s.addEventListener("pointerleave", () => { aim.on = 0; });
  fly(0);
  if (!calm) {
    let on = false; ScrollTrigger.create({ trigger: box, start: "top bottom", end: "max", onToggle: t => { on = t.isActive; } }); gsap.ticker.add(t => on && fly(t));
    live(box, gsap.to(stars.filter((_, i) => i % 4 === 0), { opacity: .1, duration: 1.4, stagger: { each: .13, repeat: -1, yoyo: true } })); gsap.from(moon, { y: 130, duration: 2.2, ease: "power2.out", scrollTrigger: { trigger: box, start: "top 85%", once: true } });
    once(box, "top 80%", () => made.forEach((f, i) => run(.01, 1, v => f.set(f.end, v), { duration: 1.4, delay: i * .05, ease: "back.out(1.3)" })));
  }
}
