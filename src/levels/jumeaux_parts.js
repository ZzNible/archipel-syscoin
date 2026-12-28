// What only the Twins need: silver coins, accounts of amethyst glass set in silver whose number rolls, and the pile of twin blocks.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE } from '../core/kit.js';
import { patch } from '../core/env.js';
import { clamp, damp } from '../core/noise.js';
import { GLASS, C, once } from '../core/stage_base.js';
import { Links, steel, eyesGeo } from '../core/stage_metal.js';
import { soft } from '../core/stage_pieces.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), FONT = '"Google Sans Flex Rounded", sans-serif';
function paper(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.anisotropy = 8; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x); t.redraw = () => { x.clearRect(0, 0, w, h); draw(x); t.needsUpdate = true; }; return t; }

// ---------- a coin of Core: thin silver, a raised rim, one number struck in the metal. It looks along +z ----------
const coinGeo = () => once('jm-coin', () => soft([[0, -0.045], [0.845, -0.045], [0.872, -0.072], [0.985, -0.072], [1, -0.055], [1, 0.055], [0.985, 0.072], [0.872, 0.072], [0.845, 0.045], [0, 0.045]], 0.018, 112).rotateX(Math.PI / 2));
export class Coin extends THREE.Group {
  constructor(label, r = 0.5) {
    super(); this.r = r; this.size = r * 2; this.face = paper(512, 512, x => { let s = 250; do { s -= 6; x.font = `620 ${s}px ${FONT}`; } while (x.measureText(label).width > 330); x.fillText(label, 256, 256 + s * 0.045); });
    const m = this.m = patch(new THREE.MeshStandardMaterial({ color: '#dfe4ec', roughness: 0.4 }), { rim: 0, local: true, uni: { uFace: { value: this.face } }, key: 'jm-coin', pars: 'uniform sampler2D uFace;', extraVert: 'vOP = position;', extraFrag: /* glsl */`{
      float q = length(vOP.xy), day = 1.0 - uNight, flat_ = smoothstep(0.80, 0.97, abs(vON.z)), sg = sign(vON.z + 1e-4), a = atan(vOP.y, vOP.x); vec2 uv = vec2(vOP.x*sg, vOP.y)*0.5 + 0.5, e = vec2(1.8/512.0, 0.0); float in_ = flat_*step(q, 0.84), fw = fwidth(q);
      vec3 q0 = dFdx(vWP), q1 = dFdy(vWP); vec2 u0 = dFdx(vOP.xy), u1 = dFdy(vOP.xy); float dt = u0.x*u1.y - u0.y*u1.x; vec3 T = (q0*u1.y - q1*u0.y)*sign(dt), B = (q1*u0.x - q0*u1.x)*sign(dt); T = normalize(T + 1e-7); B = normalize(B + 1e-7);
      float k = texture2D(uFace, uv).a, gx = texture2D(uFace, uv + e.xy).a - texture2D(uFace, uv - e.xy).a, gy = texture2D(uFace, uv + e.yx).a - texture2D(uFace, uv - e.yx).a, n1 = texture2D(tNoise, vOP.xy*0.55 + 0.3).r, n2 = texture2D(tNoise, vOP.xy*1.6 + 0.7).g, sc = texture2D(tNoise, vec2(vOP.x*0.35 + vOP.y*0.6, vOP.y*0.5 - vOP.x*0.3)*mat2(1.0, 0.0, 0.0, 9.0)).a;
      // struck by hand: a field that is not quite flat, a ring of beads, a milled edge, dark where no thumb has rubbed it
      float ba = fract(a*11.459) - 0.5, bs = q*3.14159/36.0; vec2 bd = vec2(ba*2.0*bs, q - 0.795)/0.026; float bead = in_*smoothstep(1.0 + fw*24.0, 0.6, length(bd))*smoothstep(0.03, 0.012, fw), ca = cos(a), sa = sin(a); vec2 rad = vec2(ca, sa), tan_ = vec2(-sa, ca);
      vec2 tilt = (vec2(gx*sg, gy)*0.95*in_ + (vec2(n1, texture2D(tNoise, vOP.xy*0.55 + 0.61).r) - 0.5)*0.20*flat_ + (rad*bd.y + tan_*bd.x)*0.55*bead + rad*0.5*in_*smoothstep(0.018, 0.0, abs(q - 0.735))); vec3 N = normalize(sysN + (T*tilt.x + B*tilt.y)); if (flat_ < 0.5) N = normalize(N + (T*tan_.x + B*tan_.y)*sin(a*96.0)*0.55*smoothstep(0.03, 0.01, fwidth(a*4.0)/6.0));
      vec3 rf = reflect(sysV, N), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.06, rf.z))), gd = vec3(0.24, 0.215, 0.18)*(0.35 + 0.65*day); sk = mix(sk, vec3(dot(sk, vec3(0.3, 0.55, 0.15))), 0.55); float hi = rf.y*0.8 + rf.x*0.25 + vOP.y*0.42 - vOP.x*0.16; vec3 env = mix(gd*vec3(0.55, 0.57, 0.62), vec3(dot(sk, vec3(0.3, 0.55, 0.15)))*vec3(0.90, 0.92, 0.96), smoothstep(-0.65, 0.60, hi)) + vec3(0.30)*smoothstep(0.16, 0.0, abs(hi - 0.30))*mix(0.5, 1.0, day); /* a dark ground, a soft light and one bright band: on a pale sky, silver must stay silver */ float nl = max(dot(N, uKeyDir), 0.0), sh_ = mix(0.72, 1.0, sysSh);
      vec3 c = env*vec3(0.86, 0.88, 0.92)*(0.78 + 0.10*n1) + vec3(0.62, 0.64, 0.68)*(0.04 + 0.24*nl)*sh_*mix(0.35, 1.0, day); float a0 = atan(uKeyDir.y + rf.y*0.8, uKeyDir.x + rf.x*2.2); c += vec3(1.0, 0.97, 0.92)*pow(abs(cos(a - a0)), 12.0)*in_*0.17*smoothstep(0.0, 0.8, q)*mix(0.5, 1.0, day); // turned metal: two soft fans of light
      float old = in_*(0.55*smoothstep(0.045, 0.0, abs(q - 0.835)) + 0.40*(1.0 - bead)*smoothstep(0.045, 0.02, abs(q - 0.795)) + 0.42*smoothstep(0.022, 0.0, abs(q - 0.735)) + 0.13*smoothstep(0.55, 0.85, n1*0.7 + n2*0.4)) + (1.0 - flat_)*0.42 + 0.30*smoothstep(0.90, 0.97, q); c = mix(c, vec3(0.075, 0.072, 0.080)*(0.5 + env), clamp(old, 0.0, 0.85)); c *= 1.0 - 0.14*smoothstep(0.70, 0.85, sc)*flat_;
      float near_ = 1.0 - k, halo_ = clamp(texture2D(uFace, uv, 3.5).a*1.3, 0.0, 1.0); c = mix(c, c*0.55, halo_*near_*in_*0.75); c = mix(c, vec3(0.010, 0.022, 0.060)*(0.7 + 0.6*n2) + env*0.02, k*in_*0.96); c += vec3(0.95)*clamp(gy*0.9 - gx*0.5*sg, 0.0, 1.0)*in_*near_*0.55*sh_;
      c += mix(vec3(1.0), uKeyCol, 0.4)*(pow(max(dot(rf, uKeyDir), 0.0), 70.0)*0.75)*day*sh_*(1.0 - k*in_); outgoingLight = c; }` });
    this.disc = new THREE.Mesh(coinGeo(), m); this.disc.scale.setScalar(r); this.add(this.disc);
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
      vec2 p = vOP.xy, hf = uWH.xy*0.5; float day = 1.0 - uNight, y = p.y/uWH.y + 0.5, fr = smoothstep(0.93, 0.999, vON.z), nv = clamp(-dot(sysN, sysV), 0.0, 1.0); vec2 e2 = max(abs(p) - (hf - 0.17), 0.0); float edge = length(e2)/0.17, sd = (length(max(abs(p) - (hf - 0.20), 0.0)) - 0.20)*-1.0, px = fwidth(p.x) + fwidth(p.y); // sd: metres to the outline
      vec3 q0 = dFdx(vWP), q1 = dFdy(vWP); vec2 u0 = dFdx(vOP.xy), u1 = dFdy(vOP.xy); float dt = sign(u0.x*u1.y - u0.y*u1.x); vec3 T = normalize((q0*u1.y - q1*u0.y)*dt + 1e-7), B = normalize((q1*u0.x - q0*u1.x)*dt + 1e-7), Nf = normalize(cross(T, B)); vec3 ev = vec3(dot(sysV, T), dot(sysV, B), dot(sysV, Nf)); vec2 go = ev.xy/max(abs(ev.z), 0.35)*0.62; // the eye goes into the glass and bends
      vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z)));
      vec2 pb = p + go*uWH.z, pm = p + go*uWH.z*0.45; float n1 = texture2D(tNoise, pb*0.33 + 0.2).r, n2 = texture2D(tNoise, pm*0.62 + 0.6).r, swirl = texture2D(tNoise, vec2(pm.x*0.25 + n1*0.12, pm.y*0.8)).r;
      vec3 deep = uB*0.62, c = mix(deep, uA*0.92, clamp(0.12 + 0.42*y + (n1 - 0.5)*0.85, 0.0, 1.0))*mix(0.80, 1.0, day); c += (uA*0.55 + uC*0.30)*smoothstep(0.45, 0.85, n2)*0.16*mix(0.5, 1.0, day); c *= 0.90 + 0.20*swirl;
      c += (uA*0.6 + uC*0.35)*exp(-dot(p - vec2(0.18, -hf.y), p - vec2(0.18, -hf.y))*1.7)*0.42; vec2 bk = abs(pb) - (hf - 0.12); float back = max(bk.x, bk.y); c = mix(c, uB*0.40, smoothstep(-0.05, 0.02, back)*0.55); c += uC*smoothstep(0.018 + px, 0.0, abs(back + 0.03))*0.07; // the far edge seen through the whole thickness
      for (int i = 0; i < 4; i++) { float fi = float(i); vec2 bc = vec2(i == 0 ? 0.47 : i == 1 ? -0.50 : i == 2 ? -0.43 : 0.40, i == 0 ? 0.04 : i == 1 ? -0.17 : i == 2 ? 0.60 : -0.55); float br = 0.012 + 0.006*mod(fi*1.7, 2.0), dd = length(p + go*uWH.z*(0.25 + 0.15*fi) - bc)/br; c = mix(c, uC*0.95, smoothstep(1.0, 0.75, dd)*smoothstep(0.35, 0.9, dd)*0.55*fr); c += vec3(0.9)*smoothstep(0.45, 0.1, length((p + go*uWH.z*(0.25 + 0.15*fi) - bc)/br - vec2(-0.3, 0.35)))*fr*0.6; } // bubbles that stayed in
      vec2 q = p - vec2(0.0, -0.39); float r = length(q), f = fwidth(r), in_ = smoothstep(0.285 + f, 0.285 - f, r)*fr; vec3 cup = mix(uB*0.30, uA*0.88, smoothstep(0.26, -0.27, q.y + 0.10*q.x)); cup *= 1.0 - 0.40*smoothstep(0.20, 0.285, r)*smoothstep(-0.1, 0.25, q.y); cup += uC*0.35*pow(max(0.0, 1.0 - length(q - vec2(0.07, -0.15))*4.6), 2.0); cup += vec3(1.0, 0.52, 0.10)*uGold*exp(-r*r*7.0)*0.34; c = mix(c, cup, in_*0.96);
      // silver: a thin bezel round the plate, a ring round the dish
      float bz = smoothstep(0.050 + px, 0.050, sd)*smoothstep(-0.2, 0.2, vON.z + 0.35), rg = smoothstep(0.024 + f, 0.020, abs(r - 0.304))*fr, m = max(bz, rg), rr = (r - 0.304)/0.022; vec3 N = sysN; if (rg > 0.0) N = normalize(Nf + (T*q.x + B*q.y)/max(r, 1e-3)*rr*0.95); vec3 rm = reflect(sysV, N), es = skyBase(normalize(vec3(rm.x, abs(rm.y) + 0.05, rm.z))); es = mix(es, vec3(dot(es, vec3(0.3, 0.55, 0.15))), 0.5); float g1 = texture2D(tNoise, p*0.9 + 0.13).r, g2 = texture2D(tNoise, p*2.6).g;
      vec3 si = mix(vec3(0.17, 0.15, 0.15), es, smoothstep(-0.35, 0.22, rm.y))*(0.72 + 0.3*g1) + vec3(0.60, 0.61, 0.65)*max(dot(N, uKeyDir), 0.0)*0.40*mix(0.35, 1.0, day); si = mix(si, vec3(0.09, 0.085, 0.10), smoothstep(0.55, 0.90, g1*0.6 + g2*0.5)*0.30); si += mix(vec3(1.0), uKeyCol, 0.4)*pow(max(dot(rm, uKeyDir), 0.0), 60.0)*0.8*day;
      c *= 1.0 - 0.45*(1.0 - m)*fr*(smoothstep(0.085, 0.050, sd) + smoothstep(0.050, 0.024, abs(r - 0.304))*0.6);
      vec2 st = vec2(p.x/1.18 + 0.5, (p.y - 0.265)/0.59 + 0.5); float ok = fr*step(abs(p.x), 0.59)*step(abs(p.y - 0.265), 0.295), k = texture2D(uSheet, st).a*ok, k1 = texture2D(uSheet, st + vec2(-0.006, 0.014)).a*ok, k2 = texture2D(uSheet, st + vec2(0.006, -0.014)).a*ok; c = mix(c, c*0.45, clamp(k2 - k, 0.0, 1.0)*0.0 + clamp(k1 - k, 0.0, 1.0)*0.35); c += uC*clamp(k2 - k, 0.0, 1.0)*0.10; vec3 en = vec3(0.96, 0.95, 0.98)*mix(0.86, 1.0, day)*(1.0 - 0.20*clamp(k - k1, 0.0, 1.0)); c = mix(c, en, k); // engraved, then filled with white enamel
      c = mix(c, sk, (0.035 + 0.55*pow(1.0 - nv, 3.4))*(1.0 - m)); float hl = pow(max(dot(rf, uKeyDir), 0.0), 220.0); c += mix(vec3(1.0), uKeyCol, 0.4)*hl*0.9*day; float win = smoothstep(0.05, 0.0, abs(p.x + p.y*0.55 + 0.30 + go.x*0.2) - 0.07)*fr*(1.0 - k)*(1.0 - in_); c += sk*win*0.07; c = mix(c, si, m); c += vec3(1.0, 0.55, 0.12)*uGold*exp(-max(r - 0.24, 0.0)*7.0)*0.10*(1.0 - in_); c += (uA*0.5 + 0.35)*uLit*(0.22 + 0.35*edge*edge)*(1.0 - 0.5*m); outgoingLight = c; }` });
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

/** an eye bolt on one side of a block, for the shackle that holds its twin. s = 1 right, -1 left */
const boltGeo = () => once('jm-bolt', () => { const g = eyesGeo(), h = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) h.setAttribute(k, g.attributes[k]); h.setIndex([...g.index.array.slice(0, g.index.count / 2)]); return h; });
const BIG = 1.5; // one strong link and its two eyes, larger than those of a chain: this one holds two halves, it does not follow them
export function bolt(b, s) { if (b.bolt) return b; const m = b.bolt = new THREE.Mesh(boltGeo(), steel({ color: '#b2b6ba' })), f = b.fade; S = b.body.scale.x; m.scale.setScalar(S * BIG); m.position.x = s * S * (1 - BIG) / 2; if (s < 0) m.rotation.z = Math.PI; m.castShadow = true; m.raycast = () => {}; b.add(m); b.fade = k => { f.call(b, k); m.visible = k < 0.4; return b; }; return b; }
/** the shackle between two twins: forged links from one bolt to the other */
export const shackle = (a, b) => { bolt(a, 1); bolt(b, -1); return new Links({ size: a.size * BIG, color: '#8fb0ff', cut: () => [a, b] }).set([a.position, b.position]); };

/**
 * The pile: one pair of twins per floor, blue on the left, violet on the right, a shackle between the two and one chain under each.
 * at = place of floor 0 ; `low` = how many floors have gone down: floor i is at at.y + (i - low) * step ; turn = every block looks a little to the side, towards the eye. What is lower than `deep` floors fades.
 */
export class Pile extends THREE.Group {
  constructor(S, { size = 1.3, gap = 0.27, rise = 0.24, at, turn = 0 }) {
    super(); this.turn = turn; this.S = S; this.size = size; this.gap = gap; this.step = size + rise; this.at = at.clone(); this.low = 0; this.goal = 0; this.deep = 1.55; this.pairs = []; const hold = (p, q) => ({ visible: q.visible && !p.free, body: q.body, scale: q.scale, position: q.position.clone().add(p.position) }); this.lines = ['#4c97ff', '#9b80ff'].map((color, i) => { const l = new Links({ size, color, cut: () => this.pairs.map(p => hold(p, i ? p.b : p.a)) }); this.add(l); return l; });
    this.off = S.ctx.on(dt => { this.low = damp(this.low, this.goal, 5.5, dt); this.settle(); });
  }
  side(s) { return s * (this.size + this.gap) / 2; }
  floor(i, out = V(0, 0, 0)) { return out.copy(this.at).setY(this.at.y + (i - this.low) * this.step); }
  /** a pair that is not on the pile yet */
  pair(n, o = {}, a = null, b = null) {
    const S = this.S, p = new THREE.Group(); p.a = a || S.block({ kind: 'sys', size: this.size, n: S.num(n), pays: 5, seed: n, ...o }); p.b = b || S.block({ kind: 'nevm', size: this.size, pays: 4, seed: n + 40 }); this.add(p); [p.a, p.b].forEach((q, i) => { p.add(q); q.scale.setScalar(1); q.position.set(this.side(i ? 1 : -1), 0, 0); q.rotation.set(0, this.turn, 0); });
    p.link = shackle(p.a, p.b); p.add(p.link); return p;
  }
  fade(p, k) { p.a.fade(k); p.b.fade(k); p.link.k(1 - k); return p; }
  /** the pair joins the pile */
  take(p) { p.i = this.pairs.length ? this.pairs.at(-1).i + 1 : 0; this.pairs.push(p); for (const q of [p.a, p.b]) q.thread('y'); this.settle(); return p; }
  settle() { const L = this.pairs; for (const p of L) { if (!p.free) this.floor(p.i, p.position); const deep = clamp((this.low - p.i - this.deep) * 1.6 + 0.0); if (!p.free) this.fade(p, deep * 0.999); } if (!L.length) { this.lines.forEach(l => l.k(0)); return; } const on = L.filter(p => !p.free), t = on.at(-1), b = on[0]; if (!t) return; const y0 = Math.max(b.position.y, this.floor(this.low - this.deep - 0.4).y); this.lines.forEach((l, i) => { const x = this.at.x + this.side(i ? 1 : -1); l.k(on.length > 1 ? 1 : 0); l.set([[x, y0, this.at.z], [x, Math.max(t.position.y, y0 + 0.01), this.at.z]]); }); }
}
