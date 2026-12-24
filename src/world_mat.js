// Materials of the landscape: painted ground, leaves, grass and running water. No image file: one small noise tile,
// computed at start-up, gives every surface its brush strokes.
import * as THREE from 'three';
import { patch, uniforms, SKY_GLSL } from './core/env.js';
import { noiseTile } from './core/noise.js';

let tile; export const noiseTex = () => { if (!tile) { tile = new THREE.DataTexture(noiseTile(256), 256, 256, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; } return tile; };
/** wind shared by every leaf: x, z = direction, y = phase of the travelling gust, w = strength. boat: x, y, z, how hard it blows the grass aside */
export const W = { wind: { value: new THREE.Vector4(0.86, 0, 0.5, 1) }, boat: { value: new THREE.Vector4(0, -99, 0, 0) }, far: { value: 95 }, still: false };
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
const GROUND_V = 'attribute vec4 aM; varying vec4 vM; varying vec3 vTW; varying float vNy;';
export function groundMat(p, detail = 1) {
  const c = h => ({ value: new THREE.Color(h) }), uni = { ...own(), uGa: c(p.grass[0]), uGb: c(p.grass[1]), uGc: c(p.grass[2] || p.grass[0]), uRa: c(p.rock[0]), uRb: c(p.rock[1]), uSa: c(p.sand), uPa: c(p.path), uFx: { value: new THREE.Vector4(p.snow || 999, p.lava ? 1 : 0, p.glow ? 1 : 0, p.moss ?? 0.5) }, uGl: c(p.glow || '#000') };
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: p.side || THREE.FrontSide }), { rim: 0.16 });
  return extend(m, 'ground' + detail, uni, {
    vp: GROUND_V, v: 'vM = aM; vTW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNy = normal.y;',
    fp: `varying vec4 vM; varying vec3 vTW; varying float vNy; uniform sampler2D uNz; uniform vec3 uGa, uGb, uGc, uRa, uRb, uSa, uPa, uGl; uniform vec4 uFx; uniform float uNightW, uTimeW; float gR, gCk, gHot;`,
    color: `{
      vec2 g = vTW.xz; vec4 n1 = texture2D(uNz, g * 0.0137), n2 = texture2D(uNz, vec2(g.x * 0.8 - g.y * 0.6, g.x * 0.6 + g.y * 0.8) * 0.057 + n1.rg * 0.11);
      ${detail ? 'float a1 = texture2D(uNz, vec2(g.x * 0.42 + g.y * 0.91, g.x * 0.91 - g.y * 0.42) * 0.047).a, a2 = texture2D(uNz, vec2(g.x * 0.97 - g.y * 0.24, g.x * 0.24 + g.y * 0.97) * vec2(0.018, 0.040) + n2.rg * 0.01).a; vec4 n3 = vec4(a2, a1, a1, a1); float st2 = texture2D(uNz, vec2(0.77 + n2.g * 0.02, vTW.y * 0.23)).g;' : 'vec4 n3 = n2.gbra; float st2 = 0.5;'}
      float jag = (n2.r - 0.5) * 0.9 + (n3.g - 0.5) * 0.55;
      gR = smoothstep(0.40, 0.56, vM.x + jag * 0.42); float kS = smoothstep(0.42, 0.58, vM.y + jag * 0.5);
      // meadow: two greens, dry patches, brush strokes
      vec3 cg = mix(uGa, uGb, smoothstep(0.30, 0.68, n1.r * 0.65 + n2.g * 0.35)); cg = mix(cg, uGc, smoothstep(0.52, 0.80, n1.g + (n3.r - 0.5) * 0.35) * 0.75); cg *= 0.84 + 0.32 * n3.r;
      cg = mix(cg, uGc * (0.8 + 0.4 * n3.r), vM.z * 0.7);
      // sand: ripples, shells, wet edge
      vec3 cs = uSa * vec3(1.16, 1.06, 0.93) * (1.10 + 0.075 * sin((g.x * 0.8 + g.y * 1.7) + n2.r * 17.0) + 0.16 * (n3.a - 0.5) - 0.12 * n2.g); cs = mix(cs, uGc * 1.05, smoothstep(0.60, 0.74, n2.g + (n3.r - 0.5) * 0.5) * smoothstep(1.0, 1.9, vTW.y) * 0.55); cs = mix(cs, uSa * vec3(0.62, 0.52, 0.56), smoothstep(0.13, 0.0, abs(vTW.y - 0.86 - (n1.r - 0.5) * 0.7)) * smoothstep(0.40, 0.75, n3.r) * 0.34); float wet = smoothstep(0.62, 0.22, vTW.y + (n2.g - 0.5) * 0.4); cs *= mix(vec3(1.0), vec3(0.70, 0.68, 0.74), wet);
      // rock: irregular strata, cracks, light worn ledges, moss in the hollows
      float yy = vTW.y + (n1.g - 0.5) * 6.0 + (n2.r - 0.5) * 1.3, st = texture2D(uNz, vec2(0.31, yy * 0.047)).r; float fade = 0.42 + 0.58 * smoothstep(0.34, 0.66, n1.b * 0.6 + n2.a * 0.4); vec3 cr = mix(uRb, uRa, mix(0.62, smoothstep(0.24, 0.76, st * 0.66 + st2 * 0.34), fade * 0.86));
      gCk = texture2D(uNz, vec2(dot(g, vec2(0.083, 0.071)), yy * 0.043)).b; cr *= 0.80 + 0.22 * smoothstep(0.01, 0.11, gCk + (n3.g - 0.5) * 0.08); cr *= 0.86 + 0.28 * n3.r; cr = mix(cr, cr * 1.30 + 0.02, smoothstep(0.35, 0.75, vNy) * 0.6);
      cr = mix(cr, uGb * 0.85, smoothstep(0.55, 0.80, vNy + jag * 0.5) * uFx.w * step(1.4, vTW.y)); cr *= mix(1.0, 0.62, smoothstep(0.9, 0.2, vTW.y));
      vec3 cc = mix(cg, cs, kS); cc = mix(cc, cr, gR);
      // worn ways: earth and flat stones
      float kP = smoothstep(0.34, 0.62, vM.w + jag * 0.45); vec3 cp = uPa * (0.80 + 0.30 * smoothstep(0.05, 0.22, texture2D(uNz, g * 0.075).b)) * (0.88 + 0.24 * n3.r); cc = mix(cc, cp, kP * 0.92); gR *= 1.0 - kP;
      cc = mix(cc, vec3(0.86, 0.91, 1.0), smoothstep(uFx.x, uFx.x + 5.0, vTW.y + jag * 9.0) * smoothstep(0.42, 0.68, vNy + jag * 0.25));
      gHot = uFx.y * smoothstep(9.0, 34.0, vTW.y) * smoothstep(0.075, 0.0, gCk) * gR;
      diffuseColor.rgb *= cc; }`,
    normal: `{ vec3 fN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, fN, gR * 0.8 + 0.12)); }`,
    light: `outgoingLight += vec3(2.4, 0.62, 0.12) * gHot * (0.7 + 0.3 * sin(uTimeW * 1.4 + vTW.x)); ${detail ? 'if (uFx.z > 0.5) { vec4 q = texture2D(uNz, vTW.xz * 0.19); outgoingLight += uGl * smoothstep(0.70, 0.86, q.r) * smoothstep(0.55, 0.8, q.g) * (0.12 + 1.1 * uNightW) * (0.6 + 0.4 * sin(uTimeW * 0.9 + q.b * 30.0)) * (1.0 - gR); }' : ''}`,
  });
}

// ---------- leaves ----------
const WIND = `uniform vec4 uWindW, uBoatW; uniform float uTimeW, uFarW;
  float gustW(vec2 p) { float a = dot(p, uWindW.xz) * 0.055 - uWindW.y * 1.15; return 0.5 + 0.5 * sin(a + 1.7 * sin(dot(p, vec2(-uWindW.z, uWindW.x)) * 0.031 + uWindW.y * 0.21)); }`;
/** geometry needs: color, aL = (flex, inner light) */
export function leafMat() {
  if (leafMat.m) return leafMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0 });
  return leafMat.m = extend(m, 'leaf', own(), {
    vp: `attribute vec2 aL; varying float vGl; varying vec3 vTW; varying vec3 vNo; ${WIND}`,
    v: `{ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 o = M[3].xyz, wp = (M * vec4(transformed, 1.0)).xyz; float hgt = wp.y - o.y, gu = gustW(wp.xz), ph = dot(o.xz, vec2(0.37, 0.23));
      vec3 off = vec3(uWindW.x, 0.0, uWindW.z) * (gu * 0.9 + 0.22 * sin(uTimeW * 1.7 + ph)) * hgt * hgt * 0.0065 * uWindW.w;
      off += vec3(sin(uTimeW * 3.1 + wp.x * 1.9 + wp.y), sin(uTimeW * 2.3 + wp.z * 2.1) * 0.6, cos(uTimeW * 2.7 + wp.z * 1.7 + wp.y)) * 0.06 * (0.45 + gu * uWindW.w) ;
      off *= aL.x; transformed += (off * mat3(M)) / dot(M[0].xyz, M[0].xyz); vGl = aL.y; vTW = wp; vNo = normalize(mat3(M) * normal); }`,
    fp: 'varying float vGl; varying vec3 vTW; varying vec3 vNo; uniform vec3 uSunDirW, uSunColW; uniform float uNightW;',
    normal: 'normal = normalize(mat3(viewMatrix) * vNo);',
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW), 0.0, 1.0), 3.0) * (1.0 - uNightW); outgoingLight += diffuseColor.rgb * uSunColW * back * 0.75 * (0.4 + 0.6 * clamp(vNo.y + 0.4, 0.0, 1.0)); outgoingLight += diffuseColor.rgb * vec3(0.19, 0.15, 0.20) * (1.0 - 0.7 * uNightW); /* light that wanders between the leaves */ outgoingLight += diffuseColor.rgb * vGl * (0.25 + 0.75 * uNightW); }`,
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
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW) , 0.0, 1.0), 3.0) * (1.0 - uNightW), tip = fract(vH * 0.2499) * 4.0; outgoingLight *= (0.93 + 0.36 * tip) * vec3(1.07, 1.0, 0.90); outgoingLight += diffuseColor.rgb * uSunColW * back * tip * 0.55; }`,
  });
}

// ---------- running water: ponds, streams, falls ----------
/** aF = (along in metres, across 0..1, kind 0 pond .. 1 stream .. 2 fall, speed) */
export function flowMat() {
  if (flowMat.m) return flowMat.m;
  return flowMat.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...uniforms, ...own(), uDeepW: { value: new THREE.Color('#2f8f9f') }, uPaleW: { value: new THREE.Color('#8fe0d6') } },
    vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; varying vec3 vC; attribute vec3 color; void main(){ vF = aF; vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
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
        float fa = 1.0 - exp(-pow(dist * uFog, 1.55)); c = mix(c, skyBase(normalize(vec3(-V.x, max(-V.y, 0.015), -V.z))), clamp(fa, 0.0, 1.0));
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
/** molten rock */
export function lavaMat() {
  return lavaMat.m ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, ...own() }, vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; void main(){ vF = aF; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
      uniform sampler2D uNz; varying vec4 vF; varying vec3 vP;
      void main(){ float t = uTime * 0.02 * vF.w; vec2 p = vF.z > 0.5 ? vec2(vF.y * 0.35, vF.x * 0.045 - t) : vP.xz * 0.045 + vec2(t * 0.25, -t * 0.16); vec4 a = texture2D(uNz, p), b = texture2D(uNz, p * 2.1 + a.rg * 0.13 + vec2(-t * 0.3, t * 0.2)); float crust = smoothstep(0.10, 0.42, b.b) * smoothstep(0.25, 0.65, a.r + 0.12); float e = vF.z > 0.5 ? min(vF.y, 1.0 - vF.y) * 2.0 : 1.0 - vF.y; crust = max(crust * 0.92, smoothstep(0.30, 0.0, e));
        vec3 c = mix(vec3(3.2, 1.05, 0.16) * (0.85 + 0.25 * sin(uTime * 0.8 + a.g * 9.0)), vec3(0.16, 0.045, 0.05), crust); float d = distance(cameraPosition, vP), fa = 1.0 - exp(-pow(d * uFog, 1.55)); vec3 vd = normalize(vP - cameraPosition); c = mix(c, skyBase(normalize(vec3(vd.x, max(vd.y, 0.015), vd.z))), clamp(fa * 0.85, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
