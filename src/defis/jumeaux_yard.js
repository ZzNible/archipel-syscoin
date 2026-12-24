// The building site of the challenge: foundations, light threads, see-through floors, falling pieces, wind, lanterns, clouds, and the mold of the payments.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, rng, arch } from '../core/kit.js';
import { KIND as FXK } from '../core/fx.js';
import { uniforms } from '../core/env.js';
import { maps } from '../core/render_bake.js';
import { clamp } from '../core/noise.js';
import { Stack, FLOOR as H, BODY, DEEP } from '../levels/jumeaux_stack.js';

const M = new THREE.Matrix4(), C = new THREE.Color(), BLUE = PAL.sysLight, VIO = PAL.nevmLight, GOLD = PAL.lock, FRONT = DEEP / 2;

/** twelve thin bars: the outline of a storey that is about to go */
function cageGeo() { const b = new Builder(), t = 0.045, w = 0.5, h = BODY / 2, d = DEEP / 2 - 0.05; for (const a of [-1, 1]) for (const c of [-1, 1]) { b.add(G.box(1, t, t), '#fff', xf(0, a * h, c * d)); b.add(G.box(0.02, BODY, t), '#fff', xf(a * w, 0, c * d)); b.add(G.box(0.02, t, d * 2), '#fff', xf(a * w, c * h, 0)); } return b.build().userData.lit.geometry; }
/** banks of mist the towers climb through: the painted clouds of the sky, much closer */
const mist = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, tCloud: maps.tCloud }, vertexShader: 'varying vec2 vUv; varying float vA, vD; varying vec2 vS; void main(){ vec3 d = instanceColor; vUv = (uv * vec2(0.992, 0.985) + vec2(0.004, 0.0075) + vec2(mod(d.r, 4.0), floor(d.r / 4.0))) * vec2(0.25, 0.5); vA = d.b; vS = vec2(d.g, 0.0); vec3 p = position; p.x *= d.g; vec4 q = modelViewMatrix * instanceMatrix * vec4(p, 1.0); vD = -q.z; gl_Position = projectionMatrix * q; }',
  fragmentShader: `uniform sampler2D tCloud; uniform vec3 uMid, uTop, uLow; uniform float uNight; varying vec2 vUv; varying float vA, vD; varying vec2 vS; void main(){ vec4 t = texture2D(tCloud, vUv); float a = smoothstep(0.02, 0.42, t.a); if (a < 0.01) discard; vec2 g = (t.xy * 2.0 - 1.0) * vec2(vS.x, 1.0); float l = smoothstep(-0.7, 0.95, g.y * 0.75 - g.x * 0.5 + (t.b - 0.5) * 0.7); vec3 c = mix(mix(uTop, uMid, 0.55) * 0.9 + vec3(0.02, 0.02, 0.07), mix(uLow * 1.05, vec3(0.62, 0.70, 1.0), uNight * 0.8), l * 0.85); gl_FragColor = vec4(c, a * vA * smoothstep(6.0, 20.0, vD));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const coinGeo = () => { const b = new Builder(); b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24).rotateX(Math.PI / 2), '#ffc98a', null, 'brass'); b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.18, 24).rotateX(Math.PI / 2), '#b8683a', null, 'brass'); b.glow(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 20).rotateX(Math.PI / 2), PAL.sys, xf(), 0.8); return b.build({ receive: false }); };

export class Yard {
  constructor(g, { lite, D, W0 }) {
    this.g = g; this.D = D; this.W0 = W0; this.lite = lite; this.stack = new Stack(200); g.add(this.stack.group); this.bits = []; this.ghosts = []; this.t = 0; g.offs.push(() => this.stack.dispose());
    // ----- foundations: two plinths that go down into the slope, a stair, crates of bricks, lamps
    const b = new Builder(), stone = (x, y, w, d, h, c, m) => b.add(G.slab(w, h, d), c, xf(x, y, 0), m || 'stone');
    for (const s of [-1, 1]) { const x = s * D, a = s < 0 ? '#5b70b8' : '#8461c9', e = s < 0 ? '#33407f' : '#443278'; stone(x, -9, W0 + 1.5, DEEP + 1.7, 8.3, e); stone(x, -0.75, W0 + 1.1, DEEP + 1.3, 0.42, a); stone(x, -0.33, W0 + 0.62, DEEP + 0.8, 0.31, s < 0 ? '#e8965a' : '#ecc7ff', 'brass'); for (const q of [-1, 1]) for (const z of [-1, 1]) { b.add(s < 0 ? G.cyl(0.2, 0.26, 0.9, 10) : G.cyl(0.18, 0.3, 0.9, 6), a, xf(x + q * (W0 / 2 + 0.42), -0.35, z * (DEEP / 2 + 0.52)), 'stone'); b.glow(s < 0 ? G.sph(0.17, 10, 8) : G.oct(0.22), s < 0 ? PAL.sysLight : PAL.nevmLight, xf(x + q * (W0 / 2 + 0.42), 0.72, z * (DEEP / 2 + 0.52)), 1.9); } }
    b.add(G.slab(D * 2 - W0 - 1.4, 8.6, 2.1), '#6a6098', xf(0, -9, -0.2), 'stone'); b.add(G.slab(D * 2 - W0 - 1.2, 0.12, 2.3), '#ffc98a', xf(0, -0.42, -0.2), 'brass');
    const R = rng(12); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, x = s * (D + 2.6 + (i >> 1) * 0.95), z = -0.4 + R() * 1.2, y = -0.55; b.add(G.slab(0.75, 0.55, 0.7), s < 0 ? '#4a66c0' : '#8a5ad8', xf(x, y, z, 0, R() * 0.6), 'stone'); if (i < 3) b.add(G.slab(0.6, 0.5, 0.6), s < 0 ? '#6a88dc' : '#a87bf0', xf(x + 0.1, y + 0.55, z, 0, R())); }
    for (const s of [-1, 1]) { b.add(G.slab(6.4, 8.2, 4.2), '#7d769f', xf(s * (D + 3.6), -8.75, 0), 'stone'); arch.lamp(b, s * (D + 5.4), -0.55, 1.1, 2.3, PAL.lamp); arch.lamp(b, s * (D + 5.6), -0.55, -1.4, 2.3, PAL.lamp); } g.add(b.build());
    // ----- see-through floors
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.raycast = () => {}; g.add(m); return m; }; this.cage = inst(cageGeo(), glowMat('#ffffff', 1), 16); this.pane = inst(G.box(1, BODY, DEEP - 0.12), newMat('#ffffff', { unlit: true, opacity: 0.16 }), 16); this.gn = 0;
    // ----- arrows of the reorganisation
    const v = new THREE.Shape(); v.moveTo(-0.62, 0.3); v.lineTo(0, -0.22); v.lineTo(0.62, 0.3); v.lineTo(0.62, 0.02); v.lineTo(0, -0.5); v.lineTo(-0.62, 0.02); v.closePath(); const ag = new THREE.ExtrudeGeometry(v, { depth: 0.12, bevelEnabled: false }); this.chev = [0, 1, 2].map(i => { const m = new THREE.Mesh(ag, glowMat('#ff9a6a', 2)); m.visible = false; m.userData.i = i; m.raycast = () => {}; g.add(m); return m; }); this.warn = 0;
    // ----- what the climb discovers: lanterns that rise, clouds that drift
    const lamps = lite ? 16 : 44; this.lan = inst(G.rbox(0.34, 0.44, 0.34, 0.08, 1), glowMat('#ffffff', 1), lamps); this.lan.count = lamps; this.lan.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(lamps * 3), 3); this.lanD = []; for (let i = 0; i < lamps; i++) { const s = i % 2 ? 1 : -1; this.lanD.push({ x: s * (8 + R() * 24), z: -6 - R() * 42, y: R() * 100, v: 0.25 + R() * 0.5, p: R() * 6, k: 0.8 + R() * 1.1 }); this.lan.setColorAt(i, C.copy(lum([PAL.lamp, '#ff9a5a', '#ffd07a', '#ff9fc4'][i % 4], 1.9))); }
    const CR = rng(7), n = lite ? 4 : 7; this.clouds = inst(new THREE.PlaneGeometry(2, 1), mist(), n); this.clouds.count = n; this.clouds.renderOrder = -1; this.clouds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.cloudD = []; for (let i = 0; i < n; i++) { this.cloudD.push({ x: (i % 2 ? 1 : -1) * (15 + CR() * 14), y: 17 + i * 9 + CR() * 5, z: -16 - CR() * 24, k: 6 + CR() * 6, v: 0.1 + CR() * 0.2, f: CR() * 6 }); this.clouds.setColorAt(i, C.setRGB([1, 2, 3, 6, 7, 5, 2][i], i % 3 ? 1 : -1, 0.62 + CR() * 0.25, THREE.LinearSRGBColorSpace)); }
  }
  // ----- threads of light
  /** the three fingerprints that tie two storeys of the same height */
  weave(f, y, t) { const x = f.r - f.w / 2, k = (f.gold > 0.5 ? 1.25 : f.best ? 0.95 : 0.6) * (0.8 + 0.3 * Math.sin(t * 2.2 - y * 0.8)), c = f.gold > 0.5 ? '#ffc23d' : f.best ? '#ffdf9a' : '#8f9cff'; for (let i = 0; i < 3; i++) this.stack.thread(-x, y + 0.24 + i * 0.2, x, 0, 0.034, c, k); }
  threads(q, y, t) { const x = q.p - q.w / 2, near = Math.abs(q.p - q.r) < 0.13, k = 1.1 + (near ? 1.4 : 0) + 0.2 * Math.sin(t * 7); for (let i = 0; i < 3; i++) { const yy = y + 0.24 + i * 0.2; this.stack.thread(-x, yy, 0, 0.05, 0.04, near ? GOLD : BLUE, k); this.stack.thread(0, yy, x, 0.05, 0.04, near ? GOLD : VIO, k); } }
  /** the edges of the top floor, drawn up to the pair that swings */
  guides(f, y, q, yy) { const near = clamp(1 - Math.abs(q.p - f.r) / 0.5), k = 0.28 + near * near * 1.5; for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = s * f.r + e * (f.w / 2 + 0.02); this.stack.thread(x - 0.014, (y + yy) / 2 + 0.05, x + 0.014, FRONT, 0.028, near > 0.75 ? GOLD : s < 0 ? BLUE : VIO, k, yy - y + 0.5); } }
  ghost(f, y, t, a = 1, spread = 0) {
    for (const s of [-1, 1]) { const i = this.gn++; if (i >= 16) return; const w = f.w + spread; M.makeScale(w, 1, 1).setPosition(s * f.r, y + BODY / 2, 0); this.cage.setMatrixAt(i, M); this.pane.setMatrixAt(i, M); const p = (0.65 + 0.35 * Math.sin(t * 8 + y)) * a; C.copy(lum(s < 0 ? '#9fc0ff' : '#dcb8ff', 0.95 * p)); this.cage.setColorAt(i, C); this.pane.setColorAt(i, C); }
  }
  // ----- events
  fall(r, y, w, seed, dir, push) { for (const s of [0, 1]) { const e = s ? 1 : -1; this.bits.push({ side: s, x: e * r, y, z: 0.1, w: Math.max(0.1, w), vx: e * dir * (1.2 + push * 1.6), vy: 1.4, vz: 1.1, rot: 0, vr: -e * dir * (1.6 + push), rx: 0, seed, t: 0 }); } }
  land(r, w, y, best, streak) {
    const g = this.g, n = g.app.reduced ? 5 : 10; for (const s of [-1, 1]) { const c = best ? (streak > 2 ? PAL.lock : PAL.lamp) : s < 0 ? BLUE : VIO; for (let i = 0; i < n; i++) { const e = i & 1 ? 1 : -1; g.fx.emit(g.world([s * r + e * w / 2, y + 0.1, FRONT * (Math.random() - 0.2)]), c, { v: [-e * (1.5 + Math.random() * 3), 0.6 + Math.random() * 1.8, (Math.random() - 0.5) * 2], life: 0.5 + Math.random() * 0.4, size: 0.24, grav: -5 }); } if (best) g.fx.ring(g.world([s * r, y + 0.12, 0]), c, { size: 1.75 + streak * 0.05, dur: 0.34, width: 0.05 }); }
    if (best && streak && streak % 4 === 0) for (const q of [-1, 1]) g.fx.ring(g.world([q * r, y + 0.5, 0]), GOLD, { size: w * 0.95, dur: 0.45, width: 0.05 });
  }
  grow(r, w, y) { const g = this.g; for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 5; i++) g.fx.emit(g.world([s * r + e * w / 2, y + i * 0.2, FRONT]), GOLD, { v: [-e * 0.9, 0.8, 0.6], life: 0.8, size: 0.36, kind: FXK.star, spin: 2 }); }
  /** a floor nobody can undo any more: it turns to gold, and the first times its name is said */
  lock(f, y, word) { const g = this.g; if (word) { const T = g.tag([0, y + 0.5, 1.4], word, { cls: 'num' }); T.e.style.display = 'none'; g.wait(1.6).catch(() => {}).then(() => T.remove()); } for (const s of [-1, 1]) { g.fx.ring(g.world([s * f.r, y + 0.5, 0]), GOLD, { size: 2.2, dur: 0.7, width: 0.05 }); for (let i = 0; i < 8; i++) g.fx.emit(g.world([s * f.r + (Math.random() - 0.5) * f.w, y + 0.5, FRONT + 0.2]), GOLD, { v: [0, 1 + Math.random(), 0.6], life: 0.9, size: 0.34, kind: FXK.star, spin: 2 }); } }
  lift(f, y) { this.ghosts.push({ f, y, t: 0 }); const g = this.g; for (const s of [-1, 1]) g.burst([s * f.r, y + 0.5, FRONT], s < 0 ? BLUE : VIO, 14, { speed: 3.4, life: 0.6, size: 0.3 }); }
  answer(r, y) { const g = this.g; g.fx.ring(g.world([r, y + 0.45, 1.2]), VIO, { size: 1.5, normal: [0, 0, 1], dur: 0.35, width: 0.07 }); for (let i = 0; i < 3; i++) g.fx.emit(g.world([r * 0.5, y + 0.24 + i * 0.2, 0.2]), VIO, { v: [0, 0.4, 0], life: 0.5, size: 0.6 }); }
  puff(r, y, c) { const g = this.g; for (let i = 0; i < 12; i++) g.fx.emit(g.world([r + (Math.random() - 0.5) * 2, y + Math.random(), 1]), c, { v: [(Math.random() - 0.5) * 2, 0.5, 1], life: 0.7, size: 0.5, kind: FXK.foam, add: 0 }); }
  arrows(n) { this.warn = n; for (const m of this.chev) m.visible = n > 0; if (!n && this.tag) { this.tag.remove(); this.tag = null; } else if (n && !this.tag) { const g = this.g; this.tag = g.tag([0, 0, 1.4], g.t('reo'), { cls: 'bad' }); this.tag.e.style.display = 'none'; } }
  wind(k, y) { const g = this.g; if (Math.random() > 0.55 * (g.app.reduced ? 0.4 : 1)) return; const s = Math.random() < 0.5 ? -1 : 1; g.fx.emit(g.world([s * (0.4 + Math.random() * 4), y - 1.5 + Math.random() * 5, Math.random() * 3 - 1]), '#e8f0ff', { v: g.app.reduced ? [0, 0, 0] : [-s * 15, 0.5, 0], life: 0.55, size: 0.5 * k, kind: FXK.streak, drag: 0.3, k: 1 }); }

  tick(dt, t, y) {
    const g = this.g; this.bits = this.bits.filter(b => { b.t += dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.vr * dt; b.rx += dt * 0.9; if (b.t > 1.9) return false; this.stack.put(b.side, b.x, b.y, b.w, { z: b.z, rot: b.rot, rx: b.rx, lamp: Math.max(0.05, 0.8 - b.t), seed: b.seed, k: b.t > 1.5 ? (1.9 - b.t) / 0.4 : 1 }); return true; });
    this.ghosts = this.ghosts.filter(b => { b.t += dt; const k = b.t / 0.42; if (k >= 1) return false; this.ghost(b.f, b.y + k * k * 2.4, t, 1 - k, k * 0.9); return true; });
    for (const m of [this.cage, this.pane]) { m.count = Math.min(16, this.gn); m.visible = this.gn > 0; if (this.gn) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } this.gn = 0;
    if (this.warn) { const n = g.floors.length, mid = (n - this.warn / 2) * H; for (const m of this.chev) { const k = (t * 1.5 + m.userData.i / 3) % 1; m.position.set(0, mid + 0.95 - k * 1.7, 1.35); m.scale.setScalar(0.75 + 0.35 * Math.sin(k * Math.PI)); m.material.color.copy(lum('#ff8a5a', 2.3 * Math.sin(k * Math.PI))); } if (this.tag) this.tag.pos.set(0, n * H + 0.35, 1.4); }
    for (let i = 0; i < this.lan.count; i++) { const d = this.lanD[i]; d.y += d.v * dt; if (d.y < y - 34) d.y += 78; else if (d.y > y + 44) d.y -= 78; M.makeScale(d.k, d.k, d.k).setPosition(d.x + Math.sin(t * 0.3 + d.p) * 0.9, d.y - 4, d.z); this.lan.setMatrixAt(i, M); } this.lan.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < this.clouds.count; i++) { const d = this.cloudD[i]; M.makeScale(d.k, d.k, 1).setPosition(d.x + Math.sin(t * 0.4 * d.v + d.f) * 3, d.y, d.z); this.clouds.setMatrixAt(i, M); } this.clouds.instanceMatrix.needsUpdate = true;
  }
}

/** A coin of 100 melts whole and runs into the glass mold: stop it at the amount to pay, the rest comes back as change. */
export class Pour {
  constructor(g) {
    this.g = g; this.on = false; this.n = 0; const o = this.o = new THREE.Group(); o.visible = false; g.add(o); const h = this.h = 2.9, b = new Builder();
    b.add(G.cyl(0.62, 0.66, 0.2, 20), '#e8965a', xf(0, -0.2, 0), 'brass'); b.add(G.cyl(0.62, 0.56, 0.16, 20), '#ffc98a', xf(0, h, 0), 'brass'); for (const a of [0.75, 2.4, 3.9, 5.5]) b.add(G.cyl(0.045, 0.045, h, 6), '#ffc98a', xf(Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58), 'brass'); for (let i = 1; i < 10; i++) b.glow(G.box(i === 5 ? 0.42 : 0.24, 0.03, 0.03), '#ffffff', xf(0, h * i / 10, 0.55), 0.9);
    b.add(new THREE.LatheGeometry([[0.1, -0.35], [0.42, -0.3], [0.6, 0.05], [0.62, 0.4], [0.7, 0.44], [0.7, 0.52], [0.55, 0.5], [0.5, 0.1], [0.1, -0.2]].map(p => new THREE.Vector2(...p)), 18), '#c9743a', xf(0, h + 0.62, 0), 'brass'); o.add(b.build({ receive: false }));
    o.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, h, 20, 1, true).translate(0, h / 2, 0), newMat('#bcd4ff', { unlit: true, opacity: 0.16 }), { cast: false, receive: false })); this.liq = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1, 20).translate(0, 0.5, 0), glowMat('#ffab4a', 1.35)); o.add(this.liq); this.jet = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 1, 8).translate(0, -0.5, 0), glowMat('#ffd48a', 1.9)); this.jet.position.y = h + 0.3; o.add(this.jet);
    this.mark = new THREE.Group(); const k = new Builder(); k.glow(G.tor(0.62, 0.05, 6, 28).rotateX(Math.PI / 2), PAL.sysLight, xf(), 2.2); for (const s of [-1, 1]) k.glow(new THREE.ConeGeometry(0.17, 0.34, 4).rotateZ(s * Math.PI / 2), PAL.sysLight, xf(s * 0.92, 0, 0), 2.2); this.mark.add(k.build()); o.add(this.mark); this.gl = glow('#ffb655', 4, 0); this.gl.position.set(0, 1.2, 0.3); o.add(this.gl);
    this.coins = [0, 1].map(() => { const c = coinGeo(); c.visible = false; g.add(c); return c; });
  }
  /** calm: the first tube of a game says what to do */
  start(y, amount, rate, calm = false) {
    const g = this.g; this.on = true; this.n++; this.t = 0; this.lvl = 0; this.done = null; this.amount = amount; this.goal = amount / 100; this.rate = rate; this.y = y; this.o.visible = true; this.mark.position.y = this.h * this.goal; this.coins[0].visible = true; this.coins[0].userData.fly = null; g.audio.play('whoosh'); this.tag = g.tag([0, 0, 1.6], g.t(calm ? 'cue' : 'pay', { n: amount }), { cls: calm ? 'sys' : 'sys num' }); this.tag.e.style.display = 'none'; return g._p(ok => { this.ok = ok; });
  }
  stop() { if (!this.on || this.done || this.t < 0.5) return; const d = this.lvl - this.goal, a = Math.abs(d), q = a <= 0.04 ? 'perfect' : a <= 0.085 ? 'great' : a <= 0.15 ? 'good' : null; this.close(q ? { q } : { key: d < 0 ? 'less' : 'more' }); }
  close(res) {
    const g = this.g; this.done = res; this.te = 0; this.tag?.remove(); this.tag = null; this.liq.material.color.copy(lum(res?.q ? PAL.lock : PAL.bad, 1.6)); if (res?.q) { g.audio.play('drop'); this.coins.forEach((c, i) => { c.visible = true; c.userData.fly = { s: i ? 1 : -1, t: 0 }; }); g.fx.ring(g.world([0, this.y - 0.9 + this.mark.position.y, 1]), PAL.lock, { size: 2.4, dur: 0.5 }); } this.ok?.(res); this.ok = null;
  }
  cancel() { if (this.on && !this.done) this.close(null); }
  /** seconds before the metal reaches the mark */
  hint() { if (this.done) return { wait: true }; return { key: 'tap', id: 'm' + this.n, in: Math.max(0, (this.goal - this.lvl) / this.rate + Math.max(0, 0.5 - this.t)) }; }
  tick(dt, t) {
    this.coins.forEach((c, i) => { const f = c.userData.fly; if (!f) return; f.t += dt; const k = f.t / 0.7; c.position.set(f.s * k * (i ? 1.6 : 3.4), this.y + 0.6 + k * 5 * (i ? 1.5 : 0.8) - k * k * (i ? 0 : 5), 1.4); c.rotation.y = f.t * 9; c.scale.setScalar(Math.max(0.01, 0.9 - k * 0.35)); if (k >= 1) { c.visible = false; c.userData.fly = null; } }); if (!this.on) return;
    this.t += dt; const o = this.o, h = this.h, inn = clamp(this.t / 0.28); let s = inn * (1 + Math.sin(inn * Math.PI) * 0.18); if (this.done) { this.te += dt; s *= 1 - clamp((this.te - 0.28) / 0.22); if (this.te > 0.5) { this.on = false; o.visible = false; return; } }
    o.position.set(0, this.y - 0.9 + Math.sin(t * 2) * 0.03, 0.9); o.scale.setScalar(Math.max(0.001, s)); if (this.tag) this.tag.pos.set(0, o.position.y - 1.05, 1.9); // under the foot of the tube: on a small screen anything higher hides the mark
    const c = this.coins[0]; if (!this.done) { const k = clamp((this.t - 0.1) / 0.4); c.position.set(0, this.y + h + 1.2 - k * k * 1.7, 0.9); c.scale.setScalar(k < 1 ? 1 : 0.001); c.visible = k < 1; c.rotation.y = t * 6; if (this.t > 0.5) { if (!this.lvl) { this.liq.material.color.copy(lum('#ffab4a', 1.35)); this.g.audio.play('charge', { d: 1 }); } this.lvl += this.rate * dt; if (this.lvl >= 1) { this.lvl = 1; this.close({ key: 'more' }); } } }
    this.liq.scale.y = Math.max(0.001, this.lvl * h); this.jet.visible = !this.done && this.t > 0.5; this.jet.scale.set(1 + Math.sin(t * 40) * 0.15, Math.max(0.01, h * (1 - this.lvl) + 0.3), 1); const near = clamp(1 - Math.abs(this.lvl - this.goal) / 0.18); this.mark.scale.setScalar(1 + near * 0.12); this.gl.material.opacity = 0.25 + 0.3 * this.lvl;
  }
}
