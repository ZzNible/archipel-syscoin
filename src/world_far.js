// The far mountains: ranges of ridges and valleys behind the horizon, lit from one side, each one paler and bluer. A few pieces, so that only what is in front of the eye is drawn; no shadow, no collision.
import * as THREE from 'three';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { fbm, noise2, clamp, smooth } from './core/noise.js';

// distance, depth, height, seed, share of the horizon that stays open, haze
const RANGES = [[760, 210, 70, 3.1, 0.04, 0.46], [1080, 260, 150, 8.4, 0.06, 0.64], [1480, 260, 265, 15.7, 0.10, 0.77]];
/** sharp ridges, round valleys: each finer layer grows on the crests of the one before */
function ridged(x, y, oct) { let s = 0, a = 0.5, w = 1; for (let i = 0; i < oct; i++) { let n = 1 - Math.sqrt(noise2(x, y) ** 2 + 0.012) * 1.6; n = Math.max(0, n) ** 1.35 * w; s += n * a; w = clamp(n * 1.8); x = x * 2.07 + 5.3; y = y * 2.07 - 3.1; a *= 0.5; } return s; }

export function* farRanges(detail = 2) {
  const N = [330, 520, 720][detail], M = [6, 9, 12][detail], P = [], K = [], S = [5, 8, 10][detail], I = Array.from({ length: S }, () => []);
  for (const [r0, depth, top, seed, gap, haze] of RANGES) { const at = P.length / 3;
    for (let i = 0; i <= N; i++) { if (i % 60 === 59) yield 'far'; const a = (i % N) / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), mass = smooth(gap - 0.10, gap + 0.36, fbm(c * 1.7 + seed, s * 1.7 - seed, 3) + 0.10);
      for (let j = 0; j <= M; j++) { const v = j / M, r = r0 + depth * v, bend = fbm(c * r * 0.006 + seed, s * r * 0.006, 2) * 0.55, x = c * r, z = s * r, f = 3.6 / top + 0.009, prof = Math.pow(Math.sin(Math.min(1, v / 0.72) * Math.PI / 2), 1.15); // up to the crest, the far side is never seen
        const h = mass * prof * (0.30 + 0.80 * ridged(x * f * 0.155 + seed + bend, z * f * 0.155 - bend, 5) + (detail ? 0.17 : 0.10) * ridged(x * f * 0.62 - seed, z * f * 0.62 + bend * 2, 3) * (0.35 + 0.65 * v)) * top; P.push(x, h - 4 - 8 * (1 - smooth(0, 0.1, v)), z); K.push(haze, h / top); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = at + i * (M + 1) + j; I[Math.floor(i / N * S)].push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } }
  yield 'far'; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I.flat()); g.computeVertexNormals();
  const out = new THREE.Group(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms, vertexShader: 'attribute vec2 k; varying vec3 vP, vN; varying vec2 vK; void main(){ vP = position; vN = normal; vK = k; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }',
    fragmentShader: /* glsl */`${SKY_GLSL}\n${HAZE_GLSL} uniform sampler2D tNoise; uniform float uStorm; uniform vec3 uKeyCol; varying vec3 vP, vN; varying vec2 vK;
    void main(){ vec3 v = vP-cameraPosition; float d = length(v); v /= d; vec3 n = normalize(vN); if (n.y < 0.0) n = -n; float al = atan(vP.z, vP.x);
      // gullies too fine for the mesh
      vec2 u = vec2(al*34.0, vP.y*0.021 + al*5.0); float a = texture2D(tNoise, u*0.32).r, b = texture2D(tNoise, u*0.92 + a*0.12).r; vec3 side = vec3(-sin(al), 0.0, cos(al)); n = normalize(n + side*((a-0.5)*1.5 + (b-0.5)*1.1) + vec3(0.0,(b-0.5)*0.5,0.0));
      vec3 L = normalize(mix(vec3(uSunDir.x, max(uSunDir.y,0.16), uSunDir.z), uMoonDir, smoothstep(0.55,0.85,uNight))); float nl = max(dot(n, L)*1.15+0.02, 0.0);
      vec3 rock = mix(vec3(0.24,0.23,0.19), vec3(0.40,0.36,0.30), a), wood = vec3(0.095,0.13,0.070); rock = mix(rock, wood, smoothstep(0.62,0.20,vK.y + (b-0.5)*0.5)*smoothstep(0.15,0.55,n.y+a*0.3)); rock = mix(rock, vec3(0.86,0.90,0.96), smoothstep(0.50,0.72,vK.y + (b-0.5)*0.55 + (a-0.5)*0.3)*smoothstep(0.30,0.62,n.y)*smoothstep(0.5,0.7,vK.x)); // old snow holds in the gullies of the farthest ones
      vec3 c = rock*(uKeyCol*0.30*nl + mix(uMid, uTop, 0.3)*(0.42+0.30*n.y)); vec4 air = sysAir(v, d, cameraPosition.y);
      float low = exp(-max(vP.y,0.0)*0.020/(0.6+vK.x)), k = clamp(vK.x + (1.0-vK.x)*low*0.75, 0.0, 1.0); // the haze lies on the water: the feet are lost in it, the crests come out
      vec3 blue = mix(air.rgb, skyBase(normalize(vec3(v.x, 0.26, v.z))), 0.70*(1.0-low)); c = mix(c, blue, mix(k, 1.0, uStorm*0.7)); c = mix(c, air.rgb, sysCalm(vP)*0.70);
      // relief that the haze never quite hides: a sunny side, a side in the shade, the deeper the gully the bluer
      vec3 w = normalize(vec3(v.x, 0.0, v.z)), sd = vec3(-w.z, 0.0, w.x), big = normalize(vN*sign(vN.y + 1e-4)*vec3(1.7, 1.0, 1.7)); // the sun is brought a little to the side: a range seen against the light would be a paper cut-out
      float face = clamp(dot(normalize(big + n*0.45), normalize(sd*clamp(dot(L, sd)*3.0, -1.0, 1.0) - w*0.30 + vec3(0.0, 0.50, 0.0)))*1.15 + 0.05, 0.0, 1.0) - 0.50, seen = (1.0 - 0.80*low)*(1.0 - 0.6*uStorm); c *= vec3(1.0) + face*seen*mix(vec3(0.60,0.50,0.32), vec3(0.44,0.36,0.23), smoothstep(0.46,0.77,vK.x));
      gl_FragColor = vec4(c, 0.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    #ifdef TONE_MAPPING
      gl_FragColor.a = 1.0;
    #endif
    }` });
  I.forEach((list, k) => { const p = new THREE.BufferGeometry(); for (const n in g.attributes) p.setAttribute(n, g.attributes[n]); p.setIndex(list); const a = (k + 0.5) / S * Math.PI * 2; p.boundingSphere = new THREE.Sphere(new THREE.Vector3(Math.cos(a) * 1250, 60, Math.sin(a) * 1250), 560 + 2400 / S);
    const m = new THREE.Mesh(p, mat); m.userData.noPick = true; m.raycast = () => {}; m.name = 'far'; out.add(m); });
  return out;
}
