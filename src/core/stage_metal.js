// The blacksmith's part of the lesson kit: forged steel, struck silver, jade enamel, the chain that joins the blocks and the lock that closes round one of them.
//   steel(), silver(), jade()      shared materials for anything of the lessons that is made of metal or enamel. steel({ own: true }) when it has to fade
//   new Links({ size, cut })       a real chain laid along a way, with the same tools as a Thread: set, k, pulse, go, from, u.uTail, u.uHead
//   new Lock(size)                 the band of enamel with its clasp
import { THREE } from './kit.js';
import { uniforms, patch } from './env.js';
import { clamp } from './noise.js';
import { MINT, once, C, V } from './stage_base.js';
import { tier } from './stage_glass.js';

/** numbers that travel from the vertices to the skin: decl = attributes, main = what is computed, v = the varyings both sides know */
const carry = (m, key, v, decl, main, uni) => { const f = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f?.call(m, sh, r); if (uni) Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${decl} ${v}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n ${main}`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${v}`); }; m.customProgramCacheKey = () => (ck ? ck.call(m) : '') + '|' + key; return m; };

// hammered, dark in the hollows, bright where the pieces rub. p_ = metres on the piece
const FORGED = /* glsl */`vec3 p_ = vOP*FK; float a_ = texture2D(tNoise, p_.xy*0.9 + p_.z*0.7).r, b_ = texture2D(tNoise, p_.yz*1.1 + p_.x*0.8 + 0.3).r, h_ = clamp((a_*0.6 + b_*0.4 - 0.28)*2.2, 0.0, 1.0);
  sysN = normalize(sysN + (vec3(a_, b_, texture2D(tNoise, p_.zx*1.3 + 0.7).r) - 0.5)*0.34); diffuseColor.rgb *= mix(0.46, 1.16, h_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.115, 0.070), (1.0 - smoothstep(0.02, 0.26, h_))*0.42); roughnessFactor = mix(0.62, 0.30, h_); metalnessFactor = mix(0.55, 0.92, h_);`;
/** forged and brushed steel, a little worn. fine: how close the hammer marks are */
export const steel = ({ own = false, color = '#a3a8ad', fine = 1, extra = '', key = '', pars = '', uni = null, ...o } = {}) => { const make = () => patch(new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: 0.38, ...o }), { rim: 0.10, key: `steel${fine}${key}`, pars, uni, surf: FORGED.replace('FK', fine.toFixed(2)) + extra }); return own ? make() : once(`st-steel${color}${fine}${key}`, make); };
/** struck silver: bright on what stands out, dark where nobody rubs. The engraving belongs to who uses it (surf) */
export const silver = ({ own = false, surf = '', pars = '', uni = null, key = '', ...o } = {}) => { const make = () => patch(new THREE.MeshStandardMaterial({ color: '#d4d6d6', metalness: 0.95, roughness: 0.30, ...o }), { rim: 0.08, key: 'silver' + key, pars, uni, surf: `{ float a_ = texture2D(tNoise, vOP.xy*0.8 + vOP.z*0.5).r, b_ = texture2D(tNoise, vOP.xy*3.1 + 0.4).b; roughnessFactor = 0.22 + 0.22*a_ + 0.10*b_; diffuseColor.rgb *= 0.86 + 0.20*a_; sysN = normalize(sysN + (vec3(b_, a_, b_) - 0.5)*0.05); } ${surf}` }); return own ? make() : once('st-silver' + key, make); };

// ---------- the chain ----------
const LINK = { ih: 0.078, w: 0.0215, side: 0.031 }; // half the opening along the chain, radius of the wire, half the opening across: for a block of one metre
/** a wire bent into a closed loop. way(t) = [x, y] and the radius there */
const loop = (way, n, m) => { const P = [], O = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), at = (k, o) => o.set(...way((k + 1) % 1).slice(0, 2), 0); for (let i = 0; i < n; i++) { const k = i / n, r = way(k)[2], c = at(k, new THREE.Vector3()); t.subVectors(at(k + 0.004, a), at(k - 0.004, b)).normalize(); s.set(t.y, -t.x, 0); for (let j = 0; j < m; j++) { const q = j / m * Math.PI * 2, x = Math.cos(q), z = Math.sin(q); P.push(c.x + s.x * x * r, c.y + s.y * x * r, z * r); O.push(s.x * x, s.y * x, z); const d = (i + 1) % n * m, e = i * m, f = (j + 1) % m; I.push(e + j, d + j, e + f, e + f, d + j, d + f); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); g.setIndex(I); return g; };
const linkGeo = (q = tier()) => once('st-link' + q, () => { const { ih, w, side } = LINK, R = side + w, a = ih + w - R, L = 2 * Math.PI * R + 4 * a; return loop(k => { let d = k * L; const weld = Math.exp(-(((k - 0.045) / 0.022) ** 2)), r = w * (1 + 0.20 * weld); /* where the smith closed it */ if (d < 2 * a) return [a - d, R, r]; d -= 2 * a; if (d < Math.PI * R) { const g = Math.PI / 2 + d / R; return [-a + Math.cos(g) * R, Math.sin(g) * R, w * 0.95]; } d -= Math.PI * R; if (d < 2 * a) return [-a + d, -R, w]; d -= 2 * a; const g = -Math.PI / 2 + d / R; return [a + Math.cos(g) * R, Math.sin(g) * R, w * 0.95]; }, [16, 28, 40][q], [5, 8, 10][q]); });
export const EYE = 0.062; // how far the middle of an eye stands out of its face, for a block of one metre
/** the eye bolts of a block of one metre: a turned rosette on each face, a forged ring. axis x */
export const eyesGeo = () => once('st-eyes', () => { const q = tier(), P = [], O = [], I = [], ring = loop(k => { const g = k * Math.PI * 2; return [Math.cos(g) * 0.049, Math.sin(g) * 0.049, 0.0175 * (1 + 0.25 * Math.max(0, -Math.cos(g)))]; }, [14, 24, 32][q], [5, 8, 10][q]), plate = new THREE.LatheGeometry([[0.001, 0.026], [0.030, 0.026], [0.038, 0.020], [0.058, 0.016], [0.070, 0.014], [0.076, 0.008], [0.077, -0.002]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), [14, 24, 32][q]).rotateZ(-Math.PI / 2);
  for (const s of [1, -1]) for (const [g, x] of [[ring, EYE], [plate, 0]]) { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal, i = g.index; for (let k = 0; k < p.count; k++) { P.push(s * (0.5 + x + p.getX(k)), p.getY(k), s * p.getZ(k)); O.push(s * n.getX(k), n.getY(k), s * n.getZ(k)); } for (let k = 0; k < i.count; k++) I.push(o + i.getX(k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); g.setIndex(I); return g; });

const MAX = 72, _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const LK = 'varying vec4 vLk;', linkMat = () => carry(steel({ own: true, transparent: true, key: 'link', extra: 'diffuseColor.a *= vLk.a; totalEmissiveRadiance += vLk.rgb*(0.55 + 1.1*pow(max(1.0 - abs(dot(sysN, sysV)), 0.0), 2.0));' }), 'link', LK, 'attribute vec4 aLk;', 'vLk = aLk;');
/** A chain of forged links along a way. size = side of the blocks it joins; cut = a function that lists these blocks: the links go from the eye of one to the eye of the next */
export class Links extends THREE.InstancedMesh {
  constructor({ size = 1.5, cut = () => [], color = '#4c97ff', far = false } = {}) { /* far: seen from so far that a plainer link is enough */
    const g = linkGeo(far ? Math.max(0, tier() - 1) : tier()).clone(), k = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLk', k); super(g, once('st-linkm', linkMat), MAX); this.isThread = this.isLinks = true; this.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.lk = k; this.size = size; this.cut = cut; this.count = 0; this.frustumCulled = false; this.castShadow = true; this.renderOrder = 1; this.tone = C(color); this.pts = [V([0, 0, 0]), V([1, 0, 0])]; this.seed = Math.random() * 9;
    const u = n => ({ value: n }); this.u = { uTail: u(0), uHead: u(0), uGo: u(1), uFrom: u(-1), uPulse: u(-1), uK: u(1), uLen: u(1), uCol: { value: this.tone } }; this.raycast = () => {};
  }
  set(pts) { const P = this.pts = pts.map(V); let l = 0; for (let i = 1; i < P.length; i++) l += P[i].distanceTo(P[i - 1]); this.u.uLen.value = l; return this; }
  color(c) { this.tone.set(c); return this; } go(k) { this.u.uGo.value = k; return this; } from(k) { this.u.uFrom.value = k; return this; } pulse(k) { this.u.uPulse.value = k; return this; } k(v) { this.u.uK.value = v; this.visible = v > 0.004; return this; }
  updateMatrixWorld(f) { if (this.visible) this.lay(); super.updateMatrixWorld(f); }
  /** puts every link in its place. Called once for each picture: what has been told since the last one counts */
  lay() {
    const P = this.pts, s = this.size, u = this.u, T = uniforms.uTime.value, M = P.length > 2 ? 120 : 60, Q = this._q ||= Array.from({ length: 121 }, () => new THREE.Vector3()), D = this._d ||= new Float32Array(121), B = this.cut().filter(b => b.visible), pitch = LINK.ih * 2 * s, eye = EYE * s; let len = 0, n = 0;
    if (P.length > 2) { const key = P.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`).join(); if (key !== this._key) { this._key = key; this._c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); this._c.arcLengthDivisions = 80; for (let i = 0; i <= M; i++) this._c.getPoint(i / M, Q[i]); } } else { this._key = null; for (let i = 0; i <= M; i++) Q[i].lerpVectors(P[0], P[1], i / M); }
    D[0] = 0; for (let i = 1; i <= M; i++) D[i] = len += Q[i].distanceTo(Q[i - 1]); if (len < 1e-4) { this.count = 0; return; }
    // the parts of the way that are outside the blocks
    const far = q => { let d = 9; for (const b of B) { const h = b.body.scale.x * b.scale.x / 2, p = b.position; d = Math.min(d, Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y), Math.abs(q.z - p.z)) - h); } return d; }, S = []; let a = far(Q[0]), from = a > 0 ? 0 : -1, tied = false;
    for (let i = 1; i <= M; i++) { const d = far(Q[i]); if ((d > 0) !== (a > 0)) { const x = D[i - 1] + (D[i] - D[i - 1]) * a / (a - d); if (d > 0) { from = x; tied = true; } else { S.push([from, x, tied, true]); from = -1; } } a = d; } if (from >= 0) S.push([from, len, tied, false]);
    const at = (w, o) => { let i = 1; while (i < M && D[i] < w) i++; return o.lerpVectors(Q[i - 1], Q[i], clamp((w - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1]))); }, A = this.lk.array, col = this.tone;
    for (const [s0, s1, t0, t1] of S) {
      const x0 = s0 + (t0 ? eye - 0.012 * s : 0), x1 = s1 - (t1 ? eye - 0.012 * s : 0), L = x1 - x0; if (L < pitch * 0.45) continue; let k = Math.max(1, Math.round(L / pitch)); if (t0 && t1 && k % 2 === 0 && k < 9) k += L / pitch > k ? 1 : -1; const p = L / k, slack = t0 && t1 ? clamp(k / 5) : 0;
      for (let i = 0; i < k && n < MAX; i++) {
        const w = x0 + (i + 0.5) * p, q = w / len, m = i + 0.5, hang = v => 4 * v * (1 - v); at(w - p * 0.4, _a); at(w + p * 0.4, _b); const flat = 1 - clamp(Math.abs(_b.y - _a.y) / (p * 0.8 + 1e-6)), sag = L * 0.055 * flat * slack, y0 = hang((m - 0.4) / k) * sag, y1 = hang((m + 0.4) / k) * sag, sway = slack * s * 0.010 * Math.sin(T * 1.1 + this.seed + s0) * hang(m / k);
        _a.y -= y0; _b.y -= y1; at(w, _c); _c.y -= hang(m / k) * sag; _x.subVectors(_b, _a).normalize(); _z.copy(Math.abs(_x.z) > 0.9 ? UP : Z).addScaledVector(_x, -_x.dot(Math.abs(_x.z) > 0.9 ? UP : Z)).normalize(); _y.crossVectors(_z, _x); _c.addScaledVector(_y, sway * (1 - flat * 0.6)).addScaledVector(_z, sway * 0.7);
        const roll = (i % 2 ? 0.20 : 0.20 + Math.PI / 2) + 0.10 * Math.sin(T * 0.8 + i * 1.7 + this.seed) + 0.12 * Math.sin(i * 12.9 + this.seed * 3), c = Math.cos(roll), e = Math.sin(roll);
        let al = u.uK.value * (q <= u.uGo.value ? 1 : 0) * (q >= u.uFrom.value ? 1 : 0); if (u.uTail.value > 0) al *= clamp(q / u.uTail.value); if (u.uHead.value > 0) al *= clamp((1 - q) / u.uHead.value); al = al * al * (3 - 2 * al); if (al < 0.01) continue; const g = u.uPulse.value >= 0 ? Math.exp(-(((q - u.uPulse.value) * 7) ** 2)) * 1.3 : 0;
        const k1 = s * clamp(p / pitch, 0.86, 1.5); _a.copy(_y).multiplyScalar(c).addScaledVector(_z, e); _b.copy(_z).multiplyScalar(c).addScaledVector(_y, -e); _m.makeBasis(_x.multiplyScalar(k1), _a.multiplyScalar(s), _b.multiplyScalar(s)).setPosition(_c); this.setMatrixAt(n, _m); A[n * 4] = col.r * g; A[n * 4 + 1] = col.g * g; A[n * 4 + 2] = col.b * g; A[n * 4 + 3] = al; n++;
      }
    }
    this.count = n; this.instanceMatrix.needsUpdate = this.lk.needsUpdate = true;
  }
  dispose() { super.dispose(); this.geometry.dispose(); }
}

// ---------- the lock: jade enamel on steel ----------
const PROFILE = [[1.005, -0.062], [1.016, -0.0605], [1.0215, -0.055], [1.0215, -0.049], [1.0185, -0.0465], [1.0150, -0.0445], [1.0185, -0.030], [1.0205, 0], [1.0185, 0.030], [1.0150, 0.0445], [1.0185, 0.0465], [1.0215, 0.049], [1.0215, 0.055], [1.016, 0.0605], [1.005, 0.062], [0.990, 0.0605], [0.9835, 0.054], [0.9815, 0], [0.9835, -0.054], [0.990, -0.0605], [1.005, -0.062]];
/** enamel poured between two lips of steel, divided by fine wires. Light runs inside it. x_ along the band (0..1), y_ across (-1..1), on_ = enamel or steel */
const JADE = /* glsl */`{ float y_ = vLp.y/0.0455, r_ = length(vLp.xz), x_ = vArc*UN, w_ = abs(fract(x_) - 0.5), px_ = fwidth(x_) + 1e-4, id_ = floor(x_), on_ = step(1.004, r_)*smoothstep(1.02, 0.97, abs(y_)); float wire_ = smoothstep(0.5 - 0.030 - px_, 0.5 - 0.022, w_)*min(1.0, 0.09/px_)*on_; on_ *= 1.0 - wire_;
  float n_ = texture2D(tNoise, vec2(vArc*3.1, vLp.y*2.0) + id_*0.37).r, m_ = texture2D(tNoise, vec2(vArc*13.0, vLp.y*6.0 + 0.3)).g, d_ = 1.0 - smoothstep(0.45, 1.0, max(abs(y_), (w_*2.0)*(w_*2.0)*0.85)); vec3 j_ = mix(vec3(0.008, 0.165, 0.105), vec3(0.070, 0.740, 0.490), clamp(0.10 + 0.58*d_ + 0.14*y_ + (n_ - 0.5)*1.3 + (m_ - 0.5)*0.6, 0.0, 1.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, j_, on_); roughnessFactor = mix(roughnessFactor, 0.12, on_); metalnessFactor *= 1.0 - on_; sysN = normalize(mix(sysN, vWn, on_*0.92));
  float go_ = fract(vArc - uFlow.x), run_ = exp(-pow(min(go_, 1.0 - go_)*9.0, 2.0)) + exp(-pow(abs(go_ - 0.5)*9.0, 2.0)); totalEmissiveRadiance += on_*(j_*(0.34 + 0.7*uNight) + skyBase(normalize(vec3(reflect(sysV, sysN).x, abs(reflect(sysV, sysN).y) + 0.05, reflect(sysV, sysN).z)))*(0.05 + 0.5*pow(1.0 - clamp(-dot(sysV, sysN), 0.0, 1.0), 4.0)) + vec3(0.10, 0.95, 0.62)*(run_*uFlow.y + uFlow.z)*(0.35 + 0.65*d_)*0.55);
  if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.02, 0.25, 0.17); metalnessFactor = 0.0; totalEmissiveRadiance = vec3(0.10, 0.80, 0.54)*0.8; } }`;
/** the same enamel for anything that closes. turns = how many cells between the wires; flow = { value: Vector3(where the light is 0..1, how strong, glow of the whole) } */
export const jade = (arc = { value: 1 }, flow = { value: new THREE.Vector3() }, turns = 36) => carry(steel({ own: true, side: THREE.DoubleSide, fine: 0.8, key: 'jade' + turns, uni: { uArc: arc, uFlow: flow }, pars: 'uniform float uArc; uniform vec3 uFlow;', extra: JADE.replace('UN', turns.toFixed(1)) }), 'jade', 'varying vec3 vLp, vWn; varying float vArc;', '', 'vLp = position; vArc = atan(position.x, -position.z)/6.28318 + 0.5; vWn = normalize(mat3(modelMatrix)*normal);');
export class Lock extends THREE.Group {
  constructor(size = 1.5) {
    super(); const R = 0.86 * size, q = tier(); this.isLock = true; this.u = { value: 0 }; this.flow = { value: new THREE.Vector3() }; this.age = 99; this.R = R;
    const g = once('st-ring', () => new THREE.LatheGeometry(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), [56, 96, 160][q])), m = this.m = jade(this.u, this.flow), f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (abs(vArc - 0.5)*2.0 < 1.0 - uArc) discard;'); };
    this.ring = new THREE.Mesh(g, m); this.ring.scale.setScalar(R); this.ring.castShadow = true; this.position.y = 0.13 * size;
    // the clasp: two forged jaws ride on the ends of the band, a hasp swings over them and drops on its stud
    const ms = this.ms = steel({ own: true, color: '#dfe2e3', key: 'clasp' }), S = (fn, d, b = 0.012) => { const s = new THREE.Shape(); fn(s); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: q ? 3 : 1, curveSegments: q ? 8 : 4 }); }, pill = (s, x0, x1, h, r) => { s.moveTo(x0 + r, -h); s.lineTo(x1 - r, -h); s.absarc(x1 - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(x1, h - r); s.absarc(x1 - r, h - r, r, 0, Math.PI / 2); s.lineTo(x0 + r, h); s.absarc(x0 + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, -h + r); s.absarc(x0 + r, -h + r, r, Math.PI, Math.PI * 1.5); };
    const c = this.clasp = new THREE.Mesh(once('st-jaws', () => { const L = []; for (const e of [-1, 1]) L.push(S(s => pill(s, e < 0 ? -0.155 : 0.012, e < 0 ? -0.012 : 0.155, 0.083, 0.026), 0.052).translate(0, 0, -0.030)); L.push(new THREE.CylinderGeometry(0.0155, 0.0155, 0.176, 14).translate(-0.128, 0, 0.044), new THREE.CylinderGeometry(0.024, 0.030, 0.022, 20).rotateX(Math.PI / 2).translate(0.094, 0, 0.044)); return join(L); }), ms); c.position.z = R; c.visible = false; c.castShadow = true;
    const h = this.hasp = new THREE.Mesh(once('st-hasp', () => S(s => { pill(s, -0.012, 0.268, 0.050, 0.046); const o = new THREE.Path(); o.absarc(0.222, 0, 0.0265, 0, Math.PI * 2, true); s.holes.push(o); }, 0.016, 0.007)), ms); h.position.set(-0.128, 0, 0.046); h.castShadow = true; const gem = new THREE.Mesh(once('st-gem', () => { const d = new THREE.SphereGeometry(0.030, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); d.rotateX(Math.PI / 2).scale(1.55, 1, 0.42); return d; }), this.mg = patch(new THREE.MeshStandardMaterial({ color: '#17a679', emissive: MINT, emissiveIntensity: 0.5, roughness: 0.12 }), { rim: 0.1 })); gem.position.set(0.100, 0, 0.024); h.add(gem); c.add(h); this.add(this.ring, c); this.mats = [m, ms, this.mg]; this.set(0); let t0 = -1;
    this.ring.onBeforeRender = () => { const t = uniforms.uTime.value, d = t0 < 0 ? 0 : Math.min(0.1, t - t0); t0 = t; if (d <= 0) return; const w = this.flow.value, shut = this.shut > 0.5; this.age += d; const e = Math.exp(-this.age * 1.5); w.x = (w.x + d * (0.09 + 1.1 * e)) % 1; w.y = shut ? 0.42 + 1.5 * e : 0; w.z = shut ? 0.55 * Math.exp(-this.age * 2.6) : 0.10; };
  }
  /** 0 = open, 1 = the ring is complete (it grows from the back towards the clasp) */
  set(k) { this.u.value = clamp(k); this.ring.visible = k > 0.002; return this; }
  /** the clasp comes and its hasp drops: 1 = closed */
  clip(k) { const c = this.clasp; c.visible = k > 0.01; c.scale.setScalar(Math.max(0.001, k > 1 ? k : 1 - (1 - Math.min(1, k * 2.2)) ** 2) * this.R); this.hasp.rotation.y = -1.9 * clamp(1 - k) ** 1.3; if (k > 0.8 && !(this.shut > 0.5)) { this.age = 0; this.shut = 1; } else if (k < 0.5) this.shut = 0; this.mg.emissiveIntensity = 0.12 + 0.75 * clamp(k * 2 - 1); return this; }
  /** 0 = there, 1 = gone */
  fade(k) { for (const m of this.mats) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = 1 - clamp(k); } this.visible = k < 0.995; return this; }
  dispose() { for (const m of this.mats) m.dispose(); }
}
/** several shapes in one, for one drawing */
export function join(L) { const P = [], O = []; for (const g of L) { const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); O.push(...q.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); return g; }
