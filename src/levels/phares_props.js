// The real things of the lesson of the lighthouses: the chest where a Sentry leaves its reserve, a plate of enamel with a few words, and the way a scene plays while its sentence is being read.
import { THREE, G, Builder, xf } from '../core/kit.js';
import { patch } from '../core/env.js';
import { once, onceIn, rnd } from '../core/stage_base.js';
import { drain } from '../core/works.js';
import { pearlMat } from '../core/stage_glass.js';
import { tool, piece, together, plainly, turn, craft } from '../core/stage_craft.js';
import { steel } from '../core/stage_metal.js';
import { Beam } from '../core/stage_set.js';
import { sweep } from '../core/sculpt.js';
import { tower } from './set_phares.js';
import { coil } from './set_ancre.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));

/**
 * A small scene that plays while a sentence is being read: act(ctx, async a => { await a.wait(1); await a.tween(0.5, k => ...); }).
 * When the player is faster than the scene, end() plays what is left sixteen times faster: the next picture always begins from the right place. a.over says so to what goes round and round.
 * a.of(S): the same stage, but what plays on it hurries too.
 */
export function act(c, f) {
  const a = { v: 1, over: false, tween(dur, fn, ease = 'io') { const e = c.EASE[ease] || c.EASE.io; return c._p(ok => { let t = 0; fn(e(0), 0); const off = c.on(dt => { t += dt * a.v; const k = Math.min(1, t / dur); fn(e(k), k); if (k >= 1) { off(); ok(); } }); }); }, wait: s => a.tween(s, () => {}, 'lin'), /* a scene in a hurry makes no noise */ sfx(n, o) { if (a.v === 1) c.sfx(n, o); } };
  a.of = S => Object.create(S, { ctx: { value: Object.create(c, { tween: { value: a.tween }, wait: { value: a.wait }, sfx: { value: a.sfx } }) } });
  const run = Promise.resolve(f(a)).catch(e => { if (e instanceof Error) console.error(e); }); a.end = () => { a.over = true; a.v = 16; return run; }; return a;
}

// ---------- a plate of enamel, as on the model: white letters on a deep colour ----------
export function plate(s, { w = 0.9, h = 0.21, color = '#1546b8' } = {}) {
  const c = document.createElement('canvas'), W = 768, H = Math.round(W * h / w), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = color; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffffff66'; x.lineWidth = H * 0.024; x.beginPath(); x.roundRect(H * 0.085, H * 0.085, W - H * 0.17, H * 0.83, H * 0.11); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = H * 0.60; const font = () => { x.font = `660 ${f}px "Google Sans Flex Rounded", sans-serif`; }; font(); const l = x.measureText(s).width; if (l > W * 0.88) { f *= W * 0.88 / l; font(); } x.fillText(s, W / 2, H * 0.535);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = G.rbox(w, h, 0.034, 0.014, 2), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = clamp(p.getX(i) / w + 0.5, 0.004, 0.996); uv[i * 2 + 1] = clamp(p.getY(i) / h + 0.5, 0.01, 0.99); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('color');
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: t, roughness: 0.24, metalness: 0 }), { rim: 0.05 })); m.castShadow = true; m.raycast = () => {}; return m;
}

/** the two things that take long to make are works in pieces (works.js): made ahead between two pictures, or at once when the lesson is faster */
const carve = k => onceIn(`ph-${k}${plainly() ? 'l' : ''}`, { chest, lid, heap, machine }[k]), shape = k => drain(carve(k));
export function* carving(...L) { for (const k of L) { yield* carve(k); yield; } }

// ---------- the chest: planks of oak, straps of forged iron, a lid that swells. For a width of one metre ----------
const D = 0.56, H = 0.37, RISE = 0.150, R = ((D / 2) ** 2 + RISE ** 2) / (2 * RISE), HALF = Math.asin(D / 2 / R), T = 0.026;
/** a band that follows the curve of the lid. x = its middle, w = its half width, from r0 to r1 */
const hoop = (x, w, r0, r1, a = HALF) => new THREE.LatheGeometry([[r0, -w], [r1 - 0.003, -w], [r1, 0.004 - w], [r1, w - 0.004], [r1 - 0.003, w], [r0, w]].map(p => new THREE.Vector2(...p)), plainly() ? 10 : 22, Math.PI / 2 - a, a * 2).rotateZ(Math.PI / 2).translate(x, RISE - R, 0);
const stud = (x, y, z, r = 0.0125) => at(new THREE.SphereGeometry(r, plainly() ? 6 : 12, plainly() ? 4 : 7), x, y, z), box = (w, h, d, x, y, z, r = 0.006, rx = 0) => at(G.rbox(w, h, d, r, plainly() ? 1 : 2), x, y, z, rx);
const wood = (g, i) => piece(g, 'wood', { s: 0.012, rub: 0.42 + 0.46 * rnd(i * 1.7) }), iron = g => piece(g, 'steel', { s: 0.010 }), STRAPS = [-0.315, 0.315];
const chest = function* () { const L = [], n = 4, h = (H - 0.05) / n; let k = 0;
  for (let i = 0; i < n; i++) { yield; const y = 0.05 + h * (i + 0.5); for (const e of [-1, 1]) { L.push(wood(box(0.99, h - 0.005, T, 0, y, e * (D / 2 - T / 2)), k++)); L.push(wood(box(T, h - 0.005, D - T * 2, e * (0.5 - T / 2 - 0.005), y, 0), k++)); } }
  L.push(wood(box(1.05, 0.052, D + 0.06, 0, 0.026, 0, 0.012), 3), piece(box(0.94, 0.02, D - 0.05, 0, 0.09, 0), 'dark'));
  yield; for (const x of STRAPS) for (const e of [-1, 1]) { L.push(iron(box(0.064, H - 0.03, 0.011, x, H / 2 + 0.012, e * (D / 2 + 0.004), 0.004))); if (e > 0) for (const y of [0.09, 0.20, 0.31]) L.push(iron(stud(x, y, D / 2 + 0.011))); }
  yield; for (const a of [-1, 1]) for (const e of [-1, 1]) { L.push(iron(box(0.052, H - 0.04, 0.010, a * 0.476, H / 2 + 0.014, e * (D / 2 + 0.003), 0.004)), iron(box(0.010, H - 0.04, 0.052, a * 0.4985, H / 2 + 0.014, e * (D / 2 - 0.022), 0.004))); if (e > 0) for (const y of [0.085, 0.31]) L.push(iron(stud(a * 0.476, y, D / 2 + 0.010, 0.010))); }
  for (const a of [-1, 1]) L.push(iron(at(new THREE.TorusGeometry(0.052, 0.0095, 8, 26), a * 0.526, 0.205, 0, 0.10 * a, Math.PI / 2)), iron(box(0.018, 0.046, 0.080, a * 0.507, 0.262, 0, 0.005)));
  // the plate of the lock, rubbed by the keys
  L.push(piece(box(0.150, 0.110, 0.012, 0, 0.300, D / 2 + 0.005, 0.005), 'brass', { s: 0.01, rub: 0.35 }), piece(at(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 14), 0, 0.292, D / 2 + 0.0115, Math.PI / 2), 'dark'), piece(box(0.0095, 0.030, 0.004, 0, 0.274, D / 2 + 0.0112, 0.001), 'dark')); for (const x of [-0.060, 0.060]) for (const y of [0.258, 0.342]) L.push(piece(stud(x, y, D / 2 + 0.010, 0.0065), 'brass', { rub: 0.6 })); yield; return together(...L); };
/** its origin is the hinge, at the back; it reaches to the front */
const lid = function* () { const L = [], n = 7, w = HALF * 2 / n; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * w; L.push(wood(at(G.rbox(1.0, T, R * w * 1.02 - 0.005, 0.006, plainly() ? 1 : 2), 0, (R - T / 2) * Math.cos(a) + RISE - R, (R - T / 2) * Math.sin(a), a), i + 11)); }
  yield; for (const e of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(-D / 2 + 0.01, 0.002); s.lineTo(D / 2 - 0.01, 0.002); s.absarc(0, RISE - R, R - T, Math.PI / 2 - HALF * 0.965, Math.PI / 2 + HALF * 0.965, false); L.push(wood(at(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 12 }), e > 0 ? 0.488 - T : -0.488, 0, 0, 0, Math.PI / 2), 30 + e)); L.push(iron(hoop(e * 0.476, 0.027, R - 0.01, R + 0.010))); }
  yield; for (const x of STRAPS) { L.push(iron(hoop(x, 0.032, R - 0.01, R + 0.010))); for (const a of [-0.62, -0.2, 0.2, 0.62]) L.push(iron(stud(x, (R + 0.010) * Math.cos(a) + RISE - R, (R + 0.010) * Math.sin(a)))); }
  L.push(iron(box(0.99, 0.030, 0.012, 0, 0.012, D / 2 + 0.002, 0.004)), piece(box(0.056, 0.115, 0.010, 0, -0.022, D / 2 + 0.016, 0.004), 'steel', { s: 0.01, rub: 0.45 }), piece(stud(0, -0.055, D / 2 + 0.022, 0.012), 'brass', { rub: 0.7 })); yield; return together(...L).translate(0, 0, D / 2); };
/** the heap: white pearls in two layers, the way they rest when they are poured */
const heap = function* () { const r = 0.047, L = [], add = (x, y, z) => L.push(at(new THREE.SphereGeometry(r * (0.94 + 0.12 * rnd(L.length + 0.3)), plainly() ? 12 : 22, plainly() ? 8 : 15), x, y, z)); for (let j = 0; j < 5; j++) { yield; for (let i = 0; i < 10 - j % 2; i++) add((i - (9 - j % 2) / 2) * 0.0965 + (rnd(i + j * 11) - 0.5) * 0.012, 0.018 * rnd(i * 3 + j), (j - 2) * 0.090 + (rnd(i * 7 + j) - 0.5) * 0.012); } yield; for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j % 2; i++) add((i - (6 - j % 2) / 2) * 0.108 + (rnd(i + j * 5 + 60) - 0.5) * 0.02, 0.066 + 0.020 * rnd(i * 5 + j + 9) - 0.0035 * (i - 3) ** 2, (j - 1) * 0.098 + 0.01 + (rnd(i * 9 + j + 20) - 0.5) * 0.02); yield; return together(...L.map(g => { g.deleteAttribute('uv'); return g; })); };
export const CHEST = { w: 1, h: H + RISE + 0.012, d: D, open: H };
export class Chest extends THREE.Group {
  /** w = how wide it is, in metres ; text = what the plate says */
  constructor({ w = 1.9, text = '' } = {}) {
    super(); this.w = w; this.scale.setScalar(w); this.body = new THREE.Mesh(shape('chest'), tool()); this.top = new THREE.Group(); this.top.position.set(0, H, -D / 2); this.top.add(new THREE.Mesh(shape('lid'), tool())); this.heap = new THREE.Mesh(shape('heap'), pearlMat(false)); this.add(this.body, this.top, this.heap); if (text) { const p = plate(text, { w: 0.50, h: 0.112 }); p.position.set(0, 0.150, D / 2 + 0.010); this.add(p); }
    for (const m of [this.body, this.top.children[0]]) { m.castShadow = m.receiveShadow = true; m.raycast = () => {}; } this.heap.raycast = () => {}; this.fill(0).lid(1);
  }
  /** how much of the reserve is in it, 0..1 */
  fill(k) { this.heap.visible = k > 0.01; this.heap.position.y = 0.055 + (H - 0.105) * k; return this; }
  /** 1 = wide open, 0 = closed */
  lid(k) { this.top.rotation.x = -1.92 * k; return this; }
}

// ---------- the corner of the keeper: the can that fills the lamps of the lighthouses, and a coil of rope. It stands at the edge of the picture, never in front of the lesson ----------
const can = () => { const q = plainly(), br = (g, rub = 0.3) => piece(g, 'brass', { s: 0.012, rub }), hand = (x, y) => clamp((y - 0.30) * 6) * 0.8 + 0.1;
  return together(br(turn([[0, 0], [0.166, 0], [0.174, 0.010], [0.174, 0.030], [0.161, 0.042], [0.150, 0.205], [0.157, 0.214], [0.157, 0.226], [0.149, 0.236], [0.062, 0.322], [0.046, 0.342], [0.046, 0.386], [0.055, 0.392], [0.055, 0.424], [0.034, 0.438], [0, 0.440]], { r: 0.008, n: q ? 18 : 44, bend: q ? 1 : 3 }), (x, y) => 0.18 + hand(x, y)),
    br(sweep([[0.128, 0.078, 0], [0.222, 0.140, 0], [0.285, 0.300, 0], [0.392, 0.452, 0]], [0.027, 0.020, 0.013, 0.0085], { sides: q ? 7 : 14, steps: q ? 10 : 30 })), br(at(turn([[0.016, -0.008], [0.016, 0.008], [0.009, 0.010], [0.009, -0.008]], { r: 0.002, n: 16, closed: true }), 0.388, 0.447, 0, 0, 0, -0.62), 0.6),
    br(sweep([[-0.030, 0.362, 0], [-0.130, 0.420, 0], [-0.238, 0.372, 0], [-0.246, 0.236, 0], [-0.156, 0.140, 0]], 0.0100, { sides: q ? 6 : 12, steps: q ? 12 : 34 }), 0.75), ...[0.120, 0.160].map(y => br(stud(-0.158, y, 0, 0.011), 0.6))); };
export function keeper() {
  const g = new THREE.Group(), b = new Builder(31), c = new THREE.Mesh(once('ph-can' + (plainly() ? 'l' : ''), can), tool()); coil(b, xf(0.30, 0.012, 0.10, 0, 0.9), { R: 0.30, r: 0.030, tail: [[-0.66, 0.032, 0.36], [-0.50, 0.032, 0.14], [-0.37, 0.036, 0.0]] }); c.castShadow = c.receiveShadow = true; c.raycast = () => {}; c.position.set(-0.20, 0.004, -0.10); c.rotation.y = 0.5; c.scale.setScalar(1.18); g.add(b.build(), c); return g;
}

// ---------- a lighthouse of the lesson: one of the four of the island, four times smaller. It comes out of the pavement, and its great brother in the distance has the same light ----------
export class Mini extends THREE.Group {
  /** h, painted: see tower() ; at = its foot ; mate = the great lighthouse that shows the same light */
  constructor(c, h, painted, at, { size = 0.26, mate } = {}) {
    super(); const t = this.t = tower(h, painted).resize(size); this.c = c; this.mate = mate; this.tall = (h + 2.45) * size; this.position.copy(at); this.up = this.want = 0; t.traverse(o => { o.raycast = () => {}; }); this.add(t);
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.40, this.tall, 10).translate(0, this.tall / 2, 0), new THREE.MeshBasicMaterial({ visible: false })); this.add(this.hit); this.eye = new THREE.Vector3(at.x, (h + 0.84) * size, at.z); this.hand = new THREE.Vector3(at.x, this.tall * 0.62, at.z + 0.3); this._stand(); c.on(dt => this.tick(dt));
  }
  _stand() { const k = this.up * this.up * (3 - 2 * this.up); this.visible = k > 0.002; this.t.position.y = -(1 - k) * (this.tall + 0.1); }
  tick(dt) { if (this.up !== this.want) { this.up = this.want > this.up ? Math.min(1, this.up + dt / 0.85) : Math.max(0, this.up - dt / 0.6); this._stand(); } if (this.visible) this.t.tick(dt); }
  rise(v = true) { this.want = v ? 1 : 0; return this; }
  /** its light, 0..1, and the one of its brother. now = without waiting */
  light(v, now) { now ? this.t.now(v) : this.t.set(v); this.mate?.set(v); return this; }
}

// ---------- the computer of one day: round plates that hang one under the other in the cold, thin columns, and fine tubes that go down with a loop to a chip at the very bottom ----------
const PLATES = [[0, 0.60], [-0.36, 0.55], [-0.70, 0.46], [-1.00, 0.37], [-1.26, 0.28]], THICK = 0.026;
const machine = function* () { const L = [], q = plainly(), n = q ? 28 : 72, put = (g, kind, o) => L.push(piece(g, kind, { s: 0.010, ...o })), rod = (x, z, y0, y1, r, k = q ? 6 : 12) => new THREE.CylinderGeometry(r, r, y1 - y0, k).translate(x, (y0 + y1) / 2, z), C = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  for (const [i, [y, r]] of PLATES.entries()) { yield; put(turn([[0, y + THICK], [r - 0.030, y + THICK], [r - 0.026, y + THICK + 0.010], [r, y + THICK + 0.010], [r, y], [0, y]], { r: 0.005, n }), 'silver', { rub: 0.4 }); for (let j = 0; j < (q ? 8 : 18); j++) { const [x, z] = C(j / (q ? 8 : 18) * Math.PI * 2 + 0.1, r - 0.013); put(rod(x, z, y + THICK + 0.008, y + THICK + 0.020, 0.0065, 6), 'steel', { rub: 0.4 }); }
    const next = PLATES[i + 1]; if (!next) break; const [y1, r1] = next, top = y, low = y1 + THICK; for (let j = 0; j < 6; j++) { const [x, z] = C((j + (j % 2 ? 0.16 : -0.16)) / 6 * Math.PI * 2 + i * 0.35, r1 - 0.055); put(rod(x, z, low, top, 0.0105), 'silver', { rub: 0.6 }); for (const e of [low + 0.012, top - 0.012]) put(rod(x, z, e - 0.012, e + 0.012, 0.0185), 'steel', { rub: 0.35 }); }
    const m = q ? 7 : 20 - i * 2, k = 0.030 - i * 0.002; for (let j = 0; j < m; j++) { if (j % 7 === 6) yield; const a = j / m * Math.PI * 2 + i * 0.7, [x, z] = C(a, r1 * 0.60), [u, v] = [Math.cos(a), -Math.sin(a)], ym = (top + low) / 2 + 0.02 * Math.sin(j * 2.4), P = [[x, top, z], [x, ym + k * 1.6, z]]; for (let t = 0; t <= 8; t++) { const w = t / 8 * Math.PI * 2, s = Math.sin(w) * k * 1.1; P.push([x + u * s, ym + k * Math.cos(w) - (t - 4) * 0.003, z + v * s]); } P.push([x, ym - k * 0.4, z], [x, low, z]); if (!q || j % 2) put(sweep(P, 0.0052, { sides: q ? 4 : 6, steps: q ? 16 : 34, caps: false }), 'silver', { rub: 0.7 }); else put(rod(x, z, low, top, 0.0052, 4), 'silver'); put(rod(x, z, top - 0.050, top - 0.012, 0.0115, 8), 'dark'); }
    for (let j = 0; j < 3 + (i === 1); j++) { const a = j * 2.2 + i * 1.3, [x, z] = C(a, r1 * 0.86); put(at(G.rbox(0.085, 0.052, 0.046, 0.006, 1), x, low + 0.026, z, 0, a), j % 2 ? 'dark' : 'steel', { rub: 0.3 }); } }
  yield; put(turn([[0, -1.62], [0.112, -1.62], [0.126, -1.60], [0.126, -1.34], [0.150, -1.33], [0.150, -1.30], [0.060, -1.29], [0.060, -1.255], [0, -1.255]], { r: 0.006, n }), 'silver', { rub: 0.5 }); for (const y of [-1.40, -1.53]) put(new THREE.TorusGeometry(0.1275, 0.0055, 8, n).rotateX(Math.PI / 2).translate(0, y, 0), 'steel', { rub: 0.4 });
  put(rod(0, 0, -0.98, 1.5, 0.050, n / 2), 'steel', { rub: 0.55 }); put(turn([[0.050, 0.06], [0.105, 0.05], [0.105, 0.026], [0.050, 0.026]], { r: 0.006, n, closed: true }), 'steel', { rub: 0.4 }); for (let j = 0; j < 3; j++) { const [x, z] = C(j / 3 * Math.PI * 2 + 0.5, 0.45); put(rod(x, z, THICK, 1.5, 0.017), 'steel', { rub: 0.55 }); put(rod(x, z, THICK, THICK + 0.05, 0.034), 'steel', { rub: 0.3 }); } yield; return together(...L); };
const cold = () => once('ph-cold', () => craft(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.4 }), { key: 'cold', surf: 'made(vColor.rgb, vON, sysV, diffuseColor.rgb, roughnessFactor, metalnessFactor, sysN); diffuseColor.rgb *= vec3(1.02, 1.17, 1.38);' }));
export class Machine extends THREE.Group {
  /** its origin is its highest plate. It looks at what is under it with a cone of cold light and a ring that goes down and up */
  constructor(size = 1) {
    super(); this.scale.setScalar(size); this.size = size; this.body = new THREE.Mesh(shape('machine'), cold()); this.body.castShadow = this.body.receiveShadow = true; this.body.raycast = () => {}; this.beam = new Beam({ len: 2.6, r0: 0.07, r1: 0.95, color: '#dcebff' }); this.beam.position.y = -1.62; this.beam.rotation.x = Math.PI / 2; this.add(this.body, this.beam);
    this.line = new THREE.Mesh(new THREE.TorusGeometry(1, 0.011, 6, 120).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); this.line.raycast = () => {}; this.line.visible = false; this.add(this.line);
  }
  light(k) { this.beam.set(k); return this; }
  /** the ring of light at depth y under the machine, r = its radius, k = how bright, all in metres of the stage */
  ring(y, r, k) { this.line.position.y = -y / this.size; this.line.scale.setScalar(r / this.size); this.line.material.opacity = k; this.line.visible = k > 0.01; return this; }
  dispose() { this.line.geometry.dispose(); this.line.material.dispose(); }
}

// ---------- the copy of a lock: twelve pieces that look for their place. Together they make a ring that deceives; or they shake, turn grey and fall ----------
const TWELVE = 12;
export class Copy extends THREE.Group {
  constructor(r = 0.6) {
    super(); this.r = r; this.m = steel({ own: true, color: '#e0596c', emissive: '#d22f45', emissiveIntensity: 0.14, key: 'copy' }); this.mesh = new THREE.InstancedMesh(once('ph-shard', () => { const w = Math.PI / TWELVE * 0.955, h = 0.10, e = 0.012, g = new THREE.Shape(); g.absarc(0, 0, 1.046 - e, Math.PI / 2 - w, Math.PI / 2 + w, false); g.absarc(0, 0, 0.950 + e, Math.PI / 2 + w, Math.PI / 2 - w, true); return new THREE.ExtrudeGeometry(g, { depth: (h - e) * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 2, curveSegments: 8 }).translate(0, -1, e - h).rotateX(Math.PI / 2); }), this.m, TWELVE); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.raycast = () => {}; this.add(this.mesh); this.o = new THREE.Object3D(); this.at = Array.from({ length: TWELVE }, () => 0); this.drop = 0; this.jolt = 0; this.k(0);
  }
  /** 0 = a cloud of pieces under the machine, 1 = a whole ring. from = where the cloud is, above its centre */
  k(v, t = 0, from = 0.75) {
    const { o, r } = this; for (let i = 0; i < TWELVE; i++) { const a = i / TWELVE * Math.PI * 2, u = clamp(v * 1.7 - 0.7 * ((i * 7) % TWELVE) / TWELVE), e = u * u * (3 - 2 * u), f = this.drop ? clamp(this.drop * 1.5 - 0.5 * ((i * 5) % TWELVE) / TWELVE) : 0, s = this.jolt * 0.045; const R = r * (0.25 + 0.75 * e) * (1 + 0.5 * f) * (1 + s * Math.sin(t * 47 + i * 2.3)); o.position.set(Math.sin(a + (1 - e) * 1.9) * R, (1 - e) * from + s * r * Math.sin(t * 53 + i * 4.1) - (f * f) * (this.fall || 1.5), Math.cos(a + (1 - e) * 1.9) * R);
      o.rotation.set((1 - e) * 2.2 * Math.sin(i * 3.1) + f * 3.1 * Math.cos(i * 1.7) + s * Math.sin(t * 41 + i), a + (1 - e) * 2.6 + f * 1.4 * Math.sin(i), (1 - e) * 1.8 * Math.cos(i * 2.3) + f * 2.6 * Math.sin(i * 2.9) + s * 1.4 * Math.cos(t * 44 + i * 1.3)); o.scale.setScalar(Math.max(1e-3, r * Math.min(1, u * 6) * (1 - clamp(f * 4 - 3)))); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); } this.mesh.instanceMatrix.needsUpdate = true; return this; }
  /** its colour: c ; e = how much light it gives */
  tint(c, e = 0.14) { this.m.color.set(c); this.m.emissive.set(c); this.m.emissiveIntensity = e; return this; }
  dispose() { this.mesh.dispose(); this.m.dispose(); }
}
