// The last night: dusk over the sea, then a deep sky, the comet and its road of light, the warm lamps of the terrace, and the picture where everybody looks up.
import { THREE } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { maps } from '../core/render_bake.js';
import { current } from '../core/quality.js';
import { track } from '../core/lamps.js';
import { C, once } from '../core/stage_base.js';
import { Lanterns } from '../core/stage_pieces.js';
import { DOME } from './set_observatoire.js';
import { wave } from './phares_parts.js';
import { Halo } from './observatoire_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', LIGHT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), go = p => { p?.catch?.(() => {}); };

/**
 * The only night of the game. k = 0: the common night ; 0.4: dusk, the last warm band of the day lies on the sea behind the lesson ; 1: the deepest night, for the comet.
 * The common one comes back when the chapter ends
 */
const DUSK = { uTop: '#081a3e', uMid: '#153868', uLow: '#29466f', uHor: '#7a606c', uAnti: '#1e3f6c', uSunCol: '#4c3236' }, DEEP = { uTop: '#020816', uMid: '#06193a', uLow: '#0c2a54', uHor: '#23547e', uAnti: '#0a2448', uSunCol: '#2a3c5c' };
export function night(ctx) {
  const env = ctx.app.env, base = env.apply, way = () => ctx.stage.getWorldQuaternion(new THREE.Quaternion()) /* a lesson may have been turned round the plaza */, moon = uniforms.uMoonDir.value, m0 = moon.clone(), sun = uniforms.uSunDir.value, west = V(0.78, -0.16, -0.62).applyQuaternion(way()).normalize(), cool = C('#a9c0f2'), deepSea = C('#04121f'), deepShal = C('#174a5e'), from = V(0, 1, 0); let k = 0, on = true, back = 0;
  moon.set(-0.62, 0.48, 0.72).applyQuaternion(way()).normalize(); // the moon stays behind us: it lights the scene, and leaves the sky to the comet
  const both = Object.keys(DUSK).map(n => [uniforms[n].value, C(DUSK[n]), C(DEEP[n])]), c = new THREE.Color(), mix = (a, b, q) => a + (b - a) * q;
  env.apply = function (t) {
    base.call(this, t); const e = clamp(k * 2.5), s = clamp((k - 0.4) / 0.6), u = uniforms, dim = (a, b) => mix(1, mix(a, b, s), e); for (const [v, a, b] of both) v.lerp(c.copy(a).lerp(b, s), e); sun.lerp(west, e).normalize();
    this.key.color.lerp(cool, 0.55 * e); this.key.intensity *= dim(0.66, 0.52); u.uKeyCol.value.copy(this.key.color).multiplyScalar(this.key.intensity); this.hemi.intensity *= dim(0.52, 0.38); for (const n of ['uFillS', 'uFillA', 'uBounce']) u[n].value.multiplyScalar(dim(0.54, 0.38));
    this.seaDeep.lerp(deepSea, 0.75 * e * (0.4 + 0.6 * s)); this.seaShal.lerp(deepShal, 0.75 * e); if (back > 0) { this.keyDir.lerp(from, back).normalize(); this.key.intensity *= 1 + 0.9 * back; u.uKeyCol.value.multiplyScalar(1 + 0.9 * back); }
  };
  // nothing behind the lesson but the sea and the sky: the other lands and the thread between them wait outside of the night
  const W = ctx.app.world, own = ctx.isle.group, away = (W.group?.children || []).filter(o => o !== own && o.visible && !o.userData.veg), chain = ctx.app.chain; chain?.rest?.(true); go(ctx.wait(1.3).then(() => away.forEach(o => { o.visible = false; }))); ctx.offs.push(() => { away.forEach(o => { o.visible = true; }); chain?.rest?.(); });
  const again = () => { if (on) env.apply(env.t); }, set = v => { k = v; again(); }; ctx.offs.push(() => { on = false; moon.copy(m0); delete env.apply; env.apply(env.t); });
  return { set, get k() { return k; }, to: (v, dur = 2) => { const a = k; return ctx.tween(dur, e => set(a + (v - a) * e), 'io'); }, /** the light comes from the comet now: a cold edge on the dome, on hair and shoulders. dir: on the stage */
    behind(dir, dur = 3, most = 0.70) { from.copy(dir).setY(Math.max(dir.y, 0.42)).applyQuaternion(way()).normalize(); const a = back; return ctx.tween(dur, e => { back = a + (most - a) * e; again(); }, 'io'); } };
}
/** a warm lamp that really lights stone and faces. The game always keeps room for two of them (see lamps.js) */
export function ember(ctx, at, far = 14, color = '#ffa452') { const l = track(new THREE.PointLight(color, 0, far, 2)); l.position.copy(at); ctx.add(l); const ph = Math.random() * 9; let want = 0; ctx.on((dt, t) => { l.intensity = want * (1 + 0.035 * Math.sin(t * 7.3 + ph) + 0.03 * Math.sin(t * 12.1 + ph * 2)); }); return { l, set(v) { want = v; return this; }, to(v, dur = 1.5) { const a = want; return ctx.tween(dur, k => { want = a + (v - a) * k; }, 'io'); } }; }

// ---------- the comet ----------
const NOISE = 'float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0)), f.x), f.y); }';
/**
 * As in the great photographs: a white heart in a green breath, a straight blue tail of gas in fine rays, and a wide golden tail of dust that bends away, combed by the light.
 * az = to the right of the back of the stage, el = height, ang = direction of the tail on the sky (0 = right, PI/2 = up), s = its size, k = its light
 */
export class Comet {
  constructor(ctx) {
    this.ctx = ctx; this.az = -0.6; this.el = 0.5; this.ang = 2.8; this.s = 1; this.flip = 1; /** strength of its road on the sea */ this.shine = 1; this.dir = V(0, 0, -1); const u = this.u = { uTime: uniforms.uTime, uK: { value: 0 }, uS: { value: 1 }, uH: { value: V(0, 0, -1) }, uX: { value: V(1, 0, 0) }, uY: { value: V(0, 1, 0) } };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({ ...LIGHT, fog: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'varying vec2 vP; uniform vec3 uH, uX, uY; uniform float uS; void main(){ vP = vec2(mix(-0.24, 1.04, position.x + 0.5), position.y*0.98 - 0.21); vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4((uH + (uX*vP.x + uY*vP.y)*uS)*500.0, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec2 vP; uniform float uK, uTime; ${NOISE}
      void main(){ float x = vP.x, u = clamp(x, 0.0, 1.0), r = length(vP), on = smoothstep(-0.004, 0.030, x), t = uTime, end = smoothstep(1.0, 0.60, u); vec2 rim = smoothstep(vec2(0.0), vec2(0.06), vec2(vP.y + 0.70, 0.28 - vP.y)); end *= rim.x*rim.y;
        // dust: a fan that opens and bends. One side is sharp, the other melts ; threads run from the head, and bands that left it on the same day cross them
        float w = 0.008 + 0.185*pow(u, 0.92), y = (vP.y + 0.330*pow(u, 1.9) + 0.030*u)/w, thread = vn(vec2(y*4.6 + 7.0, u*1.7 - t*0.010))*0.62 + vn(vec2(y*13.0 + 2.0, u*3.0 - t*0.014))*0.38, band = vn(vec2((u - y*0.085 + 0.05*thread)*21.0, y*1.7 + 4.0)), far = smoothstep(0.16, 0.62, u);
        float comb = mix(0.42 + 1.05*thread, (0.34 + 1.05*thread)*(0.66 + 0.60*band), far), dust = exp(-y*y*(y > 0.0 ? 2.9 : 0.80))*(1.10*exp(-u*5.2) + 0.36*(1.0 - u))*on*comb*end;
        // gas: straight, thin, a sheaf of rays that part slowly from one another
        float wg = 0.0026 + 0.034*u, g = (vP.y - 0.085*u - 0.0030*sin(u*15.0 - t*0.40)*u)/wg, ray = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), c = (f - 1.4)*0.62 + 0.16*sin(f*4.1 + u*3.0 - t*0.05), d = (g - c)*(4.2 - 0.6*f*0.5); ray += exp(-d*d)*(0.90 - 0.16*f)*(0.55 + 0.75*vn(vec2(u*7.0 - t*0.10, f*5.3))); }
        float gas = (0.34*exp(-g*g*1.2) + 0.80*ray*smoothstep(0.02, 0.16, u))*(0.70*exp(-u*3.0) + 0.46*(1.0 - u))*on*end;
        // the head: its light is drawn back like a drop
        float q = length(vec2(x < 0.0 ? x*1.30 : x*0.74, vP.y)), heart = exp(-r*r*9000.0)*3.4 + exp(-r*150.0)*1.8, coma = exp(-q*38.0)*0.80, air = exp(-q*17.0)*0.085*smoothstep(0.24, 0.10, r);
        vec3 gold = mix(vec3(1.0, 0.90, 0.70), vec3(1.0, 0.62, 0.32), smoothstep(0.02, 0.75, u + 0.10*(0.5 - thread)));
        vec3 col = gold*dust*1.10 + mix(vec3(0.42, 0.78, 1.0), vec3(0.20, 0.45, 1.0), smoothstep(0.0, 0.5, u))*gas*1.15 + vec3(1.0, 0.99, 0.94)*heart + vec3(0.42, 1.0, 0.66)*coma + vec3(0.24, 0.86, 0.66)*air;
        col += (h1(gl_FragCoord.xy + fract(t)) - 0.5)*0.005*smoothstep(0.0, 0.03, max(col.g, col.b)); gl_FragColor = vec4(max(col, 0.0)*uK, 1.0);${OUT}` }));
    m.frustumCulled = false; m.renderOrder = -8; m.raycast = () => {}; m.userData.noPick = true; m.visible = false; ctx.app.sky.add(m); this.road = new Road(ctx, this); ctx.offs.push(() => this.dispose()); ctx.on(() => this.tick());
  }
  get k() { return this.u.uK.value; } set k(v) { this.u.uK.value = v; this.mesh.visible = v > 0.004; }
  /** direction of a place of the sky, on the stage */
  static way(az, el, out = V(0, 0, 0)) { return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
  /** a point of the stage as far as you like in the direction of the head */
  far(d = 200, from = V(0, 0, 0)) { return from.addScaledVector(this.dir, d); }
  tick() { this.road.k(this.k * this.shine); const { az, el, ang, u } = this, q = this.ctx.stage.getWorldQuaternion(this.q ||= new THREE.Quaternion()), H = Comet.way(az, el, this.dir), R = V(0, 1, 0).cross(H).negate().normalize(), U = V(0, 0, 0).crossVectors(R, H); u.uH.value.copy(H).applyQuaternion(q); u.uX.value.copy(R).multiplyScalar(Math.cos(ang)).addScaledVector(U, Math.sin(ang)).applyQuaternion(q); u.uY.value.copy(R).multiplyScalar(-Math.sin(ang)).addScaledVector(U, Math.cos(ang)).multiplyScalar(this.flip).applyQuaternion(q); u.uS.value = this.s; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.road.removeFromParent(); this.road.geometry.dispose(); this.road.material.dispose(); }
}
/** the road of light under the comet: the same small waves as the sea, and only what they send back of its head */
class Road extends THREE.Mesh {
  constructor(ctx, comet) {
    super(new THREE.RingGeometry(6, 900, current().veg < 0.5 ? 20 : 48, current().veg < 0.5 ? 4 : 10).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...LIGHT, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, uH: comet.u.uH, tRip: maps.tRip }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform float uTime, uK; uniform vec3 uH; uniform sampler2D tRip; vec2 rip(vec2 p){ return texture2D(tRip, p).xy - 0.5; }
      void main(){ vec3 V = cameraPosition - vW; float d = length(V), t = uTime; V /= d; vec2 p = vW.xz; vec2 s = rip(p*0.013 + vec2(t*0.0044, t*0.0028))*0.30*exp(-d*0.0022) + rip(p*0.037 - vec2(t*0.0080, -t*0.0054))*0.34*exp(-d*0.0060) + rip(mat2(0.8, 0.6, -0.6, 0.8)*p*0.127 + vec2(t*0.017, -t*0.012))*0.30*exp(-d*0.014);
        vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), H = normalize(V + normalize(vec3(uH.x, max(uH.y, 0.05), uH.z))); float h = max(dot(N, H), 0.0), a = pow(h, 900.0)*1.5 + pow(h, 160.0)*0.40 + pow(h, 36.0)*0.05; a *= smoothstep(620.0, 90.0, d)*smoothstep(6.0, 22.0, d); if (a*uK < 0.003) discard; gl_FragColor = vec4(mix(vec3(0.62, 0.92, 0.88), vec3(1.0, 0.98, 0.88), min(a*0.8, 1.0))*a*uK, 1.0);${OUT}` }));
    this.frustumCulled = false; this.renderOrder = 1; this.raycast = () => {}; this.userData.noPick = true; this.visible = false; ctx.app.scene.add(this); ctx.on(() => { const c = ctx.app.camera.position; this.position.set(c.x, 0.22, c.z); });
  }
  k(v) { this.material.uniforms.uK.value = v; this.visible = v > 0.004; }
}

// ---------- lanterns of thin paper that rise from the shore ----------
const paper = () => once('ob-paper' + (current().veg < 0.5), () => { // a hoop of bamboo at the foot, four soft panels, a round head
  const low = current().veg < 0.5, P = [[0.265, 0], [0.285, 0.02], [0.33, 0.22], [0.375, 0.48], [0.395, 0.72], [0.38, 0.88], [0.33, 1.0], [0.23, 1.085], [0.11, 1.125], [0, 1.135]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(low ? P.filter((_, i) => i % 2 === 0 || i > 8) : P, low ? 12 : 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.050 * Math.cos(a * 4) * Math.min(1, y * 3) + 0.012 * Math.sin(a * 9 + y * 11); p.setXYZ(i, x * k, y + 0.012 * Math.sin(a * 3) * y, z * k); } g.computeVertexNormals(); return g; });
export class Wishes extends THREE.InstancedMesh {
  /** n lanterns ; each one leaves from a place of `shore(i, random)` = [x, y, z, height it reaches, size] */
  constructor(ctx, n, shore) {
    super(paper(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: uniforms.uTime }, vertexShader: 'attribute vec2 aL; varying vec3 vP, vN, vV; varying vec2 vL; void main(){ vP = position; vL = aL; mat4 m = modelViewMatrix*instanceMatrix; vec4 q = m*vec4(position, 1.0); vN = normalize(mat3(m)*normal); vV = -normalize(q.xyz); gl_Position = projectionMatrix*q; }',
      fragmentShader: `varying vec3 vP, vN, vV; varying vec2 vL; uniform float uTime; ${NOISE}
      void main(){ float a = atan(vP.z, vP.x), t = uTime, fl = 1.0 + 0.07*sin(t*8.1 + vL.x*40.0) + 0.05*sin(t*13.7 + vL.x*90.0), nv = abs(dot(normalize(vN), vV)); vec3 c;
        float d = length(vec3(vP.x, (vP.y - 0.16)*0.82, vP.z)), hot = fl/(0.42 + d*d*2.6), fold = 0.80 + 0.40*vn(vec2(a*3.0 + vL.x*20.0, vP.y*2.2)) - 0.16*vn(vec2(a*11.0, vP.y*9.0 + vL.x*7.0)), seam = 1.0 - 0.42*smoothstep(0.10, 0.02, abs(fract(a/1.5708 + 0.5) - 0.5)*1.5708)*smoothstep(0.02, 0.2, vP.y);
        c = mix(vec3(0.92, 0.24, 0.045), vec3(1.0, 0.60, 0.20), clamp(hot*0.62 - 0.30, 0.0, 1.0))*hot*0.92*fold*seam*(0.62 + 0.38*nv); // the flame shows through the paper
        c += vec3(1.0, 0.72, 0.34)*exp(-pow(length(vec2(length(vP.xz)*(1.0 - nv)*2.6, vP.y - 0.17))*6.0, 2.0))*1.3*fl; if (vP.y < 0.022) c = vec3(0.10, 0.040, 0.014); if (!gl_FrontFacing) c = vec3(1.0, 0.56, 0.20)*1.5*fl;
        gl_FragColor = vec4(c*vL.y, 0.0);${OUT}` }), n);
    this.frustumCulled = false; this.raycast = () => {}; this.userData.live = true; this.userData.noPick = true; this.visible = false; let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, L = new Float32Array(n * 2), q = Array.from({ length: n }, (_, i) => { const [x, y, z, up, size] = shore(i, R); L.set([R(), 0.85 + 0.3 * R()], i * 2); return { x, y, z, up, size, t0: R() * 0.5 + i * 0.42, pace: 15 + 9 * R(), ph: R() * 6.28 }; });
    this.geometry = this.geometry.clone(); this.geometry.setAttribute('aL', new THREE.InstancedBufferAttribute(L, 2)); ctx.add(this); ctx.offs.push(() => { this.geometry.dispose(); this.material.dispose(); this.dispose(); });
    let t = 0, on = false; const o = new THREE.Object3D(), step = () => { q.forEach((w, i) => { const a = t - w.t0, k = clamp(a / 1.6), up = a > 0 ? 1 - Math.exp(-a / w.pace) : 0; o.position.set(w.x + Math.sin(a * 0.21 + w.ph) * 0.5 * up + a * 0.03, w.y + w.up * up, w.z + Math.cos(a * 0.17 + w.ph) * 0.4 * up); o.rotation.set(Math.sin(a * 0.6 + w.ph) * 0.07, w.ph + a * 0.05, Math.cos(a * 0.5 + w.ph) * 0.07); o.scale.setScalar(Math.max(1e-4, w.size * k * (2 - k))); o.updateMatrix(); this.setMatrixAt(i, o.matrix); }); this.instanceMatrix.needsUpdate = true; };
    this.start = (ahead = 0) => { on = this.visible = true; t = ahead; step(); return this; }; ctx.on(dt => { if (on) { t += dt; step(); } });
  }
}

/** the reward: the dome, the night, the comet and everybody we met */
export async function finale(S, { pearl, r, folk, sky, glim = null, still = false }) {
  const ctx = S.ctx, port = ctx.portrait, flat = !port && innerHeight < 480, M = ctx.isle.landmark, door = M.door(0.42), k1 = 0.66 / r, seal = S.add(new Halo(1.0)), comet = new Comet(ctx); seal.position.copy(door); seal.rotation.y = DOME.ry; seal.visible = false;
  // nine friends in a half circle, open towards us: the ends come near and turn inwards, so that every face has its room
  const NAMES = ['astra', 'hana', 'ferro', 'ida', 'noe', 'vega', 'zelie', 'maren', 'orso'], ARC = port ? { x: 0.92, z: 2.6, w: 2.95, d: 2.3 } : { x: 4.7, z: 2.4, w: 5.3, d: 2.9 }, PLACE = Object.fromEntries(NAMES.map((n, i) => { const u = i / 4 - 1; return [n, [ARC.x + ARC.w * u, ARC.z - ARC.d * Math.sqrt(1 - u * u * 0.94) + (port ? [0, 0.35, -0.10, 0.25, -0.35, 0.25, -0.10, 0.35, 0][i] : [0, 0.2, 0, 0.15, -0.1, 0.15, 0, 0.2, 0][i]), -0.80 * u]]; }));
  const star = new THREE.Object3D(), all = folk.all, P = S.board({ at: [door.x, 5.0, door.z], tall: 37, beside: true }), a = pearl.position.clone(), s0 = pearl.scale.x; ctx.add(star); all.forEach(v => { v.size0 ||= v.scale.x; });
  P.look({ dur: still ? 0.01 : 2.2, yaw: DOME.ry, pitch: 0.08, fov: port ? 56 : 36, soft: 0 }); { const q = ctx.app.post; if (q) { q.focus?.(null); go(ctx.wait(still ? 0 : 1.2).then(() => { q.miniature = false; })); ctx.offs.push(() => { q.miniature = true; }); } } /* the whole dome is sharp, and later the friends and the comet with it ; it changes while the eye moves, so nobody sees it change */
  // warm light: the windows and the open door side on one hand, lanterns on the ground in the middle of the friends on the other
  const hearth = glim || ember(ctx, M.door(2.1, 1.5), 11), fire = ember(ctx, V(ARC.x, 3.9, ARC.z + 3.6), port ? 15 : 19); { const a = hearth.l.position.clone(), b = M.door(2.1, 1.5); go(hearth.to(port ? 3.6 : 9, 1.5)); go(ctx.tween(1.5, k => hearth.l.position.lerpVectors(a, b, k), 'io')); }
  const L = [-0.62, -0.30, 0, 0.32, 0.64].map((u, i) => [ARC.x + ARC.w * u * (port ? 0.92 : 0.86), 0, ARC.z + [1.05, 1.5, 1.75, 1.45, 1.1][i] * (port ? 0.8 : 0.5)]), lamps = S.add(new Lanterns(L, { size: port ? 0.58 : 0.66 })), grow = (i, k) => { lamps.spots[i].scale.setScalar(Math.max(1e-3, lamps.size * k)); lamps.place(); }; L.forEach((_, i) => grow(i, 0)); if (current().veg < 0.5) lamps.shell.castShadow = lamps.glass.castShadow = false;
  // paper lanterns will leave the shore, far behind the friends and lower than the comet
  const n = current().veg > 0.8 ? 34 : current().veg > 0.5 ? 24 : 13, wishes = new Wishes(ctx, n, (i, R) => { const far = 24 + 62 * R(), a = port ? -0.42 + 0.84 * ((i * 0.618) % 1) : -0.50 + 1.12 * ((i * 0.618) % 1), side = Math.abs(a) > (port ? 0.20 : 0.34) ? 1.35 : 0.80; return [ARC.x + Math.sin(a) * (far + 17), -3.2 + 1.2 * R(), 18 - Math.cos(a) * (far + 17), 4.2 + (far + 17) * (0.05 + 0.20 * R()) * side, 0.95 + 0.55 * R()]; }); wishes.start(-1e4); /* there from now on, too small to be seen: nothing is prepared in the middle of the show */
  /** everybody comes from behind us, walks to the edge and stops: the walk itself is the kit's */
  const arrive = dur => { const back = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), port ? DOME.ry * 0.5 : DOME.ry * 0.7).multiplyScalar(port ? 9.5 : 8.5); return Promise.all(NAMES.map((n, i) => { const [x, z, a] = PLACE[n], v = folk[n], to = V(x, 0, z), from = n === 'astra' ? v.position.clone() : to.clone().add(back); v.visible = true; v.scale.setScalar(v.size0 * [1, 0.97, 1.05, 0.94, 1.02, 0.98, 1.06, 0.95, 1.03][i]); v.rotation.y = Math.PI - a * 0.35; return ctx.tween(dur * (0.9 + 0.1 * (i % 3) / 2), k => v.position.lerpVectors(from, to, k), 'io'); })); };
  /** one after the other they turn round to each other, and to us: the picture one keeps */
  const gather = async (gap = 0.20) => { await Promise.all([4, 3, 5, 6, 2, 7, 1, 8, 0].map(async (i, j) => { const n = NAMES[i], v = folk[n], a = v.rotation.y, b = PLACE[n][2] + (a > Math.PI ? Math.PI * 2 : 0), to = i < 4 ? PLACE[n][2] : b; await ctx.wait(j * gap); v.walk(0.42); await ctx.tween(still ? 0.02 : 0.95, k => { v.rotation.y = a + (to - a) * k; }, 'io'); v.walk(null); v.look(n === 'astra' || n === 'noe' ? star : 'camera'); if (i % 3 === 1) v.emote('joy'); })); };
  if (!still) { const seals = (async () => { await ctx.tween(1.7, (k, t) => { pearl.position.lerpVectors(a, door, k).y += Math.sin(t * Math.PI) * 1.4; pearl.scale.setScalar(s0 + (k1 - s0) * k); }, 'io'); ctx.sfx('dock'); seal.visible = true; go(ctx.tween(0.5, k => seal.scale.setScalar(1.35 - 0.35 * k), 'out')); go(wave(ctx, seal, V(0, 0, 0), 1.0, 1.9, false)); M.inside(0.35); })(); await ctx.wait(0.4); await ctx.say('v11', { who: 'astra' }); await seals; await raise(S, P, 'o7', v => M.open(v, true)); } else { pearl.position.copy(door); pearl.scale.setScalar(k1); seal.visible = true; }
  // the night comes in, the telescope goes out, and we step back behind the others
  M.open(1); ctx.sfx('open'); ctx.sfx('great'); for (let i = 0; i < 8; i++) go(ctx.wait(0.25 + i * 0.16).then(() => { M.lamp(i, 1); ctx.sfx('star', { pitch: i * 2, vol: 0.5 }); }));
  const from = port ? -0.18 : -0.27, to = port ? 0.00 : 0.01, high = port ? 0.365 : flat ? 0.19 : 0.215, lean = port ? 0.92 : 0.36; Object.assign(comet, { az: from, el: high, ang: lean, s: port ? 0.46 : flat ? 0.58 : 0.64, shine: 1.6 }); let t = 0; const drift = ctx.on(dt => { t += dt; const u = 1 - Math.exp(-Math.max(0, t - (port ? 2.3 : 1.4)) / 9.5); comet.az = from + (to - from) * u; comet.el = high + (port ? 0.03 : 0.02) * Math.sin(u * 2.6); comet.ang = lean + 0.08 * u; star.position.copy(comet.far(60, V(2, 0, 0))); });
  go(sky.to(1, 3)); go(sky.behind(Comet.way((from + to) / 2, high), 3.5)); go(ctx.wait(0.5).then(() => { M.inside(0.16).reach(2.0).turn(port ? 1.02 : 0.98, 0.5).aim(port ? 0.86 : 0.70); })); go(ctx.wait(port ? 2.2 : 1.2).then(() => ctx.tween(2.8, k => { comet.k = k; }, 'io'))); await ctx.wait(0.55);
  go(ctx.wait(3.4).then(() => wishes.start(6))); for (const i of L.keys()) go(ctx.wait(1.3 + 0.09 * i).then(() => ctx.tween(0.45, k => grow(i, k), 'out'))); go(ctx.wait(2.6).then(async () => { go(fire.to(port ? 36 : 46, 2.2)); for (const i of [2, 1, 3, 0, 4]) { ctx.sfx('tick', { pitch: 4 + i }); go(ctx.tween(0.7, k => lamps.set(i, '#ffb256', k), 'out')); await ctx.wait(0.18); } }));
  go(arrive(still ? 0.02 : 4.4).then(() => all.forEach(v => v.look(star)))); const E = port ? [[0.45, 3.6, 18.2], [0.45, 6.75, 0], 60] : flat ? [[4.1, 3.2, 18.6], [3.2, 4.1, 0], 38] : [[4.0, 3.1, 18.8], [3.0, 4.3, 0], 41]; await ctx.cam._go(V(...E[0]), V(...E[1]), E[2], 0, still ? 0.01 : 4.2, 'cine', null); go(ctx.wait(1.6).then(() => gather())); await ctx.say('v12', { who: 'astra' }); go(ctx.wait(1.2).then(() => { folk.hana.emote('joy'); folk.orso.emote('wave'); })); await ctx.wait(3.8);
  return { comet, drift, lamps, fire, hearth, seal, eye: E };
}

/** swipe up: the two shutters follow the finger, and finish by themselves once it is more than half done */
async function raise(S, P, key, set) {
  const c = S.ctx, low = P([50, 72]), top = P([50, 14]); S.goal(key, 'drag'); const G = S.show('slide', [low, top], { trim: [0, 0] }); let k = 0, y0 = 0, k0 = 0, on = false, live = true; const y = () => c.app.input.ptr.y; await c._p(done => {
    const end = () => { if (!live) return; live = false; h.off(); G.off(); c.hint = null; c.ui.unsay?.(); c.objective(null); const a = k; go(c.tween(0.5, q => set(a + (1 - a) * q), 'out')); done(); }, move = () => { if (!on || !live) return; k = clamp(k0 + (y0 - y()) / (innerHeight * 0.34)); set(k); if (k > 0.62) end(); }, auto = () => go(c.tween(0.9, q => { if (live) { k = Math.max(k, q * 0.7); set(k); if (k > 0.62) end(); } }, 'io'));
    const h = S._wide({ at: low, onDown: e => { if (!e) return auto(); on = true; y0 = y(); k0 = k; G.rest(true); c.sfx('whoosh', { d: 0.8, vol: 0.5 }); }, onMove: move, onUp: () => { on = false; if (live) { G.rest(false); const a = k; go(c.tween(0.4, q => { if (live && !on) { k = a * (1 - q); set(k); } })); } } }), was = c.onKey; c.onKey = q => { if (q === 'ArrowUp') { auto(); return true; } return was?.(q); }; c.hint = { trace: [0, 1, 2, 3, 4, 5, 6].map(i => low.clone().lerp(top, i / 6).toArray()), tap: h, do: auto };
  });
}
