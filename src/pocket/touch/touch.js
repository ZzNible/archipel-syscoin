// "Une seule touche": chains of glass blocks sway in the evening; one touch, and the glass comes down in a wave. Five boards a day.
//   #t=<day and five touches>    what somebody did: the page plays their touches again to know their score
import { Vector3 } from 'three';
import { open, calm, clamp, damp, ease, mix, out, spring } from '../base.js';
import { Chains } from '../chain.js';
import { camera, card, filmKind, give, picture, ready, screen, write } from '../share.js';
import { buzz, sound } from '../sound.js';
import { Ui, plain, store, streak } from '../ui.js';
import { GAP, GROW, LEVELS, LIFE, SHRINK, STAY, at, best, daily, pack, play, unpack } from './board.js';
import { Blocks, Debris, Flashes, GLASS, Rings } from './blocks.js';
import { text } from './text.js';

const canvas = document.getElementById('view'), S = open(canvas), ui = new Ui(text), U = S.U, blocks = new Blocks(U), debris = new Debris(U), flashes = new Flashes(U), rings = new Rings(U), chains = new Chains(U, 460); S.scene.add(chains, rings, blocks, debris, flashes); ui.other = '../marque/';
const FIRST = Date.UTC(2027, 0, 1), today = () => { const d = new Date(); return Math.max(1, Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - FIRST) / 864e5) + 1); };
const FLASH = [[0.35, 0.62, 1], [0.62, 0.48, 1], [1, 0.55, 0.22], [0.35, 0.85, 1]], hash = n => { const v = Math.sin(n * 127.1 + 3.3) * 43758.5453; return v - Math.floor(v); };

const deep = c => (c % 2 ? -0.62 : 0.62) * (calm ? 0.6 : 1);
/** one board as it is shown. The rules say where everything is; here it gets weight, light and sound */
class Board {
  constructor(D, id) { this.D = D; this.id = id; this.clock = 0; this.y = { x: 0, v: 0 }; this.run = null; this.next = 0; this.n = 0; this.crack = new Float32Array(D.L.length); this.heat = new Float32Array(D.L.length); this.ring = 0; this.speed = 1; this.live = []; this.kick = { x: 0, v: 0 }; this.dress(); }
  dress() { const { D } = this; D.L.forEach(b => blocks.look(b.id, (b.c + D.seed) % GLASS.length, b.big, hash(D.seed + b.id * 3.7) * 90)); blocks.count = D.L.length; rings.count = D.C.length; }
  /** hangs in the sky, then falls until the chains are tight */
  drop() { this.y.x = 15; this.y.v = -6; this.held = false; this.hit = false; sound.whoosh(0.7); }
  lift() { this.up = 0.01; sound.chain(0.4); }
  fire(k, t0) { this.clock = t0; this.run = play(this.D, k, t0); this.next = 0; this.n = 0; this.crack.fill(0); this.live = []; this.told = false; }
  reset() { this.run = null; this.next = 0; this.n = 0; this.crack.fill(0); this.heat.fill(0); this.live = []; this.dress(); }
  pos(b, t = this.clock) { const p = at(this.D, b, t, this.run ? this.run.held[b.id] : -1); return [p[0] - this.D.w / 2, this.D.h / 2 - p[1] + this.y.x]; }
  gone(b) { return this.run && this.run.gone[b.id] >= 0 && this.clock >= this.run.gone[b.id]; }
  step(dt) {
    const { D, y } = this; if (this.up) { this.up += dt; y.x += dt * 34 * this.up; } else if (!this.held) for (let n = 4, h = dt / n; n--;) { y.v += (-34 + (y.x < 0 ? -y.x * 1100 - y.v * 15 : 0)) * h; y.x += y.v * h; if (y.x < 0 && !this.hit) { this.hit = true; sound.chain(1); sound.thud(0.8); buzz(14); S.kick = 1; } }
    const R = this.run; if (R) { const last = R.end - this.clock, slow = last < 9 && last > -7 ? 0.24 : this.clock - R.log[0][0] < 5 ? 0.22 : 0.82; this.speed = damp(this.speed, slow, 14, dt); } else this.speed = 1;
    this.way = pick && !R ? this.clock > 8100 ? -1 : this.clock < 60 ? 1 : this.way || 1 : 1; /* somebody who waits more than two minutes: the chains go back the way they came, a link does not count further */ this.clock += dt * 60 * this.speed * this.way * (this.y.x > 3 && !R ? 0 : 1); if (R) while (this.next < R.log.length && R.log[this.next][0] <= this.clock) this.event(R.log[this.next++]);
    const roll = [], P = D.L.map(b => this.pos(b)); D.L.forEach((b, i) => { const a = b.i ? P[i - 1] : [P[i][0] - D.C[b.c].a * 0.02, P[i][1] + GAP], c = P[i][0] - a[0], d = a[1] - P[i][1]; roll[i] = Math.atan2(c, Math.max(0.2, d)) * 0.8; const cr = this.crack[i], heat = this.heat[i] = damp(this.heat[i], 0, 3.2, dt), shake = cr > 0 && R ? cr * 0.012 * Math.exp(-Math.max(0, this.clock - this.shook) / 50) : 0, wob = Math.sin(S.t * 0.8 + i * 1.7); if (cr > 0) this.crack[i] = Math.min(1, cr + dt * 9); blocks.set(i, P[i][0] + Math.sin(S.t * 71 + i) * shake, P[i][1] + Math.cos(S.t * 83 + i) * shake, deep(b.c), this.gone(b) ? 0 : b.s * 2, roll[i] + Math.sin(S.t * 64 + i) * shake * 1.5, 0.34 * wob * (calm ? 0 : 1) + (hash(i + D.seed) - 0.5) * 0.5, 0.06 * Math.cos(S.t * 0.6 + i)); blocks.state(i, this.crack[i], heat); });
    // the chains, from above the picture to the last block; what has lost its hold keeps a few links
    const W = [], e = S.look(innerWidth / 2, -30), sky = z => Math.max(D.h / 2 + 3.6, e.o.y + e.d.y * (z - e.o.z) / e.d.z), tops = [sky(0.62), sky(-0.62)]; for (const c of D.C) for (let j = 0; j < c.n; j++) { const i = c.from + j, b = D.L[i], p = P[i], z0 = deep(b.c), g = this.gone(b), s = Math.sin(roll[i]), k = Math.cos(roll[i]), top = [p[0] - s * b.s * 0.98, p[1] + k * b.s * 0.98]; if (!g) { if (!j) W.push([top[0], top[1], z0, top[0] * 0.985, Math.max(tops[z0 > 0 ? 0 : 1], top[1] + 0.5), z0, 0, i]); else { const a = D.L[i - 1], q = P[i - 1], held = !this.gone(a), z = Math.sin(roll[i - 1]), w = Math.cos(roll[i - 1]); if (held) W.push([top[0], top[1], z0, q[0] + z * a.s * 0.98, q[1] - w * a.s * 0.98, z0, 0, i]); else W.push([top[0], top[1], z0, top[0] - s * 0.3 + 0.1 * Math.sin(S.t * 9 + i), top[1] + 0.34, z0 + 0.06, 0, i]); } } const nb = D.L[i + 1]; if (!g && j + 1 < c.n && this.gone(nb)) { const low = [p[0] + s * b.s * 0.98, p[1] - k * b.s * 0.98], sw = 0.22 * Math.sin(S.t * 5 + i) * Math.exp(-(this.clock - R.gone[nb.id]) / 60); W.push([low[0], low[1], z0, low[0] + sw, low[1] - 0.46, z0, 0, i + 50]); } }
    chains.lay(W, S.t);
    D.C.forEach((c, i) => { const b = D.L[c.from + c.lock - 1], p = P[b.id]; rings.put(i, p[0], p[1], deep(b.c), b.s * 1.62, roll[b.id] + 0.10 * Math.sin(S.t * 0.9 + i), 1.22 + 0.10 * Math.sin(S.t * 0.7 + i * 2)); }); this.ring = damp(this.ring, 0, 4, dt); rings.material.uniforms.uHit.value = this.ring;
    flashes.begin(); let gl = 0, gx = 0, gy = 0; for (const f of this.live) { const a = this.clock - f.t; if (a > LIFE) continue; const r = D.r * (a < GROW ? out(a / GROW) : a < GROW + STAY ? 1 : 1 - (a - GROW - STAY) / SHRINK), k = Math.exp(-a / 15) * 1.25 + 0.16 * clamp(1 - a / LIFE); flashes.put(f.x, f.y, f.z + 0.3, Math.max(0.05, r), k, f.c); gl += k; gx += f.x * k; gy += f.y * k; } if (this.aim && !R) { const p = P[this.aim.id]; flashes.put(p[0], p[1], deep(this.aim.c) + 0.8, this.aim.s * 2.4 + 0.08 * Math.sin(S.t * 6), 0.5, [1, 1, 1]); } flashes.end(); if (gl > 0.01) U.uGlowP.value.set(gx / gl, gy / gl, 1.2); U.uGlowK.value = Math.min(1.4, gl * 0.5);
  }
  event([t, i, kind]) {
    const b = this.D.L[i], [x, y] = this.pos(b, t); if (kind === 'crack') { this.crack[i] = 0.05; this.shook = t; this.heat[i] = 0.5; if (!this.mute) { sound.crack(0.5); buzz(4); } return; }
    this.n++; this.live.push({ x, y, z: deep(b.c), t, c: FLASH[(b.c + this.D.seed) % GLASS.length] }); debris.burst(x, y, deep(b.c), b.s * 2, (b.c + this.D.seed) % GLASS.length); S.kick = Math.min(1, (S.kick || 0) + (b.big ? 0.5 : 0.28)); if (!this.mute) { sound.smash(b.big ? 1 : 0.65); sound.bell(Math.min(17, this.n - 1), 0.62); buzz(b.big ? 12 : 7); } this.onbreak?.(this.n);
  }
}

let B = null, over = 0; const gone = Symbol('gone'); S.on(dt => { debris.now.value += dt * (B?.run && !B.told ? clamp(B.speed / 0.82, 0.25, 1) : 1); B?.step(dt); });
const wait = (s, skip) => { const id = over; return new Promise((ok, no) => { let t = 0; const end = f => { off(); skipper = null; f(); }, off = S.on(dt => { t += dt; if (id !== over) end(() => no(gone)); else if (t >= s) end(ok); }); if (skip) skipper = () => { if (t > 0.3) end(ok); }; }); }, until = f => { const id = over; return new Promise((ok, no) => { const off = S.on(() => { if (id !== over) { off(); no(gone); } else if (f()) { off(); ok(); } }); }); };
let skipper = null, pick = null;

const room = () => { const wide = innerWidth > innerHeight && innerHeight < 480, low = wide ? 10 : clamp(innerHeight * 0.205, 132, 210); document.documentElement.style.setProperty('--low', low + 'px'); return wide ? { top: 10, bottom: 10, left: innerWidth * 0.28, right: Math.min(innerWidth * 0.36, 330) + 74, sky: 0.86 } : { top: clamp(innerHeight * 0.09, 66, 92), bottom: low, left: 10, right: 10, sky: 0.80 }; };
let shape = () => ({ w: 5.2, h: 9, ...room() }); S.sized = () => S.frame(shape()); S.frame(shape());
/** the picture goes gently to another frame */
const toFrame = (f, s) => { shape = f; const A = { ...S.want }, Z = f(); let t = 0; const id = over, off = S.on(dt => { t += dt; const k = ease(t / s); for (const n of ['w', 'h', 'top', 'bottom', 'left', 'right', 'sky']) S.want[n] = mix(A[n] ?? 16, Z[n] ?? 16, k); S.fit(); if (t >= s || id !== over) off(); }); };

S.touch({
  down(x, y) {
    sound.wake(); if (skipper) { skipper(); return false; } if (!pick || !B || B.run) return false; const { o, d } = S.look(x, y); let b = null, m = 0.42; for (const l of B.D.L) { const p = B.pos(l), z = deep(l.c), t = (z + l.s - o.z) / d.z, e = Math.max(Math.abs(p[0] - o.x - d.x * t), Math.abs(p[1] - o.y - d.y * t)) - l.s, f = e < 0 ? -1 - z : e; if (f < m) { m = f; b = l; } } /* under the finger, the one in front wins */ if (!b) return false;
    B.aim = null; hit(b); return false;
  },
});
/** the one touch: the block breaks, or its lock holds it */
const hit = b => { if (b.safe) { B.ring = 1; B.heat[b.id] = 0.25; sound.lock(); buzz([8, 30, 8]); return ui.show({ ...ui._o, line: 'safe', more: '' }); } const f = pick; pick = null; f([b.id, Math.floor(B.clock / 2) * 2 /* a link keeps every other step: the touch is played as the link will play it */]); };
/** without a finger: the arrows light a block and go from one to the other, Space or Enter touches it */
addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ' ': [0, 0], Enter: [0, 0] }[e.key]; if (!d || ui.card || ui.shut || e.repeat && !d[0] && !d[1] || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('button,a')) return;
  e.preventDefault(); sound.wake(); if (skipper) return skipper(); if (!pick || !B || B.run) return; const { L, C } = B.D, a = B.aim; if (a && !d[0] && !d[1]) return hit(a); const c = a ? clamp(a.c + d[0], 0, C.length - 1) : 0, i = a ? a.i + d[1] : C[0].lock; B.aim = L[C[c].from + clamp(i, 0, C[c].n - 1)];
});

const num = (n, m) => `${n}<small>/ ${m}</small>`, words = (p, k) => { const q = p >= 1 ? 'v100' : p >= 0.9 ? 'v90' : p >= 0.7 ? 'v70' : p >= 0.45 ? 'v45' : 'v0'; return q === 'v90' ? [q, { k }] : q; };
const go = f => { over++; pick = null; skipper = null; S.aim2 = null; f().catch(e => { if (e !== gone) throw e; }); };
const beads = (L, i) => ui.row(LEVELS.map((_, k) => k < L.length ? { k: L[k][0] === L[k][1] ? 'on' : 'off', t: L[k][0] } : { k: k === i ? 'now' : 'off' }), ui.t('seen', { i: Math.min(5, i + 1) }));
/** looks for the best touch while the player plays, a few milliseconds at a time */
const seek = D => { if (D.top) return; D.top = { n: 0 }; const g = best(D); const off = S.on(() => { const t = performance.now(); do { const r = g.next(); if (r.value) D.top = r.value; if (r.done) { D.top = { ...r.value, sure: true }; off(); return; } } while (performance.now() - t < 2.5); }); };
let mine = null;
async function run(them) {
  ui.root.classList.remove('p-end'); const day = them?.day ?? today(), L = [], T = [], base_ = them ? them.T.map(([k, t], i) => { const D = daily(day, i); return D.L[k] && !D.L[k].safe ? play(D, k, t).n : 0; }) : null, all = LEVELS.map((_, i) => i); let last = null;
  if (them) { const n = base_.reduce((a, v) => a + v, 0); them.n = n; them.m = all.reduce((a, i) => a + daily(day, i).free, 0); }
  for (const i of all) {
    const D = daily(day, i); if (B) { B.lift(); await wait(0.42); } S.hour([0, 0.18, 0.4, 0.6, 0.78][i]); beads(L, i); B = last = new Board(D, i); B.drop(); toFrame(() => ({ w: D.w, h: D.h, ...room() }), i ? 0.5 : 0.01); const known = store.get('pocket.touch.known'); ui.show(i === 0 && them ? { num: '', line: ['dared', { n: them.n, m: them.m }], more: 'dared2' } : { num: '', line: i === 0 ? 'go' : i === 1 && !known ? 'big' : 'when', more: i === 0 && !known ? 'go2' : '' }); seek(D); setTimeout(() => { if (i < 4) daily(day, i + 1); }, 900); await wait(0.75);
    const [k, t] = await new Promise((ok, no) => { pick = ok; const id = over, off = S.on(() => { if (id !== over) { off(); no(gone); } else if (pick !== ok) off(); }); }); store.put('pocket.touch.known', '1'); T.push([k, t]); ui.show({ num: num(0, D.free), line: '' }); B.onbreak = n => ui.number(num(n, D.free)); B.fire(k, t); const R = B.run; await until(() => B.clock > R.end + 26); B.told = true; L.push([R.n, D.free]); beads(L, i); const left = D.free - R.n;
    if (R.alive.length && left <= 3) { ui.show({ num: num(R.n, D.free), line: 'holds' }); B.shook = B.clock; sound.crack(0.3); await wait(0.9); } ui.num.classList.toggle('good', !left); ui.show({ num: num(R.n, D.free), line: words(R.n / D.free, left), more: () => [them ? ui.t('them', { n: base_[i] }) : '', left && D.top.n > R.n ? ui.t('best', { n: D.top.n }) : left ? D.top.sure ? ui.t('perfect') : '' : ''].filter(Boolean).join(' · ') }); if (!left) { sound.good(); buzz([14, 40, 22]); } await wait(1.9, true); ui.num.classList.remove('good');
  }
  const n = L.reduce((a, v) => a + v[0], 0), m = L.reduce((a, v) => a + v[1], 0), key = 'pocket.touch.day' + day, was = store.json(key, null), top = Math.max(n, was?.best || 0); store.save(key, { best: top, first: was?.first ?? n }); mine = { day, L, T, n, m, top, them }; void last; await finish();
}
const title = p => ['t95', 't80', 't65', 't45', 't0'].find(k => p * 100 >= +k.slice(1)), base = () => document.querySelector('link[rel=canonical]')?.href || location.href.split(/[?#]/)[0];
/** the end: the best board of the player falls again and again, more slowly, behind the total */
async function finish(again) {
  const { day, L, T, n, m, top, them } = mine; let i = 0, v = -1; L.forEach(([a, b], k) => { const q = a / b + k * 0.03; if (q > v) { v = q; i = k; } }); const D = daily(day, i); if (B) { B.lift(); await wait(0.42); } S.hour(0.92); ui.row([]); ui.root.classList.add('p-end'); B = new Board(D, i); B.mute = true; B.drop(); toFrame(() => { const r = room(), wide = r.left > 16; return { w: D.w, h: D.h, ...r, top: wide ? 10 : 24, bottom: wide ? 10 : r.bottom + 86, sky: wide ? 0.86 : 0.72 }; }, 0.6); if (!again) sound.good();
  const row = day === today() ? streak('pocket.touch.row', day) : 0 /* the boards of another day, sent by somebody, do not count */, o = them && { n, o: them.n }; ui.show({ num: '', line: o ? [n > them.n ? 'won' : n === them.n ? 'tie' : them.n - n <= 6 ? 'lost' : 'lost2', o] : title(n / m), more: () => `${ui.t('done', { n, m })} · ${top > n ? ui.t('record', { n: top }) : ui.t('day', { d: day })}${row > 1 ? ` · ${ui.t('streak', { n: row })}` : ''}<br>${ui.t('truth')}`, acts: [['dare', () => give(ui, { text: ui.t('msg_dare', { n, m }), url: `${base()}#t=${pack(day, T)}` }), 1], ['share', poster], ...(filmKind() ? [['film', () => go(() => film().catch(e => { if (e === gone) throw e; return finish(true); /* this phone could not make it */ }))]] : []), ['replay', () => go(() => { plain(); return run(); })]] });
  await wait(0.9); const [k, t] = T[i]; for (let loop = 0; ; loop++) { B.reset(); B.clock = t - 40; await until(() => B.clock >= t); B.fire(k, t); const R = B.run, peak = wave(R); if (!mine.ready) { await until(() => B.clock >= peak); mine.ready = ready(S, shot()); } await until(() => B.clock > R.end + 70); B.lift(); await wait(0.45); B = new Board(D, i); B.mute = true; B.drop(); await wait(1.0); }
}
/** the best wave of the player as a film: upright, a few seconds, with its sound */
async function film() {
  const { day, L, T, n, m } = mine; let i = 0, v = -1; L.forEach(([a, b], k) => { const q = a / b + k * 0.03; if (q > v) { v = q; i = k; } }); const D = daily(day, i), [k, t] = T[i]; ui.show({ num: '', line: '' }); B.lift(); await wait(0.4); B = new Board(D, i); B.y.x = 0; B.clock = t - 75; B.held = true; debris.now.value += 9;
  // what the film keeps of the screen: 9 by 16, in the middle
  const cut = () => { const w = Math.min(innerWidth, innerHeight * 9 / 16), h = w * 16 / 9; return { w: D.w, h: D.h, left: (innerWidth - w) / 2 + w * 0.04, right: (innerWidth - w) / 2 + w * 0.04, top: (innerHeight - h) / 2 + h * 0.115, bottom: (innerHeight - h) / 2 + h * 0.15, sky: 0.80 }; }; toFrame(cut, 0.01); ui.root.classList.add('p-film'); ui.line.hidden = false; ui.line.textContent = ui.t('rolling'); await wait(0.1);
  let c = 0; const name = ui.t('_title'), day_ = ui.t('dayof', { d: day }), words = (x, s, w, h) => { const g = x.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, '#040a1ed8'); g.addColorStop(1, '#040a1e00'); x.fillStyle = g; x.fillRect(0, 0, w, 190); write(x, name, 92, 50, { weight: 700, at: w / 2 }); write(x, `${c}`, h - 92, 104, { weight: 700, at: w / 2 - 34, align: 'right' }); write(x, `/ ${D.free}`, h - 92, 44, { weight: 600, at: w / 2 - 14, align: 'left', color: '#ffffffd0' }); write(x, day_, h - 38, 25, { weight: 500, at: w / 2, color: '#ffffffc0' }); }; let cam = null;
  try { cam = camera(S, sound, words); await until(() => B.clock >= t); B.onbreak = q => { c = q; }; B.fire(k, t); const R = B.run; await until(() => B.clock > R.end + 95); mine.film = await cam.stop(); } finally { cam?.drop(); ui.root.classList.remove('p-film'); }
  ui.show({ num: '', line: '' }); screen(ui, mine.film, `${ui.lang === 'fr' ? 'une-seule-touche' : 'one-touch'}-${day}`, `${ui.t('msg_day', { d: day, l: L.map(v => v[0]).join(' · '), n, m })} ${base()}`, () => go(() => finish(true))); if (globalThis.DEV) globalThis.__film = mine.film;
}
/** the moment when most of the glass is in the air */
const wave = R => { const A = R.log.filter(e => e[2] === 'break').map(e => e[0]); let b = A[0], m = 0; for (const t of A) { const c = A.filter(x => x <= t && x > t - 34).length; if (c >= m) { m = c; b = t; } } return b + 5; };
const shot = () => { const { day, L, n, m } = mine, { w, h } = B.D; return { title: ui.t('_title'), big: `${ui.t(title(n / m))} · ${n}/${m}`, small: ui.t('dayof', { d: day }), shape: () => ({ w, h }), file: `${ui.lang === 'fr' ? 'une-seule-touche' : 'one-touch'}-${day}`, text: ui.t('msg_day', { d: day, l: L.map(v => v[0]).join(' · '), n, m }), url: base() }; };
const poster = () => card(S, ui, { ...shot(), ready: mine.ready });
const route = () => { const h = /[#&]t=([\w-]+)/.exec(location.hash), u = h && unpack(h[1]), v = u?.T.length === 5 ? u : null; if (/[#&]t=/.test(location.hash) && !v) ui.toast('bad'); /* a link that was cut on its way says so */ go(() => run(v)); }; addEventListener('hashchange', route);

// the light is on as soon as the shaders are ready
const D0 = daily(today(), 0); { const b = new Board(D0, 0); b.held = true; b.step(0.016); debris.burst(0, 0, 0, 1, 0); flashes.begin(); flashes.put(0, 0, 0, 1, 0.001, [0, 0, 0]); flashes.end(); } S.frame({ w: D0.w, h: D0.h, ...room() });
const begin = () => { S.step(0.016); canvas.classList.add('on'); document.querySelector('.p-wait')?.classList.add('off'); debris.now.value = 9; S.start(); route(); if (globalThis.DEV || globalThis.TEST) globalThis.__p = { S, ui, go, picture, write, Board, film: (day, L, T) => { const n = L.reduce((a, v) => a + v[0], 0), m = L.reduce((a, v) => a + v[1], 0); mine = { day, L, T, n, m, top: n }; go(film); }, set B(b) { B = b; }, get B() { return B; }, get pick() { return pick; }, get mine() { return mine; }, daily, play, today, poster, sound, Vector3 }; globalThis.READY = 1; };
S.gl.compileAsync ? S.gl.compileAsync(S.scene, S.cam).then(begin, begin) : begin(); void spring;
