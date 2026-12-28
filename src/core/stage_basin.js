// The basin of Core: a wide bowl of stoneware, thrown on a wheel, under a thick glaze of cobalt that runs thin on the lip and stops above the foot. Its water is the light of the chain: coins melt in it, data spreads on it, proofs sink into it.
//   const b = S.basin({ r: 1.3 }); b.position.set(...)      origin = the middle of the water. b.r = its radius, b.h = its depth under the water
//   b.fill(k)  water 0..1       b.glow(k)  light in the water       b.swirl(k)  the light turns       b.lines(k)  lines of data spread from the middle, 0..1
//   b.drop(point, strength)     rings of waves start where something touches the water (point in the space of the stage)
//   b.num('90')                 a number engraved on its front, '' = none ; new Basin({ digits: 1.5 }) = larger figures
import { THREE } from './kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './env.js';
import { GLASS, C, once } from './stage_base.js';
import { craft, plainly } from './stage_craft.js';
import { noise3 } from './noise.js';

const DROPS = 4, WATER = 0.934, H = 0.42;
/** the inner wall: how wide the bowl is where the water stands at `e` (0 = foot, 1 = just under the lip) */
const wide = e => e <= 0 ? 0 : Math.min(WATER, 0.30 + 0.66 * Math.pow(e, 0.42)), FLOOR = -0.40, RISE = 0.395;
/** the section of the bowl, for a radius of one: foot, belly, thick lip, then the inside down to the middle */
const bowl = low => once('basin-bowl' + low, () => {
  const V2 = ([x, y]) => new THREE.Vector2(x, y), out = new THREE.SplineCurve([[0.385, -0.418], [0.402, -0.405], [0.392, -0.384], [0.418, -0.374], [0.62, -0.345], [0.80, -0.250], [0.925, -0.128], [0.984, -0.034]].map(V2)).getPoints(low ? 14 : 34), lip = new THREE.SplineCurve([[0.990, -0.018], [1.006, 0.008], [1.006, 0.034], [0.990, 0.052], [0.966, 0.056], [0.944, 0.044], [0.934, 0.018], [0.930, -0.010]].map(V2)).getPoints(low ? 8 : 16), inn = []; const m = low ? 8 : 16; for (let i = 1; i <= m; i++) { const e = 0.985 * (1 - i / m) ** 1.6; inn.push(new THREE.Vector2(Math.min(0.930, wide(e)) - 0.004, FLOOR + RISE * e)); }
  const g = new THREE.LatheGeometry([new THREE.Vector2(0.001, -0.395), new THREE.Vector2(0.35, -0.395), new THREE.Vector2(0.372, -0.42), ...out, ...lip, ...inn, new THREE.Vector2(0.15, FLOOR - 0.002), new THREE.Vector2(0.001, FLOOR - 0.002)], low ? 48 : 96), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + (0.0045 * Math.sin(a * 2 + 0.7) + 0.003 * Math.sin(a * 3 + 2)) * r + (y < -0.02 && y > -0.37 ? 0.0028 * Math.sin(y * 96 + noise3(Math.cos(a), Math.sin(a), y * 4) * 3) : 0); p.setXYZ(i, x * k, y + (y > 0 ? 0.004 * Math.sin(a * 2 + 1.9) : 0), z * k); } // turned by hand: never quite round
  g.computeVertexNormals(); { const N = g.attributes.normal, seg = low ? 48 : 96, row = p.count / (seg + 1), q = new THREE.Vector3(), t = new THREE.Vector3(); for (let j = 0; j < row; j++) { q.fromBufferAttribute(N, j).add(t.fromBufferAttribute(N, seg * row + j)).normalize(); N.setXYZ(j, q.x, q.y, q.z); N.setXYZ(seg * row + j, q.x, q.y, q.z); } } return g; });
const disc = () => once('basin-water', () => new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2));

/** glaze and light, the same outside and under the water */
const GLAZE = /* glsl */`
uniform vec3 uA, uB, uC; uniform float uGlow, uSwirl, uLines, uFade, uNumK, uNumS, uWide, uLevel; uniform sampler2D uNum; uniform vec4 uDrop[${DROPS}];
/** p on the bowl, thin 0..1 = where the glaze has run away. Cobalt, darker where it is thick, with iron coming through */
vec3 glazeOf(vec3 p, float thin, sampler2D nz){ float a = atan(p.z, p.x)*0.159155, r = length(p.xz), n = texture2D(nz, vec2(a*3.0, p.y*1.3 + r*0.9)).r, f = texture2D(nz, vec2(a*17.0, p.y*7.0 + r*6.0)).r, run = texture2D(nz, vec2(a*22.0, p.y*0.35 + 0.4)).r; thin = clamp(thin + (n - 0.5)*0.35 + (run - 0.5)*0.22, 0.0, 1.0);
  vec3 c = mix(vec3(0.004, 0.009, 0.030) + uB*0.030, vec3(0.020, 0.050, 0.120) + uA*0.075, smoothstep(0.08, 0.75, thin)); c *= 0.62 + 0.95*f; c = mix(c, c*0.35, smoothstep(0.66, 0.80, texture2D(nz, vec2(a*41.0, p.y*17.0 + r*13.0)).r)*0.6); c = mix(c, vec3(0.200, 0.235, 0.260), smoothstep(0.70, 0.90, thin)*0.6); return mix(c, vec3(0.150, 0.070, 0.030), smoothstep(0.88, 0.99, thin)*0.9); }`;
const BOWL = /* glsl */`
  float r_ = length(vRaw.xz), y_ = vRaw.y, inside_ = step(dot(vON.xz, vRaw.xz), 0.0)*step(-0.4025, y_), thin_ = max(smoothstep(-0.030, 0.034, y_)*0.86*smoothstep(0.90, 0.96, r_), inside_*0.42*smoothstep(-0.38, -0.06, y_)), a_ = atan(vRaw.z, vRaw.x)*0.159155, w_ = fwidth(y_) + 1e-4;
  { float hand_ = texture2D(tNoise, vec2(a_*2.0, 0.7)).r; thin_ = max(thin_*(0.86 + 0.3*(hand_ - 0.5)), smoothstep(0.026, 0.006, abs(y_ - 0.046))*(0.98 + 0.5*(hand_ - 0.5))); } float ring_ = sin(y_*150.0 + texture2D(tNoise, vec2(a_*2.0, y_)).r*7.0)*smoothstep(0.030, 0.008, w_)*(1.0 - inside_);
  diffuseColor.rgb = glazeOf(vRaw, thin_ + ring_*0.07, tNoise); float day_ = 1.0 - uNight; roughnessFactor = mix(0.10, 0.34, smoothstep(0.75, 1.0, thin_)); metalnessFactor = 0.0;
  { vec2 dent_ = vec2(texture2D(tNoise, vec2(a_*5.0, y_*2.2)).r, texture2D(tNoise, vec2(a_*5.0 + 0.4, y_*2.2 + 0.3)).r) - 0.5; sysN = normalize(sysN + vec3(dent_.x, ring_*0.07 + dent_.y*0.2, dent_.y)*0.13); }
  // the glaze stopped here, in long drops: below is the bare clay, sandy and warm
  float drip_ = -0.352 - 0.012*(texture2D(tNoise, vec2(a_*9.0, 0.3)).r - 0.5)*4.0 - 0.007*sin(a_*81.7), bare_ = smoothstep(drip_ + w_, drip_ - w_, y_)*(1.0 - inside_); float sand_ = texture2D(tNoise, vRaw.xz*3.1 + y_*2.0).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.31, 0.215, 0.135)*(0.72 + 0.6*sand_), bare_); roughnessFactor = mix(roughnessFactor, 0.9, bare_);
  diffuseColor.rgb *= 1.0 - 0.45*smoothstep(0.022, 0.0, y_ - drip_)*(1.0 - bare_);
  // the number: cut through the glaze, filled with white
  if (uNumK > 0.0 && vRaw.z > 0.0 && inside_ < 0.5) { vec2 uv_ = vec2(vRaw.x/(0.98*uNumS) + 0.5, (y_ + 0.146)/(0.212*uNumS) + 0.5); if (uv_.x > 0.0 && uv_.x < 1.0 && uv_.y > 0.0 && uv_.y < 1.0) { float k_ = texture2D(uNum, uv_).a, up_ = texture2D(uNum, uv_ + vec2(0.0, 0.030)).a, lf_ = texture2D(uNum, uv_ + vec2(0.007, 0.0)).a; diffuseColor.rgb = mix(diffuseColor.rgb*(1.0 - 0.55*max(up_, k_)), vec3(0.88, 0.89, 0.90)*mix(0.62, 1.0, min(up_, lf_)), k_*uNumK); totalEmissiveRadiance += vec3(0.26, 0.27, 0.29)*k_*uNumK*mix(0.5, 1.0, day_); roughnessFactor = mix(roughnessFactor, 0.35, k_); } }
  // light that rises out of the water: on the lip and on the inner wall
  float over_ = y_ - uLevel; totalEmissiveRadiance += (uA*0.75 + uC*0.35)*uGlow*(inside_*exp(-max(over_, 0.0)*9.0)*0.85 + smoothstep(0.0, 0.05, y_)*smoothstep(1.01, 0.93, r_)*0.16);
  totalEmissiveRadiance += uA*0.012*(1.0 - bare_); diffuseColor.rgb *= mix(1.0, 0.55, inside_*smoothstep(0.02, 0.16, -over_));`;
const VERT = /* glsl */`varying vec3 vO, vWP, vL; uniform float uWide, uLevel; void main(){ vO = position; vec4 w = modelMatrix*vec4(position, 1.0); vWP = w.xyz; mat3 m = mat3(modelMatrix); vec3 k = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); vL = (transpose(m)*(vWP - cameraPosition))/sqrt(k); gl_Position = projectionMatrix*viewMatrix*w; }`;
/** the water: what it mirrors, and what is seen through it. The ray that enters is followed down to the glaze (steps = how carefully) */
const SURF = steps => /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vWP, vL; uniform vec3 uKeyDir, uKeyCol; uniform sampler2D tNoise; ${GLAZE}
float h11(float s){ return fract(sin(s*91.7 + 12.3)*43758.5453); }
vec3 mirror(vec3 r){ return skyBase(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))); }
/** height of the inner wall under a point: the outline of the bowl told backwards */
float bed(float r){ return r < 0.30 ? ${FLOOR.toFixed(3)} : ${FLOOR.toFixed(3)} + ${RISE.toFixed(3)}*pow((r - 0.30)/0.66, 2.381); }
/** a net of light, as on the bottom of a pool */
float net(vec2 p, float t){ vec2 i = p; float c = 1.0; for (int n = 0; n < 4; n++) { float s = t*(1.0 - 3.5/float(n + 1)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0/length(vec2(p.x/(sin(i.x + s)/0.005), p.y/(cos(i.y + s)/0.005))); } c = 1.17 - pow(c/4.0, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.6); }
void main(){
  vec2 p = vO.xz*uWide; float q = length(vO.xz), an = atan(vO.z, vO.x), day = 1.0 - uNight, t = uTime; vec3 v = normalize(vWP - cameraPosition), l = normalize(vL);
  // a breath of wind, and the rings of what has just touched the water
  vec2 g = vec2(cos(p.x*7.0 + p.y*3.0 + t*1.1) + 0.55*cos(p.x*17.0 - p.y*9.0 + t*1.9) + 0.35*cos(p.x*31.0 + p.y*23.0 - t*2.6), cos(p.y*8.0 - p.x*2.0 - t*0.9) + 0.55*cos(p.y*15.0 + p.x*11.0 + t*1.6) + 0.35*cos(p.y*33.0 - p.x*19.0 + t*2.3))*0.0125; float cr = 0.0;
  for (int i=0;i<${DROPS};i++) { vec4 d = uDrop[i]; if (d.w <= 0.0) continue; vec2 e = vO.xz - d.xy; float r = length(e) + 1e-3, f = d.z*0.62, m = exp(-pow(abs(r - f)*7.0, 2.0))*exp(-d.z*1.5)*d.w, s = sin((r - f)*46.0); g += e/r*s*m*0.42; cr += m*max(s, 0.0); }
  g -= vO.xz/max(q, 1e-3)*exp(-(1.0 - q)*60.0)*0.55; // the water climbs a little on the wall
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), rf = reflect(v, n); float nv = clamp(-dot(n, v), 0.02, 1.0), fz = 0.022 + 0.80*pow(1.0 - nv, 5.6);
  // down through the water, to the glaze
  vec3 rd = refract(l, n, 0.75), o = vec3(p.x, uLevel, p.y); float deep = uLevel - ${FLOOR.toFixed(3)}, far = deep/max(-rd.y, 0.12), a = 0.0, b = far; for (int i=0;i<${steps};i++) { float m = far*(float(i) + 1.0)/${steps}.0; vec3 h = o + rd*m; if (h.y < bed(length(h.xz))) { b = m; break; } a = m; } for (int i=0;i<4;i++) { float m = (a + b)*0.5; vec3 h = o + rd*m; if (h.y < bed(length(h.xz))) b = m; else a = m; }
  vec3 h = o + rd*b; float hr = length(h.xz), hd = max(uLevel - h.y, 0.0), slope = hr < 0.30 ? 0.0 : clamp(2.381*0.5985*pow(max((hr - 0.30)/0.66, 1e-3), 1.381), 0.0, 3.0); vec3 hn = normalize(vec3(-h.x/max(hr, 1e-3)*slope, 1.0, -h.z/max(hr, 1e-3)*slope)), sd = normalize(vec3(uKeyDir.x, max(uKeyDir.y, 0.05)*1.34 + 0.35, uKeyDir.z)); // the sun, bent by the water
  float spiral = sin(hr*70.0 + atan(h.z, h.x) + texture2D(tNoise, h.xz*0.7).r*3.0); vec3 glaze = glazeOf(h, 0.46 + 0.20*smoothstep(0.35, 0.9, hr) + spiral*0.05, tNoise)*1.5 + mix(vec3(0.030, 0.105, 0.150), vec3(0.055, 0.170, 0.215), 0.5 + 0.5*spiral*0.5)*smoothstep(0.95, 0.15, hr) + uA*0.03; vec2 up = h.xz + sd.xz/sd.y*(hd + 0.05); float open = smoothstep(0.985, 0.86, length(up)), caus = net(h.xz*6.5 + sd.xz*2.0 + 3.0, t*0.55); float ndl = max(dot(hn, sd), 0.0);
  vec3 c = glaze*(uKeyCol*0.3183*ndl*open*(0.55 + 1.9*caus) + skyBase(vec3(0.0, 1.0, 0.0))*(0.42 + 0.30*hn.y)*0.9); vec3 dim = exp(-(b + hd*0.7)*vec3(2.9, 0.95, 0.42)); c *= dim; c += (uA*0.055 + uC*0.012)*(1.0 - dim.r)*mix(0.45, 1.0, day)*(0.6 + 0.6*open);
  // the light that lives in it: it rises from the bottom, and turns
  float well = exp(-hr*hr*2.4); c += (uA*0.95 + uC*0.45)*uGlow*(well*0.55 + 0.05 + 0.40*caus*well)*mix(0.9, 1.05, day); c += uC*cr*(0.10 + 0.40*uGlow);
  if (uSwirl > 0.0) { vec3 m = o + rd*b*0.45; float r = max(length(m.xz), 0.03), w = atan(m.z, m.x)*3.0 + log(r)*4.2 - t*4.6, wob = texture2D(tNoise, m.xz*0.6 + t*0.02).r*2.4, s = pow(0.5 + 0.5*sin(w + wob), 3.0), s2 = pow(0.5 + 0.5*sin(w*2.0 + 2.2 + r*5.0 - wob*2.0), 6.0); c += (uA*0.85 + uC*0.35)*(s*0.50 + s2*0.36)*uSwirl*smoothstep(0.95, 0.5, r)*smoothstep(0.02, 0.22, r); c += uC*uSwirl*exp(-r*r*26.0)*0.6; }
  c = mix(c, mirror(rf)*0.88, min(fz, 0.85)); vec3 hv = normalize(uKeyDir - v); c += uKeyCol*pow(max(dot(n, hv), 0.0), 900.0)*3.2*day + uKeyCol*pow(max(dot(n, hv), 0.0), 60.0)*0.030;
  // the lines of data: rows of small strokes around the middle, like a page anyone can read
  if (uLines > 0.0) { float R = q*11.0, i = floor(R), f = abs(fract(R) - 0.5), w = fwidth(R) + 1e-3, row = smoothstep(0.17 + w, 0.17 - w, f)*step(1.5, i)*step(i, 9.5), len = 5.0 + i*3.0, a = (an/6.28318 + 0.5 + h11(i)*0.9)*len + t*0.02*(mod(i, 2.0)*2.0 - 1.0)*len, id = floor(a), u = fract(a), lo = 0.10, hi = 0.52 + 0.40*h11(id + i*17.0), aw = fwidth(a); if (aw > 0.5) aw = 0.02;
    float ink = row*smoothstep(lo - aw, lo + aw, u)*smoothstep(hi + aw, hi - aw, u), on = smoothstep(q - 0.02, q + 0.06, uLines*1.10); float lead = exp(-pow(abs(q - uLines*1.10)*9.0, 2.0))*step(uLines, 0.995); c = mix(c, vec3(0.90, 0.86, 1.0)*mix(0.95, 1.12, day), ink*on*0.92); c += vec3(0.45, 0.36, 1.0)*lead*0.55; }
  c = mix(c, c*0.55 + uC*0.10, smoothstep(0.975, 0.998, q)); // where water meets clay
  float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(v, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)); gl_FragColor = vec4(min(max(c, vec3(0.0)), vec3(8.0)), 1.0 - uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const none = () => once('basin-nonum', () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; });
function engrave(s) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.font = '640 104px "Google Sans Flex Rounded", sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 68); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }

export class Basin extends THREE.Group {
  constructor({ r = 1.3, kind = 'sys', fill = 1, digits = 1 } = {}) {
    super(); const T = GLASS[kind].map(C), low = plainly(); this.r = r; this.h = H * r; this.isBasin = true; this.q = new THREE.Vector3();
    const own = { uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uGlow: { value: 0 }, uSwirl: { value: 0 }, uLines: { value: 0 }, uFade: { value: 0 }, uWide: { value: 1 }, uLevel: { value: 0 }, uNum: { value: none() }, uNumK: { value: 0 }, uNumS: { value: digits }, uDrop: { value: Array.from({ length: DROPS }, () => new THREE.Vector4()) } }, u = this.u = { ...uniforms, ...own };
    this.glass = new THREE.Mesh(bowl(low), craft(new THREE.MeshStandardMaterial({ roughness: 0.1 }), { rim: 0.05, uni: own, key: 'basin', pars: GLAZE, surf: BOWL, extraFrag: 'diffuseColor.a = 1.0 - uFade;' })); this.water = new THREE.Mesh(disc(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: SURF(low ? 4 : 8) }));
    this.glass.scale.setScalar(r); this.glass.castShadow = this.glass.receiveShadow = true; this.add(this.glass, this.water); this.fill(fill);
  }
  /** the water rises from the foot (0) to just under the rim (1) */
  fill(k) { const e = Math.max(0, Math.min(1, k)), y = FLOOR + RISE * e, w = wide(e); this.water.position.y = y * this.r; this.water.scale.setScalar(Math.max(0.001, w * this.r)); this.water.visible = e > 0; this.level = e; this.u.uWide.value = w; this.u.uLevel.value = e > 0 ? y : -1; return this; }
  glow(k) { this.u.uGlow.value = k; return this; } swirl(k) { this.u.uSwirl.value = k; return this; } lines(k) { this.u.uLines.value = k; return this; } num(s) { s = String(s ?? ''); if (s === this.n) return this; this.n = s; const u = this.u; if (u.uNum.value !== none()) u.uNum.value.dispose(); u.uNum.value = s ? engrave(s) : none(); u.uNumK.value = s ? 1 : 0; return this; }
  fade(k) { this.u.uFade.value = k; for (const m of [this.glass.material, this.water.material]) m.transparent = k > 0; this.visible = k < 0.999; return this; }
  /** something touches the water */
  drop(p, k = 1) { const L = this.u.uDrop.value, d = L.reduce((a, b) => (b.w <= 0 ? -1 : b.z) < (a.w <= 0 ? -1 : a.z) || a.w <= 0 ? a : b.w <= 0 || b.z > a.z ? b : a), q = this.q; if (p) { q.set(...(p.toArray?.() || p)); this.parent?.localToWorld(q); this.water.worldToLocal(q); } else q.set(0, 0, 0); d.set(q.x, q.z, 0, k); return this; }
  update(dt) { for (const d of this.u.uDrop.value) if (d.w > 0 && (d.z += dt) > 2.6) d.w = 0; }
  dispose() { this.glass.material.dispose(); this.water.material.dispose(); if (this.u.uNum.value !== none()) this.u.uNum.value.dispose(); }
}
