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
//
// THE CALM. Behind a lesson the scenery steps back. env.calm() melts what is far from the stage into the light of the moment, like morning mist
// round a model: the colours leave first, then the contrast, and a pale silhouette stays. It works at every hour and on every material (ground, plants,
// water, people, glows).
//   env.calm({ x, z, r0, r1, k })   x, z: centre of the stage in the coordinates of the world (ctx.world([0, 0, 0]) gives them)
//                                   r0: metres round it where nothing changes; r1: metres from which the mist is complete
//                                   k: 0 = nothing melts, 0.5 = a quiet background, 1 = hardly more than light. Even at 1 the shapes stay readable
//   env.calm({ k: 0.8 })            what is not given keeps the default of the island
//   env.calm({ ... }, 2.5)          eased over 1.2 s, or over the seconds you give (0 = at once)
//   env.calm('isle')                back to what the island had when it began
//   env.calm(null)                  nothing melts any more
// A chapter gets it by itself when it begins (its plaza, k = 0.5: see CALM below) and loses it in flight: call it only when a beat needs more or less.
// In a shader written by hand, HAZE_GLSL gives sysHaze() (haze and calm at once, xyz = colour, w = amount) or, one by one, sysAir(), sysCalm(world position)
// and sysMelt(colour, light, amount).
import * as THREE from 'three';
import { clamp, lerp } from './noise.js';
import { current } from './quality.js';
import { maps } from './render_bake.js';
import { thrifty } from './sight.js';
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
  uCalm: { value: new THREE.Vector4(0, 0, 0, 0) }, // see THE CALM above: x, z = centre of the stage, w = strength 0..1. y: the morning mist, see mist()
  uCalmR: { value: new THREE.Vector2(18, 52) }, // radius of the stage, radius where the mist is complete
};

// t: 0 = clear afternoon, 0.17 = late afternoon, 0.32 = golden end of day, 0.47 = pink dusk, 0.64 = blue hour, 0.84 = nightfall, 1 = starry night.
// The night falls as the chapters are completed. The mood is carried by the sky and the haze; what lights the objects stays almost white at every hour.
// ki, hi: strength of the key and of the sky; fs, fa: tint of the sky light on the sun side and away from it; bo: bounce of the ground
const KEYS = [
  { t: 0.00, top: '#2f78cf', mid: '#79b4e6', low: '#b9d9ee', hor: '#e2ebee', anti: '#aecde4', sun: '#fff0cf', key: '#fff0d8', ki: 4.7, hs: '#cfe0fa', hg: '#8c8068', hi: 1.08, fs: '#fff4e8', fa: '#e6edf8', bo: '#cdb68c', bk: 0.26, el: 30, night: 0.00, fog: 0.0013, sea: '#14607c', shal: '#62bfb8' },
  { t: 0.17, top: '#2f73c6', mid: '#86b8e2', low: '#d3e0e6', hor: '#f4e2c4', anti: '#c6d8eb', sun: '#ffe0a8', key: '#ffebc8', ki: 4.8, hs: '#cfdef8', hg: '#8a7a62', hi: 1.08, fs: '#ffefdc', fa: '#e4ebf6', bo: '#cda97c', bk: 0.26, el: 20, night: 0.02, fog: 0.0014, sea: '#145d79', shal: '#5fb8b2' },
  { t: 0.32, top: '#306bb5', mid: '#a0c5e8', low: '#ffe2bd', hor: '#ffd196', anti: '#cdd4e2', sun: '#ffc47c', key: '#ffd6a0', ki: 4.9, hs: '#ccd9f2', hg: '#86705a', hi: 1.18, fs: '#ffe9cf', fa: '#e2e8f2', bo: '#cd9c70', bk: 0.25, el: 12, night: 0.08, fog: 0.0015, sea: '#155a76', shal: '#5cafaa' },
  { t: 0.47, top: '#33679f', mid: '#9cbcde', low: '#f9d4c4', hor: '#ffcfa9', anti: '#b6c6dc', sun: '#ffb28e', key: '#ffdac4', ki: 4.4, hs: '#c6d3ec', hg: '#7c6c66', hi: 1.36, fs: '#ffe8dc', fa: '#dfe6f2', bo: '#dcbca8', bk: 0.19, el: 4, night: 0.28, fog: 0.0016, sea: '#175473', shal: '#569fa6' },
  { t: 0.64, top: '#1c4882', mid: '#5089c3', low: '#b4ccdb', hor: '#f7dec5', anti: '#7099c5', sun: '#eeb896', key: '#e6edfb', ki: 3.1, hs: '#b9cbe8', hg: '#66707e', hi: 1.45, fs: '#ebecee', fa: '#dbe4f0', bo: '#98a3b6', bk: 0.17, el: -4, night: 0.62, fog: 0.0016, sea: '#185a8a', shal: '#519fb4' },
  { t: 0.84, top: '#0f2d5f', mid: '#2a61a2', low: '#6f9fca', hor: '#c6d6df', anti: '#457cb2', sun: '#7a7f96', key: '#dfe8f9', ki: 2.7, hs: '#c3d4ec', hg: '#8090a8', hi: 1.3, fs: '#e2e8f0', fa: '#d3dfee', bo: '#6d86ae', bk: 0.15, el: -10, night: 0.90, fog: 0.0016, sea: '#11416f', shal: '#3f8fa8' },
  { t: 1.00, top: '#081c42', mid: '#19457c', low: '#3f78aa', hor: '#95bad4', anti: '#2e6599', sun: '#33486c', key: '#dde7f8', ki: 2.7, hs: '#b8cce8', hg: '#6c81a0', hi: 1.16, fs: '#d8e1ee', fa: '#cddbec', bo: '#587199', bk: 0.14, el: -16, night: 1.00, fog: 0.0017, sea: '#0d3054', shal: '#327f98' },
];
/** what a chapter begins with: the plaza and a little more stays clear, the hills behind it soften, the other islands are only light */
const CALM = { pad: 6, soft: 120, k: 0.22 };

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
    s.mapSize.set(2048, 2048); s.camera.near = 10; s.camera.far = 420; s.bias = 0;
    this.span = 80; this.setShadowSpan(80);
    // the whole archipelago in one wide shadow map, redrawn only when the sun moves (no light of its own)
    this.far = new THREE.DirectionalLight('#fff', 0); this.far.name = 'far'; this.far.castShadow = true;
    const f = this.far.shadow; f.mapSize.set(2048, 2048); f.autoUpdate = false; f.needsUpdate = true; f.bias = -0.0012; f.normalBias = 0.55; f.radius = 2.1; f.camera.near = 10; f.camera.far = 900; f.camera.left = f.camera.bottom = -262; f.camera.right = f.camera.top = 262; f.camera.updateProjectionMatrix();
    thrifty(s, uniforms.uKeyDir.value); coarse(f.getFrustum()); scene.add(this.key, this.key.target, this.far, this.far.target, this.hemi);
    this.seaDeep = C('#1d5a86'); this.seaShal = C('#53c0b8');
    this.focus = new THREE.Vector3();
    this._a = C('#000'); this._b = C('#000'); this._x = new THREE.Vector3(); this._y = new THREE.Vector3(); this._f = new THREE.Vector3(); this._farDir = new THREE.Vector3(); this._farAge = 99;
    this.keyDir = uniforms.uKeyDir.value; this.sunAz = -0.95; this.turn = 0; this.lift = 0.33; this.gust = 0;
    this.apply(0);
  }
  /** half size, in metres, of the zone where shadows are sharpest */
  setShadowSpan(r) {
    this.span = r; const q = current(), c = this.key.shadow.camera, s = q.far && r > 60 ? q.far > 1024 ? 66 : 46 : r; // beyond, the wide shadow map takes over
    c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.updateProjectionMatrix();
    const tx = 2 * s / this.key.shadow.mapSize.x; this.key.shadow.radius = 1 / tx; /* points of the map in one metre, see sysSun */ this.key.shadow.normalBias = 0.5 * tx; this.key.shadow.needsUpdate = true;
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
    const st2 = clamp((this.lift - 0.33) / 0.23); this.key.intensity *= 1 + 0.18 * st2; // on a stage, a little more light
    u.uKeyCol.value.copy(this.key.color).multiplyScalar(this.key.intensity);
    this.t = t;
  }
  /** the morning mist: nothing is seen beyond d metres; 0 or Infinity: no mist. It hides what has not been made yet */
  mist(d) { uniforms.uCalm.value.y = d > 0 && d < 4000 ? 1.4 / d : 0; }
  /** the island where a chapter is being played, or null */
  here() { const g = globalThis.__game; return g?.mode === 'level' && g.level ? g.world?.isles?.[g.level.id] || null : null; }
  /** melts the scenery away from the stage into the light. See THE CALM at the top of this file */
  calm(o, dur = 1.2) {
    const u = uniforms, c = u.uCalm.value, r = u.uCalmR.value, I = this.here(), d = I ? { x: I.pos.x, z: I.pos.z, r0: I.spec.plaza + CALM.pad, r1: I.spec.plaza + CALM.pad + CALM.soft, k: CALM.k } : { x: c.x, z: c.z, r0: r.x, r1: r.y, k: CALM.k };
    this._isle = I; const b = o === null ? { x: c.x, z: c.z, r0: r.x, r1: r.y, k: 0 } : { ...d, ...(typeof o === 'object' ? o : null) }; if (o && typeof o === 'object' && o.r1 == null && o.r0 != null) b.r1 = b.r0 + CALM.soft;
    if (c.w < 0.004) { c.set(b.x, c.y, b.z, c.w); r.set(b.r0, b.r1); } // nothing is melted yet: only the strength has to move
    this._calm = { t: 0, dur, a: [c.x, c.z, r.x, r.y, c.w], b: [b.x, b.z, b.r0, Math.max(b.r1, b.r0 + 1), clamp(b.k)] }; if (dur <= 0) this._melt(1);
  }
  _melt(dt) { const m = this._calm; if (!m) return; m.t += dt; const k = m.dur > 0 ? Math.min(1, m.t / m.dur) : 1, e = k * k * (3 - 2 * k), v = i => lerp(m.a[i], m.b[i], e); { const c = uniforms.uCalm.value; c.set(v(0), c.y /* the morning mist, see mist */, v(1), v(4)); } uniforms.uCalmR.value.set(v(2), v(3)); if (k >= 1) this._calm = null; }
  /** turns the key light so that the stage of a chapter is lit from the side, whatever the direction it faces */
  pose(front) {
    const u = uniforms, want = (d) => { if (front == null) return 0; let e = Math.atan2(d.x, d.z) - front; e = Math.atan2(Math.sin(e), Math.cos(e)); // 0 = the light comes from behind the player
      const g = 1.2, a = g - e; return Math.atan2(Math.sin(a), Math.cos(a)); };
    return [want(u.uSunDir.value), want(u.uMoonDir.value)];
  }
  /** for a scene that nobody has seen yet: the hour, the side of the light, the storm and the haze round the stage are at once what the scene wants, instead of coming there under the eyes of the player */
  now() { const I = this.here(); if (I !== this._isle) this.calm(I ? 'isle' : null, 0); this._melt(1e4); this._posed = undefined; uniforms.uStorm.value = this.storm = this.stormTarget; this.apply(this.target); }
  update(dt, focus) {
    const u = uniforms, q = current(), isle = this.here(), d = Math.min(dt, 0.1), ease = k => 1 - Math.exp(-d * k);
    if (isle !== this._isle) this.calm(isle ? 'isle' : null); this._melt(d); u.uTime.value += dt; let dirty = Math.abs(this.t - this.target) > 0.0005;
    const [w1, w2] = this.pose(isle ? isle.stage.rotation.y + (isle.turned || 0) : null), lift = isle ? 0.56 : 0.33, k = this._posed === undefined ? 1 : ease(1.6); this._posed = 1;
    if (Math.abs(w1 + this.turn) > 0.002 || Math.abs(w2 + (this.turn2 || 0)) > 0.002 || Math.abs(lift - this.lift) > 0.002 || Math.abs(this.storm - this.stormTarget) > 0.002) {
      this.turn += (-w1 - this.turn) * k; this.turn2 = (this.turn2 || 0) + (-w2 - (this.turn2 || 0)) * k; this.lift += (lift - this.lift) * k; this.storm += (this.stormTarget - this.storm) * ease(0.9); u.uStorm.value = this.storm; dirty = true;
    }
    if (dirty) this.apply(this.t + (this.target - this.t) * ease(0.55));
    // gusts travel over the grass, the sails and the sea; their direction turns slowly
    const T = u.uTime.value, a = 0.62 + Math.sin(T * 0.021) * 0.5, gs = u.uGust.value; this.gust = clamp(0.34 + 0.5 * Math.sin(T * 0.23) * Math.sin(T * 0.071 + 1.3) + 0.22 * Math.sin(T * 0.53 + 0.7) + this.storm * 0.55);
    gs.set(Math.cos(a), Math.sin(a), gs.z + d * (0.9 + this.gust * 0.9), this.gust); const co = u.uCloudOff.value; co.x -= gs.x * d * 3.2; co.y -= gs.y * d * 3.2; co.w = q.post ? lerp(0.20, 0.12, u.uNight.value) * (1 - u.uCalm.value.w) : 0; // hardly there, and gone during a lesson
    this.shadows(d, focus, q);
  }
  /** the wide shadow map is there or not, as the level in use wants it. The number of lights is written in every shader: it must be right before any of them is asked for */
  lights(q = current()) { const f = this.far, on = this.key.castShadow && q.far > 0; if (f.visible !== on) { f.visible = f.castShadow = on; this.setShadowSpan(this.span); this._farAge = 99; } return on; }
  /** shadow frames move by whole texels of the light's own grid: nothing swims when the camera moves */
  shadows(dt, focus, q) {
    const s = this.key.shadow, f = this.far, on = this.lights(q);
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
    if (this.rest) { this.rest = false; s.autoUpdate = true; } this._farAge += dt; const moved = this._farDir.dot(this.keyDir) < 0.99995, g = globalThis.__game, place = (g?.mode || '') + (g?.level?.id || ''); if (place !== this._farPlace) { this._farPlace = place; if (this._farAge < 98) this._farAge = Math.min(this._farAge, 0.4); } // the picture that opens an island has enough to do
    if (on && (this._farAge > 98 || moved && this._farAge > 1 || this._farAge > 12 && this.span > 60)) { if (this._farAge < 98) { this.rest = true; s.autoUpdate = false; } /* the picture that redraws the wide map keeps the near shadows and the reflection of the one before: no picture costs double */ this._farAge = 0; this._farDir.copy(this.keyDir); f.position.copy(this.keyDir).multiplyScalar(420); f.target.position.set(0, 0, 0); f.target.updateMatrixWorld(); f.updateMatrixWorld(); f.shadow.needsUpdate = true; }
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
vec4 sysAir(vec3 v, float dist, float y0){
  float k = v.y * dist * 0.0135, od = uFog * dist * exp(-max(y0,0.0)*0.0135) * (abs(k) > 0.002 ? (1.0-exp(-clamp(k,-30.0,30.0)))/k : 1.0-k*0.5);
  float mo = dist*uCalm.y, a = 1.0 - exp(-pow(max(od, 0.0) + mo*mo*mo, 1.42)); vec3 c = skyBase(normalize(vec3(v.x, max(v.y, 0.012), v.z)));
  float s = max(dot(v, uSunDir), 0.0); s *= s; s *= s; c += uSunCol * s * s * 0.20 * (1.0 - uNight*0.85); return vec4(c, clamp(a, 0.0, 1.0)); }
/** 0..1: how much the point p of the world melts. The mist lies on the ground: what rises above it stays a little clearer */
float sysCalm(vec3 p){ if (uCalm.w < 0.002) return 0.0; return uCalm.w * smoothstep(uCalmR.x, uCalmR.y, distance(p.xz, uCalm.xz)) * (1.0 - 0.22*smoothstep(6.0, 34.0, p.y)); }
/** colours leave first, then the contrast; a pale silhouette of the thing is left in the colour l of the light */
vec3 sysMelt(vec3 c, vec3 l, float q){ const vec3 w = vec3(0.2126, 0.7152, 0.0722); float a = dot(c, w), b = max(dot(l, w), 1e-3); vec3 t = l * mix(1.0, clamp(a/b, 0.0, 1.5), 0.32); c = mix(c, mix(vec3(a), l*a/b, 0.6), min(q*1.25, 1.0)*0.7); return mix(c, t, q); }
vec4 sysHaze(vec3 v, float dist, float y0){ vec4 h = sysAir(v, dist, y0); h.w = 1.0 - (1.0 - h.w)*(1.0 - sysCalm(cameraPosition + v*dist)*0.86); return h; }`;
/** 0..1: a gust passing over the point p (world xz). Needs uGust. */
export const GUST_GLSL = /* glsl */`
float gustAt(vec2 p){ float s = dot(p, uGust.xy)*0.052 - uGust.z, x = dot(p, vec2(-uGust.y, uGust.x)); float w = (0.5+0.5*sin(s + sin(x*0.043+uGust.z*0.3)*1.4)) * (0.6+0.4*sin(x*0.061 - s*0.37)); return smoothstep(0.22, 0.95, w) * uGust.w; }`;

// ---------- light, added to the shaders of the engine ----------
const CLOUDSH = `float sysCloud(vec2 p){ return uCloudOff.w > 0.0 ? 1.0 - uCloudOff.w*smoothstep(0.50,0.66,texture2D(tNoise,(p+uCloudOff.xy)*uCloudOff.z).r) : 1.0; }`;
const SHADOW = /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float sysTap(sampler2DShadow m, vec3 c, float r, float phi){ float s = 0.0; for (int i=0;i<9;i++) s += texture(m, vec3(c.xy + vogelDiskSample(i, 9, phi)*r, c.z)); return s/9.0; }
/** the sun: a shadow is sharp where it touches the thing that throws it, and softens with the distance. Five looks, each one further up towards the light, tell how far the thing is.
    k = points of the map in one metre ; g = how the surface leans away from the light along the two axes of the map: every look follows the surface, so a shadow starts right at the foot of things */
float sysSun(sampler2DShadow m, vec3 c, float k, float size, float phi, vec2 g){
  float u = k/size, d = 0.0, o = 0.30, p = 0.0, s = 0.0; c.z -= (0.9*length(g) + 0.35)/k/410.0;
  for (int i=0;i<5;i++) { vec2 q = vogelDiskSample(i, 5, phi)*0.20; d += (1.0 - texture(m, vec3(c.xy + q*u, c.z + (dot(q, g) - o)/410.0)))*(o - p); p = o; o *= 2.2; }
  float r = max(min(0.012 + d*0.030, 0.24), 1.15/k); for (int i=0;i<9;i++) { vec2 q = vogelDiskSample(i, 9, phi)*r; s += texture(m, vec3(c.xy + q*u, c.z + dot(q, g)/410.0)); } return s/9.0; }
float sysShadow(float turn, vec3 n){
  float phi = interleavedGradientNoise(gl_FragCoord.xy)*PI2; vec3 a = vDirectionalShadowCoord[0].xyz; a.z += directionalLightShadows[0].shadowBias - turn/410.0;
  vec2 e = abs(a.xy-0.5)*2.0; float near = (1.0-smoothstep(0.84,0.98,max(e.x,e.y))) * step(a.z,1.0), s0 = 1.0, s1 = 1.0;
  vec3 X = normalize(vec3(uKeyDir.z, 0.0, -uKeyDir.x)); vec2 g = vec2(dot(X, n), dot(cross(uKeyDir, X), n))/max(dot(uKeyDir, n), 0.14);
  if (near > 0.0) s0 = sysSun(directionalShadowMap[0], a, directionalLightShadows[0].shadowRadius, directionalLightShadows[0].shadowMapSize.x, phi, g);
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
      // a round thing goes softly into its own shade: a little past the edge of the light, its own thickness (metres, more and more) does not count as a shadow
      if ( receiveShadow ) { float nl = dot(normal, directLight.direction); sysSh = nl > -0.42 ? sysShadow(clamp(0.35 - nl*9.0, 0.0, 3.2), transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix)) : 0.0; }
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

/** materials with the same additions share one shader, wherever they are made */
const known = new Map(), nameOf = (...t) => { const s = t.join('\n\n'); let k = known.get(s); if (!k) known.set(s, k = known.size + 1); return k; };
/** Give a built-in material our light, haze, optional wind sway and rim light. See the top of this file. */
export function patch(mat, { sway = 0, rim = 0.22, extraVert = '', extraFrag = '', surf = '', pars = '', local = false, uni = null, key = '' } = {}) {
  const lit = !!(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial || mat.isMeshToonMaterial), std = !!mat.isMeshStandardMaterial, add = mat.blending === THREE.AdditiveBlending, obj = !!surf || local;
  const k = `sys2|${sway}|${rim}|${lit ? 1 : 0}${std ? 1 : 0}${add ? 1 : 0}${obj ? 1 : 0}|${key || (extraVert || extraFrag || surf || pars ? nameOf(extraVert, extraFrag, surf, pars) : '')}`;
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
        vec4 sysH = sysAir(sysV, sysD, cameraPosition.y); float sysQ = sysCalm(vWP);
        ${add ? '\n#ifdef TONE_MAPPING\n gl_FragColor.rgb *= 0.5; // without the post chain, light is added after the film curve and would look twice as strong\n#endif\n' : ''}
        ${add ? 'gl_FragColor.rgb *= (1.0 - sysH.w) * (1.0 - 0.8*sysQ);' : 'if (sysQ > 0.0) gl_FragColor.rgb = sysMelt(gl_FragColor.rgb, sysH.rgb, sysQ); gl_FragColor.rgb = mix(gl_FragColor.rgb, sysH.rgb, sysH.w);'}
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
          float wet = smoothstep(0.95, 0.30, vWP.y + (texture2D(tNoise, vWP.xz*0.06).r-0.5)*0.9); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80,0.79,0.77), wet); ${std ? 'roughnessFactor *= 1.0-0.55*wet;' : ''} }`)
      .replace('#include <lights_fragment_begin>', LFB)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${FILL}`);
    if (lit && !std && surf) fs = fs.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        if (roughnessFactor < 0.98) { float gl = 1.0-roughnessFactor; vec3 hv = normalize(uKeyDir - sysV); float sp = pow(max(dot(sysN, hv), 0.0), exp2(2.0 + 8.0*gl)); totalEmissiveRadiance += uKeyCol * sysSh * sp * gl * gl * 0.55 * mix(vec3(1.0), diffuseColor.rgb, metalnessFactor) + skyBase(normalize(reflect(sysV, sysN) + vec3(0.0,0.02,0.0))) * gl * 0.16 * pow(1.0-clamp(-dot(sysN, sysV),0.0,1.0), 3.0); }`);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => mat.toneMapped ? k : k + '|raw';
  return mat;
}
