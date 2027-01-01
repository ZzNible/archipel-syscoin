// What only the Twins need: silver coins, accounts of amethyst glass set in silver whose number rolls, the contract and its clockwork, the telescope it pays for, and the chain of twin blocks.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, G, PAL, Builder, xf } from '../core/kit.js';
import { patch } from '../core/env.js';
import { clamp, damp, noise3 } from '../core/noise.js';
import { GLASS, C, once } from '../core/stage_base.js';
import { Links, steel, eyesGeo } from '../core/stage_metal.js';
import { soft } from '../core/stage_pieces.js';
import { piece, together, turn, craft, tool, plainly } from '../core/stage_craft.js';
import { sweep } from '../core/sculpt.js';
import { raw } from '../core/masonry.js';
import { coil } from './set_ancre.js';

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

// ---------- an account of NEVM: a plate of violet glass, one large number, and a dish where a payment can rest. dishes = [size, distance, how many on each side of the middle, height] ; sheet = where the number stands: [x, y, width, height] ----------
const plateGeo = (w, h, d) => once(`jm-plate${w}${h}`, () => new RoundedBoxGeometry(w, h, d, 9, d / 2 - 0.002));
export class Account extends THREE.Group {
  constructor(S, value = 0, { w = 1.32, h = 1.5, d = 0.34, dishes = [0.88, 1, 0, -0.305], sheet = [0, 0.265, 1.18, 0.59] } = {}) {
    super(); this.size = h; this.w = w; this.d = d; this.v = value; this.dishes = dishes; const T = GLASS.nevm.map(C); this.dish = V(dishes[1] * dishes[2], dishes[3], d / 2 + 0.03);
    this.sheet = paper(256 * Math.round(sheet[2] / sheet[3]), 256, x => this._draw(x)); const u = this.u = { uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uSheet: { value: this.sheet }, uDish: { value: new THREE.Vector4(...dishes) }, uWin: { value: new THREE.Vector4(...sheet) }, uLit: { value: 0 }, uGold: { value: 0 }, uWH: { value: new THREE.Vector3(w, h, d) }, uClear: { value: 0 }, uDense: { value: 0.8 }, uFade: { value: 0 } };
    const m = this.m = patch(new THREE.MeshStandardMaterial({ color: '#8f72ff' }), { rim: 0, local: true, uni: u, key: 'jm-plate', extraVert: 'vOP = position;', pars: 'uniform vec3 uA, uB, uC, uWH; uniform vec4 uDish, uWin; uniform sampler2D uSheet; uniform float uLit, uGold;', extraFrag: /* glsl */`{
      vec2 p = vOP.xy, hf = uWH.xy*0.5; float day = 1.0 - uNight, y = p.y/uWH.y + 0.5, fr = smoothstep(0.93, 0.999, vON.z), nv = clamp(-dot(sysN, sysV), 0.0, 1.0); vec2 e2 = max(abs(p) - (hf - 0.17), 0.0); float edge = length(e2)/0.17, sd = (length(max(abs(p) - (hf - 0.20), 0.0)) - 0.20)*-1.0, px = fwidth(p.x) + fwidth(p.y); // sd: metres to the outline
      vec3 q0 = dFdx(vWP), q1 = dFdy(vWP); vec2 u0 = dFdx(vOP.xy), u1 = dFdy(vOP.xy); float dt = sign(u0.x*u1.y - u0.y*u1.x); vec3 T = normalize((q0*u1.y - q1*u0.y)*dt + 1e-7), B = normalize((q1*u0.x - q0*u1.x)*dt + 1e-7), Nf = normalize(cross(T, B)); vec3 ev = vec3(dot(sysV, T), dot(sysV, B), dot(sysV, Nf)); vec2 go = ev.xy/max(abs(ev.z), 0.35)*0.62; // the eye goes into the glass and bends
      vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z)));
      vec2 pb = p + go*uWH.z, pm = p + go*uWH.z*0.45; float n1 = texture2D(tNoise, pb*0.33 + 0.2).r, n2 = texture2D(tNoise, pm*0.62 + 0.6).r, swirl = texture2D(tNoise, vec2(pm.x*0.25 + n1*0.12, pm.y*0.8)).r;
      vec3 deep = uB*0.62, c = mix(deep, uA*0.92, clamp(0.12 + 0.42*y + (n1 - 0.5)*0.85, 0.0, 1.0))*mix(0.80, 1.0, day); c += (uA*0.55 + uC*0.30)*smoothstep(0.45, 0.85, n2)*0.16*mix(0.5, 1.0, day); c *= 0.90 + 0.20*swirl;
      c += (uA*0.6 + uC*0.35)*exp(-dot(p - vec2(0.18, -hf.y), p - vec2(0.18, -hf.y))*1.7)*0.42; vec2 bk = abs(pb) - (hf - 0.12); float back = max(bk.x, bk.y); c = mix(c, uB*0.40, smoothstep(-0.05, 0.02, back)*0.55); c += uC*smoothstep(0.018 + px, 0.0, abs(back + 0.03))*0.07; // the far edge seen through the whole thickness
      for (int i = 0; i < 4; i++) { float fi = float(i); vec2 bc = vec2(i == 0 ? 0.47 : i == 1 ? -0.50 : i == 2 ? -0.43 : 0.40, i == 0 ? 0.04 : i == 1 ? -0.17 : i == 2 ? 0.60 : -0.55); float br = 0.012 + 0.006*mod(fi*1.7, 2.0), dd = length(p + go*uWH.z*(0.25 + 0.15*fi) - bc)/br; c = mix(c, uC*0.95, smoothstep(1.0, 0.75, dd)*smoothstep(0.35, 0.9, dd)*0.55*fr); c += vec3(0.9)*smoothstep(0.45, 0.1, length((p + go*uWH.z*(0.25 + 0.15*fi) - bc)/br - vec2(-0.3, 0.35)))*fr*0.6; } // bubbles that stayed in
      float id_ = clamp(floor(p.x/uDish.y + 0.5), -uDish.z, uDish.z), own_ = step(uDish.z - 0.5, id_); vec2 q = vec2(p.x - id_*uDish.y, p.y - uDish.w)/uDish.x; float r = length(q), f = px*0.62/uDish.x, in_ = smoothstep(0.285 + f, 0.285 - f, r)*fr; vec3 cup = mix(uB*0.30, uA*0.88, smoothstep(0.26, -0.27, q.y + 0.10*q.x)); cup *= 1.0 - 0.40*smoothstep(0.20, 0.285, r)*smoothstep(-0.1, 0.25, q.y); cup += uC*0.35*pow(max(0.0, 1.0 - length(q - vec2(0.07, -0.15))*4.6), 2.0); cup += vec3(1.0, 0.52, 0.10)*uGold*own_*exp(-r*r*7.0)*0.34; c = mix(c, cup, in_*0.96);
      // silver: a thin bezel round the plate, a ring round the dish
      float bz = smoothstep(0.050 + px, 0.050, sd)*smoothstep(-0.2, 0.2, vON.z + 0.35), rg = smoothstep(0.024 + f, 0.020, abs(r - 0.304))*fr, m = max(bz, rg), rr = (r - 0.304)/0.022; vec3 N = sysN; if (rg > 0.0) N = normalize(Nf + (T*q.x + B*q.y)/max(r, 1e-3)*rr*0.95); vec3 rm = reflect(sysV, N), es = skyBase(normalize(vec3(rm.x, abs(rm.y) + 0.05, rm.z))); es = mix(es, vec3(dot(es, vec3(0.3, 0.55, 0.15))), 0.5); float g1 = texture2D(tNoise, p*0.9 + 0.13).r, g2 = texture2D(tNoise, p*2.6).g;
      vec3 si = mix(vec3(0.17, 0.15, 0.15), es, smoothstep(-0.35, 0.22, rm.y))*(0.72 + 0.3*g1) + vec3(0.60, 0.61, 0.65)*max(dot(N, uKeyDir), 0.0)*0.40*mix(0.35, 1.0, day); si = mix(si, vec3(0.09, 0.085, 0.10), smoothstep(0.55, 0.90, g1*0.6 + g2*0.5)*0.30); si += mix(vec3(1.0), uKeyCol, 0.4)*pow(max(dot(rm, uKeyDir), 0.0), 60.0)*0.8*day;
      c *= 1.0 - 0.45*(1.0 - m)*fr*(smoothstep(0.085, 0.050, sd) + smoothstep(0.050, 0.024, abs(r - 0.304))*0.6);
      vec2 st = (p - uWin.xy)/uWin.zw + 0.5; float ok = fr*step(abs(p.x - uWin.x), uWin.z*0.5)*step(abs(p.y - uWin.y), uWin.w*0.5), k = texture2D(uSheet, st).a*ok, k1 = texture2D(uSheet, st + vec2(-0.006, 0.014)).a*ok, k2 = texture2D(uSheet, st + vec2(0.006, -0.014)).a*ok; c = mix(c, c*0.45, clamp(k2 - k, 0.0, 1.0)*0.0 + clamp(k1 - k, 0.0, 1.0)*0.35); c += uC*clamp(k2 - k, 0.0, 1.0)*0.10; vec3 en = vec3(0.96, 0.95, 0.98)*mix(0.86, 1.0, day)*(1.0 - 0.20*clamp(k - k1, 0.0, 1.0)); c = mix(c, en, k); // engraved, then filled with white enamel
      c = mix(c, sk, (0.035 + 0.55*pow(1.0 - nv, 3.4))*(1.0 - m)); float hl = pow(max(dot(rf, uKeyDir), 0.0), 220.0); c += mix(vec3(1.0), uKeyCol, 0.4)*hl*0.9*day; float win = smoothstep(0.05, 0.0, abs(p.x + p.y*0.55 + 0.30 + go.x*0.2) - 0.07)*fr*(1.0 - k)*(1.0 - in_); c += sk*win*0.07; c = mix(c, si, m); c += vec3(1.0, 0.55, 0.12)*uGold*own_*exp(-max(r - 0.24, 0.0)*7.0)*0.10*(1.0 - in_); c += (uA*0.5 + 0.35)*uLit*(0.22 + 0.35*edge*edge)*(1.0 - 0.5*m); outgoingLight = c; }` });
    this.body = new THREE.Mesh(plateGeo(w, h, d), m); this.hand = new THREE.Object3D(); this.hand.position.set(w * 0.36, -h * 0.37, 0); this.add(this.body, this.hand); // the unit cube around it, for the light that it lets fall on the ground
    this.shadow = { visible: true, parent: this, body: { matrixWorld: new THREE.Matrix4(), updateWorldMatrix: () => { this.body.updateWorldMatrix(true, false); this.shadow.body.matrixWorld.copy(this.body.matrixWorld).scale(V(w, h, d)); } }, u }; Object.defineProperty(this.shadow, 'visible', { get: () => this.visible }); S.cast(this.shadow);
  }
  /** the number turns like the counter of an old station: every wheel moves only when the one on its right goes round */
  _draw(x, mid = 256, more = 0) {
    const v = Math.max(0, this.v), H = 200, W = 118; x.font = `620 196px ${FONT}`; const D = [], P = []; for (let i = 0; i < 3; i++) { const b = 10 ** i, low = i ? clamp((v % b) / b * 10 - 9) : v % 1, n = Math.floor(v / b); D.push((i ? n : Math.floor(v)) + (i ? (v % b > b - 1 ? low : 0) : low)); P.push(i ? clamp(v - (b - 1)) : 1); }
    const all = P.reduce((a, b) => a + b, 0) * W, end = mid + (all - more) / 2; let right = end; for (let i = 0; i < 3; i++) { if (P[i] <= 0) continue; const cx = right - W / 2 * P[i], d = D[i], n = Math.floor(d), f = d - n; for (const j of [0, 1]) { const y = 136 + (f - j) * H, a = clamp(1 - Math.abs(y - 136) / (H * 0.62)); if (a > 0.01) { x.globalAlpha = a * P[i]; x.fillText(String((n + j) % 10), cx, y); } } right -= W * P[i]; } x.globalAlpha = 1; return end;
  }
  set(v) { if (v !== this.v) { this.v = v; this.sheet.redraw(); } return this; }
  /** where a payment rests, on the stage. i = which dish, from the left ; nothing = ours, the last one */
  spot(i = this.dishes[2] * 2) { return this.dish.clone().setX((i - this.dishes[2]) * this.dishes[1]).multiplyScalar(this.scale.x).applyQuaternion(this.quaternion).add(this.position); }
  lit(k) { this.u.uLit.value = k; return this; } gold(k) { this.u.uGold.value = k; return this; }
  dispose() { this.sheet.dispose(); this.m.dispose(); }
}

// ---------- a contract of NEVM: a larger plate of the same glass. It carries what it has and what it waits for, a dish for each payment, and a clockwork: a program that runs by itself ----------
const TOOTH = 0.036, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** a cog of silver on a pin of brass: n teeth, five windows between its spokes. It turns around z */
const cog = n => once('jm-cog' + n, () => {
  const m = TOOTH, R = n * m / 2, t = Math.PI * 2 / n, s = new THREE.Shape(), go = (r, a, f = 'lineTo') => s[f](Math.cos(a) * r, Math.sin(a) * r); for (let i = 0; i < n; i++) { const a = i * t; go(R - m * 1.1, a - t * 0.30, i ? 'lineTo' : 'moveTo'); go(R, a - t * 0.24); go(R + m * 0.9, a - t * 0.12); go(R + m * 0.9, a + t * 0.12); go(R, a + t * 0.24); go(R - m * 1.1, a + t * 0.30); }
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4, w = Math.PI * 0.2, h = new THREE.Path(), r0 = R * 0.34, r1 = R * 0.70, e0 = 0.022 / r0, e1 = 0.022 / r1; h.absarc(0, 0, r1, a - w + e1, a + w - e1, false); h.absarc(0, 0, r0, a + w - e0, a - w + e0, true); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.044, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: plainly() ? 1 : 2, curveSegments: 8 }).translate(0, 0, -0.022), pin = turn([[0.001, 0.056], [0.020, 0.052], [0.030, 0.040], [0.034, 0.018], [0.034, 0]], { r: 0.006, n: 20 }).rotateX(Math.PI / 2);
  { const p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) if (q.getZ(i) > 0.9) { const u = p.getX(i) / R * 0.42, v = p.getY(i) / R * 0.42 + 0.10, l = Math.hypot(u, v, 1); q.setXYZ(i, u / l, v / l, 1 / l); } } // its face is a little domed: it catches the sky
  return together(piece(g, 'silver', { s: 0.012, rub: (x, y) => smooth(R - m, R + m * 0.6, Math.hypot(x, y)) }), piece(pin, 'brass', { rub: 0.5 })); });
export class Contract extends Account {
  constructor(S, value, goal = 400) {
    super(S, value, { w: 2.3, h: 1.22, dishes: [0.60, 0.385, 2, -0.245], sheet: [0, 0.225, 1.72, 0.43] }); this.goal = goal; this.sheet.redraw(); this.speed = this.want = 0.25; this.turn = 0;
    this.cogs = [[16, -0.27], [10, 0.198]].map(([n, x]) => { const q = new THREE.Mesh(cog(n), tool()); q.position.set(x, 0.595, -0.035); q.castShadow = true; q.raycast = () => {}; this.add(q); return q; }); S.ctx.on(dt => { this.speed = damp(this.speed, this.want, 4, dt); this.turn += dt * this.speed; this.cogs[0].rotation.z = this.turn; this.cogs[1].rotation.z = Math.PI / 10 - this.turn * 1.6; });
  }
  _draw(x) { const s = `/${this.goal || ''}`, f = `600 128px ${FONT}`; x.font = f; const w = x.measureText(s).width + 12, a = super._draw(x, 512, w); x.font = f; x.textAlign = 'left'; x.globalAlpha = 0.86; x.fillText(s, a + 12, 156); x.globalAlpha = 1; x.textAlign = 'center'; return a; }
  /** how fast its clockwork turns: 0.25 = it waits, 3 = it works */
  run(k) { this.want = k; return this; }
}

// ---------- the telescope that the payments buy: a brass tube bound in mahogany, on three legs. real(0) = only planned, clear glass ; real(1) = it stands there. It grows from its foot ----------
const TALL = 1.34;
const scopeGeo = () => once('jm-scope', () => {
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), up = T(0, 0.93, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.92)), n = plainly() ? 18 : 48, L = [], on = (pts, kind, m = null, o = {}) => L.push(piece(turn(pts, { n, r: 0.006, ...o }), kind, { s: 0.014, m, rub: o.rub || 0 }));
  on([[0.001, -0.60], [0.036, -0.60], [0.050, -0.590], [0.052, -0.560], [0.044, -0.552], [0.030, -0.540], [0.030, -0.482], [0.041, -0.476], [0.041, -0.452], [0.034, -0.446], [0.034, -0.312], [0.047, -0.306], [0.051, -0.286], [0.047, -0.266], [0.042, -0.260], [0.042, -0.150]], 'brass', up);
  on([[0.040, -0.156], [0.068, -0.150], [0.074, -0.126], [0.070, -0.104], [0.060, -0.098]], 'brass', up); on([[0.063, -0.110], [0.066, 0.12], [0.069, 0.36]], 'wood', up, { r: 0.001 }); on([[0.062, 0.350], [0.083, 0.354], [0.088, 0.376], [0.082, 0.396], [0.080, 0.560], [0.091, 0.566], [0.094, 0.590], [0.088, 0.604], [0.076, 0.604], [0.072, 0.560], [0.071, 0.40]], 'brass', up);
  on([[0.067, -0.026], [0.079, -0.026], [0.082, 0], [0.079, 0.026], [0.067, 0.026]], 'brass', up, { closed: true }); on([[0.001, -0.13], [0.013, -0.128], [0.016, -0.110], [0.011, -0.100], [0.011, 0.075], [0.017, 0.085], [0.017, 0.110], [0.001, 0.106]], 'brass', up.clone().multiply(T(-0.112, 0.02, 0)), { n: 16 }); for (const y of [-0.05, 0.06]) L.push(piece(new THREE.CylinderGeometry(0.0055, 0.0075, 0.045, 8).rotateZ(Math.PI / 2), 'brass', { m: up.clone().multiply(T(-0.088, y + 0.02, 0)) }));
  on([[0.001, 0.655], [0.040, 0.655], [0.066, 0.668], [0.070, 0.690], [0.062, 0.706], [0.034, 0.716], [0.026, 0.735], [0.026, 0.800], [0.040, 0.812], [0.042, 0.836], [0.026, 0.850], [0.001, 0.852]], 'brass'); const knob = T(0, 0.93, 0.085).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); on([[0.012, -0.03], [0.012, 0.02], [0.034, 0.024], [0.038, 0.036], [0.034, 0.048], [0.001, 0.052]], 'brass', knob, { n: 20 });
  for (let k = 0; k < 3; k++) { const a = Math.PI * (0.5 + k * 2 / 3) + 0.35, p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; L.push(piece(sweep([p(0.050, 0.690), p(0.200, 0.375), p(0.360, 0.052)], [0.026, 0.024, 0.019], { sides: plainly() ? 6 : 10, steps: 10 }), 'wood', { rub: 0.25 }), piece(sweep([p(0.352, 0.070), p(0.366, 0.040), p(0.380, 0.004)], [0.023, 0.021, 0.012], { sides: 10, steps: 6 }), 'brass')); }
  L.push(piece(new THREE.TorusGeometry(0.215, 0.008, 8, plainly() ? 24 : 48).rotateX(Math.PI / 2).translate(0, 0.345, 0), 'brass')); on([[0.001, -0.050], [0.470, -0.050], [0.492, -0.038], [0.492, -0.014], [0.474, 0.004], [0.440, 0.004], [0.432, -0.002], [0.001, -0.002]], 'wood', null, { n: plainly() ? 32 : 72 }); return together(...L); });
export class Scope extends THREE.Group {
  constructor(size = 1) {
    super(); this.size = size * TALL; this.up = { value: -1 }; const uni = { uUp: this.up }, pars = 'uniform float uUp;'; // both share one height: under it the thing itself, above it the glass of what is only planned
    this.m = [craft(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.4 }), { key: 'jm-scope1', uni, pars, surf: 'float edge_ = uUp - vRaw.y; if (edge_ < 0.0) discard; made(vColor.rgb, vON, sysV, diffuseColor.rgb, roughnessFactor, metalnessFactor, sysN); totalEmissiveRadiance += vec3(1.0, 0.72, 0.36)*exp(-edge_*26.0)*0.9;' }),
      craft(new THREE.MeshStandardMaterial({ color: '#dcebff', roughness: 0.12, transparent: true }), { key: 'jm-scope0', uni, pars, rim: 0, surf: 'if (vRaw.y < uUp) discard;', extraFrag: '{ float nv_ = clamp(-dot(sysN, sysV), 0.0, 1.0), fz_ = pow(1.0 - nv_, 2.2); vec3 r_ = reflect(sysV, sysN); vec3 s_ = skyBase(normalize(vec3(r_.x, abs(r_.y) + 0.05, r_.z))); float hl_ = pow(max(dot(r_, uKeyDir), 0.0), 60.0); outgoingLight = mix(vec3(0.055, 0.145, 0.50)*mix(0.7, 1.0, 1.0 - uNight), s_*vec3(0.70, 0.86, 1.10), 0.07 + 0.38*fz_) + uKeyCol*hl_*0.6; diffuseColor.a = clamp(0.58 + 0.38*fz_ + hl_, 0.0, 0.97); }' })];
    const [a, b] = this.m.map((m, i) => { const q = new THREE.Mesh(scopeGeo(), m); q.scale.setScalar(size); q.castShadow = !i; q.raycast = () => {}; q.renderOrder = i; this.add(q); return q; }); this.body = a; this.plan = b; this.real(0);
  }
  /** where its glass eye is, on the stage */
  eye() { return V(Math.sin(0.92) * 0.62, 0.93 + Math.cos(0.92) * 0.62, 0).multiplyScalar(this.body.scale.x * this.scale.x).applyQuaternion(this.quaternion).add(this.position); }
  real(k) { this.up.value = -0.07 + (TALL + 0.12) * k; this.body.visible = k > 0; this.plan.visible = k < 1; return this; }
  dispose() { this.m.forEach(m => m.dispose()); }
}

// ---------- the place that waits for a block: a soft square of light, drawn with one line ----------
const frameGeo = () => once('jm-frame', () => { const s = 0.5, r = 0.115, q = (o, k) => { const a = s - k, b = Math.max(0.01, r - k); o.moveTo(-a + b, -a); o.lineTo(a - b, -a); o.absarc(a - b, -a + b, b, -Math.PI / 2, 0); o.lineTo(a, a - b); o.absarc(a - b, a - b, b, 0, Math.PI / 2); o.lineTo(-a + b, a); o.absarc(-a + b, a - b, b, Math.PI / 2, Math.PI); o.lineTo(-a, -a + b); o.absarc(-a + b, -a + b, b, Math.PI, Math.PI * 1.5); return o; }, S = q(new THREE.Shape(), 0); S.holes.push(q(new THREE.Path(), 0.028)); return new THREE.ShapeGeometry(S, 16); });
export class Place extends THREE.Group {
  constructor(size, gap, turn = 0) { super(); this.ms = ['#3f7dff', '#8456f2'].map(color => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); m.hue = C(color); return m; }); this.b = C('#12b985'); for (const s of [-1, 1]) { const q = new THREE.Mesh(frameGeo(), this.ms[s < 0 ? 0 : 1]); q.scale.setScalar(size); q.position.x = s * (size + gap) / 2; q.rotation.y = turn; q.renderOrder = 4; this.add(q); } this.k = 0; this.want = 0; this.ok = 0; }
  tick(dt, near) { this.k = damp(this.k, this.want, 9, dt); this.ok = damp(this.ok, near, 16, dt); for (const m of this.ms) { m.color.copy(m.hue).lerp(this.b, this.ok); m.opacity = this.k * (0.62 + 0.38 * this.ok); } this.visible = this.k > 0.01; }
  dispose() { this.ms.forEach(m => m.dispose()); }
}

// ---------- a layer: one sheet of pale glass behind two rows of the model, blue at its foot and violet at its head. It opens from the past to the newest block ----------
export class Layer extends THREE.Mesh {
  constructor(w, h, { r = 0.22, low = '#2f7dff', top = '#8456f2' } = {}) {
    super(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, uniforms: { uS: { value: new THREE.Vector2(w, h) }, uR: { value: r }, uGo: { value: 0 }, uK: { value: 1 }, uLow: { value: C(low) }, uTop: { value: C(top) } }, vertexShader: 'varying vec2 vP; uniform vec2 uS; void main(){ vP = (uv - 0.5)*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: `uniform vec2 uS; uniform float uR, uGo, uK; uniform vec3 uLow, uTop; varying vec2 vP; void main(){
      vec2 q = abs(vP) - uS*0.5 + uR; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uR, px = fwidth(d), rim = smoothstep(-0.050 - px, -0.050, d)*smoothstep(0.0, -px, d), front = uGo*(uS.x + 0.6) - uS.x*0.5, open = smoothstep(front, front - 0.6, vP.x), edge = exp(-pow((vP.x - front + 0.3)*4.0, 2.0))*step(uGo, 0.999);
      vec3 hue = mix(uLow, uTop, smoothstep(0.30, 0.70, vP.y/uS.y + 0.5)); float a = (0.56 + 0.42*rim + 0.25*edge)*open*uK*smoothstep(0.0, -px, d); if (a < 0.01) discard;
      gl_FragColor = vec4(mix(mix(hue, vec3(1.0), 0.52 + 0.30*edge), hue, rim), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.raycast = () => {}; this.go(0);
  }
  go(k) { this.material.uniforms.uGo.value = k; this.visible = k > 0 && this.material.uniforms.uK.value > 0.01; return this; }
  k(v) { this.material.uniforms.uK.value = v; return this.go(this.material.uniforms.uGo.value); }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}

/** an eye bolt on one side of a block, for the shackle that holds its twin. s = 1 right, -1 left ; on y: 1 top, -1 bottom */
const boltGeo = () => once('jm-bolt', () => { const g = eyesGeo(), h = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) h.setAttribute(k, g.attributes[k]); h.setIndex([...g.index.array.slice(0, g.index.count / 2)]); return h; });
const BIG = 1.5; // one strong link and its two eyes, larger than those of a chain: this one holds two halves, it does not follow them
export function bolt(b, s, axis = 'x') { if (b.bolt) return b; const m = b.bolt = new THREE.Mesh(boltGeo(), steel({ color: '#b2b6ba' })), f = b.fade, S = b.body.scale.x; m.scale.setScalar(S * BIG); m.position[axis] = s * S * (1 - BIG) / 2; m.rotation.z = axis === 'y' ? s * Math.PI / 2 : s < 0 ? Math.PI : 0; m.castShadow = true; m.raycast = () => {}; b.add(m); b.fade = k => { f.call(b, k); m.visible = k < 0.4; return b; }; return b; }
/** the shackle between two twins: forged links from the top of the blue one to the foot of the violet one */
export const shackle = (a, b) => { bolt(a, 1, 'y'); bolt(b, -1, 'y'); return new Links({ size: a.size * BIG, color: '#8fb0ff', cut: () => [a, b] }).set([a.position, b.position]); };

/**
 * The chain of the twins, as on the model: a blue row below, a violet row above, a shackle in each pair. at = the middle of place 0 ; `low` = by how many places everything has moved to the left.
 * What is further than `left` places on that side has melted.
 */
export class Pairs extends THREE.Group {
  constructor(S, { size, gap, step, at, left = 1 }) {
    super(); Object.assign(this, { S, size, gap, step, left }); this.at = at.clone(); this.low = this.goal = 0; this.pairs = []; const hold = (p, q) => ({ visible: q.visible && !p.free, body: q.body, scale: q.scale, position: q.position.clone().add(p.position) });
    this.lines = [GLASS.sys[0], '#9b80ff'].map((color, i) => { const l = new Links({ size, color, cut: () => this.pairs.map(p => hold(p, i ? p.b : p.a)) }); l.u.uTail.value = 0.2; this.add(l); return l; }); S.ctx.on(dt => { this.low = damp(this.low, this.goal, 5.5, dt); this.settle(); });
  }
  /** height of a half, from the middle of the pair: 0 = blue, 1 = violet */
  half(i) { return (i ? 1 : -1) * (this.size + this.gap) / 2; }
  place(i, out = V(0, 0, 0)) { return out.copy(this.at).setX(this.at.x + (i - this.low) * this.step); }
  /** a pair that is not in the chain yet */
  pair(n, o = {}, a = null, b = null) {
    const S = this.S, p = new THREE.Group(); p.a = a || S.block({ kind: 'sys', size: this.size, n: S.num(n), pays: 5, seed: n, ...o }); p.b = b || S.block({ kind: 'nevm', size: this.size, pays: 4, seed: n + 40 }); this.add(p); [p.a, p.b].forEach((q, i) => { p.add(q); q.scale.setScalar(this.size / q.size); q.position.set(0, this.half(i), 0); q.rotation.set(0, 0, 0); });
    p.link = shackle(p.a, p.b); p.link.size = this.size * BIG; p.add(p.link); return p;
  }
  fade(p, k) { p.a.fade(k); p.b.fade(k); p.a.ring?.fade(k); p.link.k(1 - k); return p; }
  /** the pair joins the chain, at its end */
  take(p) { p.i = this.pairs.length ? this.pairs.at(-1).i + 1 : 0; p.free = false; this.pairs.push(p); for (const q of [p.a, p.b]) q.thread('x'); this.settle(); return p; }
  settle() {
    const L = this.pairs; for (const p of L) { if (p.free) continue; this.place(p.i, p.position); this.fade(p, clamp((this.low - p.i - this.left) * 1.7) * 0.999); p.link.set([p.a.position, p.b.position]); }
    const on = L.filter(p => !p.free); this.lines.forEach((l, i) => { l.visible = on.length > 0; if (!on.length) return; const y = this.at.y + this.half(i), x0 = this.at.x - (this.left + 0.8) * this.step; l.set([V(x0, y, this.at.z), ...on.filter(p => p.position.x > x0 + 0.1).map(p => p.position.clone().add(i ? p.b.position : p.a.position))]); });
  }
}

/** a crane rope for a pair: hemp that comes from far above, an iron hook, two short ropes with a claw on each edge of the upper block. Origin = the middle of its top, w = its width */
export function sling(w) {
  const b = new Builder(7), q = plainly() ? 6 : 10, h = w * 0.46, hemp = raw('#a58d63'), iron = raw('#54504b'), rope = (P, r, n) => b.add(sweep(P, r, { sides: q, steps: n }), hemp, null, 'rope'); rope([[0, h + 0.30, 0], [0, h + 2, 0], [0, h + 5, 0], [0, 9, 0]], 0.027, 70);
  b.add(sweep([[0, h + 0.33, 0], [0, h + 0.20, 0], [0.030, h + 0.145, 0], [0.074, h + 0.075, 0], [0.050, h + 0.005, 0], [-0.004, h - 0.022, 0], [-0.062, h + 0.012, 0], [-0.080, h + 0.075, 0]], [0.020, 0.022, 0.024, 0.029, 0.030, 0.028, 0.020, 0.008], { sides: q, steps: 26 }), iron, null, 'iron'); b.add(new THREE.SphereGeometry(0.046, 16, 12), iron, xf(0, h + 0.30, 0), 'iron');
  for (const s of [-1, 1]) { rope([[-0.004, h + 0.012, 0], [s * w * 0.20, h * 0.60, 0], [s * w * 0.43, 0.050, 0]], 0.0165, 14); b.add(G.rbox(0.150, 0.026, 0.30, 0.010, 2), iron, xf(s * (w / 2 - 0.045), 0.012, 0), 'iron'); b.add(G.rbox(0.026, 0.135, 0.30, 0.010, 2), iron, xf(s * (w / 2 + 0.013), -0.050, 0), 'iron'); }
  const g = b.build(); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.raycast = () => {}; } }); return g;
}

/** the rails that carry the blue row, as on the stand of the model: two tubes of brass on turned posts. x0, x1 = their ends, y = where the blocks rest, w = half the distance between the two */
export function rails({ x0, x1, y, z, w }) {
  const b = new Builder(5), q = plainly() ? 10 : 24, r = 0.026, brass = PAL.brass, L = x1 - x0, tube = (l, m, t = r) => b.add(new THREE.CylinderGeometry(t, t, l, q), brass, m, 'brass');
  for (const s of [-1, 1]) { tube(L, xf((x0 + x1) / 2, y - r, z + s * w, 0, 0, Math.PI / 2)); for (const x of [x0, x1]) b.add(new THREE.SphereGeometry(r * 1.55, q, 12), brass, xf(x, y - r, z + s * w), 'brass'); }
  for (const x of [x0 + 0.22, x1 - 0.22]) { tube(w * 2, xf(x, y - r * 2.2, z, Math.PI / 2), 0.017); const pts = [[0.001, 0], [0.150, 0], [0.156, 0.016], [0.140, 0.040], [0.092, 0.058], [0.060, 0.090], [0.040, 0.150], [0.034, 0.30], [0.031, y - 0.22], [0.034, y - 0.16], [0.052, y - 0.135], [0.052, y - 0.110], [0.030, y - 0.090], [0.030, y - r * 2.2], [0.001, y - r * 2]]; b.add(turn(pts, { r: 0.006, n: q * 2 }), brass, xf(x, 0, z), 'brass'); }
  const g = b.build(); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.raycast = () => {}; } }); return g;
}

/** a corner of the yard where the two towers were built: dressed stones for the grey one, bricks for the other, a trowel, a coil of cord. It stands at the edge of the picture, never in front of the lesson */
export function yard() {
  const b = new Builder(43), fine = plainly() ? 1 : 3, t = Object.assign(new THREE.Color(), { pure: true }), grey = raw('#9a958b'), dark = raw('#5f5c55'), moss = raw('#68733c'), pale = raw('#cbb79f');
  const stone = k => (x, y, z) => { const n = noise3(x * 3 + k, y * 3, z * 3), m = noise3(x * 11, y * 11 + k, z * 11); return t.copy(grey).multiplyScalar(0.92 + 0.12 * Math.sin(k * 5)).lerp(dark, clamp(0.22 + n * 0.45 + m * 0.35)).lerp(moss, clamp((0.10 - y + n * 0.22) * 2.6) * 0.55); }, clay = k => { const c = raw(['#9b5842', '#a8664b', '#8c4d3b', '#a35f43'][k % 4]); return (x, y, z) => { const n = noise3(x * 6 + k, y * 6, z * 6), m = noise3(x * 17, y * 17, z * 17 + k); return t.copy(c).multiplyScalar(0.86 + 0.26 * m).lerp(pale, clamp(n * 1.4 - 0.25) * 0.5); }; };
  for (const [w, h, d, x, y, z, r, k] of [[0.66, 0.30, 0.46, 0.10, 0, -0.10, 0.18, 1], [0.54, 0.27, 0.42, 0.04, 0.30, -0.12, -0.10, 2], [0.42, 0.25, 0.40, -0.50, 0, 0.16, 0.62, 3]]) { const g = G.rbox(w, h, d, 0.018, fine), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + 0.010 * noise3(p.getX(i) * 4 + k, p.getY(i) * 4, p.getZ(i) * 4), p.getY(i), p.getZ(i) + 0.010 * noise3(p.getZ(i) * 4, p.getX(i) * 4 + k, 2)); g.computeVertexNormals(); b.add(g, stone(k), xf(x, y + h / 2, z, 0, r), 'stone'); }
  let k = 0; const brick = (x, y, z, r = 0) => b.add(G.rbox(0.285, 0.088, 0.135, 0.009, fine), clay(k++), xf(x, y + 0.045, z, 0, r + 0.03 * Math.sin(k * 7)), 'plaster'); for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - (l > 2 ? 2 : 0); i++) l % 2 ? brick(0.80 + (i % 2) * 0.150 - 0.075, l * 0.090, 0.02 + (i >> 1) * 0.29 - 0.145, Math.PI / 2) : brick(0.80 + (i >> 1) * 0.29 - 0.145, l * 0.090, 0.02 + (i % 2) * 0.150 - 0.075); brick(0.30, 0, 0.62, 0.5);
  { const s = new THREE.Shape(); s.moveTo(-0.075, 0); s.quadraticCurveTo(-0.082, 0.03, -0.060, 0.065); s.lineTo(0, 0.235); s.lineTo(0.060, 0.065); s.quadraticCurveTo(0.082, 0.03, 0.075, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }).rotateX(-Math.PI / 2), M = xf(0.02, 0.575, -0.02, 0, 0.8); b.add(g, raw('#8b8d8f'), M, 'metal'); b.add(sweep([[0, 0.010, 0], [0, 0.045, 0.03], [0, 0.058, 0.07]], 0.0085, { sides: 8, steps: 8 }), raw('#6f7173'), M, 'metal'); b.add(sweep([[0, 0.058, 0.065], [0, 0.060, 0.13], [0, 0.052, 0.20]], j => 0.017 + 0.006 * Math.sin(j * 3), { sides: 10, steps: 10 }), raw('#8a6540'), M, 'wood'); }
  coil(b, xf(-0.36, 0.012, 0.66, 0, 0.7), { R: 0.24, r: 0.019 }); return b.build();
}
