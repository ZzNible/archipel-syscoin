// The ride: a cart, a lantern and the line of the forks. Lean to the left or to the right to take a payment or to choose a branch.
// Shared by the chapter (three slow forks, no clock) and by the challenge (as fast as you can hold on).
import { THREE, PAL, Builder, G, xf, KIND, logoGeo, glow } from '../core/kit.js';
import { person } from '../core/people.js';
import { patch, uniforms } from '../core/env.js';
import { Ribbon, KIND as FX } from '../core/fx.js';
import { clamp, lerp } from '../core/noise.js';
import { Course, Line, Slab, track, spread, lineGlow, ease, fill, timberMat } from './fourches_rail.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), Y1 = V(0, 1, 0), TAU = Math.PI * 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const C0at = (r, s) => r.C.at(s, r._gq ||= {}), ROT = new THREE.Matrix4();
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), c1 = C('#fff'), BAS = new THREE.Matrix4();
export const SIZE = { 1: 1.35, 2: 2.05, 4: 2.95 }, CAGE = { 1: 2.9, 2: 3.5, 4: 4.3 }, BREAK = 0.43, LAND = 0.82; let BEAM = 10.9; // height of the scales above the rails
const TINT = { 1: C('#c3d8ff'), 2: C('#5f93ff'), 4: C('#2a50e0') }, GOLD = C('#ffc53a'), RED = C('#c8283c'), GREY = C('#6d7086'), BLUE = C('#3f7bff');

/** colour in full light, never quite dark: a sign must be read in a storm */
const signMat = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.25, key: 'sign', extraFrag: 'outgoingLight += diffuseColor.rgb * 0.62;' });
const cubeGeo = fine => { const b = new Builder(); b.add(G.rbox(1, 1, 1, 0.1, fine ? 2 : 1), (x, y) => (y > 0.42 ? '#ffffff' : y < -0.42 ? '#8f8fa8' : '#d9dcea'), null, 'plain'); return strip(b.build().userData.lit.geometry); };
/** the sign of Syscoin on the face that looks at the cart: its own mesh, so that it never takes the colour of the block */
const signGeo = () => strip(new Builder().add(logoGeo(0.68, 0.05), '#ffffff', xf(0, 0, 0.53), 'plain').build().userData.lit.geometry), INK = { 1: C('#2647c9'), 2: C('#ffffff'), 4: C('#ffd24f') };
const strip = g => { for (const k of ['aS', 'aU', 'uv']) if (g.attributes[k]) g.deleteAttribute(k); return g; };
const beltGeo = () => { const b = new Builder(); for (const [w, h, x, z] of [[1.1, 0.12, 0, 0.53], [1.1, 0.12, 0, -0.53]]) b.add(G.box(w, h, 0.06), '#ffffff', xf(x, 0, z), 'plain'); for (const x of [-0.53, 0.53]) b.add(G.box(0.06, 0.12, 1.0), '#ffffff', xf(x, 0, 0), 'plain'); return strip(b.build().userData.lit.geometry); };
const padGeo = () => { const b = new Builder(); b.add(G.rbox(1, 0.84, 0.36, 0.12, 2), '#ffffff', xf(0, -0.2, 0), 'plain'); b.add(new THREE.TorusGeometry(0.33, 0.1, 8, 14, Math.PI), '#fff1c0', xf(0, 0.2, 0), 'plain'); b.add(G.cyl(0.11, 0.11, 0.1, 10), '#7a4a10', xf(0, -0.12, 0.17, Math.PI / 2), 'plain'); b.add(G.box(0.09, 0.26, 0.06), '#7a4a10', xf(0, -0.3, 0.2), 'plain'); return strip(b.build().userData.lit.geometry); };
const crossGeo = () => { const b = new Builder(); for (const a of [0.785, -0.785]) b.add(G.box(1.34, 0.24, 0.12), '#ffffff', xf(0, 0, 0, 0, 0, a), 'plain'); return strip(b.build().userData.lit.geometry); };
const cageGeo = () => { const b = new Builder(), e = 0.5, t = 0.036; for (const a of [-e, e]) for (const c of [-e, e]) { b.add(G.box(1 + t, t, t), '#fff', xf(0, a, c), 'plain'); b.add(G.box(t, 1 + t, t), '#fff', xf(a, 0, c), 'plain'); b.add(G.box(t, t, 1 + t), '#fff', xf(a, c, 0), 'plain'); } for (const x of [-e, e]) for (const y of [-e, e]) for (const z of [-e, e]) b.add(G.box(0.095, 0.095, 0.095), '#fff', xf(x, y, z), 'plain'); return strip(b.build().userData.lit.geometry); };
const gemGeo = () => { const b = new Builder(); b.add(new THREE.OctahedronGeometry(0.4, 0).scale(1, 1.25, 1), (x, y) => (y > 0 ? '#ffffff' : '#9cc8ff'), null, 'plain'); b.add(new THREE.TorusGeometry(0.5, 0.05, 5, 16).rotateX(Math.PI / 2), '#ffd98a', null, 'plain'); return strip(b.build().userData.lit.geometry); };

/** the cart, its big lantern and Nova. Front = +z */
function cart(level) {
  const g = new THREE.Group(), b = new Builder(5), W = '#8a5c46', P = '#2b50c8', brass = '#e6b565', iron = '#4a4566';
  // tub: planks painted blue on a wooden frame, brass on every edge
  b.add(G.box(1.62, 0.16, 2.5), W, xf(0, 0.52, 0), 'wood'); for (const x of [-0.78, 0.78]) { b.add(G.box(0.1, 0.62, 2.3), P, xf(x, 0.9, 0, 0, 0, x > 0 ? -0.1 : 0.1), 'wood'); b.add(G.box(0.15, 0.09, 2.5), brass, xf(x * 1.05, 1.23, 0), 'brass'); for (const z of [-0.75, 0, 0.75]) b.add(G.box(0.06, 0.66, 0.12), brass, xf(x * 1.09, 0.9, z, 0, 0, x > 0 ? -0.1 : 0.1), 'brass'); }
  for (const z of [-1.17, 1.17]) { b.add(G.box(1.6, 0.62, 0.1), P, xf(0, 0.9, z, z > 0 ? 0.1 : -0.1), 'wood'); b.add(G.box(1.76, 0.09, 0.15), brass, xf(0, 1.23, z * 1.03), 'brass'); } b.glow(logoGeo(0.56, 0.04), '#dfeaff', xf(0, 0.9, -1.25, -0.1, Math.PI, 0), 1.05);
  for (const x of [-0.62, 0.62]) b.add(G.box(0.12, 0.16, 2.2), iron, xf(x, 0.36, 0), 'iron'); b.add(G.box(1.5, 0.05, 0.9), '#e8605a', xf(0, 1.0, -0.62), 'cloth'); // a blanket on the bench
  b.add(G.cyl(0.1, 0.14, 0.5, 8), iron, xf(0, 1.15, 1.18), 'iron'); b.add(G.cyl(0.34, 0.4, 0.12, 8), brass, xf(0, 1.6, 1.22), 'brass'); b.add(G.cone(0.4, 0.34, 8), brass, xf(0, 2.22, 1.22), 'brass'); for (let i = 0; i < 4; i++) b.add(G.box(0.05, 0.52, 0.05), brass, xf(Math.cos(i * 1.57 + 0.78) * 0.3, 1.96, 1.22 + Math.sin(i * 1.57 + 0.78) * 0.3), 'brass'); b.glow(new THREE.OctahedronGeometry(0.24, 0).scale(1, 1.3, 1), PAL.lamp, xf(0, 1.96, 1.22), 2.4);
  b.add(G.cyl(0.035, 0.045, 2.1, 6), W, xf(-0.66, 1.1, -1.12), 'wood'); b.glow(G.box(0.2, 0.12, 0.08), '#ff6a4a', xf(0.52, 1.02, -1.27), 1.5);
  const body = b.build({ material: timberMat() }); g.add(body); const halo = glow(PAL.lamp, 3.4, 0.55); halo.position.set(0, 1.96, 1.25); g.add(halo);
  const wb = new Builder(9); wb.add(G.cyl(0.36, 0.36, 0.12, 12), iron, xf(0, 0, 0, 0, 0, Math.PI / 2), 'iron'); wb.add(G.cyl(0.42, 0.42, 0.05, 12), '#8f8aa8', xf(0.07, 0, 0, 0, 0, Math.PI / 2), 'metal'); for (let i = 0; i < 3; i++) wb.add(G.box(0.05, 0.6, 0.07), brass, xf(-0.03, 0, 0, i * Math.PI / 3), 'brass'); const wg = wb.build({ material: timberMat() }).userData.lit, wheels = [];
  for (const [x, z] of [[-0.62, 0.8], [0.62, 0.8], [-0.62, -0.8], [0.62, -0.8]]) { const w = new THREE.Mesh(wg.geometry, wg.material); w.castShadow = true; w.position.set(x, 0.3, z); if (x > 0) w.scale.x = -1; g.add(w); wheels.push(w); }
  // a pennant that follows the wind of the ride
  const fg = new THREE.PlaneGeometry(1.15, 0.42, 8, 1).translate(0.575, 0, 0), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const k = fp.getX(i) / 1.15; fp.setY(i, fp.getY(i) * (1 - k * 0.75)); } const fm = patch(new THREE.MeshLambertMaterial({ color: '#ffb655', side: THREE.DoubleSide, emissive: '#7a3a10', emissiveIntensity: 0.5 }), { rim: 0.2 }), flag = new THREE.Mesh(fg, fm); flag.position.set(-0.66, 2.95, -1.12); flag.rotation.y = Math.PI / 2; g.add(flag); const rest = Float32Array.from(fp.array);
  const nova = person('#3d57c4', { role: 'nova', lantern: false, scale: 1.22 }); const seat = new THREE.Group(); seat.position.set(0, 0.56, -0.18); seat.add(nova); g.add(seat); g.seat = seat;
  g.nova = nova; g.halo = halo; g.wheels = wheels; g.wave = (t, v) => { if (!level) return; for (let i = 0; i < fp.count; i++) { const x = rest[i * 3], k = x / 1.15; fp.setZ(i, Math.sin(t * (7 + v * 0.7) - k * 6) * 0.17 * k); } fp.needsUpdate = true; }; return g;
}

/** the little station where every ride begins: a deck on posts, a roof, a bell, and people who came to wave */
function station(C0, s, side) {
  const b = new Builder(11), g = new THREE.Group(), W = '#8a5c46', D = '#63403a', B = '#e6b565', q = C0.at(s, {}), H = q.p.y;
  b.add(G.box(3.6, 0.22, 13), W, xf(3.3, 0.12, 0), 'floor'); for (const x of [1.7, 4.8]) for (const z of [-6, -2, 2, 6]) b.add(G.box(0.34, H + 3, 0.34), D, xf(x, -(H + 3) / 2, z), 'wood'); for (const z of [-6, -2, 2, 6]) b.add(G.box(0.2, 0.2, 3.4), D, xf(3.25, -0.2, z, 0, Math.PI / 2, 0), 'wood');
  for (const z of [-3.6, 3.6]) for (const x of [2.1, 4.7]) b.add(G.box(0.22, 3.3, 0.22), D, xf(x, 1.85, z), 'wood'); for (const e of [-1, 1]) b.add(G.box(2.5, 0.16, 8.6), '#4563b8', xf(3.4 + e * 1.05, 3.9, 0, 0, 0, -e * 0.42), 'tile'); b.add(G.box(0.26, 0.26, 8.9), B, xf(3.4, 4.42, 0), 'brass'); b.add(G.box(3.1, 0.2, 0.2), D, xf(3.4, 3.42, 3.6), 'wood'); b.add(G.box(3.1, 0.2, 0.2), D, xf(3.4, 3.42, -3.6), 'wood');
  for (const z of [-3.6, 0, 3.6]) { b.add(G.cyl(0.02, 0.02, 0.5, 4), '#4a4566', xf(2.1, 2.9, z), 'iron'); b.glow(G.oct(0.2), PAL.lamp, xf(2.1, 2.72, z), 2.1); } b.add(G.cyl(0.24, 0.34, 0.4, 10), B, xf(1.95, 2.5, 5.2), 'brass'); b.add(G.box(0.16, 3, 0.16), D, xf(2.4, 1.6, 5.2), 'wood'); b.add(G.box(0.8, 0.12, 0.12), D, xf(2.1, 3.0, 5.2), 'wood');
  for (const [x, y, z, k, c] of [[4.3, 0.63, -5, 0.8, '#a56e4e'], [3.4, 0.58, -5.5, 0.7, '#8d5c44'], [4.2, 1.33, -5.1, 0.6, '#b98258']]) { b.add(G.box(k, k, k), c, xf(x, y, z, 0, x, 0), 'wood'); b.add(G.box(k * 1.04, 0.07, k * 1.04), '#5e3b3a', xf(x, y + k * 0.25, z, 0, x, 0), 'wood'); } b.add(G.box(2.2, 0.14, 0.6), W, xf(3.8, 0.7, 1.4, 0, Math.PI / 2, 0), 'wood'); for (const z of [0.6, 2.2]) b.add(G.box(0.5, 0.5, 0.12), D, xf(3.8, 0.42, z), 'wood');
  const m = b.build({ material: timberMat() }); g.add(m); const orso = person('#3f7a5c', { role: 'orso', scale: 1.3, lantern: false }); orso.position.set(2.5, 0, 2.6); orso.rotation.y = -1.9; const kid = person('#ff9a6a', { hat: 'straw', lantern: false, scale: 0.86, seed: 21 }); kid.position.set(2.6, 0, -1.2); kid.rotation.y = -1.4; const floor = new THREE.Group(); floor.position.y = 0.24; floor.add(orso, kid); g.add(floor); g.folk = [orso, kid];
  g.scale.x = side; BAS.makeBasis(v1.copy(q.r).setY(0).normalize(), Y1, v2.set(-Math.cos(q.h), 0, -Math.sin(q.h))); g.quaternion.setFromRotationMatrix(BAS); g.position.copy(q.p); g.userData.s = s; return g;
}

export class Ride {
  /**
   * o: { legs, zones, forks, pays, speed: () => m/s, start: { phi, r, y }, seed }
   * forks: { s, len, read (seconds), lanes: [{ side, blocks: [{ w, lock, bad }] }], win, late: { lane, w, at (seconds before the fork) } }
   * on: { reveal, choose, right, wrong, late, pay, miss, lock, land, gate }
   */
  constructor(ctx, o) {
    const app = ctx.app, high = app.quality === 'high', level = this.level = { high: 2, medium: 1, low: 0 }[app.quality] ?? 2; Object.assign(this, { ctx, app, o, on: o.on || {}, s: o.from ?? 6, v: 0, t: 0, fi: 0, pi: 0, off: 0, offV: 0, lean: 0, leanV: 0, leanTo: 0, leanT: 0, air: 0, vy: 0, jolt: 0, slow: 1, held: 0, bank: [], go: false, dark: 0, darkTo: 0, sealed: 0 });
    const W = this.W = ctx.add(new THREE.Group()); W.name = 'ride'; ctx.stage.updateWorldMatrix(true, false); W.matrixAutoUpdate = false; W.matrix.copy(ctx.stage.matrixWorld).invert(); W.matrixWorldNeedsUpdate = true; ctx.root.updateWorldMatrix(true, true);
    const C0 = this.C = new Course(o.legs, o.start); this.forks = o.forks || []; this.pays = o.pays || []; for (const f of this.forks) this.prep(f);
    this.line = new Line(W, C0, { zones: o.zones, forks: this.forks, pays: this.pays, seed: o.seed || 1, level });
    this.g = new THREE.Group(); this.tilt = new THREE.Group(); this.car = cart(level); this.tilt.add(this.car); this.g.add(this.tilt); W.add(this.g); this.nova = this.car.nova; this.nova.look(null);
    if (o.station !== false) { this.dock = station(C0, this.s + 1, 1); W.add(this.dock); }
    // pools
    const sm = signMat(), pool = (geo, n, mat = sm, cast = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = cast; m.count = 0; m.setColorAt(0, C('#fff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage); W.add(m); return m; };
    this.cubes = pool(cubeGeo(level > 0), 60, sm, true); if (level) this.logos = pool(signGeo(), 40); this.belts = pool(beltGeo(), 80); this.pads = pool(padGeo(), 10); this.cross = pool(crossGeo(), 8); this.cages = pool(cageGeo(), 60); this.gems = pool(gemGeo(), this.pays.length + 16); this.ropes = pool(strip(new Builder().add(G.box(0.07, 1, 0.07), '#ffffff', xf(0, -0.5, 0), 'plain').build().userData.lit.geometry), 12);
    this.lamps = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.62, 0).scale(1, 1.2, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), 24); this.lamps.frustumCulled = false; this.lamps.count = 0; W.add(this.lamps); this.rays = [];
    // the ring that closes on a payment: its size tells when to lean
    this.aim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 5, 40), new THREE.MeshBasicMaterial({ color: C(PAL.lamp).multiplyScalar(1.7), transparent: true, depthWrite: false })); this.aim.visible = false; W.add(this.aim);
    this.hoop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 36), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.hoop.visible = false; this.hoop.t = 1; this.g.add(this.hoop);
    this.arrow = new THREE.Mesh(this.chevron(), new THREE.MeshBasicMaterial({ color: C(PAL.lamp).multiplyScalar(1.9), transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.arrow.visible = false; W.add(this.arrow);
    this.way = new THREE.InstancedMesh(this.chevron(), new THREE.MeshBasicMaterial({ color: C(PAL.lamp).multiplyScalar(1.8), transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }), 14); this.way.frustumCulled = false; this.way.count = 0; W.add(this.way);
    if (level) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 1.0, 0, 0.02, 0, 0, -0.22, 1.0, 0, 0.02, 1.75, -0.1, -0.35, 0.85, 0, -0.2], 3)); wg.computeVertexNormals(); this.gulls = new THREE.InstancedMesh(wg, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f86a8', side: THREE.DoubleSide }), 26); this.gulls.frustumCulled = false; this.gullK = 0; W.add(this.gulls); }
    this.trails = [-1, 1].map(() => new Ribbon(app.scene, '#4f8dff', { n: 30, width: 0.13, k: 1.5 })); this.spots = Array.from({ length: 8 }, () => { const e = new THREE.Object3D(); W.add(e); return e; }); this.spotN = 0;
    BEAM = innerWidth / innerHeight > 1.95 ? 9.8 : 10.9; /* a phone held sideways: the scales hang lower, clear of the score */
    this.shot = { a: -2.45, d: 7.8, h: 2.4, la: 0.4, lh: 1.7, side: 0, fov: 46 }; this.cam = { ...this.shot }; this.k = 0; this.camY = null; this.roll = 0; this.pump = 0;
    // the camera of a runner is its own: it leans, which the shared rig does not do
    const rig = app.rig; this.focus = V(); app.focusOverride = this.focus; app.env.setShadowSpan?.(34); if (app.post) app.post.miniature = false; this.look = V(); this.pos = V(); this.active = true;
    rig.apply = (dt, t) => { if (!this.active) return Object.getPrototypeOf(rig).apply.call(rig, dt, t); this.film(dt, t); };
    // the light of a chapter comes from behind the player: on the line it follows the way the cart goes, turning only at the big bends
    const E = app.env, turn = Object.getPrototypeOf(E)?.pose; if (turn) E.pose = f => turn.call(E, this.front ?? f);
    ctx.offs.push(() => this.dispose()); this.pose(0); this.off0 = ctx.on(dt => this.tick(dt));
  }
  chevron() { const s = new THREE.Shape(); s.moveTo(-0.5, 0.75); s.lineTo(-0.05, 0.75); s.lineTo(0.62, 0); s.lineTo(-0.05, -0.75); s.lineTo(-0.5, -0.75); s.lineTo(0.16, 0); s.closePath(); return new THREE.ShapeGeometry(s); }
  dispose() {
    if (this.gone) return; this.gone = true; this.active = false; const { app } = this; delete app.rig.apply; delete app.env.pose; app.focusOverride = null; if (app.post) { app.post.miniature = true; app.post.speed(0); if (app.post.lookId === 'storm') app.post.lookId = null; } app.env.stormTarget = 0; app.env.setShadowSpan?.(this.ctx.level.shadow || 46); app.audio.wind?.(0); fill.value = 1; if (this.jump) app.ambient.whale.visible = false; lineGlow().color.setScalar(1);
    for (const r of this.trails) { r.m.removeFromParent(); r.m.geometry.dispose(); r.m.material.dispose(); } this.line.dispose(); this.W.removeFromParent();
  }
  /** what a fork shows and where its branches go */
  prep(f) { f.shown = false; f.lane = null; f.state = 0; const three = f.lanes.length > 2; f.x = three ? 6.2 : 5.1; f.d = three ? 6.3 : 5.2; f.z = 1; const tall = Math.max(...f.lanes.map((l, i) => l.blocks.concat(f.late?.lane === i ? [f.late] : []).reduce((a, b) => a + SIZE[b.w] + 0.3, 1))); f.z = Math.min(1, (three ? 9.1 : BEAM - 2.4) / tall); f.lanes.forEach((l, i) => { l.i = i; l.sum = l.blocks.reduce((a, b) => a + b.w, 0); l.drop = 0; l.dv = 0; this.hang(l, f.z); l.cages = l.blocks.map((b, j) => ({ b, u: lerp(0.17, this.home(f, i) ? 0.66 : 0.4, l.blocks.length > 1 ? j / (l.blocks.length - 1) : 0.5), on: 0 })); }); f.tilt = 0; f.tiltV = 0; f.tiltTo = 0; }
  hang(l, k) { let y = 1.05; for (const b of l.blocks) { const z = SIZE[b.w] * k; b.ty = y + z / 2; y += z + 0.3 * k; b.y ??= -0.5; b.v ??= 0; } l.h = y; }
  /** does this branch come back to the middle? Until the end nobody knows, when a block is still to fall */
  home(f, i) { return i === f.win || !!f.late; }
  spot(p) { const e = this.spots[this.spotN++ % 8]; e.position.copy(p); e.updateMatrixWorld(true); return e; }

  /** the wood and brass of one fork: frame, beam and the rails of every branch */
  build(f) {
    if (f.g) return; const { C: C0, level } = this, g = f.g = new THREE.Group(), q = C0.at(f.s, {}), rh = f.R = V(-Math.sin(q.h), 0, Math.cos(q.h)), fh = f.F = V(Math.cos(q.h), 0, Math.sin(q.h)); f.P = q.p.clone(); BAS.makeBasis(v1.copy(rh).negate(), Y1, v2.copy(fh).negate().multiplyScalar(-1)); f.Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rh.clone(), Y1, fh.clone().negate()));
    f.spur = f.lanes.map((l, i) => { const b = new Slab(i + 7), w = new Slab(1), win = this.home(f, i), end = win ? 1 : 0.62, e = f.s + f.len * end; track(b, w, C0, f.s, e, s => spread(l.side * f.d, (s - f.s) / f.len, win), { fine: level }); const h = new THREE.Group(), m = b.build(), n = w.build(lineGlow()); h.add(m); if (n) { n.castShadow = n.receiveShadow = false; h.add(n); } g.add(h); const o = V().copy(C0.side(f.s + 6, l.side * 1.5, -0.4)); h.userData.o = o; return h; });
    const b = new Builder(3), X = 8.7, T = '#7b4d3b', D = '#63403a', B = '#e6b565', H = BEAM + 1.5; for (const x of [-X, X]) { b.add(G.box(0.62, H + 9, 0.62), T, xf(x, (H - 9) / 2, 0), 'wood'); b.add(G.box(0.8, 0.5, 0.8), B, xf(x, 0.6, 0), 'brass'); b.add(G.box(0.3, 4.2, 0.3), D, xf(x * 0.84, H - 1.6, 0, 0, 0, x > 0 ? -0.75 : 0.75), 'wood'); b.add(G.box(1.2, 0.2, 1.2), D, xf(x, H + 0.55, 0), 'wood'); b.glow(G.oct(0.34), PAL.lamp, xf(x, 5.2, 0.62), 1.9); b.add(G.box(0.12, 0.12, 0.7), '#4a4566', xf(x, 5.7, 0.4), 'iron'); }
    b.add(G.box(X * 2 + 2.4, 0.55, 0.62), T, xf(0, H + 0.2, 0), 'wood'); for (const s of [-1, 1]) b.add(G.box(X + 1.9, 0.14, 1.7), '#4563b8', xf(s * (X + 1.2) / 2, H + 1.35, 0, 0, 0, -s * 0.16), 'tile'); b.add(G.box(0.3, 1.2, 0.3), D, xf(0, H + 0.9, 0), 'wood');
    const fr = b.build({ material: timberMat() }); fr.quaternion.copy(f.Q); fr.position.copy(f.P); g.add(fr);
    if (f.lanes.length === 2) { const a = new Builder(4); for (const s of [-1, 1]) { a.add(G.box(f.x + 0.3, 0.42, 0.42), B, xf(s * f.x / 2, 0, 0), 'brass'); a.add(G.sph(0.34, 10, 8), B, xf(s * f.x, 0, 0), 'brass'); } a.add(G.cyl(0.8, 0.8, 0.5, 14), B, xf(0, 0, 0.25, -Math.PI / 2), 'brass'); a.glow(G.oct(0.42), '#5a92ff', xf(0, 0, 0.42), 1.7); a.glow(G.box(f.x * 2 - 0.4, 0.07, 0.05), PAL.lamp, xf(0, 0, 0.23), 1.3); a.glow(G.oct(0.42), '#5a92ff', xf(0, 0, -0.42), 1.7); f.beam = a.build({ material: timberMat() }); f.beam.quaternion.copy(f.Q); f.beam.position.copy(f.P).addScaledVector(Y1, BEAM); g.add(f.beam); }
    g.traverse(m => { if (m.isMesh) m.userData.own = true; }); this.W.add(g);
  }

  // ---------- what the player does ----------
  /** -1 = left, 1 = right. Returns what happened: 'fork' | 'pay' | 'lean' */
  press(dir) {
    const f = this.forks[this.fi]; if (f && f.shown && !f.state) { this.choose(f, dir); return 'fork'; }
    if (this.held > 0) return 'lean'; const p = this.near(dir); this.leanTo = dir * 0.42; this.leanT = p ? 0.3 : 0.24; if (!p) { this.held = 0.2; this.ctx.sfx('step'); return 'lean'; }
    const d = Math.abs((p.s - this.s) / Math.max(4, this.v) - 0.1), quality = d < 0.085 ? 'perfect' : d < 0.19 ? 'great' : 'good'; this.take(p); this.spark(dir, 10); if (quality === 'perfect' && this.bank.length % 3 === 0) this.nova.emote('joy'); this.on.pay?.(p, quality); return 'pay';
  }
  near(dir) { let b = null; for (let i = this.pi; i < this.pays.length; i++) { const p = this.pays[i], d = (p.s - this.s) / Math.max(4, this.v); if (d > 0.52) break; if (p.got || p.side !== dir || d < -0.12) continue; if (!b || Math.abs(d - 0.1) < b.d) b = { p, d: Math.abs(d - 0.1) }; } return b?.p; }
  take(p) { p.got = 1; p.a = 0; p.from = this.C.side(p.s, p.side * 2.25, 2.35); this.bank.push(p); }
  choose(f, dir) {
    const three = f.lanes.length > 2; let i; if (!three) i = dir < 0 ? 0 : 1; else { const c = f.lane ?? 1; i = clamp(c + dir, 0, 2); } const same = i === f.lane; f.lane = i; if (!same) f.at = this.t; f.touched = true; this.leanTo = f.lanes[i].side * 0.2; this.leanT = 9; this.weigh(f); this.jolt = 0.1; this.nova.look(null); this.on.choose?.(f, i, same); if (!same) { this.ctx.sfx('dock'); this.ctx.cam.shake(0.05); }
  }
  /** the scale answers: the beam tips, or the three springs stretch */
  weigh(f) { f.weighed = true; if (f.lanes.length === 2) { const d = f.lanes[1].sum - f.lanes[0].sum; f.tiltTo = clamp(d * 0.045, -0.2, 0.2) || 0; } else { const m = Math.max(...f.lanes.map(l => l.sum)); for (const l of f.lanes) l.to = (l.sum / m) ** 2 * 1.5; } }
  /** a block falls on a branch while the cart comes closer */
  add(f, i, w) { const l = f.lanes[i], b = { w, y: -7, v: 6, late: 1 }; l.blocks.push(b); l.sum += w; this.hang(l, f.z); b.y = -6; l.cages.push({ b, u: 0.6, on: 0 }); l.cages.forEach((c, j) => { c.u = lerp(0.17, this.home(f, i) ? 0.66 : 0.4, l.cages.length > 1 ? j / (l.cages.length - 1) : 0.5); }); if (f.weighed) this.weigh(f); }

  // ---------- one step of time ----------
  tick(dt) {
    if (this.active !== false) { const h = this.C.at(this.s + 26, this._hq ||= {}).h, c = this.app.camera.position, g = this.g.position, a = this.done ? Math.atan2(c.x - g.x, c.z - g.z) /* the last picture: light on the face */ : Math.atan2(-Math.cos(h), -Math.sin(h)), d = a - (this.front ?? 9); if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.5 || this.front == null) this.front = a; }
    this.t += dt; const { C: C0, on } = this; this.slow = damp(this.slow, this.slowTo ?? 1, 7, dt); const target = this.go ? this.o.speed(this) * (this.halt ?? 1) : 0; this.v = damp(this.v, target, target > this.v ? (this.gas ?? 1.3) : 2.6, dt); const f = this.forks[this.fi];
    if (this.go) { this.s = Math.min(C0.L - 30, this.s + this.v * this.slow * dt); }
    { const j = Math.floor(this.s / 5.2), k = Math.floor((this.s - 1.5) / 5.2); if (this.go && (j !== this.j0 || k !== this.k0) && !this.air) this.app.audio.play('hover'); this.j0 = j; this.k0 = k; } // the joints of the rails
    this.held = Math.max(0, this.held - dt); this.leanT -= dt; if (this.leanT <= 0) this.leanTo = 0;
    if (f) this.fork(f, dt); let off = 0, yaw = 0; const cur = this.cur; if (cur) { const u = (this.s - cur.s) / cur.len; if (u >= 1) { this.cur = null; cur.state = 3; on.done?.(cur); } else { const P = u => { const l = cur.lanes[cur.took], w = cur.lanes[cur.win], own = spread(l.side * cur.d, u, this.home(cur, cur.took)); if (cur.took === cur.win || u < BREAK) return own; const k = clamp((u - BREAK) / (LAND - BREAK)); return lerp(spread(l.side * cur.d, BREAK, this.home(cur, cur.took)), spread(w.side * cur.d, u, true), ease(k)); }; off = P(u); yaw = Math.atan((P(u + 0.01) - P(u - 0.01)) / (cur.len * 0.02)); this.along(cur, u, dt); } }
    this.off = off; this.yaw = yaw; for (; this.pi < this.pays.length && this.pays[this.pi].s < this.s - 6; this.pi++) if (!this.pays[this.pi].got) { this.pays[this.pi].late = true; on.miss?.(this.pays[this.pi]); }
    this.pose(dt); this.line.show(this.s, [120, 170, 235][this.level]); this.signs(dt); this.dress(dt); this.whale(dt); if (this.dock) { this.dock.visible = this.s < 90; if (this.go && !this.bye) { this.bye = true; this.dock.folk.forEach(p => { p.emote('wave'); p.look(this.car); }); } }
  }
  fork(f, dt) {
    const d = f.s - this.s, eta = d / Math.max(5, this.v); if (d < 230) this.build(f);
    if (!f.shown && eta < f.read) { f.shown = true; f.t = 0; f.born = this.t; this.nova.look(this.spot(v1.copy(f.P).addScaledVector(Y1, BEAM - 3))); this.ctx.sfx('drop'); this.on.reveal?.(f); }
    if (f.shown && !f.state) { f.t += dt; if (f.easy && !f.weighed && f.t > 0.55) this.weigh(f); if (f.late && !f.late.done && eta < f.late.at) { f.late.done = true; f.win = f.late.win; f.lanes.forEach((l, i) => l.cages.forEach((c, j) => { c.u = lerp(0.17, this.home(f, i) ? 0.66 : 0.4, l.cages.length > 1 ? j / (l.cages.length - 1) : 0.5); })); this.add(f, f.late.lane, f.late.w); this.ctx.sfx('burst'); this.on.late?.(f); } }
    if (this.o.wait && f.shown && f.lane == null && !f.state) this.halt = clamp((d - 12) / 16, 0, 1); else this.halt = 1;
    if (this.s >= f.s) { f.took = f.lane ?? (f.lanes.length > 2 ? 1 : f.lanes.findIndex((l, i) => i !== f.win)); f.state = 1; this.cur = f; this.fi++; this.leanT = 0.4; this.nova.look(null); this.jolt = 0.22; this.spark(f.lanes[f.took].side, 14); this.passed = 0; const ok = f.took === f.win; f.ok = ok; if (ok) this.on.right?.(f); else { this.on.enter?.(f); } }
  }
  /** rolling along a branch, block after block */
  along(f, u, dt) {
    const l = f.lanes[f.took]; l.cages.forEach((c, j) => { if (!c.on && u > c.u && (f.ok || u < BREAK)) { c.on = 0.01; this.jolt = Math.max(this.jolt, 0.06); this.on.gate?.(f, c, j); if (c.b.lock) this.lock(f, c); } });
    if (!f.ok && !f.broke && u > 0.24) { f.broke = 1; this.slowTo = 0.42; this.scatter(); this.on.wrong?.(f); this.nova.emote('surprise'); this.shotTo({ a: -l.side * 1.0, d: 10.5, h: 3.4, la: innerWidth < innerHeight ? 0.6 : 3, lh: innerWidth < innerHeight ? 3.9 : innerWidth / innerHeight > 1.95 ? 4.8 : 3.7, side: 0, fov: 56 }, 0.5); }
    if (!f.ok && f.broke === 1 && u > BREAK) { f.broke = 2; this.ctx.sfx('whoosh', { d: 0.8 }); const p = this.C.side(this.s + 3, this.off, 0); for (let i = 0; i < 26; i++) this.app.fx.emit(v1.copy(p).add(v2.set(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(2)), i % 2 ? '#8a5c46' : '#ff7a5a', { v: [(Math.random() - 0.5) * 7, 2 + Math.random() * 6, (Math.random() - 0.5) * 7], life: 1 + Math.random() * 0.5, size: 0.24, grav: -13, add: i % 2 ? 0 : 1, kind: i % 2 ? FX.paper : FX.streak, spin: 6 }); }
    if (!f.ok && f.broke === 2 && u > LAND) { f.broke = 3; this.slowTo = 1; this.v *= 0.72; this.hitGround(9); this.shotTo(null, 0.7); this.on.land?.(f); this.nova.emote('nod'); }
    // the branches that lost: their blocks go grey, their rails give way
    if (u > (f.ok ? 0.12 : BREAK)) f.lanes.forEach((q, i) => { if (i === f.win) return; const h = f.spur[i], k = clamp((u - (f.ok ? 0.12 : BREAK)) / 0.5); q.fade = k; if (!q.dust && k > 0.03) { q.dust = true; for (let j = 0; j < 4; j++) this.app.fx.burst(this.C.side(f.s + f.len * (0.15 + j * 0.14), spread(q.side * f.d, 0.15 + j * 0.14, this.home(f, i)), -0.5), '#a07a68', 10, { speed: 3.4, size: 0.5, life: 0.9, grav: -4, add: 0, up: 0.5, k: 0.8, kind: FX.foam }); this.ctx.sfx('drop'); } const o = h.userData.o, a = -q.side * k * k * 0.5; h.matrixAutoUpdate = false; h.matrix.makeTranslation(o.x, o.y - k * k * 16, o.z).multiply(m4.makeRotationAxis(f.F, a)).multiply(m4.makeTranslation(-o.x, -o.y, -o.z)); h.matrixWorldNeedsUpdate = true; });
  }
  lock(f, c) { const n = this.bank.filter(p => !p.lost).length; this.flush = { t: 0, p: this.cage(f, f.ok ? f.took : f.win, c.u, 1.7).clone(), list: this.bank }; this.bank = []; this.sealed += n; this.gold = 2.6; this.ctx.sfx('lock'); this.on.lock?.(n, f, c); this.pump = 1; }
  scatter() { for (const p of this.bank) { p.lost = 1; p.a = 0; const d = v1.set(Math.random() - 0.5, 0.6 + Math.random(), Math.random() - 0.5); p.vel = V(d.x * 9, 5 + Math.random() * 5, d.z * 9).addScaledVector(this.q.f, this.v * 0.35); } this.lost = this.out = this.bank; this.bank = []; }
  /** the payments that were thrown out wait in the air, then a block of the right branch takes them back */
  regain() { const L = (this.out || []).filter(p => p.lost); this.lost = null; for (const p of L) { p.lost = 0; p.a = 0; p.from = p.pos ? p.pos.clone() : this.g.position.clone(); p.pos = null; } this.bank.push(...L); this.out = null; return L.length; }
  cage(f, i, u, h = 1.6) { return this.C.side(f.s + f.len * u, spread(f.lanes[i].side * f.d, u, this.home(f, i)), h, false, v4); }
  hitGround(k) { this.jolt = Math.min(0.5, k * 0.045); this.ctx.cam.shake(Math.min(0.34, k * 0.03)); this.ctx.sfx(k > 5 ? 'hammer' : 'drop'); this.spark(-1, 9 + k); this.spark(1, 9 + k); }
  /** a burst that travels with the cart instead of being left behind, in the face of the camera */
  puff(color, n = 14, side = 0, big = 1) {
    const { q } = this; if (!q) return; const p = v1.copy(this.g.position).addScaledVector(q.u, 1.7).addScaledVector(q.r, side * 1.2).addScaledVector(q.f, 1); n = Math.round(n * (this.level ? 1 : 0.5)); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), k = (2 + Math.random() * 4) * big; this.app.fx.emit(p, i % 4 ? color : '#ffffff', { v: [q.f.x * this.v + Math.cos(a) * r * k, e * k + 2, q.f.z * this.v + Math.sin(a) * r * k], life: 0.4 + Math.random() * 0.4, size: 0.2 * big, grav: -5, drag: 0.9, k: 1.8, kind: i % 2 ? FX.star : FX.glow }); }
    const h = this.hoop; h.visible = true; h.t = 0; h.big = big; h.position.set(-side * 1.2, 1.7, 1); h.material.color.set(color).multiplyScalar(1.8);
  }
  /** sparks under a wheel */
  spark(side, n) { const { q } = this; if (!q) return; const p = v1.copy(q.p).addScaledVector(q.r, this.off + side * 0.62).addScaledVector(q.u, 0.1); for (let i = 0; i < n * (this.level ? 1 : 0.5); i++) this.app.fx.emit(p, i % 3 ? '#ffb04a' : '#ffe9b0', { v: [q.f.x * this.v * 0.55 + (Math.random() - 0.5) * 5 + q.r.x * side * 3, 1.5 + Math.random() * 4, q.f.z * this.v * 0.55 + (Math.random() - 0.5) * 5 + q.r.z * side * 3], life: 0.35 + Math.random() * 0.4, size: 0.22, grav: -14, kind: FX.streak, k: 2.2, drag: 0.6 }); }

  pose(dt) {
    const { C: C0, app } = this, q = this.q = C0.at(this.s, this._q ||= {}), cur = this.cur, lift = cur && !cur.ok && cur.broke === 2 ? Math.sin(Math.PI * clamp(((this.s - cur.s) / cur.len - BREAK) / (LAND - BREAK))) * 3.4 : 0;
    // the cart may leave the rails for a moment on top of a hump: weight and springs
    const gy = q.p.y; if (this.cy === undefined) this.cy = gy; if (dt > 0) { const g0 = (gy - this.gy) / dt; this.vy -= 17 * dt; this.cy += this.vy * dt; if (this.cy <= gy + 0.001) { if (this.air > 0.12 && g0 - this.vy > 2.5) this.hitGround(Math.min(9, g0 - this.vy)); this.cy = gy; this.vy = Math.max(g0, this.vy); this.air = 0; } else this.air += dt; if (this.cy > gy + 1.3) { this.cy = gy + 1.3; this.vy = Math.min(this.vy, g0); } } this.gy = gy; const hop = this.cy - gy + lift;
    this.jolt = damp(this.jolt, 0, 9, dt || 0.016); const sp = clamp(this.v / 24), buzz = this.go ? (Math.sin(this.s * 2.7) + Math.sin(this.s * 4.3 + 1) * 0.6) * 0.012 * sp : 0; const a = (this.leanTo - this.lean) * 95 - this.leanV * 11; this.leanV += a * Math.min(dt, 0.03); this.lean += this.leanV * Math.min(dt, 0.03);
    BAS.makeBasis(v1.copy(q.r).negate(), q.u, q.f); this.g.quaternion.setFromRotationMatrix(BAS); this.g.position.copy(q.p).addScaledVector(q.r, this.off).addScaledVector(q.u, 0.06 + buzz + hop + Math.sin(this.jolt * 40) * this.jolt * 0.3); this.tilt.rotation.set(clamp(-this.vyl || 0, -0.2, 0.2) - (this.v - (this.pv ?? this.v)) * 0.08 - (hop > 0.05 ? 0.09 : 0), -(this.yaw || 0), this.lean + (lift ? Math.sin(this.t * 9) * 0.06 : 0)); this.pv = this.v; this.tilt.position.x = -Math.sin(this.lean) * 0.55; this.tilt.position.y = Math.abs(Math.sin(this.lean)) * 0.55;
    const n = this.nova; n.rotation.z = -this.lean * 0.5; n.rotation.x = 0.06 + sp * 0.1; /* hands in the air when the ground goes away */ this.thrill = damp(this.thrill || 0, hop > 0.12 || q.dy < -0.2 ? 1 : 0, 6, dt); n.position.y = this.thrill * 0.32; this.car.seat.position.y = 0.56 - n.position.y; for (const w of this.car.wheels) w.rotation.x += this.v * this.slow * dt / 0.36; this.car.wave(this.t, this.v); this.g.updateMatrixWorld(true); this.focus.copy(q.p).addScaledVector(q.f, 9);
    const eye = app.camera.position; this.gold = Math.max(0, (this.gold || 0) - dt); if (this.gold > 0 !== this.isGold) { this.isGold = this.gold > 0; this.trails.forEach(r => { r.color(this.isGold ? '#ffc94a' : '#4f8dff'); }); } this.trails.forEach((r, i) => r.push(v1.copy(q.p).addScaledVector(q.r, this.off + (i ? 0.62 : -0.62)).addScaledVector(q.u, 0.12 + hop).addScaledVector(q.f, -1).clone(), hop > 0.3 ? 0.1 : (this.isGold ? 0.9 : 0.45) * sp, eye, dt));
    if (this.go && !hop && (Math.abs(q.k) > 0.018 || Math.abs(this.lean) > 0.12) && Math.random() < 0.6) this.spark(q.k ? Math.sign(q.k + this.lean * 0.05) : 1, 1.4);
  }

  /** hanging blocks, cages along the branches, payments: everything that is drawn many times */
  signs(dt) {
    let nc = 0, nl = 0, nb = 0, np = 0, nx = 0, nk = 0, ng = 0, nr = 0; const T = this.t, set = (m, i, p, q, s, c) => { if (i >= m.instanceMatrix.count) return; m.setMatrixAt(i, m4.compose(p, q, typeof s === 'number' ? v3.setScalar(s) : s)); m.setColorAt(i, c); };
    for (let i = Math.max(0, this.fi - 1); i < Math.min(this.forks.length, this.fi + 2); i++) {
      const f = this.forks[i]; if (!f.g) continue; const near = f.s - this.s < 235 && this.s - f.s - f.len < 24; f.g.visible = near; if (!near) continue;
      const h = Math.min(dt, 0.03); f.tiltV += ((f.tiltTo - f.tilt) * 60 - f.tiltV * 5) * h; f.tilt += f.tiltV * h; if (f.beam) { f.beam.quaternion.copy(f.Q).multiply(q4.setFromAxisAngle(v1.set(0, 0, 1), -f.tilt)); }
      f.lanes.forEach((l, j) => {
        l.dv += (((l.to || 0) - l.drop) * 60 - l.dv * 6) * h; l.drop += l.dv * h; const three = !f.beam, x = l.side * f.x, y0 = (three ? BEAM + 0.6 : BEAM - Math.sin(f.tilt) * x) - l.drop, top = v1.copy(f.P).addScaledVector(f.R, three ? x : x * Math.cos(f.tilt)); const base = top.clone(); base.y += y0; const chosen = f.lane === j, sw = Math.sin(T * 1.7 + j * 2 + i) * 0.025 + f.tiltV * 0.03; let far = 0.4;
        for (const b of l.blocks) { if (f.shown) { b.v += 46 * h; b.y += b.v * h; if (b.y > b.ty) { if (b.v > 5 && b.late === 1) { b.late = 2; this.thud = 1; } b.y = b.ty; b.v *= -0.32; } if (Math.abs(b.ty - b.y) < 0.02 && Math.abs(b.v) < 0.8) { b.y = b.ty; b.v = 0; } } const z = SIZE[b.w] * f.z, p = v2.copy(base); p.y -= b.y; p.addScaledVector(f.R, sw * b.y); far = Math.max(far, b.y); if (!f.shown) continue; const col = b.lock ? GOLD : b.bad ? RED : TINT[b.w]; c1.copy(col); if (chosen) c1.multiplyScalar(1.3 + 0.12 * Math.sin(T * 10)); else if (f.lane != null) c1.multiplyScalar(0.72); if (l.fade) c1.lerp(GREY, 0.8);
          set(this.cubes, nc++, p, f.Q, z, c1); if (this.logos && !b.lock && !b.bad) { c1.copy(INK[b.w]); if (l.fade) c1.lerp(GREY, 0.7); else if (f.lane != null && !chosen) c1.multiplyScalar(0.75); set(this.logos, nl++, p, f.Q, z, c1); } const bl = b.w === 4 ? [-0.37, 0.37] : b.w === 2 ? [-0.37] : []; if (!b.lock && !b.bad) for (const e of bl) { c1.copy(GOLD).multiplyScalar(chosen ? 1.25 : f.lane != null ? 0.75 : 1); set(this.belts, nb++, v4.copy(p).addScaledVector(Y1, e * z), f.Q, z, c1); }
          if (b.lock) { c1.set('#fff0b8'); set(this.pads, np++, v4.copy(p).addScaledVector(f.F, -z * 0.62), f.Q, z * 0.72, c1); } if (b.bad) { c1.set('#ffd8d0'); set(this.cross, nx++, v4.copy(p).addScaledVector(f.F, -z * 0.55), f.Q, z * 0.8, c1); } }
        c1.set('#d8b98a'); set(this.ropes, nr++, base, f.Q, v3.set(1, f.shown ? far : 0.9, 1).clone(), c1);
        // the same blocks again, lying along the rails: the cart rolls through them
        for (const c of l.cages) { const s = f.s + f.len * c.u; if (Math.abs(s - this.s) > 120 || (l.fade || 0) > 0.7) continue; if (c.on) { c.on += dt * 4.6; if (c.on > 1) continue; } else if (s < this.s - 1.5) continue; const z = CAGE[c.b.w], p = this.cage(f, j, c.u, z * 0.5 - 0.3), qq = this.C.at(s, this._cq ||= {}); BAS.makeBasis(v1.copy(qq.r).negate(), qq.u, qq.f); q4.setFromRotationMatrix(BAS); c1.copy(c.b.lock ? GOLD : c.b.bad ? RED : BLUE).multiplyScalar(c.on ? 2.1 : 0.95); if (l.fade) { c1.lerp(GREY, l.fade); p.y -= l.fade * l.fade * 9; } const pop = c.on ? (1 + Math.sin(c.on * 3) * 0.22) * (1 - c.on * c.on) : 1; /* crossed: it closes on the cart */ if (c.on) p.lerp(this.g.position, c.on * 0.8).addScaledVector(Y1, 0.5 * c.on); const pc = v2.copy(p).clone(); set(this.cages, nk++, pc, q4, z * pop, c1); if (c.b.lock && !c.on) { c1.set('#ffd24a'); const pq = f.Q; pc.addScaledVector(Y1, z * 0.78); set(this.pads, np++, pc, pq, 1.5, c1); } }
      });
    }
    // the chosen way runs ahead of the cart
    { const f = this.forks[this.fi], m = this.way; let n = 0; if (f?.shown && !f.state && f.lane != null) { const k = clamp((T - f.at) * 5); for (let i = 0; i < 14; i++) { const s = f.s - 7 + ((i * 2.7 + T * 15) % 37.8) * k, u = (s - f.s) / f.len, o = u > 0 ? spread(f.lanes[f.lane].side * f.d, u, this.home(f, f.lane)) : 0, a = this.C.side(s, o, 0.16, false, v1).clone(), u2 = u + 0.02, b = this.C.side(s + 0.8, u2 > 0 ? spread(f.lanes[f.lane].side * f.d, u2, this.home(f, f.lane)) : 0, 0.16, false, v2); if (s < this.s + 1.5) continue; b.sub(a).normalize(); const up = this.C.at(s, this._cq ||= {}).u; BAS.makeBasis(b, v3.crossVectors(up, b).normalize().clone(), up); m.setMatrixAt(n++, m4.compose(a, q4.setFromRotationMatrix(BAS), v3.setScalar(0.95))); } } m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; }
    // payments: held out by the posts, then in the cart, then sealed
    const P = this.pays; let best = null; for (let i = Math.max(0, this.pi - 3); i < P.length; i++) { const p = P[i]; if (p.s - this.s > 150) break; if (p.got) continue; const w = this.C.side(p.s, p.side * 2.25, 2.35, false, v2); w.y += Math.sin(T * 3 + i) * 0.07; const d = (p.s - this.s) / Math.max(5, this.v); if (d > -0.1 && d < 1.2 && !best) best = { p, d, w: w.clone() }; if (p.late) { p.a = (p.a || 0) + dt; if (p.a > 0.5) continue; } q4.setFromAxisAngle(Y1, T * 2.4 + i); c1.set(p.late ? '#7f88a8' : '#a9d4ff').multiplyScalar(1.25); set(this.gems, ng++, w, q4, 1.05, c1); }
    const pile = this.bank; pile.forEach((p, i) => { p.a = Math.min(1, (p.a || 0) + dt * 5.5); const j = i % 9, l = Math.floor(i / 9), slot = v2.set(((j % 3) - 1) * 0.42, 1.12 + l * 0.3, 0.42 + Math.floor(j / 3) * 0.24 - (l % 2) * 0.1); this.tilt.localToWorld(slot); if (p.a < 1) { const k = ease(p.a); slot.lerpVectors(p.from, slot.clone(), k); slot.y += Math.sin(k * Math.PI) * 0.8; } q4.setFromAxisAngle(Y1, i * 1.7 + T * 0.6); c1.set('#bfe0ff').multiplyScalar(1.1 + (1 - p.a) * 1.2); if (i < 27) set(this.gems, ng++, slot, q4, lerp(1.05, 0.52, p.a), c1); });
    if (this.lost) { this.lost.forEach((p, i) => { p.a += dt; if (!p.pos) p.pos = this.g.position.clone().addScaledVector(Y1, 1.6); p.vel.y -= 11 * dt; p.pos.addScaledVector(p.vel, dt); if (p.a < 1.7) { q4.setFromAxisAngle(Y1, T * 5 + i); c1.set('#9fb4d8'); set(this.gems, ng++, p.pos, q4, 0.8 * (1 - p.a / 1.9), c1); } }); if (this.lost[0]?.a > 1.8 || !this.lost.length) this.lost = null; }
    if (this.flush) { const F = this.flush; F.t += dt; let alive = false; F.list.slice(0, 24).forEach((p, i) => { const k = clamp((F.t - i * 0.035) / 0.42); if (k >= 1) return; alive = true; const from = this.tilt.localToWorld(v2.set(((i % 3) - 1) * 0.42, 1.4, 0.6)).clone(), to = v1.copy(F.p).addScaledVector(Y1, 2.2 + k * 3).addScaledVector(this.q.f, this.v * F.t); from.lerp(to, ease(k)); q4.setFromAxisAngle(Y1, T * 8 + i); c1.set('#ffdf8a').multiplyScalar(1.7); set(this.gems, ng++, from, q4, 0.8 * (1 - k * 0.6), c1); }); if (!alive) this.flush = null; }
    // the ring that closes, and the arrow of the first times
    const A = this.aim, cam = this.app.camera; A.visible = !!best && this.go && !this.cur && !this.done; if (A.visible) { const k = clamp(1 - (best.d - 0.1) / 1.0); A.position.copy(best.w); A.quaternion.copy(cam.quaternion); A.scale.setScalar(lerp(3.1, 0.78, k)); A.material.opacity = clamp(k * 1.5) * 0.95; } const w = this.tip, R = this.arrow; R.visible = !!w; if (w) { R.quaternion.copy(cam.quaternion); R.position.copy(this.g.position).addScaledVector(this.q.u, 1.5).addScaledVector(this.q.r, w * (cam.aspect < 0.95 ? 1.5 : 1.9) * (1 + 0.1 * Math.sin(T * 9))); R.scale.set(w * 0.7, 0.7, 0.7); }
    for (const [m, n] of [[this.cubes, nc], ...(this.logos ? [[this.logos, nl]] : []), [this.belts, nb], [this.pads, np], [this.cross, nx], [this.cages, nk], [this.gems, ng], [this.ropes, nr]]) { m.count = Math.min(n, m.instanceMatrix.count); m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    const O = this.hoop; if (O.visible) { O.t += dt * 3; if (O.t >= 1) O.visible = false; else { O.scale.setScalar((0.5 + ease(O.t) * 1.5) * O.big); O.material.opacity = (1 - O.t) * 0.9; } }
    if (this.thud) { this.thud = 0; this.ctx.sfx('hammer'); this.ctx.cam.shake(0.12); }
  }

  /** wind, storm, lights of the Sentries */
  dress(dt) {
    const { app } = this, sp = clamp((this.v - 12) / 18), red = app.reduced; app.post?.speed?.(red ? 0 : this.go ? sp * 0.62 + this.pump * 0.2 : 0); app.audio.wind?.(this.go ? 0.25 + sp * 0.75 : 0); this.dark = damp(this.dark, this.darkTo, 2.2, dt); lineGlow().color.setScalar(lerp(1, 0.09, this.dark)); fill.value = lerp(1, 0.34, this.dark);
    const L = this.line.towers || [], m = this.lamps; let n = 0; for (const w of L) { if (Math.abs(w.s - this.s) > 300 || n >= 24) continue; const k = w.on = damp(w.on ?? 1, this.dark > 0.5 || (this.relit && w.s > this.s + this.relit * 180) ? 0 : 1, 6, dt); m.setMatrixAt(n, m4.compose(w.p, q4.setFromAxisAngle(Y1, this.t), v3.setScalar(0.8 + 0.4 * k))); m.setColorAt(n, c1.set(k > 0.5 ? '#ffd27a' : '#3a4058').multiplyScalar(lerp(0.5, 3, k))); n++; } if (this.relit) this.relit += dt; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    // gulls that keep the cart company over the water
    if (this.gulls) { const z = this.line.zone(this.s + 20).type, K = this.gullK = damp(this.gullK, z === 'tunnel' || z === 'dark' ? 0 : 1, 1.2, dt), g = this.gulls, T = this.t; g.visible = K > 0.03; if (g.visible) { const c = C0at(this, this.s + 34 + Math.sin(T * 0.21) * 9), n0 = 13, yw = Math.PI / 2 - c.h; for (let i = 0; i < n0; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, x = 9 * Math.sin(T * 0.17 + 1) + sd * row * 2.3 + Math.sin(T * 0.7 + i * 2) * 0.7, y = 11.5 + Math.sin(T * 0.4 + i) * 0.8 + row * 0.25, zz = -row * 2.1 + Math.sin(T * 0.5 + i * 1.7) * 0.9, fl = Math.sin(T * (6.5 + (i % 3) * 0.7) + i * 1.9) * (Math.sin(T * 0.6 + i) > -0.3 ? 0.62 : 0.12); v1.copy(c.p).addScaledVector(c.r, x).addScaledVector(c.f, zz); v1.y += y; for (const w of [1, -1]) { q4.setFromAxisAngle(Y1, yw); g.setMatrixAt(i * 2 + (w > 0 ? 0 : 1), m4.compose(v1, q4, v3.set(w * 1.15 * K, 1.15 * K, 1.15 * K)).multiply(ROT.makeRotationZ(fl + 0.12))); } } g.instanceMatrix.needsUpdate = true; } }
    // the foam under a waterfall
    if (this.level && this.go) for (const F of this.line.falls || []) { if (F.s < this.s - 8 || F.s > this.s + 75 || Math.random() > dt * 30) continue; app.fx.emit(v1.copy(F.p).add(v2.set((Math.random() - 0.5) * 3.4, 0.3, (Math.random() - 0.5) * 2.4)), '#a9c4dc', { v: [(Math.random() - 0.5) * 3.4, 2 + Math.random() * 3.2, (Math.random() - 0.5) * 3.4], life: 0.7 + Math.random() * 0.5, size: 0.22 + Math.random() * 0.4, grav: -7, add: 0, k: 0.8, kind: FX.foam }); }
    // things carried by the wind go past: leaves in the gorge, spray over the sea
    if (this.go && !red && this.level && Math.random() < dt * (this.v * 0.9)) { const z = this.line.zone(this.s).type, s = this.s + 26 + Math.random() * 16, p = this.C.side(s, (Math.random() - 0.5) * 15, 0.5 + Math.random() * 7, true, v2); if (z === 'gorge' || z === 'quay') app.fx.emit(p, ['#e8893a', '#d2562c', '#f2c14e'][Math.floor(Math.random() * 3)], { v: [this.q.f.x * -3, -0.8, this.q.f.z * -3], life: 2.2, size: 0.34, grav: -0.4, kind: FX.leaf, add: 0, k: 1, spin: 4 }); else if (z === 'sea' || z === 'dark') app.fx.emit(p, '#cfe4ff', { v: [this.q.f.x * -9, 0.3, this.q.f.z * -9], life: 1, size: 0.2, kind: FX.streak, k: 0.9 }); }
  }
  /** the star whale of the archipelago jumps over the line, just above the cart */
  whale(dt) {
    const { app, C: C0 } = this, W = app.ambient?.whale; if (!W || !this.level) return;
    this.jumps ||= (() => { const out = [], seen = {}; let e = 0; for (const f of this.forks) { const a = e + 3; e = f.s + f.len; const z = this.line.zone(a + 6).type; if (f.s - a < 34) continue; seen[z] = (seen[z] || 0) + 1; if ((z === 'sea' && seen[z] === 1) || (z === 'arches' && seen[z] === 2)) out.push(a); } return out; })();
    if (!this.jump && this.go && this.jumps.length && this.s > this.jumps[0]) { this.jumps.shift(); const c = C0.at(this.s + this.v * 1.62, {}); this.jump = { t: 0, c, d: this.jumps.length % 2 ? -1 : 1, top: c.p.y + 11 }; W.visible = true; this.ctx.sfx('whoosh', { d: 1 }); }
    const J = this.jump; if (!J) return; J.t += dt / 2.9; const k = J.t, x = (k - 0.5) * 74 * J.d, y = -7 + (J.top + 7) * Math.sin(Math.PI * clamp(k)), dy = Math.PI * Math.cos(Math.PI * k) * (J.top + 7) / 74; v1.copy(J.c.p).addScaledVector(J.c.r, x); W.position.set(v1.x, y, v1.z); W.rotation.order = 'YXZ'; W.rotation.set(-Math.atan(dy), Math.atan2(J.c.r.x * J.d, J.c.r.z * J.d), Math.sin(k * 5) * 0.22);
    if (y < 3 && y > -5) for (let i = 0; i < 6; i++) app.fx.emit(v2.set(W.position.x + (Math.random() - 0.5) * 7, 0.4, W.position.z + (Math.random() - 0.5) * 7), '#e4f3ff', { v: [(Math.random() - 0.5) * 7, 5 + Math.random() * 9, (Math.random() - 0.5) * 7], life: 1.2, size: 0.9, grav: -13, kind: FX.foam, add: 0 }); else if (Math.random() < 0.6) app.fx.emit(v2.copy(W.position).add(v3.set((Math.random() - 0.5) * 4, -1.5, (Math.random() - 0.5) * 4)), '#bfe0ff', { v: [0, -2, 0], life: 1, size: 0.3, grav: -9, kind: FX.star });
    if (!J.up && k > 0.12) { J.up = 1; this.ctx.sfx('burst'); } if (k > 0.93 && !J.down) { J.down = 1; this.ctx.sfx('hammer'); this.ctx.cam.shake(0.12); } if (k >= 1) { this.jump = null; W.visible = false; }
  }
  storm(on) { this.darkTo = on ? 1 : 0; const { app } = this; if (!on) this.relit = 0.01; if (app.post) app.post.lookId = on ? 'storm' : null; app.env.stormTarget = on ? 0.95 : 0; }

  /** the last picture: the cart brakes where no lamp, post or wall stands between it and the camera, under an arch if there is one, with the setting sun behind it. Nova waves */
  parade(shot, dur) {
    const from = this.s + this.v / 2.6 + 3, f = this.forks[this.fi], end = Math.max(from, Math.min(from + 34, f && !f.state ? f.s - 14 : this.C.L - 36)), gap = this.level ? 18 : 36, posts = this.pays.map(p => [p.s, p.side]); for (let n = Math.floor(from / gap); n * gap < end + 10; n++) posts.push([n * gap, n % 2 ? 1 : -1]);
    const sun = uniforms.uSunDir.value, to = Math.atan2(sun.z, sun.x), turn = s => { const a = this.C.at(s, {}).h - to, w = Math.atan2(Math.sin(a), Math.cos(a)); return Math.sign(w || 1) * clamp(Math.abs(w), 0.55, 2.5); };
    let best = null; for (let s = from; s <= end; s++) { const a = turn(s), sd = Math.sign(a), ahead = Math.abs(a) < 1.57 ? 1 : -1, z = this.line.zone(s).type, arch = (this.line.arcs || []).some(q => (q - s) * ahead > 8 && (q - s) * ahead < 24), cost = posts.filter(p => p[1] === sd && p[0] > s - 4 && p[0] < s + 7).length * 10 + ({ tunnel: 60, gorge: 20, quay: 3 }[z] || 0) + (s - from) * 0.12 - (arch ? 7 : 0); if (!best || cost < best.cost) best = { s, a, cost }; }
    this.done = true; this.tip = 0; this.o.speed = r => clamp((best.s - r.s) * 1.1, 0, 9); this.nova.look('camera'); this.nova.emote('joy'); this.shotTo({ ...shot, a: best.a }, dur);
  }
  // ---------- the camera ----------
  /** null = back behind the cart */
  shotTo(s, dur = 1) { this.camFrom = { ...this.cam }; this.shot = s || { a: 0, d: 6.6, h: 3.15, la: 9, lh: 1.35, side: 0, fov: 0 }; this.camK = 0; this.camD = dur; if (Math.abs(this.camFrom.a - this.shot.a) > Math.PI) this.camFrom.a -= Math.sign(this.camFrom.a) * TAU; }
  film(dt, t) {
    const { app, C: C0, q } = this, cam = app.camera, A = cam.aspect, port = A < 0.95, c = this.cam, S = this.shot; if (this.camK < 1) { this.camK = Math.min(1, this.camK + dt / this.camD); const e = ease(this.camK), F = this.camFrom; for (const k in S) c[k] = lerp(F[k], S[k], e); c.fov = S.fov || F.fov; c.own = lerp(F.own ?? (F.fov ? 1 : 0), S.fov ? 1 : 0, e); } else { Object.assign(c, S); c.own = S.fov ? 1 : 0; }
    const red = app.reduced, sp = clamp((this.v - 10) / 18), w = ease(1 - Math.abs(c.a) / 0.7), d = c.d * (port ? 1.12 : 1), P = this._p ||= V(), L = this._l ||= V(), h = q.h + Math.PI - c.a; this.pump = damp(this.pump, 0, 2.4, dt);
    // from behind, the camera runs on the rails like a second cart; from the side, it turns around the first
    const b = C0.at(this.s - d, this._b ||= {}); this.offC = damp(this.offC ?? 0, this.off, 5.5, dt); v1.copy(b.p).addScaledVector(b.r, this.offC * 0.8 + this.lean * 0.9).addScaledVector(b.u, c.h); v2.copy(this.g.position); v2.x += Math.cos(h) * d; v2.z += Math.sin(h) * d; v2.y += c.h; P.lerpVectors(v2, v1, w);
    v3.subVectors(P, this.g.position); const near = v3.length(), min = Math.min(d, 5.4); if (near < min) P.copy(this.g.position).addScaledVector(v3.normalize(), min);
    this.camY = this.camY == null ? P.y : damp(this.camY, P.y, 7, dt); this.camY = clamp(this.camY, P.y - 1.5, P.y + 1.5); P.y = this.camY;
    const fk = this.forks[this.fi]; this.upK = damp(this.upK || 0, fk?.shown && !fk.state && !c.a ? 1 : 0, 3.4, dt);
    const la = port ? lerp(c.la, Math.min(c.la, 0.3), clamp(Math.abs(c.a) / 0.45)) : c.la /* a narrow screen: from the side, the cart itself is the centre */, a = C0.at(this.s + la, this._a ||= {}); L.copy(a.p).addScaledVector(a.r, this.offC * (la > 5 ? 0.85 : 1) + c.side).addScaledVector(Y1, c.lh + this.upK * (port ? 3 : A > 1.95 ? 3.7 : 3.1)); if (this.shakeK === undefined) this.shakeK = 0; const rig = app.rig; if (rig.shakeK > 0.001) { const s = rig.shakeK * (red ? 0.12 : 1), x = t * 38; v3.copy(q.r).multiplyScalar((Math.sin(x) + Math.sin(x * 1.7 + 2) * 0.5) * 0.35 * s); P.add(v3); P.y += (Math.sin(x * 1.23 + 1) + Math.sin(x * 2.1) * 0.5) * 0.35 * s; rig.shakeK *= Math.exp(-5 * dt); }
    if (!red && this.go) { P.y += Math.sin(this.s * 1.9) * 0.012 * sp; }
    this.roll = damp(this.roll, red ? 0 : (q.b * 0.54 + this.lean * 0.2 + (this.yaw || 0) * 0.16) * w, 6.5, dt); cam.up.copy(Y1); cam.position.copy(P); cam.lookAt(L);
    // whatever the bend, the cart stays in the middle part of the picture
    { v3.copy(this.g.position).sub(P).applyQuaternion(q4.copy(cam.quaternion).invert()); const an = Math.atan2(v3.x, -v3.z), lim = Math.atan(Math.tan((this.fv ?? 60) * Math.PI / 360) * A) * (port ? 0.36 : 0.5), m = clamp(an, -lim, lim); if (w > 0.01 && an !== m) cam.rotateOnWorldAxis(Y1, (m - an) * w); }
    if (Math.abs(this.roll) > 1e-4) cam.rotateZ(-this.roll);
    const base = port ? 74 : 57, run = base + (red ? 0 : sp * (port ? 9 : 14) + this.pump * 5), f = lerp(run, c.fov * (port ? 1.28 : 1), c.own ?? 0); this.fv = damp(this.fv ?? f, f, 5, dt); cam.fov = this.fv;
    cam.clearViewOffset(); cam.updateProjectionMatrix(); rig.pos.copy(P); rig.look.copy(L);
  }
}
