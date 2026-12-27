// Birds, dolphins and butterflies: their bodies, feather by feather. Colours lie in the points ; aL.x says how far from the body a point of a wing is, the shader does the rest.
import * as THREE from 'three';
import { patch } from './core/env.js';
import { Sprig } from './world_flora.js';
import { lerp, smooth } from './core/noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
/** a smooth skin f(i, j) with nu x nv cells ; col(p, n) ; flex(p) ; out: a point inside */
function skin(S, nu, nv, f, col, flex = () => 0, inside = null, wrap = false) {
  const P = [], M = [], at = (i, j) => P[i * (nv + 1) + j], a = V(), b = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(f(i / nu, j / nv)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { a.subVectors(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j)); b.subVectors(at(i, j < nv ? j + 1 : wrap ? 1 : j), at(i, j ? j - 1 : wrap ? nv - 1 : 0)); const n = V().crossVectors(a, b); if (n.lengthSq() < 1e-14) n.set(0, 1, 0); n.normalize(); if (inside && n.dot(a.subVectors(at(i, j), inside(at(i, j)))) < 0) n.negate(); else if (!inside && n.y < 0) n.negate(); M.push(n); }
  const c = P.map((p, i) => C('#fff').copy(col(p, M[i]))), w = P.map(flex); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; for (const k of [q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2]) S.v(P[k], M[k], c[k], w[k]); }
}
/** one feather from a to b, w wide, pointed at the end */
function feather(S, a, b, w, side, c0, c1, tip, up = 0.0, blunt = 0.12) { const d = V().subVectors(b, a), s = side.clone().multiplyScalar(w), n = V(0, 1, 0), q = [[0, 0.55], [0.35, 1], [0.86, 0.94], [1, blunt]], p = q.map(([t, k]) => [a.clone().addScaledVector(d, t).addScaledVector(s, k * 0.5).setY(a.y + (b.y - a.y) * t + up * t * t), a.clone().addScaledVector(d, t).addScaledVector(s, -k * 0.5).setY(a.y + (b.y - a.y) * t + up * t * t - 0.006)]), c = t => t > 0.86 ? tip : C('#fff').copy(c0).lerp(c1, smooth(0.1, 0.7, t)); for (let i = 0; i < 3; i++) for (const [k, e] of [[i, 0], [i + 1, 0], [i, 1], [i, 1], [i + 1, 0], [i + 1, 1]]) S.v(p[k][e], n, e ? c(q[k][0]).clone().multiplyScalar(0.86) : c(q[k][0]), Math.abs(p[k][e].x)); }

/** gull or swallow. Length and span in metres, nose towards +z */
export function birdGeo(kind = 'gull') {
  const g = kind === 'gull', S = new Sprig(71), K = g ? { back: C('#a9b3bf'), belly: C('#f7f6f2'), mid: C('#8e99a7'), dark: C('#23262b'), tip: C('#f2f1ec'), bill: '#d9a03e' } : { back: C('#22304a'), belly: C('#ecdcc6'), mid: C('#1b2438'), dark: C('#141a28'), tip: C('#141a28'), bill: '#1c1f26' };
  const R = g ? [[-0.52, 0.012, 0.02], [-0.40, 0.055, 0.02], [-0.22, 0.098, 0.005], [-0.02, 0.122, 0], [0.16, 0.112, 0.012], [0.29, 0.080, 0.038], [0.37, 0.070, 0.058], [0.45, 0.066, 0.066], [0.515, 0.042, 0.062], [0.55, 0.018, 0.055]] : [[-0.30, 0.012, 0.01], [-0.2, 0.045, 0.005], [-0.05, 0.072, 0], [0.09, 0.070, 0.004], [0.17, 0.056, 0.014], [0.24, 0.052, 0.02], [0.285, 0.030, 0.018], [0.31, 0.010, 0.014]], cv = new THREE.CatmullRomCurve3(R.map(q => V(q[1], q[2], q[0])));
  const line = q => V(0, 0.01, q.z), throat = C('#9c4a34'); skin(S, 16, 10, (u, v) => { const q = cv.getPoint(u), a = v * TAU; return V(Math.cos(a) * q.x, q.y + Math.sin(a) * q.x * 0.9, q.z); }, (p, n) => { const k = smooth(-0.15, 0.35, n.y); if (g) return C('#fff').copy(K.belly).lerp(K.back, k * smooth(0.27, 0.16, p.z) * smooth(-0.40, -0.28, p.z)); return C('#fff').copy(K.belly).lerp(throat, smooth(0.16, 0.22, p.z)).lerp(K.back, k); }, () => 0, line, true);
  const hz = g ? 0.55 : 0.305, hy = g ? 0.055 : 0.013; S.add(new THREE.ConeGeometry(g ? 0.020 : 0.010, g ? 0.14 : 0.045, 8).rotateX(Math.PI / 2).scale(0.8, 1.15, 1), K.bill, new THREE.Matrix4().makeTranslation(0, hy, hz + (g ? 0.05 : 0.018))); for (const s of [-1, 1]) S.add(new THREE.SphereGeometry(g ? 0.0125 : 0.008, 8, 6), '#15171b', new THREE.Matrix4().makeTranslation(s * (g ? 0.056 : 0.044), g ? 0.082 : 0.03, g ? 0.462 : 0.245));
  if (g) for (let i = -3; i <= 3; i++) feather(S, V(i * 0.012, 0.022 - Math.abs(i) * 0.002, -0.38), V(i * 0.062, 0.015, -0.70 + Math.abs(i) * 0.012), 0.075, V(1, 0, 0), K.belly, K.belly, K.tip); else for (let i = -3; i <= 3; i++) feather(S, V(i * 0.008, 0.012, -0.2), V(i * 0.045, 0.012, -0.34 - Math.abs(i) * Math.abs(i) * 0.028), 0.030, V(1, 0, 0), K.back, K.mid, K.tip);
  // the arm: a cambered surface from the shoulder to the wrist ; then the hand: long feathers that open like fingers
  const W = g ? { sh: 0.05, wr: 0.70, z0: 0.20, zw: 0.34, ch: 0.20, tip: 1.36, tz: -0.12, n: 8, sec: 10, fl: 0.19 } : { sh: 0.035, wr: 0.22, z0: 0.10, zw: 0.15, ch: 0.075, tip: 0.60, tz: -0.20, n: 7, sec: 6, fl: 0.09 };
  for (const s of [-1, 1]) {
    const lead = u => W.z0 + (W.zw - W.z0) * Math.sin(u * Math.PI * 0.5), y0 = (u, v) => 0.045 + 0.030 * Math.sin(Math.PI * Math.min(1, v * 1.25)) * (g ? 1 : 0.5) + 0.02 * Math.sin(u * Math.PI);
    for (const dn of [0, 1]) skin(S, 8, 4, (u, v) => V(s * lerp(W.sh, W.wr, u), y0(u, v) * (dn ? 0.86 : 1) - (dn ? 0.012 * Math.sin(v * Math.PI) : 0), lead(u) - v * W.ch * (1 - 0.12 * u)), p => dn ? (g ? C('#e6e6e2') : C('#8d8272')) : C('#fff').copy(K.back).lerp(K.mid, 0.4 * Math.abs(Math.sin(p.x * 40))), p => Math.abs(p.x));
    for (let i = 0; i < W.sec; i++) { const u = (i + 0.5) / W.sec, x = lerp(W.sh, W.wr, u), z = lead(u) - W.ch * 0.72; feather(S, V(s * x, 0.052 - i * 0.0006, z), V(s * (x + 0.02), 0.030, z - W.fl * (1.15 - 0.2 * u)), (W.wr - W.sh) / W.sec * 1.5, V(1, 0, 0), K.back, K.mid, g ? K.belly : K.tip, 0, 0.72); }
    for (let i = 0; i < W.n; i++) { const t = i / (W.n - 1), a = lerp(1.42, 0.30, Math.pow(t, 0.75)), len = lerp(g ? 0.34 : 0.17, W.tip - W.wr, Math.pow(t, 0.6)) * (g ? 1 : 1.12), x = W.wr - (1 - t) * (g ? 0.06 : 0.03), z = W.zw - 0.03 - (1 - t) * W.ch * 0.55, b = V(s * (x + Math.cos(a) * len), 0.045, z - Math.sin(a) * len), d = V(b.x - s * x, 0, b.z - z).normalize(); feather(S, V(s * x, 0.055 + t * 0.006, z), b, g ? 0.082 : 0.036, V(-d.z, 0, d.x), K.back, i > 2 ? K.dark : K.mid, g && i > 4 ? K.dark : K.tip, g ? 0.04 * t : 0.01); }
  } return S.build();
}

/** a common dolphin, three metres and a half: a dark back, a pale flank, a white belly, a curved fin */
export function dolphinGeo() {
  const S = new Sprig(75), R = [[1.78, 0.015, 0.012, -0.085], [1.70, 0.050, 0.036, -0.082], [1.52, 0.062, 0.046, -0.075], [1.40, 0.082, 0.070, -0.060], [1.33, 0.140, 0.140, -0.015], [1.20, 0.205, 0.210, 0.015], [0.95, 0.275, 0.290, 0.015], [0.55, 0.345, 0.370, 0.0], [0.05, 0.350, 0.385, 0.0], [-0.45, 0.270, 0.310, 0.015], [-0.95, 0.150, 0.190, 0.04], [-1.35, 0.062, 0.105, 0.055], [-1.62, 0.036, 0.060, 0.055], [-1.72, 0.012, 0.018, 0.055]], a0 = new THREE.CatmullRomCurve3(R.map(q => V(q[1], q[2], q[0])), false, 'centripetal'), a1 = new THREE.CatmullRomCurve3(R.map(q => V(q[3], 0, q[0])), false, 'centripetal'), back = C('#34414c'), side = C('#8d9aa1'), belly = C('#e9e7e0'), sand = C('#b8a98a'), c = C('#fff');
  skin(S, 34, 18, (u, v) => { const q = a0.getPoint(u), y = a1.getPoint(u).x, a = v * TAU, e = Math.sin(a); return V(Math.cos(a) * q.x, y + e * q.y * (e < 0 ? 0.92 : 1), q.z); }, (p, n) => { const w = p.y + 0.10 * Math.cos(p.z * 2.4 - 0.4) - 0.02; return c.copy(belly).lerp(p.z > 0.1 ? sand : side, smooth(-0.20, -0.08, w)).lerp(back, smooth(0.03, 0.12, w)).lerp(back, smooth(1.36, 1.5, p.z) * smooth(-0.2, 0.3, n.y)); }, () => 0, p => V(0, 0.02, p.z), true);
  const fin = (f, col = back) => { for (const s of [1, -1]) skin(S, 8, 6, (u, v) => { const [p, w, n] = f(u), th = 0.035 * (1 - u * 0.85) * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.6)), 0.8); return p.clone().addScaledVector(V(0, 0, -1), v * w).addScaledVector(n, s * th); }, () => col, () => 0, p => { const [q, , n] = f(0.5); return p.clone().addScaledVector(n, -s).sub(q.clone().multiplyScalar(0)); }); };
  fin(u => [V(0, 0.33 + u * 0.36, 0.22 - 0.42 * Math.pow(u, 0.75)), lerp(0.46, 0.05, Math.pow(u, 0.8)), V(1, 0, 0)]); for (const s of [-1, 1]) { fin(u => [V(s * (0.24 + u * 0.42), -0.17 - u * 0.26, 0.74 - u * 0.36), lerp(0.24, 0.04, u), V(s * 0.5, 0.85, 0)]); fin(u => [V(s * u * 0.52, 0.055 + 0.015 * u, -1.52 - 0.30 * Math.pow(u, 1.3)), lerp(0.34, 0.04, Math.pow(u, 0.7)), V(0, 1, 0)]); S.add(new THREE.SphereGeometry(0.018, 8, 6), '#0f1215', new THREE.Matrix4().makeTranslation(s * 0.196, 0.02, 1.20)); } return S.build();
}

/** a butterfly: four wings of coloured dust, a dark edge, pale spots. aL.x: how far from the body */
export function butterflyGeo() {
  const S = new Sprig(79), dark = C('#2a2018'), c = C('#fff'), warm = [C('#d9772f'), C('#eeb15a')], wing = (s, P, hz) => { const n = 14, m = 5, E = new THREE.CatmullRomCurve3(P.map(([x, z]) => V(s * x, 0, z)), true); skin(S, n, m, (u, v) => V(s * 0.012, 0.002, hz).lerp(E.getPointAt(u % 1), v), p => { const k = Math.hypot(p.x, p.z - hz), vein = Math.abs(Math.sin(Math.atan2(p.z - hz, Math.abs(p.x)) * 7)); return c.copy(warm[0]).lerp(warm[1], smooth(0.02, 0.10, k)).lerp(dark, Math.max(smooth(0.115, 0.15, k), vein < 0.3 ? 0.5 : 0)); }, p => Math.abs(p.x)); };
  for (const s of [-1, 1]) { wing(s, [[0.01, 0.03], [0.09, 0.14], [0.17, 0.145], [0.165, 0.07], [0.10, 0.0], [0.02, 0.0]], 0.02); wing(s, [[0.01, 0.0], [0.09, 0.005], [0.135, -0.05], [0.105, -0.125], [0.05, -0.12], [0.01, -0.04]], -0.01); S.limb([V(s * 0.004, 0.012, 0.075), V(s * 0.02, 0.03, 0.115), V(s * 0.035, 0.035, 0.14)], 0.0016, 0.0022, '#2a2018', 4, 0); }
  S.add(new THREE.SphereGeometry(0.012, 8, 10).scale(0.9, 0.9, 6), '#2f261c'); S.add(new THREE.SphereGeometry(0.013, 8, 6), '#241c14', new THREE.Matrix4().makeTranslation(0, 0.002, 0.075)); return S.build();
}

/** wings that beat, each bird at its own pace, with long glides between. rate: beats ; glide: -1 never .. 1 nearly always ; near: it shrinks when it would fill the screen ; lift: how high the wings go */
export function flyMat({ key, rate = 5, glide = 0.3, near = [3.6, 8.5], lift = 0.62 }) {
  const f = x => x.toFixed(3), m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0, key: 'fly-' + key, extraVert: `{ float idn = 0.0;
      #ifdef USE_INSTANCING
        idn = float(gl_InstanceID);
      #endif
      float bt = uTimeV*(${f(rate)} + mod(idn, 5.0)*${f(rate * 0.11)}) + idn*1.7, beat = smoothstep(${f(glide - 0.35)}, ${f(glide + 0.35)}, sin(uTimeV*0.55 + idn*0.9)), x = aL.x, tip = max(x - 0.5, 0.0), an = sin(bt)*beat*${f(lift)} + 0.10, lag = sin(bt - 0.9)*beat*0.55 - 0.14;
      transformed.y += sin(an)*x + tip*lag; transformed.x *= mix(1.0, cos(an), step(0.02, x)); transformed.z -= tip*max(0.0, -cos(bt))*beat*0.22;
      #ifdef USE_INSTANCING
        transformed *= smoothstep(${f(near[0])}, ${f(near[1])}, distance(cameraPosition, (modelMatrix*vec4(instanceMatrix[3].xyz, 1.0)).xyz));
      #endif
    }`, extraFrag: 'outgoingLight += diffuseColor.rgb*uKeyCol*clamp(-dot(sysN, uKeyDir), 0.0, 1.0)*0.12;' }), b = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { b.call(m, s, r); s.vertexShader = 'attribute vec2 aL;\n' + s.vertexShader; }; return m;
}
