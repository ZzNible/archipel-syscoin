// The last night: a deeper sky, the comet and its road of light on the sea, and the picture where everybody looks up.
import { THREE } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { maps } from '../core/render_bake.js';
import { C } from '../core/stage_base.js';
import { DOME } from './set_observatoire.js';
import { wave } from './phares_parts.js';
import { Halo } from './observatoire_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', LIGHT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), go = p => { p?.catch?.(() => {}); };

/** the only night of the game: k = 0 the common night, 1 = the deepest one, for the comet. The common one comes back when the chapter ends */
const DEEP = { uTop: '#030a20', uMid: '#0a2450', uLow: '#1d5088', uHor: '#5b8fbd', uAnti: '#123a6a' };
export function night(ctx) {
  const env = ctx.app.env, base = env.apply, moon = uniforms.uMoonDir.value, m0 = moon.clone(); let k = 0, on = true; // the moon stays behind us: it lights the scene, and leaves the sky to the comet
  moon.set(-0.62, 0.48, 0.72).applyQuaternion(ctx.stage.quaternion).normalize(); const deep = Object.entries(DEEP).map(([n, c]) => [uniforms[n].value, C(c)]);
  env.apply = function (t) { base.call(this, t); for (const [u, c] of deep) u.lerp(c, k); this.key.intensity *= 1 - 0.16 * k; this.hemi.intensity *= 1 - 0.20 * k; uniforms.uKeyCol.value.multiplyScalar(1 - 0.16 * k); };
  // nothing behind the lesson but the sea and the sky: the other lands and the thread between them wait outside of the night
  const W = ctx.app.world, own = ctx.isle.group, away = (W.group?.children || []).filter(o => o !== own && o.visible && !o.userData.veg), chain = ctx.app.chain; chain?.rest?.(true); go(ctx.wait(1.3).then(() => away.forEach(o => { o.visible = false; }))); ctx.offs.push(() => { away.forEach(o => { o.visible = true; }); chain?.rest?.(); });
  const set = v => { k = v; if (on) env.apply(env.t); }; ctx.offs.push(() => { on = false; moon.copy(m0); delete env.apply; env.apply(env.t); }); return { set, get k() { return k; }, to: (v, dur = 2) => { const a = k; return ctx.tween(dur, e => set(a + (v - a) * e), 'io'); } };
}

// ---------- the comet ----------
const NOISE = 'float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0)), f.x), f.y); }';
/**
 * One light among the stars: a white heart in a pale breath of green, a straight blue tail in thin rays, and a wide ivory tail that bends away.
 * az = to the right of the back of the stage, el = height, ang = direction of the tail on the sky (0 = right, PI/2 = up), s = its size, k = its light
 */
export class Comet {
  constructor(ctx) {
    this.ctx = ctx; this.az = -0.6; this.el = 0.5; this.ang = 2.8; this.s = 1; this.flip = 1; /** strength of its road on the sea */ this.shine = 1; this.dir = V(0, 0, -1); const u = this.u = { uTime: uniforms.uTime, uK: { value: 0 }, uS: { value: 1 }, uH: { value: V(0, 0, -1) }, uX: { value: V(1, 0, 0) }, uY: { value: V(0, 1, 0) } };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({ ...LIGHT, fog: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'varying vec2 vP; uniform vec3 uH, uX, uY; uniform float uS; void main(){ vP = vec2(mix(-0.22, 1.02, position.x + 0.5), position.y*0.62 - 0.08); vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4((uH + (uX*vP.x + uY*vP.y)*uS)*500.0, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec2 vP; uniform float uK, uTime; ${NOISE}
      void main(){ float x = vP.x, u = clamp(x, 0.0, 1.0), r = length(vP), on = smoothstep(-0.002, 0.030, x), t = uTime, end = smoothstep(1.0, 0.72, u);
        // the wide tail: it opens and bends, sharper on the side of its way, with long faint streaks
        float w = 0.007 + 0.105*pow(u, 0.92), y = (vP.y + 0.150*pow(u, 1.75))/w, side = y > 0.0 ? 2.6 : 0.85, st = 0.62 + 0.38*vn(vec2(y*3.1 + 7.0, u*1.4 - t*0.012)) + 0.20*(vn(vec2(y*11.0, u*2.2 - t*0.02)) - 0.5);
        float dust = exp(-y*y*side)*pow(1.0 - u, 1.55)*on*st*end;
        // the straight tail: a sheaf of thin rays, never quite still
        float wg = 0.0030 + 0.030*u, g = (vP.y - 0.045*u*u - 0.0035*sin(u*13.0 - t*0.45)*u)/wg, ray = 0.34 + 0.66*pow(vn(vec2(g*3.4 + 3.0, u*2.6 - t*0.055)), 1.6) + 0.35*exp(-g*g*26.0); float gas = exp(-g*g*1.5)*pow(1.0 - u, 1.15)*on*ray*end;
        // the head: its light is drawn back like a drop
        float q = length(vec2(x < 0.0 ? x*1.25 : x*0.80, vP.y)), heart = exp(-r*r*15000.0)*2.6 + exp(-r*190.0)*1.6, coma = exp(-q*62.0)*0.62, air = exp(-q*17.0)*0.115*smoothstep(0.22, 0.10, r);
        // dust that catches the light
        vec2 c = vP*vec2(120.0, 120.0) - vec2(t*0.10, 0.0), id = floor(c); float n = h1(id + 3.7), sp = smoothstep(0.17, 0.0, length(fract(c) - 0.5 - (vec2(h1(id + 1.3), h1(id + 8.1)) - 0.5)*0.55))*step(0.93, n)*(0.45 + 0.55*sin(t*(1.0 + n*2.0) + n*90.0))*min(1.0, (dust + gas)*3.4)*0.8;
        vec3 col = vec3(0.88, 0.93, 1.0)*dust*0.86 + vec3(0.38, 0.68, 1.0)*gas*1.05 + vec3(1.0, 0.995, 0.97)*heart + vec3(0.66, 1.0, 0.90)*coma + vec3(0.40, 0.72, 0.95)*air + vec3(0.92, 0.96, 1.0)*sp;
        col += (h1(gl_FragCoord.xy + fract(t)) - 0.5)*0.006*step(0.004, max(col.r, col.b)); gl_FragColor = vec4(max(col, 0.0)*uK, 1.0);${OUT}` }));
    m.frustumCulled = false; m.renderOrder = -8; m.raycast = () => {}; m.userData.noPick = true; m.visible = false; ctx.app.sky.add(m); this.road = new Road(ctx, this); ctx.offs.push(() => this.dispose()); ctx.on(() => this.tick());
  }
  get k() { return this.u.uK.value; } set k(v) { this.u.uK.value = v; this.mesh.visible = v > 0.004; }
  /** a point of the stage as far as you like in the direction of the head */
  far(d = 200, from = V(0, 0, 0)) { return from.addScaledVector(this.dir, d); }
  tick() { this.road.k(this.k * this.shine); const { az, el, ang, u } = this, q = this.ctx.stage.quaternion, H = this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), R = V(0, 1, 0).cross(H).negate().normalize(), U = V(0, 0, 0).crossVectors(R, H); u.uH.value.copy(H).applyQuaternion(q); u.uX.value.copy(R).multiplyScalar(Math.cos(ang)).addScaledVector(U, Math.sin(ang)).applyQuaternion(q); u.uY.value.copy(R).multiplyScalar(-Math.sin(ang)).addScaledVector(U, Math.cos(ang)).multiplyScalar(this.flip).applyQuaternion(q); u.uS.value = this.s; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.road.removeFromParent(); this.road.geometry.dispose(); this.road.material.dispose(); }
}
/** the road of light under the comet: the same small waves as the sea, and only what they send back of its head */
class Road extends THREE.Mesh {
  constructor(ctx, comet) {
    super(new THREE.RingGeometry(6, 900, 48, 10).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...LIGHT, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, uH: comet.u.uH, tRip: maps.tRip }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform float uTime, uK; uniform vec3 uH; uniform sampler2D tRip; vec2 rip(vec2 p){ return texture2D(tRip, p).xy - 0.5; }
      void main(){ vec3 V = cameraPosition - vW; float d = length(V), t = uTime; V /= d; vec2 p = vW.xz; vec2 s = rip(p*0.013 + vec2(t*0.0044, t*0.0028))*0.30*exp(-d*0.0022) + rip(p*0.037 - vec2(t*0.0080, -t*0.0054))*0.34*exp(-d*0.0060) + rip(mat2(0.8, 0.6, -0.6, 0.8)*p*0.127 + vec2(t*0.017, -t*0.012))*0.30*exp(-d*0.014);
        vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), H = normalize(V + normalize(vec3(uH.x, max(uH.y, 0.05), uH.z))); float h = max(dot(N, H), 0.0), a = pow(h, 900.0)*1.5 + pow(h, 160.0)*0.42 + pow(h, 36.0)*0.085; a *= smoothstep(900.0, 420.0, d)*smoothstep(6.0, 22.0, d); if (a*uK < 0.003) discard; gl_FragColor = vec4(vec3(0.72, 0.90, 1.0)*a*uK, 1.0);${OUT}` }));
    this.frustumCulled = false; this.renderOrder = 1; this.raycast = () => {}; this.userData.noPick = true; this.visible = false; ctx.app.scene.add(this); ctx.on(() => { const c = ctx.app.camera.position; this.position.set(c.x, 0.22, c.z); });
  }
  k(v) { this.material.uniforms.uK.value = v; this.visible = v > 0.004; }
}

/** the reward: the dome, the night, the comet and everybody we met */
export async function finale(S, { pearl, r, folk, sky, still = false }) {
  const ctx = S.ctx, port = ctx.portrait, flat = !port && innerHeight < 480, M = ctx.isle.landmark, door = M.door(0.42), k1 = 0.66 / r, seal = S.add(new Halo(1.0)), comet = new Comet(ctx); seal.position.copy(door); seal.rotation.y = DOME.ry; seal.visible = false;
  const PLACE = port ? { astra: [-2.15, 0.6], hana: [-1.25, 0], ferro: [-0.35, 0.65], ida: [0.5, 0.05], noe: [1.35, 0.7], vega: [2.25, 0], zelie: [3.15, 0.65], maren: [3.95, 0.05], orso: [4.75, 0.6] } : { astra: [-1.75, 1.5], hana: [-0.25, 2.1], ferro: [1.2, 1.5], ida: [2.6, 2.15], noe: [4.0, 1.55], vega: [5.6, 2.2], zelie: [7.05, 1.6], maren: [8.45, 2.15], orso: [9.9, 1.5] };
  const star = new THREE.Object3D(), all = folk.all, P = S.board({ at: [door.x, port ? 5.0 : 5.0, door.z], tall: 37, wide: flat ? 58 : 62 }), a = pearl.position.clone(), s0 = pearl.scale.x; ctx.add(star); all.forEach(v => { v.size0 ||= v.scale.x; });
  P.look({ dur: still ? 0.01 : 2.2, yaw: DOME.ry, pitch: 0.08, fov: port ? 56 : 36, ...(flat && { area: { y0: 0.03, y1: 0.63 } }) });
  /** everybody comes from behind us, walks to the edge and stops: the walk itself is the kit's */
  const arrive = dur => { const back = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), port ? DOME.ry * 0.5 : DOME.ry * 0.7).multiplyScalar(port ? 9.5 : 8.5); return Promise.all(Object.entries(PLACE).map(([n, [x, z]], i) => { const v = folk[n], to = V(x, 0, z), from = n === 'astra' ? v.position.clone() : to.clone().add(back); v.visible = true; v.scale.setScalar(v.size0 * [1, 0.97, 1.05, 0.94, 1.02, 0.98, 1.06, 0.95, 1.03][i]); v.rotation.y = Math.PI + [0.16, -0.12, 0.06, -0.18, 0.1, -0.06, 0.16, -0.12, 0.05][i]; return ctx.tween(dur * (0.9 + 0.1 * (i % 3) / 2), k => v.position.lerpVectors(from, to, k), 'io'); })); };
  if (!still) { await ctx.tween(1.7, (k, t) => { pearl.position.lerpVectors(a, door, k).y += Math.sin(t * Math.PI) * 1.4; pearl.scale.setScalar(s0 + (k1 - s0) * k); }, 'io'); ctx.sfx('dock'); seal.visible = true; go(ctx.tween(0.5, k => seal.scale.setScalar(1.35 - 0.35 * k), 'out')); go(wave(ctx, seal, V(0, 0, 0), 1.0, 1.9, false)); M.inside(0.35); await ctx.say('v11', { who: 'astra' }); await raise(S, P, 'o7', v => M.open(v, true)); } else { pearl.position.copy(door); pearl.scale.setScalar(k1); seal.visible = true; }
  // the night comes in, the telescope goes out, and we step back behind the others
  M.open(1); ctx.sfx('open'); ctx.sfx('great'); for (let i = 0; i < 8; i++) go(ctx.wait(0.25 + i * 0.16).then(() => { M.lamp(i, 1); ctx.sfx('star', { pitch: i * 2, vol: 0.5 }); }));
  const from = port ? -0.36 : -0.76, to = port ? 0.17 : 0.42; const high = port ? 0.42 : flat ? 0.19 : 0.235, lean = port ? 2.72 : 2.93; Object.assign(comet, { az: from, el: high, ang: lean, s: port ? 0.55 : flat ? 0.70 : 0.78, shine: 1.5 }); let t = 0; ctx.on(dt => { t += dt; const u = 1 - Math.exp(-Math.max(0, t - (port ? 2.3 : 1.4)) / 9.5); comet.az = from + (to - from) * u; comet.el = high + (port ? 0.045 : 0.025) * Math.sin(u * 2.6); comet.ang = lean + 0.08 * u; star.position.copy(comet.far(60, V(2, 0, 0)));  });
  go(sky.to(1, 3)); go(ctx.wait(0.5).then(() => { M.inside(0.16).reach(2.0).turn(port ? 1.02 : 0.98, 0.5).aim(port ? 0.86 : 0.70); })); go(ctx.wait(port ? 2.2 : 1.2).then(() => ctx.tween(2.8, k => { comet.k = k; }, 'io'))); await ctx.wait(0.55);
  go(arrive(still ? 0.02 : 4.4).then(() => all.forEach(v => v.look(star)))); const E = port ? [[1.0, 4.3, 19.2], [1.0, 6.9, 0], 58] : flat ? [[3.6, 3.4, 18.6], [2.6, 4.4, 0], 38] : [[3.6, 3.6, 18.8], [2.5, 4.7, 0], 41]; await ctx.cam._go(V(...E[0]), V(...E[1]), E[2], 0, still ? 0.01 : 4.2, 'cine', null); await ctx.say('v12', { who: 'astra' }); go(ctx.wait(0.2).then(() => { folk.hana.emote('joy'); folk.orso.emote('wave'); })); await ctx.wait(5.2);
}

/** swipe up: the two shutters follow the finger, and finish by themselves once it is more than half done */
async function raise(S, P, key, set) {
  const c = S.ctx, low = P([50, 72], [50, 74]), top = P([50, 14], [50, 16]); S.goal(key, 'drag'); const G = S.show('slide', [low, top], { trim: [0, 0] }); let k = 0, y0 = 0, k0 = 0, on = false, live = true; const y = () => c.app.input.ptr.y; await c._p(done => {
    const end = () => { if (!live) return; live = false; h.off(); G.off(); c.hint = null; c.ui.unsay?.(); c.objective(null); const a = k; go(c.tween(0.5, q => set(a + (1 - a) * q), 'out')); done(); }, move = () => { if (!on || !live) return; k = clamp(k0 + (y0 - y()) / (innerHeight * 0.34)); set(k); if (k > 0.62) end(); }, auto = () => go(c.tween(0.9, q => { if (live) { k = Math.max(k, q * 0.7); set(k); if (k > 0.62) end(); } }, 'io'));
    const h = S._wide({ at: low, onDown: e => { if (!e) return auto(); on = true; y0 = y(); k0 = k; G.rest(true); c.sfx('whoosh', { d: 0.8, vol: 0.5 }); }, onMove: move, onUp: () => { on = false; if (live) { G.rest(false); const a = k; go(c.tween(0.4, q => { if (live && !on) { k = a * (1 - q); set(k); } })); } } }), was = c.onKey; c.onKey = q => { if (q === 'ArrowUp') { auto(); return true; } return was?.(q); }; c.hint = { trace: [0, 1, 2, 3, 4, 5, 6].map(i => low.clone().lerp(top, i / 6).toArray()), tap: h, do: auto };
  });
}
