// Fur, wool and feathers. The skin of an animal is drawn several times, each time a little further out, and only the strands are kept: near the eye
// one sees hair standing up against the light, far away one plain skin is enough. One draw call for all the animals of a kind, whatever their number.
//   const B = new Body(); B.add(form, { c: colour, hair: (x, y, z, nx, ny, nz) => [cx, cy, cz, length], w: (x, y, z) => [head, limb, own colour, shine] });
//   const m = pelt(B.build(), coat({ key, strand, paint, pose }), [matrix, ...], { layers: [2, 5, 9], near: 10 });
import * as THREE from 'three';
import { patch } from './core/env.js';
import { sculpt } from './core/sculpt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, { max, min } = Math;
/** a limb, a blade, a beak, a fin: rings of two radii along a line. P: [x, y, z, ra, rb]; wide: where the first radius points; ends closed */
export function tube(P, { wide = [1, 0, 0], sides = 8, steps = 3 } = {}) {
  const C = new THREE.CatmullRomCurve3(P.map(p => V(p[0], p[1], p[2])), false, 'centripetal'), n = (P.length - 1) * steps, pos = [], idx = [], t = V(), u = V(), v = V(), c = V(), W = V(...wide);
  for (let i = 0; i <= n; i++) { const q = i / n * (P.length - 1), k = min(P.length - 2, Math.floor(q)), f = q - k, e = f * f * (3 - 2 * f) * 0.5 + f * 0.5, ra = P[k][3] + (P[k + 1][3] - P[k][3]) * e, b0 = P[k][4] ?? P[k][3], b1 = P[k + 1][4] ?? P[k + 1][3], rb = b0 + (b1 - b0) * e; C.getPoint(i / n, c); C.getTangent(i / n, t); u.copy(W).addScaledVector(t, -W.dot(t)).normalize(); v.crossVectors(t, u);
    for (let j = 0; j < sides; j++) { const a = j / sides * TAU, x = Math.cos(a) * ra, y = Math.sin(a) * rb; pos.push(c.x + u.x * x + v.x * y, c.y + u.y * x + v.y * y, c.z + u.z * x + v.z * y); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  for (const e of [0, 1]) { C.getPoint(e, c); const k = pos.length / 3, o = e * n * sides; pos.push(c.x, c.y, c.z); for (let j = 0; j < sides; j++) { const a = o + j, b = o + (j + 1) % sides; if (e) idx.push(k, a, b); else idx.push(k, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** the same volumes as in sculpt.js, told with plain square roots: forms made of many of them take a third of the time */
export const egg = (cx, cy, cz, a, b, c) => { const A = 1 / a, B = 1 / b, C = 1 / c, m = -min(a, b, c); return (x, y, z) => { x = (x - cx) * A; y = (y - cy) * B; z = (z - cz) * C; const q = x * x + y * y + z * z; if (q < 1e-9) return m; const p = Math.sqrt(q); x *= A; y *= B; z *= C; return p * (p - 1) / Math.sqrt(x * x + y * y + z * z); }; };
export const orb = (cx, cy, cz, r) => (x, y, z) => { x -= cx; y -= cy; z -= cz; return Math.sqrt(x * x + y * y + z * z) - r; };
/** volumes that melt together over k ; same as melt(), without a list to walk through */
export const blend = (k, f, ...g) => { const w = 0.25 / k; for (const q of g) { const a = f; f = (x, y, z) => { const d = a(x, y, z), v = q(x, y, z), h = k - (d > v ? d - v : v - d); return (d < v ? d : v) - (h > 0 ? h * h * w : 0); }; } return f; };
/** a form that is the same on both sides, sculpted once: half the time */
export function twinned(f, { min: [, y0, z0], max, cell, loose }) {
  const g = sculpt(f, { min: [-cell / 2, y0, z0], max, cell, loose }), P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = P.length / 3, p = new Float32Array(n * 6), m = new Float32Array(n * 6), x = new Uint32Array(I.length * 2);
  for (let i = 0; i < n; i++) { const a = i * 3, b = (n + i) * 3; if (P[a] < cell * 0.45) { P[a] = 0; const l = Math.hypot(N[a + 1], N[a + 2]) || 1; N[a] = 0; N[a + 1] /= l; N[a + 2] /= l; } for (let k = 0; k < 3; k++) { p[a + k] = P[a + k]; m[a + k] = N[a + k]; p[b + k] = k ? P[a + k] : -P[a]; m[b + k] = k ? N[a + k] : -N[a]; } }
  for (let i = 0; i < I.length; i += 3) { x.set([I[i], I[i + 1], I[i + 2]], i); x.set([I[i] + n, I[i + 2] + n, I[i + 1] + n], I.length + i); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(m, 3)); o.setIndex(new THREE.BufferAttribute(x, 1)); return o;
}
/** a grid f(i, j) of points, smooth, i along, j across ; ring: closed across. Seen from the side where j, i and the eye make a right hand */
export function sheet(nu, nv, f, ring = false) {
  const pos = [], idx = [], m = ring ? nv : nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j < m; j++) pos.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * m + j, b = i * m + (j + 1) % (ring ? nv : nv + 2); idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const NONE = () => [0, 0, 0, 0], tint = new Map(), col = c => typeof c === 'string' ? tint.get(c) || (tint.set(c, new THREE.Color(c)), tint.get(c)) : c;
/** parts of an animal in one mesh, each point with its colour, its hair and what makes it move */
export class Body {
  constructor() { this.p = []; this.n = []; this.c = []; this.h = []; this.w = []; this.i = []; }
  add(g, { c = '#ffffff', hair = NONE, w = NONE, m = null } = {}) {
    if (m) g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3, H = typeof hair === 'function' ? hair : () => hair, W = typeof w === 'function' ? w : () => w;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), d = N.getZ(i), k = col(typeof c === 'function' ? c(x, y, z, a, b, d) : c); this.p.push(x, y, z); this.n.push(a, b, d); this.c.push(k.r, k.g, k.b);
      const q = H(x, y, z, a, b, d), s = q[0] * a + q[1] * b + q[2] * d; this.h.push(q[0] - a * s, q[1] - b * s, q[2] - d * s, q[3]); this.w.push(...W(x, y, z)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(g.index.getX(i) + o); else for (let i = 0; i < P.count; i++) this.i.push(i + o); return this;
  }
  build() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aH', this.h, 4], ['aW', this.w, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** declarations for the vertex shader of any material made with patch() */
export const declare = (m, vertex) => { const b = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { b.call(m, s, r); s.vertexShader = vertex + '\n' + s.vertexShader; }; return m; };
export const TURNS = `vec3 rotX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c); } vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c + p.z*s, p.y, p.z*c - p.x*s); } vec3 rotZ(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x*c - p.y*s, p.x*s + p.y*c, p.z); }`;
export const RGB = 'vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }';
const HASH3 = 'vec3 sHash(vec3 c){ vec3 p = fract(c*vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }';
const HAIR = {
  // straight strands lying along the body: fur, down
  fur: `float d = length(f - (r - 0.5)*0.42), tall = 0.45 + 0.55*r.x; if (h > 0.001 && (h > tall || d > mix(0.62*(1.0 - 0.75*h/tall), 0.80*(1.0 - h*0.75), far))) discard; tone = mix(0.74 + 0.52*r.y, 1.0, far*0.8);`,
  // small feathers in rows, each one paler at its edge
  down: `float d = length((f - (r - 0.5)*0.24)*vec3(1.0, 0.8, 1.0)), tall = 0.55 + 0.45*r.x; if (h > 0.001 && (h > tall || d > mix(0.66 - 0.30*h, 0.86 - h*0.5, far))) discard; tone = mix(0.80 + 0.16*r.y + 0.36*d, 1.0, far);`,
  // locks of wool, each one rolled up on itself
  wool: `float d = length(f - (r - 0.5)*0.30), dome = clamp(1.0 - d*d*1.9, 0.0, 1.0), a = h*7.0 + r.x*6.28; vec3 q2 = q*3.9 + 0.85*vec3(sin(a), cos(a), sin(a + 2.0 + r.y*4.0)), c2 = floor(q2), r2 = sHash(c2 + 7.0); float d2 = length(q2 - c2 - 0.5 - (r2 - 0.5)*0.3), fine = smoothstep(0.45, 1.3, length(fwidth(q))*3.9); if (h > 0.001 && (h > (0.42 + 0.58*dome)*(0.62 + 0.38*r2.x) || d2 > mix(0.74 - 0.30*h, 0.95 - h*0.45, fine))) discard; tone = mix(mix(0.62, 1.06, dome)*mix(0.80 + 0.36*r2.y, 1.0, fine), 0.96, far); jr = mix(r2, vec3(0.5), 0.3);`,
};
/** strand: how many strands in one unit along x, y, z ; paint: GLSL that may change col, knowing p (place on the animal), n and part ; pose: GLSL that moves transformed and nn, knowing aW, who and T ; gloss: how much hair shines */
export function coat({ key, kind = 'fur', strand = [120, 60, 120], paint = '', pose = '', gloss = 0.25, root = 0.40, uni = {}, side = THREE.FrontSide }) {
  const U = { uCoat: { value: new THREE.Vector4(1, 1, gloss, root) }, uStrand: { value: V(...strand) }, ...uni }, m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side }), { rim: 0.05, key: 'coat-' + key, uni: U,
    pars: `varying vec3 vBase, vComb; varying vec4 vHair; uniform vec4 uCoat; uniform vec3 uStrand; ${HASH3} ${RGB}`,
    extraVert: `{ float idn = 0.0; #ifdef USE_INSTANCING
          idn = float(gl_InstanceID);
        #endif
        float layer = floor(idn/uCoat.x), who = idn - layer*uCoat.x, T = uTimeV, k = uCoat.y > 1.5 ? layer/(uCoat.y - 1.0) : 0.4; vec3 nn = normal, lie = aH.xyz; float len = aH.w;
        vBase = position; ${pose.includes('//grow') ? pose.split('//grow')[0] : ''} transformed += (nn*k + lie*k*k)*len; ${pose.includes('//grow') ? pose.split('//grow')[1] : pose}
        vHair = vec4(uCoat.y > 1.5 ? k : 0.0, len, aW.w, aW.z); vComb = normalize(mat3(sysM)*(nn*(1.0 - k) + lie*(0.4 + k) + 1e-4)); vNormal = normalize(mat3(viewMatrix)*mat3(sysM)*nn); }`.replace('float idn = 0.0; #ifdef', 'float idn = 0.0;\n#ifdef'),
    surf: `float h = vHair.x, len = vHair.y, shine = vHair.z, part = vHair.w; if (len < 0.0006 && h > 0.001) discard; vec3 col = diffuseColor.rgb, p = vBase, n = vON; float hr = 0.0;
      { ${paint} }
      if (len > 0.0006) { vec3 q = p*uStrand; q += 0.8*sin(q.yzx*0.37 + 1.7) + 0.30*sin(q.zxy*1.27); vec3 c = floor(q), f = q - c - 0.5, r = sHash(c); float far = smoothstep(0.45, 1.3, length(fwidth(q))), tone = 1.0, s = uCoat.y > 1.5 ? h : 0.62; vec3 jr = r; ${HAIR[kind]} hr = s; col *= tone*mix(uCoat.w, 1.08, s); sysN = normalize(sysN + (jr - 0.5)*0.55*(1.0 - far)); }
      diffuseColor.rgb = col; roughnessFactor = 1.0 - 0.85*shine;`,
    extraFrag: `if (vHair.y > 0.0006) { float ed = 1.0 - abs(dot(sysN, sysV)); ed *= ed; outgoingLight += diffuseColor.rgb*uKeyCol*sysSh*ed*(0.05 + 0.42*max(dot(sysV, uKeyDir), 0.0)); vec3 hv = normalize(uKeyDir - sysV); float th = dot(normalize(vComb), hv); outgoingLight += diffuseColor.rgb*uKeyCol*sysSh*pow(sqrt(max(1.0 - th*th, 0.0)), 40.0)*uCoat.z*(0.3 + 0.7*vHair.x)*clamp(dot(sysN, uKeyDir) + 0.25, 0.0, 1.0); }` });
  m.userData.coat = U.uCoat.value; return declare(m, `attribute vec4 aH, aW; varying vec3 vBase, vComb; varying vec4 vHair; uniform vec4 uCoat; ${Object.keys(uni).map(k => `uniform ${uni[k].glsl || 'float'} ${k}${uni[k].n ? `[${uni[k].n}]` : ''};`).join(' ')} ${TURNS}`);
}
const eye = V(), spot = V();
/** animals of one kind. layers: how many skins on low, medium, high when seen closer than `near` metres */
export function pelt(geo, mat, places, { layers = [3, 6, 10], near = 9, level = 2, name = 'animal', cast = true } = {}) {
  const n = places.length, L = layers[level], m = new THREE.InstancedMesh(geo, mat, n * L), U = mat.userData.coat; U.x = n; for (let l = 0; l < L; l++) places.forEach((M, i) => m.setMatrixAt(l * n + i, M));
  m.castShadow = cast; m.receiveShadow = true; m.name = name; m.userData.live = true; m.userData.layers = L; m.computeBoundingSphere(); const mid = m.boundingSphere.center.clone(), rad = m.boundingSphere.radius; m.boundingSphere.radius *= 1.15;
  const thin = k => { m.count = n * k; U.y = k; }; m.onBeforeRender = (r, s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); const d = max(0, eye.distanceTo(spot.copy(mid).applyMatrix4(m.matrixWorld)) - rad) * (cam.fov || 40) / 46; thin(d < near ? L : d < near * 2 ? Math.ceil(L * 0.6) : d < near * 3.6 ? max(2, Math.ceil(L * 0.35)) : 1); }; m.onBeforeShadow = () => { m.count = n; }; m.onAfterRender = () => { m.count = n; }; thin(1); m.count = n; return m;
}
