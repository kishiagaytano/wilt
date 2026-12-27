// Brings the paper's garden to life. Every number comes from the data block in index.html.
const data = JSON.parse(document.getElementById("garden-data").textContent);
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !gsap || !ScrollTrigger;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const num = n => Math.round(n).toLocaleString("en-US"), times = n => n === 1 ? "once" : `${num(n)} times`;
const clicks = n => `${num(n)} ${n === 1 ? "click" : "clicks"}`;
const wilt = p => clamp(1 - p.clicks / p.expected);   // the share of expected clicks that never came
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tint = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], t))).join()})`; };
const FRESH = "#ee4b86", DRY = "#b38a92", STEM = "#1a8a55", TIRED = "#7d9a55";
if (!calm) { document.documentElement.classList.add("js"); gsap.registerPlugin(ScrollTrigger); }

// Runs a value from a to b, or jumps there when motion is off
const run = (from, to, set, o = {}) => {
  if (calm) return set(to);
  const s = { v: from };
  return gsap.to(s, { v: to, duration: 1, ease: "power2.inOut", ...o, onUpdate: () => set(s.v) });
};
const once = (el, start, fn) => calm ? fn() : ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });

/* ---------- One flower, drawn in SVG ---------- */
const NS = "http://www.w3.org/2000/svg";
const make = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.append(n); return n; };
class Flower {
  constructor(parent, { x, y, L, r = L * .2, lw = Math.max(2, L * .045), side = 1, leaves = true, stem = STEM }) {
    Object.assign(this, { x, y, L, r, side, stemColour: stem });
    this.g = make("g", {}, parent);
    this.stem = make("path", { fill: "none", "stroke-width": lw, "stroke-linecap": "round" }, this.g);
    this.leaves = leaves ? [1, -1].map(() => make("path", { d: `M0 0C${r * .5} ${-r * .75} ${r * 1.3} ${-r * .7} ${r * 1.75} 0C${r * 1.2} ${r * .3} ${r * .5} ${r * .35} 0 0Z` }, this.g)) : [];
    this.head = make("g", {}, this.g);
    this.petals = Array.from({ length: 8 }, () => make("ellipse", { cx: 0, cy: -r * .62, rx: r * .3, ry: r * .52 }, this.head));
    this.eye = make("circle", { r: r * .3 }, this.head);
    this.set(0);
  }
  set(w, grow = this.grow ?? 1) {
    this.w = w; this.grow = grow;
    const N = 16, L = this.L * Math.max(grow, .001), ds = L / N; let x = this.x, y = this.y, th = 0, d = `M${x.toFixed(1)} ${y.toFixed(1)}`; const pts = [];
    for (let i = 1; i <= N; i++) {
      th = this.side * (.22 * i / N + w * 2.55 * ease(.4, 1, i / N));
      x += Math.sin(th) * ds; y -= Math.cos(th) * ds; pts.push([x, y, th]); d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    this.stem.setAttribute("d", d); const c = tint(this.stemColour, TIRED, w * .6); this.stem.setAttribute("stroke", c);
    this.tip = [x, y];
    this.leaves.forEach((l, i) => {
      const [lx, ly, lt] = pts[i ? 6 : 3], s = i ? -1 : 1;
      l.setAttribute("transform", `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) scale(${(s * grow).toFixed(3)} ${grow.toFixed(3)}) rotate(${mix(-34, 38, w) + lt * 20 * s})`); l.setAttribute("fill", c);
    });
    this.head.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(th * 57.3).toFixed(1)}) scale(${clamp(grow * 1.6 - .6).toFixed(3)})`);
    this.petals.forEach((p, i) => { const a = mix(i * 45 - 157.5, (i - 3.5) * 11, ease(.15, .9, w)); p.setAttribute("transform", `rotate(${a.toFixed(1)})`); p.setAttribute("fill", tint(i % 2 ? FRESH : "#f7709f", DRY, w * .8)); });
    this.eye.setAttribute("fill", tint("#ffc92e", TIRED, ease(.3, .9, w)));
  }
  to(w, o) { return run(this.w, w, v => this.set(v), { overwrite: true, ...o }); }
}
const canvas = (box, w, h) => make("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "xMidYMax meet" }, box);

/* ---------- Key: how to read the garden ---------- */
$$("[data-icon]").forEach(el => {
  const s = canvas(el, 54, 64), k = el.dataset.icon;
  if (k === "fresh") new Flower(s, { x: 22, y: 64, L: 46, r: 14, lw: 3.5 });
  if (k === "wilt") new Flower(s, { x: 14, y: 64, L: 66, r: 15, lw: 3.5 }).set(.9);
  if (k === "sun") { make("circle", { cx: 27, cy: 32, r: 13, fill: "#ffc92e" }, s); for (let i = 0; i < 8; i++) make("rect", { x: 25, y: 8, width: 4, height: 8, rx: 2, fill: "#ffc92e", transform: `rotate(${i * 45} 27 32)` }, s); }
  if (k === "can") make("path", { d: "M14 26h24v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4ZM38 40l10-16 4 2-14 26ZM14 30C2 28 2 50 14 48v-4c-6 1-6-11 0-10ZM18 26c0-12 16-12 16 0h-4c0-7-8-7-8 0Z", fill: "#2f6fdb" }, s);
});

/* ---------- Tooltips and defined words ---------- */
const tip = $("#tip"); let tipFor = null;
const place = (x, y) => { const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = clamp(x - w / 2, 8, Math.max(8, document.documentElement.clientWidth - w - 8)) + "px"; tip.style.top = (y - h - 14 < 8 ? y + 22 : y - h - 14) + "px"; };
const showTip = (el, x, y) => { tipFor = el; tip.textContent = el.dataset.tip; tip.classList.add("on"); place(x, y); };
const hideTip = () => { tipFor = null; tip.classList.remove("on"); };
$$("[data-tip]").forEach(el => {
  const word = el.classList.contains("term"), at = () => { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top + (word ? 0 : 20)); };
  if (word) { el.setAttribute("aria-label", `${el.textContent}: ${el.dataset.tip}`); el.addEventListener("click", at); el.addEventListener("pointerenter", at); }
  else el.addEventListener("pointermove", e => showTip(el, e.clientX, e.clientY));
  el.addEventListener("pointerleave", hideTip); el.addEventListener("focus", at); el.addEventListener("blur", hideTip);
});
addEventListener("keydown", e => e.key === "Escape" && hideTip()); addEventListener("scroll", () => { if (!tipFor) return; if (tipFor !== document.activeElement) return hideTip(); const r = tipFor.getBoundingClientRect(); place(r.left + r.width / 2, r.top); }, { passive: true });

const press = (group, btn) => $$("button", group).forEach(b => b.setAttribute("aria-pressed", String(b === btn)));

/* ---------- Opening field ---------- */
const field = { select() {}, open() {} };
{
  const text = $("#flower-text"), sw = $("#hero-switch"); let at = -1;
  const show = i => {
    at = (i + data.hero.length) % data.hero.length; const p = data.hero[at];
    text.innerHTML = `<span>People saw this page <strong>${num(p.impressions)} times</strong> in March 2026. We expected about <strong>${clicks(p.expected)}</strong>. It got <mark>${num(p.clicks)}</mark>.</span>`;
    field.select(at);
  };
  field.show = show;
  $("#next").onclick = () => show(at + 1); $("#prev").onclick = () => show(at < 0 ? -1 : at - 1);
  sw.onclick = e => { const b = e.target.closest("button"); if (b) { field.touched = true; press(sw, b); field.open(+b.dataset.open); } };
  field.press = v => press(sw, $(`[data-open="${v}"]`, sw));
}
import("three").then(THREE => { try { growField(THREE); } catch (e) { flat(e); } }, flat);
function flat() { $(".stage").classList.add("no3d"); }

function growField(THREE) {
  const box = $("#field"), hero = $(".hero");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; box.append(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 120);
  scene.fog = new THREE.Fog("#cfeaf4", 24, 62);
  scene.add(new THREE.HemisphereLight("#ffffff", "#9ad19a", 2.1));
  const sun = new THREE.DirectionalLight("#fff3d0", 2.6); sun.position.set(9, 13, 9); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -6, far: 40 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(sun);
  const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const shape = box.clientWidth / box.clientHeight, small = shape < 1.05, phone = shape < .8, rand = (() => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  // The ground is one very large ball, so height at any spot can be worked out
  const R = 70, height = (x, z) => Math.sqrt(Math.max(0, R * R - x * x - z * z)) - R;
  const ground = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), lam("#7cc47f")); ground.position.y = -R; ground.receiveShadow = true; scene.add(ground);
  [[-17, -30, 17, "#a5d9a0"], [15, -36, 21, "#93cf97"]].forEach(([x, z, r, c]) => { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), lam(c)); h.position.set(x, -r - 4.2 + r * .42, z); h.scale.y = .8; scene.add(h); });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(small ? 1.7 : 2.5, 48), new THREE.MeshBasicMaterial({ color: "#ffd84d", fog: false })); disc.position.set(phone ? 7 : small ? 8 : 12, phone ? 4.6 : small ? 12 : 11.2, -26); scene.add(disc);

  // Grass that sways in the shader
  const clock = { value: 0 }, gust = { value: 0 };
  const sway = m => { m.onBeforeCompile = s => { s.uniforms.uT = clock; s.uniforms.uG = gust; s.vertexShader = "uniform float uT, uG;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z; transformed.x += (sin(uT * 1.5 + ph) * .1 + uG * .5) * position.y * position.y;`); }; return m; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const scatter = (geo, mat, n, spot, colours) => { const im = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { const { p, s, rot = [0, rand() * 6.3, 0] } = spot(i); im.setMatrixAt(i, m4.compose(p, q.setFromEuler(e3.set(...rot)), s)); if (colours) im.setColorAt(i, new THREE.Color(colours[Math.floor(rand() * colours.length)])); } scene.add(im); return im; };
  const blade = new THREE.BufferGeometry(); blade.setAttribute("position", new THREE.Float32BufferAttribute([-.05, 0, 0, .05, 0, 0, 0, 1, 0], 3)); blade.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, .3, 0, 1, .3, 0, 1, .3], 3));
  scatter(blade, sway(lam("#ffffff", { side: THREE.DoubleSide })), small ? 1500 : 4200, () => { const x = (rand() - .5) * 34, z = 5 - rand() * 20; return { p: v3(x, height(x, z), z), s: v3(1, .25 + rand() * .5, 1) }; }, ["#5fb36a", "#6cbd72", "#8fd08c", "#52a75f"]);
  // Little meadow flowers, for scenery only
  const face = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = .11 + .07 * Math.abs(Math.cos(a * 2.5)); face[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const spots = Array.from({ length: small ? 34 : 90 }, () => { const x = (rand() - .5) * 30, z = 3.4 - rand() * 17; return v3(x, height(x, z) + .35 + rand() * .35, z); });
  scatter(new THREE.ShapeGeometry(face), lam("#ffffff", { side: THREE.DoubleSide }), spots.length, i => ({ p: spots[i], s: v3(1, 1, 1), rot: [-.5, 0, rand() * 6] }), ["#ffffff", "#ffffff", "#ffe27a", "#fff3c4"]);
  scatter(new THREE.SphereGeometry(.055, 10, 8), lam("#ffc02e"), spots.length, i => ({ p: spots[i].clone().add(v3(0, .015, .03)), s: v3(1, 1, .7) }));

  // Petal and leaf shape, hinged at the base and cupped a little
  const petalGeo = (len, wide, cup) => { const g = new THREE.PlaneGeometry(1, 1, 6, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) * 2, v = a.getY(i) + .5, w = Math.pow(Math.sin(Math.PI * Math.pow(clamp(v, .02, .985), .72)), .62); a.setXYZ(i, u * w * wide / 2, v * len - (v > .9 ? Math.abs(Math.cos(u * 3)) * .03 : 0), cup * (u * u * w * .5 + v * v * .6)); } g.computeVertexNormals(); return g; };
  const pg = petalGeo(.78, .46, .16), lg = petalGeo(.95, .34, .25), eyeG = new THREE.SphereGeometry(.2, 20, 14), hitG = new THREE.CylinderGeometry(.6, .6, 1, 8);
  const SEG = 18, RAD = 7, tall = Math.max(...data.hero.map(p => p.expected));
  const order = (small ? data.hero.slice(0, 5) : data.hero).map((p, i) => ({ p, i })).sort((a, b) => a.p.expected - b.p.expected);
  const C = c => new THREE.Color(c), fresh = [C("#ee4b86"), C("#f7709f")], dry = C("#a98289"), stemA = C("#23965d"), stemB = C("#86995a"), eyeA = C("#ffc92e"), eyeB = C("#7a6a3c");
  const plants = order.map(({ p, i }, n) => {
    const t = order.length > 1 ? n / (order.length - 1) : .5, nx = mix(-1, .9, t), x = 0, z = (n % 2 ? -1.1 : .9) * (small ? .6 : 1);
    const g = new THREE.Group(); g.position.set(x, height(x, z), z); scene.add(g);
    const pos = new Float32Array((SEG + 1) * RAD * 3), nor = new Float32Array(pos.length), idx = [];
    for (let s = 0; s < SEG; s++) for (let r = 0; r < RAD; r++) { const a = s * RAD + r, b = s * RAD + (r + 1) % RAD; idx.push(a, a + RAD, b, b, a + RAD, b + RAD); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const sm = lam("#23965d"), stem = new THREE.Mesh(geo, sm); stem.castShadow = true; stem.frustumCulled = false; g.add(stem);
    const head = new THREE.Group(); g.add(head);
    const mats = fresh.map(c => lam(c, { side: THREE.DoubleSide }));
    const petals = Array.from({ length: 10 }, (_, k) => { const turn = new THREE.Group(), m = new THREE.Mesh(pg, mats[k % 2]); turn.rotation.y = k / 10 * Math.PI * 2; m.position.z = .06; m.castShadow = true; turn.add(m); head.add(turn); return m; });
    const em = lam("#ffc92e"), eye = new THREE.Mesh(eyeG, em); eye.scale.y = .62; eye.position.y = .07; head.add(eye);
    const cap = new THREE.Mesh(eyeG, sm); cap.scale.set(.75, .6, .75); cap.position.y = -.05; head.add(cap);
    const leaves = [0, 1].map(k => { const l = new THREE.Mesh(lg, lam("#2fa066", { side: THREE.DoubleSide })), t = new THREE.Group(); t.rotation.y = k ? -1.9 : 1.5; l.castShadow = true; t.add(l); g.add(t); return { t, l }; });
    const H = (phone ? 2.9 : 4.75) * p.expected / tall, hit = new THREE.Mesh(hitG, new THREE.MeshBasicMaterial({ visible: false })); hit.scale.y = H + 1; hit.position.y = H / 2; g.add(hit);
    return { p, i, nx, g, geo, pos, nor, sm, head, mats, petals, em, eye, leaves, hit, H, phi: n === order.length - 1 ? -.1 : (n % 2 ? .62 : -.5) + (rand() - .5) * .3, w: calm ? wilt(p) : 0, grow: calm ? 1 : 0, bump: 1, seed: rand() * 9 };
  });
  hitG.computeBoundingSphere();
  const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .68, 48), new THREE.MeshBasicMaterial({ color: "#ffd84d", transparent: true, opacity: 0 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);

  const up = v3(0, 1, 0), T = v3(0, 0, 0), B = v3(0, 0, 0), Nn = v3(0, 0, 0), P = v3(0, 0, 0);
  function pose(f, time) {
    const w = f.w, L = f.H * Math.max(f.grow, .001), ds = L / SEG, sw = calm ? 0 : Math.sin(time * 1.1 + f.seed) * .035 + gust.value * .32;
    const dir = v3(Math.sin(f.phi), 0, Math.cos(f.phi)); B.crossVectors(up, dir); P.set(0, 0, 0);
    for (let s = 0; s <= SEG; s++) {
      const u = s / SEG, th = mix(.95 * ease(.72, 1, u), 2.75 * ease(.42, 1, u), w) + .06 * u, lean = sw * u * u * (1 + w * .6);
      T.copy(up).multiplyScalar(Math.cos(th)).addScaledVector(dir, Math.sin(th)); T.x += lean; T.normalize(); Nn.crossVectors(B, T).normalize();
      if (s) P.addScaledVector(T, ds);
      const rad = mix(.075, .042, u) * Math.min(1, f.grow * 2);
      for (let r = 0; r < RAD; r++) { const a = r / RAD * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), k = (s * RAD + r) * 3; for (let d = 0; d < 3; d++) { const q = "xyz"[d], v = B[q] * c + Nn[q] * n; f.nor[k + d] = v; f.pos[k + d] = P[q] + v * rad; } }
      f.leaves.forEach(({ t }, i) => { if (s === (i ? 6 : 3)) t.position.copy(P); });
    }
    f.geo.attributes.position.needsUpdate = f.geo.attributes.normal.needsUpdate = true;
    f.head.position.copy(P); f.head.quaternion.setFromUnitVectors(up, T); f.head.scale.setScalar(clamp(f.grow * 2 - 1, .001) * mix(.82, 1.12, f.H / 4.75) * f.bump);
    const tilt = mix(1.32, .2, ease(.1, .95, w)); f.petals.forEach((m, k) => { m.rotation.x = tilt + (k % 2 ? .09 : 0) + (calm ? 0 : Math.sin(time * 1.7 + k + f.seed) * .025); m.scale.set(mix(1, .62, w), mix(1, .92, w), 1); });
    f.leaves.forEach(({ l }) => { l.rotation.x = mix(.75, 2.05, w); l.scale.setScalar(Math.max(.001, f.grow) * mix(.6, 1.05, f.H / 4.75)); l.material.color.copy(stemA).lerp(stemB, w * .75); });
    f.mats.forEach((m, k) => m.color.copy(fresh[k]).lerp(dry, w * .78)); f.sm.color.copy(stemA).lerp(stemB, w * .6); f.em.color.copy(eyeA).lerp(eyeB, w);
  }

  // Loose petals drifting on the wind
  const drift = calm ? null : scatter(petalGeo(.3, .2, .08), lam("#f7709f", { side: THREE.DoubleSide }), small ? 8 : 16, () => ({ p: v3(0, -50, 0), s: v3(1, 1, 1) }));
  const loose = drift ? Array.from({ length: drift.count }, () => ({ x: rand() * 15 - 3, y: rand() * 6, z: rand() * 5 - 2, s: .5 + rand(), a: rand() * 6 })) : [];

  let gone = 0, px = 0, want = 0, kick = 0, on = true;
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .9 ? 34 : 30; cam.updateProjectionMatrix();
    const half = clamp(17 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect - (small ? .95 : 1.3), 1, 6.4);
    plants.forEach(f => { const x = f.nx * half; f.g.position.x = x; f.g.position.y = height(x, f.g.position.z); });
    draw(clock.value); };
  function draw(time) {
    clock.value = time; want += (px - want) * .05; kick *= .94; gust.value += (kick - gust.value) * .08;
    cam.position.set(want * .9, 3.5 + gone * 4, 17 - gone * 3); cam.lookAt(want * .25, 3.35 - gone * 1.6, 0);
    plants.forEach(f => pose(f, time));
    loose.forEach((l, i) => { l.x += (.006 + gust.value * .1) * l.s; l.y -= .006 * l.s; if (l.y < -1 || Math.abs(l.x) > 14) { l.x = -4 + rand() * 14; l.y = 6 + rand(); } drift.setMatrixAt(i, m4.compose(P.set(l.x + Math.sin(time * .8 + l.a) * .5, l.y, l.z), q.setFromEuler(e3.set(time * l.s + l.a, time * .6, l.a)), T.set(1, 1, 1))); }); if (drift) drift.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  const redraw = () => calm && draw(0);
  new ResizeObserver(size).observe(box); size();
  $(".stage").classList.add("has3d");

  field.open = v => { plants.forEach((f, n) => { const to = v ? 0 : wilt(f.p); if (calm) f.w = to; else gsap.to(f, { w: to, duration: v ? 1.5 : 1.9, delay: n * .07, ease: v ? "back.out(1.6)" : "power2.inOut", overwrite: "auto" }); }); redraw(); };
  field.select = i => {
    const f = plants.find(f => f.i === i); if (!f) { ring.material.opacity = 0; return redraw(); }
    ring.position.set(f.g.position.x, f.g.position.y + .06, f.g.position.z); ring.material.opacity = 1;
    if (!calm) { gsap.fromTo(ring.scale, { x: .3, y: .3 }, { x: 1, y: 1, duration: .6, ease: "back.out(2.2)" }); gsap.fromTo(f, { bump: 1.32 }, { bump: 1, duration: .9, ease: "elastic.out(1, .45)" }); } redraw();
  };
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), pick = e => { const r = box.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(plants.map(f => f.hit))[0]; return h && plants.find(f => f.hit === h.object); };
  let over = null, last = null;
  box.addEventListener("pointermove", e => { const n = e.clientX / innerWidth * 2 - 1; if (last !== null) kick = clamp(kick + (n - last) * 1.6, -.9, .9); last = n; px = n; const f = pick(e); box.style.cursor = f ? "pointer" : ""; if (f && f !== over && e.pointerType === "mouse") field.show(f.i); over = f; });
  box.addEventListener("pointerleave", () => { px = 0; last = over = null; });
  box.addEventListener("click", e => { const f = pick(e); if (f) field.show(f.i); });

  if (calm) { $(".stage").classList.add("grown"); return draw(0); }
  field.press(1); gsap.to(plants, { grow: 1, duration: 1.5, stagger: .08, ease: "back.out(1.25)" });
  gsap.delayedCall(2.9, () => { if (!field.touched) { field.press(0); field.open(0); } });
  ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top", onUpdate: s => { gone = s.progress; }, onToggle: s => { on = s.isActive || scrollY < 5; } });
  // On a slow device, drop the shadows and extra sharpness before the motion turns choppy
  let slow = 0, seen = 0;
  gsap.ticker.add((t, dt) => {
    if (!on || document.hidden) return;
    if (seen < 150 && ++seen > 30) { slow += dt > 34; if (seen === 150 && slow > 60) { renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; scene.traverse(o => o.material && (o.material.needsUpdate = true)); size(); } }
    draw(t);
  });
}

/* ---------- Pick three ---------- */
{
  const game = $("#game"), mixed = [3, 0, 5, 1, 4, 2].map(i => data.game[i]), chosen = new Set(); let done = false;
  game.innerHTML = `<div class="pots"></div><div class="game-foot"><button type="button" class="go" disabled>Choose 3 pages</button><p aria-live="polite">Tap a page to choose it. Tap again to put it back.</p></div>`;
  const pots = $(".pots", game), go = $(".go", game), say = $("p", game);
  const cards = mixed.map((p, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "pot"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<b>${num(p.impressions)}</b><small>times seen</small><b>${num(p.clicks)}</b><small>${p.clicks === 1 ? "click" : "clicks"}</small><b>Spot ${Math.round(p.position)}</b><small>in the results</small><span class="gap"></span>`;
    const s = make("svg", { viewBox: "0 0 120 120", preserveAspectRatio: "xMidYMax meet", "aria-hidden": "true" }); b.prepend(s);
    const f = new Flower(s, { x: 52, y: 120, L: 82, r: 23, lw: 5, side: 1 }); pots.append(b);
    b.onclick = () => { if (done) return; chosen.has(i) ? chosen.delete(i) : chosen.size < 3 && chosen.add(i); b.setAttribute("aria-pressed", String(chosen.has(i))); if (!calm && chosen.has(i)) gsap.fromTo(s, { rotation: -5 }, { rotation: 0, duration: 1, ease: "elastic.out(1.4, .35)", transformOrigin: "50% 100%" }); count(); };
    return { b, f, p, i };
  });
  const count = () => { const n = 3 - chosen.size; go.disabled = n > 0; go.textContent = n ? `Choose ${n === 3 ? "3 pages" : `${n} more`}` : "See what the rule picks"; };
  const notes = { busy: "Popular and healthy", deep: "Low clicks are normal down here", small: "Hardly anyone saw it" };
  go.onclick = () => {
    if (done) { done = false; chosen.clear(); cards.forEach(({ b, f }) => { b.className = "pot"; b.disabled = false; b.setAttribute("aria-pressed", "false"); $(".gap", b).textContent = ""; f.to(0, { ease: "back.out(1.6)" }); }); say.textContent = "Tap a page to choose it. Tap again to put it back."; return count(); }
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
}

/* ---------- One page, step by step ---------- */
{
  const p = data.hero[0], s = canvas($("#scene"), 600, 620), base = 540, full = 330;
  s.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const sunG = make("g", { transform: "translate(118 118)" }, s), rays = make("g", {}, sunG);
  for (let i = 0; i < 12; i++) make("rect", { x: -4, y: -88, width: 8, height: 22, rx: 4, fill: "#ffd84d", transform: `rotate(${i * 30})` }, rays); make("circle", { r: 54, fill: "#ffd84d" }, sunG);
  const label = (x, y, big, small, anchor = "start") => { const g = make("g", {}, s), a = make("text", { x, y, class: "num", "text-anchor": anchor }, g), b = make("text", { x, y: y + 25, "text-anchor": anchor }, g); a.textContent = big; b.textContent = small; return { g, a }; };
  const seen = label(222, 116, "0", "times seen");
  make("rect", { x: 0, y: base, width: 1800, height: 700, fill: "#2b7a4f", transform: "translate(-600 0)" }, s);
  const near = make("g", {}, s), others = [52, 108, 164].map((x, i) => new Flower(near, { x, y: base, L: 150 + (i % 2) * 34, r: 25, lw: 6, stem: "#5cc28d" }));
  const nearLab = label(24, base + 24, "", ""); nearLab.a.remove(); $("text", nearLab.g).textContent = "Neighbours in the results";
  const main = new Flower(s, { x: 262, y: base, L: 300, r: 50, lw: 11, stem: "#5cc28d" });
  const bar = make("g", {}, s), H = h => h / p.expected * full, got = H(p.clicks);
  make("rect", { x: 502, y: base - full, width: 58, height: full, rx: 10, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "3 8", "stroke-linecap": "round" }, bar);
  const fill = make("rect", { x: 502, width: 58, rx: 10, fill: "#ee4b86" }, bar), expect = label(531, base - full - 44, num(p.expected), "clicks expected", "middle"), gotL = label(531, base + 48, num(p.clicks), "clicks received", "middle");
  const miss = make("g", {}, s); make("rect", { x: 502, y: base - full, width: 58, height: full - got - 6, rx: 10, fill: "#ffd84d" }, miss);
  const mt = make("text", { "text-anchor": "middle", transform: `translate(538 ${base - got - (full - got) / 2}) rotate(-90)`, style: "fill:#12352a;font-size:22px;font-weight:800" }, miss); mt.textContent = `${num(p.expected - p.clicks)} missed`;
  const level = v => { fill.setAttribute("height", Math.max(0, v)); fill.setAttribute("y", base - v); };
  const st = { sun: 0, w: 0, lv: 0, near: 0, bar: 0, miss: 0, got: 0 };
  const paint = () => { seen.a.textContent = num(p.impressions * st.sun); sunG.setAttribute("transform", `translate(118 118) scale(${mix(.55, 1, st.sun)})`); near.setAttribute("opacity", st.near); nearLab.g.setAttribute("opacity", st.near); others.forEach(o => o.set(.05, Math.max(.02, st.near))); main.set(st.w, mix(.5, 1, Math.max(st.bar, st.sun * .3))); level(st.lv); bar.setAttribute("opacity", st.bar); expect.g.setAttribute("opacity", st.bar); miss.setAttribute("opacity", st.miss); gotL.g.setAttribute("opacity", st.got); };
  const steps = { 1: { sun: 1, w: 0, lv: 0, near: 0, bar: 0, miss: 0, got: 0 }, 2: { sun: 1, w: 0, lv: 0, near: 1, bar: 0, miss: 0, got: 0 }, 3: { sun: 1, w: 0, lv: full, near: 1, bar: 1, miss: 0, got: 0 }, 4: { sun: 1, w: wilt(p), lv: got, near: 1, bar: 1, miss: 1, got: 1 } };
  if (calm) { Object.assign(st, steps[4]); paint(); }
  else {
    paint(); gsap.to(rays, { rotation: 360, svgOrigin: "0 0", duration: 60, repeat: -1, ease: "none" });
    $$(".steps li").forEach((li, i, all) => ScrollTrigger.create({ trigger: li, start: () => innerWidth < 821 ? "top 88%" : "top 62%", end: () => innerWidth < 821 ? "bottom 88%" : "bottom 62%", onToggle: t => { if (!t.isActive) return; all.forEach(x => x.classList.toggle("on", x === li)); gsap.to(st, { ...steps[li.dataset.step], duration: 1.25, ease: "power2.inOut", overwrite: true, onUpdate: paint }); } }));
    $(".steps li").classList.add("on");
  }
}

/* ---------- One hundred picks ---------- */
{
  const box = $("#hundred"), sw = $("#hundred-switch"), cols = 20, s = canvas(box, cols * 35, 100 / cols * 71 + 1), note = document.createElement("p"); box.append(note);
  const fl = Array.from({ length: 100 }, (_, i) => { const f = new Flower(s, { x: 10 + (i % cols) * 35, y: 66 + Math.floor(i / cols) * 71, L: 46, r: 13, lw: 3.2, leaves: false }); f.want = 0; return f; });
  const show = n => { fl.forEach((f, i) => { const to = i < n ? .92 : 0; if (f.want === to) return; f.want = to; f.to(to, { duration: .9, delay: (i % cols) * .02 + Math.floor(i / cols) * .05 }); }); note.textContent = `${n} still missing clicks a month later, ${100 - n} back to normal.`; };
  sw.onclick = e => { const b = e.target.closest("button"); if (b) { press(sw, b); show(+b.dataset.n); } };
  note.textContent = "\u00a0"; once(box, "top 70%", () => show(+$("[aria-pressed=true]", sw).dataset.n));
}

/* ---------- Bars and lines ---------- */
$$(".hbars").forEach(g => { if (calm) return; const v = $$("i", g).map(i => [i, i.style.getPropertyValue("--v")]); v.forEach(([i]) => i.style.setProperty("--v", 0)); once(g, "top 80%", () => v.forEach(([i, x], n) => setTimeout(() => i.style.setProperty("--v", x), n * 70))); });
$("#june-switch").onclick = e => { const b = e.target.closest("button"); if (!b) return; press($("#june-switch"), b); $$("[data-b]").forEach(r => { const t = +r.dataset[b.dataset.june], out = $("b", r), from = parseFloat(out.textContent); $("i", r).style.setProperty("--v", t / r.dataset.peak); run(from, t, v => { out.textContent = v.toFixed(2) + "%"; }, { duration: .8 }); }); };
if (!calm) {
  $$("figure svg").forEach(s => {
    const poly = $$(".line", s), bars = $$(".bar", s), wide = s.closest("#recommendations");
    poly.forEach(l => { const n = l.getTotalLength?.() || 0; if (n && !l.classList.contains("best")) gsap.fromTo(l, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", scrollTrigger: { trigger: s, start: "top 75%", once: true } }); });
    if ($(".dot", s)) gsap.from($$(".dot", s), { scale: 0, transformOrigin: "50% 50%", duration: .4, stagger: .04, ease: "back.out(2)", scrollTrigger: { trigger: s, start: "top 75%", once: true } });
    if (bars.length) gsap.from(bars, { [wide ? "scaleX" : "scaleY"]: 0, transformOrigin: wide ? "0 50%" : "50% 100%", duration: .9, stagger: .06, ease: "back.out(1.3)", scrollTrigger: { trigger: s, start: "top 80%", once: true } });
  });
  $$("mark").forEach(m => { if (m.closest(".deep, .hero-bar, .game")) return; gsap.fromTo(m, { backgroundSize: "0% .42em" }, { backgroundSize: "100% .42em", duration: .9, ease: "power2.out", scrollTrigger: { trigger: m, start: "top 82%", once: true } }); });
  $$("h2").forEach(h => gsap.from(h, { y: 28, opacity: 0, duration: .8, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 90%", once: true } }));
  ScrollTrigger.batch(".pot, .facts li, .cols li", { start: "top 92%", once: true, onEnter: b => gsap.from(b, { y: 24, opacity: 0, duration: .6, stagger: .07, ease: "power2.out", clearProps: "transform,opacity" }) });
}

/* ---------- The bed of fifty ---------- */
{
  const plot = $("#plot"), list = $("#actions"), s = canvas(plot, 560, 430), codes = $$("button", list).flatMap(b => Array(data.codes[b.dataset.code] || 0).fill(b.dataset.code));
  const fl = codes.map((c, i) => { const f = new Flower(s, { x: 14 + (i % 10) * 54, y: 82 + Math.floor(i / 10) * 86, L: 62, r: 17, lw: 4, leaves: false }); f.code = c; f.set(.85); return f; });
  const show = c => { fl.forEach((f, i) => { const on = f.code === c; if (calm) f.g.setAttribute("opacity", on ? 1 : .22); else { gsap.to(f.g, { opacity: on ? 1 : .2, duration: .4 }); if (on) gsap.fromTo(f.g, { scale: .8 }, { scale: 1, svgOrigin: `${f.x} ${f.y}`, duration: .8, delay: (i % 10) * .025, ease: "elastic.out(1, .5)", overwrite: "auto" }); } }); };
  list.onclick = e => { const b = e.target.closest("button"); if (b) { press(list, b); show(b.dataset.code); } };
  once(plot, "top 75%", () => show("steady_shortfall"));
}

/* ---------- Closing meadow and growing vine ---------- */
{
  const s = make("svg", { viewBox: "0 0 1400 240", preserveAspectRatio: "xMidYMax slice" }, $("#meadow")); make("path", { d: "M0 240V168Q350 96 720 160T1400 140V240Z", fill: "#1a5a42" }, s);
  const fl = Array.from({ length: 24 }, (_, i) => { const f = new Flower(s, { x: 30 + i * 58, y: 240, L: 92 + (i * 37 % 60), r: 20, lw: 5, side: i % 2 ? 1 : -1, stem: "#3fae78" }); f.end = [0, .1, .85, .05, .5, 0][i % 6]; f.set(f.end, calm ? 1 : .01); return f; });
  if (!calm) ScrollTrigger.create({ trigger: "#meadow", start: "top 95%", once: true, onEnter: () => fl.forEach((f, i) => run(.01, 1, v => f.set(f.end, v), { duration: 1.4, delay: i * .04, ease: "power2.out" })) });
  const links = new Map($$(".vine a").map(a => [a.hash.slice(1), a])), strip = $(".vine-in");
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; links.forEach(a => a.removeAttribute("aria-current")); const a = links.get(e.target.id); a.setAttribute("aria-current", "true"); strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); }), { rootMargin: "-20% 0px -75% 0px" });
  $$("main section").forEach(x => io.observe(x));
  const vine = $(".grow i"), far = () => { vine.style.transform = `scaleX(${clamp(scrollY / (document.documentElement.scrollHeight - innerHeight))})`; }; addEventListener("scroll", far, { passive: true }); far();
}
document.fonts?.ready.then(() => !calm && ScrollTrigger.refresh());
