// What the wonders share: where they stand, and a few tools to build them.
import * as THREE from 'three';
import { xf } from './core/kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { pol } from './world_shape.js';
import { paintOf } from './world_terrain.js';
import { Forest } from './world_flora.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2, /** places that move, known when they are built */ here = {};
export const P = { turtle: pol(-173, 248), bottle: pol(-8, 122), islet: pol(170, 256), gate: pol(-156, 226), jelly: pol(66, 226), cloud: pol(153, 250), pipes: pol(-139, 262) };

export const mistMat = (color, k = 1, op = 0.5) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uC: { value: C(color) }, uK: { value: k }, uO: { value: op } }, vertexShader: 'varying vec3 vN, vW; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vY = position.y; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `${SKY_GLSL}
${HAZE_GLSL}
  uniform vec3 uC; uniform float uK, uO; varying vec3 vN, vW; varying float vY; void main(){ vec3 d = vW - cameraPosition; float l = length(d); d /= l; float f = 1.0 - abs(dot(normalize(vN), d)), foot = smoothstep(-0.5, 3.5, vY + sin(uTime * 0.6 + vW.x * 0.3) * 0.8); vec3 c = mix(uC * uK, vec3(1.0), pow(f, 2.0) * 0.5) * (0.7 + 0.5 * uNight); float a = uO * (0.28 + 0.9 * pow(f, 1.4)) * foot * (0.85 + 0.15 * sin(uTime * 0.9 + vW.y * 0.4)); a *= (1.0 - 0.85 * sysAir(d, l, cameraPosition.y).w) * (1.0 - 0.8 * sysCalm(vW)); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
export const setIn = (W, name, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.name = name; W.group.add(g); return g; };
export const rockMesh = (land, geo, k, W, name = 'arch') => { const m = new THREE.Mesh(geo, paintOf(k, W.level ? 1 : 0)); m.castShadow = m.receiveShadow = true; m.name = name; land.add(m); return m; };
let grove = null, all = null; export const open = W => { grove = W.forest; all = W; }; /** trees on something that moves: they go with it */
export const riding = (g, L) => { const F = new Forest(all.level, true); g.add(F.group); for (const [type, x, y, z, sc, ry = 0] of L) F.add(type, g, xf(x, y, z, 0, ry, 0, sc)); F.build(); all.ups.push((dt, t, app) => F.update(app.camera.position, all.now)); };
export const trees = (land, L) => { for (const [type, x, y, z, sc, ry = 0] of L) grove.add(type, land, xf(x, y, z, 0, ry, 0, sc)); };
/** a skin over rows of points, with the soft normals of the whole surface */
export const skin = (S, Q, c, flex = 0) => { const n = Q.length - 1, m = Q[0].length - 1, N = Q.map((r, i) => r.map((_, j) => V(0, 0, 0).copy(Q[Math.min(n, i + 1)][j]).sub(Q[Math.max(0, i - 1)][j]).cross(V(0, 0, 0).copy(r[Math.min(m, j + 1)]).sub(r[Math.max(0, j - 1)])).normalize())); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) S.v(Q[a][b], N[a][b], c, flex); };
/** a stone portal: two pillars and half a ring in one piece, w wide inside, straight up to h */
export const portal = (w, h, t, d) => { const s = new THREE.Shape(), a = w / 2, b = a + t; s.moveTo(-b, 0); s.lineTo(-b, h); s.absarc(0, h, b, Math.PI, 0, true); s.lineTo(b, 0); s.lineTo(a, 0); s.lineTo(a, h); s.absarc(0, h, a, 0, Math.PI, false); s.lineTo(-a, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d - 0.24, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 36 }).translate(0, 0, -d / 2 + 0.12); };
/** hides a wonder when it is too far to be seen */
export const cull = (W, g, r, far) => W.lods.push({ x: g.position.x, z: g.position.z, r, set: d => { g.visible = d < far; }, g });
