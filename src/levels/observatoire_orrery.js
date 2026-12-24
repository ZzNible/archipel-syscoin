// The crown: a great brass orrery on the summit. Its arms carry the posts of the guardians; it turns under the finger and clicks into place.
import { THREE, PAL, G, Builder, xf, newMat } from '../core/kit.js';
import { clamp, damp, lerp } from '../core/noise.js';
import { cubes, glows, fuses } from './observatoire_glass.js';
import { POSTS, COL } from './observatoire_posts.js';
import { CZ } from './observatoire_console.js';

const GOLD = '#dba65a', GOLDL = '#ffd48a', GOLDD = '#a9743f', TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** where a post stands when it is `a` radians away from the front, on a wide or on a tall screen */
const wide = { rx: 5.75, rz: 3.6, y0: 1.0, y1: 3.1, s0: 1.58, s1: 0.88 }, tall = { rx: 2.34, rz: 3.7, y0: 1.42, y1: 6, s0: 1.26, s1: 0.66 }, tall7 = { ...tall, rx: 2.95, s0: 1.2, e: 0.72 }; // seven posts on a phone climb faster on both sides

function hub() {
  const b = new Builder(); b.add(G.cyl(1.7, 1.95, 0.22, 36), '#544d7e', xf(0, 0.02, 0), 'stone'); b.add(G.cyl(1.35, 1.5, 0.2, 36), '#8b83a8', xf(0, 0.22, 0), 'stone'); b.add(G.tor(1.52, 0.05, 6, 44).rotateX(Math.PI / 2), GOLD, xf(0, 0.25, 0), 'brass'); b.add(G.cyl(0.34, 0.62, 0.8, 16), '#d9cfe4', xf(0, 0.4, 0), 'stone'); b.add(G.cyl(0.46, 0.38, 0.14, 16), GOLD, xf(0, 1.16, 0), 'brass'); b.add(G.cyl(0.13, 0.17, 1.7, 12), GOLDD, xf(0, 1.26, 0), 'brass');
  const r = new Builder(); r.add(G.cyl(0.78, 0.78, 0.13, 40), GOLDD, xf(0, 0, 0), 'brass'); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; r.add(G.box(0.09, 0.13, 0.12), GOLDL, xf(Math.sin(a) * 0.82, 0.065, Math.cos(a) * 0.82, 0, a), 'brass'); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; r.add(G.cyl(0.05, 0.05, 0.06, 8), '#fff0cf', xf(Math.sin(a) * 0.55, 0.13, Math.cos(a) * 0.55), 'brass'); }
  const g = new THREE.Group(), st = b.build(), wheel = r.build(); wheel.position.y = 1.32; const w2 = wheel.clone(); w2.scale.setScalar(0.62); w2.position.y = 1.62; g.add(st, wheel, w2);
  const s = new Builder(); s.add(G.tor(0.52, 0.035, 5, 30), GOLDL, xf(), 'brass'); s.add(G.tor(0.44, 0.03, 5, 28).rotateY(1.1), GOLD, xf(), 'brass'); s.glow(G.oct(0.26), PAL.lamp, xf(), 1.7); const orb = s.build(); orb.position.y = 3.25; g.add(orb); return { g, wheel, w2, orb };
}

/** a short line at the bottom of the screen: the gesture expected right now. cue.say(key | null) */
export function cueLine(ctx, { portrait = ctx.portrait, low = innerHeight < 480, bottom = portrait ? '9%' : low ? '5px' : '3.6%' } = {}) {
  const e = document.createElement('div'); e.style.cssText = `position:absolute;left:50%;bottom:${bottom};transform:translateX(-50%);width:max-content;max-width:92vw;text-align:center;pointer-events:none;font:700 ${low ? 15 : portrait ? 17 : 18}px/1.25 var(--body);color:#fff;background:#14174ad9;border:1px solid #ffffff40;border-radius:14px;padding:${low ? '5px 13px' : '8px 16px'};transition:opacity .18s;opacity:0`; ctx.ui.el.append(e); ctx.offs.push(() => e.remove()); let cur = null;
  return { e, say(key, on = true) { if (key !== cur) { cur = key; if (key) e.innerHTML = ctx.t(key).replace(/\*\*(.+?)\*\*/g, '<b style="color:#ffd98f">$1</b>'); } e.style.opacity = key && on ? 1 : 0; }, hide() { e.style.opacity = 0; }, remove() { e.remove(); } };
}

/**
 * crown(ctx, ['pali', 'forge', ...]) builds the posts around the hub.
 * K.play(true) gives the hand to the player: drag, swipe, arrows, tap on a post; the post in front takes the other gestures.
 */
export function crown(ctx, ids, { portrait = ctx.portrait, story = false, bare = false, place: spot = null } = {}) {
  const root = new THREE.Group(); root.position.set(0, 0, CZ); ctx.root.add(root); const N = ids.length, step = TAU / N, S = spot || (portrait ? N > 5 ? tall7 : tall : wide);
  const K = { root, S, story, N, step, a: 0, v: 0, at: 0, posts: [], hand: false, drag: null, lock: null, lift: 1, on: { settle() {}, turn() {}, refuse() {} }, cubes: cubes(44), glows: glows(ctx.app, 72), fuse: fuses(N), hub: hub() }; root.add(K.cubes, K.glows, K.fuse); if (!bare) root.add(K.hub.g);
  { const M = ctx.app.noMirror; if (M) { M.push(root); ctx.offs.push(() => { const i = M.indexOf(root); if (i >= 0) M.splice(i, 1); }); } } // the sea never sees the crown
  for (const id of ids) { const P = POSTS[id](ctx, K); K.posts.push(P); K[id] = P; } const lampG = K.glows.take({ y: 3.25, c: PAL.lamp, s: story ? 3.4 : 2.4, k: story ? 0.5 : 0.3, on: !bare });
  const arms = new THREE.InstancedMesh(G.box(0.17, 0.15, 1), newMat(GOLDD, { kind: 'brass' }), N); arms.frustumCulled = false; arms.castShadow = true; arms.raycast = () => {}; root.add(arms); const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6).rotateX(Math.PI / 2), newMat(GOLDL, { kind: 'brass' }), N); rods.frustumCulled = false; rods.raycast = () => {}; root.add(rods); if (bare) arms.visible = rods.visible = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z1 = V3(0, 0, 1), A = V3(), B = V3(), D = V3(), sc = V3(1, 1, 1), span = (im, i, p0, p1) => { D.subVectors(p1, p0); const L = D.length(); m4.compose(A.addVectors(p0, p1).multiplyScalar(0.5), q.setFromUnitVectors(z1, D.divideScalar(L)), sc.set(1, 1, L)); im.setMatrixAt(i, m4); };
  /** angle of a post seen from the front */
  K.angle = i => wrap(i * step - K.a); K.index = () => ((Math.round(K.at / step) % N) + N) % N; K.front = () => K.posts[K.index()]; K.settled = () => !K.drag && Math.abs(K.at - K.a) < 0.07 && Math.abs(K.v) < 1.1;
  /** turn by n places (+1 brings the post on the right in front) */
  K.turn = n => { if (N < 2) return; K.at += n * step; ctx.sfx('whoosh'); K.on.turn(K.index()); };
  /** shortest way to a post */
  K.go = i => { const j = typeof i === 'string' ? ids.indexOf(i) : i, d = wrap(j * step - K.at); if (Math.abs(d) < 0.01) return false; K.at += d; ctx.sfx('whoosh'); K.on.turn(j); return true; };
  K.set = i => { const j = typeof i === 'string' ? ids.indexOf(i) : i; K.a = K.at = j * step; K.v = 0; place(0); };
  const place = () => { K.posts.forEach((P, i) => { const a = K.angle(i), c = (Math.cos(a) + 1) / 2, h = Math.pow(1 - c, S.e || 1.15); P.s = lerp(S.s0, S.s1, h); P.g.position.set(Math.sin(a) * S.rx, lerp(S.y0, S.y1, h) * K.lift, Math.cos(a) * S.rz); P.g.scale.setScalar(P.s); P.far = Math.abs(a); }); };
  let tick0 = 0, was = true;
  ctx.on((dt, t) => {
    if (!root.visible) return; const d = Math.min(dt, 1 / 30); if (!K.drag) { K.v += ((K.at - K.a) * 150 - K.v * 19.5) * d; K.a += K.v * d; } const n = Math.floor(K.a / (step / 4)); if (n !== tick0) { tick0 = n; if (Math.abs(K.v) > 0.6 || K.drag) ctx.sfx('tick', { pitch: -5 }); } place();
    const ok = K.settled(); if (ok && !was) { ctx.sfx('drop'); ctx.cam.shake(0.05); K.on.settle(K.front()); } was = ok; const f = ok ? K.front() : null; K.hub.wheel.rotation.y = -K.a * 2; K.hub.w2.rotation.y = K.a * 3.2; K.hub.orb.rotation.y = t * 0.6; K.hub.orb.position.y = 3.25 + Math.sin(t * 1.3) * 0.05; lampG.k = (story ? 0.45 : 0.24) + 0.06 * Math.sin(t * 5);
    K.posts.forEach((P, i) => { P.tick(dt, t, P === f); if (P.who) { P.who.rotation.y = damp(P.who.rotation.y, 0.45 - K.angle(i) * 0.15, 6, dt); } A.copy(P.g.position); A.y -= 0.42 * P.s; span(arms, i, V3(0, 1.3, 0), A.clone()); B.copy(P.g.position); B.y -= 0.1; span(rods, i, V3(0, 2.6, 0), B.clone().multiplyScalar(0.9).setY(lerp(2.6, B.y, 0.9))); K.fuse.put(i, B.copy(P.g.position).setY(P.g.position.y + 0.035), P.s, COL[P.id], P.ready || P.active ? P.fuse : 0, P.dark ? 0.1 : P.ready || P.active ? 1 : 0.28); });
    arms.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = true; K.fuse.flush(); K.cubes.flush(); K.glows.flush(); if (K.held && !K.held.pointer && !down()) release();
  });
  // ---------- hands ----------
  const I = ctx.app.input, dom = I.dom, down = () => I.keys.has('Space') || I.keys.has('Enter') || I.keys.has('NumpadEnter') || !!I.padPrev?.[0] || !!K.held?.soft, may = () => K.hand && !ctx.dead && !ctx.paused && (ctx.live ?? true);
  const press = (P, by) => { if (P.kind === 'hold') { K.held = { P, ...by }; P.press(); } else P.press(); }, release = () => { const h = K.held; K.held = null; h?.P.release(); };
  /** pixels for one place of the crown, near the front */
  const reach = () => { const v = V3(0, 1, S.rz).add(root.position), w = V3(S.rx * Math.sin(step), 1, S.rz).add(root.position); for (const p of [v, w]) { ctx.stage.localToWorld(p); p.project(ctx.app.camera); } return Math.max(90, Math.abs(w.x - v.x) * innerWidth / 2); };
  const xy = P => { const v = P.at(0, 0.9, 0); ctx.stage.localToWorld(v); v.project(ctx.app.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
  let s = null; const pd = e => { if (!e.isPrimary || I.active || !may()) return; const P = K.settled() ? K.front() : null; s = { x: e.clientX, y: e.clientY, x0: e.clientX, t: ctx.time, a: K.a, vx: 0, lt: performance.now(), mode: 'turn' }; if (P?.active) { if (P.kind === 'choice') s.mode = 'choice'; else { press(P, { pointer: true }); s = P.kind === 'hold' ? { mode: 'hold' } : null; } } else { s.px = reach(); } };
  const pm = e => { if (!s || !e.isPrimary) return; if (s.mode === 'choice') { const dx = e.clientX - s.x; if (Math.abs(dx) > Math.min(56, innerWidth * 0.1)) { const P = K.front(); s = null; if (P.active && may()) P.choose(Math.sign(dx)); } return; } if (s.mode !== 'turn' || N < 2) return; const dx = e.clientX - s.x; if (!K.drag && Math.abs(dx) > 9) K.drag = s; if (!K.drag) return; const now = performance.now(), dtm = Math.max(4, now - s.lt); s.vx = lerp(s.vx, (e.clientX - s.x0) / dtm, 0.5); s.x0 = e.clientX; s.lt = now; K.a = s.a - clamp(dx / s.px, -2, 2) * step; K.v = 0; };
  const pu = () => { if (!s) return; const q = s; s = null; if (q.mode === 'hold') return release(); if (q.mode === 'choice') { const P = K.front(); if (P.active && may()) P.choose(q.x < innerWidth / 2 ? -1 : 1); return; } if (K.drag) { K.drag = null; const stale = performance.now() - q.lt > 120, v = stale ? 0 : -q.vx / q.px * step * 1000, base = Math.round(q.a / step), n = Math.round((K.a + v * 0.16) / step), flick = Math.abs(q.vx) > 0.35 && !stale; K.at = step * (n === base && flick ? base - Math.sign(q.vx) : n); K.v = clamp(v, -9, 9); if (Math.round(q.a / step) !== Math.round(K.at / step)) { ctx.sfx('whoosh'); K.on.turn(K.index()); } return; }
    if (!may()) return; let best = -1, bd = innerWidth * (portrait ? 0.24 : 0.13); K.posts.forEach((P, i) => { const [x, y] = xy(P), d = Math.hypot(x - q.x, (y - q.y) * 0.7); if (d < bd) { bd = d; best = i; } }); if (best >= 0 && best !== K.index()) K.go(best); else if (best >= 0) K.on.refuse(K.front()); };
  dom.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); ctx.offs.push(() => { dom.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); });
  const MAP = { ' ': 'tap', Enter: 'tap', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'tap', ArrowDown: 'tap', a: 'left', q: 'left', d: 'right' };
  /** keyboard and gamepad: true when the key was used */
  K.key = k => { const m = MAP[k.length === 1 ? k.toLowerCase() : k]; if (!m || !may()) return false; const P = K.settled() ? K.front() : null, n = m === 'left' ? -1 : 1; if (P?.active) { if (P.kind === 'choice') { if (m !== 'tap') P.choose(n); return true; } if (m === 'tap') { if (K.held) release(); else press(P, { soft: !(I.keys.has('Space') || I.keys.has('Enter')) && k !== ' ' && k !== 'Enter' }); return true; } K.on.refuse(P); return true; } if (m !== 'tap') K.turn(n); else if (P) K.on.refuse(P); return true; };
  K.play = v => { K.hand = v; if (!v) { s = null; K.drag = null; if (K.held) release(); } };
  place(); return K;
}
