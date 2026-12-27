// Materials of the landscape: soft ground, pale stone in clean layers, leaves, grass and running water. No image file: one small noise tile,
// computed at start-up, makes the tones breathe. Quiet on purpose: broad tones hardly different from one another, and a few thin lines.
import * as THREE from 'three';
import { patch, uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { noiseTile } from './core/noise.js';

let tile; export const noiseTex = () => { if (!tile) { tile = new THREE.DataTexture(noiseTile(256), 256, 256, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; } return tile; };
/** wind shared by every leaf: x, z = direction, y = phase of the travelling gust, w = strength. boat: x, y, z, how hard it blows the grass aside */
export const W = { wind: { value: new THREE.Vector4(0.86, 0, 0.5, 1) }, boat: { value: new THREE.Vector4(0, -99, 0, 0) }, far: { value: 46 }, still: false };
export function blow(dt, t, boat, speed) {
  const w = W.wind.value, g = uniforms.uGust?.value, u = uniforms.uWind?.value, k = typeof u === 'number' ? u : u?.w ?? 1;
  if (g?.isVector4) { const l = Math.hypot(g.x, g.y) || 1; w.x = g.x / l || 0.86; w.z = g.y / l || 0.5; }
  w.y += dt * (g?.isVector4 && g.w > 0 ? 0.8 + g.w * 0.5 : 1); w.w = k * (0.75 + 0.35 * Math.sin(t * 0.13) + 0.2 * Math.sin(t * 0.37 + 1)); if (g?.isVector4) w.w = Math.max(w.w, k * 0.6 + g.w * 0.5);
  if (boat) W.boat.value.set(boat.x, boat.y, boat.z, Math.min(1.4, 0.5 + speed / 40));
}
const own = () => ({ uNz: { value: noiseTex() }, uWindW: W.wind, uBoatW: W.boat, uFarW: W.far, uTimeW: uniforms.uTime, uNightW: uniforms.uNight, uSunDirW: uniforms.uSunDir, uSunColW: uniforms.uSunCol });

/** adds code to a patched built-in material without knowing what patch() itself does */
function extend(m, key, uni, { vp = '', v = '', fp = '', color = '', normal = '', light = '' }) {
  const before = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fp).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + normal).replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => key + '|' + ck.call(m); return m;
}

// ---------- ground and rocks ----------
/** the greens of PAINT are what the eye should see in full light: the matter itself is darker than that */
export const MEADOW = 0.70;
const GROUND_V = 'attribute vec4 aM; varying vec4 vM; varying vec3 vTW; varying float vNy;';
export function groundMat(p, detail = 1) {
  const c = h => ({ value: new THREE.Color(h) }), g = h => ({ value: new THREE.Color(h).multiplyScalar(p.snow === 1 ? 0.95 : MEADOW) }), uni = { ...own(), uGa: g(p.grass[0]), uGb: g(p.grass[1]), uGc: g(p.grass[2] || p.grass[0]), uRa: c(p.rock[0]), uRb: c(p.rock[1]), uSa: c(p.sand), uPa: c(p.path), uFx: { value: new THREE.Vector4(p.snow || 999, p.bed ?? 0.58, p.glow ? 1 : 0, p.moss ?? 0.3) }, uGl: c(p.glow || '#000') };
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: p.side || THREE.FrontSide }), { rim: 0.14 });
  return extend(m, 'ground' + detail, uni, {
    vp: GROUND_V, v: 'vM = aM; vTW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNy = normal.y;',
    fp: `varying vec4 vM; varying vec3 vTW; varying float vNy; uniform sampler2D uNz; uniform vec3 uGa, uGb, uGc, uRa, uRb, uSa, uPa, uGl; uniform vec4 uFx; uniform float uNightW, uTimeW; float gR, gBed, gG;`,
    color: `{
      vec2 g = vTW.xz; vec4 n1 = texture2D(uNz, g * 0.0137), n2 = texture2D(uNz, vec2(g.x * 0.8 - g.y * 0.6, g.x * 0.6 + g.y * 0.8) * 0.046 + n1.rg * 0.10);
      float fine = ${detail ? 'texture2D(uNz, vec2(g.x * 0.42 + g.y * 0.91, g.x * 0.91 - g.y * 0.42) * 0.21).a' : '0.5'}, soft = n2.r - 0.5;
      gR = smoothstep(0.34, 0.60, vM.x + soft * 0.20); float kS = smoothstep(0.34, 0.66, vM.y + soft * 0.24);
      // meadow: one green that breathes between three close tones
      vec3 cg = mix(uGa, uGb, smoothstep(0.26, 0.74, n1.r * 0.7 + n2.g * 0.3)); cg = mix(cg, uGc, smoothstep(0.50, 0.86, n1.g * 0.8 + n2.r * 0.2) * 0.6); cg *= 0.94 + 0.12 * fine; cg = mix(cg, uGc, vM.z * 0.6);
      // sand: one tone, darker where the water has just left
      vec3 cs = uSa * (0.96 + 0.05 * n2.g + 0.04 * fine); cs *= mix(vec3(1.0), vec3(0.82, 0.80, 0.77), smoothstep(0.62, 0.20, vTW.y + (n2.g - 0.5) * 0.4));
      // stone: wide beds that melt into one another, and now and then one thin line between two of them
      float side = 1.0 - smoothstep(0.55, 0.92, vNy), u = (vTW.y + (n1.g - 0.5) * 5.0 + soft * 0.5) * uFx.y, id = floor(u), f = u - id, w = max(fwidth(u), 1e-4), nearK = 1.0 - smoothstep(0.12, 0.40, w), rare = smoothstep(0.50, 0.62, texture2D(uNz, vec2(0.67, (f < 0.5 ? id : id + 1.0) * 0.2137)).r);
      vec3 cr = mix(uRb, uRa, 0.50 + 0.50 * smoothstep(0.30, 0.68, texture2D(uNz, vec2(0.31, u * 0.093)).r)); cr *= 0.98 + 0.04 * fine;
      cr *= 1.0 - 0.09 * (1.0 - smoothstep(0.0, w * 1.2 + 0.02, min(f, 1.0 - f))) * nearK * side * rare; gBed = (f - 0.5) * 0.07 * nearK * side; cr = mix(cr, cr * 1.05 + 0.012, smoothstep(0.45, 0.85, vNy));
      cr = mix(cr, uGb, smoothstep(0.62, 0.86, vNy + soft * 0.25) * uFx.w * step(1.4, vTW.y)); 
      vec3 cc = mix(cg, cs, kS); gG = (1.0 - kS) * (1.0 - gR); cc *= 1.0 - 0.10 * gR * (1.0 - gR) * 4.0 * (1.0 - kS); cc = mix(cc, cr, gR);
      // worn ways: pale and soft, no stones
      float pe = max(fwidth(vM.w), 0.03), kP = smoothstep(0.5 - pe, 0.5 + pe, vM.w + soft * 0.05); cc = mix(cc, uPa * (0.96 + 0.06 * fine), kP * 0.9); gR *= 1.0 - kP; gG *= 1.0 - kP;
      cc = mix(cc, vec3(0.90, 0.93, 0.98), smoothstep(uFx.x, uFx.x + 6.0, vTW.y + soft * 5.0) * smoothstep(0.34, 0.70, vNy + soft * 0.15));
      diffuseColor.rgb *= cc; }`,
    normal: 'normal = normalize(normal + (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * gBed * gR);',
    // velvet: seen at a low angle, short grass is lighter
    light: `{ float gz = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); outgoingLight *= 1.0 + 0.24 * gG * gz * gz; } ${detail ? 'if (uFx.z > 0.5) { vec4 q = texture2D(uNz, vTW.xz * 0.11); outgoingLight += uGl * smoothstep(0.72, 0.88, q.r) * smoothstep(0.55, 0.8, q.g) * 0.35 * uNightW * (0.7 + 0.3 * sin(uTimeW * 0.7 + q.b * 30.0)) * gG; }' : ''}`,
  });
}

// ---------- leaves ----------
const WIND = `uniform vec4 uWindW, uBoatW; uniform float uTimeW, uFarW;
  float gustW(vec2 p) { float a = dot(p, uWindW.xz) * 0.055 - uWindW.y * 1.15; return 0.5 + 0.5 * sin(a + 1.7 * sin(dot(p, vec2(-uWindW.z, uWindW.x)) * 0.031 + uWindW.y * 0.21)); }`;
/** geometry needs: color, aL = (flex, inner light) */
export function leafMat() {
  if (leafMat.m) return leafMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0 });
  return leafMat.m = extend(m, 'leaf', own(), {
    vp: `attribute vec2 aL; varying float vGl; varying vec3 vTW; varying vec3 vNo; varying vec4 vOL; ${WIND}`,
    v: `{ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 o = M[3].xyz, wp = (M * vec4(transformed, 1.0)).xyz; float hgt = wp.y - o.y, gu = gustW(wp.xz), ph = dot(o.xz, vec2(0.37, 0.23));
      vec3 off = vec3(uWindW.x, 0.0, uWindW.z) * (gu * 0.9 + 0.22 * sin(uTimeW * 1.7 + ph)) * hgt * hgt * 0.0065 * uWindW.w;
      off += vec3(sin(uTimeW * 3.1 + wp.x * 1.9 + wp.y), sin(uTimeW * 2.3 + wp.z * 2.1) * 0.6, cos(uTimeW * 2.7 + wp.z * 1.7 + wp.y)) * 0.06 * (0.45 + gu * uWindW.w) ;
      off *= aL.x; transformed += (off * mat3(M)) / dot(M[0].xyz, M[0].xyz); vGl = aL.y; vTW = wp; vNo = normalize(mat3(M) * normal); vOL = vec4(position * length(M[0].xyz), aL.x); }`,
    fp: 'varying float vGl; varying vec3 vTW; varying vec3 vNo; varying vec4 vOL; uniform vec3 uSunDirW, uSunColW; uniform float uNightW; uniform sampler2D uNz; vec3 gLf;',
    // leaves are only suggested: a fine grain of light on a soft volume, gone before it can shimmer
    color: `{ vec3 q = vOL.xyz * 0.42; float lk = (1.0 - smoothstep(26.0, 80.0, distance(cameraPosition, vTW))) * smoothstep(0.05, 0.25, vOL.w); vec3 la = texture2D(uNz, q.xy + q.z * vec2(0.37, 0.61)).rga, lb = texture2D(uNz, (q.zy + q.x * vec2(0.53, 0.29)) * 2.4).rga; gLf = vec3(la.x + lb.y, lb.x + la.z, la.y + lb.z) - 1.0; diffuseColor.rgb *= 1.0 + (la.y * 0.45 + lb.x * 0.55 - 0.5) * 0.30 * lk; gLf *= lk; }`,
    normal: 'normal = normalize(mat3(viewMatrix) * normalize(vNo + gLf * 0.42 + uKeyDir * 0.24));',
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW), 0.0, 1.0), 3.0) * (1.0 - uNightW); outgoingLight += diffuseColor.rgb * uSunColW * back * 0.42 * (0.4 + 0.6 * clamp(vNo.y + 0.4, 0.0, 1.0)); outgoingLight += diffuseColor.rgb * vec3(0.15, 0.16, 0.14) * (1.0 - 0.7 * uNightW); /* light that wanders between the leaves */ outgoingLight += diffuseColor.rgb * vGl * (0.25 + 0.75 * uNightW); }`,
  });
}
/** tufts of grass: instanced, they grow out of the ground when you come near and lie down under the boat */
export function grassMat() {
  if (grassMat.m) return grassMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0 });
  return grassMat.m = extend(m, 'grass', own(), {
    vp: `attribute vec2 aL; varying float vH; varying vec3 vTW; ${WIND}`,
    v: `{ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 o = M[3].xyz; float d = distance(cameraPosition.xz, o.xz), rnd = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453), grow = 1.0 - smoothstep(uFarW * (0.45 + 0.4 * rnd), uFarW * (0.6 + 0.4 * rnd), d); transformed *= grow;
      vec3 wp = (M * vec4(transformed, 1.0)).xyz; float k = aL.x * aL.x, gu = gustW(wp.xz); vec3 off = vec3(uWindW.x, -0.25, uWindW.z) * (0.16 + gu * 0.62) * k * uWindW.w + vec3(sin(uTimeW * 2.6 + wp.x * 0.9), 0.0, cos(uTimeW * 2.2 + wp.z * 1.1)) * 0.07 * k;
      vec2 b = wp.xz - uBoatW.xz; float bd = length(b) + 0.01, pr = uBoatW.w * (1.0 - smoothstep(1.5, 9.0, bd)) * (1.0 - smoothstep(3.0, 11.0, abs(uBoatW.y - wp.y))); off += vec3(b.x / bd, -0.55, b.y / bd) * pr * k * 0.8;
      transformed += (off * mat3(M)) / dot(M[0].xyz, M[0].xyz); vH = aL.x + aL.y * 4.0; vTW = wp; }`,
    fp: 'varying float vH; varying vec3 vTW; uniform vec3 uSunDirW, uSunColW; uniform float uNightW;',
    normal: 'normal = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));',
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW) , 0.0, 1.0), 3.0) * (1.0 - uNightW), tip = fract(vH * 0.2499) * 4.0; outgoingLight *= 0.98 + 0.16 * tip; outgoingLight += diffuseColor.rgb * uSunColW * back * tip * 0.35; }`,
  });
}

// ---------- running water: ponds, streams, falls ----------
/** aF = (along in metres, across 0..1, kind 0 pond .. 1 stream .. 2 fall, speed) */
export function flowMat() {
  if (flowMat.m) return flowMat.m;
  return flowMat.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...uniforms, ...own(), uDeepW: { value: new THREE.Color('#2f8f9f') }, uPaleW: { value: new THREE.Color('#8fe0d6') } },
    vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; varying vec3 vC; attribute vec3 color; void main(){ vF = aF; vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
${HAZE_GLSL}
      uniform sampler2D uNz; varying vec4 vF; varying vec3 vP; varying vec3 vC;
      void main(){
        vec3 V = cameraPosition - vP; float dist = length(V); V /= max(dist, 1e-4); float t = uTime * vF.w; vec4 a, b; vec3 c; float al = 1.0;
        if (vF.z > 1.5) { // a fall: long white threads
          a = texture2D(uNz, vec2(vF.y * 0.9 + vC.b, vF.x * 0.035 - t * 0.13)); b = texture2D(uNz, vec2(vF.y * 2.3, vF.x * 0.06 - t * 0.21)); float w = smoothstep(0.34, 0.72, a.r * 0.6 + b.g * 0.5); c = mix(vC * 0.75, vec3(1.0), w * 0.85) * mix(vec3(1.0), uLow * 0.5 + 0.55, 0.5); c *= 0.62 + 0.38 * (1.0 - uNight * 0.55); al = smoothstep(0.0, 0.14, vF.y + (a.g - 0.5) * 0.14) * smoothstep(1.0, 0.86, vF.y + (b.r - 0.5) * 0.14) * (0.72 + 0.28 * w) * smoothstep(2.98, 2.3, vF.z + (a.g - 0.5) * 0.5);
        } else {
          vec2 p = vF.z > 0.5 ? vec2(vF.y * 0.25, vF.x * 0.075 - t * 0.10) : vP.xz * 0.07; a = texture2D(uNz, p + vec2(uTime * 0.004, 0.0)); b = texture2D(uNz, p * 2.3 - vec2(uTime * 0.007, t * 0.05)); vec3 N = normalize(vec3((a.r - 0.5) * 0.35 + (b.g - 0.5) * 0.22, 1.0, (a.g - 0.5) * 0.35 + (b.r - 0.5) * 0.22)); float fr = 0.06 + 0.94 * pow(clamp(1.0 - dot(N, V), 0.0, 1.0), 3.6); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
          c = mix(vC * (0.55 + 0.35 * (1.0 - uNight * 0.6)) * (0.85 + 0.3 * a.r), skyBase(normalize(R)), fr * 0.85); vec3 H = normalize(V + normalize(uSunDir + vec3(0.0, 0.02, 0.0))); c += uSunCol * pow(max(dot(N, H), 0.0), 180.0) * 2.2 * (1.0 - uNight); vec3 H2 = normalize(V + uMoonDir); c += vec3(0.7, 0.8, 1.0) * pow(max(dot(N, H2), 0.0), 220.0) * 1.6 * uNight;
          float e = vF.z > 0.5 ? min(vF.y, 1.0 - vF.y) * 2.0 : 1.0 - vF.y; float foam = smoothstep(0.22 + (a.g - 0.5) * 0.35, 0.02, e) + (vF.z > 0.5 ? smoothstep(0.62, 0.78, b.r * 0.6 + a.g * 0.45) * 0.5 : 0.0); c = mix(c, vec3(1.0, 0.98, 0.95) * (0.95 - 0.45 * uNight), clamp(foam, 0.0, 1.0) * 0.6); al = 0.94;
        }
        vec4 hz = sysAir(-V, dist, cameraPosition.y); c = mix(sysMelt(c, hz.rgb, sysCalm(vP)), hz.rgb, hz.w);
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
/** molten rock */
export function lavaMat() {
  return lavaMat.m ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, ...own() }, vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; void main(){ vF = aF; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
${HAZE_GLSL}
      uniform sampler2D uNz; varying vec4 vF; varying vec3 vP;
      void main(){ float t = uTime * 0.02 * vF.w; vec2 p = vF.z > 0.5 ? vec2(vF.y * 0.35, vF.x * 0.045 - t) : vP.xz * 0.045 + vec2(t * 0.25, -t * 0.16); vec4 a = texture2D(uNz, p), b = texture2D(uNz, p * 2.1 + a.rg * 0.13 + vec2(-t * 0.3, t * 0.2)); float crust = smoothstep(0.10, 0.42, b.b) * smoothstep(0.25, 0.65, a.r + 0.12); float e = vF.z > 0.5 ? min(vF.y, 1.0 - vF.y) * 2.0 : 1.0 - vF.y; crust = max(crust * 0.92, smoothstep(0.30, 0.0, e));
        vec3 c = mix(vec3(3.2, 1.05, 0.16) * (0.85 + 0.25 * sin(uTime * 0.8 + a.g * 9.0)), vec3(0.16, 0.045, 0.05), crust); float d = distance(cameraPosition, vP); vec3 vd = (vP - cameraPosition) / max(d, 1e-3); vec4 hz = sysAir(vd, d, cameraPosition.y); c = mix(sysMelt(c, hz.rgb, sysCalm(vP)), hz.rgb, hz.w * 0.9); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
