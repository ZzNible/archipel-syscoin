// The basin of Core: a wide shallow bowl of blue glass with a rim of porcelain. Its water is the light of the chain: coins melt in it, data spreads on it, proofs sink into it.
//   const b = S.basin({ r: 1.3 }); b.position.set(...)      origin = the middle of the water. b.r = its radius, b.h = its depth under the water
//   b.fill(k)  water 0..1       b.glow(k)  light in the water       b.swirl(k)  the light turns       b.lines(k)  lines of data spread from the middle, 0..1
//   b.drop(point, strength)     rings of waves start where something touches the water (point in the space of the stage)
//   b.num('90')                 a number engraved on its front, '' = none ; new Basin({ digits: 1.5 }) = larger figures
import { THREE } from './kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './env.js';
import { GLASS, C, once } from './stage_base.js';

const DROPS = 4, WATER = 0.934, H = 0.42;
const V2 = ([x, y]) => new THREE.Vector2(x, y);
/** the section of the bowl, for a radius of one: foot, belly, thick rim, inner side down to the water */
const bowl = () => once('basin-bowl', () => new THREE.LatheGeometry([...new THREE.SplineCurve([[0.001, -0.42], [0.30, -0.42], [0.42, -0.412], [0.62, -0.352], [0.80, -0.255], [0.935, -0.12], [0.988, -0.02]].map(V2)).getPoints(44), ...new THREE.SplineCurve([[0.990, -0.012], [1.004, 0.012], [1.0, 0.040], [0.976, 0.054], [0.950, 0.044], [0.938, 0.014], [0.930, -0.10]].map(V2)).getPoints(30)], 112));
const disc = () => once('basin-water', () => new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2));
const VERT = /* glsl */`varying vec3 vO, vN, vWP; void main(){ vO = position; vec4 w = modelMatrix*vec4(position, 1.0); vWP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
const HEAD = /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vN, vWP; uniform vec3 uA, uB, uC, uKeyDir, uKeyCol; uniform float uGlow, uSwirl, uLines, uFade, uNumK, uNumS; uniform sampler2D uNum; uniform vec4 uDrop[${DROPS}];
float h11(float s){ return fract(sin(s*91.7 + 12.3)*43758.5453); }
vec3 mirror(vec3 r){ return skyBase(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))); }`;
const FOOT = /* glsl */`float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(v, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)); gl_FragColor = vec4(min(c, vec3(8.0)), 1.0 - uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BOWL = HEAD + /* glsl */`
void main(){
  vec3 n = normalize(vN), v = normalize(vWP - cameraPosition), rf = reflect(v, n); float nv = clamp(-dot(n, v), 0.0, 1.0), day = 1.0 - uNight, y = clamp(vO.y/${H} + 1.0, 0.0, 1.0), sun = clamp(dot(n, uKeyDir)*0.5 + 0.5, 0.0, 1.0);
  // blue glass: the light comes from above, through the water, and sinks towards the foot; the side away from the sun receives what has crossed the bowl
  vec3 body = mix(uB*0.62, uA*0.92, smoothstep(0.02, 0.95, y))*mix(0.72, 1.12, sun)*mix(0.80, 1.0, day); vec2 a = normalize(vec2(n.x, n.z) + 1e-4), k = normalize(uKeyDir.xz + 1e-4);
  float far = pow(clamp(-dot(a, k), 0.0, 1.0), 2.5); body += (uA*0.6 + uC*0.35)*far*smoothstep(0.05, 0.75, y)*0.34*mix(0.45, 1.0, day); body += uC*smoothstep(0.80, 1.0, y)*0.20; body += (uA*0.95 + uC*0.30)*uGlow*(0.14 + 0.62*smoothstep(0.10, 0.95, y));
  float fz = 0.035 + 0.62*pow(1.0 - nv, 3.2); vec3 c = mix(body, mirror(rf), fz);
  // the number, engraved on the front
  if (uNumK > 0.0 && vO.z > 0.0) { vec2 uv = vec2(vO.x/(0.98*uNumS) + 0.5, (vO.y + 0.146)/(0.212*uNumS) + 0.5); if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = mix(c, vec3(0.99), texture2D(uNum, uv).a*0.95*uNumK); }
  // the rim: white porcelain, one clean edge between the two
  float w = fwidth(vO.y) + 1e-4, rim = smoothstep(-0.016 - w, -0.016 + w, vO.y); vec3 white = vec3(0.93, 0.945, 0.96)*mix(vec3(0.62, 0.68, 0.80), vec3(1.05, 1.03, 1.0), sun)*mix(0.62, 1.0, day); white = mix(white, mirror(rf), 0.05 + 0.30*pow(1.0 - nv, 3.0)); if (vO.y < 0.052 && length(vO.xz) < 0.955) white = mix(white, uA*0.9 + 0.1, 0.35 + 0.35*uGlow); c = mix(c, white, rim);
  c += mix(vec3(1.0), uKeyCol, 0.5)*pow(max(dot(rf, uKeyDir), 0.0), 260.0)*1.3*mix(0.4, 1.0, day);
  ${FOOT}`;
const SURF = HEAD + /* glsl */`
void main(){
  vec2 p = vO.xz; float q = length(p), an = atan(p.y, p.x), day = 1.0 - uNight, t = uTime; vec3 v = normalize(vWP - cameraPosition);
  // very small waves, and the rings of what has just touched the water
  vec2 g = vec2(cos(p.x*9.0 + t*1.1) + 0.6*cos(p.x*15.0 - p.y*7.0 + t*1.7), cos(p.y*10.0 - t*0.9) + 0.6*cos(p.y*13.0 + p.x*8.0 + t*1.4))*0.010; float cr = 0.0;
  for (int i=0;i<${DROPS};i++) { vec4 d = uDrop[i]; if (d.w <= 0.0) continue; vec2 e = p - d.xy; float l = length(e) + 1e-3, f = d.z*0.62, m = exp(-pow((l - f)*7.0, 2.0))*exp(-d.z*1.5)*d.w, s = sin((l - f)*46.0); g += e/l*s*m*0.42; cr += m*max(s, 0.0); }
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), rf = reflect(v, n); float nv = clamp(-dot(n, v), 0.0, 1.0);
  // deep blue near the edge, clear in the middle, and the light that lives in it
  vec3 c = mix(uA*0.80 + uC*0.10, uB*0.85, smoothstep(0.10, 1.0, q))*mix(0.78, 1.0, day); c += (uA*0.65 + uC*0.50)*uGlow*exp(-q*q*1.5)*1.15; c += uC*cr*0.55;
  if (uSwirl > 0.0) { float r = max(q, 0.03), w = an*3.0 + log(r)*4.2 - t*4.6, s = pow(0.5 + 0.5*sin(w), 3.0), s2 = pow(0.5 + 0.5*sin(w*1.0 + 2.2 + r*5.0), 8.0); c += (uA*0.7 + uC*0.6)*(s*0.55 + s2*0.55)*uSwirl*smoothstep(1.0, 0.55, q)*smoothstep(0.02, 0.22, q); c += uC*uSwirl*exp(-q*q*22.0)*0.9; }
  c = mix(c, mirror(rf), 0.05 + 0.42*pow(1.0 - nv, 2.6)); c += mix(vec3(1.0), uKeyCol, 0.5)*pow(max(dot(rf, uKeyDir), 0.0), 320.0)*1.1*day;
  // the lines of data: rows of small strokes around the middle, like a page anyone can read
  if (uLines > 0.0) { float R = q*11.0, i = floor(R), f = abs(fract(R) - 0.5), w = fwidth(R) + 1e-3, row = smoothstep(0.17 + w, 0.17 - w, f)*step(1.5, i)*step(i, 9.5), len = 5.0 + i*3.0, a = (an/6.28318 + 0.5 + h11(i)*0.9)*len + t*0.02*(mod(i, 2.0)*2.0 - 1.0)*len, id = floor(a), u = fract(a), lo = 0.10, hi = 0.52 + 0.40*h11(id + i*17.0), aw = fwidth(a); if (aw > 0.5) aw = 0.02;
    float ink = row*smoothstep(lo - aw, lo + aw, u)*smoothstep(hi + aw, hi - aw, u), on = smoothstep(q - 0.02, q + 0.06, uLines*1.10); float lead = exp(-pow((q - uLines*1.10)*9.0, 2.0))*step(uLines, 0.995); c = mix(c, vec3(0.90, 0.86, 1.0)*mix(0.95, 1.12, day), ink*on*0.92); c += vec3(0.45, 0.36, 1.0)*lead*0.55; }
  // the glass wall throws a thin light on the edge of the water
  c += uC*smoothstep(0.965, 0.995, q)*0.35;
  ${FOOT}`;
const none = () => once('basin-nonum', () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; });
function engrave(s) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.font = '640 104px "Google Sans Flex Rounded", sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 68); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }

export class Basin extends THREE.Group {
  constructor({ r = 1.3, kind = 'sys', fill = 1, digits = 1 } = {}) {
    super(); const T = GLASS[kind].map(C); this.r = r; this.h = H * r; this.isBasin = true; this.q = new THREE.Vector3();
    const u = this.u = { ...uniforms, uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uGlow: { value: 0 }, uSwirl: { value: 0 }, uLines: { value: 0 }, uFade: { value: 0 }, uNum: { value: none() }, uNumK: { value: 0 }, uNumS: { value: 1 }, uDrop: { value: Array.from({ length: DROPS }, () => new THREE.Vector4()) } };
    u.uNumS.value = digits; this.glass = new THREE.Mesh(bowl(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: BOWL })); this.water = new THREE.Mesh(disc(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: SURF }));
    this.glass.scale.setScalar(r); this.glass.castShadow = true; this.add(this.glass, this.water); this.fill(fill);
  }
  /** the water rises from the foot (0) to just under the rim (1) */
  fill(k) { const e = Math.max(0, Math.min(1, k)), y = -0.40 + 0.395 * e, w = e <= 0 ? 0 : Math.min(WATER, 0.30 + 0.66 * Math.pow(e, 0.42)); this.water.position.y = y * this.r; this.water.scale.setScalar(Math.max(0.001, w * this.r)); this.water.visible = e > 0; this.level = e; return this; }
  glow(k) { this.u.uGlow.value = k; return this; } swirl(k) { this.u.uSwirl.value = k; return this; } lines(k) { this.u.uLines.value = k; return this; } num(s) { s = String(s ?? ''); if (s === this.n) return this; this.n = s; const u = this.u; if (u.uNum.value !== none()) u.uNum.value.dispose(); u.uNum.value = s ? engrave(s) : none(); u.uNumK.value = s ? 1 : 0; return this; }
  fade(k) { this.u.uFade.value = k; for (const m of [this.glass.material, this.water.material]) m.transparent = k > 0; this.visible = k < 0.999; return this; }
  /** something touches the water */
  drop(p, k = 1) { const L = this.u.uDrop.value, d = L.reduce((a, b) => (b.w <= 0 ? -1 : b.z) < (a.w <= 0 ? -1 : a.z) || a.w <= 0 ? a : b.w <= 0 || b.z > a.z ? b : a), q = this.q; if (p) { q.set(...(p.toArray?.() || p)); this.parent?.localToWorld(q); this.water.worldToLocal(q); } else q.set(0, 0, 0); d.set(q.x, q.z, 0, k); return this; }
  update(dt) { for (const d of this.u.uDrop.value) if (d.w > 0 && (d.z += dt) > 2.6) d.w = 0; }
  dispose() { this.glass.material.dispose(); this.water.material.dispose(); if (this.u.uNum.value !== none()) this.u.uNum.value.dispose(); }
}
