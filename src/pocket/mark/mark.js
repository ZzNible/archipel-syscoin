// "Imite-moi": a pearl draws a mark in the glass, the light goes out, you draw it again from memory. Five marks a day, then a mark of your own to send to somebody.
//   #m=<stroke>             somebody's mark: three tries
//   #r=<stroke>.<stroke>    their answer: your mark, and what they made of it
import { Group, Vector3 } from 'three';
import { open, calm, clamp, damp, ease, mix, out, spring } from '../base.js';
import { Glass, Ink } from '../glass.js';
import { Chains, EYE, shoes } from '../chain.js';
import { buzz, sound } from '../sound.js';
import { Ui, plain, store, streak } from '../ui.js';
import { H, W, compare, daily, even, long, pack, today, unpack, SHAPES, dress, random } from './marks.js';
import { text } from './text.js';
import { card, give, picture, ready, write as writeOn } from '../share.js';

const SW = 3, SH = 3.6, SD = 0.8, CX = 1.12, PASS = 95;
const canvas = document.getElementById('view'), S = open(canvas), ui = new Ui(text), chains = new Chains(S.U); S.scene.add(chains); ui.other = '../touche/';
const slabs = new Set(), _v = new Vector3();

/** what a hand leaves behind it: thick where it goes slowly, thin where it runs */
const inked = P => { const n = P.length, v = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)]; return Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(0.004, (b[2] || 0) - (a[2] || 0)); }), top = Math.max(...v, 0.1); return P.map((p, i) => { const k = v[i] / top, end = Math.min(1, 0.35 + Math.min(i, n - 1 - i) / 5); return [p[0], p[1], (1.32 - 0.72 * k) * end, p[2]]; }); };

/** one slab of glass on its two chains */
class Slab {
  constructor() {
    this.ink = new Ink(S.gl, SW, SH, 150); this.g = new Group(); this.glass = new Glass({ w: SW, h: SH, d: SD, ink: this.ink, env: S.env.texture, tone: [0, 0, 0, 0] }); this.u = this.glass.u; this.top = shoes(S.U, SW, SH, SD, CX, false); this.g.add(this.glass, this.top); S.scene.add(this.g);
    this.at = new Vector3(); this.y = { x: 9, v: 0 }; this.x = { x: 0, v: 0 }; this.roll = { x: 0, v: 0 }; this.yaw = { x: 0, v: 0 }; this.nod = { x: 0, v: 0 }; this.held = true; this.push = [0, 0]; this.line = [0, 0, 0, 0]; this.want = [0, 0, 0, 0]; this.hot = 0; this.tip = null; this.r = 0; this.seed = slabs.size * 1.7; this.over = null; slabs.add(this);
  }
  /** falls until its chains are tight, then rings */
  drop() { this.held = false; this.y.x = 6.4; this.y.v = -9; this.hit = false; this.roll.v = (Math.random() - 0.5) * 0.5; sound.whoosh(0.6); }
  step(dt, t) {
    const y = this.y; if (!this.held) for (let n = 4, h = dt / n; n--;) { y.v += (-30 + (y.x < 0 ? -y.x * 950 - y.v * 13 : 0)) * h; y.x += y.v * h; if (y.x < 0 && !this.hit) { this.hit = true; const k = clamp(-y.v / 14, 0.2, 1); sound.chain(k); sound.thud(k * 0.6); buzz(12); this.nod.v -= 0.5 * k; this.yaw.v += 0.7 * k * (this.seed % 2 > 1 ? 1 : -1); S.kick = k; } }
    const wind = calm ? 0 : 1; spring(this.roll, -this.push[0] * 0.010, 26, 1.6, dt); spring(this.yaw, this.push[0] * 0.060 + wind * 0.075 * Math.sin(t * 0.47 + this.seed), 30, 2.3, dt); spring(this.nod, -this.push[1] * 0.028 + wind * 0.016 * Math.sin(t * 0.61 + this.seed), 34, 2.6, dt);
    this.u.uFine.value = damp(this.u.uFine.value, this.fine ? 1 : 0, 9, dt); for (let i = 0; i < 4; i++) this.line[i] = damp(this.line[i], this.want[i], this.want[i] > this.line[i] ? 16 : 7, dt); this.u.uLine.value.set(...this.line); this.hot = damp(this.hot, this.tip ? 1 : 0, this.tip ? 20 : 6, dt); this.r = damp(this.r, this.tip ? 0.112 : 0, 12, dt); if (this.tip) this.u.uPearl.value.set(this.tip[0], this.tip[1], 0.0, 0); this.u.uPearl.value.w = this.r > 0.012 ? this.r : 0; this.u.uWarm.value = 0.25 * this.hot + 0.75 * this.line[0];
    this.g.position.set(this.at.x + this.roll.x * 2.2, this.at.y + y.x, this.at.z); this.g.rotation.set(this.nod.x, this.yaw.x, this.roll.x); this.g.visible = !this.off; this.u.uTime.value = t; this.u.uPx.value = 1 / S.scale / S.dpr;
  }
  /** the chains: up to the slab above, or out of the picture */
  ways(R) { if (this.off || !this.g.visible) return; this.g.updateMatrixWorld(true); for (const s of [-1, 1]) { const a = this.g.localToWorld(_v.set(s * CX, SH / 2 + EYE, 0)).clone(), b = this.over ? this.over.g.localToWorld(_v.set(s * CX, -SH / 2 - EYE, 0)).clone() : new Vector3(a.x * 0.985, a.y + 5.4, a.z); R.push([a.x, a.y, a.z, b.x, b.y, b.z, Math.max(0, this.y.x) * 0.10, this.seed + s]); } }
  rings() { if (!this.low) { this.g.remove(this.top); this.top.geometry.dispose(); this.top = shoes(S.U, SW, SH, SD, CX, true); this.g.add(this.top); this.low = true; } }
  dispose() { slabs.delete(this); S.scene.remove(this.g); this.ink.dispose(); this.glass.geometry.dispose(); this.glass.material.dispose(); this.top.geometry.dispose(); this.top.material.dispose(); }
}

let cur = null, over = 0; // the slab one plays on; a number that grows each time the player goes somewhere else: what was under way stops by itself
const gone = Symbol('gone'), alive = id => { if (id !== over) throw gone; };
S.on((dt, t) => { for (const s of slabs) s.step(dt, t); const R = []; for (const s of slabs) s.ways(R); chains.lay(R, t); for (const s of slabs) s.ink.flush(); const c = cur, k = c ? c.line[0] * 0.8 + c.hot * 0.5 : 0; S.U.uGlowK.value = damp(S.U.uGlowK.value, k, 8, dt); if (c) { S.U.uGlowP.value.set(c.g.position.x, c.g.position.y + 0.6, 0.3); const p = S.where(c.g.position); S.B.uGlow.value.set(p[0] / S.w * 2 - 1, 1 - p[1] / S.h * 2, 0.5, 0.045 * k); } });
/** waits s seconds, or less if the screen is touched and `skip` is true */
const wait = (s, skip) => { const id = over; return new Promise((ok, no) => { let t = 0; const end = f => { off(); skipper = null; f(); }, off = S.on(dt => { t += dt; if (id !== over) end(() => no(gone)); else if (t >= s) end(ok); }); if (skip) skipper = () => { if (t > 0.35) end(ok); }; }); };
const over_ = (s, f) => { const id = over; return new Promise((ok, no) => { let t = 0; const off = S.on(dt => { t += dt; if (id !== over) { off(); no(gone); return; } f(clamp(t / s), dt); if (t >= s) { off(); ok(); } }); }); };
let skipper = null, pen = null, last = null;

/** how much of the screen the words need under the glass */
const room = () => { const wide = innerWidth > innerHeight && innerHeight < 480, low = wide ? 14 : clamp(innerHeight * 0.285, 190, 300); document.documentElement.style.setProperty('--low', low + 'px'); return wide ? { top: 16, bottom: 16, left: innerWidth * 0.30, right: Math.min(innerWidth * 0.36, 330) + 74, sky: 0.80 } : { top: clamp(innerHeight * 0.105, 74, 104), bottom: low, left: 16, right: 16, sky: 0.715 }; };
const near = () => ({ w: SW + 0.30, h: SH + 0.62, ...room() }); S.frame(near()); let shape = near; S.sized = () => S.frame(shape());

// ---------- the pearl draws ----------
const note = y => Math.round((y / H + 1) * 6.6);
/** the pearl writes a stroke in the slab, at the pace of the hand that made it */
async function write(slab, P, { ch = 0, w = 0.032 } = {}) {
  last = P;  const Q = inked(P), n = Q.length - 1, T = P[n][2]; let from = 0, sung = null, since = 1; slab.want[ch] = 1; slab.line[ch] = 1; slab.tip = Q[0]; await wait(0.32); let i = 0;
  await over_(T, (k, dt) => { const t = k * T; while (i < n - 1 && P[i + 1][2] < t) i++; const a = P[i][2], b = P[i + 1][2], u = k >= 1 ? n : i + clamp((t - a) / Math.max(1e-4, b - a)); if (u > from) { slab.ink.add(ch, Q, w, from / n, u / n); from = u; } const f = Math.min(n - 1, Math.floor(u)), g = u - f, x = mix(P[f][0], P[f + 1][0], g), y = mix(P[f][1], P[f + 1][1], g); slab.tip = [x, y]; slab.push = [x / W, y / H]; since += dt; const m = note(y); if (m !== sung && since > 0.085) { sound.bell(m, 0.55); sung = m; since = 0; } });
  slab.push = [0, 0];
}
/** the finger draws; resolves with the stroke */
const draw = (slab, { ch = 1, w = 0.027, ok = () => true } = {}) => { const id = over; return new Promise((yes, no) => { pen = { slab, ch, w, ok, yes, P: null }; const off = S.on(() => { if (id !== over) { off(); pen = null; no(gone); } else if (!pen || pen.yes !== yes) off(); }); }); };
/** from a point of the screen to the middle of the glass, where the light is */
const point = (slab, x, y) => { const { o, d } = S.look(x, y), m = slab.g.matrixWorld.clone().invert(); o.applyMatrix4(m); d.transformDirection(m); const t = (SD / 2 - o.z) / d.z, px = o.x + d.x * t, py = o.y + d.y * t, k = SD / 2 / 1.5; return [px + d.x / Math.abs(d.z) * k, py + d.y / Math.abs(d.z) * k]; };
const inside = p => [clamp(p[0], -W, W), clamp(p[1], -H, H)];
S.touch({
  down(x, y, t) { sound.wake(); if (skipper) { skipper(); return false; } if (!pen) return false; const p = point(pen.slab, x, y); if (Math.abs(p[0]) > SW / 2 + 0.25 || Math.abs(p[1]) > SH / 2 + 0.25) return false; const q = inside(p), s = pen; s.P = [[...q, 0]]; s.t0 = s.tl = t; s.tip = q; s.wd = 0.8; s.sung = null; s.said = 0; s.slab.ink.clear(); if (s.keep) s.slab.ink.add(0, s.keep, 0.032); s.slab.want[s.ch] = 1; s.slab.line[s.ch] = 1; s.slab.tip = s.tip; s.slab.r = 0.07; buzz(5); ui.root.classList.add('p-busy'); },
  move(x, y, t) {
    const s = pen; if (!s?.P) return; const q = inside(point(s.slab, x, y)), dt = Math.max(0.001, (t - s.tl) / 1000), k = 1 - Math.exp(-dt * 48), l = s.tip, n = [l[0] + (q[0] - l[0]) * k, l[1] + (q[1] - l[1]) * k], d = Math.hypot(n[0] - l[0], n[1] - l[1]), v = d / dt; s.tl = t; s.tip = n; s.slab.tip = n; const L = s.P[s.P.length - 1], far = Math.hypot(n[0] - L[0], n[1] - L[1]); if (far < 0.014) return;
    const wd = s.wd, w1 = s.wd = wd + (clamp(1.32 - v * 0.085, 0.55, 1.3) - wd) * 0.18; s.slab.ink.seg(s.ch, L[0], L[1], n[0], n[1], s.w * wd, s.w * w1); s.P.push([...n, (t - s.t0) / 1000]); s.slab.push = [n[0] / W, n[1] / H]; sound.rub(v); const m = note(n[1]); if (m !== s.sung && t - s.said > 80) { sound.bell(m, clamp(0.25 + v * 0.05, 0.25, 0.6)); s.sung = m; s.said = t; }
  },
  up() { const s = pen; if (!s?.P) return; sound.rub(0); ui.root.classList.remove('p-busy'); s.slab.push = [0, 0]; const P = s.P; s.P = null; s.slab.tip = null; if (long(P) < 0.9 || P.length < 6) { s.slab.want[s.ch] = 0; s.slab.ink.clear(); if (s.keep) s.slab.ink.add(0, s.keep, 0.032); if (P.length > 1) ui.toast('short'); return; } pen = null; s.yes(P); },
});

// ---------- the two strokes, one on the other ----------
const pct = n => ui.lang === 'fr' ? `${n}<small>%</small>` : `${n}<small>%</small>`;
const verdict = n => ['v98', 'v95', 'v90', 'v80', 'v65', 'v40', 'v0'].find(k => n >= +k.slice(1));
async function judge(slab, mark, stroke, o = {}) {
  const r = compare(mark, stroke), n = Math.round(r.score), G = inked(even(mark, 180)), B = inked(even(stroke, 180)), m = r.move, put = k => { const s = mix(1, m.s, k); return p => [p[0] * s + m.x * k, p[1] * s + m.y * k, p[2]]; };
  ui.show({ num: '', line: '' }); slab.want[1] = 0.8; slab.fine = true; await wait(0.16); slab.want[0] = 0.9; sound.whoosh(0.35);
  await over_(calm ? 0.05 : 0.42, k => { slab.ink.clear().add(0, G, 0.026).add(1, B.map(put(ease(k))), 0.015); }); const Z = r.B.map(put(1)); sound.thud(0.25); slab.want[2] = slab.want[3] = 1; let done = 0, told = -1;
  await over_(o.fast ? 0.7 : 1.0, k => { const e = out(k); const to = Math.floor(e * r.A.length); for (; done < to; done++) if (done % 2 === 0) { const [d, j] = r.pair[done], a = r.A[done], b = Z[j], real = Math.hypot(a[0] - b[0], a[1] - b[1]); void d; if (real > 0.035) slab.ink.seg(real > 0.13 ? 3 : 2, a[0], a[1], b[0], b[1], 0.006, 0.006); } const c = Math.round(e * n); if (c !== told) { told = c; ui.number(pct(c)); if (c % 3 === 0 || k > 0.8) sound.tick(c); } });
  ui.number(pct(n)); const good = n >= PASS; ui.num.classList.toggle('good', good); ui.show({ num: pct(n), line: verdict(n), more: o.more, acts: o.acts }); buzz(good ? [14, 40, 22] : 10);
  if (good) { sound.lock(); sound.good(); slab.u.uLock.value = 1; await over_(0.7, k => { slab.u.uLockAt.value = ease(k) * 1.12; }); } else if (n < 65) sound.bad(); else { sound.bell(4, 0.5); sound.bell(n >= 90 ? 9 : 6, 0.5, 0.09); }
  return { n, r, Z };
}
const clean = slab => { slab.ink.clear(); slab.want = [0, 0, 0, 0]; slab.line = [0, 0, 0, 0]; slab.tip = null; slab.fine = false; slab.u.uLock.value = 0; slab.u.uLockAt.value = 0; ui.num.classList.remove('good'); };
/** shows the mark, puts the light out, lets the player draw */
async function round(slab, mark, o = {}) {
  ui.num.classList.remove('good'); ui.show({ num: '', line: o.line || 'look', more: o.more }); await wait(o.first ? 0.15 : 0.1); await write(slab, mark); await wait(o.first ? 0.75 : 0.5); slab.want[0] = 0; slab.tip = null; await wait(0.42); slab.ink.clear(); slab.tip = [mark[0][0], mark[0][1]]; ui.show({ num: '', line: o.first ? 'turn1' : 'turn', more: o.first ? 'turn1m' : '' });
  let P = await draw(slab); const code = o.sent ? pack(P) : ''; if (code) P = unpack(code) || P; /* what will be sent back is what is judged: both read the same number */ const res = await judge(slab, mark, P, o.after || {}); return { ...res, P, code };
}
/** the old slab goes up, a new one falls */
async function change() { const old = cur; if (old) { old.tip = null; old.held = true; const y0 = old.y.x; sound.chain(0.35); over_(0.42, k => { old.y.x = y0 + 9.5 * k * k; }).then(() => { if (old.keep) old.off = true; else old.dispose(); }, () => { }); await wait(0.16); } cur = new Slab(); cur.drop(); await wait(0.62); return cur; }

// ---------- where the player goes ----------
const go = f => { over++; pen = null; skipper = null; sound.rub(0); ui.root.classList.remove('p-busy'); f().catch(e => { if (e !== gone) throw e; }); };
const sweep = keep => { for (const s of [...slabs]) if (s !== keep) s.dispose(); }, beads = (L, i, n = 5) => ui.row(Array.from({ length: n }, (_, k) => k < L.length ? { k: L[k] >= PASS ? 'on' : 'off', t: L[k] } : { k: k === i ? 'now' : 'off' }), ui.t(n === 3 ? 'try_' : 'seen', { i: Math.min(n, i + 1) }));
let mine = null; // the last run: { d, L, marks, strokes }
async function run() {
  ui.root.classList.remove('p-end'); sweep(); cur = null; shape = near; S.frame(near()); const d = Math.max(1, today()), marks = daily(d), L = [], kept = []; for (let i = 0; i < 5; i++) { beads(L, i); S.hour([0, 0.16, 0.36, 0.56, 0.74][i]); const s = await change(); s.keep = true; kept.push(s); const r = await round(s, marks[i], { first: i === 0 && !store.get('pocket.mark.known') }); store.put('pocket.mark.known', '1'); s.res = r; L.push(r.n); beads(L, i); await wait(r.n >= PASS ? 1.5 : 1.35, true); }
  const sum = L.reduce((a, v) => a + v, 0), k = 'pocket.mark.day' + d, was = store.json(k, null), best = Math.max(sum, was?.best || 0); store.save(k, { best, first: was?.first ?? sum }); mine = { d, L, sum, best, kept }; await wall();
}
/** the five slabs of the day hang together; the sixth one says the total. Two columns, or three where there is width */
const GX = 3.55, GY = 4.55, wallShape = c => ({ w: GX * (c - 1) + SW + 0.2, h: GY * (6 / c - 1) + SH + 0.9 }), place = (all, c) => all.forEach((s, i) => { s.at.set((i % c - (c - 1) / 2) * GX, ((6 / c - 1) / 2 - Math.floor(i / c)) * GY, 0); s.over = i >= c ? all[i - c] : null; });
async function wall() {
  const { kept, d, sum, best } = mine, six = new Slab(), all = mine.all = [...kept, six], cols = innerWidth > innerHeight ? 3 : 2, row = i => Math.floor(i / cols), from = i => 13 + row(i) * 1.6; six.keep = true; cur = null; ui.show({ num: '', line: '' }); ui.row([]); ui.root.classList.add('p-end'); S.hour(0.92); shape = () => { const r = room(); return { ...wallShape(cols), ...r, bottom: r.bottom + (r.left > 16 ? 0 : 14), top: r.left > 16 ? r.top : 46 }; }; const A = { ...S.want }, B = shape(); place(all, cols);
  all.forEach((s, i) => { s.rings(); s.off = false; s.fine = false; s.held = true; s.y.x = from(i); s.y.v = 0; s.tip = null; s.want = i < 5 ? [0.92, 0.42, 0, 0] : [1, 0, 0, 0]; }); const t0 = all.map((s, i) => 0.1 + row(i) * 0.09 + (i % cols) * 0.06); digits(six, String(sum)); sound.whoosh(0.8); let rang = 0;
  await over_(1.35, k => { for (const n of ['w', 'h', 'top', 'bottom', 'left', 'right', 'sky']) S.want[n] = mix(A[n], B[n], ease(k * 1.4)); S.fit(); const t = k * 1.35; all.forEach((s, i) => { const q = clamp((t - t0[i]) / 0.72); s.y.x = from(i) * (1 - q) ** 3 - Math.sin(q * Math.PI * 2.2) * 0.10 * (1 - q); if (q > 0.55 && !(rang & 1 << i)) { rang |= 1 << i; sound.chain(0.35); s.nod.v -= 0.35; s.yaw.v += (i % 2 ? -1 : 1) * 0.5; } }); });
  const days = streak('pocket.mark.row', d); sound.good(); buzz([10, 40, 10]); ui.show({ num: '', line: title(sum), more: () => `${ui.t('done', { n: sum })} · ${best > sum ? ui.t('best', { n: best }) : ui.t('day', { d })}${days > 1 ? ` · ${ui.t('streak', { n: days })}` : ''}<br>${ui.t('truth')}`, acts: [['dare', () => go(invent), 1], ['share', poster], ['replay', () => go(run)]] }); await wait(0.5); mine.ready = ready(S, shot());
}
const title = n => ['t480', 't450', 't400', 't300', 't0'].find(k => n >= +k.slice(1));
/** numbers written with light, in one stroke each */
const DIG = { 0: [[0.5, 1], [0.12, 0.8], [0.08, 0.3], [0.42, 0], [0.86, 0.22], [0.9, 0.75], [0.5, 1]], 1: [[0.22, 0.76], [0.58, 1], [0.58, 0.5], [0.58, 0]], 2: [[0.12, 0.76], [0.42, 1], [0.84, 0.78], [0.62, 0.42], [0.1, 0.02], [0.5, 0.03], [0.92, 0.02]], 3: [[0.14, 0.88], [0.5, 1], [0.82, 0.78], [0.42, 0.54], [0.88, 0.32], [0.52, 0], [0.1, 0.12]], 4: [[0.66, 0], [0.68, 0.5], [0.66, 1], [0.1, 0.32], [0.5, 0.30], [0.94, 0.32]], 5: [[0.84, 0.99], [0.26, 0.98], [0.18, 0.56], [0.56, 0.62], [0.88, 0.32], [0.54, 0], [0.1, 0.1]], 6: [[0.76, 0.98], [0.26, 0.66], [0.12, 0.24], [0.48, 0], [0.86, 0.24], [0.54, 0.52], [0.14, 0.26]], 7: [[0.1, 0.98], [0.5, 0.98], [0.9, 0.98], [0.52, 0.48], [0.34, 0]], 8: [[0.52, 0.53], [0.18, 0.78], [0.52, 1], [0.84, 0.78], [0.5, 0.53], [0.1, 0.24], [0.5, 0], [0.9, 0.24], [0.52, 0.53]], 9: [[0.86, 0.72], [0.48, 0.48], [0.14, 0.74], [0.5, 1], [0.88, 0.74], [0.74, 0.3], [0.3, 0.02]] };
const curve = (P, m = 9) => { const O = [], q = i => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < m; k++) { const t = k / m, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); O.push([f(0), f(1)]); } O.push(P[P.length - 1]); return O; };
function digits(slab, s, y = 0.18) { const w = 0.62, gap = 0.20, h = 1.12, L = s.length * w + (s.length - 1) * gap, x0 = -L / 2; [...s].forEach((c, i) => { if (DIG[c]) slab.ink.add(0, curve(DIG[c]).map(([x, v]) => [x0 + i * (w + gap) + x * w, y - h / 2 + v * h, 1]), 0.036); }); slab.ink.add(0, [[-0.5, y - h / 2 - 0.42], [0.5, y - h / 2 - 0.42]], 0.014); slab.ink.add(0, curve(DIG[5]).map(([x, v]) => [-0.36 + x * 0.20, y - h / 2 - 0.98 + v * 0.34, 1]), 0.014); for (const k of [0, 1]) slab.ink.add(0, curve(DIG[0]).map(([x, v]) => [-0.09 + k * 0.27 + x * 0.20, y - h / 2 - 0.98 + v * 0.34, 1]), 0.014); }

/** the address of this page, as it is sent to people */
const base = () => document.querySelector('link[rel=canonical]')?.href || location.href.split(/[?#]/)[0];
async function invent() {
  ui.root.classList.remove('p-end'); S.hour(0.5);   if (location.hash) plain(); sweep(); cur = null; shape = near; S.frame(near()); ui.row([]); ui.show({ num: '', line: 'invent', more: 'never' }); const s = await change(); for (;;) {
    clean(s); ui.show({ num: '', line: 'invent', more: 'never' }); const P = await draw(s, { ch: 0, w: 0.032 }), code = pack(P), M = unpack(code); if (!M) continue; await wait(0.35); s.want[0] = 0; await wait(0.3); s.ink.clear(); await write(s, M); s.tip = null; sound.good(); let again; const next = new Promise(ok => { again = ok; });
    ui.show({ num: '', line: 'yours', acts: [['send', () => give(ui, { text: ui.t('msg_dare'), url: `${base()}#m=${code}` }), 1], ['redo', () => again()]] }); const id = over; await next; alive(id); }
}
async function dared(code) {
  ui.root.classList.remove('p-end'); S.hour(0.3);   const M = unpack(code); if (!M) { ui.toast('bad'); return run(); } sweep(); cur = null; shape = near; S.frame(near()); const L = []; let best = null; beads(L, 0, 3); ui.show({ num: '', line: 'dared', more: 'dared2' }); const s = await change(); await wait(0.9, true);
  for (let i = 0; i < 3; i++) { beads(L, i, 3); if (i) clean(s); const known = i || store.get('pocket.mark.known'), r = await round(s, M, { sent: true, first: !known, line: i ? 'again' : 'look', more: i ? ['try_', { i: i + 1 }] : '' }); store.put('pocket.mark.known', '1'); L.push(r.n); beads(L, i, 3); if (!best || r.n > best.n) best = r; if (r.n >= PASS) break; if (i < 2) await wait(1.5, true); }
  await wait(0.9); ui.show({ num: pct(best.n), line: best.n >= PASS ? 'got' : ['best3', { n: best.n }], acts: [['reply', () => give(ui, { text: ui.t('msg_reply', { n: best.n }), url: `${base()}#r=${code}.${best.code}` }), 1], ['mine', () => go(invent)]] });
}
async function answered(code) {
  ui.root.classList.remove('p-end'); S.hour(0.6);   const [a, b] = code.split('.'), M = unpack(a), P = unpack(b); if (!M || !P) { ui.toast('bad'); return run(); } sweep(); cur = null; shape = near; S.frame(near()); ui.row([]); ui.show({ num: '', line: 'answer2' }); const s = await change(); await write(s, M); s.tip = null; s.want[0] = 0.5; await wait(0.2); await write(s, P, { ch: 1, w: 0.026 }); s.tip = null; await wait(0.2); const r = await judge(s, M, P); await wait(0.8); ui.show({ num: pct(r.n), line: ['answer', { n: r.n }], acts: [['other', () => go(invent), 1], ['five', () => { plain(); go(run); }]] });
}
const shot = () => { const { all, d, L, sum } = mine, was = all.map(s => [s.at.clone(), s.over]), lay = () => { for (const s of all) s.g.position.set(s.at.x, s.at.y, s.at.z); const R = []; for (const s of all) s.ways(R); chains.lay(R, S.t); }; const back = () => { all.forEach((s, i) => { s.at.copy(was[i][0]); s.over = was[i][1]; }); lay(); };
  return { title: ui.t('_title'), big: `${ui.t(title(sum))} · ${sum}`, small: ui.t('dayof', { d }), file: `${ui.lang === 'fr' ? 'imite-moi' : 'copy-me'}-${d}`, text: ui.t('msg_day', { d, l: L.join(' · '), n: sum }), url: base(), shape: () => ({ ...wallShape(2), h: GY * 2 + SH + 0.5 }), before: () => { place(all, 2); lay(); }, after: back }; };
const poster = () => { const o = shot(); return card(S, ui, { ...o, ready: mine.ready }); };
const route = () => { const h = location.hash, m = /[#&]m=([\w-]+)/.exec(h), r = /[#&]r=([\w-]+\.[\w-]+)/.exec(h); if (!m && !r && /[#&][mr]=/.test(h)) ui.toast('bad'); /* a link that was cut on its way says so */ go(m ? () => dared(m[1]) : r ? () => answered(r[1]) : /#new/.test(h) ? invent : run); };
addEventListener('hashchange', route);

// the light is on as soon as the shaders are ready
const first = new Slab(); first.y.x = 0; first.held = true; first.step(0.016, 0); const R0 = []; first.ways(R0); chains.lay(R0, 0);
const begin = () => { S.step(0.016); first.dispose(); canvas.classList.add('on'); document.querySelector('.p-wait')?.classList.add('off'); S.start(); route(); if (globalThis.DEV || globalThis.TEST) globalThis.__p = { S, ui, go, picture, words: writeOn, Slab, shape: (n, k) => dress(SHAPES[n](random(k)), random(k + 1), { lean: 0.1 }), get cur() { return cur; }, get pen() { return pen; }, get mine() { return mine; }, last: () => last, slabs, write, daily, today, compare, pack, unpack, invent, run, poster, sound }; globalThis.READY = 1; };
S.gl.compileAsync ? S.gl.compileAsync(S.scene, S.cam).then(begin, begin) : begin();
