// "Une frappe, deux mondes": the next block waits in the middle, a needle swings under it. In the blue, one strike hooks it to the chain of Syscoin; in the orange heart, the same strike gives Bitcoin a block too.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { uniforms } from '../core/env.js';
import { Finger } from '../core/stage_pieces.js';
import { once } from '../core/stage_base.js';
import { forged, piece, together, tool, turn } from '../core/stage_craft.js';
import { tier } from '../core/stage_glass.js';
import { Swing } from './forge_dial.js';
import { Sparks } from './sparks.js';

const text = {
  fr: {
    _title: 'Une frappe, deux mondes', _rule: 'Accroche un maximum de [[block|blocs]] : un seul calcul peut servir **deux chaînes**.',
    _how: 'Clic ou Espace quand l’aiguille est dans le **bleu**. Au cœur **orange** : deux blocs !', _how_touch: 'Touche l’écran quand l’aiguille est dans le **bleu**. Au cœur **orange** : deux blocs !',
    _learn: 'Un même calcul, deux [[target|cibles]] : celle de [[bitcoin|Bitcoin]] est bien plus étroite. Dans une vraie mine, seul le hasard décide, et Syscoin ajuste sa cible tous les 144 blocs. Ici, c’est tous les 8.',
    high: 'Hors de la cible : ce calcul ne compte pas.', slow: 'Attends que l’aiguille entre dans le **bleu**.', both: 'Deux chaînes !', harder: 'Cible plus étroite', easier: 'Cible plus large', aside: 'Le cœur se décale', sys: 'Syscoin', btc: 'Bitcoin',
  },
  en: {
    _title: 'One strike, two worlds', _rule: 'Hook on as many [[block|blocks]] as you can: one computation can serve **two chains**.',
    _how: 'Click or press Space when the needle is in the **blue**. **Orange** heart: two blocks!', _how_touch: 'Tap the screen when the needle is in the **blue**. **Orange** heart: two blocks!',
    _learn: 'One computation, two [[target|targets]]: [[bitcoin|Bitcoin]]’s is far narrower. In a real mine, chance alone decides, and Syscoin adjusts its target every 144 blocks. Here, it’s every 8.',
    high: 'Off target: this computation doesn’t count.', slow: 'Wait until the needle enters the **blue**.', both: 'Two chains!', harder: 'Narrower target', easier: 'Wider target', aside: 'The heart moves aside', sys: 'Syscoin', btc: 'Bitcoin',
  },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, RAD = PI / 180, quiet = p => p.catch(() => {});
/** how the game grows. SWING: how far the needle goes on each side ; PACE: seconds from one side to the other along the game ; the half width of the blue starts at START and stays between two limits ;
    HEART: share of the blue that the orange heart takes, at first and later ; ASIDE: from this second it leaves the middle ; WORTH: points of a double strike before its factor of 2.5 */
const SWING = 1.2, PACE = [[0, 1.62], [0.12, 1.45], [0.4, 1.2], [0.75, 0.98], [1, 0.77]], START = 25 * RAD, LEAST = 10.5 * RAD, MOST = 29 * RAD, HEART = [0.32, 0.22], THIN = 3.2 * RAD, ASIDE = 15, EVERY = 8, LEAN = 1.6, WORTH = 140, SIDE = 1.5;
const at = (T, k) => { let i = 1; while (i < T.length - 1 && k > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]], u = clamp((k - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * u; };

/** the picture: the block and its dial in the middle, the blue chain on the left, the orange one on the right, the hammer above. Nothing else, and one camera */
/** the head of an anvil, under the block: a horn on one side, a square heel on the other, its face polished by the work. It ends above the needle */
const anvil = () => once('fg-anvil', () => together(
  piece(forged([[-1.50, 0.004], [-1.46, 0.035, 0.045, 2, 0, 0.055], [-1.30, 0.075, 0.13, 2, 0, 0.035], [-1.08, 0.110, 0.21, 2.1, 0, 0.02], [-0.90, 0.138, 0.27, 2.4, 0, 0.004], [-0.885, 0.150, 0.40, 6, 0, 0], [-0.80, 0.158, 0.45, 9, 0, 0], [0.88, 0.158, 0.45, 9, 0, 0], [1.02, 0.150, 0.43, 8, 0, 0], [1.10, 0.120, 0.38, 6, 0, 0.026], [1.115, 0.004, 0.02, 3, 0, 0.03]], { axis: 'x', n: 44, steps: 4, dent: 0.006, seed: 3 }), 'steel', { s: 0.03, rub: (x, y) => clamp((y - 0.10) * 16) * 0.9 }),
  piece(forged([[-0.145, 0.62, 0.30, 5], [-0.30, 0.50, 0.24, 4.4], [-0.40, 0.44, 0.21, 4], [-0.402, 0.02, 0.02, 3]].reverse(), { axis: 'y', n: 36, steps: 3, dent: 0.006, seed: 8 }), 'steel', { s: 0.03 })));
/** what it stands on: a length of oak sawn by hand, held by two hoops of iron. It is made lying down, because the grain of the wood runs along x. h: from the anvil down to the ground */
const stump = h => once('fg-stump' + h.toFixed(2), () => { const n = tier() ? 36 : 18, foot = -0.396, at = k => foot - (h + foot) * k, R = k => 0.565 + 0.025 * Math.sin(k * 5 + 1) + 0.10 * k * k, L = [0.97, 0.80, 0.62, 0.44, 0.26, 0.10, 0.025];
  return together(piece(turn([[0, -h], [R(1) - 0.02, -h], ...L.map(k => [R(k), at(k)]), [0.52, foot], [0, foot]], { r: 0.02, n, bend: 1, wave: 0.045 }), 'wood', { rub: 0.12, s: 0.03 }),
    ...[0.13, 0.80].map(k => piece(turn([[R(k) - 0.02, at(k) - 0.045], [R(k) + 0.026, at(k) - 0.045], [R(k) + 0.026, at(k) + 0.045], [R(k) - 0.02, at(k) + 0.045]], { r: 0.008, n, closed: true, bend: 1 }), 'steel', { s: 0.03, rub: 0.15 }))).rotateZ(PI / 2); });
/** where the hammer fell: the glass is white hot, then orange, then it is over */
class Scar extends THREE.Mesh {
  constructor(size) { super(new THREE.PlaneGeometry(size * 1.05, size * 1.05).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, tNoise: uniforms.tNoise }, vertexShader: 'varying vec2 vP; void main(){ vP = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; uniform float uK; uniform sampler2D tNoise; void main(){ float r = length(vP), n = texture2D(tNoise, vP*0.35 + 0.2).r, a = smoothstep(1.0, 0.1, r + (n - 0.5)*0.7)*uK; vec3 c = mix(vec3(1.0, 0.26, 0.05), vec3(1.0, 0.86, 0.60), smoothstep(0.35, 0.95, a)); gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.raycast = () => {}; this.renderOrder = 3; this.set(0); }
  set(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.01; }
}
class Forge {
  constructor(g) {
    const S = this.S = stage(g), port = this.port = g.portrait, flat = this.flat = !port && innerHeight < 480; this.g = g; this.kiln = g.isle.landmark; this.spare = []; this.n = 0; this.t = 0; this.hit = 9; this.from = 1; this.tall = 2999;
    const P = this.P = S.board({ at: port ? [0, 3.7, 0.8] : [5.4, 3.05, 0.8], tall: 76, wide: 92 }), a = port ? 0.86 : flat ? 1.05 : 1.15, b = port ? 1.0 : flat ? 1.2 : 1.34;
    this.home = P([50, 65], [50, 53]); this.R = 1.88; this.dial = S.add(new Swing(this.R, SWING + 0.09, flat ? 1.35 : 1)); this.dial.position.copy(this.home); this.dial.draw(0); this.top = this.home.clone().add(V(0, SIDE / 2, 0)); this.lift = port ? 0.46 : 0.5; this.under = this.home.clone().add(V(0, -this.R - P.m(port ? 50 : 48), 0)); this.word = flat ? this.home.clone().add(V(-1.95, 2.18, 0)) : this.under; // a phone held sideways has no room for a word under the dial
    const row = (kind, size, x, w, foot, first) => { const c = S.chain({ kind, size, gap: flat ? 0.34 : 0.42, axis: 'y', count: 0, max: 2, first, at: P([x, foot / 4.8], [w, foot / 4.8]) }); c.at.y += size / 2; c.floor = c.at.y - size / 2; return c; };
    this.sys = row('sys', a, 17, 20, port ? 184 : 395, 2997); this.btc = row('btc', b, 83, 80, port ? 184 : 395, 1); for (const c of [this.sys, this.btc]) { for (let i = 0; i < 2; i++) this.seat(this.block(), c); c.shift = c.want = c._goal(); c.settle(); }
    this.bed = S.add(new THREE.Mesh(anvil(), tool())); this.bed.receiveShadow = true; this.bed.raycast = () => {}; this.bed.y = this.home.y - SIDE / 2 - 0.175; this.bed.position.copy(this.home).setY(this.bed.y); { const o = new THREE.Mesh(stump(this.bed.y + 0.02), tool()); o.rotation.z = -PI / 2; o.castShadow = o.receiveShadow = true; o.raycast = () => {}; this.bed.add(o); }
    this.sparks = new Sparks(S, { n: 46, cold: '#ff5a12', solid: 1 }); this.scar = S.add(new Scar(SIDE)); this.scar.position.copy(this.home).y += SIDE / 2 + 0.012; g.offs.push(() => { this.scar.geometry.dispose(); this.scar.material.dispose(); });
    this.ham = S.hammer({ size: port ? 0.95 : 1.12 }); this.ham.rotation.y = port ? 1.24 : 0.85; this.ham.traverse(o => { o.castShadow = false; }); /* its shadow would fall far aside, a stain without a cause */ this.ham.position.copy(this.top).add(V(port ? -0.11 : 0, this.lift, 0)); g.on(dt => this.tick(dt)); g.offs.push(() => this.dial.dispose());
  }
  /** a phone turned in the middle of a game keeps the upright picture, smaller: it stays under the clock, and the names give way to their colour */
  get turned() { return this.port && !this.g.portrait; }
  get look() { return this.turned ? { y0: 0.2, y1: 0.9 } : this.port ? { y0: 0.125, y1: 0.80 } : this.flat ? { y0: 0.14, y1: 0.97 } : { y0: 0.125, y1: 0.86 }; }
  /** a block of clear glass, new or used before */
  block() { const b = this.spare.pop() || this.S.block({ kind: 'clear', size: SIDE, pays: 0 }), i = this.n++; b.eyes?.removeFromParent(); b.eyes = null; b.u.uAxis.value.set(0, 0, 0); b.tint('clear', 1); b.clear(1).lit(0).heavy(0); b.gone = 0; b.free = false; b.fade(0); b.rotation.set(0, 0, 0); b.scale.setScalar(1); b.show(3 + i % 3, false); this.S.g.add(b); return b; }
  drop(b) { b.fade(1); this.S.g.add(b); this.spare.push(b); }
  /** takes its number, its colour and its place at the end of a chain */
  seat(b, c, fly) { c._make(b); b.free = !!fly; if (!fly) { b.tint(c.kind, 1); b.clear(0); b.scale.setScalar(c.size / SIDE); } b.number(c === this.sys ? this.S.num(b.i) : ''); return b; }
  /** the next block comes forward from the light */
  async next(wait = 0) { if (wait) await this.g.wait(wait); if (this.over) return; const b = this.cur = this.block(), a = V(0, 0.25, -4.2); b.number(this.S.num(this.tall)); b.live = false; b.fade(0.99); await this.g.tween(0.2, k => { b.position.copy(this.home).addScaledVector(a, 1 - k); b.scale.setScalar(0.72 + 0.28 * k); b.fade(0.99 * (1 - k)); if (k > 0.8) b.live = true; }, 'out'); }
  /** the hammer falls. q: 2 both chains, 1 the blue one, 0 none */
  strike(q, a) { const b = this.cur, g = this.g; this.cur = null; if (q) this.tall++; this.from = this.height; this.hit = 0; this.dial.mark(a, q); return quiet(g.wait(0.05).then(() => { b.lit(0.9); this.blaze(q); if (!q) return this.lose(b); this.kiln.blow?.(q * 0.45); const twin = q > 1 ? this.block() : null; if (twin) { twin.position.copy(this.home).z -= 0.4; twin.tint('btc', 1); twin.clear(0); } this.fly(b, this.sys, -1, twin ? 0.9 : 0.5); if (twin) this.fly(twin, this.btc, 1, 0.9); })); }
  /** steel on glass: sparks that fall, a hot mark that cools down, a breath of dust. q as in strike() */
  blaze(q) {
    const g = this.g, at = g.world(this.home.clone().add(V(0, SIDE / 2 + 0.05, 0.1))); this.heat = q ? 0.7 + q * 0.15 : 0.35;
    if (!g.app.reduced) this.sparks.throw(this.home.clone().add(V(0, SIDE / 2 + 0.06, 0.15)), q); else return;
    g.fx.burst(at, ['#d9cfc2', '#a99c8c'], 6 + q * 2, { speed: 1.9, size: 0.85, life: 0.7, grav: 0.25, up: 0.35, kind: 4, add: 0, k: 0.75, drag: 2.2 }); g._spark?.(at, q ? '#ff9f4a' : '#a8886c', 1.6 + q * 1.1); if (q) g.fx.ring(at, q > 1 ? '#ffc27a' : '#ffe3bd', { size: q > 1 ? 1.5 : 1.15, dur: 0.3, width: 0.04 });
  }
  /** leaves the middle, goes round the hammer, and comes down on the end of its chain while the chain makes room: it never passes in front of the other blocks */
  fly(b, c, s, light) {
    const g = this.g, a = this.home.clone(), old = c.blocks[0], z = c.size / SIDE, blue = c === this.sys, end = c.at.clone().addScaledVector(c.dir, c.step), m = this.port ? V(a.x + s * 0.3, a.y + 3.7, a.z + 0.6) : V(a.x + s * 1.6, a.y + 1.0, a.z + 0.6), up = end.clone().add(this.port ? V(-s * 0.7, 1.35, 0.3) : V(0, this.flat ? 1.4 : 1.9, 0.3)), curve = new THREE.CubicBezierCurve3(a.add(V(light > 0.6 ? s * (this.port ? 0.2 : 0.3) : 0, 0, blue ? 0 : -0.4)), m, up, end), still = g.app.reduced; this.seat(b, c, true); c.want = c._goal(b.i);
    quiet(g.tween(0.1, k => { old.gone = k; }, 'lin').then(() => { c.blocks.splice(c.blocks.indexOf(old), 1); this.drop(old); }));
    return quiet(g.tween(0.42, (k, t) => { curve.getPoint(k, b.position); b.position.lerp(c.place(b.i), k * k); b.scale.setScalar(1 + (z - 1) * k ** 0.35); b.rotation.z = still ? 0 : -s * (this.port ? 0.2 : 0.3) * Math.sin(PI * clamp(t * 1.4 - 0.22)); if (blue) { const q = clamp(t * 10); b.tint('sys', q); b.clear(1 - q); } b.lit(light * (1 - t)); if (!still) { const w = g.world(b.position); for (let i = 0; i < 2; i++) { w.x += (Math.random() - 0.5) * z; w.y += (Math.random() - 0.5) * z; g.fx.emit(w, blue ? (i ? '#9cc4ff' : '#5a9cff') : (i ? '#ffc98a' : '#ff9a3c'), { v: [-s * 1.2, -0.6, 0], life: 0.22 + Math.random() * 0.25, size: 0.26 + light * 0.24, grav: -3, k: 1.3 }); } } }, t => 1 - (1 - t) ** 2.2).then(() => {
      b.free = false; b.rotation.z = 0; g.sfx('drop'); this.on?.(blue ? 'sys' : 'btc'); return g.tween(0.34, k => { b.lit(0.5 * (1 - k)); c.line.pulse(1 - k); }, 'out'); }).then(() => c.line.pulse(-1)));
  }
  /** a computation that does not count: grey glass, it tilts, goes back and melts before it reaches the dial */
  lose(b) { const s = this.n % 2 ? 1 : -1; return this.g.tween(0.46, (k, t) => { const q = clamp(t * 6); b.tint('old', q); b.clear(1 - q); b.u.uDense.value = 1 + 1.5 * q; b.position.copy(this.home).add(V(s * 0.35 * k, -0.6 * k, -1.8 * k)); b.rotation.z = -s * 0.4 * k; b.fade(clamp((t - 0.45) / 0.5) * 0.99); }, t => t * t * (1.6 - 0.6 * t)).then(() => this.drop(b)); }
  tick(dt) {
    for (const c of [this.sys, this.btc]) c.shift = damp(c.shift, c.want, 18, dt); // room is made before the new block lands
    const h = this.hit += dt, f = h < 0.05 ? this.from * (1 - (h / 0.05) ** 2) : h < 0.12 ? 0 : clamp((h - 0.12) / 0.3), k = this.height = h < 0.12 ? f : 1 - (1 - f) ** 3; this.ham.position.y = this.top.y + this.lift * k; this.ham.up = k * LEAN; this.heat = damp(this.heat || 0, 0, this.heat > 0.5 ? 5 : 2.6, dt); this.scar.set(this.heat); this.bed.position.y = this.bed.y - (h < 0.05 ? 0 : 0.075 * Math.exp(-(h - 0.05) * 13) * Math.cos((h - 0.05) * 34)); this.bed.scale.setScalar(this.dial.u.uK.value);
  }
}

export const defi = {
  id: 'forge', status: 'mainnet', seconds: 70, gesture: 'tap', medals: [10000, 23000, 35000], text,
  async setup(g) {
    const F = g.F = new Forge(g), S = F.S; S.calm(); S.steps = 0; g.burst = g.ring = () => {}; g.messages({ port: 78, wide: 'low', flat: 'side' });
    const T = g.dial = { c: 0, s: START, e: 0, b: START * HEART[0], n: -SWING, v: 0 }; F.dial.set(T.n, 0, T, 0, 0, 0); g.count = { sys: 0, btc: 0 }; g.signs = [F.sys, F.btc].map(c => g.tag(V(c.at.x, c.floor, c.at.z), `${g.t(c.kind)} 0`, { cls: `num ${c.kind}`, side: 'down', line: false }));
    const write = k => g.signs[k === 'sys' ? 0 : 1].set(`${F.turned ? '' : g.t(k) + ' '}${g.count[k]}`); F.on = k => { g.count[k]++; write(k); }; let turned = F.turned; g.on(() => { if (turned !== F.turned) { turned = F.turned; write('sys'); write('btc'); } });
    quiet(F.sys.show(0.7)); quiet(F.btc.show(0.7)); F.P.look({ dur: 1.5, pitch: 0.1, fov: 22, area: { get y0() { return F.look.y0; }, get y1() { return F.look.y1; } } }); quiet(F.next()); quiet(g.wait(0.5).then(() => g.tween(0.7, k => F.dial.draw(k), 'io')));
  },
  async run(g) {
    const { F, dial: T } = g, still = g.app.reduced;
    // the draw: everything that depends on chance is decided now, so that two friends get the same game
    const side0 = g.chance(0.5) ? 1 : -1, centre = Array.from({ length: 16 }, (_, i) => (i % 2 ? 1 : -1) * side0 * g.range(0.6, 1));
    let ph = -PI / 2, P = PACE[0][1], since = 0, blocks = 0, step = 0, turn = 1, cool = 0, lock = null, apart = 0, side = -1, zone = 0, call = 0, idle = 0, shown = 0; const A = { ...T }, B = { ...T }, ang = p => Math.sin(p) * SWING;
    /** what was under the needle when the finger came down (2 heart, 1 blue, 0 nothing), and at which angle? Screens and fingers are late by a few hundredths of a second: the blue forgives a lot, the heart very little */
    const read = () => { let q = 0, a = T.n, best = 9; for (let i = 0; i <= 11; i++) { const t = 0.01 - 0.005 * i, x = ang(ph + PI / P * t), h = Math.abs(x - T.c - T.e), z = h <= T.b && t < 0.001 && t > -0.021 ? 2 : Math.abs(x - T.c) <= T.s ? 1 : 0; if (z > q || z === q && h < best) { q = z; best = h; a = x; } } return [q, a]; };
    /** the target goes softly to its new width and place. The heart always stays inside the blue */
    const move = (s, c = B.c) => { Object.assign(A, { c: T.c, s: T.s, e: T.e, b: T.b }); B.s = s; B.c = c; B.b = Math.max(THIN, s * (HEART[0] + (HEART[1] - HEART[0]) * clamp(g.elapsed / 25))); B.e = apart * (s - B.b) * 0.7; turn = 0; lock = null; };
    /** the network looks at how long the last blocks took (since = in swings of the needle), then moves the target. Returns the word to say */
    const adjust = () => { const f = clamp(since / (EVERY * 1.3), 0.8, 1.25), hard = f < 1, s = hard ? Math.max(LEAST, B.s * Math.min(f, 0.9)) : Math.min(MOST, B.s * Math.max(f, 1.1)); blocks = since = 0; step++; if (apart) apart = -apart; const word = Math.abs(s - B.s) < 0.01 ? null : hard ? 'harder' : 'easier'; move(s, g.k > 0.42 ? centre[step % 16] * 0.36 * clamp(g.k * 1.3) : 0); if (word) { g.sfx('lock'); F.dial.flash(); } return word; };
    const strike = () => {
      if (!F.cur?.live || cool > 0) return; const [q, a] = read(), at = F.word; cool = 0.12; idle = shown = 0; lock = null; g.sfx('hammer'); quiet(F.strike(q, a)); if (!still && q) g.cam.shake(q > 1 ? 0.1 : 0.05); quiet(F.next(q ? 0.1 : 0.4)); /* the last block is seen leaving before the next one comes */
      if (!q) { g.miss('high', { at }); if (g.row === 3) quiet(g.wait(0.9).then(() => g.toast('slow'))); return; }
      blocks++; let word = null; if (blocks >= EVERY) word = adjust(); else if (!apart && g.elapsed > ASIDE) { apart = side0; move(B.s); word = 'aside'; F.dial.flash(); } if (!word && q > 1 && !g.perfects) word = 'both';
      g.hit(q > 1 ? 'perfect' : 'good', { at, base: q > 1 ? WORTH : 100, word, quiet: true }); const i = Math.min(9, g.combo); quiet(g.wait(0.04).then(() => { g.sfx('ring', { pitch: i }); if (q > 1) return g.wait(0.1).then(() => g.sfx('great', { pitch: i + 2 })); }));
    };
    g.gesture(d => { if (d === 'tap') strike(); });
    const hand = F.S.add(new Finger(0.3)); hand.position.copy(F.under).y -= 0.1; hand.material.uniforms.uR.value = F.P.m(56); g.offs.push(() => hand.dispose());
    g.on((dt, t) => {
      if (!g.live || g.paused) return; cool -= dt; since += dt / P; idle += dt; const want = at(PACE, g.k) / (g.helping ? 0.6 : 1); /* three misses in a row: a slower needle, the blue lights up */ P = damp(P, want, g.helping ? 6 : 1.5, dt); ph += PI / P * dt; if (ph > PI * 4) ph -= PI * 2; const o = T.n; T.n = ang(ph); T.v = (T.n - o) / Math.max(dt, 1e-3);
      turn = Math.min(1, turn + dt / 0.6); const ez = turn * turn * (3 - 2 * turn); for (const k of ['c', 's', 'e', 'b']) T[k] = A[k] + (B[k] - A[k]) * ez; const s = Math.sign(T.v); if (s !== side) { side = s; g.sfx('tick', { pitch: s > 0 ? 0 : 2 }); }
      zone = Math.abs(T.n - T.c - T.e) < T.b ? 2 : Math.abs(T.n - T.c) < T.s ? 1 : 0; call = damp(call, g.helping ? 0.5 + 0.5 * Math.sin(t * 7) : 0, 10, dt); F.dial.set(T.n, T.v, T, zone, call, dt); if (F.cur?.live) F.cur.lit(damp(F.cur.u.uLit.value, zone * 0.16, 24, dt));
      // what a good player does now: strike when the needle passes the middle of the blue, or the middle of the heart
      if (!F.cur) { g.hint = { wait: true }; return; } let late = lock ? lock.t - g.time : 0; const a = Math.asin(clamp(B.c / SWING, -1, 1)), w = PI / P, L = []; for (const x of [a, PI - a]) for (let i = -2; i < 5; i++) L.push((x + i * 2 * PI - ph) / w);
      if (!lock || late < -0.25) lock = { t: g.time + Math.min(...L.filter(d => d > 0.4)), id: g.hits + g.misses + '.' + Math.round(g.time * 10) }; else { let b = 9; for (const d of L) if (Math.abs(d - late) < Math.abs(b - late)) b = d; if (Math.abs(b - late) < 0.25) lock.t = g.time + b; } late = lock.t - g.time;
      const hv = Math.cos(ph + w * late) * SWING * w; g.hint = { key: 'tap', in: late, heart: late + B.e / (Math.abs(hv) < 0.4 ? 0.4 * (Math.sign(hv) || 1) : hv), v: Math.max(0.4, Math.abs(hv)), id: 'hit' + lock.id };
      // a finger shows the moment to somebody who hesitates
      const ask = idle > (g.hits ? 4 : 1.9) || g.helping && idle > 1.2; shown = damp(shown, ask ? 1 : 0, ask ? 9 : 40, dt); const near = Math.min(...L.map(Math.abs)); hand.press(clamp(1.25 - near / 0.16)); hand.show(shown);
    });
    await g.until(() => !g.live); hand.show(0); F.dial.set(T.n, 0, T, 0, 0, 0);
  },
  /** the hammer rests, the dial closes: only the two chains stay, and light runs through them */
  async end(g) { const { F } = g; F.over = true; quiet(g.tween(0.45, k => F.dial.show(1 - k), 'out')); if (F.cur) { const b = F.cur; F.cur = null; quiet(g.tween(0.45, k => { b.position.copy(F.home).z -= 4 * k; b.fade(k); }, 'in').then(() => F.drop(b))); } F.S.leave(F.ham); for (const c of [F.sys, F.btc]) quiet(g.tween(0.9, (k, t) => { c.line.pulse(k); c.blocks.forEach((b, i) => b.lit(0.7 * Math.sin(PI * clamp(t * 1.6 - i * 0.35)))); }, 'lin')); g.sfx('good'); await g.wait(1.1); },
};
