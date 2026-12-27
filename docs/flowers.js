// Shared by the page's scenes: the data, small helpers, and a flower that can wilt.
export const data = JSON.parse(document.getElementById("garden-data").textContent);
export const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !gsap || !ScrollTrigger;
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const num = n => Math.round(n).toLocaleString("en-US");
export const clicks = n => `${num(n)} ${Math.round(n) === 1 ? "click" : "clicks"}`;
export const wilt = p => clamp(1 - p.clicks / p.expected);   // the share of expected clicks that never came
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const tint = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], t))).join()})`; };
export const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // the same "random" numbers on every visit
if (!calm) { document.documentElement.classList.add("js"); gsap.registerPlugin(ScrollTrigger); }

// Runs a value from a to b, or jumps there when motion is off
export const run = (from, to, set, o = {}) => {
  if (calm) return set(to);
  const s = { v: from };
  return gsap.to(s, { v: to, duration: 1, ease: "power2.inOut", ...o, onUpdate: () => set(s.v) });
};
export const once = (el, start, fn) => calm ? fn() : ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });
// Sets the point an element turns around, once, while it is still at rest: setting it again mid-turn would shift the drawing
const pinned = new WeakSet();
export const pin = (t, svgOrigin) => { gsap.utils.toArray(t).forEach(e => { if (!pinned.has(e)) { pinned.add(e); gsap.set(e, { svgOrigin }); } }); return t; };
export const press = (group, btn) => $$("button", group).forEach(b => b.setAttribute("aria-pressed", String(b === btn)));

const NS = "http://www.w3.org/2000/svg";
export const make = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n; };
export const canvas = (box, w, h, fit = "xMidYMax meet") => make("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: fit, "aria-hidden": "true" }, box);

const TIRED = "#7d9a55";
// n petals, their width and length, the angle between them, and their colours. "closed" flowers stay a cup.
export const KINDS = {
  daisy: { n: 8, rx: .3, ry: .52, at: .62, turn: 45, eye: .3, eyes: "#ffc92e", c: ["#ee4b86", "#f7709f"], dry: "#b38a92" },
  poppy: { n: 5, rx: .52, ry: .5, at: .5, turn: 72, eye: .24, eyes: "#43303c", c: ["#f8623f", "#ff8261"], dry: "#b08a78" },
  aster: { n: 16, rx: .13, ry: .54, at: .66, turn: 22.5, eye: .32, eyes: "#ffc92e", c: ["#8d55c9", "#ab7ae0"], dry: "#948aa3" },
  tulip: { n: 5, rx: .34, ry: .74, at: .66, turn: 14, eye: 0, eyes: "#ffc92e", c: ["#ffb21f", "#ffc957"], dry: "#b9a479", closed: true },
  cosmos: { n: 6, rx: .4, ry: .56, at: .6, turn: 60, eye: .22, eyes: "#ffc92e", c: ["#ffffff", "#ffe3ee"], dry: "#bdb3ae" },
  button: { n: 12, rx: .24, ry: .3, at: .46, turn: 30, eye: .4, eyes: "#c97b12", c: ["#ffd84d", "#ffc92e"], dry: "#b3a070" },
};
export class Flower {
  constructor(parent, { x, y, L, r = L * .2, lw = Math.max(2, L * .045), side = 1, leaves = true, stem = "#1a8a55", kind = "daisy" }) {
    const k = this.k = KINDS[kind];
    Object.assign(this, { x, y, L, r, side, stemColour: stem });
    this.g = make("g", {}, parent);
    this.stem = make("path", { fill: "none", "stroke-width": lw, "stroke-linecap": "round" }, this.g);
    const leaf = k.closed ? `M0 0C${r * .4} ${-r * .9} ${r * 1.7} ${-r * 1.7} ${r * 2.5} ${-r * 1.9}C${r * 2.1} ${-r * .7} ${r} ${r * .3} 0 0Z` : `M0 0C${r * .5} ${-r * .75} ${r * 1.3} ${-r * .7} ${r * 1.75} 0C${r * 1.2} ${r * .3} ${r * .5} ${r * .35} 0 0Z`;
    this.leaves = leaves ? [1, -1].map(() => make("path", { d: leaf }, this.g)) : [];
    this.head = make("g", {}, this.g);
    this.petals = Array.from({ length: k.n }, () => make("ellipse", { cx: 0, cy: -r * k.at, rx: r * k.rx, ry: r * k.ry }, this.head));
    this.eye = make("circle", { r: r * k.eye }, this.head);
    this.set(0);
  }
  set(w, grow = this.grow ?? 1) {
    this.w = w; this.grow = grow;
    const N = 16, L = this.L * Math.max(grow, .001), ds = L / N, k = this.k; let x = this.x, y = this.y, th = 0, d = `M${x.toFixed(1)} ${y.toFixed(1)}`; const pts = [];
    for (let i = 1; i <= N; i++) {
      th = this.side * (.22 * i / N + w * 2.55 * ease(.4, 1, i / N));
      x += Math.sin(th) * ds; y -= Math.cos(th) * ds; pts.push([x, y, th]); d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    this.stem.setAttribute("d", d); const c = tint(this.stemColour, TIRED, w * .6); this.stem.setAttribute("stroke", c);
    this.tip = [x, y];
    this.leaves.forEach((l, i) => {
      const [lx, ly, lt] = pts[i ? 6 : 3], s = i ? -1 : 1;
      l.setAttribute("transform", `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) scale(${(s * grow).toFixed(3)} ${grow.toFixed(3)}) rotate(${mix(k.closed ? -8 : -34, 38, w) + lt * 20 * s})`); l.setAttribute("fill", c);
    });
    this.head.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(th * 57.3).toFixed(1)}) scale(${clamp(grow * 1.6 - .6).toFixed(3)})`);
    const mid = (k.n - 1) / 2;
    this.petals.forEach((p, i) => { p.setAttribute("transform", `rotate(${mix((i - mid) * k.turn, (i - mid) * 88 / k.n, ease(.15, .9, w)).toFixed(1)})`); p.setAttribute("fill", tint(k.c[i % 2], k.dry, w * .8)); });
    this.eye.setAttribute("fill", tint(k.eyes, TIRED, ease(.3, .9, w)));
  }
  to(w, o) { return run(this.w, w, v => this.set(v), { overwrite: true, ...o }); }
}

// Two wings that open and close
export const butterfly = (parent, colour = "#ff9a3d") => {
  const g = make("g", {}, parent), wings = [-1, 1].map(s => { const w = make("g", {}, g); make("path", { d: `M0 0C${s * 6} -16 ${s * 22} -16 ${s * 18} -3C${s * 16} 3 ${s * 6} 3 0 1C${s * 8} 4 ${s * 14} 9 ${s * 9} 14C${s * 4} 16 0 8 0 2Z`, fill: colour }, w); make("circle", { cx: s * 13, cy: -7, r: 2.4, fill: "#fff" }, w); return w; });
  make("rect", { x: -1.4, y: -7, width: 2.8, height: 16, rx: 1.4, fill: "#12352a" }, g);
  if (!calm) gsap.to(pin(wings, "0 0"), { scaleX: .25, duration: .16, repeat: -1, yoyo: true, ease: "sine.inOut" });
  return g;
};
