// What the greenhouse adds to the lesson kit: a batch (a long block of pink glass with three places), its data (a sheet of fine lines), the curtain of dots with its real
// error-correcting code, the lotus flowers that make proofs, and the proof itself, a spark in a crystal.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, Builder, glow } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { clamp, damp, noise3 } from '../core/noise.js';
import { Block, brickGeo, steel } from '../core/stage.js';
import { once, C, rnd } from '../core/stage_base.js';
import { ring, raw } from '../core/masonry.js';
import { pool } from './set_ancre.js';

const FONT = '"Google Sans Flex Rounded", sans-serif', PALE = '#ffc9ea', RED = '#ff3f58';

// ---------- a batch ----------
const LEN = 2.8, BAY = 0.655, FLOOR = -0.365;
/** The number of the account, large, at the right end of the glass */
export function figure(s) { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.font = `640 128px ${FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 128, 102); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
/** Makes the glass of a block longer than it is high: D = what is added on each side. Returns the tool that changes the drawing of the glass */
function longer(b, D) {
  const d = D.toFixed(3), sw = (a, c) => { const f = b.m.fragmentShader; if (!f.includes(a)) console.warn('batch: the glass has changed', a); b.m.fragmentShader = f.replaceAll(a, c); }; if (D) b.body.geometry = once('gen-long' + d, () => brickGeo(1 + 2 * D, 1, 1)); // the same edges as a block, only further apart
 
  sw('const float S = 0.485,', `const vec3 L = vec3(${(0.485 + D).toFixed(3)}, 0.485, 0.485); const float S = 0.485,`); sw('(vec3(S) - o*sign(r))', '(L - o*sign(r))'); sw('clamp(vO, vec3(-S), vec3(S))', 'clamp(vO, -L, L)'); sw('vec3 a = abs(e); float m', `vec3 a = abs(e) - vec3(${d}, 0.0, 0.0); float m`);
  sw('vec2 pc = e.xz -', `vec2 pc = vec2(max(abs(e.x) - ${d}, 0.0), e.z) -`); sw('vec3 q = abs(o + r*tb); float b', `vec3 fp = o + r*tb, q = abs(fp) - vec3(${d}, 0.0, 0.0); float b`); return sw;
}
/**
 * The same glass as the blocks, three places long. size = its height ; the payments rest where they arrive, ours is place 1 of the glass and always golden.
 * wait(k): the three rings that wait for a payment ; seal(k): 0 = being filled, 1 = full and closed
 */
export class Batch extends Block {
  constructor({ size = 1.2, ...o } = {}) {
    super({ kind: 'zk', size, pays: 0, seed: 4, ...o }); this.isBatch = true; const more = { uEdge: { value: C(PALE) }, uWait: { value: new THREE.Vector4(-9, -9, -9, 0) }, uNext: { value: 0 } }; Object.assign(this.u, more); Object.assign(this.m.uniforms, more);
    const sw = longer(this, LEN / 2 - 0.5); sw('const vec3 L =', 'uniform vec3 uEdge; uniform vec4 uWait; uniform float uNext; const vec3 L ='); sw('vec3(0.16, 0.95, 0.66)*1.12', 'uEdge*1.12');
    // three fine circles, standing where the payments will rest
    sw('  // the thread of the chain goes', `  { float fr_ = step(0.9, n.z), s = (0.02 - o.z)/r.z; vec2 fp = o.xy + r.xy*s; for (int i=0;i<3;i++) { float x_ = i == 0 ? uWait.x : i == 1 ? uWait.y : uWait.z, rr = length(fp - vec2(x_, ${(FLOOR + 0.265).toFixed(3)})), aa = fwidth(rr) + 0.0015, nx = clamp(1.0 - abs(float(i) - uNext), 0.0, 1.0)*step(-0.5, float(i) - uNext), on = uWait.w*step(uNext - 0.5, float(i)); body = mix(body, vec3(1.0), smoothstep(0.262, 0.0, rr)*0.42*nx*on*fr_ + step(rr, 0.25)*0.10*on*fr_); body = mix(body, uB*0.8 + 0.10, smoothstep(aa, -aa, abs(rr - 0.25) - 0.0045)*(0.38 + 0.55*nx)*on*fr_); } }\n  // the thread of the chain goes`);
    sw('vec2 uv = (vO.xy - vec2(-0.385, 0.215))/vec2(0.555, 0.185);', `vec2 uv = (vO.xy - vec2(${(LEN / 2 - 0.115 - 0.68).toFixed(3)}, -0.255))/vec2(0.68, 0.51);`); sw('mix(vec3(0.98), vec3(0.09, 0.20, 0.42), uClear)', 'mix(vec3(0.98), vec3(0.40, 0.05, 0.24), smoothstep(0.0, 0.35, uClear))');
    this.seat = [0, 1, 2].map(i => this.home(i, 0)); this.k = 1; this.lift = 0;
  }
  /** middle of place i on the floor. k 0 = the number has its own room at the right end, 1 = three even places */
  home(i, k = this.k) { const a = -LEN / 2 + 0.16 + BAY * (i + 0.5), b = (i - 1) * 0.86; return a + (b - a) * k; }
  number(s) { s = String(s ?? ''); this.n = s; const u = this.u.uNum; if (this.own) u.value.dispose(); this.own = !!s; if (s) { u.value = figure(s); this.u.uNumK.value = 1; } else this.u.uNumK.value = 0; return this; }
  /** opens it: clear glass, three rings, the account */
  empty(n = 0) { this.seal(0); this.sum = n; this.number(this.write(n)); this.next = 0; this.u.uNext.value = 0; this.in = [-1, -1, -1]; return this; }
  write(n) { return String(Math.round(n)).replace('-', '−'); }
  /** 0 = being filled, 1 = full: the glass takes its colour, the payments spread evenly, the number has done its job */
  seal(k) { this.k = k; this.u.uClear.value = 0.54 * (1 - k); this.u.uWait.value.set(this.home(0), this.home(1), this.home(2), 1 - k); this.u.uNumK.value = this.n ? 1 - clamp(k * 2.5) : 0; this.in?.forEach((slot, place) => { if (slot >= 0) this.P[slot].x = this.home(place); }); return this; }
  /** all three payments are there, at once */
  full() { this.in = [0, 2, 1]; this.u.uGold.value = 1; for (const [s, r] of [[0, 0.25], [2, 0.25], [1, 0.285]]) this.P[s].set(0, FLOOR + r, 0.02, r); return this.seal(1); }
  /** the rim takes a light: a colour and how much of it */
  edge(k, c) { if (c) this.u.uEdge.value.set(c); this.u.uMint.value = k; return this; }
  /** where a payment waits above place i, in the space of the parent */
  above(i, y = 0.9, out = new THREE.Vector3()) { return out.set(this.home(i), y, 0.02).multiplyScalar(this.size).multiply(this.scale).add(this.position); }
  /** a payment drops into the next free place */
  async take(p, S) {
    const c = S.ctx, i = this.next++, slot = p.ours ? 1 : i > 1 || this.in[0] >= 0 && this.in.includes(0) ? 2 : 0, r = p.r / this.size, top = this.above(i, 0.5 + r + 0.05); await p.fly(top, { dur: Math.min(0.5, 0.18 + p.position.distanceTo(top) * 0.12), arc: 0.18, ease: 'io' }); p.name_?.(0);
    const P = this.P[slot], y1 = FLOOR + r, y0 = 0.5 + r + 0.05; if (p.ours) this.u.uGold.value = 1; this.in[i] = slot; P.set(this.home(i), y0, 0.02, 0.0001); let gone = false; this.u.uNext.value = this.next;
    await c.tween(0.46, (k, t) => { const q = Math.min(1, t / 0.55), b = t > 0.55 ? Math.sin((t - 0.55) / 0.45 * Math.PI) * 0.045 : 0, y = y0 + (y1 - y0) * q * q + b; if (y < 0.5 - r * 0.4) { P.w = r; P.y = Math.min(y, 0.485 - r); if (!gone) { gone = true; p.visible = false; } } else { p.position.y = this.position.y + y * this.size * this.scale.y; } this.lit(0.22 * Math.sin(t * Math.PI)); }, 'lin'); p.visible = false; P.y = y1; P.w = r; this.lit(0); return i;
  }
  /** the account goes to a new number, quickly, like a counter */
  async count(to, S) { const a = this.sum, n = Math.abs(to - a), N = Math.min(12, n); this.sum = to; let last = a; await S.ctx.tween(0.45, k => { const v = Math.round(a + (to - a) * Math.round(k * N) / N); if (v !== last && this.sum === to) { last = v; this.number(this.write(v)); } }, 'out'); if (this.sum === to) this.number(this.write(to)); }
}
/** A batch seen from further away, for the challenge: a cube with its number, large. long = its computation is twice as big, and so is the glass */
export class Lot extends Block {
  constructor({ size = 0.5, long = false, n = '', kind = 'zk' } = {}) { super({ kind, size, pays: 0, n }); this.long = long; this.len = long ? 1.6 : 1; const sw = longer(this, this.len / 2 - 0.5); sw('vec2 uv = (vO.xy - vec2(-0.385, 0.215))/vec2(0.555, 0.185);', 'vec2 uv = (vO.xy + vec2(0.45, 0.35))/vec2(0.90, 0.675);'); }
  number(s) { s = String(s ?? ''); this.n = s; if (this.own) this.u.uNum.value.dispose(); this.own = !!s; if (s) { this.u.uNum.value = figure(s); this.u.uNumK.value = 1; } return this; }
}
/** the light of a batch on the ground: the same as a block, but as long as it is */
export function put(S, b) { S.add(b); S.cast(b); for (const q of S.shades) if (q.b === b) { q.material.fragmentShader = q.material.fragmentShader.replace('(-0.5 - o)/d, b = (0.5 - o)/d', `(-vec3(${LEN / 2}, 0.5, 0.5) - o)/d, b = (vec3(${LEN / 2}, 0.5, 0.5) - o)/d`); const t = q.tick; q.tick = y => { const r = t.call(q, y), w = (LEN - 1) * b.size * b.scale.x; q.scale.x += w; q.scale.z += w; return r; }; } return b; }
/** the amount of a payment, written on the front of its pearl */
export function amount(p, s) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.font = `680 100px ${FONT}`; x.fillStyle = p.ours ? '#5a2600' : '#22365f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 125, 134); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const w = 0.80, g = once('gen-cap', () => new THREE.SphereGeometry(1.012, 32, 24, Math.PI / 2 - w, w * 2, Math.PI / 2 - w, w * 2)), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.scale.setScalar(p.r); p.S.ctx.on(() => { if (p.visible && m.visible) m.lookAt(p.S.ctx.app.camera.position); }); m.raycast = () => {}; m.renderOrder = 1; p.add(m); p.name_ = k => { m.material.opacity = k; m.visible = k > 0.01; }; const d = p.dispose; p.dispose = () => { d?.call(p); m.material.dispose(); t.dispose(); }; return p;
}

// ---------- paper: the ticket of the coat check, and the receipt with its three boxes ----------
/** A slip of paper, a little bent, drawn on a canvas. half(v) = half of its width at the height v (0 = low edge, 1 = top), foot(i) = how far up its low edge is at column i.
    The same enamel of colours as the plates of the model, only rough: no new shader in the middle of a lesson */
class Paper extends THREE.Group {
  constructor(S, { w = 1, h = 0.5, cols = 12, rows = 14, half = () => 1, foot = () => 0, bend = 0.05 } = {}) {
    super(); S.ctx.offs?.push(() => this.dispose()); this.S = S; this.w = w; this.h = h; this.r = h / 2; const c = this.cv = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const t = this.map = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const P = [], U = [], I = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const v = j / rows, e = (i / cols * 2 - 1) * half(v), y = j ? v : foot(i); P.push(e * w / 2, (y - 0.5) * h, bend * w * (e * e * 0.5 + Math.sin(y * 2.9 + 0.3) * 0.55)); U.push(e / 2 + 0.5, y); if (i < cols && j < rows) { const a = j * (cols + 1) + i; I.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = this.sheet = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: t, roughness: 0.86, metalness: 0 }), { rim: 0.05 })); m.castShadow = true; this.add(m);
  }
  /** the ground of the paper: its tone, a few fibres, a darker rim */
  ground(tone, rim) { const x = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height, g = x.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, tone[0]); g.addColorStop(1, tone[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineWidth = 1; for (let i = 0; i < 130; i++) { const a = rnd(i) * W, b = rnd(i + 200) * H, q = rnd(i + 400) * 6.3; x.strokeStyle = i % 3 ? '#8a6a3d12' : '#ffffff50'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 16, b + Math.sin(q) * 16); x.stroke(); } if (rim) { x.strokeStyle = rim; x.lineWidth = 7; x.strokeRect(3, 3, W - 6, H - 6); } return x; }
  dispose() { this.sheet.geometry.dispose(); this.sheet.material.dispose(); this.map.dispose(); this.ticks?.forEach(q => q.material?.dispose()); }
}
const type = (x, s, px, at, y, { w = 640, c = '#3a2b1a', al = 'left', max = 999 } = {}) => { x.font = `${w} ${px}px ${FONT}`; const q = x.measureText(s).width; if (q > max) x.font = `${w} ${px * max / q}px ${FONT}`; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, at, y); return Math.min(q, max); };
/** what one gets for the SYS left on NEVM: a pink ticket with its two notches, a hanger on the stub, the amount on the rest */
export class Ticket extends Paper {
  constructor(S, { w = 0.9, text = '50 SYS' } = {}) {
    const h = w * 0.46, n = 0.15, c = 0.08; super(S, { w, h, rows: 40, bend: 0.03, half: v => { const d = Math.abs(v - 0.5), k = h / w * 2, e = Math.max(0, d - 0.5 + c); return 1 - (d < n ? Math.sqrt(n * n - d * d) * k : 0) - (e ? (c - Math.sqrt(Math.max(0, c * c - e * e))) * k : 0); } });
    const x = this.ground(['#ffdcee', '#f7b9da'], null), H = this.cv.height, ink = '#8c1560'; x.strokeStyle = ink; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 9; x.setLineDash([1, 17]); x.beginPath(); x.moveTo(166, 16); x.lineTo(166, H - 16); x.stroke(); x.setLineDash([]); x.lineWidth = 10;
    x.beginPath(); x.arc(92, H * 0.33, 15, Math.PI * 1.02, Math.PI * 2.35); x.quadraticCurveTo(92, H * 0.45, 92, H * 0.49); x.lineTo(140, H * 0.70); x.lineTo(44, H * 0.70); x.lineTo(92, H * 0.49); x.stroke(); type(x, text, 92, 330, H * 0.52, { c: ink, al: 'center', max: 292 }); this.map.needsUpdate = true;
  }
}
/** a white tick, one metre wide: something has been checked */
export const tick = (color = '#ffffff') => { const m = new THREE.Mesh(once('gen-tick', () => mergeGeometries([[-0.23, -0.15, 0.368, 0.785], [0.14, 0, 0.738, -0.709]].map(([x, y, l, a]) => new THREE.CapsuleGeometry(0.1, l, 6, 14).scale(1, 1, 0.5).rotateZ(a).translate(x, y, 0)))), new THREE.MeshBasicMaterial({ color })); m.raycast = () => {}; m.visible = false; return m; };
/** The receipt: the amount, then three boxes, one for each answer the payment waits for. words = what they say, tick(i) marks one of them for good */
export class Receipt extends Paper {
  constructor(S, { w = 1, title = '80 SYS', words = ['', '', ''], colors = ['#d8479f', '#7a58e8', '#12a97c'] } = {}) {
    const teeth = 22, px = w / 512; super(S, { w, h: w * 1.13, cols: teeth, rows: 14, foot: i => i % 2 ? 0 : 0.034, bend: 0.05 }); this.words = words; this.title = title; this.colors = colors; this.done = [0, 0, 0];
    this.ticks = words.map((_, i) => { const q = tick(); q.position.copy(this.at(74, this.row(i))).z += 7 * px; q.userData.s = 54 * px; this.add(q); return q; }); this.draw();
  }
  row(i) { return 250 + i * 112; }
  /** a place of the drawing, in pixels, in the space of the paper */
  at(x, y) { const e = x / 256 - 1, v = 1 - y / this.cv.height; return new THREE.Vector3(e * this.w / 2, (v - 0.5) * this.h, 0.05 * this.w * (e * e * 0.5 + Math.sin(v * 2.9 + 0.3) * 0.55)); }
  draw() {
    const x = this.ground(['#fffaf0', '#f3e8d3'], null), g = x.createRadialGradient(76, 82, 4, 86, 94, 42); g.addColorStop(0, '#ffe9ae'); g.addColorStop(0.5, '#eeb950'); g.addColorStop(1, '#b67a1c'); x.fillStyle = g; x.beginPath(); x.arc(86, 94, 38, 0, 7); x.fill(); type(x, this.title, 84, 146, 98, { c: '#5a2f05', w: 680, max: 340 });
    x.strokeStyle = '#8a6a3d88'; x.lineWidth = 5; x.lineCap = 'round'; x.setLineDash([2, 15]); x.beginPath(); x.moveTo(34, 176); x.lineTo(478, 176); x.stroke(); x.setLineDash([]); x.font = `660 76px ${FONT}`; const size = Math.min(76, ...this.words.map(s => 76 * 350 / x.measureText(s || ' ').width)); // one size for the three words, as large as the longest one allows: they are read on a phone
    this.words.forEach((s, i) => { const y = this.row(i), on = this.done[i]; x.beginPath(); x.roundRect(40, y - 34, 68, 68, 18); if (on) { x.fillStyle = this.colors[i]; x.fill(); } else { x.strokeStyle = this.colors[i]; x.lineWidth = 7; x.stroke(); } type(x, s, size, 134, y + 4, { c: on ? '#2c2118' : '#6d5f4f', w: on ? 660 : 560, max: 356 }); }); this.map.needsUpdate = true;
  }
  /** the box takes its colour, a white tick jumps into it */
  async mark(i, { quick = false } = {}) { if (this.done[i]) return; this.done[i] = 1; this.draw(); const q = this.ticks[i], s = q.userData.s; q.visible = true; if (quick) { q.scale.setScalar(s); return; } const c = this.S.ctx; c.sfx('ring', { pitch: [4, 7, 12][i] }); await c.tween(0.45, k => q.scale.setScalar(Math.max(1e-3, s * k)), 'back'); }
}

// ---------- a crowd of payments that pours over a block: the first ones fill it, the lid closes, the others bounce off and gather on the ground ----------
const ROOM = 10;
export class Crowd extends THREE.Group {
  /** b = the block ; walls = boxes [x0, x1, y0, y1, z0, z1] on the stage that they bounce on ; n = how many */
  constructor(S, b, { n = 64, r = 0.088, walls = [], rand = Math.random } = {}) {
    super(); this.S = S; this.b = b; this.r = r; this.walls = walls; this.rand = rand; this.L = []; this.made = 0; this.n = n; this.at = S.where(b); b.show(0, false); b.pays = ROOM;
    const m = this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 22, 16), patch(new THREE.MeshStandardMaterial({ color: '#efece6', roughness: 0.2 }), { rim: 0.3 }), n); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.raycast = () => {}; m.count = 0; this.add(m); S.ctx.offs.push(() => { m.geometry.dispose(); m.material.dispose(); m.dispose(); });
    S.ctx.on(dt => this.step(Math.min(dt, 0.05)));
  }
  /** lets them out until there are k of them. Returns how many have not found room */
  to(k) { const q = this.rand; while (this.made < Math.min(k, this.n)) { const i = this.made++, h = this.b.size; this.L.push({ i, p: new THREE.Vector3(this.at.x + (q() - 0.5) * h * 0.5, this.at.y + h * (1.9 + q() * 0.5), this.at.z + (q() - 0.5) * h * 0.4), v: new THREE.Vector3((q() - 0.5) * 0.4, -2.2, 0), in: i < ROOM }); } return Math.max(0, this.made - ROOM); }
  step(dt) {
    if (!this.L.length) return; const { b, r, at } = this, h = b.size / 2, N = 3, d = dt / N, o = new THREE.Vector3();
    for (let s = 0; s < N; s++) for (const q of this.L) {
      if (q.off || q.calm > 0.5) continue; q.v.y -= 9.8 * d; q.p.addScaledVector(q.v, d);
      if (q.in) { if (q.p.y < at.y + h + r * 0.4) { q.off = true; this.S.ctx.sfx('tick', { pitch: q.i }); this.S.ctx.tween(0.42, k => b.put(q.i, 0.12 + 0.88 * k), 'lin').catch(() => {}); if (q.i === ROOM - 1) { this.S.ctx.tween(0.3, k => b.open(1 - k), 'in').catch(() => {}); this.S.ctx.sfx('dock'); } } continue; }
      for (const [x0, x1, y0, y1, z0, z1] of this.walls) { const a = [q.p.x - x0 + r, x1 + r - q.p.x, q.p.y - y0 + r, y1 + r - q.p.y, q.p.z - z0 + r, z1 + r - q.p.z]; if (a.some(v => v <= 0)) continue; let m = 0; for (let i = 1; i < 6; i++) if (a[i] < a[m]) m = i; const ax = 'xyz'[m >> 1], g = m & 1 ? 1 : -1; q.p[ax] += a[m] * g; if (q.v[ax] * g < 0) { q.v[ax] *= -0.42; if (ax === 'y') { const w = this.rand; q.v.x += (w() - 0.5) * 1.5; q.v.z += 0.5 + w() * 1.1; } } }
      if (q.p.y < r) { q.p.y = r; if (q.v.y < 0) q.v.y *= -0.38; const f = Math.exp(-2.6 * d); q.v.x *= f; q.v.z *= f; }
      for (const w of this.L) if (w !== q && !w.off && !w.in) { o.subVectors(q.p, w.p); const l = o.length(); if (l < r * 2 && l > 1e-4) { o.multiplyScalar((r * 2 - l) / l * 0.5); q.p.add(o); w.p.sub(o); w.calm = 0; q.v.addScaledVector(o, 5); w.v.addScaledVector(o, -5); } }
      q.calm = q.p.y < r * 1.2 && q.v.lengthSq() < 0.012 ? (q.calm || 0) + d : 0;
    }
    let n = 0; const M = new THREE.Matrix4(); for (const q of this.L) if (!q.off) this.mesh.setMatrixAt(n++, M.makeTranslation(q.p.x, q.p.y, q.p.z)); this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------- a small forged hook at the end of a chain: it is pulled to the block that will hold it ----------
export class Hook extends THREE.Group {
  constructor(r = 0.15) { super(); this.r = r; const m = new THREE.Mesh(once('gen-hook', () => new THREE.TorusGeometry(1, 0.26, 16, 40)), steel({ color: '#d9dde1' })); m.scale.setScalar(r); m.castShadow = true; const pad = new THREE.Mesh(once('gen-pad', () => new THREE.SphereGeometry(2.4, 8, 6)), new THREE.MeshBasicMaterial({ visible: false })); pad.scale.setScalar(r); this.ball = null; this.add(m, pad); }
}

// ---------- the data of a batch: a light sheet, its lines are the payments written one under the other ----------
const LINES = /* glsl */`float hash_(float n){ return fract(sin(n*127.1 + 3.7)*43758.5453); }
float bar_(vec2 p, float a, float b, float h){ float r = h; vec2 q = vec2(max(max(a + r - p.x, p.x - b + r), 0.0), p.y); return length(q) - r; }
/* rows of short strokes. p: 0..1 on both sides, n = how many rows, asp = width / height */
float rows_(vec2 p, float n, float asp){ float i = floor(p.y*n), y = (fract(p.y*n) - 0.5)/n, x = p.x*asp, d = 1e3, h = 0.135/n, a = 0.0; for (int j=0;j<7;j++) { float w = (0.10 + 0.26*hash_(i*7.3 + float(j)))*asp*0.62; float b = min(a + w, asp); if (b - a > h*2.2) d = min(d, bar_(vec2(x, y), a, b, h)); a = b + 0.055*asp; if (a > asp) break; } float w_ = fwidth(p.y)*1.1 + 1e-5; return smoothstep(w_, -w_, d); }`;
export class Sheet extends THREE.Group {
  constructor(S, { w = 1.4, h = 0.66 } = {}) {
    super(); S.ctx.offs.push(() => this.dispose()); this.w = w; this.h = h; this.r = h / 2; this.u = { uK: { value: 1 }, uFade: { value: 0 }, uAsp: { value: w / h } };
    const g = new THREE.PlaneGeometry(1, 1, 48, 20);
    this.mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...uniforms, ...this.u }, vertexShader: `varying vec2 vU; varying float vS; uniform float uTime, uAsp, uK; void main(){ vU = uv; vec3 p = position; p.y = 0.5 - (0.5 - p.y)*uK; float a = position.x*3.6 + uTime*1.15, b = position.y*2.0; p.z += sin(a + b)*0.055; vS = cos(a + b); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }`,
      fragmentShader: `varying vec2 vU; varying float vS; uniform float uAsp, uK, uNight, uFade; uniform sampler2D tNoise; ${LINES}
      void main(){ vec2 p = vec2(vU.x, 1.0 - vU.y); p.y *= uK; vec2 q = vec2((p.x - 0.5)*uAsp, p.y - uK*0.5), hs = vec2(uAsp*0.5, uK*0.5) - 0.09; vec2 dq = max(abs(q) - hs, 0.0); float d = length(dq) - 0.09, w = max(fwidth(length(q)), 1e-4); float a = smoothstep(w, -w, d); if (a < 0.01) discard;
        vec2 u = (p - vec2(0.075, 0.12))/vec2(0.85, 0.76); float ink = u.x > -0.01 && u.x < 1.01 && u.y > 0.0 && u.y < 1.0 ? rows_(u, 5.0, uAsp*0.85/0.76) : 0.0; vec3 c = mix(vec3(1.0, 0.945, 0.975), vec3(1.0), 0.5 + 0.5*vS)*(0.93 + 0.07*vS)*mix(1.0, 0.8, uNight); float fb = texture2D(tNoise, vU*vec2(0.9, 0.5)).a - 0.5, gr = texture2D(tNoise, vU*vec2(5.0, 2.4)).g - 0.5; c *= vec3(0.985, 0.965, 0.93)*(1.0 + fb*0.10 + gr*0.07); c = mix(c, vec3(0.62, 0.07, 0.36)*(1.0 + gr*0.5), ink*(0.90 + gr*0.25)); c = mix(c, vec3(1.0, 0.56, 0.82), smoothstep(-0.020, -0.004, d)*0.35); gl_FragColor = vec4(c, a*(1.0 - uFade));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.face = new THREE.Mesh(g, this.mat); this.face.scale.set(w, h, h); this.add(this.face);
  }
  /** unrolls from its upper edge */
  open(k) { this.u.uK.value = Math.max(0.02, k); this.visible = k > 0.01; return this; }
  dispose() { this.mat.dispose(); this.face.geometry.dispose(); }
}

// ---------- the code: a real one ----------
/** Reed-Solomon over the field of 257 numbers. The 16 steps of the computation are the values of one polynomial of degree 15 in 16 places; the curtain shows its values in 256 places.
    Two such polynomials meet at most 15 times: when one step is a lie, every one of the 240 new values is false. */
const Q = 257, mod = v => ((v % Q) + Q) % Q, power = (b, e) => { let r = 1; for (b = mod(b), e = mod2(e); e; e >>= 1, b = b * b % Q) if (e & 1) r = r * b % Q; return r; }, mod2 = e => ((e % 256) + 256) % 256;
export const place = (row, i) => power(3, 16 * i + row); // 3 gives every number of the field but 0, once
export function stretch(steps) { const X = steps.map((_, i) => place(0, i)), W = X.map((x, i) => power(X.reduce((s, y, j) => j === i ? s : s * mod(x - y) % Q, 1), 255)); return Array.from({ length: 256 }, (_, n) => { const row = n >> 4, i = n & 15; if (!row) return mod(steps[i]); const z = place(row, i); let s = 0; for (let j = 0; j < 16; j++) { let l = W[j]; for (let m = 0; m < 16; m++) if (m !== j) l = l * mod(z - X[m]) % Q; s = (s + l * mod(steps[j])) % Q; } return s; }); }
/** sixteen steps, one of them a lie. Returns the two curtains and where they differ */
export function lie(rand = Math.random) { const honest = Array.from({ length: 16 }, () => Math.floor(rand() * Q)), at = 3 + Math.floor(rand() * 10), told = [...honest]; told[at] = mod(told[at] + 1 + Math.floor(rand() * (Q - 1))); const a = stretch(honest), b = stretch(told); return { at, bad: b.map((v, i) => v !== a[i]), values: b }; }

/**
 * Sixteen dots on a line, then a curtain of 256. pitch = distance between two dots. Origin = middle of the first row.
 * rows(k): 0 = the first row only, 15 = everything ; the row that is being born slides out of the one above it.
 */
const cross = () => { const bar = once('gen-bar', () => new THREE.CapsuleGeometry(0.105, 0.72, 6, 14)), w = once('gen-barm', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })), x = new THREE.Group(); for (const a of [-1, 1]) { const q = new THREE.Mesh(bar, w); q.rotation.z = a * Math.PI / 4; q.scale.z = 0.4; q.raycast = () => {}; x.add(q); } return x; };
const violet = C('#d8479f'), red = C(RED), mixed = new THREE.Color();
export class Curtain extends THREE.Group {
  constructor(S, { pitch = 0.19, r = pitch * 0.335 } = {}) {
    super(); S.ctx.offs.push(() => this.dispose()); this.S = S; this.pitch = pitch; this.rad = r; this.k = 0; this.seen = Array(16).fill(0); this.isCurtain = true; const g = once('gen-dot', () => new THREE.SphereGeometry(1, 24, 16)), m = this.m = patch(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 }), { rim: 0.12, key: 'gen-dot', surf: 'totalEmissiveRadiance += diffuseColor.rgb*(0.30 + 0.25*uNight);' });
    const I = this.mesh = new THREE.InstancedMesh(g, m, 256); I.frustumCulled = false; I.castShadow = false; I.receiveShadow = false; I.raycast = () => {}; this.add(I); this.bad = new Float32Array(256); this.size = new Float32Array(256).fill(1); /** dots on their way to somewhere else: number -> [point, 0..1] */ this.go = {}; this.o = new THREE.Object3D(); for (let i = 0; i < 256; i++) I.setColorAt(i, violet);
    this.shell = new THREE.Mesh(new THREE.PlaneGeometry(17.4 * pitch, 1.5 * pitch), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, uK: this.caseK = { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = (uv - 0.5)*vec2(17.4, 1.5); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: `varying vec2 vU; uniform float uK, uNight; uniform sampler2D tNoise; void main(){ float d = length(vec2(max(abs(vU.x) - 7.92, 0.0), vU.y)) - 0.61, w = fwidth(d), a = smoothstep(w, -w, d), up = vU.y/0.61, gr = texture2D(tNoise, vec2(vU.x*0.03, vU.y*1.7)).a - 0.5, big = smoothstep(0.12, 0.03, w); // a rail of brushed silver: a rounded rim, a groove, one small seat under every point
      vec3 c = mix(vec3(0.60, 0.62, 0.67), vec3(0.90, 0.91, 0.94), smoothstep(-1.0, 1.0, up)) + gr*0.10*big; float gv = length(vec2(max(abs(vU.x) - 7.86, 0.0), vU.y)) - 0.44, in_ = smoothstep(w, -w, gv); c = mix(c, mix(vec3(0.86, 0.86, 0.91), vec3(0.62, 0.62, 0.70), smoothstep(-0.8, 0.9, up*1.3)) + gr*0.05*big, in_); c *= 1.0 - 0.35*smoothstep(w*1.4 + 0.02, 0.0, abs(gv)); c += 0.10*smoothstep(-0.10, -0.02, d)*smoothstep(-0.1, 0.8, up);
      float x = vU.x - 0.5, s = length(vec2(fract(x) - 0.5, vU.y)), sh = length(vec2(fract(x) - 0.5 - 0.05, vU.y + 0.10)); c *= 1.0 - in_*(0.42*smoothstep(0.46, 0.26, sh)); c = mix(c, vec3(0.30, 0.20, 0.52), in_*0.55*smoothstep(w + 0.012, 0.0, abs(s - 0.395))); c = mix(c, vec3(0.42, 0.40, 0.50), smoothstep(w + 0.012, 0.0, abs(fract(vU.x) - 0.5) - 0.0)*step(abs(abs(vU.y) - 0.515), 0.05)*step(abs(vU.x), 7.6)*0.55*big); c *= mix(1.0, 0.72, uNight); gl_FragColor = vec4(c, a*0.97*uK);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.shell.position.z = -r * 1.6; this.shell.renderOrder = -1; this.shell.raycast = () => {}; this.add(this.shell);
    this.marks = [0, 1].map(() => { const x = cross(); x.visible = false; x.scale.setScalar(0.001); this.add(x); return x; }); this.draw();
  }
  at(row, i, out = new THREE.Vector3()) { return out.set((i - 7.5) * this.pitch, -row * this.pitch, 0); }
  draw() {
    const o = this.o; for (let n = 0; n < 256; n++) { const row = n >> 4, i = n & 15; let s = this.size[n]; if (!row) { this.at(0, i, o.position); s *= this.seen[i]; } else { const q = clamp(this.k - row + 1), e = q * q * (3 - 2 * q); this.at(row - 1 + e, i, o.position); s *= q <= 0 ? 0 : 0.35 + 0.65 * e; } if (this.drop) o.position.y -= this.drop[n]; if (this.go[n]) o.position.lerp(...this.go[n]); o.scale.setScalar(Math.max(1e-4, s * this.rad)); o.updateMatrix(); this.mesh.setMatrixAt(n, o.matrix); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  rows(k) { this.k = clamp(k, 0, 15); this.draw(); return this; }
  /** how false a dot looks, 0..1: it turns red and gets a little smaller */
  tell(n, k) { this.bad[n] = k; this.mesh.setColorAt(n, mixed.lerpColors(violet, red, k)); this.mesh.instanceColor.needsUpdate = true; }
  /** a white cross on a dot. j = 0 or 1 */
  cross(j, n, k) { const x = this.marks[j]; this.at(n >> 4, n & 15, x.position); x.position.z = this.rad * this.size[n] * 1.02; x.scale.setScalar(Math.max(1e-3, this.rad * this.size[n] * k)); x.visible = k > 0.01; }
  dispose() { this.m.dispose(); this.mesh.dispose(); }
}

// ---------- the proof: a rose spark in a crystal ----------
export class Proof extends THREE.Group {
  constructor(S, { size = 0.5 } = {}) {
    super(); S.ctx.offs.push(() => this.dispose()); this.size = size; this.r = size * 0.5; const u = this.u = { uK: { value: 1 }, uBad: { value: 0 } }, gem = once('gen-gem', () => { const P = [[0, -0.62], [0.235, -0.24], [0.285, 0.10], [0.215, 0.30], [0, 0.62]].map(p => new THREE.Vector2(...p)); const g = new THREE.LatheGeometry(P, 6).toNonIndexed(); g.computeVertexNormals(); return g; });
    this.m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...uniforms, ...u }, vertexShader: 'varying vec3 vN, vW, vO, vC; void main(){ vO = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vC = (inverse(modelMatrix)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vN, vW, vO, vC; uniform vec3 uKeyDir, uKeyCol; uniform float uNight, uK, uTime, uBad;
      void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition), r = normalize(vO - vC); float nv = clamp(-dot(n, v), 0.0, 1.0), up = n.y*0.5 + 0.5, day = 1.0 - uNight; vec3 c = mix(vec3(0.50, 0.03, 0.22), vec3(1.0, 0.34, 0.62), up*0.8 + 0.2*nv); vec3 rf = reflect(v, n); c += vec3(1.0, 0.76, 0.88)*(pow(1.0 - nv, 2.4)*0.55 + smoothstep(0.35, 0.95, rf.y)*0.20)*mix(0.6, 1.0, day);
      float s = max(dot(rf, uKeyDir), 0.0); c += (0.3 + 0.7*uKeyCol/max(max(uKeyCol.r, uKeyCol.g), 0.01))*(pow(s, 18.0)*0.35); float g = length(cross(vC - vec3(0.0, 0.06, 0.0), r)), w = 0.94 + 0.06*sin(uTime*3.1); c += (vec3(1.0, 0.46, 0.70)*exp(-g*g*34.0)*0.85 + vec3(1.0, 0.96, 1.0)*exp(-g*g*330.0)*2.2)*w*uK*(1.0 - uBad); { vec3 ln = normalize(cross(dFdx(vO), dFdy(vO))); ln *= -sign(dot(ln, r)); vec3 q = refract(r, ln, 0.64); float an = atan(q.z, q.x)*0.95493 + ln.x*1.7 + ln.y*2.3, f1 = pow(abs(fract(an) - 0.5)*2.0, 3.0), f2 = pow(abs(fract(an*0.5 + vO.y*0.9 + q.y*1.3) - 0.5)*2.0, 5.0); c = c*(0.72 + 0.5*f1) + vec3(1.0, 0.44, 0.70)*(f1*0.16 + f2*0.30)*mix(0.7, 1.0, day); } c = mix(c, vec3(1.0, 0.16, 0.26)*(0.30 + 0.95*dot(c, vec3(0.4, 0.4, 0.2))), uBad); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.gem = new THREE.Mesh(gem, this.m); this.gem.scale.setScalar(size); this.halo = glow('#ff86bf', size * 2.6, 0.5); this.halo.raycast = () => {}; this.add(this.gem, this.halo); this.on = S.ctx.on((dt, t) => { this.gem.rotation.y += dt * 0.7; this.halo.material.opacity = (0.42 + 0.06 * Math.sin(t * 3.1)) * this.u.uK.value; });
  }
  /** a false one: red, with the same white cross as the false dots */
  bad(on) { this.u.uBad.value = on ? 1 : 0; this.halo.material.color.set(on ? RED : '#ff86bf'); if (on && !this.x) { this.x = cross(); this.x.scale.setScalar(this.size * 0.36); this.x.position.z = this.size * 0.34; this.add(this.x); } if (this.x) this.x.visible = !!on; return this; }
  dispose() { this.m.dispose(); this.halo.material.dispose(); }
}

// ---------- a lotus: it makes a proof and shows it when it is ready. Real petals, thin enough for the light, on a wet leaf ----------
const AXES = 'vec3 q0_ = dFdx(vWP), q1_ = dFdy(vWP);';
/** one petal, its foot at the origin: a boat with a drawn-out tip. Its colour carries where a point lies: across (0..1), along (0..1) */
const petal = () => once('gen-petal', () => {
  const N = 14, M = 8, P = [], K = [], I = []; for (let i = 0; i <= N; i++) { const v = i / N, w = 0.40 * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.975 + 0.025, 0.80)), 0.72) * (1 - 0.06 * v) + 0.028 * (1 - v), z = 0.25 * Math.sin(Math.PI * Math.min(1, v * 0.96)) + 0.05 * v * v * v - 0.02; for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1, e = u * u; P.push(u * w * (1 - 0.10 * e * Math.sin(Math.PI * v)), v + 0.02 * (1 - e) * v, z - 0.46 * e * w * (1 - 0.35 * v) + 0.012 * Math.sin(v * 17 + u * 2) * e * v); K.push(u * 0.5 + 0.5, v, 0); if (i < N && j < M) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
const petalMat = u => patch(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), { rim: 0.10, uni: u, key: 'gen-lotus', extraVert: 'vColor.b = float(gl_InstanceID);', pars: 'uniform float uGlow; vec3 gThin = vec3(0.0);', surf: /* glsl */`
  float u_ = vColor.r*2.0 - 1.0, v_ = vColor.g, id_ = floor(vColor.b + 0.5), h_ = fract(sin(id_*12.9898)*43758.5453), out_ = smoothstep(4.0, 26.0, id_), n_ = texture2D(tNoise, vec2(u_*0.35 + h_, v_*0.22 + h_*3.0)).a - 0.5, c_ = u_*(6.5 + 1.2*sin(v_*3.0)) + n_*0.5, w_ = max(fwidth(c_), 1e-3);
  float vein_ = (1.0 - smoothstep(0.03, 0.17 + w_, abs(fract(c_ + 0.5) - 0.5)))*min(1.0, 0.25/w_)*smoothstep(0.02, 0.20, v_)*(1.0 - 0.6*v_), rib_ = smoothstep(0.10, 0.0, abs(u_))*(1.0 - v_), edge_ = smoothstep(0.80, 1.0, abs(u_)), tip_ = smoothstep(0.42, 1.02, v_ + abs(u_)*0.16 + n_*0.12);
  vec3 a_ = mix(vec3(0.86, 0.86, 0.66), vec3(0.96, 0.74, 0.86), smoothstep(0.02, 0.28, v_)); a_ = mix(a_, vec3(0.80, 0.14, 0.48), tip_*(0.60 + 0.30*out_)); a_ = mix(a_, vec3(0.86, 0.34, 0.62), (0.10 + 0.22*out_)*smoothstep(0.1, 0.5, v_)); a_ *= 0.92 + 0.16*h_ + 0.12*n_; a_ = mix(a_, a_*vec3(0.66, 0.52, 0.84), vein_*0.38); a_ = mix(a_, vec3(0.46, 0.50, 0.30), rib_*0.22*(1.0 - smoothstep(0.0, 0.5, v_))); a_ *= mix(1.0, 1.20, edge_);
  diffuseColor.rgb = a_; gThin = a_*a_*(1.35 - 0.55*vein_ - 0.45*rib_)*(0.55 + 0.45*v_); float t_ = vein_*0.8 - 0.4*rib_; ${AXES} vec3 r1_ = cross(q1_, sysN), r2_ = cross(sysN, q0_); float dt_ = dot(q0_, r1_); if (abs(dt_) > 1e-12) sysN = normalize(sysN + clamp(sign(dt_)*(dFdx(t_)*r1_ + dFdy(t_)*r2_)/max(abs(dt_), 1e-9)*0.0011, vec3(-0.18), vec3(0.18)));
  roughnessFactor = 0.46 + 0.14*vein_; totalEmissiveRadiance += a_*(0.03 + 0.30*uNight) + vec3(1.0, 0.46, 0.68)*uGlow*exp(-v_*3.6)*0.42;`,
  extraFrag: 'float th_ = max(-dot(sysN, uKeyDir), 0.0); outgoingLight += gThin*(uKeyCol*(0.40*th_*mix(0.35, 1.0, sysSh) + 0.10*pow(max(dot(sysV, uKeyDir), 0.0), 2.0)) + uFillS*0.16); // the sun comes through a petal' });
/** the leaf that carries it: round, with its cut, its raised rim, its veins, and the water that will not wet it */
const leafGeo = () => once('gen-pad', () => { const N = 56, M = 6, P = [], K = [], I = []; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const q = i / M, a = Math.PI + 0.10 + j / N * (Math.PI * 2 - 0.20), wob = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7), r = 0.52 * q * wob * (1 - 0.05 * Math.exp(-Math.pow((a - Math.PI) * 6, 2))); P.push(Math.sin(a) * r, -0.030 + 0.050 * Math.pow(q, 5) * (1 + 0.5 * Math.sin(a * 5 + 2)) + 0.012 * q * Math.sin(a * 4), Math.cos(a) * r); K.push(Math.sin(a) * q * 0.5 + 0.5, q, Math.cos(a) * q * 0.5 + 0.5); if (i < M && j < N) { const b = i * (N + 1) + j, c = b + N + 1; I.push(b, c, b + 1, b + 1, c, c + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
const leafStuff = () => once('gen-leaf', () => patch(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }), { rim: 0.05, key: 'gen-leaf', pars: 'float gDrop = 0.0; vec2 gAt = vec2(0.0);', surf: /* glsl */`
  vec2 p_ = vec2(vColor.r, vColor.b)*2.0 - 1.0; float q_ = length(p_), a_ = atan(p_.x, p_.y), s_ = a_*21.0/6.2831853, n_ = texture2D(tNoise, p_*0.23 + 0.4).r, split_ = smoothstep(0.42, 0.62, q_), c_ = mix(abs(fract(s_) - 0.5), abs(abs(fract(s_) - 0.5) - 0.17*split_), split_)*q_, w_ = max(fwidth(c_), 1e-3), v_ = smoothstep(0.035 + w_, 0.0, c_)*min(1.0, 0.08/w_ + 0.2);
  vec3 g_ = mix(vec3(0.075, 0.145, 0.040), vec3(0.150, 0.235, 0.070), n_); g_ = mix(g_, vec3(0.30, 0.36, 0.17), v_*0.55); g_ = mix(g_, vec3(0.24, 0.13, 0.10), smoothstep(0.90, 1.0, q_ + (n_ - 0.5)*0.16)*0.75); g_ = mix(g_, vec3(0.34, 0.33, 0.10), smoothstep(0.70, 0.95, n_)*0.4); if (!gl_FrontFacing) g_ = vec3(0.20, 0.10, 0.13);
  vec2 k_ = p_*4.2, i_ = floor(k_); vec2 o_ = fract(sin(vec2(dot(i_, vec2(12.9, 78.2)), dot(i_, vec2(39.3, 11.1))))*43758.5); float r_ = 0.10 + 0.17*fract(o_.x*7.1); vec2 d_ = (fract(k_) - 0.5 - (o_ - 0.5)*0.5)/r_; float on_ = step(0.50, fract(o_.y*5.3))*step(q_, 0.88)*(gl_FrontFacing ? 1.0 : 0.0), l_ = dot(d_, d_); gDrop = on_*smoothstep(1.0, 0.86, l_); gAt = d_;
  g_ = mix(g_, g_*(0.55 + 0.9*clamp(0.5 - 0.5*d_.y + 0.3*d_.x, 0.0, 1.0)), gDrop); g_ *= 1.0 - 0.45*on_*smoothstep(1.35, 1.0, l_)*(1.0 - gDrop); diffuseColor.rgb = g_; sysN = normalize(sysN + vec3(d_.x, 0.0, d_.y)*gDrop*0.75 + vec3(sin(a_), 0.0, cos(a_))*(n_ - 0.5)*0.12); roughnessFactor = mix(0.42 - 0.12*n_, 0.08, gDrop);`,
  extraFrag: '{ vec3 r2_ = reflect(sysV, sysN); float f2_ = 0.03 + 0.5*pow(1.0 - clamp(-dot(sysN, sysV), 0.0, 1.0), 4.0); outgoingLight += skyBase(normalize(vec3(r2_.x, abs(r2_.y) + 0.05, r2_.z)))*f2_*(0.5 + 1.2*gDrop) + uKeyCol*pow(max(dot(r2_, uKeyDir), 0.0), 240.0)*gDrop*1.6; }' }));
/** its heart: the flat seed-head and the crown of stamens around it */
const heartGeo = () => once('gen-heart', () => { const P = [], K = [], tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) K.push(...k[i % k.length]); }, G0 = [0.42, 0.44, 0.17], G1 = [0.62, 0.60, 0.30], n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; tri(p(a, 0.05, 0), p(b, 0.05, 0), p(b, 0.12, 0.17), [G0, G0, G1]); tri(p(a, 0.05, 0), p(b, 0.12, 0.17), p(a, 0.12, 0.17), [G0, G1, G1]); tri(p(a, 0.12, 0.17), p(b, 0.12, 0.17), [0, 0.185, 0], [G1, G1, G0]); }
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, l = 0.20 + 0.07 * ((i * 7) % 5) / 5, o = 0.16 + 0.09 * ((i * 3) % 7) / 7, s = Math.sin(a), c = Math.cos(a), p = (t, w) => [s * (0.06 + o * t) + c * w, 0.01 + l * Math.sqrt(t), c * (0.06 + o * t) - s * w], A = [0.72, 0.62, 0.66], B = [0.86, 0.80, 0.66]; tri(p(0, 0.006), p(0, -0.006), p(0.72, 0.005), [A]); tri(p(0, -0.006), p(0.72, -0.005), p(0.72, 0.005), [A]); tri(p(0.70, 0.016), p(0.70, -0.016), p(1.1, 0), [B]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; });
const RINGS = [[5, 0.08, 0.72, -0.20, 0.34], [7, 0.13, 0.90, -0.21, 0.72], [8, 0.17, 1.02, -0.225, 1.06], [9, 0.20, 1.00, -0.24, 1.36]], jit = n => { const v = Math.sin(n * 91.7 + 12.3) * 43758.5453; return v - Math.floor(v) - 0.5; }; // how many petals, distance from the heart, length, angle when closed, angle when open
/** the bowl a lotus grows in: thin stoneware under a grey-green glaze that ran down and stopped above the foot, dark water up to the lip. For a flower of one metre */
const DISH = 0.86, bowlOf = () => once('gen-dish', () => { const b = new Builder(3), t = Object.assign(new THREE.Color(), { pure: true }), glaze = raw('#c3d0bd'), thin = raw('#b79a70'), clay = raw('#8a6c52'), deep = raw('#8fa694'); b.add(ring([[0.24, -0.40], [0.27, -0.39], [0.28, -0.345], [0.46, -0.27], [0.70, -0.14], [0.83, -0.01], [DISH, 0.045], [DISH - 0.012, 0.062], [DISH - 0.045, 0.055], [DISH - 0.075, -0.01], [DISH - 0.10, -0.06]], 56), (x, y, z) => { const n = noise3(x * 3, y * 5, z * 3); t.copy(glaze).lerp(deep, clamp(0.45 + n * 0.8 - (y + 0.15) * 1.2)); if (y > 0.03) t.lerp(thin, 0.75); return y < -0.31 + n * 0.05 ? t.copy(clay) : t; }, null, 'plain'); return b.build(); });
export class Lily extends THREE.Group {
  constructor(S, { size = 0.7, proof = true, dish = false } = {}) {
    super(); S.ctx.offs.push(() => this.dispose()); this.size = size; this.r = size * 0.8; this.k = 0; this.want = 0; this.glow_ = 0; const n = RINGS.reduce((s, r) => s + r[0], 0); this.u = { uGlow: { value: 0 } }; this.m = petalMat(this.u);
    this.mesh = new THREE.InstancedMesh(petal(), this.m, n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.scale.setScalar(size); this.add(this.mesh);
    this.pad = new THREE.Mesh(leafGeo(), leafStuff()); this.pad.castShadow = this.pad.receiveShadow = true; this.line = new THREE.Mesh(heartGeo(), once('gen-heartm', () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0.05, key: 'gen-heart' }))); this.line.raycast = () => {}; this.line.scale.setScalar(size); this.add(this.pad, this.line); this.leaf = dish ? 0.24 : 0.86; if (dish) { const d = bowlOf().clone(), w = pool(DISH - 0.095); d.scale.setScalar(size); w.scale.setScalar(size); w.position.y = -0.045 * size; this.add(d, w); }
    this.proof = proof ? S.add(new Proof(S, { size: size * 0.86 })) : null; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.set(0); S.ctx.on(dt => { if (Math.abs(this.want - this.k) > 1e-3 || this.hum !== this.want) { this.hum = this.want; this.set(damp(this.k, this.want, 6.5, dt)); } });
  }
  /** 0 = a closed bud, 1 = open. Its proof comes out with the light */
  set(k) { this.k = k; let n = 0; const o = this.o, L = RINGS.length - 1; RINGS.forEach(([c, r, len, a, b], q) => { for (let i = 0; i < c; i++) { const e = clamp(k * 1.3 - (L - q) * 0.10), t = e * e * (3 - 2 * e), az = (i + (q % 2) * 0.5) / c * Math.PI * 2 + q * 0.13 + jit(n) * 0.14 * t, l = len * (1 + jit(n + 50) * 0.10); o.rotation.set(a + (b - a) * t + jit(n + 90) * 0.20 * t, az, jit(n + 130) * 0.16 * t); o.position.set(Math.sin(az) * r, 0, Math.cos(az) * r); o.scale.set(l * (0.90 + 0.06 * t), l, l); o.updateMatrix(); this.mesh.setMatrixAt(n++, o.matrix); } }); this.mesh.instanceMatrix.needsUpdate = true; this.u.uGlow.value = k; this.pad.scale.setScalar((1.10 + this.leaf * k) * this.size); this.line.visible = k > 0.05; const p = this.proof; if (p && !this.held) { const s = clamp((k - 0.35) / 0.5); p.visible = s > 0.01 && this.visible; p.scale.setScalar(Math.max(0.001, s)); this.heart(p.position); } return this; }
  /** where its proof shines, in the space of the stage */
  heart(out = new THREE.Vector3()) { return out.copy(this.position).setY(this.position.y + this.size * (0.40 + 0.30 * this.k)); }
  open(v = 1) { this.want = v; return this; }
  dispose() { this.m.dispose(); this.mesh.dispose(); }
}
