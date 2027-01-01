// How the things one takes in hand are made: forged, turned and cast forms, and the metals, the wood and the glaze they are made of.
// A piece is a geometry that tells, point by point, what it is and how it was used, in its colour attribute:
//   r = which matter (MADE), g = 0.5 flat, more in a hollow (dirt stays), less on an edge (hands polish it), b = 0..1 how much it is rubbed
// Several pieces merge into one mesh and one material, so a whole tool is one draw.
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE } from './kit.js';
import { patch } from './env.js';
import { matter, MATTER_GLSL } from './matter.js';
import { noise3 } from './noise.js';
import { current } from './quality.js';
import { once } from './stage_base.js';

export const MADE = { silver: 0, steel: 1, brass: 2, bronze: 2.3, /* brass with more copper: for what mirrors nothing but the sky, and would look green */ wood: 3, dark: 4, china: 5 };
/** a weak device takes the coarse copies */
export const plainly = () => current().veg < 0.5;

/** a piece: its matter, its hollows and edges (measured on the form itself, s = size of the detail that counts), and where hands rub it: a number or (x, y, z) => 0..1 */
export function piece(geo, kind, { rub = 0, s = 0.02, m = null } = {}) {
  const g = geo.index ? geo : mergeVertices(geo, 1e-5); if (m) g.applyMatrix4(m); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); g.clearGroups(); g.morphAttributes = {};
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = P.length / 3, same = new Map(), id = new Int32Array(n), Q = new Float64Array(n * 3), K = new Float64Array(n), W = new Float64Array(n), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 4e3) * 73856093 ^ Math.round(P[i * 3 + 1] * 4e3) * 19349663 ^ Math.round(P[i * 3 + 2] * 4e3) * 83492791; if (!same.has(k)) same.set(k, i); const j = id[i] = same.get(k); for (let c = 0; c < 3; c++) Q[j * 3 + c] += N[i * 3 + c]; }
  for (let i = 0; i < n; i++) { const l = Math.hypot(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]) || 1; for (let c = 0; c < 3; c++) Q[i * 3 + c] /= l; }
  const edge = f => { for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + (e + 1) % 3]]; if (a !== b) f(a, b); } };
  edge((a, b) => { const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = 2 / Math.max(x * x + y * y + z * z, 1e-9); K[a] += (x * Q[a * 3] + y * Q[a * 3 + 1] + z * Q[a * 3 + 2]) * l; K[b] -= (x * Q[b * 3] + y * Q[b * 3 + 1] + z * Q[b * 3 + 2]) * l; W[a]++; W[b]++; });
  const cl = v => v < -1 ? -1 : v > 1 ? 1 : v; for (let i = 0; i < n; i++) K[i] = W[i] ? cl(K[i] / W[i] * s) : 0; const S = Float64Array.from(K, v => v * 2), T = new Float64Array(n).fill(2); edge((a, b) => { S[a] += K[b]; S[b] += K[a]; T[a]++; T[b]++; });
  for (let i = 0; i < n; i++) { const j = id[i]; col[i * 3] = MADE[kind] / 8; col[i * 3 + 1] = 0.5 + 0.5 * S[j] / T[j]; col[i * 3 + 2] = typeof rub === 'function' ? rub(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : rub; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
export const together = (...list) => mergeGeometries(list);

/** a turned form: points [radius, height], corners rounded by r. closed: the outline goes back to its first point (a ring) */
export function turn(pts, { r = 0.01, n = 40, closed = false, bend = 3, wave = 0 } = {}) {
  const P = [], L = pts.length; pts.forEach(([x, y], i) => { const a = closed ? pts[(i + L - 1) % L] : pts[i - 1], b = closed ? pts[(i + 1) % L] : pts[i + 1]; if (!a || !b) return P.push([x, y]); const ux = a[0] - x, uy = a[1] - y, vx = b[0] - x, vy = b[1] - y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy), k = Math.min(r, lu * 0.48, lv * 0.48); for (let j = 0; j <= bend; j++) { const t = j / bend, p = (1 - t) ** 2, q = 2 * t * (1 - t), s = t * t; P.push([(x + ux / lu * k) * p + x * q + (x + vx / lv * k) * s, (y + uy / lu * k) * p + y * q + (y + vy / lv * k) * s]); } }); if (closed) P.push(P[0]);
  const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), n); if (wave) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + wave * noise3(x * 3, y * 3, z * 3); p.setXYZ(i, x * k, y, z * k); } } return g;
}
/**
 * A forged form along an axis ('x' or 'y'): rows [where, half width, half depth, square, eight, lift]. square 2 = round, 6 = nearly a box ; eight 0..1 = eight faces.
 * The hammer leaves blows: dent = their depth.
 */
export function forged(rows, { axis = 'y', n = 40, steps = 3, dent = 0.004, seed = 1 } = {}) {
  const R = rows.map(([t, a, b = a, q = 2, o = 0, l = 0]) => [t, a, b, q, o, l]), at = (i, c, t) => { const A = R[Math.max(0, i - 1)][c], B = R[i][c], C = R[i + 1][c], D = R[Math.min(R.length - 1, i + 2)][c]; const m0 = (C - A) / 2, m1 = (D - B) / 2, lo = Math.min(B, C), hi = Math.max(B, C), v = B + (C - B) * t * t * (3 - 2 * t) * 0.5 + (C - B) * t * 0.5 + (m0 - (C - B)) * t * (1 - t) * (1 - t) * 0.5 - (m1 - (C - B)) * t * t * (1 - t) * 0.5; return Math.min(hi, Math.max(lo, v)); }, L = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < steps; j++) L.push([0, 1, 2, 3, 4, 5].map(c => at(i, c, j / steps))); L.push(R.at(-1));
  const pos = [], idx = []; for (const [t, a, b, q, o, l] of L) for (let j = 0; j < n; j++) { const w = j / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), box = (Math.abs(c) ** q + Math.abs(s) ** q) ** (-1 / q); let e = 0; if (o > 0) { for (let k = 0; k < 4; k++) e += Math.abs(Math.cos(w - k * Math.PI / 4)) ** 34; e = e ** (-1 / 34) * 1.01; } let k = box * (1 - o) + e * o; const x = c * a * k, z = s * b * k; k = dent ? dent * noise3(x * 9 + seed * 7, t * 7, z * 9) : 0; const x1 = x + c * k, z1 = z + s * k; if (axis === 'y') pos.push(x1, t, z1); else pos.push(t, x1 + l, z1); }
  const flip = axis === 'y'; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** GLSL: what a polished metal shows of the world around: the sky, a dark band of land at the horizon, brighter on the side of the sun */
export const ROOM_GLSL = `float roomOf(vec3 r){ float hz = exp(-pow(abs(r.y + 0.05)*4.2, 2.0)), side = dot(normalize(r.xz + 1e-4), normalize(uKeyDir.xz + 1e-4))*0.5 + 0.5; return mix(1.18, 0.20, hz*(1.0 - 0.55*side))*mix(0.62, 1.22, side)*mix(1.0, 0.72, smoothstep(-0.2, -0.9, r.y)); }`;
/** GLSL: the matters above, seen from very near. made(): colour, roughness, metal and normal of the point in hand */
export const MADE_GLSL = /* glsl */`
varying vec3 vRaw;
${MATTER_GLSL}
/** a normal pushed by a slope told along two axes that lie on the surface ; dx, dy = how these axes move from one pixel to the next */
vec3 bend(vec3 N, vec2 dx, vec2 dy, vec2 s){ vec3 q0 = dFdx(vWP), q1 = dFdy(vWP), a1 = cross(q1, N), a0 = cross(N, q0), T = a1*dx.x + a0*dy.x, B = a1*dx.y + a0*dy.y; float d = max(dot(T, T), dot(B, B)); return d > 1e-20 ? normalize(N + (T*s.x + B*s.y)*inversesqrt(d)) : N; }
${ROOM_GLSL}
void made(vec3 what, vec3 on, vec3 v, inout vec3 c, inout float ro, inout float me, inout vec3 N){
  float id = floor(what.r*8.0 + 0.5), cv = (what.g - 0.5)*2.0, rub = what.b, low = smoothstep(0.06, 0.50, cv), edge = smoothstep(0.05, 0.42, -cv); vec3 a = abs(on), X = dFdx(vRaw), Y = dFdy(vRaw); bool wood = id > 2.5 && id < 3.5; vec2 u, dx, dy;
  if (wood) { bool z = a.y > a.z; u = z ? vRaw.xz : vRaw.xy; dx = z ? X.xz : X.xy; dy = z ? Y.xz : Y.xy; } else if (a.y > a.x && a.y > a.z) { u = vRaw.xz; dx = X.xz; dy = Y.xz; } else if (a.x*1.08 > a.z) { u = vRaw.zy; dx = X.zy; dy = Y.zy; } else { u = vRaw.xy; dx = X.xy; dy = Y.xy; }
  low *= mix(1.0, 0.42, smoothstep(0.004, 0.012, length(dx) + length(dy))); /* seen small, a thing keeps its own colour */ vec2 k = wood ? vec2(0.40, 1.5) : vec2(0.85); Mat m = matG(wood ? M_oak : M_metal, u*k + 0.37, dx*k, dy*k); float h = m.h - 0.5, wide = texture2D(tNoise, vRaw.xy*0.23 + vRaw.z*0.31 + 0.2).r - 0.5; me = 1.0;
  if (id < 0.5) { c = vec3(0.90, 0.83, 0.735)*(0.86 + 0.5*h); float t = clamp(low*0.95 + smoothstep(0.10, -0.30, h + wide*0.8)*0.35*(1.0 - edge), 0.0, 1.0); c = mix(c, mix(vec3(0.20, 0.165, 0.13), vec3(0.030, 0.030, 0.036), low), t); ro = mix(0.23, 0.62, t) + 0.10*m.r - 0.08*edge; N = bend(N, dx, dy, m.n*0.30); }
  else if (id < 1.5) { float w = clamp(max(edge*0.95, rub) + (h + wide*0.5)*0.5*step(0.02, max(edge, rub)), 0.0, 1.0); c = mix(mix(vec3(0.215, 0.187, 0.162), vec3(0.37, 0.33, 0.285), smoothstep(-0.2, 0.35, h + wide)), vec3(0.68, 0.605, 0.515)*(0.86 + 0.5*h), w); c = mix(c, vec3(0.150, 0.075, 0.040), clamp(low*0.7 + smoothstep(-0.12, -0.34, h)*0.5, 0.0, 1.0)*(1.0 - w)); ro = mix(0.52, 0.24, w) + 0.12*(m.r - 0.5) + low*0.2; N = bend(N, dx, dy, m.n*mix(0.75, 0.35, w)); }
  else if (id < 2.5) { c = mix(vec3(0.62, 0.40, 0.135), vec3(0.82, 0.59, 0.255), clamp(edge*0.9 + rub + h*0.6, 0.0, 1.0)); float t = clamp(low*0.92 + smoothstep(0.06, -0.34, h + wide*0.9)*0.55*(1.0 - edge), 0.0, 1.0); c = mix(c, mix(vec3(0.17, 0.088, 0.030), vec3(0.060, 0.072, 0.045), low*0.6), t); ro = mix(0.26, 0.60, t) + 0.10*(m.r - 0.5); me = 1.0 - 0.3*t; N = bend(N, dx, dy, m.n*0.40); c *= mix(vec3(1.12, 0.90, 0.74), vec3(1.0), smoothstep(-0.25, 0.55, dot(N, uKeyDir))); if (what.r*8.0 > 2.2) c *= vec3(1.10, 0.83, 0.68); }
  else if (wood) { c = m.c/matFar(M_oak)*mix(vec3(0.46, 0.285, 0.135), vec3(0.30, 0.150, 0.060), clamp(rub*0.75 + low*0.6, 0.0, 1.0)); c *= (0.90 + 0.35*wide)*(1.0 + 0.55*(texture2D(tNoise, vec2(u.x*0.6, u.y*17.0) + 0.5).g - 0.5))*(1.0 + 0.30*edge); /* fine fibres along the board, edges that wear has made pale */ ro = mix(0.62, 0.36, rub); me = 0.0; N = bend(N, dx, dy, m.n*mix(0.55, 0.25, rub)); c *= mix(1.0, m.o, 0.7); }
  else if (id < 4.5) { c = vec3(0.012); ro = 0.85; me = 0.0; }
  else { c = vec3(0.86, 0.85, 0.82)*(0.97 + 0.10*wide); c = mix(c, vec3(0.42, 0.37, 0.30), low*0.7); ro = 0.16 + 0.10*h; me = 0.0; }
  if (me > 0.5) { float w = roomOf(reflect(v, N)); c *= id < 0.5 ? mix(1.22, w*1.12, 0.62) : mix(1.0, w, 0.86) + 0.06; }
}`;
const WORK = /* glsl */'made(vColor.rgb, vON, sysV, diffuseColor.rgb, roughnessFactor, metalnessFactor, sysN);';
/** a material that reads its form in its own metres (vRaw), whatever its size on the stage. eye: vEye = where the camera is, in the same metres */
export function craft(m, { pars = '', surf = '', uni = {}, eye = false, extraVert = '', ...o } = {}) {
  const v = `varying vec3 vRaw;${eye ? ' varying vec3 vEye;' : ''}`; patch(m, { rim: 0.04, ...o, surf, uni: { ...matter, ...uni }, pars: MADE_GLSL + (eye ? 'varying vec3 vEye;\n' : '') + pars, extraVert: `vRaw = position;${eye ? ' { mat3 em_ = mat3(sysM); vEye = transpose(em_)*(cameraPosition - sysM[3].xyz)/max(dot(em_[0], em_[0]), 1e-9); }' : ''}${extraVert}` });
  const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${v}`); }; return m;
}
/** the one material of all tools: silver, steel, brass, wood */
export const tool = () => once('craft-tool', () => craft(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.4 }), { key: 'tool', surf: WORK }));
