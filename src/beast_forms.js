// The small animals: king penguins, sheep, the cat of the small lighthouse, crabs, the old carp. Bodies are sculpted, coats are drawn by beast_coat.js.
import * as THREE from 'three';
import { patch } from './core/env.js';
import { V as F } from './core/sculpt.js';
import { smooth, clamp, lerp, noise3 } from './core/noise.js';
import { Body, tube, sheet, twinned, egg, orb, blend, coat, declare, TURNS } from './beast_coat.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, once = {}, keep = (k, f) => once[k] ||= f(), { abs, sin, cos, hypot } = Math, ball = (r, a = 12, b = 9) => { const g = new THREE.SphereGeometry(r, a, b); return g; }, put = (g, x, y, z, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);

// ---------- king penguins ----------
/** feet at 0, 0.95 tall, looks towards +z */
export const penguinGeo = level => keep('penguin' + level, () => {
  const B = new Body(), cell = [0.042, 0.033, 0.027][level], n = [6, 8, 9][level], head = y => smooth(0.70, 0.83, y);
  const body = blend(0.07, F.limb([[0, 0.17, -0.015, 0.105], [0, 0.33, 0.012, 0.150], [0, 0.50, 0.014, 0.142], [0, 0.645, 0.0, 0.098], [0, 0.755, -0.004, 0.061]], 0.05), egg(0, 0.828, 0.012, 0.050, 0.050, 0.066), F.bone(0, 0.845, 0.05, 0.026, 0, 0.838, 0.092, 0.013), F.twin(F.limb([[0.070, 0.16, 0.02, 0.062], [0.072, 0.075, 0.03, 0.044]])), F.limb([[0, 0.15, -0.09, 0.05], [0, 0.05, -0.185, 0.012]]));
  const hair = (x, y, z) => [0, -1, -0.15, y > 0.76 ? 0.008 : y < 0.10 ? 0.012 : 0.015]; B.add(twinned(body, { min: [-0.19, 0.0, -0.22], max: [0.19, 0.9, 0.19], cell }), { hair, w: (x, y) => [head(y), 0, 0, 0] });
  for (const s of [-1, 1]) {
    // a flipper: a stiff blade, dark outside, white inside
    B.add(tube([[s * 0.118, 0.625, 0.0, 0.030, 0.018], [s * 0.165, 0.53, -0.004, 0.047, 0.013], [s * 0.196, 0.40, -0.014, 0.043, 0.009], [s * 0.208, 0.30, -0.030, 0.020, 0.005]], { wide: [0, 0, 1], sides: n, steps: 3 }), { c: (x, y, z, a) => a * s > 0.1 ? '#39434f' : '#dcd9d0', hair: [0, -1, 0, 0.006], w: (x, y) => [0, s * smooth(0.66, 0.52, y), 1, 0] });
    for (let i = -1; i <= 1; i++) B.add(tube([[s * 0.072, 0.045, 0.02, 0.030, 0.026], [s * 0.074 + i * 0.020, 0.018, 0.075, 0.017, 0.014], [s * 0.076 + i * 0.036, 0.010, 0.118 - abs(i) * 0.012, 0.010, 0.009], [s * 0.077 + i * 0.041, 0.006, 0.142 - abs(i) * 0.014, 0.002]], { sides: 6, steps: 2 }), { c: '#2a2826', w: [0, 0, 1, 0.25] });
    B.add(put(ball(0.0085, 8, 6), s * 0.0465, 0.843, 0.046), { c: '#1a0f08', w: [1, 0, 1, 1] }); B.add(tube([[s * 0.0125, 0.829, 0.092, 0.003, 0.007], [s * 0.0105, 0.826, 0.125, 0.003, 0.007], [s * 0.006, 0.821, 0.150, 0.002, 0.003]], { sides: 5, steps: 2 }), { c: '#e0742a', w: [1, 0, 1, 0.5] });
  }
  B.add(tube([[0, 0.840, 0.080, 0.015, 0.016], [0, 0.837, 0.125, 0.0095, 0.010], [0, 0.829, 0.165, 0.006, 0.006], [0, 0.818, 0.192, 0.0015]], { sides: n, steps: 3 }), { c: '#16161a', w: [1, 0, 1, 0.55] }); return B.build();
});
export const penguinCoat = () => keep('penguinCoat', () => coat({ key: 'penguin', kind: 'down', strand: [105, 70, 105], gloss: 0.35, root: 0.62,
  paint: `if (part < 0.5) { float ax = abs(p.x), w = sin(p.y*61.0 + p.x*40.0)*0.05 + sin(p.y*23.0)*0.03, a = atan(ax, p.z + 0.030) + w*0.6; vec3 ink = rgb(20.0, 21.0, 25.0), slate = mix(rgb(62.0, 74.0, 90.0), rgb(112.0, 124.0, 138.0), 0.35 + 0.35*sin(p.y*90.0)*sin(ax*70.0)), snow = rgb(240.0, 238.0, 230.0);
      float lim = 1.42 - 0.35*smoothstep(0.20, 0.06, p.y) - 0.22*smoothstep(0.55, 0.70, p.y); vec3 front = mix(snow, rgb(249.0, 214.0, 112.0), smoothstep(0.55, 0.70, p.y)); front = mix(front, rgb(240.0, 146.0, 34.0), smoothstep(0.655, 0.745, p.y)*smoothstep(0.2, 0.8, a + 0.3));
      col = mix(front, ink, smoothstep(lim - 0.05, lim + 0.02, a)); col = mix(col, slate, smoothstep(lim + 0.12, lim + 0.30, a)); float hd = smoothstep(0.748, 0.768, p.y + 0.10*p.z + w*0.08); col = mix(col, ink, hd);
      vec2 e = vec2(p.z + 0.020 - (0.835 - p.y)*0.10, p.y - 0.812); float ear = length(e*vec2(1.0/0.024, 1.0/(e.y > 0.0 ? 0.030 : 0.085))); col = mix(col, mix(rgb(243.0, 138.0, 20.0), rgb(250.0, 190.0, 60.0), smoothstep(0.80, 0.74, p.y)), smoothstep(1.05, 0.90, ear)*smoothstep(0.022, 0.034, ax)); }`,
  // one looks around, one looks down at its feet, one shakes itself now and then
  pose: `float ph = who*2.39, sh = who == 3.0 ? smoothstep(0.80, 0.86, fract(T*0.09 + 0.55))*smoothstep(1.0, 0.94, fract(T*0.09 + 0.55)) : 0.0; len *= 1.0 + 1.3*sh; //grow
      float hd = aW.x, yaw = 0.95*sin(T*0.31 + ph)*smoothstep(0.15, 0.6, abs(sin(T*0.17 + ph))), nod = 0.10*sin(T*0.7 + ph) + (who == 1.0 ? 0.55*smoothstep(0.2, 0.7, sin(T*0.23)) : 0.0), wob = sh*sin(T*34.0);
      { vec3 v0 = vec3(0.0, 0.76, 0.0); float ang = nod*hd, tw = (yaw + wob*0.55)*hd + wob*0.16*smoothstep(0.1, 0.6, position.y); transformed = rotX(transformed - v0, ang) + v0; nn = rotX(nn, ang); transformed = rotY(transformed, tw); nn = rotY(nn, tw); }
      if (abs(aW.y) > 0.001) { float s = sign(aW.y), lift = s*abs(aW.y)*(0.07 + 0.05*sin(T*0.9 + ph) + 0.75*sh + 0.12*wob*s + (who == 0.0 ? 0.35*smoothstep(0.7, 0.95, sin(T*0.37)) : 0.0)); vec3 v1 = vec3(s*0.118, 0.63, 0.0); transformed = rotZ(transformed - v1, lift) + v1; nn = rotZ(nn, lift); }
      { float rk = (0.022*sin(T*0.8 + ph))*smoothstep(0.03, 0.5, position.y); transformed.x += rk*transformed.y; } transformed.y += 0.004*sin(T*1.6 + ph)*smoothstep(0.2, 0.6, position.y);` }));

// ---------- sheep ----------
/** feet at 0, back at 0.78, looks towards +z */
export const sheepGeo = level => keep('sheep' + level, () => {
  const B = new Body(), n = [5, 7, 9][level], face = '#2b2725', near = (x, y, z) => smooth(0.37, 0.50, z + (y - 0.72) * 0.35), wool = (x, y, z) => 0.085 * (y > 0.66 ? smooth(0.465, 0.375, z - Math.max(0, y - 0.855) * 1.6) : 1) * smooth(0.33, 0.42, y);
  const trunk = blend(0.10, egg(0, 0.545, -0.06, 0.185, 0.190, 0.33), egg(0, 0.545, 0.17, 0.155, 0.185, 0.18), F.limb([[0, 0.62, 0.26, 0.115], [0, 0.77, 0.40, 0.084]])), skull = blend(0.05, egg(0, 0.815, 0.435, 0.066, 0.070, 0.090), F.limb([[0, 0.800, 0.47, 0.058], [0, 0.735, 0.575, 0.040], [0, 0.722, 0.598, 0.034]]), F.twin(orb(0.043, 0.833, 0.475, 0.022)));
  B.add(twinned(blend(0.05, trunk, skull), { min: [-0.24, 0.32, -0.42], max: [0.24, 0.92, 0.66], cell: [0.062, 0.050, 0.042][level] }), { c: (x, y, z) => wool(x, y, z) > 0.012 ? '#f6f0e2' : z > 0.585 && y < 0.735 ? '#4b403b' : face, hair: (x, y, z) => [0, -0.55, 0, wool(x, y, z)], w: (x, y, z) => [near(x, y, z), 0, 0, 0] });
  for (const s of [-1, 1]) {
    B.add(tube([[s * 0.058, 0.845, 0.425, 0.016, 0.012], [s * 0.115, 0.838, 0.418, 0.030, 0.007], [s * 0.168, 0.806, 0.425, 0.004]], { wide: [0, 0.6, 0.8], sides: 7, steps: 3 }), { c: (x, y, z, a, b, d) => d > 0.3 ? '#5b4641' : face, w: [1, 0, 0, 0] }); B.add(put(ball(0.0135, 9, 7), s * 0.0585, 0.829, 0.492), { c: '#b98a35', w: [1, 0, 1, 1] });
    for (const f of [0, 1]) { const z = f ? 0.215 : -0.265, k = f ? 0.012 : -0.026; B.add(tube([[s * 0.095, 0.42, z, 0.050, 0.056], [s * 0.098, 0.30, z + (f ? 0 : 0.02), 0.027, 0.034], [s * 0.098, 0.195, z + k, 0.021, 0.024], [s * 0.098, 0.075, z + k * 0.3, 0.0155, 0.017], [s * 0.098, 0.042, z + k * 0.3 + 0.006, 0.022, 0.026], [s * 0.098, 0.0, z + k * 0.3 + 0.018, 0.024, 0.032]], { sides: n, steps: 2 }), { c: (x, y) => y < 0.04 ? '#17130f' : face, w: [0, 0, 0, 0] }); }
  }
  B.add(tube([[0, 0.60, -0.38, 0.045], [0, 0.50, -0.445, 0.040], [0, 0.40, -0.43, 0.014]], { sides: 6, steps: 2 }), { c: '#e9e0cd', hair: [0, -1, 0, 0.05] }); return B.build();
});
/** heads: where each one looks (turn, nod) ; dip: height of the cloud round the feet, 0 on firm ground */
export const sheepCoat = (dip = 0) => { const heads = Array.from({ length: 5 }, () => new THREE.Vector2()); const m = coat({ key: 'sheep' + (dip ? 'c' : ''), kind: 'wool', strand: [15, 15, 15], gloss: 0.05, root: 0.74, uni: { 'uHeads': { value: heads, glsl: 'vec2', n: 5 } },
  paint: 'if (len > 0.03) col *= 1.16 + 0.12*n.y; if (len > 0.03) col *= mix(vec3(0.88, 0.82, 0.72), vec3(1.0), smoothstep(0.34, 0.56, p.y));', // the belly is a little dirty
  pose: `vec2 q = uHeads[int(who)]; float hd = aW.x, chew = sin(T*5.0 + who*2.0)*smoothstep(0.1, 0.4, sin(T*0.4 + who*1.9)); vec3 v0 = vec3(0.0, 0.64, 0.30); float a = q.y*hd; transformed = rotX(transformed - v0, a); nn = rotX(nn, a); a = q.x*hd; transformed = rotY(transformed, a) + v0; nn = rotY(nn, a); if (hd > 0.9 && position.y < 0.76) transformed.x += chew*0.006;` }); m.userData.heads = heads; return m; };

// ---------- the cat ----------
/** seated, feet at 0, ears at 0.6, looks towards +z */
export const catGeo = level => keep('cat' + level, () => {
  const B = new Body(), n = [6, 8, 10][level], T = F.twin;
  let f = blend(0.07, F.limb([[0, 0.125, -0.085, 0.108], [0, 0.215, -0.040, 0.100], [0, 0.300, 0.018, 0.080], [0, 0.375, 0.040, 0.058]], 0.05), T(egg(0.078, 0.105, -0.030, 0.062, 0.098, 0.115)), egg(0, 0.262, 0.050, 0.062, 0.085, 0.052));
  f = blend(0.035, f, T(F.limb([[0.043, 0.245, 0.062, 0.036], [0.043, 0.120, 0.092, 0.025], [0.042, 0.030, 0.102, 0.022]])), T(egg(0.104, 0.024, 0.062, 0.030, 0.024, 0.060)), T(egg(0.043, 0.020, 0.122, 0.026, 0.020, 0.036)));
  f = blend(0.030, f, egg(0, 0.452, 0.060, 0.074, 0.059, 0.068), T(orb(0.044, 0.432, 0.084, 0.031))); f = blend(0.014, f, T(egg(0.014, 0.4295, 0.128, 0.0175, 0.0135, 0.0165)), egg(0, 0.413, 0.118, 0.014, 0.010, 0.014), F.limb([[0, 0.475, 0.108, 0.013], [0, 0.443, 0.134, 0.009]])); f = F.cut(0.010, f, T(orb(0.031, 0.4575, 0.128, 0.0130)));
  const head = y => smooth(0.345, 0.435, y), short = (x, y, z) => hypot(x, (y - 0.44) * 0.9, z - 0.14), hair = (x, y, z) => y > 0.36 ? [x * 4, -0.5, -1, 0.006 + 0.016 * smooth(0.035, 0.10, short(x, y, z))] : [0, -1, z > 0.03 ? 0.2 : -0.7, y < 0.05 ? 0.010 : z > 0.03 && y > 0.18 ? 0.032 : 0.022];
  B.add(twinned(f, { min: [-0.17, -0.005, -0.215], max: [0.17, 0.53, 0.175], cell: [0.026, 0.020, 0.0165][level] }), { hair, w: (x, y, z) => [head(y), 0, 0, 0] });
  for (const s of [-1, 1]) {
    B.add(tube([[s * 0.041, 0.480, 0.050, 0.037, 0.016], [s * 0.052, 0.515, 0.050, 0.025, 0.009], [s * 0.061, 0.549, 0.046, 0.003]], { wide: [1, 0.2, 0.25], sides: 8, steps: 3 }), { c: (x, y, z, a, b, d) => d > 0.35 && y < 0.54 && y > 0.485 ? '#c98e7c' : '#a8693a', hair: [0, 1, -0.3, 0.007], w: [1, 0, 1, 0] });
    B.add(put(ball(0.0150, 14, 10), s * 0.0305, 0.4570, 0.1175), { c: '#8f9a3c', w: [1, 0, 0.5, 1] });
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.25; B.add(tube([[s * 0.020, 0.430 + u * 0.012, 0.137, 0.0009], [s * 0.060, 0.431 + u * 0.05, 0.146, 0.0007], [s * 0.108, 0.420 + u * 0.10, 0.130, 0.0003]], { sides: 3, steps: 3 }), { c: '#f4efe4', w: [1, 0, 1, 0] }); }
  }
  B.add(put(ball(0.0075, 8, 6), 0, 0.4415, 0.1455, 1.15, 0.8, 0.7), { c: '#b0655a', w: [1, 0, 1, 0.35] });
  // the tail lies round the paws, its tip beats
  const Q = [[0.0, 0.055, -0.155], [0.10, 0.040, -0.215], [0.205, 0.034, -0.170], [0.245, 0.032, -0.055], [0.222, 0.034, 0.060], [0.165, 0.040, 0.140], [0.115, 0.050, 0.180]], L = tube(Q.map((q, i) => [...q, lerp(0.026, 0.017, i / 6)]), { sides: n, steps: level + 2, wide: [0, 1, 0] }), m = (Q.length - 1) * (level + 2), P = L.attributes.position, k = new Float32Array(P.count); for (let i = 0; i < P.count; i++) k[i] = i < (m + 1) * n ? Math.floor(i / n) / m : i - (m + 1) * n; let at = 0;
  B.add(L, { hair: (x, y, z, a, b, d) => [z + 0.05, 0, -x * 2, 0.026], w: () => [0, k[at++], 0.25, 0] }); return B.build();
});
export const catCoat = () => keep('catCoat', () => { const look = V(0, 0, 0), m = coat({ key: 'cat', strand: [260, 150, 260], gloss: 0.30, root: 0.52, uni: { uCat: { value: look, glsl: 'vec3' } },
  paint: `if (part < 0.4) { float w = sin(p.x*31.0 + p.y*17.0)*0.5 + sin(p.z*43.0 - p.y*21.0)*0.5, ax = abs(p.x); vec3 fox = rgb(203.0, 134.0, 70.0), dark = rgb(138.0, 74.0, 34.0), milk = rgb(243.0, 232.0, 212.0); float st;
        if (part > 0.2) st = smoothstep(0.1, 0.7, sin(atan(p.z, p.x)*15.0 + 0.8)); else if (p.y > 0.375) { st = smoothstep(0.25, 0.8, sin(ax*230.0 + 1.0))*smoothstep(0.462, 0.485, p.y)*smoothstep(0.055, 0.045, ax)*step(0.0, p.z) + smoothstep(0.4, 0.9, sin((p.y + ax*0.55)*170.0))*smoothstep(0.040, 0.055, ax)*0.8; } else st = smoothstep(0.15, 0.75, sin(p.z*52.0 + p.y*34.0 + w*1.3 + 6.0*smoothstep(0.2, 0.0, p.y)))*smoothstep(0.02, 0.06, ax + max(-p.z, 0.0)) + smoothstep(0.022, 0.010, ax)*step(p.z, 0.0);
        col = mix(fox, dark, clamp(st, 0.0, 1.0)*0.85); float m = smoothstep(0.052, 0.036, length(vec2(ax, p.z - 0.075)))*smoothstep(0.03, 0.05, p.z)*step(p.y, 0.40)*smoothstep(0.10, 0.16, p.y); m = max(m, smoothstep(0.036, 0.026, length(vec3(ax*0.9, p.y - 0.424, p.z - 0.128)))); m = max(m, smoothstep(0.065, 0.045, p.y)*step(0.03, p.z)*step(part, 0.1)); m = max(m, smoothstep(0.390, 0.410, p.y)*smoothstep(0.425, 0.415, p.y)*step(0.07, p.z)); if (part > 0.2) m = smoothstep(0.125, 0.165, p.z)*0.0; col = mix(col, milk, m); }
      else if (part < 0.8) { vec2 e = vec2(abs(p.x) - 0.0325, p.y - 0.4570); float d = length(e); col = mix(rgb(168.0, 176.0, 62.0), rgb(94.0, 112.0, 40.0), smoothstep(0.003, 0.012, d)); col = mix(col, vec3(0.004), smoothstep(1.0, 0.8, length(e*vec2(1.0/mix(0.0026, 0.0068, uNight), 1.0/0.0095)))); col = mix(col, vec3(0.01), smoothstep(0.0112, 0.0130, d)); col *= 1.0 - 0.75*smoothstep(0.004, 0.0085, e.y); totalEmissiveRadiance += col*uNight*0.9; }`,
  // uCat: turn of the head, nod, breath. The tail sweeps, slower at its root
  pose: `float hd = aW.x, tl = aW.y; vec3 v0 = vec3(0.0, 0.36, 0.035); transformed = rotX(transformed - v0, uCat.y*hd); nn = rotX(nn, uCat.y*hd); transformed = rotY(transformed, uCat.x*hd) + v0; nn = rotY(nn, uCat.x*hd); if (abs(position.x) > 0.03 && position.y > 0.50) transformed.z -= 0.010*smoothstep(0.97, 1.0, sin(T*0.9 + position.x*9.0));
      { float br = 0.006*sin(T*1.5)*smoothstep(0.05, 0.2, position.y)*(1.0 - hd); transformed.xz += nn.xz*br; } float sw = sin(T*0.9 - tl*2.2), tip = tl*tl*tl; transformed.x += tl*tl*0.055*sw; transformed.z += tl*0.030*sw; transformed.y += tip*(0.050 + 0.045*sin(T*2.3) + 0.03*sin(T*5.1)*step(0.6, sin(T*0.5)));` }); m.userData.look = look; return m; });

// ---------- crabs ----------
/** the shell is 0.42 wide, the ground at 0, looks towards +z. aW: leg (which one, how far down), claw (side times how far), shine */
export const crabGeo = level => keep('crab' + level, () => {
  const B = new Body(), n = [5, 6, 8][level], st = level + 1, red = '#a8452a', top = '#7c3324', pale = '#e2b38c', tipc = '#2a1a18', sk = (x, y, z, a, b) => b < -0.2 ? pale : noise3(x * 22, y * 22, z * 22) > 0.25 ? '#b85a34' : y > 0.185 ? top : red;
  const f = F.skin(F.both(0.05, egg(0, 0.10, -0.02, 0.222, 0.115, 0.165), F.half(0, -1, 0.10, -0.095)), (x, y, z) => { const a = Math.atan2(x, z + 0.02), r = hypot(x, z); return 0.009 * noise3(x * 16, y * 16, z * 16) + (z > 0 && r > 0.13 ? 0.012 * smooth(0.12, 0.06, abs(y - 0.12)) * cos(a * 19) : 0) - 0.012 * smooth(0.022, 0.0, abs(hypot(x, (z + 0.06) * 1.3) - 0.085)) + 0.012 * smooth(0.05, 0.02, abs(abs(x) - 0.085) + abs(z - 0.02)); });
  B.add(twinned(f, { min: [-0.25, 0.06, -0.21], max: [0.25, 0.24, 0.18], cell: [0.034, 0.025, 0.0190][level], loose: 1.6 }), { c: sk, w: [0, 0, 0, 0.30] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const z = 0.045 - i * 0.052, out = 0.75 + 0.25 * sin((i + 0.6) * 0.9), dz = (1.1 - i) * 0.075, X = 0.17, w = (x, y) => [i + 1, smooth(0.17, 0.42, abs(x)) * s, 0, 0.28], A = [s * X, 0.125, z], K = [s * (X + 0.125 * out), 0.215, z + dz * 0.45], W = [s * (X + 0.225 * out), 0.115, z + dz * 0.85], E = [s * (X + 0.275 * out), 0.0, z + dz * 1.05]; const c = (x, y) => y < 0.03 ? tipc : noise3(x * 30, y * 30, z * 9) > 0.3 ? pale : red;
      B.add(tube([[...A, 0.026, 0.018], [(A[0] + K[0]) / 2, 0.178, (A[2] + K[2]) / 2, 0.028, 0.017], [...K, 0.021, 0.015]], { wide: [0, 1, 0], sides: n, steps: st }), { c, w }); B.add(tube([[...K, 0.020, 0.016], [(K[0] + W[0]) / 2, 0.172, (K[2] + W[2]) / 2, 0.021, 0.013], [...W, 0.014, 0.011]], { wide: [s, 0, 0], sides: n, steps: st }), { c, w }); B.add(tube([[...W, 0.015, 0.011], [(W[0] + E[0]) / 2, 0.055, (W[2] + E[2]) / 2, 0.010, 0.008], [...E, 0.001]], { wide: [s, 0, 0], sides: 5, steps: 2 }), { c, w }); }
    // arm, wrist, hand and its two fingers, the right one larger
    const g = s > 0 ? 1.14 : 0.94, w = (x, y, z) => [0, 0, s * smooth(0.10, 0.20, z), 0.34], P = (x, y, z) => [s * x, 0.11 + (y - 0.11) * g, 0.12 + (z - 0.12) * g], c = (x, y, z, a, b) => b < -0.45 ? pale : noise3(x * 26, y * 26, z * 26) > 0.35 ? '#c96a3e' : red, d = (x, y, z) => z > 0.12 + 0.205 * g ? tipc : z > 0.12 + 0.17 * g ? '#8a4a34' : c(x, y, z, 0, 0);
    B.add(tube([[...P(0.13, 0.11, 0.08), 0.026], [...P(0.205, 0.125, 0.145), 0.033, 0.027], [...P(0.225, 0.13, 0.185), 0.026]], { sides: n, steps: st }), { c, w }); B.add(tube([[...P(0.228, 0.130, 0.175), 0.022], [...P(0.205, 0.138, 0.215), 0.054 * g, 0.034 * g], [...P(0.165, 0.137, 0.255), 0.060 * g, 0.036 * g], [...P(0.130, 0.128, 0.285), 0.040 * g, 0.026 * g]], { wide: [0, 1, 0], sides: n + 2, steps: st + 1 }), { c, w });
    B.add(tube([[...P(0.146, 0.156, 0.272), 0.024 * g, 0.018 * g], [...P(0.103, 0.176, 0.318), 0.017 * g, 0.014 * g], [...P(0.060, 0.152, 0.345), 0.002]], { sides: n, steps: st + 1 }), { c: d, w }); B.add(tube([[...P(0.136, 0.110, 0.276), 0.020 * g, 0.016 * g], [...P(0.090, 0.098, 0.316), 0.014 * g, 0.012 * g], [...P(0.055, 0.112, 0.338), 0.002]], { sides: n, steps: st + 1 }), { c: d, w });
    B.add(tube([[s * 0.050, 0.150, 0.110, 0.012], [s * 0.060, 0.195, 0.128, 0.008], [s * 0.066, 0.226, 0.136, 0.010]], { sides: 6, steps: 2 }), { c: red, w: [5, s, 0, 0.4] }); B.add(put(ball(0.0175, 9, 7), s * 0.067, 0.238, 0.138, 1, 1.15, 1), { c: '#0b0a0c', w: [5, s, 0, 1] });
    B.add(tube([[s * 0.022, 0.135, 0.130, 0.003], [s * 0.040, 0.165, 0.190, 0.002], [s * 0.075, 0.170, 0.235, 0.0008]], { sides: 3, steps: 2 }), { c: '#c06a45', w: [5, s, 0, 0] });
  }
  return B.build();
});
/** drum: the claws beat, one after the other. A crab that walks moves its legs as far as it goes, never on the spot */
export const crabMat = drum => keep('crabMat' + !!drum, () => { const beat = { uBeat: { value: new THREE.Vector2(0, 0) } }, m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.08, key: 'crab' + !!drum, uni: beat, pars: 'varying vec4 vHard;',
  extraVert: `{ vec3 nn = normal; float leg = aW.x, side = sign(aW.y), go = ${drum ? 'uTimeV*2.0' : 'dot(sysM[3].xyz, vec3(9.0, 0.0, 9.0))'}; vHard = vec4(position, aW.w);
      if (leg > 0.5 && leg < 4.5) { float a = go + leg*1.9 + side*1.3, k = abs(aW.y)*${drum ? '0.12' : '1.0'}; transformed += vec3(cos(a)*0.030*side, max(sin(a), 0.0)*0.045, sin(a)*0.030)*k; } else if (leg > 4.5) transformed.xz += vec2(sin(uTimeV*1.3 + side), cos(uTimeV*1.7))*0.012*smoothstep(0.15, 0.24, position.y);
      if (abs(aW.z) > 0.001) { float s = sign(aW.z), k = abs(aW.z), up = ${drum ? 's > 0.0 ? uBeat.x : uBeat.y' : '0.10 + 0.10*sin(uTimeV*0.9 + s + sysM[3].x)'}; vec3 v0 = vec3(s*0.18, 0.11, 0.12); transformed = mix(transformed, rotX(transformed - v0, -up) + v0, k); nn = normalize(mix(nn, rotX(nn, -up), k)); }
      vNormal = normalize(mat3(viewMatrix)*mat3(sysM)*nn); }`,
  surf: `vec3 q = vHard.xyz*150.0; vec3 c = floor(q), r = fract(sin(vec3(dot(c, vec3(12.99, 78.23, 37.72)), dot(c, vec3(39.35, 11.14, 83.16)), dot(c, vec3(73.16, 52.24, 9.15))))*43758.5); float g = smoothstep(0.60, 0.1, length(q - c - 0.5 - (r - 0.5)*0.4))*smoothstep(1.2, 0.4, length(fwidth(q)))*step(vHard.w, 0.9); float bl = texture2D(tNoise, vHard.xz*1.1 + vHard.y*0.7).r; diffuseColor.rgb *= (0.80 + 0.76*bl)*(0.84 + 0.50*g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.36, 0.20)*(0.5 + bl), 0.30*smoothstep(0.55, 0.75, bl)*step(vHard.w, 0.9)); sysN = normalize(sysN + (r - 0.5)*0.45*g); roughnessFactor = 1.0 - 0.8*vHard.w;` });
  m.userData.beat = beat.uBeat.value; return declare(m, `attribute vec4 aW; varying vec4 vHard; uniform vec2 uBeat; ${TURNS}`); });

// ---------- the old carp ----------
/** nose towards +z, 3.5 long. aU: metres along, turn round the body 0..1, 0 body 1 fin, how far it bends. Two meshes: the body, and the fins that let the light through */
export function carpGeo(level) {
  const n = [18, 26, 40][level], m = [12, 16, 24][level], R = [[1.76, 0.03, 0.03, -0.10], [1.70, 0.12, 0.10, -0.10], [1.50, 0.235, 0.215, -0.045], [1.20, 0.33, 0.33, 0.0], [0.80, 0.40, 0.45, 0.01], [0.30, 0.42, 0.50, 0.0], [-0.25, 0.37, 0.45, 0.0], [-0.80, 0.26, 0.33, 0.02], [-1.25, 0.14, 0.21, 0.03], [-1.55, 0.085, 0.165, 0.03], [-1.72, 0.03, 0.17, 0.03]], cv = i => new THREE.CatmullRomCurve3(R.map(q => V(q[0], q[1 + i], 0)), false, 'centripetal'), X = cv(0), Y = cv(1), M = cv(2), aU = [];
  const body = sheet(n, m, (u, v) => { const x = X.getPoint(u), y = Y.getPoint(u).y, o = M.getPoint(u).y, a = v * TAU, s = Math.sign(sin(a)) * Math.pow(abs(sin(a)), 0.92); aU.push(1.76 - x.x, v, 0, smooth(0.9, -1.7, x.x)); return [cos(a) * x.y, o + s * y * (s > 0 ? 1 : 0.94), x.x]; }, true); body.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 4)); body.userData.live = true;
  const P = [], U = [], I = [], fin = (nu, nv, f, bend) => { const o = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv, 1, bend(i / nu, j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j; I.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } }, a = [4, 6, 9][level], b = [3, 4, 6][level]; // u: from ray to ray, v: from the body to the edge
  for (const s of [-1, 1]) { fin(a, b, (u, v) => { const g = lerp(-0.35, 1.05, u), l = v * lerp(0.85, 0.62, u * u); return [s * (0.29 + cos(g) * l), -0.17 - v * v * 0.16 - 0.05 * sin(u * 9) * v, 0.92 - 0.30 * u - sin(g) * l - 0.15 * v]; }, (u, v) => -s * v); fin(a - 1, b, (u, v) => { const l = v * lerp(0.46, 0.30, u); return [s * (0.17 + l * 0.75), -0.36 - l * 0.45, 0.05 - u * 0.20 - l * 0.7]; }, (u, v) => -s * v * 0.6); }
  fin(a + 4, b, (u, v) => { const z = 0.62 - u * 1.35, h = 0.44 * Math.pow(sin(Math.PI * Math.pow(0.10 + 0.88 * u, 0.62)), 0.8); return [0, 0.40 - 0.12 * u * u + v * h, z - v * 0.26 * h * 2]; }, (u, v) => 0.5 + v * 0.1); fin(a - 1, b, (u, v) => [0, -0.27 + u * 0.06 - v * 0.33 * (1 - u * 0.4), -0.92 - u * 0.22 - v * 0.26], () => 0.8);
  for (const s of [-1, 1]) for (const [y, l, r] of [[-0.17, 0.42, 0.017], [-0.10, 0.24, 0.012]]) fin(2, a, (u, v) => { const w = u * TAU, R = r * (1 - v * 0.75); return [s * (0.10 + v * 0.16 + sin(v * 3) * 0.05) + cos(w) * R, y - l * v * (0.6 + v * 0.4) + sin(w) * R, 1.64 + 0.10 * sin(v * 3.1)]; }, () => 0);
  fin(a * 2, b + 2, (u, v) => { const w = u * 2 - 1, l = lerp(0.42, 1.02, Math.pow(abs(w), 1.15)); return [0.02 * sin(u * 14) * v, 0.03 + w * (0.15 + v * 0.62), -1.60 - v * l]; }, (u, v) => 1 + v * 0.7);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4)); g.setIndex(I); g.computeVertexNormals(); return [body, g];
}
const SWIM = 'float wv = aU.w; transformed.x += aU.z < 0.5 || aU.w > 0.45 ? sin(uTimeV*uGo.x - position.z*1.7)*0.17*wv*wv*uGo.y + uGo.z*(position.z*position.z*0.10 - 0.05) : 0.0; if (aU.z > 0.5 && position.y < 0.1 && abs(position.x) > 0.12) transformed.y += sin(uTimeV*2.1 + position.x)*0.16*abs(aU.w); vK = aU; vP = position;';
export function carpMats() {
  const go = { uGo: { value: V(3, 1, 0) } }, vary = 'attribute vec4 aU; varying vec4 vK; varying vec3 vP; uniform vec3 uGo;', pars = `varying vec4 vK; varying vec3 vP; vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); } float nz(vec2 p){ return texture2D(tNoise, p).r; }
    vec3 koi(vec3 p){ float a = nz(p.zy*vec2(0.20, 0.12) + p.x*0.10 + vec2(0.62, 0.21)) + 0.22*(nz(p.zx*0.5 + 0.2) - 0.5); vec3 c = mix(rgb(246.0, 240.0, 228.0), mix(rgb(244.0, 128.0, 48.0), rgb(232.0, 88.0, 28.0), smoothstep(-0.2, 0.4, p.y)), smoothstep(0.535, 0.555, a + 0.09*smoothstep(-0.2, 0.4, p.y))); return c; }`;
  const body = patch(new THREE.MeshStandardMaterial({ roughness: 0.3 }), { rim: 0.12, key: 'carp', uni: go, pars, extraVert: SWIM, surf: `
      vec3 p = vP; float along = vK.x, hd = smoothstep(0.62, 0.70, along + 0.10*p.y), ring = vK.y; vec2 u = vec2(along/0.062, ring*30.0), dd = vec2(0.0), id = vec2(0.0); float i0 = floor(u.x), l = 1.0, below = 1.0; for (int k = 2; k >= 0; k--) { float i = i0 - float(k), y = u.y + 0.5*mod(i, 2.0); vec2 d = vec2((u.x - i)/2.1, (fract(y) - 0.5)/0.60); float q = length(d); if (q < 1.0) { l = q; dd = d; id = vec2(i, floor(y)); break; } below = min(below, q - 1.0); }
      float fine = 1.0 - smoothstep(0.25, 0.9, length(fwidth(u))), rnd = fract(sin(dot(id, vec2(12.9, 78.2)))*43758.5); vec3 mid = p; vec3 c = koi(mid + vec3(0.0, 0.0, dd.x*0.06*hd));
      c *= mix(1.0, (0.80 + 0.12*rnd + 0.34*smoothstep(0.55, 0.92, l)) * (1.0 - 0.45*smoothstep(0.90, 1.0, l)) * mix(0.55, 1.0, smoothstep(0.0, 0.30, below)), hd*fine);
      c = mix(c, rgb(250.0, 240.0, 226.0), 0.75*smoothstep(-0.12, -0.36, p.y)); vec3 ax = normalize(cross(sysN, vec3(0.0, 1.0, 0.0)) + 1e-4); sysN = normalize(sysN + (ax*dd.x*0.16 + vec3(0.0, dd.y*0.20, 0.0))*hd*fine);
      float gill = smoothstep(0.035, 0.0, abs(length(vec2(p.z - 1.32, p.y*0.85 + 0.03)) - 0.42))*step(p.z, 1.25)*smoothstep(0.36, 0.2, abs(p.y)); c *= 1.0 - 0.45*gill; float mouth = smoothstep(0.018, 0.004, abs(p.y + 0.105 + 0.6*(1.72 - p.z)*(1.72 - p.z)))*step(1.50, p.z); c = mix(c, rgb(120.0, 52.0, 40.0), mouth*0.8);
      vec2 e = vec2(p.z - 1.43, p.y - 0.055); float ed = length(e)*step(0.10, abs(p.x)) + step(abs(p.x), 0.10); c = mix(c, rgb(205.0, 158.0, 60.0), smoothstep(0.070, 0.062, ed)); c = mix(c, vec3(0.004), smoothstep(0.042, 0.036, ed)); c = mix(c, c*0.4, smoothstep(0.014, 0.0, abs(ed - 0.070))); 
      diffuseColor.rgb = c; roughnessFactor = mix(0.30, 0.12, step(ed, 0.066)) + 0.10*(1.0 - hd); metalnessFactor = 0.0; totalEmissiveRadiance += c*0.05;` });
  const fin = patch(new THREE.MeshStandardMaterial({ roughness: 0.35, side: THREE.DoubleSide, transparent: true, depthWrite: false }), { rim: 0.10, key: 'carpfin', uni: go, pars, extraVert: SWIM, surf: `
      float v = vK.y, ray = abs(fract(vK.x*13.0) - 0.5)*2.0; vec3 b = koi(vP); vec3 c = mix(b, rgb(255.0, 226.0, 200.0), smoothstep(0.0, 0.7, v)*0.7); float rib = smoothstep(0.55, 0.95, ray); c *= 0.75 + 0.40*rib; diffuseColor.rgb = c; diffuseColor.a = mix(0.95, 0.34 + 0.40*rib, smoothstep(0.0, 0.45, v))*smoothstep(1.0, 0.93 - 0.10*fract(sin(floor(vK.x*13.0)*7.7)*43.7), v); totalEmissiveRadiance += c*uKeyCol*0.05*(1.0 - uNight*0.6);` });
  return [declare(body, vary), declare(fin, vary), go.uGo.value];
}
