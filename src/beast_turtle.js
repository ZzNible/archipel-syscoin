// The sleeping turtle, as large as an island. Her shell is built plate by plate, each one with the rings of its years; moss has taken the hollows, barnacles the rim.
// The skin of the head and of the fins is laid in dark scales with pale seams. Under a heavy lid, a golden eye.
import * as THREE from 'three';
import { patch } from './core/env.js';
import { V as F } from './core/sculpt.js';
import { matter, MATTER_GLSL } from './core/matter.js';
import { rng, clamp, lerp, smooth, noise3 } from './core/noise.js';
import { noiseTex } from './world_mat.js';
import { Body, tube, sheet, twinned, egg, orb, blend, declare } from './beast_coat.js';

const { abs, sin, cos, min, max, hypot, atan2, pow, PI } = Math, TAU = PI * 2;
export const SX = 12.4, SZ = 14.8; // half width and half length of the shell
/** where the edge of the shell is, all round: broad shoulders, a pointed tail, a dip above the neck. a: 0 towards the head */
const edge = a => { const c = cos(a); return 1 + 0.05 * c - 0.02 * cos(2 * a) + 0.07 * pow(max(0, -c), 6) - 0.035 * pow(max(0, c), 24); };
/** the plates, told once: how far (x, z), in shares of the shell, is from the next seam, and the number of the plate. Five down the back, four on each side, twelve round the rim */
function plate(x, z) {
  const X = abs(x), r = hypot(x, z), a = atan2(X, z), R = r / edge(a), rim = 0.845 + 0.012 * cos(a * 12.5);
  if (R > rim) { const u = a / PI * 12.5, k = Math.floor(u), f = u - k; return [min(f, 1 - f) / 12.5 * PI * r, R - rim, 1.03 - R + 0.05, 40 + k].reduce((o, v, i) => i < 2 ? [min(o[0], v), 0] : i === 3 ? [o[0], v] : o, [9, 0]); }
  const p = z * 2.72 + 2.5, k = Math.floor(clamp(p, 0, 4.999)), f = p - k, w = 0.175 + 0.105 * (1 - abs(clamp(f, 0, 1) * 2 - 1)) + (k === 0 ? 0.03 : 0), slope = 0.86;
  if (X < w) return [min((w - X) * slope, k === 4 && f > 1 ? 9 : min(f + (k ? 0 : 9), 1 - f + (k === 4 ? 9 : 0)) / 2.72, (rim - R)), k];
  const q = (z - (X - 0.2) * -0.10) * 2.72 + 2.0 + 0.0, j = Math.floor(clamp(q, 0, 3.999)), g = q - j; return [min((X - w) * slope, min(g + (j ? 0 : 9), 1 - g + (j === 3 ? 9 : 0)) / 2.72, rim - R), 10 + j + (x < 0 ? 4 : 0)];
}
const dome = R => 7.7 * pow(max(0, 1 - pow(min(R, 1), 2.25)), 0.60);
/** height of the back above (x, z), in metres: the trees stand on it */
export const backAt = (x, z) => { const X = x / SX, Z = z / SZ, R = hypot(X, Z) / edge(atan2(X, Z)); return dome(R); };

let seams = null; // the plates painted once on a small picture: R distance to the seam, G number of the plate
function plates() { if (seams) return seams; const w = 128, h = 256, D = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [e, id] = plate((i + 0.5) / w * 1.15 + 1e-4, ((j + 0.5) / h * 2 - 1) * 1.15), k = (j * w + i) * 4; D[k] = clamp(e / 0.20) * 255; D[k + 1] = (id * 0.6180339 % 1) * 255; } seams = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); seams.magFilter = THREE.LinearFilter; seams.minFilter = THREE.LinearMipmapLinearFilter; seams.generateMipmaps = true; seams.needsUpdate = true; return seams; }

export const EYE = [2.02, 3.72, 22.15], LID = 1.04;
const headForm = () => {
  const T = F.twin, L = (...p) => F.limb(p, 0.5), nk = (x, y, z) => { const k = smooth(18.9, 17.6, z) * smooth(9, 12, z); return 0.15 * k * (sin(z * 4.3 + y * 0.9 + noise3(x * 0.6, y * 0.6, z * 0.4) * 4) * 0.7 + noise3(x * 1.1, y * 1.4, z * 1.1)); };
  let f = blend(1.6, F.limb([[0, 0.55, 11.0, 2.5], [0, 1.0, 14.6, 2.45], [0, 2.15, 18.0, 2.15]], 1.0), egg(0, 3.0, 20.6, 2.70, 2.35, 3.1)); f = blend(1.2, f, egg(0, 2.65, 22.8, 1.90, 1.55, 2.3), egg(0, 1.40, 21.3, 2.0, 1.05, 3.0)); f = blend(0.8, f, F.limb([[0, 2.85, 24.2, 0.98], [0, 2.30, 24.95, 0.46], [0, 1.82, 25.05, 0.16]]), egg(0, 1.20, 23.6, 1.0, 0.55, 1.3));
  f = F.cut(0.24, f, T(L([0, 1.50, 25.6, 0.22], [0.80, 1.62, 24.95, 0.22], [1.60, 1.72, 23.9, 0.20], [2.20, 1.86, 22.7, 0.18], [2.75, 2.25, 21.4, 0.12]))); f = blend(0.9, f, T(egg(2.05, 4.55, 21.6, 0.62, 0.50, 1.25)), T(egg(2.15, 2.65, 21.4, 0.45, 0.45, 0.9)));
  f = F.cut(0.35, f, T(orb(EYE[0] + 0.40, EYE[1], EYE[2] + 0.22, 1.03))); f = F.cut(0.12, f, T(orb(0.30, 3.10, 25.10, 0.12))); return F.skin(f, nk);
};
/** the whole animal in one mesh. aW: what it is (0 skin, 1 shell, -1 face), how far a fin beats (its side in the sign), how fine the scales are */
export function* turtleGeo(level) {
  const B = new Body(), nr = [15, 24, 36][level], na = [44, 76, 112][level], R = rng(77), under = 3, plateAt = (x, z) => plate(x / SX, z / SZ);
  // the back: domed plates, seams as deep as a hand, a rim that turns up
  const pts = []; for (let i = 0; i <= nr + under; i++) { if (i % 8 === 7) yield 'turtle'; for (let j = 0; j < na; j++) { const a = (j + 0.5) / na * TAU, t = i <= nr ? pow(i / nr, 0.82) : 1 - (i - nr) * 0.09, E = edge(a), x = sin(a) * t * E * SX, z = cos(a) * t * E * SZ; let y = i <= nr ? dome(t) : -0.45 - (i - nr) * 0.55; if (i <= nr) { const [e, id] = plateAt(x, z), m = e * 13.6; y += 0.42 * smooth(0, 0.9, m) - 0.20 * smooth(0.30, 0.0, m) + 0.16 * noise3(x * 0.35, id, z * 0.35) + 0.30 * smooth(0.90, 1.0, t) * smooth(1.2, 0.2, y) - 0.30 * smooth(0.97, 1, t); if (id >= 40) y += 0.12 * ((id * 7) % 3 - 1); } y += 3.3 * Math.exp(-pow(min(a, TAU - a) / 0.27, 2)) * smooth(0.62, 1, i <= nr ? t : 1); pts.push([x, y, z]); } }
  yield 'turtle'; const shell = sheet(nr + under, na, (u, v) => pts[Math.round(u * (nr + under)) * na + Math.round(v * na) % na], true); B.add(shell, { c: '#ffffff', w: [1, 0, 0, 0] });
  yield 'turtle head'; B.add(twinned(headForm(), { min: [0, -1.4, 12.6], max: [3.7, 6.2, 26.0], cell: [0.52, 0.36, 0.25][level], loose: 1.35 }), { w: (x, y, z) => [z > 22 ? -1 : 0, 0, 0.8, 0] });
  for (const s of [-1, 1]) { yield 'turtle'; const n = [10, 14, 20][level], q = [2, 3, 5][level];
    B.add(tube([[s * 8.2, 0.5, 9.6, 2.3, 0.95], [s * 11.6, 0.75, 9.9, 2.35, 0.75], [s * 15.6, 0.95, 7.6, 2.30, 0.55], [s * 19.4, 0.75, 3.6, 1.65, 0.36], [s * 21.6, 0.35, -0.4, 0.85, 0.20], [s * 22.3, 0.10, -2.4, 0.12, 0.06]], { wide: [s * 0.35, 0, 1], sides: n, steps: q }), { w: x => [0, s * smooth(10, 22, abs(x)), 0.8, 0] });
    B.add(tube([[s * 6.6, 0.3, -11.6, 1.7, 0.7], [s * 9.0, 0.5, -13.8, 1.9, 0.55], [s * 11.2, 0.45, -16.2, 1.75, 0.36], [s * 12.4, 0.25, -18.2, 0.8, 0.16], [s * 12.7, 0.1, -19.0, 0.1, 0.05]], { wide: [1, 0, s * 0.5], sides: n, steps: q }), { w: x => [0, s * 0.5 * smooth(7, 13, abs(x)), 0.8, 0] }); }
  B.add(tube([[0, 0.3, -13.6, 1.25, 0.8], [0, 0.2, -16.4, 0.75, 0.5], [0, 0.0, -18.8, 0.10]], { sides: 8, steps: 2 }), { w: [0, 0, 0.9, 0] }); void R; yield 'turtle'; return B.build();
}
/** the skin of the whole animal */
export function turtleMat(level) {
  const vary = 'attribute vec4 aW; varying vec4 vK; varying vec3 vP; uniform float uBeat;', beat = { value: 1 };
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.10, key: 'turtle' + (level ? 1 : 0), uni: { ...matter, uNz: { value: noiseTex() }, uSc: { value: plates() }, uBeat: beat }, pars: `${MATTER_GLSL} varying vec4 vK; varying vec3 vP; uniform sampler2D uNz, uSc; vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }
      vec3 dent(vec3 n, float h){ vec3 a = dFdx(vWP), b = dFdy(vWP), p = cross(b, n), q = cross(n, a); float d = dot(a, p); return normalize(abs(d)*n - sign(d)*(dFdx(h)*p + dFdy(h)*q)); }`,
    extraVert: 'vK = aW; vP = position; { float s = sign(aW.y), k = abs(aW.y); transformed.y += (sin(uTimeV*0.62 - k*1.6)*1.15 + 0.15)*k*k*uBeat; transformed.z -= cos(uTimeV*0.62 - k*1.6)*0.9*k*k*uBeat; } if (aW.x < 0.5 && position.z > 14.0) transformed.y += sin(uTimeV*0.55 - 1.1)*0.16*smoothstep(14.0, 22.0, position.z);',
    surf: `vec3 p = vP, n = vON; float near = 1.0 - smoothstep(60.0, 150.0, sysD); float wall = vK.x > 0.5 && vK.x < 1.5 ? smoothstep(0.75, 0.45, n.y) : 0.0; vec4 n1 = texture2D(uNz, p.xz*0.045 + p.y*0.02), n2 = texture2D(uNz, p.zx*0.17 + p.y*0.11); vec2 wq = vec2(atan(p.x, p.z)*13.6, p.y); if (wall > 0.0) { n1 = mix(n1, texture2D(uNz, wq*0.045 + 0.4), wall); n2 = mix(n2, texture2D(uNz, wq*0.17), wall); } vec3 c; float bump = 0.0, wetk = smoothstep(1.5, 0.1, vWP.y + (n2.r - 0.5)*0.8); roughnessFactor = 0.62;
      if (vK.x > 0.5 && vK.x < 1.5) { // the shell
        vec2 s = vec2(p.x/${SX.toFixed(1)}, p.z/${SZ.toFixed(1)}); vec4 q = texture2D(uSc, vec2(abs(s.x)/1.15, s.y/2.3 + 0.5)); float e = q.r*2.7, id = q.g + (s.x < 0.0 ? 0.37 : 0.0), wob = (n1.r - 0.5)*0.9 + (n2.g - 0.5)*0.35, years = (e + wob*0.55)*3.6, ring = abs(fract(years) - 0.5)*2.0; ring = mix(smoothstep(0.05, 0.55, ring), 1.0, 0.8*wall);
        vec2 dir = normalize(vec2(p.x, p.z) + 1e-3); float ray = mix(texture2D(uNz, p.xz*vec2(0.075, 0.050) + id).r, texture2D(uNz, wq*vec2(0.060, 0.045) + id).r, wall)*0.55 + n1.g*0.45; vec3 dark = rgb(52.0, 46.0, 34.0), amber = rgb(106.0, 90.0, 60.0), honey = rgb(150.0, 134.0, 98.0);
        c = mix(dark, amber, smoothstep(0.34, 0.62, ray + (n2.r - 0.5)*0.25)); c = mix(c, honey, smoothstep(0.58, 0.82, ray)*0.6); c *= 0.80 + 0.30*fract(id*7.3); c *= mix(1.0, 0.84 + 0.20*ring, near); c = mix(c, rgb(150.0, 142.0, 124.0), 0.42*smoothstep(0.45, 0.75, n1.g)); // worn by the salt
        float seam = smoothstep(0.42, 0.05, e + (n2.r - 0.5)*0.16); c *= 1.0 - 0.72*seam; bump = (smoothstep(0.0, 0.30, e)*0.05 + ring*0.006 + n2.a*0.014)*near;
        float mo = smoothstep(0.46, 0.70, n1.r*0.55 + n1.b*0.10 + n2.g*0.30 + 0.24*seam + 0.26*smoothstep(3.6, 7.2, p.y) - 0.10)*smoothstep(0.9, 2.4, p.y); ${level ? 'if (mo > 0.02) { vec2 g = (wall > 0.5 ? wq : p.xz)/TILE_moss*0.7; Mat M = matG(M_moss, g, dFdx(g), dFdy(g)); vec3 mc = M.c/matFar(M_moss)*mix(rgb(66.0, 80.0, 38.0), rgb(122.0, 130.0, 66.0), n1.g*0.6 + n2.r*0.4)*(0.75 + 0.5*n1.b); float k = smoothstep(0.0, 0.5, mo*1.5 + (M.h - 0.5)*0.7 - 0.25); c = mix(c, mc*0.85, k); sysN = normalize(sysN + vec3(M.n.x, 0.0, M.n.y)*0.8*k); roughnessFactor = mix(roughnessFactor, 1.0, k); bump *= 1.0 - k*0.6; }' : 'c = mix(c, mix(rgb(52.0, 64.0, 30.0), rgb(98.0, 104.0, 54.0), n2.r), mo);'}
        float salt = smoothstep(0.62, 0.80, n2.b*0.35 + n1.a*0.2 + n1.g*0.5)*smoothstep(2.6, 0.9, p.y)*smoothstep(0.1, 0.5, p.y); c = mix(c, rgb(206.0, 200.0, 184.0), salt*0.55); c = mix(c, rgb(44.0, 58.0, 32.0), 0.75*smoothstep(0.75, 0.15, p.y + (n2.g - 0.5)*0.9)); // weed at the water line
      } else { // scales: read from the side they face
        vec3 w = pow(abs(n), vec3(5.0)); w = max(w/(w.x + w.y + w.z) - 0.05, 0.0); w /= w.x + w.y + w.z; float f = 0.082*vK.z, e = 0.0, g = 0.0; vec2 a = p.zy*f, b = p.xz*f + 0.31, d = p.xy*f + 0.67; vec4 t = texture2D(uNz, a)*w.x + texture2D(uNz, b)*w.y + texture2D(uNz, d)*w.z; e = t.b; g = t.r;
        float neck = smoothstep(18.8, 17.0, p.z)*step(12.0, p.z), under = smoothstep(0.15, -0.55, n.y + 0.25*(n2.r - 0.5)), pl = smoothstep(0.10, 0.34, e + (n2.a - 0.5)*0.12); vec3 cream = rgb(206.0, 190.0, 148.0), bark = mix(rgb(74.0, 62.0, 44.0), rgb(124.0, 100.0, 62.0), smoothstep(0.35, 0.70, g)); bark = mix(bark, rgb(98.0, 106.0, 72.0), smoothstep(0.5, 0.8, n1.g)*0.6);
        c = mix(cream*0.82, bark, pl); vec3 soft = mix(rgb(150.0, 134.0, 100.0), rgb(112.0, 100.0, 74.0), n2.r)*(0.72 + 0.42*smoothstep(0.0, 0.5, e)); soft *= 0.80 + 0.30*sin(p.z*9.0 + n2.r*7.0 + p.y)*sin(p.z*9.0 + n2.r*7.0 + p.y); c = mix(c, soft, neck*0.85); c = mix(c, cream*(0.72 + 0.34*pl), under*0.75); bump = (pl*mix(0.020, 0.008, neck) + n2.a*0.010)*near;
        if (vK.x < -0.4) { float st = texture2D(uNz, vec2(p.x*0.21 + p.z*0.05, p.y*0.03)).r; vec3 horn = mix(rgb(72.0, 54.0, 36.0), rgb(176.0, 142.0, 92.0), smoothstep(0.3, 0.7, st)); horn *= 0.85 + 0.25*n2.r; float hk = smoothstep(-0.05, 0.10, p.z - 23.75 - abs(p.x)*0.25 + max(p.y - 1.6, 0.0)*-0.55 + (n2.r - 0.5)*0.5)*smoothstep(3.25, 3.0, p.y + (n2.g - 0.5)*0.4); c = mix(c, horn, hk); bump = mix(bump, st*0.03*near, hk); roughnessFactor = 0.42; }
        c = mix(c, rgb(52.0, 64.0, 38.0), 0.55*smoothstep(0.9, 0.2, vWP.y + (n2.g - 0.5)*0.9)); c *= 0.86 + 0.28*n1.r;
      }
      sysN = dent(sysN, bump); roughnessFactor = mix(roughnessFactor, 0.28, wetk); c *= mix(1.0, 0.72, wetk); diffuseColor.rgb = c;` });
  m.userData.beat = beat; return declare(m, vary);
}
/** the eye: a dark globe, a deep iris of gold, and the light of the sky on its water. uLook: where it looks, seen from itself */
export function eyeMat() {
  const u = { uLook: { value: new THREE.Vector2(0, 0) } }, m = patch(new THREE.MeshStandardMaterial({ roughness: 0.08 }), { rim: 0, key: 'turtle-eye', uni: u, pars: 'uniform vec2 uLook; varying vec3 vE; vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }', extraVert: 'vE = position;',
    surf: `vec3 d = normalize(vE); vec3 f = normalize(vec3(uLook, 1.0)), sx = normalize(cross(vec3(0.0, 1.0, 0.0), f)), sy = cross(f, sx); vec2 q = vec2(dot(d, sx), dot(d, sy)); float r = length(q)/0.74, a = atan(q.y, q.x), fib = texture2D(tNoise, vec2(a*0.95, r*0.16)).r, fib2 = texture2D(tNoise, vec2(a*2.4 + 0.3, r*0.30)).r; if (dot(d, f) < 0.0) r = 2.0;
      vec3 c = mix(rgb(226.0, 168.0, 66.0), rgb(150.0, 92.0, 26.0), smoothstep(0.46, 0.86, r + (fib - 0.5)*0.7)); c *= 0.55 + 0.95*fib2; c = mix(c, rgb(250.0, 214.0, 130.0), 0.50*smoothstep(0.16, 0.0, abs(r - 0.56 - (fib - 0.5)*0.12))); c = mix(c, rgb(60.0, 30.0, 10.0), smoothstep(0.80, 1.0, r)); c = mix(c, rgb(46.0, 34.0, 26.0), smoothstep(0.98, 1.08, r)); c = mix(c, vec3(0.002), smoothstep(0.47, 0.43, length(q*vec2(0.94, 1.0))/0.74));
      vec3 l = normalize(uKeyDir + vec3(0.0, 0.25, 0.0)), rf = reflect(sysV, sysN); diffuseColor.rgb = c; float deep = 1.0 - smoothstep(0.9, 1.05, r); totalEmissiveRadiance += c*deep*(0.22 + 0.10*uNight) + mix(vec3(1.0, 0.96, 0.88), vec3(0.75, 0.86, 1.0), uNight)*(smoothstep(0.90, 0.965, dot(rf, l))*1.4 + smoothstep(0.17, 0.12, length(q - vec2(-0.20, 0.24)))*0.9 + smoothstep(0.08, 0.04, length(q - vec2(0.22, -0.16)))*0.35) + skyBase(vec3(rf.x, abs(rf.y) + 0.05, rf.z))*smoothstep(0.55, 0.95, rf.y)*0.35;` });
  m.userData.look = u.uLook.value; return declare(m, 'varying vec3 vE;');
}
/** an eyelid: a cap with a thick wrinkled edge, its pole on +y. It closes by turning towards +z */
export const lidGeo = level => { const n = [18, 28, 40][level], m = [6, 9, 13][level], g = sheet(m, n, (u, v) => { const a = v * TAU, k = u < 0.86 ? u / 0.86 : 1, t = k * PI * 0.52 - (u > 0.86 ? (u - 0.86) * 0.5 : 0), r = LID + 0.035 + 0.030 * sin(k * 19) * smooth(0.25, 0.7, k) + 0.045 * smooth(0.75, 1, k) - (u > 0.86 ? (u - 0.86) * 1.1 : 0); return [sin(a) * sin(t) * r, cos(t) * r, cos(a) * sin(t) * r]; }, true); const c = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(1), 3)); const w = new Float32Array(c * 4); for (let i = 0; i < c; i++) w[i * 4 + 2] = 1.6; g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); return g; };
/** a barnacle: a small volcano of lime with ribs and a dark mouth */
export const barnacleGeo = () => { const n = 12, g = sheet(4, n, (u, v) => { const a = v * TAU, r = [0.12, 0.36, 0.52, 0.80, 1][Math.round(u * 4)], y = [0.30, 0.82, 0.92, 0.42, 0][Math.round(u * 4)], k = 1 + 0.10 * (Math.round(v * n) % 2 ? 1 : -1) * (u > 0.3 ? 1 : 0); return [sin(a) * r * k, y, cos(a) * r * k]; }, true).toNonIndexed(); g.computeVertexNormals(); const C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length / 3; i++) { const x = hypot(g.attributes.position.getX(i), g.attributes.position.getZ(i)), k = x < 0.2 ? 0.10 : lerp(0.40, 0.20, smooth(0.5, 1, x)); C.set([k, k * 0.96, k * 0.87], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
/** places on the rim where the barnacles hold: [x, y, z, size, turn] */
export const rimSpots = n => { const R = rng(91), L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const a = R() * TAU, t = 0.90 + R() * 0.095; if (noise3(a * 2.6, 3, t * 3) < 0.05) continue; const E = edge(a), x = sin(a) * t * E * SX, z = cos(a) * t * E * SZ; if (abs(x) < 3.4 && z > 0) continue; L.push([x, dome(t) + 0.30, z, 0.10 + R() * R() * 0.26, R() * 6, a]); } return L; };
