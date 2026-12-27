// Genesis: the night pond where proofs are made. The same set and the same gestures serve the climax of the chapter and the challenge.
// Batches arrive on the water as sealed paper lanterns, provers work above their lotus, proofs join their slot in the chain of settlement.
import { THREE, PAL, G, Builder, xf, mesh, glowMat, glow, lum, canvasTex, newMat } from '../core/kit.js';
import { patch } from '../core/env.js';
import { damp, clamp } from '../core/noise.js';
import { gemMat, proverGeo } from './genesis_lotus.js';

const BRASS = '#d3a662', BRASSL = '#e8c788', V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const WATER = 0.42, POOL = 10.9, POOL_Z = 1.2;

// ---------- fingerprints: a shape and a colour, so that everybody can tell them apart ----------
/** pale colour for dark grounds, deep colour for paper */
const INK = [['#ffc24d', '#c97700'], ['#86b6ff', '#2459e0'], ['#93e67a', '#23853a'], ['#ffa6c8', '#c93a78'], ['#c8abff', '#6f3bd6'], ['#ffffff', '#17364e']];
export const SIGS = INK.length;
const shapes = [
  (x, r) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * 0.62 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } }, // sun
  (x, r) => { x.moveTo(0, -r * 1.08); x.bezierCurveTo(r * 0.5, -r * 0.35, r * 0.82, 0, r * 0.82, r * 0.3); x.arc(0, r * 0.3, r * 0.82, 0, Math.PI); x.bezierCurveTo(-r * 0.82, 0, -r * 0.5, -r * 0.35, 0, -r * 1.08); }, // drop
  (x, r) => { x.moveTo(-r, r * 0.75); x.quadraticCurveTo(-r * 0.95, -r * 0.95, r, -r * 0.9); x.quadraticCurveTo(r * 0.95, r * 0.95, -r, r * 0.75); }, // leaf
  (x, r) => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2, c = Math.cos(a) * r * 0.66, d = Math.sin(a) * r * 0.66; x.moveTo(c + r * 0.47, d); x.arc(c, d, r * 0.47, 0, TAU); } x.moveTo(r * 0.24, 0); x.arc(0, 0, r * 0.24, 0, TAU, true); }, // flower
  (x, r) => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * 0.46 : r * 1.1; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } }, // star
  (x, r) => { x.arc(0, 0, r, 0.55, TAU - 0.55, false); x.arc(r * 0.52, 0, r * 0.62, -0.98, 0.98, true); }, // moon
];
/** number and fingerprint of a batch. kind: 'paper' (sealed batch), 'gem' (its proof), 'slot' (its place), 'fake' */
export function faceTex(kind, n, sig) {
  return canvasTex(192, 192, x => {
    const paper = kind === 'paper', slot = kind === 'slot', fake = kind === 'fake', col = INK[sig][paper ? 1 : 0]; x.textAlign = 'center'; x.lineJoin = 'round';
    if (kind === 'gem' || fake) { const g = x.createRadialGradient(96, 80, 10, 96, 96, 92); g.addColorStop(0, fake ? '#4a1636' : '#0d4c55'); g.addColorStop(1, fake ? '#1c0c26' : '#05222f'); x.fillStyle = g; x.beginPath(); x.arc(96, 96, 90, 0, TAU); x.fill(); x.lineWidth = 7; x.strokeStyle = fake ? '#ff8f7a' : '#baffea'; if (fake) x.setLineDash([20, 12]); x.beginPath(); x.arc(96, 96, 86, 0, TAU); x.stroke(); x.setLineDash([]); }
    x.save(); x.translate(96, paper ? 50 : 52); x.beginPath(); shapes[sig](x, paper ? 35 : 32); x.closePath(); x.lineWidth = 9; x.strokeStyle = paper ? '#fffdf2' : '#05222fcc'; x.stroke(); x.fillStyle = col; x.globalAlpha = slot ? 0.92 : 1; x.fill(); x.restore();
    x.font = `800 ${paper ? 100 : 92}px "Google Sans Flex Rounded", sans-serif`; x.fillStyle = paper ? '#123146' : slot ? '#dcebff' : '#ffffff'; x.fillText(String(n), 96, paper ? 166 : 156);
  });
}
const FACE = new THREE.PlaneGeometry(1, 1);
/** flat drawing that always looks at the player */
function face(kind, n, sig, size) { const m = patch(new THREE.MeshBasicMaterial({ map: faceTex(kind, n, sig), transparent: true, depthWrite: false }), { rim: 0 }), f = new THREE.Mesh(FACE, m); m.color.setScalar(kind === 'paper' ? 0.95 : 1.12); f.scale.setScalar(size); f.renderOrder = 4; f.free = () => { m.map.dispose(); m.dispose(); }; return f; }

// ---------- things to carry ----------
let KIT = null; const kit = () => KIT ||= (() => {
  const roofG = (r, h, y, b) => { const L = new THREE.LatheGeometry([[r * 1.32, -0.02], [r * 1.24, 0.05], [r * 0.7, h * 0.42], [r * 0.24, h * 0.82], [0.03, h]].map(p => new THREE.Vector2(...p)), 4).toNonIndexed(); L.computeVertexNormals(); b.add(L, '#c4574f', xf(0, y, 0, 0, Math.PI / 4, 0, 1, 1, 0.86), 'plain'); for (const s of [-1, 1]) for (const z of [-1, 1]) b.add(G.cyl(0.022, 0.03, Math.hypot(r, h) * 1.05, 5), BRASSL, xf(s * r * 0.9, y + 0.04, z * r * 0.78, -z * 0.92, 0, s * 0.98), 'brass'); b.add(G.sph(0.09, 8, 6), BRASSL, xf(0, y + h + 0.05, 0), 'brass'); }; // a sealed batch: a paper lantern on its little raft, tied with a cord and a wax seal
  const raft = new Builder(); raft.add(G.cyl(0.8, 0.62, 0.18, 12), '#7d4f3f', xf(0, -0.1, 0), 'wood'); raft.add(G.cyl(0.88, 0.86, 0.07, 14), '#b57a55', xf(0, 0.06, 0), 'wood'); for (const s of [-1, 1]) for (const z of [-1, 1]) raft.add(G.box(0.075, 1.12, 0.075), '#8a5540', xf(s * 0.56, 0.68, z * 0.42), 'wood');
  for (const y of [0.15, 1.24]) raft.add(G.box(1.22, 0.08, 0.94), '#8a5540', xf(0, y, 0), 'wood'); roofG(0.76, 0.32, 1.27, raft);
  const paper = new Builder(); paper.glow(G.rbox(1.08, 1.04, 0.8, 0.05, 1), (x, y) => (new THREE.Color('#fff2c4').lerp(new THREE.Color('#ffc46e'), clamp(0.95 - y * 0.95))), xf(0, 0.7, 0), 1.18);
  const seal = new Builder(); seal.add(G.cyl(0.17, 0.19, 0.07, 9), '#c23a4e', xf(0.5, 0.2, 0.46, Math.PI / 2 - 0.2), 'plain');
  const lit = raft.build().userData.lit, wax = seal.build().userData.lit, big = new Builder(); // a heavy batch carries more transactions: a second storey
  big.add(G.box(1.0, 0.1, 0.78), '#8a5540', xf(0, 1.6, 0), 'wood'); for (const s of [-1, 1]) for (const z of [-1, 1]) big.add(G.box(0.07, 0.5, 0.07), '#8a5540', xf(s * 0.42, 1.88, z * 0.3), 'wood'); big.add(G.box(0.98, 0.07, 0.76), '#8a5540', xf(0, 2.13, 0), 'wood'); roofG(0.6, 0.26, 2.16, big); const bigP = new Builder(); bigP.glow(G.rbox(0.82, 0.46, 0.6, 0.05, 1), '#ffd98a', xf(0, 1.87, 0), 1.25);
  const cut = new THREE.LatheGeometry([[0, 0.34], [0.5, 0.32], [0.8, 0.08], [0.82, -0.02], [0.5, -0.4], [0, -0.62]].map(p => new THREE.Vector2(...p)), 10).toNonIndexed(); cut.rotateX(Math.PI / 2); cut.computeVertexNormals();
  return { lit: lit.geometry, mat: lit.material, wax: wax.geometry, paper: paper.build().userData.glow, big: big.build().userData.lit.geometry, bigP: bigP.build().userData.glow.geometry, cut, gem: gemMat({ lit: 1, a: '#38ecc0', b: '#0a5a62' }), bad: gemMat({ lit: 0.9, a: '#4fcf9c', b: '#5a1238', hi: '#ff6a55', bend: 2.4 }) };
})();
/** a sealed batch on the water */
export function lantern(n, sig, big = false) { const K = kit(), g = new THREE.Group(), a = mesh(K.lit, K.mat, {}), p = new THREE.Mesh(K.paper.geometry, K.paper.material), f = face('paper', n, sig, 0.98); f.position.set(0, 0.69, 0.415); g.add(a, p, new THREE.Mesh(K.wax, K.mat), f); if (big) g.add(mesh(K.big, K.mat, {}), new THREE.Mesh(K.bigP, K.paper.material)); const h = glow('#ffb35c', 2.5, 0.11); h.position.y = 0.6; g.add(h); Object.assign(g, { n, sig, big, free: f.free, halo: h }); return g; }
/** a proof: a cut stone that carries the number and the fingerprint of its batch */
export function proof(n, sig, fake = false) { const K = kit(), g = new THREE.Group(), i = new THREE.Group(), c = new THREE.Mesh(K.cut, fake ? K.bad : K.gem), f = face(fake ? 'fake' : 'gem', n, sig, 1.18); f.position.z = 0.36; i.add(c, f); const h = glow(fake ? PAL.bad : PAL.zk, 3, 0.4); h.position.z = -0.3; g.add(h, i); Object.assign(g, { n, sig, fake, inner: i, cut: c, free: f.free, halo: h }); return g; }

// ---------- the water ----------
const WAT = { surf: `
    vec2 wp = vOP.xz; vec2 g = 0.050 * vec2(cos(wp.x * 1.3 + uTime * 0.9 + sin(wp.y * 0.9 + uTime * 0.3)), cos(wp.y * 1.5 - uTime * 0.8 + sin(wp.x * 0.8)));
    vec4 nz = texture2D(tNoise, wp * 0.075 + uTime * vec2(0.009, 0.005)), nw = texture2D(tNoise, wp * 0.10 - uTime * vec2(0.006, 0.010) + 0.4); g += (vec2(nz.b, nw.b) - 0.5) * 0.24;
    for (int i = 0; i < 6; i++) { vec4 q = uRip[i]; vec2 d = wp - q.xy; float L = length(d), w = L - q.z * 2.9; g += d / max(L, 0.05) * cos(w * 5.5) * exp(-w * w * 2.2) * q.w; }
    sysN = normalize(vec3(-g.x, 1.0, -g.y)); float rr = length(wp); diffuseColor.rgb = mix(vec3(0.022, 0.115, 0.190), vec3(0.020, 0.050, 0.150), smoothstep(2.0, 10.0, rr));
    float ca = pow(clamp(1.0 - abs(nz.g - nw.g) * 4.5, 0.0, 1.0), 6.0) * smoothstep(0.40, 0.70, nw.r); diffuseColor.rgb += vec3(0.04, 0.22, 0.24) * ca * 0.55 * smoothstep(11.0, 6.0, rr);`,
frag: `{ vec3 R = reflect(sysV, sysN); R.y = abs(R.y) + 0.04; float F = pow(clamp(1.0 + dot(sysV, sysN), 0.0, 1.0), 3.0); outgoingLight += skyBase(normalize(R)) * (0.10 + 0.55 * F); vec2 wp = vOP.xz + sysN.xz * 2.6; float rr = length(vOP.xz);
    for (int i = 0; i < 4; i++) { vec4 q = uPool[i]; vec2 d = (wp - q.xy) * vec2(1.0, 0.62); outgoingLight += uPoolC[i] * q.w * exp(-dot(d, d) / q.z); }
    vec2 wl = vOP.xz + sysN.xz * vec2(2.2, 4.6);
    #ifndef PONDLITE
    for (int i = 0; i < 5; i++) { vec4 q = uLant[i]; vec2 d = (wl - q.xy - vec2(0.0, 1.5)) * vec2(1.25, 0.55); outgoingLight += vec3(1.0, 0.50, 0.17) * q.z * exp(-dot(d, d)); }
    float an = atan(wl.y, wl.x) / 6.28318 * 8.0 - 0.4, k = (fract(an) - 0.5) * rr * 0.785; outgoingLight += vec3(1.0, 0.48, 0.16) * 0.26 * exp(-k * k * 3.4) * smoothstep(7.4, 10.8, rr);
    #endif
    outgoingLight += vec3(0.16, 0.95, 0.72) * uLotus * exp(-wl.x * wl.x * 0.055) * smoothstep(3.0, -11.0, wl.y);
    outgoingLight += uKeyCol * 0.06 * pow(max(dot(sysN, normalize(uKeyDir - sysV)), 0.0), 90.0) * sysSh; }` };
function water(lite) {
  const V4 = (n, z) => ({ value: Array.from({ length: n }, () => new THREE.Vector4(0, 0, z, 0)) }), uni = { uRip: V4(6, 99), uPool: V4(4, 3), uLant: V4(5, 0), uPoolC: { value: Array.from({ length: 4 }, () => new THREE.Color(PAL.zk)) }, uLotus: { value: 0.22 } };
  const m = patch(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { rim: 0, surf: WAT.surf, extraFrag: WAT.frag, pars: (lite ? '#define PONDLITE\n' : '') + 'uniform vec4 uRip[6], uPool[4], uLant[5]; uniform vec3 uPoolC[4]; uniform float uLotus;', uni, key: 'lotuspond' + (lite ? 'l' : '') }), w = new THREE.Mesh(new THREE.CircleGeometry(POOL, 56).rotateX(-Math.PI / 2), m); w.receiveShadow = true; w.position.set(0, WATER, POOL_Z); let k = 0;
  w.drop = (x, z, s = 0.3) => { uni.uRip.value[k].set(x, z - POOL_Z, 0.15, s); k = (k + 1) % 6; }; w.lamp = (i, x, z, on) => uni.uPool.value[i].set(x, z - POOL_Z, 2.6, on); w.lantern = (i, x, z, on) => uni.uLant.value[i]?.set(x, z - POOL_Z, on, 0); w.lotus = k => { uni.uLotus.value = k; };
  w.step = dt => { for (const q of uni.uRip.value) { q.z += dt; q.w *= Math.exp(-1.5 * dt); } }; return w;
}
const pad = r => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0.22, TAU - 0.22, false); s.lineTo(r * 0.12, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 18 }).rotateX(-Math.PI / 2); };
/** kerb of the pond, small lamps, lily pads, buds, reeds, the sluice where batches come in */
function shore(veg) {
  const b = new Builder(), n = 40; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, w = TAU * (POOL + 0.32) / n - 0.05, x = Math.cos(a0) * (POOL + 0.32), z = Math.sin(a0) * (POOL + 0.32); if (z < -7.6) continue; b.add(G.rbox(0.66, 0.62, w, 0.07, 1), i % 2 ? '#9b9ac6' : '#8785b4', xf(x, 0.32, z, 0, -a0), 'stone'); if (i % 5 === 2) { b.add(G.cyl(0.13, 0.17, 0.3, 8), BRASS, xf(x, 0.62, z), 'brass'); b.glow(G.sph(0.17, 8, 6), PAL.lamp, xf(x, 1.03, z), 1.9); b.add(G.cone(0.2, 0.14, 8), BRASS, xf(x, 1.13, z), 'brass'); } }
  b.add(G.tor(POOL + 0.02, 0.05, 5, 72).rotateX(Math.PI / 2), BRASSL, xf(0, 0.6, 0), 'brass'); const g = b.build(); g.position.z = POOL_Z; const leaf = new Builder(), R = i => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); }, p1 = pad(1);
  for (let i = 0; i < 30 * veg; i++) { const a = R(i) * TAU, r = POOL * (0.72 + 0.24 * R(i + 50)), x = Math.cos(a) * r, z = Math.sin(a) * r + POOL_Z; if (z > 6 || z < -5.6 || Math.abs(x) < 6.6) continue; const s = 0.3 + 0.5 * R(i + 9); leaf.add(p1, ['#2f8a72', '#3d9f7a', '#27755f'][i % 3], xf(x, 0.0, z, 0, R(i + 3) * 6, 0, s, 1, s), 'leaf'); if (i % 3 === 0) for (let k = 0; k < 6; k++) leaf.add(G.cone(0.1, 0.42, 4), k % 2 ? '#ffe3f0' : '#f7fff9', xf(x + Math.cos(k) * 0.1, 0.1, z + Math.sin(k) * 0.1, Math.sin(k) * 0.5, 0, -Math.cos(k) * 0.5), 'leaf'); }
  const lg = leaf.g.length ? leaf.build() : new THREE.Group(); lg.position.y = WATER; return { g, lg };
}

// ---------- the provers ----------
const petalGeo = (() => { let P = null; return () => P ||= (() => { const h = 1.42, w = 0.47, nu = 4, nv = 6, pos = [], col = [], idx = [], c = new THREE.Color(), A = new THREE.Color('#1fae92'), B = new THREE.Color('#dffaf0'), C = new THREE.Color('#ffc6e2'); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, hw = w * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * Math.pow(v, 0.82))), 0.75) * (v > 0.99 ? 0 : 1); pos.push(u * hw, h * v, 0.42 * Math.sin(Math.PI * v * 0.9) - 0.42 * u * u * hw + 0.2 * v * v * v); c.copy(A).lerp(B, Math.min(1, v * 1.7)).lerp(C, Math.max(0, v * 1.6 - 0.75)); if (Math.abs(u) < 0.1) c.multiplyScalar(0.86); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; idx.push(a, b, e, a, e, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })(); })();
/** eye of a prover: round, busy, happy, asleep or sly. One small drawing made by the shader. */
export function eye(color = PAL.zk) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: lum(color, 1.5) }, uM: { value: new THREE.Vector4(1, 0, 0, 0) }, uB: { value: 0 }, uL: { value: new THREE.Vector2() }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 uC; uniform vec4 uM; uniform float uB, uT; uniform vec2 uL; varying vec2 vU;
    float sm(float d){ return smoothstep(0.05, -0.05, d); }
    void main(){ float r = length(vU); if (r > 1.0) discard; vec2 p = vU - uL * 0.26; p.y /= max(0.08, 1.0 - uB); float d = length(p);
      float roundE = sm(d - 0.52), work = sm(length(p * vec2(0.86, 1.9)) - 0.55) * (0.72 + 0.28 * sin(vU.x * 9.0 - uT * 9.0)), h = length(p - vec2(0.0, -0.22)), happy = sm(abs(h - 0.52) - 0.13) * smoothstep(-0.16, -0.04, p.y), sly = sm(d - 0.56) * smoothstep(0.02, -0.06, p.y - 0.10 - p.x * 0.42);
      float e = roundE * uM.x + work * uM.y + happy * uM.z + sly * uM.w; float gl = sm(length(p - vec2(0.17, 0.2)) - 0.13) * uM.x; vec3 c = mix(vec3(0.028, 0.04, 0.12), uC, clamp(e, 0.0, 1.0)) + vec3(1.0) * gl * 0.9 + uC * 0.10 * (1.0 - r); gl_FragColor = vec4(c, smoothstep(1.0, 0.93, r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), m), T = [1, 0, 0, 0]; let nb = 2 + Math.random() * 3, bl = 0; q.mood = k => { for (let i = 0; i < 4; i++) T[i] = i === k ? 1 : 0; q.is = k; }; q.gaze = (x, y) => m.uniforms.uL.value.set(x, y); q.tint = c => m.uniforms.uC.value.copy(lum(c, 1.5));
  q.step = (dt, t) => { const v = m.uniforms.uM.value, a = 1 - Math.exp(-16 * dt); v.x += (T[0] - v.x) * a; v.y += (T[1] - v.y) * a; v.z += (T[2] - v.z) * a; v.w += (T[3] - v.w) * a; m.uniforms.uT.value = t; nb -= dt; if (nb < 0) { bl = 1; nb = 1.6 + Math.random() * 3.4; } bl = Math.max(0, bl - dt * 7); m.uniforms.uB.value = q.is === 0 ? Math.sin(bl * Math.PI) * 0.95 : 0; }; q.mood(0); return q;
}
/** a prover that dances: body, eye with moods, small light under it */
export function dancer(sly = false) {
  const p = proverGeo(), g = new THREE.Group(), b = new THREE.Group(), lit = mesh(sly ? impGeo() : p.lit, new Builder().add(G.box(), '#fff').build().userData.lit.material), e = eye(sly ? PAL.bad : PAL.zk); e.position.set(0, 0.02, 1.03); e.renderOrder = 3; b.add(lit, new THREE.Mesh(sly ? impGeo.glow : p.tip, p.glowMat), e); g.add(b); Object.assign(g, { body: b, eye: e, spin: 0, hop: 0, sq: 0 }); return g;
}
/** the forger: the same machine gone wrong, crooked horns and moth wings */
function impGeo() { if (impGeo.lit) return impGeo.lit; const b = new Builder(); b.add(G.ico(0.8, 1), '#8a4a86', xf(0, 0, 0, 0.3)); b.add(G.tor(0.82, 0.08, 6, 22).rotateX(Math.PI / 2), '#e0926a', xf(0, 0.06, 0, 0.12)); b.add(new THREE.CylinderGeometry(0.5, 0.56, 0.5, 14).rotateX(Math.PI / 2), '#e0926a', xf(0, 0.02, 0.7)); b.add(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 14).rotateX(Math.PI / 2), '#1d1230', xf(0, 0.02, 0.95));
  for (const s of [-1, 1]) { b.add(G.cone(0.16, 0.62, 5), '#ffc09a', xf(s * 0.42, 0.62, 0.1, 0, 0, -s * 0.45)); const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.9, 1.1, 1.5, 0.75); w.quadraticCurveTo(1.25, 0.35, 1.4, -0.1); w.quadraticCurveTo(0.95, 0.0, 0.85, -0.45); w.quadraticCurveTo(0.45, -0.2, 0, -0.3); w.closePath(); b.add(new THREE.ExtrudeGeometry(w, { depth: 0.05, bevelEnabled: false }).scale(s, 1, 1), '#d0608e', xf(s * 0.6, 0.15, -0.25, 0, s * 0.35, 0), 'cloth'); }
  b.glow(G.cyl(0.16, 0.04, 0.16, 7), PAL.bad, xf(0, -0.92, 0), 1.3); const r = b.build().userData; impGeo.glow = r.glow.geometry; return impGeo.lit = r.lit.geometry; }

/**
 * The forger: comes with a stone on a string, tempting and wrong. It carries the number of the batch that is awaited, never its fingerprint.
 * o: { stay, taken(n, slot), gone(kept) }. come({ sig, side, dur, s }) starts a visit.
 */
export function forger(g, B, o = {}) {
  const b = dancer(true), S = { b, on: false, p: null, t: 0 }; b.scale.setScalar(0.82); b.visible = false; g.add(b); b.eye.mood(3); const line = mesh(G.cyl(0.02, 0.02, 1, 4), new THREE.MeshBasicMaterial({ color: '#ffc09a' }), { cast: false }); g.add(line); line.visible = false; const zone = B.proxy(2, 3.2, 2, 0); g.add(zone);
  S.come = F => {
    const n = B.next, sl = B.slots.get(n); if (!sl || S.on) return false; const s = F.s || B.st.filter(q => q.state === 'work').sort((a, c) => c.left - a.left)[0] || B.st[B.st.length > 2 ? 2 : 0]; if (!s) return false; S.on = true; S.t = 0; S.dur = F.dur || 1e9; S.n = n; S.s = s; S.out = 0; S.fly = false; S.side = F.side; S.dx = F.dx ?? -Math.sign(s.bx) * 0.8; S.p = proof(n, F.sig ?? (sl.sig + F.off) % SIGS, true); S.p.scale.setScalar(0.01); g.add(S.p); b.visible = line.visible = true; S.from = [s.x + F.side * 7, 9, s.z - 4]; b.position.set(...S.from); b.body.rotation.set(0, 0, 0); b.eye.mood(3); g.sfx('alarm'); S.h = B.press(zone, () => S.take(), 44); return true;
  };
  S.take = () => { if (S.out || S.fly || S.t < 0.35) return; const p = S.p, sl = B.slots.get(S.n)?.state === 'empty' ? B.slots.get(S.n) : B.slots.get(B.next) || B.slots.values().next().value; g.sfx('whoosh', { d: 0.3 }); if (o.stay) { S.fly = true; line.visible = false; B.launch(p, sl, () => { B.refuse(sl); o.taken?.(S.n, sl); const a = p.position.clone(); g.wait(0.7).then(() => g.tween(0.7, (k, r) => { p.position.lerpVectors(a, S.at, k); p.position.y += Math.sin(r * Math.PI) * 0.8; }, 'sine')).then(() => { S.fly = false; if (!S.out) line.visible = true; }, () => {}); }); return; } S.p = null; S.leave(true); B.launch(p, sl, () => { B.break(p, sl); o.taken?.(S.n, sl); }); };
  B.fake = s => { const d = S.on && !S.out && !S.fly && S.p ? B.px(S.p) : 1e9; if (d > 44 || d > B.px(s.g, 1.1)) return false; S.take(); return true; }; // on a small screen the false stone may hang over a flower: the nearest one answers
  S.leave = happy => { if (S.out) return; S.out = 1; S.t = 0; S.h?.off(); S.h = null; line.visible = false; b.eye.mood(happy ? 2 : 1); if (S.p) { g.burst(S.p, [PAL.bad, '#8a5a6a'], 14, { speed: 3, life: 0.6 }); S.p.removeFromParent(); S.p.free(); S.p = null; } };
  S.at = V3(); const up = V3(), Y = V3(0, 1, 0);
  g.on((dt, t) => {
    if (!S.on) return; S.t += dt; b.eye.step(dt, t); const s = S.s, tx = s.x + S.dx, ty = 3.7, tz = s.z - 0.5;
    if (S.out) { b.position.x += S.side * dt * (4 + S.t * 14); b.position.y += dt * (3 + S.t * 10); b.body.rotation.z += dt * 5; if (S.t > 0.9) { S.on = false; b.visible = false; } return; }
    const k = Math.min(1, S.t / 0.55), e = 1 - Math.pow(1 - k, 3); b.position.set(S.from[0] + (tx - S.from[0]) * e, S.from[1] + (ty - S.from[1]) * e + Math.sin(t * 5) * 0.12, S.from[2] + (tz - S.from[2]) * e); b.body.rotation.set(0.25, Math.sin(t * 3) * 0.25, Math.sin(t * 6) * 0.13);
    const p = S.p; S.at.set(b.position.x + Math.sign(S.dx || 1) * 0.75 + Math.sin(t * 4.4) * 0.16, b.position.y - 1.35 + Math.abs(Math.sin(t * 4.4)) * 0.05, b.position.z + 0.75); p.inner.quaternion.copy(B.faceQ); p.cut.rotation.z = Math.sin(t * 17) * 0.12; p.halo.material.opacity = 0.3 + 0.18 * Math.sin(t * 13) * Math.sin(t * 7.3); if (!S.fly) { p.scale.setScalar(damp(p.scale.x, 1.1 * B.L.k, 9, dt)); p.position.copy(S.at); } zone.position.copy(S.at);
    line.position.copy(S.at); line.position.y += 0.6; up.set(b.position.x + Math.sign(S.dx || 1) * 0.3, b.position.y - 0.35, b.position.z + 0.4).sub(line.position); line.scale.set(1, up.length(), 1); line.quaternion.setFromUnitVectors(Y, up.normalize());
    if (!S.fly && (S.t > S.dur || B.next > S.n)) { S.leave(false); o.gone?.(b); }
  });
  return S;
}

/** ring around a lotus: fills while the proof is made, then a golden arc melts while it is fresh */
function dial() { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uP: { value: 0 }, uF: { value: 0 }, uA: { value: 0 }, uC: { value: lum(PAL.zkLight, 1.35) }, uG: { value: lum('#ffd66b', 1.7) } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uP, uF, uA; uniform vec3 uC, uG; varying vec2 vU; void main(){ float r = length(vU), k = atan(-vU.x, -vU.y) / 6.2832 + 0.5; float band = smoothstep(0.80, 0.83, r) * smoothstep(0.985, 0.955, r); if (band < 0.01) discard; float seg = smoothstep(0.03, 0.09, abs(fract(k * 12.0) - 0.0)) * smoothstep(0.03, 0.09, 1.0 - fract(k * 12.0)); float on = step(k, uP); vec3 c = mix(vec3(0.10, 0.30, 0.36), uC, on); float a = mix(0.42, 0.98, on) * seg; if (uF > 0.0) { float f = step(abs(k - 0.5) * 2.0, uF); c = mix(uC, uG, f); a = 0.98; } gl_FragColor = vec4(c, a * band * uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 4.1).rotateX(-Math.PI / 2), m); q.renderOrder = 2; q.set = (p, f, a) => { const u = m.uniforms; u.uP.value = p; u.uF.value = f; u.uA.value = a; }; return q; }

// ---------- where everything stands ----------
export const LAYOUT = {
  wide: { S: [[-5.2, 0.9, -1.5, 2.55, -1.3], [5.2, 0.9, 1.5, 2.55, -1.3], [0, -2.3, -1.7, 2.5, -0.9], [0, 4.1, 2.0, 2.0, -0.5]], lane: { z: 8.3, x: -4.9, d: 2.45 }, rack: { y: 4.5, z: -5.4, x: -5.4, d: 2.7 }, k: 1.12, r: 0.84, ferry: { z: -4.6, x: 11, s: 1.25, h: 0.55 } },
  port: { S: [[-3.05, 1.8, 1.2, 2.5, -1.3], [3.05, 1.8, -1.2, 2.5, -1.3], [0, -2.4, 1.9, 2.1, -0.7], [0, 6, 1.95, 2, -0.6]], lane: { z: 10, x: -3.75, d: 1.87 }, rack: { y: 4.3, z: -6.2, x: -3.7, d: 1.78, gap: 0.3, a: 1.06, b: 0.8 }, k: 1.12, r: 0.78, kl: 1.3, tilt: -0.55, rt: -0.6, rs: 1.13, ferry: { z: -5, x: 6.6, s: 1.05, h: 0.8 } },
  short: { S: [[-2.5, 1.5, 1.6, 2.4, -1.2], [2.5, 1.5, 1.6, 2.4, -1.2], [-7.3, 1.2, 1.6, 2.4, -1.2], [7.3, 1.2, 1.6, 2.4, -1.2]], lane: { z: 6.7, x: -5, d: 2.5 }, rack: { y: 3.5, z: -4.4, x: -5.6, d: 2.8 }, k: 1.2, r: 0.78, rs: 1.1, ferry: { z: -2.4, x: 12, s: 1.3, h: 0.45 } },
};
const layoutOf = ctx => ctx.portrait ? LAYOUT.port : innerHeight < 520 ? LAYOUT.short : LAYOUT.wide;
export const WINDOW = 5;

/** the large wandering lights of the island (kind 10 of the air in world_life.js) are cut by the ground when they drift between the plaza and the camera: they rest while the island plays */
export function calm(ctx) { ctx.app.scene.traverse(o => { const g = o.geometry, b = g?.attributes?.aB, a = g?.attributes?.aA; if (!b || !a || !g.isInstancedBufferGeometry) return; const p = ctx.stage.getWorldPosition(V3()), keep = []; for (let i = 0; i < b.count; i++) if (b.getX(i) === 10 && Math.hypot(a.getX(i) - p.x, a.getZ(i) - p.z) < 60) { keep.push([i, b.getW(i)]); b.setW(i, 0); } if (!keep.length) return; b.needsUpdate = true; ctx.offs.push(() => { for (const [i, v] of keep) b.setW(i, v); b.needsUpdate = true; }); }); }

/** the short explanations leave the middle of the screen: below the pond on an upright phone, in the right column elsewhere */
export const aside = ctx => ctx.messages('side');

/**
 * The set and its rules. The caller decides when batches arrive and what a success is worth.
 * o: { list(n) -> { n, sig, big }, first, cap, beat() seconds, press: true = answers as soon as the finger lands, on: { feed, busy, ripe, send, wait, settle, refuse } }
 */
export class Ballet {
  constructor(ctx, o) {
    Object.assign(this, { ctx, o, on: o.on || {}, L: layoutOf(ctx), cap: o.cap || 5, next: o.first || 24, queue: [], st: [], slots: new Map(), chain: 0, t: 0, faceQ: new THREE.Quaternion(), lite: ctx.app.quality === 'low' }); const veg = { high: 1, medium: 0.6, low: 0 }[ctx.app.quality] ?? 1;
    const g = this.g = new THREE.Group(); ctx.add(g); this.water = water(this.lite); const s = shore(veg); this.shore = s; g.add(this.water, s.g, s.lg);
    const n = 64; this.petals = new THREE.InstancedMesh(petalGeo(), patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0.35, surf: 'totalEmissiveRadiance += diffuseColor.rgb * 0.20;', key: 'lotuspetal' }), n); this.petals.castShadow = !this.lite; this.petals.receiveShadow = false; this.petals.frustumCulled = false; this.petals.count = 0; g.add(this.petals);
    this.pads = new THREE.InstancedMesh(pad(1.72), new Builder().add(G.box(), '#fff').build().userData.lit.material, 4); { const geo = this.pads.geometry, c = new Float32Array(geo.attributes.position.count * 3), k = new THREE.Color('#2c8068'); for (let i = 0; i < c.length; i += 3) { c[i] = k.r; c[i + 1] = k.g; c[i + 2] = k.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); } this.pads.material = newMat('#2f8a6e', { kind: 'leaf' }); this.pads.receiveShadow = true; this.pads.frustumCulled = false; this.pads.count = 0; g.add(this.pads);
    this.rack(); ctx.offs.push(() => this.free()); ctx.on((dt, t) => this.update(dt, t));
  }
  free() { for (const q of this.queue) q.free(); for (const s of this.st) { s.hold?.free(); s.job?.free?.(); } for (const s of this.slots.values()) { s.face.free(); s.gem?.free(); } }
  /** a handle that answers when the finger lands; the hint button uses the same function */
  press(obj, fn, tol = 40, up = 0) { let done = false; const h = this.ctx.item(obj, { tol, onDown: () => { done = true; fn(h); }, onUp: () => queueMicrotask(() => { done = false; }), onTap: () => { if (!done) fn(h); } }); h.center = new THREE.Vector3(0, up, 0); return h; }
  proxy(w, hh, d, y = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d).translate(0, y, 0), PROXY); return m; }

  // ----- the chain of settlement: a line on two pulleys, one ring per batch, the first ring is the one the contract waits for -----
  rack() {
    const { L } = this, R = L.rack, g = this.rk = new THREE.Group(), b = new Builder(), x0 = R.x - 1.55, x1 = R.x + 4 * R.d + 1.3, y = R.y; g.position.set(0, 0, R.z);
    for (const x of [x0, x1]) { b.add(G.slab(1, 0.5, 1), '#66659a', xf(x, 0.2, -0.3), 'stone'); b.add(G.slab(0.58, y + 1.0, 0.58), '#8d8cb8', xf(x, 0.6, -0.3), 'stone'); b.add(G.slab(0.8, 0.16, 0.8), BRASSL, xf(x, y + 1.6, -0.3), 'brass'); b.glow(G.oct(0.22), PAL.sys, xf(x, y + 2.05, -0.3, 0, 0, 0, 1, 1.6, 1), 2); }
    b.add(G.tube([V3(x0, y + 1.32, 0), V3((x0 + x1) / 2, y + 1.18, 0), V3(x1, y + 1.32, 0)], 0.035, 24, 5), '#c9a273', null, 'rope'); b.add(G.tube([V3(x0, y + 1.62, -0.1), V3((x0 + x1) / 2, y + 1.5, -0.1), V3(x1, y + 1.62, -0.1)], 0.03, 24, 5), '#c9a273', null, 'rope');
    // the window of the contract: a fixed frame of blue light around the first ring; call = 1 makes it beat, when somebody talks about it
    const win = new THREE.Group(), w = new Builder(); win.position.set(R.x, y, 0); win.rotation.x = L.rt || 0; win.scale.setScalar((R.a || 1.24) / 1.24 * (L.rs || 1)); w.add(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 36).rotateX(Math.PI / 2), '#0c1340', xf(0, 0, -0.26), 'plain'); w.add(G.tor(1.42, 0.05, 6, 40), BRASSL, xf(0, 0, -0.24), 'brass'); win.add(w.build({ receive: false })); g.add(win); g.add(b.build({ receive: false }));
    this.gears = [x0, x1].map((x, i) => { const w = new Builder(); w.add(G.tor(0.42, 0.09, 6, 20), BRASS, null, 'brass'); for (let k = 0; k < 5; k++) w.add(G.box(0.07, 0.78, 0.07), BRASSL, xf(0, 0, 0, 0, 0, k * Math.PI / 5), 'brass'); w.add(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10).rotateX(Math.PI / 2), BRASSL, null, 'brass'); const m = w.build({ receive: false }); m.position.set(x, y + 1.47, 0.12); g.add(m); m.userData.s = i ? 1 : 1; return m; });
    this.call = 0; this.frame = mesh(G.tor(1.25, 0.1, 8, 44), glowMat('#0f5fff', 1.1), { cast: false, receive: false, pos: [0, 0, -0.1] }); win.add(this.frame); this.halo = glow(PAL.sys, 5.2, 0.3); this.halo.position.set(R.x, y, -0.4); g.add(this.halo); const lamps = this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), glowMat('#ffffff', 1), 8), m = new THREE.Matrix4(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU + Math.PI / 2; lamps.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0)); lamps.setColorAt(i, new THREE.Color('#23408f')); } win.add(lamps); this.check = { t: 9, bad: false }; this.g.add(g); this.turn = 0;
    const rb = new Builder(); rb.add(G.tor(0.82, 0.075, 8, 32), BRASSL, null, 'brass'); rb.add(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 28).rotateX(Math.PI / 2), '#101a4c', xf(0, 0, -0.06), 'plain'); for (const s of [-1, 1]) rb.add(G.cyl(0.018, 0.018, 0.75, 4), '#c9a273', xf(s * 0.45, 0.66, 0, 0, 0, s * 0.32), 'rope'); const r = rb.build().userData.lit; this.ringG = r.geometry; this.ringM = r.material; for (let i = 0; i < WINDOW; i++) this.slot(this.next + i, true);
  }
  slotX(i) { const R = this.L.rack; return R.x + i * R.d + (i > 0 ? R.gap || 0 : 0); }
  slot(n, now) { const q = this.o.list(n), s = { n, sig: q.sig, g: new THREE.Group(), gem: null, state: 'empty', y: 0 }; s.ring = mesh(this.ringG, this.ringM, { receive: false }); s.face = face('slot', n, q.sig, 1.12); s.face.position.z = 0.05; s.g.add(s.ring, s.face); s.g.position.set(this.slotX(n - this.next) + (now ? 0 : 1.6), this.L.rack.y, 0); s.g.scale.setScalar(now ? 1 : 0.01); this.rk.add(s.g); this.slots.set(n, s); return s; }

  // ----- provers -----
  /** a closed bud comes up on the water: nobody works there yet */
  station(i = this.st.length) {
    const { ctx, L } = this, [x, z, bx, by, bz] = L.S[i], s = { i, x, z, bx, by, bz, k: 0, open: 0.12, want: 0.12, state: 'bud', p: 0, job: null, hold: null, age: 0, ph: i * 1.7, g: new THREE.Group(), bot: dancer(), dial: dial(), heart: glow(PAL.zk, 3.4, 0.2), glow: 0.4 }; s.g.position.set(x, WATER, z); s.bot.scale.setScalar(L.r); s.dial.position.y = 0.09; s.dial.scale.setScalar(L.k); s.heart.position.y = 0.7; s.zone = this.proxy(3.5, 3.4, 3.0, 1.5); s.g.add(s.dial, s.heart, s.zone); this.g.add(s.g); this.st.push(s); this.g.add(s.bot);
    s.bot.visible = false; s.h = this.press(s.zone, () => { if (this.fake?.(s) || s.state !== 'ripe' && this.front?.()) return; this.touch(s); }, 52, 1.1); s.h.station = s; ctx.sfx('open'); this.water.drop(x, z, 0.5); ctx.ring(V3(x, WATER + 0.1, z), PAL.zkLight, { size: 3.4 }); ctx.tween(0.9, k => { s.k = k; }, 'back').catch(() => {}); return s;
  }
  /** its prover comes down from the sky and the bud opens */
  async wake(s, dur = 1.3) {
    const { ctx } = this, lm = ctx.isle.landmark, from = lm.orbit ? lm.orbit(s.i % 3, V3()) : V3(s.x, 14, s.z - 6), to = V3(s.x + s.bx, s.by, s.z + s.bz); s.state = 'idle'; s.want = 0.9; s.bot.visible = true; s.bot.position.copy(from);
    await ctx.tween(dur, (k, r) => { s.bot.position.lerpVectors(from, to, k); s.bot.position.y += Math.sin(r * Math.PI) * 1.2; s.bot.spin = (1 - k) * 9; }, 'out'); s.ready = true; s.bot.eye.mood(0); s.bot.hop = 1; this.water.drop(s.x + s.bx, s.z + s.bz, 0.3); return s;
  }
  prover(i, dur) { return this.wake(this.station(i), dur); }
  /** the plaza becomes a pond: the kerb comes up, water spreads from the middle, the line of slots rises */
  async rise(dur = 1.8) {
    const { ctx, shore: s, water: w, rk } = this, y0 = [s.g, s.lg, rk].map(o => o.position.y); s.lg.scale.setScalar(0.01); rk.position.y = -8; ctx.sfx('whoosh', { d: dur }); ctx.sfx('open');
    await ctx.tween(dur, (k, r) => { const q = Math.min(1, r * 1.5), e = 1 - Math.pow(1 - q, 3); s.g.position.y = y0[0] - 0.9 * (1 - e); w.scale.set(0.04 + 0.96 * k, 1, 0.04 + 0.96 * k); w.position.y = 0.06 + (WATER - 0.06) * k; const v = clamp(r * 2 - 1); s.lg.scale.setScalar(Math.max(0.01, v)); s.lg.position.y = y0[1]; const u = clamp(r * 1.6 - 0.6), f = 1 - Math.pow(1 - u, 3); rk.position.y = y0[2] - 8 * (1 - f); }, 'io');
  }
  /** a hundred small lanterns leave the water and climb: the last picture of the island */
  release(n = 90) {
    const { ctx, rk } = this, y0 = rk.position.y; ctx.tween(1.2, k => { rk.position.y = y0 - 9 * k; }, 'in').then(() => { rk.visible = false; }, () => {}); const N = this.lite ? 36 : n, K = kit(), ig = (() => { const b = new Builder(); b.glow(G.cyl(0.36, 0.46, 1.0, 6), (x, y) => new THREE.Color('#ff8a3c').lerp(new THREE.Color('#ffe9b0'), clamp(1.1 - Math.abs(y - 0.35) * 1.7)), null, 1.7); return b.build().userData.glow; })(), im = new THREE.InstancedMesh(ig.geometry, ig.material, N), R = i => { const v = Math.sin(i * 127.1 + 3) * 43758.5; return v - Math.floor(v); }; im.frustumCulled = false; ctx.add(im); let T = 0; const D = Array.from({ length: N }, (_, i) => { const a = R(i) * TAU, r = 2.4 + 9.5 * Math.sqrt(R(i + 40)); return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.9 - 1, d: R(i + 80) * 5, v: 0.7 + R(i + 11) * 0.8, s: 0.3 + R(i + 60) * 0.3, p: R(i + 5) * 6 }; });
    ctx.on((dt, t) => { T += dt; D.forEach((o, i) => { const q = Math.max(0, T - o.d), up = q * o.v * Math.min(1, q * 0.4), k = Math.min(1, T * 1.4) * clamp((26 - up) / 6); m1.makeRotationY(o.p + t * 0.2).setPosition(o.x + Math.sin(t * 0.5 + o.p) * (0.2 + up * 0.09), WATER + 0.05 + up + Math.sin(t * 1.6 + o.p) * 0.04, o.z - up * 0.12).multiply(m2.makeScale(o.s * k, o.s * k * 1.25, o.s * k)); im.setMatrixAt(i, m1); }); im.instanceMatrix.needsUpdate = true; }); return im;
  }
  get free_() { return this.st.find(s => s.state === 'idle' && s.k > 0.3); }
  /** what a finger on a lotus means now */
  touch(s) { if (s.state === 'bud') return this.on.bud?.(s); if (s.state === 'ripe') return s.lock ? this.on.lock?.(s) : this.send(s); if (s.state === 'work') { if (s.left < 0.2) { s.early = true; return true; } this.on.refuse?.('raw', s); this.jolt(s); return false; } const q = this.lowest(); if (q) return this.feed(q, s); return false; }
  jolt(s) { s.shake = 1; }
  /** a proof in progress goes back by t seconds */
  back(s, t) { const d = Math.min(t, s.p * s.need); s.p -= d / s.need; s.left += d; }
  lowest() { let b = null; for (const q of this.queue) if (!b || q.n < b.n) b = q; return b; }

  // ----- batches -----
  /** a sealed batch comes in on the water */
  arrive(q) {
    const { L } = this, b = lantern(q.n, q.sig, q.big), i = this.queue.length; b.position.set(Math.max(L.lane.x + i * L.lane.d + 4, L.lane.x + 5 * L.lane.d + 1.2), WATER + 0.05, L.lane.z); b.scale.setScalar(0.01); b.s = 0; b.v = 0; b.ph = q.n * 2.1; b.zone = this.proxy(L.lane.d * 0.96, 2.6, 2.4, 0.75); b.add(b.zone); this.g.add(b); this.queue.push(b); b.h = this.press(b.zone, () => this.give(b), 46, 0.8 * (L.kl || L.k)); b.h.batch = b; return b;
  }
  /** a finger between a lantern and an open flower means the flower when no prover is free */
  near() { let best = null, bd = 74; for (const s of this.st) if (s.state === 'ripe' && !s.lock) { const d = this.px(s.g, 1.1); if (d < bd) { bd = d; best = s; } } return best; }
  /** how far the finger is from an object, in pixels */
  px(obj, up = 0) { const { input, camera } = this.ctx.app, p = input?.ptr; if (!p || !camera) return 1e9; obj.getWorldPosition(TV); TV.y += up; TV.project(camera); return Math.hypot((TV.x * 0.5 + 0.5) * innerWidth - p.x, (0.5 - TV.y * 0.5) * innerHeight - p.y); }
  give(b) { const s = this.free_; if (!s) { const r = this.near(); if (r) return this.touch(r); b.no = 1; this.on.busy?.(b); return false; } return this.feed(b, s); }
  feed(b, s = this.free_) {
    if (!s || s.state !== 'idle') return false; const i = this.queue.indexOf(b); if (i < 0) return false;
    if (!this.slots.has(b.n)) { b.no = 1; this.on.far?.(b, this.next); return false; } // no ring yet for this one: its proof would block a flower for good
    this.queue.splice(i, 1); b.h.off(); b.zone.removeFromParent(); this.water.drop(b.position.x, b.position.z, 0.34); s.state = 'work'; s.job = b; s.p = 0; s.early = false; s.need = (b.big ? 4 : 2) * this.o.beat(); s.left = s.need + 0.3; s.wait = 0.3; s.want = 0.55; s.bot.eye.mood(1);
    const a = b.position.clone(), to = V3(s.x, WATER + 0.28, s.z + 0.1); b.fly = true; this.ctx.tween(0.32, (k, r) => { b.position.lerpVectors(a, to, k); b.position.y += Math.sin(Math.PI * r) * 2.1; const q = 1 + Math.sin(Math.PI * r) * 0.18, z = (this.L.kl || this.L.k) * (1 - k) + this.L.k * 0.78 * k; b.scale.set(z / Math.sqrt(q), z * q, z / Math.sqrt(q)); b.rotation.z = Math.sin(Math.PI * r) * (a.x < to.x ? -0.3 : 0.3); b.rotation.x = (this.L.tilt || -0.12) * (1 + k * 0.3); }, 'sine').then(() => { b.fly = false; s.sq = 1; this.water.drop(s.x, s.z, 0.26); }, () => {}); this.on.feed?.(b, s); return true;
  }
  /** the proof is ready: the flower opens and offers it */
  ripen(s) {
    const b = s.job; s.job = null; s.state = 'ripe'; s.age = 0; s.want = 1; s.bot.eye.mood(2); s.bot.spin = 1; s.bot.hop = 1; b.free(); b.removeFromParent(); const p = s.hold = proof(b.n, b.sig); p.big = b.big; p.position.set(s.x, WATER + 0.7, s.z); p.scale.setScalar(0.01); p.k = 0; this.g.add(p); this.water.drop(s.x, s.z, 0.45); this.ctx.burst([s.x, WATER + 1.3, s.z], PAL.zkLight, 12, { speed: 3, life: 0.6 }); this.on.ripe?.(s); if (s.early) { s.early = false; if (!s.lock) this.send(s); }
  }
  /** the proof leaves for the slot of its own batch, and of no other */
  send(s) {
    const p = s.hold, sl = this.slots.get(p.n); if (!sl) { this.on.refuse?.('far', s, { n: this.next, m: p.n }); this.jolt(s); return false; } if (sl.gem || sl.state !== 'empty') return false;
    s.hold = null; s.state = 'idle'; s.want = 0.9; s.bot.eye.mood(0); s.bot.hop = 0.6; const age = s.age; sl.state = 'fly'; sl.age = age; sl.gem = p; sl.big = p.big; this.launch(p, sl, () => { p.removeFromParent(); sl.g.add(p); p.position.set(0, 0, 0.16); p.scale.setScalar(0.92); sl.face.visible = false; sl.state = 'wait'; sl.pop = 1; if (sl.n === this.next) this.settle(sl); else this.on.wait?.(sl); }); this.on.send?.(s, sl, age); return true;
  }
  launch(p, sl, done, dur = 0.36) { const a = p.position.clone(), e = V3(), s0 = p.scale.x; p.flying = true; let em = 0; this.ctx.tween(dur, (k, r) => { e.copy(sl.g.position).add(this.rk.position); e.z += 0.2; p.position.lerpVectors(a, e, k); p.position.y += Math.sin(Math.PI * r) * 1.1; p.position.z += Math.sin(Math.PI * r) * 1.4; p.scale.setScalar(s0 + (0.92 - s0) * k + Math.sin(Math.PI * r) * 0.2); p.inner.rotation.z = Math.sin(r * Math.PI) * 0.5; if ((em += 1) % 2 === 0 && !this.lite) this.ctx.fx.emit(this.ctx.world(p), p.fake ? PAL.bad : PAL.zkLight, { life: 0.45, size: 0.5, v: [0, 0.2, 0] }); }, 'sine').then(() => { p.flying = false; done(); }, () => {}); }
  /** Core checks the proof, the contract settles the batch, the line moves on. A proof that was waiting next follows at once. */
  settle(sl) {
    if (sl.state === 'done') return; sl.state = 'done'; this.check = { t: 0, bad: false }; const { ctx } = this, at = this.at(sl); this.on.settle?.(sl, this.chain, at); this.chain++; this.last = ctx.time; sl.pop = 1.6; const lm = ctx.isle.landmark; if (lm.prism) { const to = ctx.root.worldToLocal(lm.prism.getWorldPosition(V3())); ctx.beam(at, to, PAL.zkLight, { r: 0.05, life: 0.55, arc: 2.6 }); lm.flash(0.16); }
    ctx.wait(0.17).then(() => { this.next++; this.turn += 1; const g = sl.g; ctx.tween(0.34, (k, r) => { g.position.y = this.L.rack.y + Math.sin(r * Math.PI * 0.9) * 0.5 - 2.6 * k * k; g.position.x -= 0.03; g.scale.setScalar(Math.max(0.001, 1 - k)); }, 'lin').then(() => { g.removeFromParent(); sl.face.free(); sl.gem?.free(); this.slots.delete(sl.n); }, () => {}); this.slot(this.next + WINDOW - 1); const nx = this.slots.get(this.next); if (nx?.state === 'wait') return ctx.wait(0.09).then(() => { if (nx.n === this.next) this.settle(nx); }); this.chain = 0; }).catch(() => {});
  }
  at(sl) { return [sl.g.position.x, sl.g.position.y, sl.g.position.z + this.rk.position.z + 0.2]; }
  /** a proof that does not match: Core looks at it, the lamps turn red, the stone breaks */
  refuse(sl) { this.check = { t: 0, bad: true }; sl.pop = 1; }
  break(p, sl) { this.refuse(sl); const at = this.at(sl); this.ctx.burst(at, [PAL.bad, '#ffb0a0'], 34, { speed: 5, life: 0.9 }); p.removeFromParent(); p.free(); }

  update(dt, t) {
    const { ctx, L } = this; this.t += dt; this.water.step(dt); ctx.app.camera.getWorldQuaternion(this.faceQ); ctx.root.getWorldQuaternion(tq).invert(); this.faceQ.premultiply(tq); const beat = this.o.beat?.() || 1; this.phase = ((this.phase || 0) + dt / beat); const pulse = Math.pow(1 - (this.phase % 1), 3);
    // batches wait in line, rocked by the water
    this.queue.forEach((b, i) => { const x = L.lane.x + i * L.lane.d; b.position.x = damp(b.position.x, x, b.position.x - x > 3 ? 2.6 : 6, dt); b.s = Math.min(1, b.s + dt * 3); b.no = Math.max(0, (b.no || 0) - dt * 3.4); b.position.y = WATER + 0.06 + Math.sin(t * 1.7 + b.ph) * 0.05; b.rotation.set(Math.sin(t * 1.3 + b.ph) * 0.03 + (L.tilt || -0.12), Math.sin(t * 0.8 + b.ph) * 0.07, Math.sin(t * 1.5 + b.ph) * 0.045 + Math.sin(b.no * 16) * 0.16 * b.no); const k = (L.kl || L.k) * (0.4 + 0.6 * b.s) * (1 + (b.h.hovered ? 0.06 : 0)); b.scale.setScalar(k); this.water.lantern(i, b.position.x, b.position.z, 0.42 * b.s); }); for (let i = this.queue.length; i < 5; i++) this.water.lantern(i, 0, 0, 0);
    // provers
    let np = 0; for (const s of this.st) {
      s.shake = Math.max(0, (s.shake || 0) - dt * 3); s.sq = Math.max(0, (s.sq || 0) - dt * 4);
      if (s.state === 'work') { s.left -= dt; if (s.wait > 0) s.wait -= dt; else s.p = Math.min(1, s.p + dt / s.need); s.want = 0.18 + 0.5 * s.p * s.p; if (s.job && !s.job.fly) { s.job.rotation.z = Math.sin(t * 9 + s.ph) * 0.03 * s.p; s.job.position.y = WATER + 0.28 + Math.abs(Math.sin(t * 5 + s.ph)) * 0.05; } if (s.p >= 1) this.ripen(s); }
      else if (s.state === 'ripe') { s.age += dt; const p = s.hold; p.k = Math.min(1, p.k + dt * 5.5); const e = 1 + 2.7 * Math.pow(p.k - 1, 3) + 1.7 * Math.pow(p.k - 1, 2); p.scale.setScalar(L.k * 1.05 * Math.max(0.01, e) * (1 + 0.05 * Math.sin(t * 7))); p.position.set(s.x, WATER + 1.0 + 0.5 * e + Math.sin(t * 2.6 + s.ph) * 0.07, s.z + 0.15); }
      s.open = damp(s.open, s.want, s.want > s.open ? 9 : 7, dt); s.glow = damp(s.glow, s.state === 'ripe' ? 1.15 : s.state === 'work' ? 0.55 : s.state === 'bud' ? 0.3 + 0.25 * Math.sin(t * 3) : 0.36 + (this.queue.length ? 0.16 * pulse : 0), 8, dt);
      s.dial.set(s.state === 'ripe' ? 1 : s.p, s.state === 'ripe' ? clamp(1 - s.age / (this.o.fresh || 0.9)) : 0, (s.state === 'bud' ? 0 : s.state === 'idle' ? 0.35 : 1) * s.k); if (s.state === 'idle') s.p = 0; s.heart.material.opacity = 0.35 * s.glow; s.heart.scale.setScalar(3 + s.glow * 1.8);
      const sx = s.x + Math.sin(s.shake * 22) * 0.12 * s.shake; s.g.position.x = sx; this.water.lamp(s.i, s.x, s.z, s.k * (0.10 + 0.34 * s.glow));
      m1.makeTranslation(sx, WATER + 0.02, s.z).multiply(m2.makeRotationY(s.ph + 0.7)).multiply(m2.makeScale(Math.max(0.001, s.k) * L.k, 1, Math.max(0.001, s.k) * L.k)); this.pads.setMatrixAt(s.i, m1);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const a = (i + k * 0.5) / 8 * TAU + 0.2, o = s.open * (k ? 1.24 : 0.9) + (k ? 0.12 : -0.02) + Math.sin(t * 1.3 + i + s.ph) * 0.02 + s.sq * 0.12, z = s.k * L.k * (k ? 1.12 : 0.98); m1.makeTranslation(sx, WATER + 0.06, s.z).multiply(m2.makeRotationY(a)).multiply(m2.makeTranslation(0, 0, k ? 0.62 : 0.46)).multiply(m2.makeRotationX(o)).multiply(m2.makeScale(z, z * (1 - s.sq * 0.12), z)); this.petals.setMatrixAt(np, m1); this.petals.setColorAt(np, tc.setScalar(0.62 + 0.55 * s.glow + (k ? 0 : 0.1))); np++; }
      // the machine dances
      const B = s.bot; if (!B.visible) continue; if (s.ready) { B.hop = Math.max(0, B.hop - dt * 2.4); const y = s.by + Math.sin(t * 2.1 + s.ph) * 0.10 + Math.sin(B.hop * Math.PI) * 0.55 - (s.state === 'work' ? 0.12 : 0); B.position.set(sx + s.bx + (s.state === 'work' ? Math.sin(t * 3.2 + s.ph) * 0.16 : 0), damp(B.position.y, y, 14, dt), s.z + s.bz); }
      B.spin = Math.max(0, B.spin - dt * 2.2); const sp = Math.min(1, B.spin), q = this.queue[0], look = s.state === 'idle' && q ? clamp((q.position.x - s.x - s.bx) * 0.06, -0.4, 0.4) : s.state === 'work' ? -Math.sign(s.bx) * 0.75 : 0; B.body.rotation.set(damp(B.body.rotation.x, s.state === 'work' ? 0.42 : 0.24, 8, dt), damp(B.body.rotation.y % TAU, look, 6, dt) * (sp > 0 ? 0 : 1) + (1 - Math.pow(1 - sp, 2)) * TAU * (sp > 0 ? 1 : 0), Math.sin(t * 1.6 + s.ph) * 0.07); const w = 1 + Math.sin(B.hop * Math.PI * 2) * 0.12; B.scale.set(L.r / Math.sqrt(w), L.r * w, L.r / Math.sqrt(w)); B.eye.gaze(look * 1.4, s.state === 'idle' ? -0.35 : -0.1); B.eye.step(dt, t);
    }
    this.pads.count = this.st.length; this.petals.count = np; this.pads.instanceMatrix.needsUpdate = this.petals.instanceMatrix.needsUpdate = true; if (this.petals.instanceColor) this.petals.instanceColor.needsUpdate = true;
    // the line of slots
    for (const s of this.slots.values()) { if (s.state === 'done') { if (s.gem) s.gem.inner.quaternion.copy(this.faceQ); s.pop = Math.max(0, (s.pop || 0) - dt * 4); if (s.n === this.next) s.g.scale.setScalar(((L.rack.a || 1.24) + s.pop * 0.12) * (L.rs || 1)); continue; } const i = s.n - this.next, first = i === 0; s.g.position.x = damp(s.g.position.x, this.slotX(i), 9, dt); s.pop = Math.max(0, (s.pop || 0) - dt * 4); const k = (first ? L.rack.a || 1.24 : L.rack.b || 0.94) * (1 + s.pop * 0.16) * (L.rs || 1); s.g.scale.setScalar(damp(s.g.scale.x, k, 9, dt)); s.g.position.y = L.rack.y + (first ? 0 : 0.16 + Math.sin(t * 1.4 + s.n) * 0.05); s.g.rotation.set(L.rt || 0, 0, Math.sin(t * 1.1 + s.n * 1.3) * 0.03); s.face.material.opacity = first ? 1 : 0.62; if (s.gem && s.state === 'wait') { s.gem.inner.quaternion.copy(this.faceQ); s.gem.halo.material.opacity = 0.22 + 0.12 * Math.sin(t * 4); } }
    const r = this.turn * 1.3; this.gears.forEach(m => { m.rotation.z = damp(m.rotation.z, r, 8, dt); });
    // eight small lamps go round while Core looks at a proof: always the same time, however busy the pond is
    const C = this.check; C.t += dt; for (let i = 0; i < 8; i++) { const on = C.t < 0.7 ? (C.t * 40 > i ? 1 : 0) : 0; tc.copy(on ? (C.bad ? LBAD : LOK) : LOFF); if (!on && i === Math.floor(t * 2.5) % 8) tc.copy(LRUN); this.lamps.setColorAt(i, tc); } this.lamps.instanceColor.needsUpdate = true; this.halo.material.opacity = 0.26 + (C.t < 0.7 ? 0.3 * (1 - C.t / 0.7) : 0) + 0.05 * Math.sin(t * 2.4); this.halo.material.color.set(C.t < 0.7 && C.bad ? PAL.bad : PAL.sys); { const c = this.beat_ = damp(this.beat_ || 0, this.call, 4, dt), w = 0.5 + 0.5 * Math.sin(t * 6); this.frame.scale.setScalar(1 + 0.07 * c * w); this.frame.material.color.copy(C.t < 0.7 && C.bad ? LBAD : LWIN).multiplyScalar(1 + 0.7 * c * w); this.halo.material.opacity += 0.45 * c * w; }
    for (const s of this.st) if (s.hold) s.hold.inner.quaternion.copy(this.faceQ);
  }
}
const PROXY = new THREE.MeshBasicMaterial(); PROXY.visible = false;
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), tq = new THREE.Quaternion(), TV = new THREE.Vector3(), tc = new THREE.Color(), LOFF = new THREE.Color('#23408f'), LOK = lum(PAL.ok, 1.8), LBAD = lum(PAL.bad, 1.8), LRUN = lum(PAL.sysLight, 1.1), LWIN = lum('#0f5fff', 1.1);
