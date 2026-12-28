// What is dreamt: jellyfish of clear water that swim in the wind, a true volume of cloud, a tall ship that is nothing but moving mist.
import * as THREE from 'three';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { rng, clamp, lerp, smooth, noise3 } from './core/noise.js';

const { abs, sin, cos, min, max, hypot, pow, PI } = Math, TAU = PI * 2;
const HEAD = `${SKY_GLSL}\n${HAZE_GLSL}\nuniform sampler2D tNoise; uniform vec3 uKeyDir, uKeyCol; vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }
  float dusk(){ return max(uNight, 1.0 - smoothstep(0.03, 0.30, uSunDir.y)); }`;
// colours are kept apart from their opacity until the tone is set, then laid down multiplied. solid: how much of what is behind they hide; under 1 they shine a little by themselves
const LAY = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb*gl_FragColor.a, gl_FragColor.a*uSolid);`;
const clear = (o, solid = 1) => Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, ...o, fragmentShader: `uniform float uSolid; ${o.fragmentShader}`, uniforms: { ...uniforms, uSolid: { value: solid }, ...o.uniforms } }));
/** pieces of a surface told as grids, with four numbers of their own at every point */
class Cloth { constructor() { this.P = []; this.K = []; this.I = []; }
  grid(nu, nv, f, ring = false) { const o = this.P.length / 3, m = ring ? nv : nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j < m; j++) { const q = f(i / nu, j / nv); this.P.push(q[0], q[1], q[2]); this.K.push(q[3], q[4], q[5], q[6]); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * m + j, b = o + i * m + (j + 1) % m; this.I.push(a, a + m, b, b, a + m, b + m); } }
  line(L, r, k, sides = 3, seg = 1) { for (let q = 0; q < L.length - 1; q++) { const a = new THREE.Vector3(...L[q]), d = new THREE.Vector3(...L[q + 1]).sub(a), n = new THREE.Vector3(0.3, 0.2, 1).cross(d).normalize(), b = d.clone().cross(n).normalize(); this.grid(seg, sides, (u, v) => { const w = v * TAU, R = lerp(r[0], r[1], (q + u) / (L.length - 1)); return [a.x + d.x * u + (n.x * cos(w) + b.x * sin(w)) * R, a.y + d.y * u + (n.y * cos(w) + b.y * sin(w)) * R, a.z + d.z * u + (n.z * cos(w) + b.z * sin(w)) * R, ...k]; }, true); } }
  /** a soft round light or puff that always looks at the eye */
  puff(x, y, z, r, k) { const o = this.P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.P.push(x, y, z); this.K.push(k, r, a, b); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo(inst) { const g = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 4)); g.setIndex(this.I); g.computeVertexNormals(); return g; } }

// ---------- jellyfish ----------
/** aK: what it is (0 bell, 1 under the bell, 2 heart, 3 arms, 4 threads), how far from the crown or down the arm, a turn, a side */
export function jellies(n, spread, R = rng(515), level = 2) {
  const near = body(R, level), far = level ? body(rng(517), 0) : near, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / n) * spread; A.set([cos(a) * r, 0, sin(a) * r, 0.75 + pow(R(), 1.6) * 1.75], i * 4); B.set([i % 3, R(), R(), R()], i * 4); } const aA = new THREE.InstancedBufferAttribute(A, 4), aB = new THREE.InstancedBufferAttribute(B, 4); for (const g of [near, far]) { g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.instanceCount = n; }
  const m = new THREE.Mesh(near, clear({
    vertexShader: `attribute vec4 aK, aA, aB; uniform float uTime; varying vec3 vN, vW; varying vec4 vK, vB; varying float vS;
      void main(){ float kd = aK.x, u = aK.y, ph = aB.w*6.2832, T = uTime*(1.35 - aA.w*0.22) + ph, up = 0.5 + 0.5*sin(uTime*0.11 + ph*3.0); vec3 p = position, n = normal;
        // the bell closes fast and opens slowly; its rim comes after its crown, the arms after the rim
        float lag = kd < 1.5 ? u*0.9 : kd < 2.5 ? 0.3 : kd < 3.5 ? 0.4 : 0.9, c = pow(0.5 + 0.5*sin(T - lag), 1.8), rim = kd < 1.5 ? u : kd > 3.5 ? 1.0 : 0.25; p.xz *= 1.0 - 0.30*c*rim*rim + 0.05*(1.0 - rim); p.y += (kd < 1.5 ? 0.13*c*(1.0 - u) - 0.10*c*u*u : 0.0);
        if (kd > 2.5) { float d = -p.y, s = kd > 3.5 ? 0.30 : 0.16; float cc = pow(0.5 + 0.5*sin(T - 0.9 - d*1.1), 1.8); p.xz *= 1.0 - (kd > 3.5 ? 0.22*u + 0.12*cc*u : 0.05*cc); p.x += (sin(uTime*0.8 + ph + d*1.5) + 0.4*sin(uTime*1.7 + aK.z*30.0 + d*3.1))*s*u; p.z += (cos(uTime*0.7 + ph + d*1.3) + 0.4*cos(uTime*1.5 + aK.z*40.0 + d*2.7))*s*u; p.y += 0.10*cc*u; }
        vec3 o = aA.xyz; o.x += sin(uTime*0.07 + ph)*3.0; o.z += cos(uTime*0.06 + ph)*3.0; o.y = -0.4 + up*up*(4.0 + 9.0*fract(aB.w*7.3)) + sin(T - 0.7)*0.16*aA.w; float tx = 0.20*sin(uTime*0.13 + ph*2.0), tz = 0.20*cos(uTime*0.11 + ph*5.0); // they lean the way they go
        p.xy = mat2(cos(tx), sin(tx), -sin(tx), cos(tx))*p.xy; p.yz = mat2(cos(tz), sin(tz), -sin(tz), cos(tz))*p.yz; vec4 w = modelMatrix*vec4(o + p*aA.w, 1.0); vW = w.xyz; vN = n; vK = aK; vB = aB; vS = c; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD} varying vec3 vN, vW; varying vec4 vK, vB; varying float vS;
      void main(){ vec3 v = vW - cameraPosition; float l = length(v); v /= l; vec3 n = normalize(vN + vec3(0.0, 1e-4, 0.0)); if (dot(n, v) > 0.0) n = -n; float nv = abs(dot(n, v)), f = clamp(1.0 - nv, 0.0, 1.0), dk = dusk(), kd = vK.x, u = vK.y, a, near = 1.0 - smoothstep(30.0, 90.0, l);
        vec3 sky = skyBase(normalize(vec3(n.x, abs(n.y)*0.6 + 0.35, n.z))), through = pow(max(dot(v, uKeyDir), 0.0), 3.0)*uKeyCol*0.45, day = sky*0.85 + uKeyCol*(0.08 + 0.16*max(dot(n, uKeyDir), 0.0)) + through;
        vec3 tint = vB.x < 0.5 ? rgb(196.0, 226.0, 255.0) : vB.x < 1.5 ? rgb(255.0, 232.0, 236.0) : rgb(200.0, 246.0, 232.0), warm = vB.x < 0.5 ? rgb(255.0, 178.0, 122.0) : vB.x < 1.5 ? rgb(255.0, 138.0, 150.0) : rgb(255.0, 214.0, 130.0), cold = vB.x < 0.5 ? rgb(120.0, 190.0, 255.0) : vB.x < 1.5 ? rgb(210.0, 160.0, 255.0) : rgb(120.0, 255.0, 224.0), c;
        if (kd < 0.5) { float ang = vK.z*6.2832, ray = pow(0.5 + 0.5*cos(ang*16.0), 24.0)*smoothstep(0.18, 0.4, u)*near, net = texture2D(tNoise, vec2(vK.z*4.0, u*0.9)).b, rim = smoothstep(0.90, 0.985, u), spot = smoothstep(0.62, 0.74, texture2D(tNoise, vec2(vK.z*5.0, u*1.1 + 0.3)).a)*(1.0 - smoothstep(0.3, 0.75, u))*near;
          a = 0.055 + 0.62*pow(f, 2.4) + 0.16*ray + 0.05*smoothstep(0.16, 0.02, net)*near + 0.30*rim + 0.12*spot; c = tint*day; vec3 h = normalize(uKeyDir - v); float sp = pow(max(dot(n, h), 0.0), 160.0)*2.0 + pow(max(dot(n, h), 0.0), 18.0)*0.10; c += uKeyCol*sp; a = min(a + sp*0.5, 0.95); c += cold*(0.55*rim + 0.35*pow(f, 2.0) + 0.25*ray)*dk; vec3 r = reflect(v, n); c += skyBase(vec3(r.x, abs(r.y), r.z))*pow(f, 4.0)*0.5; }
        else if (kd < 1.5) { a = 0.05 + 0.22*pow(f, 1.6) + 0.10*smoothstep(0.7, 1.0, u); c = mix(tint, warm, 0.35)*day + warm*exp(-u*u*7.0)*(0.10 + 0.75*dk); a += exp(-u*u*7.0)*0.16; }
        else if (kd < 2.5) { a = 0.16 + 0.42*smoothstep(0.1, 0.8, nv); float gr = texture2D(tNoise, vec2(u*0.8, vK.z + vN.y*0.2)).r; c = warm*(0.65 + 0.7*gr)*(day*0.75 + 0.10) + warm*(0.10 + 1.25*dk)*(0.75 + 0.45*vS); }
        else if (kd < 3.5) { float e = abs(vK.w), gr = texture2D(tNoise, vec2(vK.w*0.2 + vK.z, u*0.8)).r; a = (0.22 + 0.30*smoothstep(0.55, 1.0, e) + 0.25*f)*(1.0 - u*0.75)*(0.6 + 0.7*gr); c = mix(warm, tint*0.9, 0.45 + 0.4*u)*day + mix(warm, cold, u)*dk*0.55*(1.0 - u*0.6); }
        else { float bead = smoothstep(0.55, 0.9, sin(u*vK.w*26.0 + vK.z*20.0))*near; a = (0.34 + 0.26*bead)*(1.0 - u*0.85)*mix(0.6, 1.0, near); c = tint*day + cold*dk*(0.45 + 0.6*bead); }
        vec4 air = sysHaze(v, l, cameraPosition.y); a *= 1.0 - air.w; c = mix(c, air.rgb, air.w*0.6); a *= smoothstep(0.6, 2.2, l); gl_FragColor = vec4(max(c, 0.0), clamp(a, 0.0, 1.0)); ${LAY} }` }, 0.6));
  near.boundingSphere = far.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), spread + 14); m.userData.live = true; m.name = 'meduses'; /* never drawn behind our back */ m.userData.look = d => { const g = d < 55 ? near : far; if (m.geometry !== g) m.geometry = g; }; m.renderOrder = 4; return m;
}
/** one jellyfish; the coarse one (level 0) is also what is drawn from far */
function body(R, level) {
  const S = new Cloth(), na = [22, 30, 40][level], bell = (t, k) => { const a = t * 1.78; return [sin(min(a, 1.62)) * (1 - 0.05 * smooth(0.9, 1, t)) * k, (cos(a) * 0.72 + 0.10) * k - (1 - k) * 0.25]; }, arm = [5, 7, 10][level];
  // threads as fine as hair, then the frilled arms, the heart, the bell from inside, the bell
  const nt = [14, 20, 28][level]; for (let i = 0; i < nt; i++) { const a = (i + 0.5) / nt * TAU, L = 1.7 + R() * 2.3, w = 0.011 + R() * 0.007, sd = R(); S.grid(arm, 1, (u, v) => [cos(a) * 0.93 - sin(a) * (v - 0.5) * 2 * w * (1 - u * 0.6), -0.06 - u * L, sin(a) * 0.93 + cos(a) * (v - 0.5) * 2 * w * (1 - u * 0.6), 4, u, sd, L]); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, L = 1.5 + R() * 0.8, sd = R(); S.grid(arm + 3, level ? 4 : 2, (u, v) => { const w = (0.05 + 0.20 * sin(min(u * 1.5, 1) * PI * 0.5) * (1 - u * 0.85)) * (v * 2 - 1), fr = abs(v * 2 - 1) * 0.10 * sin(u * 34 + v * 5 + i) * (1 - u * 0.5), r = 0.16 + 0.10 * u; return [cos(a) * (r + fr) - sin(a) * w, 0.16 - u * L, sin(a) * (r + fr) + cos(a) * w, 3, u, sd, v * 2 - 1]; }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; S.grid([6, 8, 12][level], [3, 4, 6][level], (u, v) => { const q = (u - 0.5) * 4.6, r = 0.18, w = v * TAU, R1 = 0.040 * sin(PI * clamp(u * 0.96 + 0.02)) ** 0.5, x = cos(q) * (r + cos(w) * R1), y = sin(q) * (r + cos(w) * R1); return [cos(a) * (0.33 - x) - sin(a) * y, 0.40 + sin(w) * R1 * 1.3 - x * 0.25, sin(a) * (0.33 - x) + cos(a) * y, 2, u, i / 4, 0]; }, true); }
  S.grid([3, 5, 6][level], na, (u, v) => { const [r, y] = bell(u, 0.86); return [cos(v * TAU) * r, y, sin(v * TAU) * r, 1, u, v, 0]; }, true);
  S.grid([6, 9, 12][level], na, (u, v) => { const [r, y] = bell(u, 1), l = u > 0.9 ? 1 - 0.035 * (1 - abs(cos(v * TAU * 8))) * smooth(0.9, 1, u) : 1; return [cos(v * TAU) * r * l, y, sin(v * TAU) * r * l, 0, u, v, 0]; }, true);
  return S.geo(true);
}

// ---------- the cloud ----------
export const HALF = [16, 5.2, 11.5]; const REACH = 3;
const PUFFS = [[0, 0.2, 0, 5.2], [5.6, 0.0, 1.2, 4.3], [-6.0, 0.1, -0.6, 4.5], [2.4, -0.4, 4.6, 3.7], [-2.8, -0.4, 4.6, 3.6], [2.2, -0.2, -4.6, 3.8], [-3.2, -0.4, -4.4, 3.5], [10.2, -0.9, 0.2, 2.9], [-10.4, -0.8, 0.9, 3.0], [6.8, -0.9, 5.2, 2.6], [-7.6, -1.0, -4.6, 2.5], [-7.2, -0.9, 4.6, 2.5], [7.4, -0.8, -3.8, 2.6], [13.0, -1.5, 0.8, 1.6], [-13.2, -1.4, 0.3, 1.6], [0.3, -0.9, 7.6, 2.2]];
/** how far a point is from the skin of the cloud, in metres (inside: below zero) */
const vapour = (x, y, z) => { let s = 0; for (const [a, b, c, r] of PUFFS) { const dx = x - a, dy = (y - b) * 1.55, dz = z - c; s += Math.exp((r - Math.sqrt(dx * dx + dy * dy + dz * dz)) * 1.5); } let d = -Math.log(s + 1e-9) / 1.5 * 0.8; if (d < 2.4 && d > -2.8) { const n = abs(noise3(x * 0.34, y * 0.42 + 5, z * 0.34)), n2 = abs(noise3(x * 0.80 + 9, y * 0.9, z * 0.80)); d += 0.85 - 2.3 * n * smooth(-3, 0, y) - 0.8 * n2; } const base = -2.35 - y + 0.4 * noise3(x * 0.3, 2, z * 0.3); return d > base ? d : lerp(d, base, 0.85); };
/** the height of the top of the cloud above (x, z) */
export const cloudTop = (x, z) => { let y = HALF[1]; while (y > -2 && vapour(x, y, z) > 0) y -= 0.1; return y; };
export function cloudMesh(level) {
  const [w, h, d] = [[34, 14, 24], [42, 18, 30], [48, 21, 34]][level], D = new Uint8Array(w * h * d * 2); for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) { let sum = 0; for (let j = h - 1; j >= 0; j--) { const f = vapour(((i + 0.5) / w * 2 - 1) * HALF[0], ((j + 0.5) / h * 2 - 1) * HALF[1], ((k + 0.5) / d * 2 - 1) * HALF[2]), o = (k * w * h + j * w + i) * 2; D[o] = clamp(f / REACH * 0.5 + 0.5) * 255; D[o + 1] = Math.exp(-sum * 0.42) * 255; sum += clamp(0.4 - f) * HALF[1] * 2 / h; } }
  const T = new THREE.Data3DTexture(D, w, h, d); T.format = THREE.RGFormat; T.minFilter = T.magFilter = THREE.LinearFilter; T.unpackAlignment = 1; T.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.BoxGeometry(...HALF.map(q => q * 2)), clear({ side: THREE.BackSide, uniforms: { uVol: { value: T } }, defines: { STEPS: [14, 22, 34][level], FINE: level },
    vertexShader: 'varying vec3 vP; flat varying vec3 vE, vS; uniform vec3 uKeyDir; void main(){ vP = position; mat3 r = transpose(mat3(modelMatrix)); vE = r*(cameraPosition - modelMatrix[3].xyz); vS = r*uKeyDir; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: `precision highp sampler3D; ${HEAD} uniform sampler3D uVol; uniform mat4 modelMatrix, projectionMatrix; varying vec3 vP; flat varying vec3 vE, vS; const vec3 H = vec3(${HALF.map(q => q.toFixed(2)).join(', ')});
      vec2 vol(vec3 p){ vec2 q = texture(uVol, p/H*0.5 + 0.5).rg; return vec2((q.x*2.0 - 1.0)*${REACH.toFixed(1)}, q.y); }
      void main(){ vec3 v = vP - vE; float far = length(v); v /= far; vec3 iv = 1.0/(abs(v) + 1e-5)*sign(v + 1e-6), a0 = (-H - vE)*iv, b0 = (H - vE)*iv, lo = min(a0, b0), hi = max(a0, b0); float t0 = max(max(max(lo.x, lo.y), lo.z), 0.0), t1 = min(min(hi.x, hi.y), hi.z); if (t1 <= t0) discard;
        float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t = t0 + 0.02, a = 0.0, hit = t1, tr = uTime*0.012; vec3 c = vec3(0.0); float mu = dot(v, vS), hg = 0.55 + 0.75*pow(max(mu, 0.0), 6.0) + 0.25*max(-mu, 0.0); bool in1 = false;
        vec3 top = skyBase(vec3(0.0, 1.0, 0.0)), side = skyBase(normalize(vec3(-uKeyDir.x, 0.25, -uKeyDir.z))), low = uHor*0.55 + uMid*0.25;
        for (int i = 0; i < STEPS; i++) { if (t > t1 || a > 0.985) break; vec3 p = vE + v*t; vec2 s = vol(p); if (s.x > 1.3) { t += max(s.x - 0.9, 0.35); continue; } if (!in1) { in1 = true; t += (j - 0.5)*0.35; p = vE + v*t; s = vol(p); }
          float dd = s.x;
          #if FINE > 0
          float n1 = texture2D(tNoise, p.xz*0.040 + vec2(p.y*0.050 + tr, tr*0.6)).r, n2 = texture2D(tNoise, p.zy*vec2(0.075, 0.085) + vec2(p.x*0.05 - tr*1.5, 0.3)).r; dd += (0.5 - n1)*1.7 + (0.5 - n2)*1.3;
          #endif
          #if FINE > 1
          dd += (0.5 - texture2D(tNoise, p.xy*0.24 + vec2(p.z*0.19 - tr*3.0, 0.0)).r)*0.55;
          #endif
          float den = smoothstep(0.42, -0.60, dd); if (den > 0.004) { float st = FINE > 1 ? 0.26 : FINE > 0 ? 0.38 : 0.6, k = 1.0 - exp(-den*den*st*4.2); float s1 = vol(p + vS*0.8).x + (dd - s.x)*0.6, s2 = vol(p + vS*2.2).x; float sh = exp(-max(0.45 - s1, 0.0)*1.35 - max(0.3 - s2, 0.0)*0.75), pw = 0.72 + 0.28*smoothstep(0.0, 0.8, den);
            vec3 L = uKeyCol*sh*hg*0.36*pw + mix(side, top, 0.45)*(0.10 + 0.40*s.y) + low*(0.06 + 0.14*smoothstep(1.5, -2.5, p.y)); c += (1.0 - a)*k*L; if (a < 0.4 && a + (1.0 - a)*k >= 0.4) hit = t; a += (1.0 - a)*k; t += st; } else t += max(0.22, dd*0.55); }
        if (a < 0.012) discard; c /= a; a = min(a*1.02, 1.0); vec3 w = (modelMatrix*vec4(vE + v*hit, 1.0)).xyz, vw = w - cameraPosition; float l = length(vw); vw /= l; vec4 air = sysHaze(vw, l, cameraPosition.y); c = mix(c, air.rgb, air.w); vec4 q = projectionMatrix*viewMatrix*vec4(w, 1.0); gl_FragDepth = clamp(q.z/q.w*0.5 + 0.5, 0.0, 1.0); gl_FragColor = vec4(c, a); ${LAY} }` }));
  m.userData.live = true; m.castShadow = false; m.name = 'nuage'; m.renderOrder = 3; return m;
}

// ---------- the ship of mist ----------
/** aK: what it is (0 planks, 1 sail, 2 spars and ropes, 3 puff, 4 light), then: how dense, two places on it (the corners of a puff) */
export function shipMesh(level) {
  const S = new Cloth(), R = rng(309), L = 15.5, nu = [16, 26, 38][level], nv = [7, 10, 14][level];
  const W = k => 4.1 * pow(max(0, 1 - pow(abs(k), k > 0 ? 2.6 : 5)), 0.62) + 0.06, deck = k => 3.0 + 2.3 * k * k + 2.2 * smooth(-0.40, -0.50, k) + 1.5 * smooth(-0.70, -0.78, k) + 0.9 * smooth(0.62, 0.72, k), half = (k, v) => { const top = deck(k), a = v * PI / 2, x = W(k) * (pow(sin(a), 0.62) * (1 - 0.20 * smooth(0.55, 1, v))) , y = lerp(-1.6 + 1.2 * k * k, top, pow(v, 1.15)), z = k * L + (k > 0 ? (v - 0.4) * 2.4 * k ** 6 : (0.3 - v) * 1.6 * k ** 6); return [x, y, z]; };
  for (const s of [-1, 1]) S.grid(nu, nv, (u, v) => { const q = half(u * 2 - 1, v); return [q[0] * s, q[1], q[2], 0, 0.62 + 0.30 * smooth(0.9, 1, v), u, v]; }); // the two sides, then the decks
  S.grid(nu, 2, (u, v) => { const k = u * 2 - 1, q = half(k, 1); return [q[0] * (v * 2 - 1), q[1] - 0.7, q[2], 0, 0.4, u, v]; }); S.grid(3, 8, (u, v) => { const x = v * 2 - 1, w = W(-0.985) * 0.86; return [x * w * (1 + 0.15 * u), 2.2 + u * (deck(-1) - 1.4) - x * x * 0.6 * u, -L - 0.2 - u * 1.3, 0, 0.9, 0.5 + x * 0.1, u]; });
  const mast = [[-9.0, 15.5, 0.80], [0.2, 21, 1], [8.6, 17, 0.88]], sag = (a, b, d, n = 6) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - d * 4 * u * (1 - u), lerp(a[2], b[2], u)]; });
  for (const [z, h, s] of mast) { S.line([[0, 1, z], [0, h * 0.62, z - 0.25], [0, h + 2.4, z - 0.7]], [0.27, 0.07], [2, 1, 0, 0], 6, 2); S.grid(1, 8, (u, v) => [cos(v * TAU) * 0.85 * s, h * 0.60 + u * 0.35, z - 0.25 + sin(v * TAU) * 0.85 * s, 2, 0.9, 0, 0], true);
    for (let q = 0; q < 3; q++) { const y0 = 4.6 + q * (h - 4.2) * 0.34, hh = (h - 4.2) * 0.31, w = (5.6 - q * 1.25) * s, tilt = 0.10 * sin(q * 2 + z), zb = z + 0.35 - y0 * 0.03, yd = (x, y, k) => [x * cos(0.22), y + x * tilt * 0.35, k + x * sin(0.22)]; S.line([yd(-w, y0 + hh, zb), yd(0, y0 + hh + 0.08, zb), yd(w, y0 + hh, zb)], [0.10, 0.07], [2, 1, 0, 0], 5, 2);
      S.grid([5, 7, 10][level], [7, 10, 14][level], (u, v) => { const x = v * 2 - 1, foot = 0.10 * (1 - x * x) * u, b = (1 - x * x * 0.8) * sin(PI * pow(u, 0.8) * 0.86) * 1.75 * s; const p = yd(x * w * (0.94 + 0.05 * u), y0 + hh - u * hh * (0.98 - foot), zb + 0.1 + b); return [...p, 1, 0.92, v + q * 0.37 + z, u]; }); }
    for (const a of [-1, 1]) for (let q = 0; q < 4; q++) S.line([[a * (W(z / L) * 0.86), deck(z / L) - 0.1, z - 1.6 + q * 0.75], [a * 0.12, h * 0.62, z - 0.25]], [0.035, 0.03], [2, 0.75, 0, 0]); if (level) for (const a of [-1, 1]) for (let q = 1; q < 7; q++) { const u = q / 8, x = a * lerp(W(z / L) * 0.86, 0.12, u), y = lerp(deck(z / L), h * 0.62, u); S.line([[x, y, z - 1.6 * (1 - u) - 0.25 * u], [x, y, z + 0.65 * (1 - u) - 0.25 * u]], [0.022, 0.022], [2, 0.6, 0, 0]); } }
  const nose = [0, 9.4, 24.2]; S.line([[0, 4.6, 12.5], nose], [0.24, 0.07], [2, 1, 0, 0], 6, 3); const tops = mast.map(([z, h]) => [0, h + 0.5, z - 0.6]); for (const [a, b, d] of [[tops[2], nose, 0.4], [tops[1], [0, 9, 8.4], 0.4], [tops[1], tops[2], 0.9], [tops[0], tops[1], 0.9], [tops[0], [0, 8, -15.6], 0.3]]) S.line(sag(a, b, d), [0.035, 0.035], [2, 0.8, 0, 0]);
  for (const [t, a, b] of [[0, 0.92, 0.10], [1, 0.70, 0.42]]) S.grid(8, 5, (u, v) => { const A = [0, lerp(tops[2][1] - 1, nose[1], a), lerp(tops[2][2], nose[2], a)], B = [0, lerp(tops[2][1], nose[1], b), lerp(tops[2][2], nose[2], b)], C = [0.4, 6.2 + t, 12.5 - t * 2.4], p = [0, 1, 2].map(i => lerp(lerp(A[i], B[i], u), C[i], v * (1 - 0.12 * sin(u * PI)))); p[0] += 1.1 * sin(PI * u) * sin(PI * min(v * 1.1, 1)); return [...p, 1, 0.75, u + t * 0.4, v]; });
  const windows = [[-1.6, 5.3, -16.4], [0, 5.5, -16.6], [1.6, 5.3, -16.4], [-3.4, 4.6, -12.5], [3.4, 4.6, -12.5], [-3.6, 4.5, -10.4], [3.6, 4.5, -10.4]], lamps = [[0, 10.4, -16.8, 1], [0, 6.0, 15.4, 0.75], [0, 13.8, 0.2, 0.7], [-1.2, 4.8, 3.4, 0.7], [1.4, 4.9, -4.2, 0.7]];
  const np = [16, 26, 40][level]; for (let i = 0; i < np; i++) { const u = (i + R()) / np, k = u * 2.5 - 1.55, s = i % 2 ? 1 : -1, r = 1.5 + R() * 1.9; S.puff(s * (W(clamp(k, -1, 1)) * 0.75 + R() * 2.0 + (k < -1 ? R() * 2 : 0)), 0.2 + R() * 1.1, k * L, r, 3); }
  for (const [x, y, z] of windows) S.puff(x, y, z, 1.2, 4.3); for (const [x, y, z, s] of lamps) S.puff(x, y, z, 3.4 * s, 4.6);
  const g = S.geo(true), nl = [1, 2, 3][level]; g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([...Array(nl)].map((_, i) => i)), 1)); g.instanceCount = nl;
  const m = new THREE.Mesh(g, clear({ defines: { VEILS: nl.toFixed(1) },
    vertexShader: `attribute vec4 aK; attribute float aI; uniform float uTime; uniform sampler2D tNoise; varying vec4 vK; varying vec3 vW, vO, vN; varying float vI;
      void main(){ vec3 p = position; vK = aK; vI = aI; vO = p; vN = mat3(modelMatrix)*normal; float t = uTime;
        if (aK.x < 2.5) { vec4 n = textureLod(tNoise, vec2(p.z*0.021 + t*0.020, p.y*0.030 + p.x*0.02 - t*0.008), 2.0), q = textureLod(tNoise, vec2(p.x*0.03 + p.z*0.017 + t*0.013, p.y*0.024 + 0.5), 2.0); vec3 d = vec3(n.r, n.g, q.r) - 0.5; float loose = aK.x < 0.5 ? smoothstep(3.0, -1.0, p.y)*1.4 + 0.35 : aK.x < 1.5 ? 0.35 + aK.w*0.8 : 0.22; p += d*loose*(1.0 + aI*1.1) + normal*aI*(aK.x < 1.5 ? 0.22 : 0.06); p.z -= aI*aI*0.30*(0.6 + n.r); if (aK.x > 0.5 && aK.x < 1.5) p.z += sin(t*0.9 + aK.z*3.0 + aK.w*2.0)*0.16*aK.w; }
        vec4 w = modelMatrix*vec4(p, 1.0); if (aK.x > 2.5) { float s = aK.y*1.15; if (aK.x < 3.5) { float k = fract(t*0.045 + dot(position, vec3(0.37, 0.71, 0.13))); s *= 0.7 + 0.8*k; w.z += 0.0; w.xyz -= mat3(modelMatrix)*vec3(0.0, 0.0, 5.0)*k; vI = k; } else s *= step(aI, 0.5); vec3 r = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), u = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y); w.xyz += (r*aK.z + u*aK.w)*s; }
        vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD} varying vec4 vK; varying vec3 vW, vO, vN; varying float vI;
      void main(){ vec3 v = vW - cameraPosition; float l = length(v), kd = vK.x, a, t = uTime; v /= l; vec3 sky = skyBase(vec3(0.0, 0.8, 0.0)), rim = skyBase(normalize(vec3(v.x, 0.16, v.z))), c; float nt = uNight, back = pow(max(dot(v, uKeyDir), 0.0), 4.0);
        if (kd > 3.5) { vec2 q = vK.zw; float r = length(q), fl = 0.88 + 0.12*sin(t*3.1 + vO.z*2.0)*sin(t*1.7 + vO.x), core = smoothstep(0.13, 0.05, r), h = pow(max(1.0 - r, 0.0), 2.6); if (r > 1.0) discard; vec3 w = rgb(255.0, 190.0, 104.0); a = 1.0; c = (w*h*(0.55 + 0.9*dusk()) + rgb(255.0, 232.0, 190.0)*core*2.2)*fl; vec4 air = sysHaze(v, l, cameraPosition.y); c *= 1.0 - air.w*0.8; gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a = h*0.12; return; }
        vec2 f1 = vec2(vO.z*0.034 + t*0.022, vO.y*0.050 + vO.x*0.03 - t*0.011), f2 = vec2(vO.z*0.11 + vO.x*0.09 + t*0.045, vO.y*0.12 - t*0.02 + vI*0.37); float n1 = texture2D(tNoise, f1).r, n2 = texture2D(tNoise, f2).r, n = n1*0.62 + n2*0.38;
        if (kd > 2.5) { vec2 q = vK.zw; float r0 = length(q), r = r0 + (texture2D(tNoise, q*0.16 + vO.xz*0.13 + t*0.01).r - 0.5)*0.9; a = smoothstep(1.0, 0.1, r)*smoothstep(1.0, 0.7, r0)*smoothstep(-0.2, 1.2, vW.y)*0.21*sin(vI*3.1416); }
        else { vec3 nn = normalize(vN); float g = abs(dot(nn, v)); a = vK.y*(0.40 + 0.80*smoothstep(0.36, 0.64, n))*(0.55 + 0.45*(1.0 - g)); if (kd < 0.5) { float pl = abs(fract(vK.w*11.0) - 0.5)*2.0; a *= 0.80 + 0.30*smoothstep(0.75, 1.0, pl); a *= smoothstep(-1.2, 2.0, vO.y + n*1.5)*0.7 + 0.3; a *= smoothstep(-16.8, -9.0, vO.z + n2*6.0)*0.35 + 0.65; } else if (kd < 1.5) { float tear = smoothstep(0.30, 0.44, n2*0.55 + n1*0.45 + (1.0 - vK.w)*0.22), seam = smoothstep(0.90, 1.0, abs(fract(vK.z*5.0) - 0.5)*2.0); a *= tear*(0.85 + 0.35*seam)*smoothstep(1.02, 0.90 - n2*0.35, vK.w); }
          a *= vI < 0.5 ? 0.95 : 0.34/vI; }
        float lit = 0.5 + 0.5*dot(normalize(vN), uKeyDir)*sign(-dot(vN, v)); if (kd > 2.5) lit = 0.6; c = sky*0.42 + rim*0.26 + uKeyCol*(0.05 + 0.20*lit)*(0.6 + 0.8*n) + uKeyCol*back*0.25; c *= mix(rgb(176.0, 200.0, 232.0), vec3(1.0), clamp(lit*1.25 - 0.15 + 0.5*(n - 0.5), 0.0, 1.0)); c = mix(c, c*0.6 + rgb(150.0, 190.0, 255.0)*0.42, nt*0.8);
        float glow = exp(-abs(vO.y - 5.5)*0.35)*(exp(-abs(vO.z + 15.0)*0.22) + 0.5*exp(-abs(vO.z - 14.0)*0.3) + 0.5*exp(-abs(vO.z)*0.25)); c += rgb(255.0, 180.0, 100.0)*glow*(0.12 + 0.55*dusk());
        vec4 air = sysHaze(v, l, cameraPosition.y); c = mix(c, air.rgb, air.w*0.75); a *= 1.0 - air.w*0.35; gl_FragColor = vec4(max(c, 0.0), clamp(a, 0.0, 1.0)); ${LAY} }` }, 0.85));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 9, 0), 36); m.userData.live = true; m.name = 'brume'; m.renderOrder = 4; m.userData.look = d => { g.instanceCount = d < 150 ? nl : 1; }; return m;
}
