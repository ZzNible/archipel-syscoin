// What only the Twins need: silver coins, glass accounts whose number rolls, and the pile of twin blocks.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE } from '../core/kit.js';
import { patch } from '../core/env.js';
import { clamp, damp } from '../core/noise.js';
import { GLASS, C, once, Thread } from '../core/stage_base.js';
import { soft } from '../core/stage_pieces.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), FONT = '"Google Sans Flex Rounded", sans-serif';
function paper(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.anisotropy = 8; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x); t.redraw = () => { x.clearRect(0, 0, w, h); draw(x); t.needsUpdate = true; }; return t; }

// ---------- a coin of Core: thin silver, a raised rim, one number struck in the metal. It looks along +z ----------
const coinGeo = () => once('jm-coin', () => soft([[0, -0.045], [0.845, -0.045], [0.872, -0.072], [0.985, -0.072], [1, -0.055], [1, 0.055], [0.985, 0.072], [0.872, 0.072], [0.845, 0.045], [0, 0.045]], 0.018, 112).rotateX(Math.PI / 2));
export class Coin extends THREE.Group {
  constructor(label, r = 0.5) {
    super(); this.r = r; this.size = r * 2; this.face = paper(512, 512, x => { let s = 250; do { s -= 6; x.font = `620 ${s}px ${FONT}`; } while (x.measureText(label).width > 330); x.fillText(label, 256, 256 + s * 0.045); });
    const m = this.m = patch(new THREE.MeshStandardMaterial({ color: '#dfe4ec', roughness: 0.4 }), { rim: 0, local: true, uni: { uFace: { value: this.face } }, key: 'jm-coin', pars: 'uniform sampler2D uFace;', extraVert: 'vOP = position;', extraFrag: /* glsl */`{
      float q = length(vOP.xy), day = 1.0 - uNight, flat_ = smoothstep(0.90, 0.985, abs(vON.z)), sg = sign(vON.z + 1e-4); vec2 uv = vec2(vOP.x*sg, vOP.y)*0.5 + 0.5, e = vec2(1.6/512.0, 0.0); float in_ = flat_*step(q, 0.84);
      float k = texture2D(uFace, uv).a, gx = texture2D(uFace, uv + e.xy).a - texture2D(uFace, uv - e.xy).a, gy = texture2D(uFace, uv + e.yx).a - texture2D(uFace, uv - e.yx).a;
      vec3 rf = reflect(sysV, sysN); vec3 sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.08, rf.z))); sk = mix(sk, vec3(dot(sk, vec3(0.3, 0.55, 0.15))), 0.62);
      float nl = max(dot(sysN, uKeyDir), 0.0), up = sysN.y*0.5 + 0.5, li = mix(0.72, 1.0, day)*mix(0.80, 1.0, sysSh), sh = vOP.y*0.5 + 0.5; vec3 c = mix(vec3(0.17, 0.20, 0.27), vec3(0.74, 0.78, 0.84), clamp(0.16 + 0.30*nl + 0.34*up + 0.22*sh*in_, 0.0, 1.0))*li; c = mix(c, sk*vec3(0.92, 0.97, 1.03), 0.16 + 0.45*pow(1.0 - abs(dot(sysN, sysV)), 3.0));
      float a = atan(vOP.y, vOP.x), a0 = atan(uKeyDir.y + rf.y*0.8, uKeyDir.x + rf.x*2.2); float turn = pow(abs(cos(a - a0)), 10.0), dark = pow(abs(sin(a - a0)), 6.0); c += vec3(1.0, 0.99, 0.97)*turn*in_*(0.06 + 0.34*smoothstep(0.0, 0.8, q))*mix(0.6, 1.0, day); c *= 1.0 - 0.20*dark*in_*smoothstep(0.1, 0.8, q); // turned metal: two soft fans of light
      c *= 1.0 - 0.38*in_*smoothstep(0.79, 0.84, q); float fw = fwidth(q); c = mix(c, vec3(0.13, 0.16, 0.24)*li, in_*0.55*smoothstep(fw*1.2 + 0.004, fw*0.2, abs(q - 0.745)));
      c = mix(c, vec3(0.012, 0.028, 0.075), k*in_*0.95); c += vec3(0.75)*clamp(gy*0.8 - gx*0.4, 0.0, 1.0)*in_*(1.0 - k)*li*0.5;
      c += mix(vec3(1.0), uKeyCol, 0.4)*pow(max(dot(rf, uKeyDir), 0.0), 60.0)*0.35*day; outgoingLight = c; }` });
    this.disc = new THREE.Mesh(coinGeo(), m); this.disc.castShadow = true; this.disc.scale.setScalar(r); this.add(this.disc);
  }
  dispose() { this.face.dispose(); this.m.dispose(); }
}

// ---------- an account of NEVM: a plate of violet glass, one large number, and a dish where a payment can rest ----------
const plateGeo = (w, h, d) => once(`jm-plate${w}${h}`, () => new RoundedBoxGeometry(w, h, d, 9, d / 2 - 0.002));
export class Account extends THREE.Group {
  constructor(S, value = 0, { w = 1.32, h = 1.5, d = 0.34 } = {}) {
    super(); this.size = h; this.w = w; this.d = d; this.v = value; const T = GLASS.nevm.map(C); this.dish = V(0, -0.39, d / 2 + 0.03);
    this.sheet = paper(512, 256, x => this._draw(x)); const u = this.u = { uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uSheet: { value: this.sheet }, uLit: { value: 0 }, uGold: { value: 0 }, uWH: { value: new THREE.Vector3(w, h, d) }, uClear: { value: 0 }, uDense: { value: 0.8 }, uFade: { value: 0 } };
    const m = this.m = patch(new THREE.MeshStandardMaterial({ color: '#8f72ff' }), { rim: 0, local: true, uni: u, key: 'jm-plate', extraVert: 'vOP = position;', pars: 'uniform vec3 uA, uB, uC, uWH; uniform sampler2D uSheet; uniform float uLit, uGold;', extraFrag: /* glsl */`{
      vec2 p = vOP.xy, hf = uWH.xy*0.5; float day = 1.0 - uNight, y = p.y/uWH.y + 0.5, fr = smoothstep(0.93, 0.999, vON.z), nv = clamp(-dot(sysN, sysV), 0.0, 1.0); vec2 e2 = max(abs(p) - (hf - 0.17), 0.0); float edge = length(e2)/0.17;
      vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z)));
      vec3 c = mix(uB*0.95, uA*0.98, 0.34 + 0.50*y)*mix(0.80, 1.0, day); c += uC*0.10*smoothstep(0.35, 1.0, y)*fr; c += (uA*0.5 + uC*0.25)*exp(-dot(p - vec2(0.0, -hf.y), p - vec2(0.0, -hf.y))*1.7)*0.38; // light gathers in the foot of the glass
      c = mix(c, uA*0.85 + uC*0.42, smoothstep(0.50, 0.95, edge)*0.55); // the rounded side gathers it too
      vec2 q = p - vec2(0.0, -0.39); float r = length(q), f = fwidth(r), in_ = smoothstep(0.285 + f, 0.285 - f, r)*fr; vec3 cup = mix(uB*0.55, uA*0.95, smoothstep(0.24, -0.26, q.y)); cup += vec3(1.0, 0.52, 0.10)*uGold*exp(-r*r*7.0)*0.30; c = mix(c, cup, in_*0.92); c += uC*smoothstep(0.016 + f, 0.004, abs(r - 0.290))*fr*(0.22 + 0.55*smoothstep(0.1, -0.28, q.y)); c += vec3(1.0, 0.55, 0.12)*uGold*exp(-max(r - 0.24, 0.0)*7.0)*0.10*(1.0 - in_);
      float k = texture2D(uSheet, vec2(p.x/1.18 + 0.5, (p.y - 0.265)/0.59 + 0.5)).a*fr*step(abs(p.x), 0.59)*step(abs(p.y - 0.265), 0.295); c = mix(c, vec3(1.02, 1.01, 1.04)*mix(0.92, 1.0, day), k);
      c = mix(c, sk, 0.035 + 0.55*pow(1.0 - nv, 3.4)); float hl = pow(max(dot(rf, uKeyDir), 0.0), 220.0); c += mix(vec3(1.0), uKeyCol, 0.4)*hl*0.9*day; c += uC*smoothstep(0.10, 0.02, abs(edge - 0.60))*(0.10 + 0.22*smoothstep(-0.2, 0.7, sysN.y)); c += (uA*0.5 + 0.35)*uLit*(0.22 + 0.35*edge*edge); outgoingLight = c; }` });
    this.body = new THREE.Mesh(plateGeo(w, h, d), m); this.hand = new THREE.Object3D(); this.hand.position.set(w * 0.36, -h * 0.37, 0); this.add(this.body, this.hand); // the unit cube around it, for the light that it lets fall on the ground
    this.shadow = { visible: true, parent: this, body: { matrixWorld: new THREE.Matrix4(), updateWorldMatrix: () => { this.body.updateWorldMatrix(true, false); this.shadow.body.matrixWorld.copy(this.body.matrixWorld).scale(V(w, h, d)); } }, u }; Object.defineProperty(this.shadow, 'visible', { get: () => this.visible }); S.cast(this.shadow);
  }
  /** the number turns like the counter of an old station: every wheel moves only when the one on its right goes round */
  _draw(x) {
    const v = Math.max(0, this.v), H = 200, W = 118; x.font = `620 196px ${FONT}`; const D = [], P = []; for (let i = 0; i < 3; i++) { const b = 10 ** i, low = i ? clamp((v % b) / b * 10 - 9) : v % 1, n = Math.floor(v / b); D.push((i ? n : Math.floor(v)) + (i ? (v % b > b - 1 ? low : 0) : low)); P.push(i ? clamp(v - (b - 1)) : 1); }
    const all = P.reduce((a, b) => a + b, 0) * W; let right = 256 + all / 2; for (let i = 0; i < 3; i++) { if (P[i] <= 0) continue; const cx = right - W / 2 * P[i], d = D[i], n = Math.floor(d), f = d - n; for (const j of [0, 1]) { const y = 136 + (f - j) * H, a = clamp(1 - Math.abs(y - 136) / (H * 0.62)); if (a > 0.01) { x.globalAlpha = a * P[i]; x.fillText(String((n + j) % 10), cx, y); } } right -= W * P[i]; } x.globalAlpha = 1;
  }
  set(v) { if (v !== this.v) { this.v = v; this.sheet.redraw(); } return this; }
  /** where the payment rests, on the stage */
  spot() { return this.dish.clone().multiplyScalar(this.scale.x).applyQuaternion(this.quaternion).add(this.position); }
  lit(k) { this.u.uLit.value = k; return this; } gold(k) { this.u.uGold.value = k; return this; }
  dispose() { this.sheet.dispose(); this.m.dispose(); }
}

// ---------- the place that waits for a block: a soft square of light, drawn with one line ----------
const frameGeo = () => once('jm-frame', () => { const s = 0.5, r = 0.115, q = (o, k) => { const a = s - k, b = Math.max(0.01, r - k); o.moveTo(-a + b, -a); o.lineTo(a - b, -a); o.absarc(a - b, -a + b, b, -Math.PI / 2, 0); o.lineTo(a, a - b); o.absarc(a - b, a - b, b, 0, Math.PI / 2); o.lineTo(-a + b, a); o.absarc(-a + b, a - b, b, Math.PI / 2, Math.PI); o.lineTo(-a, -a + b); o.absarc(-a + b, -a + b, b, Math.PI, Math.PI * 1.5); return o; }, S = q(new THREE.Shape(), 0); S.holes.push(q(new THREE.Path(), 0.028)); return new THREE.ShapeGeometry(S, 16); });
export class Place extends THREE.Group {
  constructor(size, gap, turn = 0) { super(); this.m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); this.a = C('#3f7dff'); this.b = C('#12b985'); for (const s of [-1, 1]) { const q = new THREE.Mesh(frameGeo(), this.m); q.scale.setScalar(size); q.position.x = s * (size + gap) / 2; q.rotation.y = turn; q.renderOrder = 4; this.add(q); } this.k = 0; this.want = 0; this.ok = 0; }
  tick(dt, near) { this.k = damp(this.k, this.want, 9, dt); this.ok = damp(this.ok, near, 16, dt); this.m.color.copy(this.a).lerp(this.b, this.ok); this.m.opacity = this.k * (0.45 + 0.55 * this.ok); this.visible = this.k > 0.01; }
  dispose() { this.m.dispose(); }
}

/**
 * The pile: one pair of twins per floor, blue on the left, violet on the right, a short thread between the two and one thread under each.
 * at = place of floor 0 ; `low` = how many floors have gone down: floor i is at at.y + (i - low) * step ; turn = every block looks a little to the side, towards the eye. What is lower than `deep` floors fades.
 */
export class Pile extends THREE.Group {
  constructor(S, { size = 1.3, gap = 0.27, rise = 0.24, at, turn = 0 }) {
    super(); this.turn = turn; this.S = S; this.size = size; this.gap = gap; this.step = size + rise; this.at = at.clone(); this.low = 0; this.goal = 0; this.deep = 1.55; this.pairs = []; const w = size * 0.036; this.lines = ['#4c97ff', '#9b80ff'].map(color => { const l = new Thread([[0, 0, 0], [0, 1, 0]], { color, width: w, tail: 0 }); this.add(l); return l; });
    this.off = S.ctx.on(dt => { this.low = damp(this.low, this.goal, 5.5, dt); this.settle(); });
  }
  side(s) { return s * (this.size + this.gap) / 2; }
  floor(i, out = V(0, 0, 0)) { return out.copy(this.at).setY(this.at.y + (i - this.low) * this.step); }
  /** a pair that is not on the pile yet */
  pair(n, o = {}, a = null, b = null) {
    const S = this.S, p = new THREE.Group(); p.a = a || S.block({ kind: 'sys', size: this.size, n: S.num(n), pays: 5, seed: n, ...o }); p.b = b || S.block({ kind: 'nevm', size: this.size, pays: 4, seed: n + 40 }); this.add(p); [p.a, p.b].forEach((q, i) => { p.add(q); q.scale.setScalar(1); q.position.set(this.side(i ? 1 : -1), 0, 0); q.rotation.set(0, this.turn, 0); });
    p.link = new Thread([[-this.gap / 2 - 0.02, 0, 0], [this.gap / 2 + 0.02, 0, 0]], { color: '#8fb0ff', width: this.size * 0.045 }); p.add(p.link); return p;
  }
  fade(p, k) { p.a.fade(k); p.b.fade(k); p.link.k(1 - k); return p; }
  /** the pair joins the pile */
  take(p) { p.i = this.pairs.length ? this.pairs.at(-1).i + 1 : 0; this.pairs.push(p); for (const q of [p.a, p.b]) q.thread('y'); this.settle(); return p; }
  settle() { const L = this.pairs; for (const p of L) { if (!p.free) this.floor(p.i, p.position); const deep = clamp((this.low - p.i - this.deep) * 1.6 + 0.0); if (!p.free) this.fade(p, deep * 0.999); } if (!L.length) { this.lines.forEach(l => l.k(0)); return; } const on = L.filter(p => !p.free), t = on.at(-1), b = on[0]; if (!t) return; const y0 = Math.max(b.position.y, this.floor(this.low - this.deep - 0.4).y); this.lines.forEach((l, i) => { const x = this.at.x + this.side(i ? 1 : -1); l.k(on.length > 1 ? 1 : 0); l.set([[x, y0, this.at.z], [x, Math.max(t.position.y, y0 + 0.01), this.at.z]]); }); }
}
