// The opening field, the tooltips and the page's own motion. The sections live in scenes.js.
import { data, gsap, ScrollTrigger, calm, $, $$, clamp, mix, ease, num, clicks, wilt, press } from "./flowers.js";
import "./scenes.js";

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
  const kinds = [{ n: 10, geo: petalGeo(.78, .46, .16), c: ["#ee4b86", "#f7709f"] }, { n: 6, geo: petalGeo(.8, .78, .22), c: ["#ff6f61", "#ff917f"] }, { n: 16, geo: petalGeo(.8, .24, .12), c: ["#c93fa0", "#e06cc0"], inner: true }], lg = petalGeo(.95, .34, .25), eyeG = new THREE.SphereGeometry(.2, 20, 14), hitG = new THREE.CylinderGeometry(.6, .6, 1, 8);
  const SEG = 18, RAD = 7, tall = Math.max(...data.hero.map(p => p.expected));
  const order = (small ? data.hero.slice(0, 5) : data.hero).map((p, i) => ({ p, i })).sort((a, b) => a.p.expected - b.p.expected);
  const C = c => new THREE.Color(c), dry = C("#a98289"), stemA = C("#23965d"), stemB = C("#86995a"), eyeA = C("#ffc92e"), eyeB = C("#7a6a3c");
  const plants = order.map(({ p, i }, n) => {
    const t = order.length > 1 ? n / (order.length - 1) : .5, nx = mix(-1, .9, t), x = 0, z = (n % 2 ? -1.1 : .9) * (small ? .6 : 1);
    const g = new THREE.Group(); g.position.set(x, height(x, z), z); scene.add(g);
    const pos = new Float32Array((SEG + 1) * RAD * 3), nor = new Float32Array(pos.length), idx = [];
    for (let s = 0; s < SEG; s++) for (let r = 0; r < RAD; r++) { const a = s * RAD + r, b = s * RAD + (r + 1) % RAD; idx.push(a, a + RAD, b, b, a + RAD, b + RAD); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const sm = lam("#23965d"), stem = new THREE.Mesh(geo, sm); stem.castShadow = true; stem.frustumCulled = false; g.add(stem);
    const head = new THREE.Group(); g.add(head);
    const kind = kinds[n % 3], fresh = kind.c.map(C), mats = fresh.map(c => lam(c, { side: THREE.DoubleSide }));
    const petals = Array.from({ length: kind.n }, (_, k) => { const turn = new THREE.Group(), m = new THREE.Mesh(kind.geo, mats[k % 2]); turn.rotation.y = k / kind.n * Math.PI * 2; m.position.z = .06; m.castShadow = true; turn.add(m); head.add(turn); return m; });
    const em = lam("#ffc92e"), eye = new THREE.Mesh(eyeG, em); eye.scale.y = .62; eye.position.y = .07; head.add(eye);
    const cap = new THREE.Mesh(eyeG, sm); cap.scale.set(.75, .6, .75); cap.position.y = -.05; head.add(cap);
    const leaves = [0, 1].map(k => { const l = new THREE.Mesh(lg, lam("#2fa066", { side: THREE.DoubleSide })), t = new THREE.Group(); t.rotation.y = k ? -1.9 : 1.5; l.castShadow = true; t.add(l); g.add(t); return { t, l }; });
    const H = (phone ? 2.9 : 4.75) * p.expected / tall, hit = new THREE.Mesh(hitG, new THREE.MeshBasicMaterial({ visible: false })); hit.scale.y = H + 1; hit.position.y = H / 2; g.add(hit);
    return { p, i, nx, fresh, inner: kind.inner, g, geo, pos, nor, sm, head, mats, petals, em, eye, leaves, hit, H, phi: n === order.length - 1 ? -.1 : (n % 2 ? .62 : -.5) + (rand() - .5) * .3, w: calm ? wilt(p) : 0, grow: calm ? 1 : 0, bump: 1, seed: rand() * 9 };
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
    const tilt = mix(1.32, .2, ease(.1, .95, w)); f.petals.forEach((m, k) => { m.rotation.x = tilt - (f.inner && k % 2 ? .42 * (1 - w) : 0) + (k % 2 ? .09 : 0) + (calm ? 0 : Math.sin(time * 1.7 + k + f.seed) * .025); m.scale.set(mix(1, .62, w), mix(1, .92, w), 1); });
    f.leaves.forEach(({ l }) => { l.rotation.x = mix(.75, 2.05, w); l.scale.setScalar(Math.max(.001, f.grow) * mix(.6, 1.05, f.H / 4.75)); l.material.color.copy(stemA).lerp(stemB, w * .75); });
    f.mats.forEach((m, k) => m.color.copy(f.fresh[k]).lerp(dry, w * .78)); f.sm.color.copy(stemA).lerp(stemB, w * .6); f.em.color.copy(eyeA).lerp(eyeB, w);
  }

  // Loose petals drifting on the wind
  const drift = calm ? null : scatter(petalGeo(.3, .2, .08), lam("#f7709f", { side: THREE.DoubleSide }), small ? 8 : 16, () => ({ p: v3(0, -50, 0), s: v3(1, 1, 1) }));
  const loose = drift ? Array.from({ length: drift.count }, () => ({ x: rand() * 15 - 3, y: rand() * 6, z: rand() * 5 - 2, s: .5 + rand(), a: rand() * 6 })) : [];

  const puff = new THREE.SphereGeometry(1, 20, 14), white = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#dcecf2", emissiveIntensity: .55, fog: false });
  const clouds = (small ? [[phone ? 2.4 : 3, 13.1, .5]] : [[6.4, 12, .55], [12, 8, .62], [15, 10.6, .7]]).map(([x, y, s]) => { const g = new THREE.Group(); [[0, 0, 1.25], [1.3, -.2, .95], [-1.35, -.25, .9], [.5, .5, .9], [2.2, -.45, .55]].forEach(([a, b, r]) => { const m = new THREE.Mesh(puff, white); m.position.set(a, b, 0); m.scale.set(r, r * .78, r * .6); g.add(m); }); g.position.set(x, y, -24); g.userData.x = x; g.scale.setScalar(s); scene.add(g); return g; });
  // Butterflies circle the open flowers, drift down to the meadow when they wilt, and one lands on the flower you choose
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(.1, .34, .42, .4, .4, .12); wing.bezierCurveTo(.4, 0, .24, -.02, .12, -.03); wing.bezierCurveTo(.3, -.08, .32, -.3, .16, -.3); wing.bezierCurveTo(.06, -.28, 0, -.12, 0, 0);
  const wg = new THREE.ShapeGeometry(wing, 10), body = new THREE.CapsuleGeometry(.022, .22, 4, 8), dark = lam("#12352a");
  const flies = ["#ff9a3d", "#5b8def", "#ffd84d", "#b17be0", "#ff9a3d", "#ffffff"].slice(0, small ? 3 : 6).map((c, k) => { const g = new THREE.Group(), w = [1, -1].map(s => { const h = new THREE.Group(), m = new THREE.Mesh(wg, lam(c, { side: THREE.DoubleSide })); m.scale.x = s; h.add(m); g.add(h); return h; }); g.add(new THREE.Mesh(body, dark)); g.position.set(-6 + k * 2.5, 2.4, 1); scene.add(g); return { g, w, k, a: rand() * 6, land: null }; });
  const dusk = { v: 0 }, day = C("#cfeaf4"), low = C("#fbdcc4"), blush = C("#f6d3e4"), home = disc.position.y, goal = v3(0, 0, 0), tone = C("#cfeaf4");
  function weather() { tone.copy(day).lerp(blush, clamp(dusk.v * 2)).lerp(low, clamp(dusk.v * 2 - 1)); scene.fog.color.copy(tone); hero.style.backgroundColor = `#${tone.getHexString()}`; disc.material.color.copy(C("#ffd84d")).lerp(C("#ff9d4d"), dusk.v); if (!small) disc.position.y = home - dusk.v * 2.2; sun.intensity = mix(2.6, 2.1, dusk.v); }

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
    clouds.forEach((c, k) => { if (!calm) c.position.x = c.userData.x + Math.sin(time * .12 + k * 2) * .9; });
    flies.forEach(b => {
      const f = plants[(b.k * 3 + 1) % plants.length], t = time * .55 + b.a, onHead = b.land !== null && plants.find(x => x.i === b.land);
      if (onHead) goal.copy(onHead.g.position).add(onHead.head.position).add(up.clone().multiplyScalar(.32));
      else { goal.copy(f.g.position); goal.x += Math.sin(t) * 1.5; goal.z += Math.cos(t * .8) * 1.1 + .6; goal.y += mix(f.H + (phone ? .1 : .3), 1.1, dusk.v) + Math.sin(t * 2.3) * .35; }
      const near = b.g.position.distanceTo(goal); b.g.position.lerp(goal, calm ? 1 : onHead ? .07 : .025);
      const flap = calm ? .5 : near < .2 && onHead ? .55 + Math.sin(time * 2.2) * .45 : Math.sin(time * 17 + b.a) * .95; b.w[0].rotation.y = -flap; b.w[1].rotation.y = flap;
      b.g.rotation.set(-.5, Math.sin(t) * .6, Math.cos(t) * .4);
    });
    weather(); renderer.render(scene, cam);
  }
  const redraw = () => calm && draw(0);
  new ResizeObserver(size).observe(box); size();
  $(".stage").classList.add("has3d");

  field.open = v => { hero.classList.toggle("dry", !v); if (calm) dusk.v = v ? 0 : 1; else gsap.to(dusk, { v: v ? 0 : 1, duration: 2.2, ease: "sine.inOut", overwrite: true }); plants.forEach((f, n) => { const to = v ? 0 : wilt(f.p); if (calm) f.w = to; else gsap.to(f, { w: to, duration: v ? 1.5 : 1.9, delay: n * .07, ease: v ? "back.out(1.6)" : "power2.inOut", overwrite: "auto" }); }); redraw(); };
  field.select = i => {
    flies[0].land = i; const f = plants.find(f => f.i === i); if (!f) { ring.material.opacity = 0; return redraw(); }
    ring.position.set(f.g.position.x, f.g.position.y + .06, f.g.position.z); ring.material.opacity = 1;
    if (!calm) { gsap.fromTo(ring.scale, { x: .3, y: .3 }, { x: 1, y: 1, duration: .6, ease: "back.out(2.2)" }); gsap.fromTo(f, { bump: 1.32 }, { bump: 1, duration: .9, ease: "elastic.out(1, .45)" }); } redraw();
  };
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), pick = e => { const r = box.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(plants.map(f => f.hit))[0]; return h && plants.find(f => f.hit === h.object); };
  let over = null, last = null;
  box.addEventListener("pointermove", e => { const n = e.clientX / innerWidth * 2 - 1; if (last !== null) kick = clamp(kick + (n - last) * 1.6, -.9, .9); last = n; px = n; const f = pick(e); box.style.cursor = f ? "pointer" : ""; if (f && f !== over && e.pointerType === "mouse") field.show(f.i); over = f; });
  box.addEventListener("pointerleave", () => { px = 0; last = over = null; });
  box.addEventListener("click", e => { const f = pick(e); if (f) field.show(f.i); });

  if (calm) { $(".stage").classList.add("grown"); dusk.v = 1; hero.classList.add("dry"); return draw(0); }
  field.press(1); gsap.from(clouds.map(c => c.scale), { x: .01, y: .01, z: .01, duration: 1.6, stagger: .2, ease: "back.out(1.4)" }); gsap.to(plants, { grow: 1, duration: 1.5, stagger: .08, ease: "back.out(1.25)" });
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

/* ---------- Headings, highlights and the growing vine ---------- */
if (!calm) {
  $$("h2").forEach(h => {   // each word pushes up like a shoot
    const words = h.textContent.trim().split(/\s+/); h.setAttribute("aria-label", words.join(" "));
    h.innerHTML = words.map(w => `<span class="shoot" aria-hidden="true"><span>${w}</span></span>`).join(" ");
    gsap.from($$(".shoot > span", h), { yPercent: 115, rotation: 7, duration: .85, stagger: .055, ease: "back.out(1.5)", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });
  $$("mark").forEach(m => { if (m.closest(".deep, .hero-bar, .game")) return; gsap.fromTo(m, { backgroundSize: "0% .42em" }, { backgroundSize: "100% .42em", duration: .9, ease: "power2.out", scrollTrigger: { trigger: m, start: "top 82%", once: true } }); });
  $$(".edge").forEach(e => gsap.from(e, { scaleY: 0, transformOrigin: "50% 100%", ease: "none", scrollTrigger: { trigger: e.parentElement, start: "top bottom", end: "top 55%", scrub: .4 } }));
  gsap.fromTo("#method", { clipPath: "inset(0% 7% 0% 7% round 4rem)" }, { clipPath: "inset(0% 0% 0% 0% round 0rem)", ease: "none", scrollTrigger: { trigger: "#method", start: "top 95%", end: "top 30%", scrub: true } });
}
{
  const links = new Map($$(".vine a").map(a => [a.hash.slice(1), a])), strip = $(".vine-in");
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; links.forEach(a => a.removeAttribute("aria-current")); const a = links.get(e.target.id); a.setAttribute("aria-current", "true"); strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); }), { rootMargin: "-20% 0px -75% 0px" });
  $$("main > section").forEach(x => io.observe(x));
  const vine = $(".grow i"), bee = $(".bee"), far = () => { const t = clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)); vine.style.transform = `scaleX(${t})`; bee.style.transform = `translateX(${t * (document.documentElement.clientWidth - 30)}px)`; }; addEventListener("scroll", far, { passive: true }); far();
}
document.fonts?.ready.then(() => !calm && ScrollTrigger.refresh());
