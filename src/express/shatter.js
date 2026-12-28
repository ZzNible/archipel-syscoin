// How the cheater's chains end: a brick of cast glass that breaks along real cracks into thick plates and fine splinters, and forged links that let go. Everything has a weight, meets the ground and comes to rest.
import { THREE } from '../core/kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from '../core/env.js';
import { clamp } from '../core/noise.js';
import { once, rnd } from '../core/stage_base.js';
import { tier } from '../core/stage_glass.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WALL = 0.80, G = 15, UP = V(0, 1, 0), MAXP = 48; // the hollow is 0.8 of the block: walls of a tenth
/** the part of a convex polygon that is closer to a than to b */
const halve = (P, a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], d = p => (p[0] - mx) * nx + (p[1] - my) * ny, out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = d(p), v = d(q); if (u <= 0) out.push(p); if ((u < 0) !== (v < 0) && u !== v) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return out; };
/**
 * A block of one metre, broken: six walls, each in a few plates whose sides follow the cracks, plus splinters. Fitted together it is exactly the block.
 * aI = which plate (-1 = a splinter, which flies by itself), aE = 1 on a fresh break, aC = the middle of the plate, or the throw of the splinter
 */
const broken = n => once('xp-broken' + n, () => {
  const P = [], N = [], I = [], E = [], C = [], pieces = []; let seed = 5; const R = () => rnd(seed++ * 1.37), a_ = V(), b_ = V(), n_ = V();
  const tri = (a, b, c, i, e, m, out) => { n_.crossVectors(a_.subVectors(b, a), b_.subVectors(c, a)); if (n_.lengthSq() < 1e-10) return; n_.normalize(); const L = n_.dot(out) < 0 ? [a, c, b] : [a, b, c]; if (n_.dot(out) < 0) n_.negate(); for (const v of L) { P.push(v.x, v.y, v.z); N.push(n_.x, n_.y, n_.z); I.push(i); E.push(e); C.push(m.x, m.y, m.z); } };
  for (let f = 0; f < 6; f++) {
    const ax = f >> 1, s = f % 2 ? -1 : 1, on = (x, y, d) => { const q = [0, 0, 0]; q[ax] = s * d; q[(ax + 1) % 3] = x; q[(ax + 2) % 3] = y; return V(...q); }, hx = (R() - 0.5) * 0.5, hy = (R() - 0.5) * 0.5;
    const S = Array.from({ length: n }, (_, i) => { const g = (i + R() * 0.7) / n * 6.283, r = i % 2 ? 0.30 + 0.30 * R() : 0.04 + 0.15 * R(); return [clamp(hx + Math.cos(g) * r * 1.3, -0.46, 0.46), clamp(hy + Math.sin(g) * r * 1.3, -0.46, 0.46)]; });
    S.forEach((c, i) => {
      let Q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]; S.forEach((o, j) => { if (j !== i && Q.length) Q = halve(Q, c, o); }); Q = Q.filter((p, k) => { const q = Q[(k + 1) % Q.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.012; }); if (Q.length < 3) return;
      const m = Q.reduce((a, p) => [a[0] + p[0] / Q.length, a[1] + p[1] / Q.length], [0, 0]), id = pieces.length, mid = on(m[0] * 0.9, m[1] * 0.9, 0.45), k = 0.022, inset = p => { const d = Math.hypot(p[0] - m[0], p[1] - m[1]) || 1, t = Math.max(0.3, 1 - k / d); return [m[0] + (p[0] - m[0]) * t, m[1] + (p[1] - m[1]) * t]; }, tilt = 0.86 + 0.12 * R();
      const o = Q.map(p => { const q = inset(p); return on(q[0], q[1], 0.5); }), r = Q.map(p => on(p[0], p[1], 0.5 - k * 0.7)), q = Q.map(p => on((m[0] + (p[0] - m[0]) * tilt) * WALL, (m[1] + (p[1] - m[1]) * tilt) * WALL, WALL / 2)), out = on(0, 0, 1), L = Q.length; pieces.push({ m: mid, n: out, r: Math.max(...Q.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) });
      for (let j = 0; j < L; j++) { const h = (j + 1) % L, w = r[j].clone().add(r[h]).multiplyScalar(0.5).sub(mid); if (j > 1) { tri(o[0], o[j - 1], o[j], id, 0, mid, out); tri(q[0], q[j - 1], q[j], id, 0, mid, out.clone().negate()); } tri(o[j], o[h], r[h], id, 1, mid, w.clone().add(out)); tri(o[j], r[h], r[j], id, 1, mid, w.clone().add(out)); tri(r[j], r[h], q[h], id, 0.7, mid, w); tri(r[j], q[h], q[j], id, 0.7, mid, w); }
    });
  }
  for (let i = 0; i < n * 10; i++) { // splinters: long, thin, never two alike
    const g = R() * 6.283, y = R() * 2 - 1, h = Math.sqrt(1 - y * y), d = V(Math.cos(g) * h, y, Math.sin(g) * h), v = d.clone().multiplyScalar(0.5 + 2.7 * R() ** 2).add(V(0, 0.5, 0)), l = 0.022 + 0.085 * R() ** 2.4, w = l * (0.14 + 0.24 * R()), x = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), z = V().crossVectors(x, d).normalize(), y2 = V().crossVectors(z, x), T = [x.clone().multiplyScalar(l), x.clone().multiplyScalar(-l * 0.8).addScaledVector(y2, w), x.clone().multiplyScalar(-l * 0.7).addScaledVector(y2, -w * 0.7).addScaledVector(z, w), x.clone().multiplyScalar(-l * 0.6).addScaledVector(z, -w)];
    for (const [a, b, c, o] of [[0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2], [1, 3, 2, 0]]) tri(T[a], T[b], T[c], -1 - i, 0.7, v, T[a].clone().sub(T[o]));
  }
  const geo = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['aI', I, 1], ['aE', E, 1], ['aC', C, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); return { geo, pieces };
});
const TURN = /* glsl */`uniform vec4 uP[${MAXP}], uQ[${MAXP}]; uniform float uT, uS, uFloor; attribute float aI, aE; attribute vec3 aC;
vec3 spin_(vec3 v, vec4 q){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
vec3 fly_(vec3 p, inout vec3 n){ if (aI > -0.5) { int i = int(aI + 0.5); n = spin_(n, uQ[i]); return uP[i].xyz + spin_((p - aC)*uS, uQ[i])*uP[i].w; }
  float h = fract(sin(aI*12.9898)*43758.5453), a = uT*(7.0 + 11.0*h), c = cos(a), s = sin(a); vec3 k = normalize(vec3(h - 0.5, fract(h*7.0) - 0.5, fract(h*13.0) - 0.5) + 1e-3), d = (1.0 - exp(-1.5*uT))/1.5*aC*uS*1.9; float l = max(1.0 - uT/(0.55 + 0.9*fract(h*31.0)), 0.0);
  n = n*c + cross(k, n)*s + k*dot(k, n)*(1.0 - c); p = p*c + cross(k, p)*s + k*dot(k, p)*(1.0 - c); vec3 o = uP[${MAXP - 1}].xyz + normalize(aC)*uS*0.34 + d; o.y -= ${(G / 2).toFixed(1)}*uT*uT; o.y = max(o.y, uFloor + 0.01); return o + p*uS*sqrt(l); }`;
const GLASSY = () => new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...uniforms, uA: { value: null }, uC: { value: null }, uP: { value: null }, uQ: { value: null }, uT: { value: 0 }, uS: { value: 1 }, uFloor: { value: -9 }, uFade: { value: 0 }, uHot: { value: 0 } }, vertexShader: `${TURN} varying vec3 vN, vW, vP; varying float vE; void main(){ vec3 n = normal, p = fly_(position, n); vP = position; vE = aE; vN = normalize(mat3(modelMatrix)*n); vec4 w = modelMatrix*vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
  varying vec3 vN, vW, vP; varying float vE; uniform vec3 uKeyDir, uKeyCol, uBounce, uA, uC; uniform float uFade, uHot; uniform sampler2D tNoise;
  void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.0) n = -n; vec3 q_ = texture2D(tNoise, vP.xy*0.55 + vP.z*0.43).rgb; float a = q_.r, day = 1.0 - uNight, sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)); vec3 sc = uKeyCol/max(sun, 1e-3); n = normalize(n + (q_.rgb - 0.5)*mix(0.05, 0.55, vE)); // a break is never flat: it runs in shells
    float nv = clamp(-dot(n, v), 0.0, 1.0), dl = max(dot(n, uKeyDir), 0.0), thru = pow(max(dot(v, uKeyDir), 0.0), 3.0), lum = mix(0.55, 1.0, day); vec3 rf = reflect(v, n), t = refract(v, n, 0.68), back = t.y > 0.0 ? skyBase(t) : mix(skyBase(normalize(vec3(t.x, 0.03, t.z)))*0.6, uBounce*1.7, smoothstep(0.0, -0.4, t.y));
    back = mix(back, vec3(dot(back, vec3(0.3, 0.55, 0.15))), 0.45); float th = mix(0.85 + 0.55/(nv + 0.35), 2.1, vE); vec3 T = pow(max(uA*0.95, vec3(0.03)), vec3(th)); // the longer the way in the glass, the deeper its colour
    vec3 c = back*T*1.25 + uA*uA*(0.05 + 0.16*vE + 0.30*max(dot(-n, uKeyDir), 0.0)*(1.0 - vE) + thru*0.6)*lum; float g = max(dot(rf, uKeyDir), 0.0), fz = 0.05 + 0.85*pow(1.0 - nv, 4.0);
    vec3 m = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.02, rf.z)))*(rf.y > 0.0 ? 1.0 : 0.40); c = mix(c, m, fz*(1.0 - 0.45*vE)); float shell = smoothstep(0.44, 0.62, q_.g); c += (uC*0.55 + 0.45)*sc*vE*lum*(0.03 + 0.55*dl*dl + 0.9*shell*dl); c += sc*(pow(g, 260.0)*8.0 + pow(g, 30.0)*0.30)*lum + (uC*0.6 + 0.4)*uHot*(0.25 + 1.3*vE);
    float al = clamp(mix(0.66, 0.96, vE) + fz + pow(g, 60.0), 0.0, 1.0)*(1.0 - uFade); vec4 hz = sysHaze(v, distance(cameraPosition, vW), cameraPosition.y); c = mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)); gl_FragColor = vec4(min(c, vec3(9.0)), al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });

const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _w = V(), _n = V(), _i = new THREE.Quaternion();
/** one step of a body that falls: b = { p, v, q, w, r: its half size, n: the flat side it lies on } */
function fall(b, dt, floor) {
  b.v.y -= G * dt; b.v.multiplyScalar(Math.exp(-0.16 * dt)); b.p.addScaledVector(b.v, dt); const s = b.w.length(); if (s > 1e-4) b.q.premultiply(_q.setFromAxisAngle(_w.copy(b.w).divideScalar(s), s * dt)).normalize();
  const h = floor + b.r * 0.32; if (b.p.y < h) { b.p.y = h; if (b.v.y < 0) { const hit = -b.v.y; b.v.y = hit > 1.1 ? hit * (0.20 + 0.16 * b.k) : 0; b.v.x *= 0.62; b.v.z *= 0.62; b.w.multiplyScalar(0.55); b.low = true; if (hit > 2) b.hit = hit; } }
  if (b.low && b.n) { _n.copy(b.n).applyQuaternion(b.q); const t = _w.copy(UP).multiplyScalar(_n.y < 0 ? -1 : 1); _r.setFromUnitVectors(_n, t); b.q.premultiply(_i.identity().slerp(_r, 1 - Math.exp(-9 * dt))); } // it ends up flat
}
/** its shadow falls with it */
const shade = (mesh, u) => { const d = mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { for (const n of ['uP', 'uQ', 'uT', 'uS', 'uFloor']) sh.uniforms[n] = u[n]; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${TURN}`).replace('#include <begin_vertex>', 'vec3 nn_ = vec3(0.0, 1.0, 0.0), transformed = fly_(position, nn_);'); }; d.customProgramCacheKey = () => 'xp-broken'; };
/** the glass is made ready during the words before: nothing stands still when the first block breaks. It is drawn a few times, too small to be seen, and kept until the lesson ends */
export function warm(c, parent) {
  const m = GLASSY(), u = m.uniforms, mesh = new THREE.Mesh(broken([3, 5, 6][tier()]).geo, m); u.uA.value = new THREE.Color(1, 1, 1); u.uC.value = new THREE.Color(1, 1, 1); u.uP.value = Array.from({ length: MAXP }, () => new THREE.Vector4(0, 0, 0, 0)); u.uQ.value = Array.from({ length: MAXP }, () => new THREE.Vector4(0, 0, 0, 1)); u.uS.value = 0;
  mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.live = true; mesh.castShadow = tier() > 0; if (mesh.castShadow) shade(mesh, u); parent.add(mesh); let n = 0; const off = c.on(() => { if (++n > 5) { mesh.visible = false; off(); } }); c.offs.push(() => { mesh.removeFromParent(); m.dispose(); mesh.customDepthMaterial?.dispose(); });
}
/**
 * block b breaks where it stands. push = the way it is thrown (metres a second), from = where the blow came from (in the space of the parent), k = its force, floor = height of the ground, n = plates on each wall.
 * It leaves by itself. Resolves when nothing is left
 */
export function shatter(c, b, { push = V(), from = null, k = 1, floor = 0, plates, life = 1.7, hot = 1, rate = () => 1 } = {}) {
  const q = plates || [3, 5, 6][tier()], { geo, pieces } = broken(q), s = b.body.scale.x * b.scale.x, m = GLASSY(), u = m.uniforms, P = Array.from({ length: MAXP }, () => new THREE.Vector4(0, 0, 0, 0)), Q = Array.from({ length: MAXP }, () => new THREE.Vector4(0, 0, 0, 1)), mesh = new THREE.Mesh(geo, m), o = b.position.clone(), base = b.quaternion.clone(), seed = b.seed || 1;
  u.uA.value = b.u.uA.value.clone(); u.uC.value = b.u.uC.value.clone(); u.uP.value = P; u.uQ.value = Q; u.uS.value = s; u.uFloor.value = floor; P[MAXP - 1].set(o.x, o.y, o.z, 1); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.live = true; mesh.castShadow = tier() > 0;
  if (mesh.castShadow) shade(mesh, u);
  const at = from ? from.clone().sub(o).multiplyScalar(1 / s) : V(0, 0, 0.2), B = pieces.map((p, i) => { const e = j => rnd(seed + i * 3.7 + j * 11.3) - 0.5, d = p.m.clone().applyQuaternion(base), blow = d.clone().sub(at), l = blow.length(); blow.multiplyScalar(1 / (0.25 + l * l)); return { p: o.clone().addScaledVector(d, s), v: push.clone().multiplyScalar(0.7 + 0.6 * (e(1) + 0.5)).addScaledVector(blow, 1.5 * k * Math.sqrt(s)).addScaledVector(d, 1.7 * k * Math.sqrt(s)).add(V(e(2), e(3) + 0.35, e(4)).multiplyScalar(1.5 * k)), q: base.clone(), w: V(e(5), e(6), e(7)).multiplyScalar(11 * k / Math.sqrt(s)), r: p.r * s * 0.5, n: p.n, k: e(8) + 0.5 }; });
  const put = () => B.forEach((g, i) => { P[i].set(g.p.x, g.p.y, g.p.z, 1); Q[i].set(g.q.x, g.q.y, g.q.z, g.q.w); }); put(); b.visible = false; b.parent.add(mesh); let t = 0, rang = false;
  const free = () => { mesh.removeFromParent(); m.dispose(); mesh.customDepthMaterial?.dispose(); };
  return new Promise(done => { c.offs.push(free); const off = c.on(dt0 => { let dt = Math.min(0.05, dt0 * rate()); t += dt; for (const g of B) { fall(g, dt, floor); if (g.hit && !rang && g.p.y < floor + s) { rang = true; c.sfx('tick', { pitch: 9 }); } } put(); u.uT.value = t; u.uHot.value = hot * Math.exp(-t * 11); const f = clamp((t - life * 0.72) / (life * 0.28)); u.uFade.value = f * f * (3 - 2 * f); if (f > 0.4) mesh.castShadow = false; if (t >= life) { off(); free(); done(); } }); });
}
/** the links of a chain let go: each one keeps its place, then falls. cut(p) = 0..1 how hot the link at this place is. The mesh is the chain itself: nothing new to draw */
export function spill(c, L, { push = V(), at = null, floor = 0, k = 1, life = 1.5, rate = () => 1 } = {}) {
  L.updateMatrixWorld(); const n = L.count, m = new THREE.Matrix4(), A = L.lk.array, s = L.size, B = Array.from({ length: n }, (_, i) => { L.getMatrixAt(i, m); const p = V(), q = new THREE.Quaternion(), z = V(); m.decompose(p, q, z); const e = j => rnd(i * 5.1 + j * 7.7 + s) - 0.5, d = at ? p.distanceTo(at) : 9, near = Math.exp(-((d / s) ** 2) * 5), out = at ? p.clone().sub(at).normalize() : V(); return { p, q, z, v: push.clone().multiplyScalar(0.8 + 0.5 * e(1)).add(V(e(2), e(3) + 0.5, e(4)).multiplyScalar(2.2 * k)).addScaledVector(out, 2.6 * near * k), w: V(e(5), e(6), e(7)).multiplyScalar(18), r: 0.07 * s, k: 0.7, a: A[i * 4 + 3], h: near }; });
  L.lay = () => {}; let t = 0; return new Promise(done => { const off = c.on(dt0 => { const dt = Math.min(0.05, dt0 * rate()); t += dt; const f = clamp((t - life * 0.7) / (life * 0.3)); B.forEach((b, i) => { fall(b, dt, floor); L.setMatrixAt(i, m.compose(b.p, b.q, b.z)); const h = b.h * Math.exp(-t * 3.2) * 2.6; A[i * 4] = h; A[i * 4 + 1] = h * 0.42 * Math.exp(-t * 2); A[i * 4 + 2] = h * 0.12 * Math.exp(-t * 4); A[i * 4 + 3] = b.a * (1 - f); }); L.count = n; L.instanceMatrix.needsUpdate = L.lk.needsUpdate = true; if (t >= life) { off(); L.removeFromParent(); L.dispose(); done(); } }); });
}
/** sparks of steel and a breath of dust, where something hard has been struck. p = a place of the stage, s = the size of what was struck */
export function sparks(c, p, s, n = 16, cool = null) { const w = c.stage.localToWorld(p.clone()), F = c.app.fx; F.burst(w, cool || ['#fff1d8', '#ffc37a', '#ff9a4a'], n, { speed: s * 3.4, size: s * 0.10, life: 0.55, grav: -9, up: 1.2 }); F.burst(w, ['#ffffff', cool ? cool[1] : '#ffe2d0'], n >> 1, { speed: s * 0.9, size: s * 0.34, life: 0.8, grav: -0.5, up: 0.2, k: 0.5 }); }
