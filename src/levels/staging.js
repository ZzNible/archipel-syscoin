// The stage hands of a lesson: the first look at the person who welcomes us, and the few real things that carry an object or hold a corner of the picture.
import { THREE, G, Builder, xf } from '../core/kit.js';
import { ring, raw } from '../core/masonry.js';
import { noise3 } from '../core/noise.js';
import { current } from '../core/quality.js';
import { sweep } from '../core/sculpt.js';
import { Foliage } from '../core/foliage.js';
import { coil } from './set_ancre.js';

const fine = () => current().veg >= 1 ? 2 : current().veg >= 0.5 ? 1 : 0, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * The camera passes by the person who welcomes us, with the monument behind, then goes to the lesson (a board of the kit). Words do not wait for it.
 * who: the person ; yaw: from where we look at him or her ; aside: on a wide screen, how far the middle of the picture is to the right of the person.
 * When the words stand beside the picture (shot.beside), the person stands just to the right of them.
 * Returns how many seconds the lesson has before it is looked at. A gesture or a next shot that comes sooner wins.
 */
export function welcome(ctx, S, who, P, shot = {}, { yaw = 0.35, aside = 1.7, pitch = 0.05, go = 1.15, stay = 0.75 } = {}) {
  const mist = ctx.app.world?.ghost; if (mist?.visible) { mist.visible = false; ctx.offs.push(() => { mist.visible = true; }); } // the ship of mist never sails behind a lesson
  if (ctx.app.reduced || !who) { P.look({ dur: 1.9, ...shot }); return 0; }
  const port = ctx.portrait, p = who.position, h = 2.75, by = shot.beside && !port, dx = port ? 0.12 : by ? 0 : aside, at = [p.x + dx * Math.cos(yaw), h / 2 + 0.02, p.z - dx * Math.sin(yaw)], first = S.frame([{ at, w: port ? 1.9 : 1, h }], { dur: go, yaw, pitch, big: 9, soft: 0.45, fill: port ? 0.94 : 1, beside: shot.beside, ...(by && { area: () => innerHeight < 480 ? { x0: 0.48, x1: 0.70, y0: 0.02, y1: 0.98 } : { x0: 0.37, x1: 0.57, y0: 0.05, y1: 0.96 } }) }), id = ctx._id;
  ctx.wait(0.5).then(() => who.emote?.('wave')).catch(() => {}); first.then(() => ctx.wait(stay)).then(() => { if (ctx._id === id) P.look({ dur: 1.9, ...shot }); }).catch(() => {});
  return go + stay;
}

/** an old foot of turned limestone, h metres high, for a bowl whose own foot is r wide. Its top is at y = 0 */
export function pedestal(h, r) {
  const b = new Builder(17), q = fine(), pale = raw('#a79c87'), dark = raw('#6c6656'), moss = raw('#66703a'), t = Object.assign(new THREE.Color(), { pure: true }), col = (x, y, z) => { const n = noise3(x * 2.6, y * 2.6, z * 2.6), m = noise3(x * 9, y * 9 + 4, z * 9); t.copy(pale).lerp(dark, clamp(0.28 + n * 0.55 + m * 0.35 - (y + h) * 0.25)); return t.lerp(moss, clamp((0.30 - (y + h) + n * 0.45) * 2.0) * 0.55); };
  const s = Math.min(0.13, h * 0.26), H = h - s, R = r * 1.06, y = k => -H + k * H, P = [[R * 1.12, 0], [R * 1.20, 0.05], [R * 1.12, 0.13], [R * 0.90, 0.17], [R * 0.72, 0.27], [R * 0.66, 0.50], [R * 0.72, 0.70], [R * 0.96, 0.83], [R * 1.04, 0.88], [R * 1.04, 0.97], [R * 0.96, 1.0], [0.01, 1.0]].map(([a, k]) => [a, y(k)]);
  b.add(ring(P, [28, 44, 64][q]), col, null, 'stone'); b.add(G.rbox(R * 2.62, s + 0.05, R * 2.62, 0.035, q + 1), col, xf(0, -h + s / 2 - 0.02, 0, 0, 0.12), 'stone'); return b.build();
}

const clay = c => { const base = raw(c), salt = raw('#cbb7a0'), moss = raw('#5f6a38'), t = Object.assign(new THREE.Color(), { pure: true }); return (x, y, z) => { const n = noise3(x * 5, y * 5, z * 5), m = noise3(x * 14, y * 8, z * 14); return t.copy(base).multiplyScalar(0.84 + 0.28 * m).lerp(salt, clamp(n * 1.5 - 0.15) * 0.45).lerp(moss, clamp(0.10 - y + n * 0.22) * 2.2 * 0.6); }; };
/** a corner of the greenhouse: two old pots with their ferns, a trowel left on the bricks. It stands at the edge of the picture, never in front of the lesson */
export function pots() {
  const g = new THREE.Group(), b = new Builder(9), F = new Foliage(21), q = fine(), U = new THREE.Vector3(), E = new THREE.Vector3(), N = new THREE.Vector3(), O = new THREE.Vector3();
  for (const [x, z, s, c, n] of [[0, 0, 1.25, '#a5654a', 13], [-0.44, 0.40, 0.78, '#955a42', 9]]) { b.add(ring([[0.17, 0], [0.235, 0.33], [0.268, 0.335], [0.274, 0.425], [0.240, 0.43], [0.228, 0.36], [0.01, 0.36]].map(p => [p[0] * s, p[1] * s]), [16, 26, 40][q]), clay(c), xf(x, 0, z), 'plaster'); b.add(ring([[0.24 * s, 0], [0.30 * s, 0.045 * s], [0.285 * s, 0.05 * s], [0.18 * s, 0.02 * s]], [16, 26, 40][q]), clay('#8d5a45'), xf(x, 0, z), 'plaster');
    for (let j = 0; j < n; j++) { const a = j * 2.39996, up = 0.75 + 1.5 * j / n, k = Math.cos(a), t = Math.sin(a); F.card('fern', O.set(x + k * 0.04, 0.37 * s, z + t * 0.04), U.set(k, up, t).normalize(), E.set(-t, 0, k), (0.72 + 0.16 * (j % 3)) * s, { n: N.set(k * 0.3, 1, t * 0.3).normalize().clone(), bend: -0.24, color: ['#5f8038', '#4c6d30', '#78903f'][j % 3], k: 0.8 + 0.1 * (j % 4), flex: 0.012 }); } }
  b.add(sweep([[-0.10, 0.035, 0.62], [0.02, 0.05, 0.60], [0.12, 0.04, 0.585]], t => 0.020 - 0.006 * Math.abs(t - 0.4), { sides: 8, steps: 10 }), raw('#8a6540'), null, 'wood'); b.add(G.rbox(0.20, 0.012, 0.085, 0.006, 1), raw('#77797a'), xf(0.25, 0.030, 0.565, 0, 0.10, -0.06), 'metal'); g.add(b.build(), F.mesh()); return g;
}

/** a corner of the quay: a coil of hemp dropped on the boards, a cask bound with iron. side: 1 = the cask on the right, -1 = on the left */
export function ropes(side = 1) {
  const b = new Builder(12), q = fine(), oak = ['#86765f', '#7a6a55', '#91826b']; coil(b, xf(-0.10 * side, 0.012, 0.80, 0, 0.7), { R: 0.50, r: 0.040, tail: [[-0.95, 0.045, -0.30], [-0.72, 0.045, 0.14], [-0.60, 0.05, 0.02]] });
  const M = xf(0.55 * side, 0, 0, 0, 0.3), n = 15, R = y => 0.30 + 0.075 * (1 - (y / 0.46 - 1) ** 2), H = 0.92; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, g = new THREE.BoxGeometry(1, H, 0.03, 1, 8, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j) + H / 2, r = R(y) + p.getZ(j), t = a + p.getX(j) * (Math.PI * 2 / n - 0.012 / R(y)); p.setXYZ(j, Math.sin(t) * r, y + 0.006 * ((i * 7) % 3), Math.cos(t) * r); } g.computeVertexNormals(); b.add(g, raw(oak[i % 3], 0.9 + 0.05 * (i % 4)), M, 'wood'); }
  for (const y of [0.07, 0.25, 0.67, 0.85]) b.add(ring([[R(y - 0.022) + 0.017, y - 0.024], [R(y - 0.022) + 0.024, y - 0.022], [R(y + 0.022) + 0.024, y + 0.022], [R(y + 0.022) + 0.017, y + 0.024]], [18, 28, 44][q]), raw('#4a423b'), M, 'iron'); b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 28), raw('#7d6d58'), M.clone().multiply(xf(0, H - 0.05, 0)), 'wood'); return b.build();
}

/** another corner of the quay: a crate for fish, its slats grey with salt, a small coil left on it */
export function crate() {
  const b = new Builder(27), oak = ['#8b7c66', '#7d6e59', '#978872', '#84755f'], W = 0.78, D = 0.56, H = 0.50, M = xf(0, 0, 0, 0, -0.32), put = (w, h, d, x, y, z, i, a = 0) => b.add(G.rbox(w, h, d, 0.008, 1), raw(oak[i % 4], 0.92 + 0.06 * (i % 3)), M.clone().multiply(xf(x, y, z, 0, 0, a)), 'wood');
  for (let i = 0; i < 3; i++) { const y = 0.085 + i * 0.165; for (const e of [-1, 1]) { put(W, 0.142, 0.022, 0, y, e * D / 2, i + e + 1, (i - 1) * 0.004 * e); put(0.022, 0.142, D - 0.03, e * (W / 2 - 0.012), y, 0, i + e + 2); } } for (const x of [-1, 1]) for (const z of [-1, 1]) put(0.045, H, 0.045, x * (W / 2 - 0.05), H / 2, z * (D / 2 - 0.035), 1);
  for (let i = 0; i < 4; i++) put(W + 0.02, 0.022, D / 4 - 0.012, 0, H + 0.012, (i - 1.5) * D / 4, i + 1); for (const x of [-0.31, 0.31]) for (const y of [0.085, 0.25, 0.415]) b.add(new THREE.SphereGeometry(0.010, 8, 6), raw('#4a423b'), M.clone().multiply(xf(x, y, D / 2 + 0.012)), 'iron');
  coil(b, M.clone().multiply(xf(0.04, H + 0.024, 0.0, 0, 1.2)), { R: 0.22, r: 0.024 }); return b.build();
}

/** a corner of the garden: a stone taken by the moss, a smaller one, ferns between them */
export function mossy() {
  const g = new THREE.Group(), b = new Builder(14), F = new Foliage(33), q = fine(), t = Object.assign(new THREE.Color(), { pure: true }), stone = raw('#7d7a72'), dark = raw('#57554f'), moss = raw('#5f6c30'), U = new THREE.Vector3(), E = new THREE.Vector3(), N = new THREE.Vector3(), O = new THREE.Vector3();
  for (const [x, z, r, sy, k] of [[0.18, 0, 0.62, 0.72, 0], [-0.52, 0.46, 0.27, 0.62, 3]]) { const S = new THREE.SphereGeometry(r, [18, 32, 52][q], [12, 22, 34][q]), p = S.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), e = 1 + 0.20 * noise3(X * 1.7 + k, Y * 1.7, Z * 1.7) + 0.05 * noise3(X * 6, Y * 6 + k, Z * 6); p.setXYZ(i, X * e * 1.12, Y * e * sy, Z * e); } S.computeVertexNormals(); b.add(S, (X, Y, Z) => { const n = noise3(X * 2.4, Y * 2.4, Z * 2.4), m = noise3(X * 8, Y * 8, Z * 8); return t.copy(stone).lerp(dark, clamp(0.4 + m * 0.7)).lerp(moss, clamp((Y - r * 0.24 + n * 0.24) * 5)); }, xf(x, r * sy * 0.62, z), 'stone'); }
  for (const [x, z, n, s] of [[-0.22, 0.28, 9, 0.62], [0.72, 0.42, 7, 0.5]]) for (let j = 0; j < n; j++) { const a = j * 2.39996, k = Math.cos(a), w = Math.sin(a); F.card('fern', O.set(x + k * 0.03, 0.01, z + w * 0.03), U.set(k, 0.7 + 1.4 * j / n, w).normalize(), E.set(-w, 0, k), s * (0.85 + 0.12 * (j % 3)), { n: N.set(k * 0.3, 1, w * 0.3).normalize().clone(), bend: -0.24, color: ['#5c7a34', '#4b682d', '#6f8a3c'][j % 3], k: 0.85 + 0.08 * (j % 4), flex: 0.012 }); }
  g.add(b.build(), F.mesh()); return g;
}

/** a low garden table: one rough slab of grey stone on two blocks, moss in the joints. Its top is at y = 0, it is h high */
export function table(w, d, h) {
  const b = new Builder(19), q = fine(), t = Object.assign(new THREE.Color(), { pure: true }), stone = raw('#8d8a82'), dark = raw('#5e5c55'), moss = raw('#66713a'), T = Math.min(0.20, h * 0.42);
  const rough = (W, H, D, k) => { const g = G.rbox(W, H, D, 0.045, q + 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = 0.022 * noise3(x * 2.1 + k, y * 2.1, z * 2.1); p.setXYZ(i, x + Math.sign(x) * e, y, z + Math.sign(z) * (e + 0.018 * noise3(x * 5, y * 5 + k, 1))); } g.computeVertexNormals(); return g; };
  const col = (x, y, z) => { const n = noise3(x * 2.2, y * 2.2, z * 2.2), m = noise3(x * 8, y * 8, z * 8); return t.copy(stone).lerp(dark, clamp(0.28 + n * 0.5 + m * 0.35)).lerp(moss, clamp((-0.62 * h - y + n * 0.30) * 4) * 0.75); };
  b.add(rough(w, T, d, 1), col, xf(0, -T / 2, 0), 'stone'); for (const e of [-1, 1]) b.add(rough(w * 0.17, h - T + 0.04, d * 0.72, 4 + e), col, xf(e * w * 0.32, -T - (h - T) / 2, 0, 0, e * 0.05), 'stone'); return b.build();
}

/**
 * A plant stand of wrought iron, as in every old greenhouse: a ring under each bowl, one bent bar from ring to ring, two legs that go back and out so that they never touch what stands in front.
 * at: the place of each bowl (its foot), r: the width of each foot, back: how far behind the legs reach the ground, out: how far aside
 */
export function rack(at, r, { back = 1.7, out = 0.45, low = 0.02 } = {}) {
  const b = new Builder(23), q = fine(), iron = raw('#403d39'), bar = (P, w, steps = 14) => b.add(sweep(P, t => w, { sides: [5, 6, 8][q], steps: [Math.ceil(steps / 2), steps, steps * 2][q] }), iron, null, 'iron'), n = at.length - 1, u = 0.026;
  at.forEach((p, i) => { const R = r[i] * 1.12; b.add(new THREE.TorusGeometry(R, u * 0.8, [5, 6, 8][q], [18, 28, 40][q]).rotateX(Math.PI / 2), iron, xf(p.x, p.y - 0.005, p.z), 'iron'); for (let k = 0; k < 3; k++) { const a = Math.PI / 6 + k * Math.PI * 2 / 3; bar([[p.x + Math.cos(a) * R, p.y - 0.01, p.z + Math.sin(a) * R], [p.x + Math.cos(a) * R * 0.7, p.y - 0.13, p.z + Math.sin(a) * R * 0.7], [p.x, p.y - 0.20, p.z]], u * 0.7, 6); } });
  const hub = i => [at[i].x, at[i].y - 0.20, at[i].z]; for (let i = 0; i < n; i++) { const a = hub(i), c = hub(i + 1), y = Math.min(a[1], c[1]) - 0.06, z = (a[2] + c[2]) / 2 - 0.06; bar([a, [a[0] + (c[0] - a[0]) * 0.25, y + 0.03, z], [(a[0] + c[0]) / 2, y - 0.03, z], [a[0] + (c[0] - a[0]) * 0.75, y + 0.03, z], c], u, 14); }
  for (const [i, e] of [[0, -1], [n, 1]]) { const h = hub(i), X = x => h[0] + e * x, foot = low; bar([h, [X(out * 0.16), h[1] * 0.72, h[2] - back * 0.32], [X(out * 0.50), h[1] * 0.36, h[2] - back * 0.72], [X(out * 0.92), foot + 0.10, h[2] - back], [X(out + 0.10), foot + 0.025, h[2] - back], [X(out + 0.21), foot + 0.05, h[2] - back], [X(out + 0.21), foot + 0.13, h[2] - back], [X(out + 0.13), foot + 0.13, h[2] - back]], u * 1.15, 26); }
  return b.build();
}

/** the two legs of a standing panel of the garden: dark posts let into a foot across, a brass shoe under the panel. The panel is w wide, its lower edge at y = 0, the ground h lower */
export function legs(w, h) {
  const b = new Builder(31), q = fine(), oak = raw('#4a382b'), old = raw('#5d4837'); for (const e of [-1, 1]) { const x = e * w * 0.33;
    b.add(G.rbox(0.135, h + 0.10, 0.115, 0.022, q + 1), oak, xf(x, -h / 2 + 0.01, -0.01), 'wood'); b.add(G.rbox(0.165, 0.055, 0.145, 0.012, q + 1), raw('#a07c47'), xf(x, -0.055, -0.01), 'brass');
    b.add(sweep([[x, -h + 0.055, -0.60], [x, -h + 0.075, -0.42], [x, -h + 0.13, -0.12], [x, -h + 0.13, 0.12], [x, -h + 0.075, 0.42], [x, -h + 0.055, 0.60]], [0.060, 0.072, 0.095, 0.095, 0.072, 0.060], { sides: [6, 8, 12][q], steps: [8, 14, 20][q] }), old, null, 'wood'); }
  return b.build();
}
