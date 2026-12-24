// Shared atmosphere: one set of uniforms drives the sky, the fog, the sea and every material.
import * as THREE from 'three';
import { clamp, lerp } from './noise.js';

const C = h => new THREE.Color(h);

export const uniforms = {
  uTime: { value: 0 },
  uTop: { value: C('#24408f') },
  uMid: { value: C('#7d8fd0') },
  uLow: { value: C('#ffb489') },
  uHor: { value: C('#ffe0a6') },
  uSunDir: { value: new THREE.Vector3(0.6, 0.2, -0.7).normalize() },
  uSunCol: { value: C('#ffb066') },
  uSunSize: { value: 1 },
  uMoonDir: { value: new THREE.Vector3(-0.45, 0.42, -0.79).normalize() },
  uNight: { value: 0 },
  uAurora: { value: 0 },
  uFog: { value: 0.0021 },
  uWind: { value: 1 },
};

// t: 0 = golden sunset ... 1 = deep starry night. The night falls as the chapters are completed.
const KEYS = [
  { t: 0.0, top: '#2b4aa0', mid: '#8b8fd4', low: '#ff9f7c', hor: '#ffd695', sun: '#ffb469', key: '#ffd0a0', ki: 2.7, hs: '#b9c2f5', hg: '#8d7088', hi: 2.0, el: 13, night: 0.0, fog: 0.00135, sea: '#1d5a86', shal: '#53c0b8' },
  { t: 0.22, top: '#22388c', mid: '#7f76c4', low: '#ff8a76', hor: '#ffbf83', sun: '#ff8f58', key: '#ffb48a', ki: 2.3, hs: '#a5aef2', hg: '#7a6088', hi: 1.9, el: 6.5, night: 0.1, fog: 0.0014, sea: '#1b4a7c', shal: '#4aa9b4' },
  { t: 0.42, top: '#182a72', mid: '#5d58ab', low: '#d9688a', hor: '#ff9a7e', sun: '#ff7550', key: '#e59bb0', ki: 1.7, hs: '#8f9cf2', hg: '#5e4d84', hi: 1.75, el: 1.2, night: 0.35, fog: 0.0015, sea: '#183d73', shal: '#3f8dac' },
  { t: 0.6, top: '#0f1d58', mid: '#33429a', low: '#7a5fb4', hor: '#d98aa6', sun: '#c0607a', key: '#c0c4ff', ki: 1.7, hs: '#90a0f2', hg: '#4b4478', hi: 1.6, el: -5, night: 0.7, fog: 0.0015, sea: '#12305f', shal: '#357aa0' },
  { t: 0.8, top: '#081440', mid: '#1c3184', low: '#3e4fa6', hor: '#7f86cf', sun: '#5a4a80', key: '#c4d2ff', ki: 1.9, hs: '#8ba0ee', hg: '#3f4072', hi: 1.6, el: -10, night: 0.92, fog: 0.0014, sea: '#0e2650', shal: '#2c6a95' },
  { t: 1.0, top: '#040b2a', mid: '#10236a', low: '#23408f', hor: '#4d6cbd', sun: '#2a3060', key: '#d2deff', ki: 2.1, hs: '#86a0ee', hg: '#363c6a', hi: 1.55, el: -16, night: 1.0, fog: 0.0013, sea: '#0a1d43', shal: '#25608c' },
];

export class Env {
  constructor(scene) {
    this.t = 0; this.target = 0;
    this.key = new THREE.DirectionalLight('#fff', 2);
    this.hemi = new THREE.HemisphereLight('#fff', '#334', 1);
    this.key.castShadow = true;
    const s = this.key.shadow;
    s.mapSize.set(2048, 2048); s.camera.near = 10; s.camera.far = 420; s.bias = -0.0006; s.normalBias = 0.4; s.radius = 3;
    this.setShadowSpan(80);
    scene.add(this.key, this.key.target, this.hemi);
    this.seaDeep = C('#1d5a86'); this.seaShal = C('#53c0b8');
    this.focus = new THREE.Vector3();
    this._a = C('#000'); this._b = C('#000');
    this.keyDir = new THREE.Vector3(0, 1, 0);
    this.apply(0);
  }
  setShadowSpan(r) {
    const c = this.key.shadow.camera;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.updateProjectionMatrix();
    this.key.shadow.needsUpdate = true;
  }
  mix(out, ka, kb, name, f) { this._a.set(ka[name]); this._b.set(kb[name]); out.copy(this._a).lerp(this._b, f); }
  apply(t) {
    t = clamp(t);
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a.t) / (b.t - a.t));
    const u = uniforms;
    this.mix(u.uTop.value, a, b, 'top', f); this.mix(u.uMid.value, a, b, 'mid', f);
    this.mix(u.uLow.value, a, b, 'low', f); this.mix(u.uHor.value, a, b, 'hor', f);
    this.mix(u.uSunCol.value, a, b, 'sun', f);
    this.mix(this.key.color, a, b, 'key', f); this.key.intensity = lerp(a.ki, b.ki, f);
    this.mix(this.hemi.color, a, b, 'hs', f); this.mix(this.hemi.groundColor, a, b, 'hg', f); this.hemi.intensity = lerp(a.hi, b.hi, f);
    this.mix(this.seaDeep, a, b, 'sea', f); this.mix(this.seaShal, a, b, 'shal', f);
    u.uNight.value = lerp(a.night, b.night, f); u.uFog.value = lerp(a.fog, b.fog, f);
    const el = THREE.MathUtils.degToRad(lerp(a.el, b.el, f)), az = -0.95;
    u.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    // key light: the sun (kept a little higher than drawn, for readable shadows), then the moon
    const m = clamp((t - 0.42) / 0.16), lift = Math.max(el, 0.34);
    const sx = Math.sin(az) * Math.cos(lift), sy = Math.sin(lift), sz = -Math.cos(az) * Math.cos(lift);
    const md = u.uMoonDir.value;
    this.keyDir.set(lerp(sx, md.x, m), lerp(sy, md.y + 0.15, m), lerp(sz, md.z, m)).normalize();
    this.t = t;
  }
  update(dt, focus) {
    uniforms.uTime.value += dt;
    if (Math.abs(this.t - this.target) > 0.0005) this.apply(this.t + (this.target - this.t) * (1 - Math.exp(-dt * 0.55)));
    if (focus) {
      // snap to shadow texels so that shadows do not shimmer when the camera moves
      const span = this.key.shadow.camera.right * 2, step = span / this.key.shadow.mapSize.x * 4;
      this.focus.set(Math.round(focus.x / step) * step, Math.round(focus.y / step) * step, Math.round(focus.z / step) * step);
    }
    this.key.target.position.copy(this.focus);
    this.key.position.copy(this.focus).addScaledVector(this.keyDir, 200);
    this.key.target.updateMatrixWorld();
  }
}

export const SKY_GLSL = /* glsl */`
uniform float uTime, uSunSize, uNight, uAurora, uFog;
uniform vec3 uTop, uMid, uLow, uHor, uSunDir, uSunCol, uMoonDir;
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.0);
  vec3 c = mix(uHor, uLow, smoothstep(0.0, 0.13, h));
  c = mix(c, uMid, smoothstep(0.07, 0.36, h));
  c = mix(c, uTop, smoothstep(0.26, 0.85, h));
  // warm side towards the sun, cool side opposite
  float s = dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSunDir.x, 0.0, uSunDir.z)));
  float side = 0.5 - 0.5 * s;
  c = mix(c, mix(uMid, uTop, 0.35), side * (1.0 - smoothstep(0.0, 0.5, h)) * (0.62 - 0.35 * uNight));
  float g = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(g, 6.0) * 0.16 + pow(g, 42.0) * 0.4) * (1.0 - uNight * 0.75);
  float mg = max(dot(d, uMoonDir), 0.0);
  c += vec3(0.32, 0.42, 0.75) * (pow(mg, 24.0) * 0.12 + pow(mg, 220.0) * 0.35) * uNight;
  return c;
}`;

let patchId = 0;
/** Give a built-in material our atmospheric fog, optional wind sway and rim light. */
export function patch(mat, { sway = 0, rim = 0.22, extraVert = '', extraFrag = '', uni = null, key = '' } = {}) {
  const k = `sys|${sway}|${rim}|${key || (extraVert || extraFrag ? ++patchId : '')}`;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, uni || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\nuniform float uTimeV;\nuniform float uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 wp0 = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
        #else
          vec4 wp0 = modelMatrix * vec4(position,1.0);
        #endif
        ${sway ? `float swK = ${sway.toFixed(3)} * max(position.y,0.0) * uWind;
        transformed.x += sin(uTimeV*1.3 + wp0.x*0.13 + wp0.z*0.09 + position.y*0.4) * swK;
        transformed.z += cos(uTimeV*1.1 + wp0.z*0.15) * swK * 0.6;` : ''}
        ${extraVert}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
        #else
          vWP = (modelMatrix * vec4(transformed,1.0)).xyz;
        #endif`);
    sh.uniforms.uTimeV = uniforms.uTime;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${SKY_GLSL}`)
      .replace('#include <opaque_fragment>', `${extraFrag}\n#include <opaque_fragment>`)
      // a tiny triangle seen exactly edge-on has no computable flat normal (NaN): let it face the camera
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n if (!(dot(normal, normal) > 0.5)) { normal = normalize(vViewPosition); nonPerturbedNormal = normal; }`)
      .replace('#include <fog_fragment>', `
        vec3 vdir = vWP - cameraPosition; float vdist = length(vdir); vdir /= max(vdist, 1e-4);
        ${rim ? `#ifndef FLAT_RIM_OFF
          vec3 nrm = cross(dFdx(vWP), dFdy(vWP)); nrm /= max(length(nrm), 1e-12);
          float rimv = pow(clamp(1.0 - abs(dot(nrm, vdir)), 0.0, 1.0), 3.0) /* rounding can make it negative, and pow(negative) is NaN */;
          gl_FragColor.rgb += skyBase(normalize(vec3(vdir.x, 0.12, vdir.z))) * rimv * ${rim.toFixed(3)} * (0.35 + 0.65*smoothstep(0.02,0.4,nrm.y));
        #endif` : ''}
        float fa = 1.0 - exp(-pow(vdist * uFog, 1.55));
        fa *= mix(1.0, 0.72, smoothstep(20.0, 160.0, vWP.y));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, skyBase(normalize(vec3(vdir.x, max(vdir.y, 0.015), vdir.z))), clamp(fa, 0.0, 1.0));`);
  };
  mat.customProgramCacheKey = () => k;
  return mat;
}
