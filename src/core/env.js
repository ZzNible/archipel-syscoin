// Shared atmosphere: one set of uniforms drives the sky, the haze, the sea and every material.
//
// FOR WHOEVER WRITES A MATERIAL. patch(material, options) gives a built-in material the light of the archipelago. Options:
//   sway      0.03 = bends with the wind and the gusts (needs geometry whose foot is at y = 0)
//   rim       strength of the light that outlines the silhouettes, 0 = none
//   extraVert GLSL run after <begin_vertex>; you may move `transformed` (object space)
//   surf      GLSL run BEFORE the light is computed: this is where a matter is made. You may read and change
//               diffuseColor.rgb, sysN (world normal, unit length), roughnessFactor (0..1), metalnessFactor, totalEmissiveRadiance
//             it works on Lambert materials too: there, roughnessFactor < 1 adds a cheap highlight of the sun
//   extraFrag GLSL run AFTER the light: you may change outgoingLight and diffuseColor.a
//   In both you can read: vWP (world position), sysN (world normal), sysV (unit vector from the eye to the point), sysD (distance to the eye),
//   vOP (object position in metres, sticks to moving and instanced objects), vON (object normal), uKeyDir, uKeyCol, uTime, tNoise (see render_bake.js),
//   and call skyBase(direction), gustAt(xz). vOP and vON exist only with `surf` or `local: true`.
//   uni       extra uniforms { name: { value } }; declare them yourself in `pars`
//   pars      GLSL declarations (functions, uniforms) placed at the top of the fragment shader
//   key       a name shared by all materials that use the same GLSL, so that they share one program
import * as THREE from 'three';
import { clamp, lerp } from './noise.js';
import { current } from './quality.js';
import { maps } from './render_bake.js';
import './render_tone.js';

const C = h => new THREE.Color(h);

export const uniforms = {
  uTime: { value: 0 },
  uTop: { value: C('#24408f') },
  uMid: { value: C('#7d8fd0') },
  uLow: { value: C('#ffb489') },
  uHor: { value: C('#ffe0a6') },
  uAnti: { value: C('#a58fc4') }, // horizon opposite the sun
  uSunDir: { value: new THREE.Vector3(0.6, 0.2, -0.7).normalize() },
  uSunCol: { value: C('#ffb066') },
  uSunSize: { value: 1 },
  uMoonDir: { value: new THREE.Vector3(-0.45, 0.42, -0.79).normalize() },
  uNight: { value: 0 },
  uAurora: { value: 0 },
  uFog: { value: 0.0021 },
  uWind: { value: 1 },
  uGust: { value: new THREE.Vector4(0.8, 0.6, 0, 0.4) }, // direction (x, z), phase, strength 0..1
  uStorm: { value: 0 },
  uKeyDir: { value: new THREE.Vector3(0, 1, 0) }, // towards the light that casts the shadows
  uKeyCol: { value: C('#ffffff') }, // its colour, intensity included
  uFillS: { value: C('#ffffff') }, // tint of the sky light on faces turned to the sun...
  uFillA: { value: C('#ffffff') }, // ...and on faces turned away
  uBounce: { value: C('#000000') }, // light sent back by the ground
  uCloudOff: { value: new THREE.Vector4(0, 0, 0.0017, 0.4) }, // drift (x, z), scale and strength of the shadows of clouds
  tNoise: maps.tNoise,
  uCalm: { value: new THREE.Vector4(0, 0, 0, 0) }, // the stage (x, y, z) and how much the rest melts into the light, 0..1
  uCalmR: { value: new THREE.Vector2(16, 40) }, // radius of the stage, radius where only the light is left
};

// t: 0 = golden sunset ... 1 = deep starry night. The night falls as the chapters are completed.
// ki, hi: strength of the key and of the sky; fs, fa: tint of the sky light on the sun side and away from it; bo: bounce of the ground
const KEYS = [
  { t: 0.0, top: '#4a8fdc', mid: '#9cc9ee', low: '#d7e9f2', hor: '#fff0d8', anti: '#c4d9ee', sun: '#ffe9bd', key: '#fff0d6', ki: 3.9, hs: '#d2e2ff', hg: '#a9a79c', hi: 1.75, fs: '#fff1df', fa: '#cfdfff', bo: '#e6cfa6', bk: 0.34, el: 26, night: 0.0, fog: 0.0021, sea: '#1a84a8', shal: '#7fe3d6' },
  { t: 0.22, top: '#3f7fd2', mid: '#a5c4ea', low: '#ffe0c2', hor: '#ffd39a', anti: '#d3cbe4', sun: '#ffcf8a', key: '#ffe0b4', ki: 3.9, hs: '#cbdaff', hg: '#a89a94', hi: 1.65, fs: '#ffe9cf', fa: '#c7d6ff', bo: '#e4b98e', bk: 0.34, el: 14, night: 0.05, fog: 0.0021, sea: '#17759c', shal: '#73d6cc' },
  { t: 0.42, top: '#2f5fae', mid: '#8f9fd6', low: '#ffbf9f', hor: '#ffc08a', anti: '#a9a6d0', sun: '#ff9f66', key: '#ffcaa0', ki: 3.5, hs: '#b9c8fb', hg: '#8d8390', hi: 1.6, fs: '#ffd9bf', fa: '#b9c8fb', bo: '#d39d86', bk: 0.32, el: 5, night: 0.25, fog: 0.0021, sea: '#155f8a', shal: '#5fbfc0' },
  { t: 0.6, top: '#15356f', mid: '#4a6bb0', low: '#b495b8', hor: '#f0b294', anti: '#5f79b4', sun: '#e0846a', key: '#cfdcff', ki: 2.9, hs: '#9db4f0', hg: '#5c6385', hi: 1.5, fs: '#e8cfd6', fa: '#a5baf6', bo: '#8a7d9c', bk: 0.26, el: -4, night: 0.62, fog: 0.0020, sea: '#103f6e', shal: '#3c93a6' },
  { t: 0.8, top: '#0a1f4a', mid: '#24508f', low: '#5a86b8', hor: '#b7bcc8', anti: '#35649c', sun: '#6a5a78', key: '#cadbff', ki: 3.0, hs: '#8aa6ec', hg: '#414f7c', hi: 1.5, fs: '#cfd6ec', fa: '#9fb6f4', bo: '#566a94', bk: 0.24, el: -10, night: 0.9, fog: 0.0019, sea: '#0c2f58', shal: '#2f7f98' },
  { t: 1.0, top: '#050f2a', mid: '#12305f', low: '#2b5a8a', hor: '#7fa3c4', anti: '#23507f', sun: '#2a3560', key: '#d2e0ff', ki: 3.1, hs: '#7e9ae2', hg: '#34406e', hi: 1.5, fs: '#b9c6ee', fa: '#96aef0', bo: '#425888', bk: 0.22, el: -16, night: 1.0, fog: 0.0018, sea: '#08213f', shal: '#267088' },
];

const _im = new THREE.Matrix4(), _big = new WeakMap();
/** largest scale among the copies of an instanced thing (64 of them at most are looked at, once) */
const copies = o => { let s = _big.get(o); if (!s) { s = 0; for (let i = 0, d = Math.max(1, Math.floor(o.count / 64)); i < o.count; i += d) { o.getMatrixAt(i, _im); s = Math.max(s, _im.getMaxScaleOnAxis()); } if (s) _big.set(o, s); } return s || 1; };
/** the wide shadow map has one point every 25 to 50 cm: what is less than a metre across is left out of it */
const coarse = fr => { const see = fr.intersectsObject; fr.intersectsObject = function (o) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() * (o.isInstancedMesh ? copies(o) : 1) >= 0.5 && see.call(this, o); }; };

export class Env {
  constructor(scene) {
    this.t = 0; this.target = 0; this.storm = 0; this.stormTarget = 0; this.U = uniforms;
    this.key = new THREE.DirectionalLight('#fff', 2); this.key.name = 'key';
    this.hemi = new THREE.HemisphereLight('#fff', '#334', 1);
    this.key.castShadow = true;
    const s = this.key.shadow;
    s.mapSize.set(2048, 2048); s.camera.near = 10; s.camera.far = 420; s.bias = -0.0004; s.radius = 2.2;
    this.span = 80; this.setShadowSpan(80);
    // the whole archipelago in one wide shadow map, redrawn only when the sun moves (no light of its own)
    this.far = new THREE.DirectionalLight('#fff', 0); this.far.name = 'far'; this.far.castShadow = true;
    const f = this.far.shadow; f.mapSize.set(2048, 2048); f.autoUpdate = false; f.needsUpdate = true; f.bias = -0.0012; f.normalBias = 0.55; f.radius = 1.5; f.camera.near = 10; f.camera.far = 900; f.camera.left = f.camera.bottom = -262; f.camera.right = f.camera.top = 262; f.camera.updateProjectionMatrix();
    coarse(f.getFrustum()); scene.add(this.key, this.key.target, this.far, this.far.target, this.hemi);
    this.seaDeep = C('#1d5a86'); this.seaShal = C('#53c0b8');
    this.focus = new THREE.Vector3();
    this._a = C('#000'); this._b = C('#000'); this._x = new THREE.Vector3(); this._y = new THREE.Vector3(); this._f = new THREE.Vector3(); this._farDir = new THREE.Vector3(); this._farAge = 99;
    this.keyDir = uniforms.uKeyDir.value; this.sunAz = -0.95; this.turn = 0; this.lift = 0.33; this.gust = 0;
    this.apply(0);
  }
  /** half size, in metres, of the zone where shadows are sharpest */
  setShadowSpan(r) {
    this.span = r; const q = current(), c = this.key.shadow.camera, s = q.far && r > 60 ? 66 : r; // beyond, the wide shadow map takes over
    c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.updateProjectionMatrix();
    this.key.shadow.normalBias = 1.6 * 2 * s / this.key.shadow.mapSize.x; this.key.shadow.needsUpdate = true;
  }
  mix(out, ka, kb, name, f) { this._a.set(ka[name]); this._b.set(kb[name]); out.copy(this._a).lerp(this._b, f); }
  apply(t) {
    t = clamp(t);
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a.t) / (b.t - a.t)), st = this.storm;
    const u = uniforms;
    this.mix(u.uTop.value, a, b, 'top', f); this.mix(u.uMid.value, a, b, 'mid', f);
    this.mix(u.uLow.value, a, b, 'low', f); this.mix(u.uHor.value, a, b, 'hor', f); this.mix(u.uAnti.value, a, b, 'anti', f);
    this.mix(u.uSunCol.value, a, b, 'sun', f);
    this.mix(this.key.color, a, b, 'key', f); this.key.intensity = lerp(a.ki, b.ki, f);
    this.mix(this.hemi.color, a, b, 'hs', f); this.mix(this.hemi.groundColor, a, b, 'hg', f); this.hemi.intensity = lerp(a.hi, b.hi, f);
    this.mix(u.uFillS.value, a, b, 'fs', f); this.mix(u.uFillA.value, a, b, 'fa', f); this.mix(u.uBounce.value, a, b, 'bo', f); u.uBounce.value.multiplyScalar(lerp(a.bk, b.bk, f));
    this.mix(this.seaDeep, a, b, 'sea', f); this.mix(this.seaShal, a, b, 'shal', f);
    u.uNight.value = lerp(a.night, b.night, f); u.uFog.value = lerp(a.fog, b.fog, f);
    if (st > 0.001) { // a storm steals the warmth and closes the horizon
      const grey = this._a, k = st * 0.8; for (const [n, h] of [['uTop', '#1a2036'], ['uMid', '#343d58'], ['uLow', '#4c566c'], ['uHor', '#6d7688'], ['uAnti', '#3b455c'], ['uSunCol', '#8a8f9c']]) { grey.set(h).multiplyScalar(1 - 0.55 * u.uNight.value); u[n].value.lerp(grey, k); }
      this.key.color.lerp(grey.set('#a9b6d6'), k); this.key.intensity *= 1 - 0.5 * st; this.hemi.color.lerp(grey.set('#8390b4'), k); u.uFog.value *= 1 + st * 0.9; this.seaDeep.lerp(grey.set('#0e2336'), k); this.seaShal.lerp(grey.set('#3f7f86'), k);
    }
    // seven eighths of the tint only: a neutral sky light stays neutral
    u.uFillS.value.multiplyScalar(1.22); u.uFillA.value.multiplyScalar(0.92);
    const el = THREE.MathUtils.degToRad(lerp(a.el, b.el, f)), az = this.sunAz;
    u.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    // key light: the sun (kept a little higher than drawn, for readable shadows), then the moon. In a chapter it turns to a flattering angle.
    const m = clamp((t - 0.42) / 0.16), lift = Math.max(el, this.lift), ka = az + this.turn;
    const sx = Math.sin(ka) * Math.cos(lift), sy = Math.sin(lift), sz = -Math.cos(ka) * Math.cos(lift);
    const md = u.uMoonDir.value, ct = Math.cos(this.turn2 || 0), sn = Math.sin(this.turn2 || 0), mx = md.x * ct - md.z * sn, mz = md.x * sn + md.z * ct;
    this.keyDir.set(lerp(sx, mx, m), lerp(sy, md.y + 0.15, m), lerp(sz, mz, m)).normalize();
    const st2 = clamp((this.lift - 0.33) / 0.23); this.key.intensity *= 1 + 0.32 * st2; this.hemi.intensity *= 1 - 0.14 * st2; // on a stage: more contrast between light and shade
    u.uKeyCol.value.copy(this.key.color).multiplyScalar(this.key.intensity);
    this.t = t;
  }
  /** turns the key light so that the stage of a chapter is lit from the side, whatever the direction it faces */
  pose(front) {
    const u = uniforms, want = (d) => { if (front == null) return 0; let e = Math.atan2(d.x, d.z) - front; e = Math.atan2(Math.sin(e), Math.cos(e)); // 0 = the light comes from behind the player
      const s = e < 0 ? -1 : 1, g = clamp(Math.abs(e), 0.62, 1.55); return clamp(s * g - e, -1.45, 1.45); };
    return [want(u.uSunDir.value), want(u.uMoonDir.value)];
  }
  update(dt, focus) {
    const u = uniforms, g = globalThis.__game, q = current(), isle = g?.mode === 'level' && g.level ? g.world?.isles?.[g.level.id] : null, d = Math.min(dt, 0.1), ease = k => 1 - Math.exp(-d * k);
    u.uTime.value += dt; let dirty = Math.abs(this.t - this.target) > 0.0005;
    const [w1, w2] = this.pose(isle ? isle.stage.rotation.y : null), lift = isle ? 0.56 : 0.33, k = this._posed === undefined ? 1 : ease(1.6); this._posed = 1;
    if (Math.abs(w1 + this.turn) > 0.002 || Math.abs(w2 + (this.turn2 || 0)) > 0.002 || Math.abs(lift - this.lift) > 0.002 || Math.abs(this.storm - this.stormTarget) > 0.002) {
      this.turn += (-w1 - this.turn) * k; this.turn2 = (this.turn2 || 0) + (-w2 - (this.turn2 || 0)) * k; this.lift += (lift - this.lift) * k; this.storm += (this.stormTarget - this.storm) * ease(0.9); u.uStorm.value = this.storm; dirty = true;
    }
    if (dirty) this.apply(this.t + (this.target - this.t) * ease(0.55));
    // gusts travel over the grass, the sails and the sea; their direction turns slowly
    const T = u.uTime.value, a = 0.62 + Math.sin(T * 0.021) * 0.5, gs = u.uGust.value; this.gust = clamp(0.34 + 0.5 * Math.sin(T * 0.23) * Math.sin(T * 0.071 + 1.3) + 0.22 * Math.sin(T * 0.53 + 0.7) + this.storm * 0.55);
    gs.set(Math.cos(a), Math.sin(a), gs.z + d * (0.9 + this.gust * 0.9), this.gust); const co = u.uCloudOff.value; co.x -= gs.x * d * 3.2; co.y -= gs.y * d * 3.2; co.w = q.post ? lerp(0.46, 0.30, u.uNight.value) : 0;
    this.shadows(d, focus, q);
  }
  /** shadow frames move by whole texels of the light's own grid: nothing swims when the camera moves */
  shadows(dt, focus, q) {
    const s = this.key.shadow, f = this.far, on = this.key.castShadow && q.far > 0; if (f.visible !== on) { f.visible = f.castShadow = on; this.setShadowSpan(this.span); this._farAge = 99; }
    if (on && f.shadow.mapSize.x !== q.far) { const m = f.shadow; if (m.map) { m.map.depthTexture?.dispose(); m.map.dispose(); m.map = null; } m.mapSize.set(q.far, q.far); this._farAge = 99; }
    f.shadow.normalBias = 2.1 * 524 / (q.far || 1024); if (this._mapSize !== s.mapSize.x) { this._mapSize = s.mapSize.x; this.setShadowSpan(this.span); }
    if (focus) {
      this._f.copy(focus); const cam = this.view; if (cam && this.span > 60 && q.far) { // while flying, look ahead of the boat
        cam.getWorldDirection(this._x); this._x.y = 0; this._f.addScaledVector(this._x.normalize(), 34); }
      const z = this.keyDir, x = this._x.set(z.z, 0, -z.x).normalize(), y = this._y.crossVectors(z, x), tx = 2 * s.camera.right / s.mapSize.x * 2, p = this._f, a = Math.round(p.dot(x) / tx) * tx, b = Math.round(p.dot(y) / tx) * tx, c = Math.round(p.dot(z)); this.focus.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c);
    }
    this.key.target.position.copy(this.focus);
    this.key.position.copy(this.focus).addScaledVector(this.keyDir, 200);
    this.key.target.updateMatrixWorld();
    this._farAge += dt; const moved = this._farDir.dot(this.keyDir) < 0.99995, g = globalThis.__game, place = (g?.mode || '') + (g?.level?.id || ''); if (place !== this._farPlace) { this._farPlace = place; if (this._farAge < 98) this._farAge = Math.min(this._farAge, 0.4); } // the picture that opens an island has enough to do
    if (on && (this._farAge > 98 || moved && this._farAge > 1 || this._farAge > 12 && this.span > 60)) { this._farAge = 0; this._farDir.copy(this.keyDir); f.position.copy(this.keyDir).multiplyScalar(420); f.target.position.set(0, 0, 0); f.target.updateMatrixWorld(); f.updateMatrixWorld(); f.shadow.needsUpdate = true; }
  }
}

export const SKY_GLSL = /* glsl */`
uniform float uTime, uSunSize, uNight, uAurora, uFog;
uniform vec3 uTop, uMid, uLow, uHor, uSunDir, uSunCol, uMoonDir, uAnti;
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.0);
  // 1 towards the sun, 0 opposite: the warm bands are thick on one side and thin on the other
  float w = 0.5 + 0.5 * dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSunDir.x, 0.0, uSunDir.z)));
  float o = 1.0 - w; o *= o;
  vec3 c = mix(uHor, uLow, smoothstep(0.0, 0.07 + 0.08*w, h));
  c = mix(c, uMid, smoothstep(0.04 + 0.05*w, 0.24 + 0.15*w, h));
  // opposite the sun: the pale rose belt, then the shadow of the Earth
  c = mix(c, mix(uAnti, uMid, smoothstep(0.02, 0.30, h)), o * (1.0 - smoothstep(0.0, 0.42, h)) * 0.88);
  c = mix(c, uTop, smoothstep(0.15, 0.70, h));
  float g = max(dot(d, uSunDir), 0.0), g2 = g*g, g8 = g2*g2*g2*g2, day = 1.0 - uNight * 0.8;
  c += uSunCol * (g2*g2*g2 * 0.10 + pow(g8, 5.0) * 0.30 + pow(g8, 34.0) * 0.55) * day;
  float mg = max(dot(d, uMoonDir), 0.0);
  c += vec3(0.30, 0.42, 0.74) * (pow(mg, 14.0) * 0.07 + pow(mg, 120.0) * 0.20 + pow(mg, 900.0) * 0.30) * uNight;
  return c;
}`;
/** haze: thick near the water, thinner above; it glows towards the sun and cools away from it. xyz = its colour, w = its amount. Needs SKY_GLSL. */
export const HAZE_GLSL = /* glsl */`
uniform vec4 uCalm; uniform vec2 uCalmR;
vec4 sysHaze(vec3 v, float dist, float y0){
  float k = v.y * dist * 0.0135, od = uFog * dist * exp(-max(y0,0.0)*0.0135) * (abs(k) > 0.002 ? (1.0-exp(-clamp(k,-30.0,30.0)))/k : 1.0-k*0.5);
  float a = 1.0 - exp(-pow(max(od, 0.0), 1.42)); vec3 c = skyBase(normalize(vec3(v.x, max(v.y, 0.012), v.z)));
  float s = max(dot(v, uSunDir), 0.0); s *= s; s *= s; c += uSunCol * s * s * 0.20 * (1.0 - uNight*0.85);
  vec3 wp = cameraPosition + v*dist; float q = smoothstep(uCalmR.x, uCalmR.y, length(wp.xz - uCalm.xz)) * uCalm.w; a = max(a, q*0.93); return vec4(c, clamp(a, 0.0, 1.0)); }`;
/** 0..1: a gust passing over the point p (world xz). Needs uGust. */
export const GUST_GLSL = /* glsl */`
float gustAt(vec2 p){ float s = dot(p, uGust.xy)*0.052 - uGust.z, x = dot(p, vec2(-uGust.y, uGust.x)); float w = (0.5+0.5*sin(s + sin(x*0.043+uGust.z*0.3)*1.4)) * (0.6+0.4*sin(x*0.061 - s*0.37)); return smoothstep(0.22, 0.95, w) * uGust.w; }`;

// ---------- light, added to the shaders of the engine ----------
const CLOUDSH = `float sysCloud(vec2 p){ return uCloudOff.w > 0.0 ? 1.0 - uCloudOff.w*smoothstep(0.50,0.66,texture2D(tNoise,(p+uCloudOff.xy)*uCloudOff.z).r) : 1.0; }`;
const SHADOW = /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float sysTap(sampler2DShadow m, vec3 c, float r, float phi){ float s = 0.0; for (int i=0;i<6;i++) s += texture(m, vec3(c.xy + vogelDiskSample(i, 6, phi)*r, c.z)); return s/6.0; }
float sysShadow(){
  float phi = interleavedGradientNoise(gl_FragCoord.xy)*PI2; vec3 a = vDirectionalShadowCoord[0].xyz; a.z += directionalLightShadows[0].shadowBias;
  vec2 e = abs(a.xy-0.5)*2.0; float near = (1.0-smoothstep(0.84,0.98,max(e.x,e.y))) * step(a.z,1.0), s0 = 1.0, s1 = 1.0;
  if (near > 0.0) s0 = sysTap(directionalShadowMap[0], a, directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize.x, phi);
  #if NUM_DIR_LIGHT_SHADOWS > 1
  if (near < 1.0) { vec3 b = vDirectionalShadowCoord[1].xyz; b.z += directionalLightShadows[1].shadowBias; vec2 q = abs(b.xy-0.5)*2.0; if (max(q.x,q.y) < 1.0 && b.z <= 1.0) s1 = sysTap(directionalShadowMap[1], b, directionalLightShadows[1].shadowRadius/directionalLightShadows[1].shadowMapSize.x, phi); }
  #endif
  return mix(s1, s0, near); }
#endif`;
// only the first directional light shines; the second one lends its shadow map
const LFB = (() => { const s = THREE.ShaderChunk.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (a < 0 || b < 0) { console.warn('light model not installed'); return s; }
  const lamps = s.slice(0, a).replace('RE_Direct( directLight', 'if ( directLight.visible ) RE_Direct( directLight'); // a lamp out of reach costs nothing
  return lamps + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  { DirectionalLight sun = directionalLights[ 0 ]; getDirectionalLightInfo( sun, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( receiveShadow ) sysSh = dot(normal, directLight.direction) > 0.0 ? sysShadow() : 0.0;
    #endif
    sysSh *= sysCloud(vWP.xz); directLight.color *= sysSh;
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#endif
` + s.slice(b); })();
// sky light depends on where a face looks, the ground sends warm light back, polished things mirror the sky
const FILL = /* glsl */`
  #if defined( RE_IndirectDiffuse )
  { vec2 sa = normalize(uSunDir.xz + 1e-5); irradiance *= mix(uFillA, uFillS, smoothstep(-0.9, 1.0, dot(sysN.xz, sa)));
    irradiance += uBounce * (0.30 + 0.70*max(-sysN.y, 0.0) + 0.45*(1.0-abs(sysN.y))) * exp(-max(vWP.y,0.0)*0.012); }
  #endif
  #if defined( STANDARD ) && defined( RE_IndirectSpecular )
  { vec3 r = reflect(sysV, sysN); float up = smoothstep(-0.25, 0.22, r.y + (material.roughness-0.5)*0.1); vec3 s = skyBase(normalize(vec3(r.x, mix(abs(r.y), 0.45, material.roughness*0.7)+0.02, r.z)));
    radiance += mix(uBounce*0.9 + uAnti*0.10, s, up) * (1.0 - 0.45*material.roughness); }
  #endif`;

let patchId = 0;
/** Give a built-in material our light, haze, optional wind sway and rim light. See the top of this file. */
export function patch(mat, { sway = 0, rim = 0.22, extraVert = '', extraFrag = '', surf = '', pars = '', local = false, uni = null, key = '' } = {}) {
  const lit = !!(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial || mat.isMeshToonMaterial), std = !!mat.isMeshStandardMaterial, add = mat.blending === THREE.AdditiveBlending, obj = !!surf || local;
  const k = `sys2|${sway}|${rim}|${lit ? 1 : 0}${std ? 1 : 0}${add ? 1 : 0}${obj ? 1 : 0}|${key || (extraVert || extraFrag || surf || pars ? ++patchId : '')}`;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, uni || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${obj ? 'varying vec3 vOP, vON;' : ''}\nuniform float uTimeV;\nuniform float uWind;\n${sway ? `uniform vec4 uGust;\n${GUST_GLSL}` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          mat4 sysM = modelMatrix * instanceMatrix; vec4 wp0 = sysM * vec4(0.0,0.0,0.0,1.0);
        #else
          mat4 sysM = modelMatrix; vec4 wp0 = sysM * vec4(position,1.0);
        #endif
        ${obj ? 'vOP = position * vec3(length(sysM[0].xyz), length(sysM[1].xyz), length(sysM[2].xyz)); vON = normal;' : ''}
        ${sway ? `{ float swK = ${sway.toFixed(3)} * max(position.y,0.0), gu = gustAt(wp0.xz); vec2 fl = vec2(sin(uTimeV*1.3 + wp0.x*0.13 + wp0.z*0.09 + position.y*0.4), cos(uTimeV*1.1 + wp0.z*0.15)*0.6) + sin(uTimeV*(4.6+wp0.x*0.01) + dot(wp0.xz, vec2(0.7,0.9)) + position.y*1.7)*0.35*gu;
        vec3 wo = vec3(fl.x*(0.8+gu) + uGust.x*gu*2.6, -gu*0.35, fl.y*(0.8+gu) + uGust.y*gu*2.6) * swK * uWind; mat3 im = mat3(sysM); transformed += (wo * im) / max(dot(im[0],im[0]), 1e-6); }` : ''}
        ${extraVert}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
        #else
          vWP = (modelMatrix * vec4(transformed,1.0)).xyz;
        #endif`);
    sh.uniforms.uTimeV = uniforms.uTime;
    const view = 'vec3 sysV = vWP - cameraPosition; float sysD = length(sysV); sysV /= max(sysD, 1e-4);';
    let fs = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${obj ? 'varying vec3 vOP, vON;' : ''}\n${SKY_GLSL}\n${HAZE_GLSL}\nuniform vec3 uKeyDir, uKeyCol, uFillS, uFillA, uBounce; uniform vec4 uCloudOff, uGust; uniform sampler2D tNoise; float sysSh = 1.0;\n${CLOUDSH}\n${GUST_GLSL}\n${pars}`)
      // a tiny triangle seen exactly edge-on has no computable flat normal (NaN): let it face the camera
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n if (!(dot(normal, normal) > 0.5)) { normal = normalize(vViewPosition); nonPerturbedNormal = normal; }`)
      .replace('#include <opaque_fragment>', `
        ${lit ? '' : `${view} vec3 sysN = cross(dFdx(vWP), dFdy(vWP)); sysN = dot(sysN, sysN) > 1e-20 ? normalize(sysN) : -sysV;`}
        ${extraFrag}
        #include <opaque_fragment>
        ${rim ? `{ // rounding can make the base negative, and pow(negative) is NaN
          float rimv = pow(clamp(1.0 - abs(dot(sysN, sysV)), 0.0, 1.0), 3.0), back = max(dot(sysV, uSunDir), 0.0), bm = max(dot(sysV, uMoonDir), 0.0); back *= back;
          gl_FragColor.rgb += (skyBase(normalize(vec3(sysV.x, 0.10, sysV.z)))*0.62 + uSunCol*back*(1.0-uNight)*1.5 + vec3(0.42,0.56,0.95)*bm*bm*uNight*0.9) * rimv * ${(rim * 1.15).toFixed(3)} * (0.35 + 0.65*smoothstep(-0.05,0.4,sysN.y)); }` : ''}
        vec4 sysH = sysHaze(sysV, sysD, cameraPosition.y);
        ${add ? '\n#ifdef TONE_MAPPING\n gl_FragColor.rgb *= 0.5; // without the post chain, light is added after the film curve and would look twice as strong\n#endif\n' : ''}
        gl_FragColor.rgb = ${add ? 'gl_FragColor.rgb * (1.0 - sysH.w)' : 'mix(gl_FragColor.rgb, sysH.rgb, sysH.w)'};
        ${mat.toneMapped === false ? '#if 0' : '#if defined( OPAQUE ) && ! defined( TONE_MAPPING )'}
          gl_FragColor.a = 0.0; // the alpha of the picture counts what is transparent: the lens keeps glass and glows sharp
        #endif`);
    if (lit) fs = fs
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${SHADOW}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${view} vec3 sysN = transformNormalByInverseViewMatrix(normal, viewMatrix);
        ${surf ? `${std ? '' : 'float roughnessFactor = 1.0, metalnessFactor = 0.0;'}
        { ${surf} }
        sysN = normalize(sysN); normal = normalize((viewMatrix * vec4(sysN, 0.0)).xyz);` : ''}
        { // the tide leaves a dark, glossy line on sand, rocks and posts
          float wet = smoothstep(0.95, 0.30, vWP.y + (texture2D(tNoise, vWP.xz*0.06).r-0.5)*0.9); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60,0.57,0.62), wet); ${std ? 'roughnessFactor *= 1.0-0.55*wet;' : ''} }`)
      .replace('#include <lights_fragment_begin>', LFB)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${FILL}`);
    if (lit && !std && surf) fs = fs.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        if (roughnessFactor < 0.98) { float gl = 1.0-roughnessFactor; vec3 hv = normalize(uKeyDir - sysV); float sp = pow(max(dot(sysN, hv), 0.0), exp2(2.0 + 8.0*gl)); totalEmissiveRadiance += uKeyCol * sysSh * sp * gl * gl * 0.55 * mix(vec3(1.0), diffuseColor.rgb, metalnessFactor) + skyBase(normalize(reflect(sysV, sysN) + vec3(0.0,0.02,0.0))) * gl * 0.16 * pow(1.0-clamp(-dot(sysN, sysV),0.0,1.0), 3.0); }`);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => k;
  return mat;
}
