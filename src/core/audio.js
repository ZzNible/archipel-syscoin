// Everything you hear is synthesised here: no audio file. Instruments are computed once into short buffers, then played like samples.
const SCALE = { ionian: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10] };
/* One piece per place, all built on the same four notes (5 1' 2' 3'), so the archipelago sounds like one country.
   Melodies are written in steps of the scale, one sign per quaver: 1-7, ' an octave up, , an octave down, - holds, . is silence.
   form: which part plays over each pass of the eight bars (l lead, d double, a arpeggio, p percussion, s strings under the lead) */
export const PIECE = {
  sea: { vol: 0.78, root: 62, scale: 'ionian', q: 0.236, m: 6, ch: '1365 4125 1321 4651 6436 4125', lead: 'flute', dbl: 'glock', arp: ['harp', '0 1 2 3 2 1', 0.5], bass: '0..2..', perc: { shaker: 'x.xx.x', taiko: 'x.....' }, form: ['las', 'lasp', 'lasp', 'ldasp', 'lasp', 'ap'],
    mel: "5--1'-2' 3'--2'-1' 6--1'-6 5----- 4-56-1' 5--3-1 2-34-6 5----. 5--1'-2' 3'--5'-3' 2'--1'-6 1'--5-- 4-61'-2' 3'-2'1'-6 5-67-2' 1'----. 6--6-7 1'--2'-3' 7--5-7 6----- 4--4-6 5--1'-3' 2'-1'7-6 7----." },
  title: { root: 62, scale: 'ionian', q: 0.33, m: 6, ch: '1365 4125 1321 4651', lead: 'flute', dbl: 'glock', arp: ['harp', '0 1 2 3 2 1', 0.42], bass: '0.....', perc: {}, form: ['as', 'las', 'as', 'ldas'], mel: "5--1'-2' 3'--2'-1' 6--1'-6 5----- 4-56-1' 5--3-1 2-34-6 5----. 5--1'-2' 3'--5'-3' 2'--1'-6 1'--5-- 4-61'-2' 3'-2'1'-6 5-67-2' 1'----." },
  forge: { root: 57, scale: 'dorian', q: 0.29, m: 8, ch: '1174 1751', lead: 'reed', dbl: 'harp', arp: ['marimba', '0 2 1 2 3 2 1 2', 0.62], bass: '0..0..2.', perc: { taiko: 'x..x..x.', wood: '..x...x.', anvil: '....x...' }, form: ['a', 'ap', 'lap', 'ldap', 'ap', 'lasp'],
    mel: "5-1'-2'3'-- 2'-1'-6-5- 4-5-7-4- 6-----54 5-1'-2'3'-- 4'-3'-2'-7- 5-7-2'-7- 1'-------" },
  phares: { root: 64, scale: 'ionian', q: 0.4, m: 8, ch: '4156 4125', lead: 'glock', dbl: 'flute', arp: ['harp', '0 . 2 . 1 . 3 .', 0.46], bass: '0.......', perc: {}, form: ['as', 'las', 'ls', 'ldas'],
    mel: "3'---2'-1'- 5------- 2'---1'-7- 1'-----6- 6---1'-4'- 3'---1'--- 2'---4'-3'- 2'-------" },
  ancre: { root: 58, scale: 'ionian', q: 0.32, m: 6, ch: '1564 1345', lead: 'reed', dbl: 'harp', arp: ['harp', '0 2 3 1 3 2', 0.44], bass: '0..2..', perc: { taiko: 'x.....' }, form: ['as', 'las', 'as', 'ldasp'],
    mel: "5--1'-2' 2'--7-5 1'--3'-1' 6----- 5--1'-2' 3'--5'-3' 4'-3'2'-1' 2'-----" },
  fourches: { root: 57, scale: 'aeolian', q: 0.26, m: 8, ch: '1637 1465', lead: 'flute', dbl: 'marimba', arp: ['harp', '0 1 2 1 3 1 2 1', 0.5], bass: '0...2...', perc: { shaker: 'x.x.x.xx', wood: '...x..x.' }, form: ['a', 'la', 'lap', 'ap', 'ldasp'], talk: true,
    mel: "1'-2'3'-2'1'- 6---.... 5-67-65- 2'---.... 1'-2'3'-5'3'- 4'---3'2'1'- 6-1'-3'-1'- 7---5---" },
  jumeaux: { root: 55, scale: 'ionian', q: 0.27, m: 8, ch: '1415 6425', lead: 'kalimba', dbl: 'harp', twin: true, arp: ['marimba', '0 . 2 1 . 2 3 .', 0.5], bass: '0..2.0..', perc: { shaker: '..x...x.', wood: 'x..x....' }, form: ['a', 'la', 'ldap', 'ap', 'ldasp'],
    mel: "1'-3'-2'-1'- 6-1'-5--- 3'-5'-4'-3'- 2'-3'-2'--- 1'-6-1'-3'- 4'-3'-1'--- 2'-4'-3'-2'- 7---5---" },
  genesis: { root: 65, scale: 'lydian', q: 0.33, m: 6, ch: '1215 6245', lead: 'box', dbl: 'flute', arp: ['harp', '0 2 3 1 2 3', 0.42], bass: '0.....', perc: { drip: '....x.' }, form: ['a', 'la', 'las', 'as', 'ldas'],
    mel: "3'-2'-5- 4'-3'-2'- 3'-1'-5- 7----- 6-1'-3'- 2'-4'-3'- 1'-7-6- 5-----" },
  pali: { root: 62, scale: 'ionian', q: 0.34, m: 8, ch: '1645 1625', lead: 'harp', dbl: 'flute', arp: ['kalimba', '0 . 1 . 3 . 2 .', 0.4], bass: '0...2...', perc: { wood: '......x.' }, form: ['as', 'la', 'las', 'as', 'ldas'],
    mel: "5-61'--65 3------- 5-61'--2'3' 2'------- 3'-5'3'-2'1'- 6---1'--- 5-61'-2'1'6 5-------" },
  observatoire: { root: 62, scale: 'ionian', q: 0.42, m: 8, ch: '1563 4125', lead: 'flute', dbl: 'glock', arp: ['harp', '0 1 2 3 2 3 1 2', 0.42], bass: '0.......', perc: { taiko: 'x.......' }, form: ['s', 'as', 'las', 'ldas'],
    mel: "5---1'-2'- 3'-----2'- 1'---6-1'- 5------- 4-5-6-1'- 3'---1'--- 2'-1'-7-6- 7---5---" },
  /* tension: the same key gone dark, a heart that beats, very few notes */
  storm: { scale: 'aeolian', q: 0.36, m: 8, ch: '1164 1645', lead: 'reed', dbl: 'glock', arp: ['marimba', '0 . . 0 . . 1 .', 0.5], bass: '0.......', perc: { taiko: 'x.x.....' }, form: ['as', 'aps', 'laps'], low: true, mel: "1'--------------- 6------- 5------- 1'------- 3'---2'--- 4'------- 2'-------" },
};
/** voices of the typing: pitch, spread, colour of the vowel */
const VOICE = { nova: [76, 5, 1500, 'sine'], ferro: [50, 4, 620, 'triangle'], vega: [67, 5, 1100, 'sine'], maren: [62, 4, 900, 'triangle'], orso: [48, 4, 560, 'triangle'], ida: [71, 6, 1300, 'sine'], noe: [66, 6, 1150, 'triangle'], zelie: [69, 7, 1400, 'sine'], hana: [73, 4, 1350, 'sine'], astra: [64, 3, 1000, 'sine'], ship: [55, 2, 700, 'sine'] };
const SR = 32000, hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), split = s => s.match(/[1-7][',]*|[-.]/g) || [];
/** partials that ring and die: [ratio, level, seconds] */
const modes = (f, L, sec, click = 0) => { const n = Math.floor(sec * SR), d = new Float32Array(n); for (const [r, a, t] of L) { const w = 2 * Math.PI * f * r / SR; if (f * r > SR * 0.46) continue; const k = Math.exp(-6.9 / (t * SR)); let e = a; for (let i = 0; i < n && e > 1e-5; i++) { d[i] += Math.sin(w * i) * e; e *= k; } } let l = 0; for (let i = 0; i < SR * 0.006 && click; i++) { l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] += l * click * (1 - i / (SR * 0.006)); } for (let i = 0; i < 40; i++) d[i] *= i / 40; return d; };
const INST = {
  /** plucked string: a burst of noise that goes round a loop and softens */
  harp: n => { const f = hz(n), len = Math.floor(SR * 2.6), d = new Float32Array(len), P = SR / f - 0.5, N = Math.floor(P), fr = P - N, ap = (1 - fr) / (1 + fr), B = new Float32Array(N); let l = 0, x1 = 0, y1 = 0, z = 0; for (let i = 0; i < N; i++) { l += ((Math.random() * 2 - 1) - l) * 0.6; B[i] = l; } const pk = Math.floor(N * 0.22); for (let i = N - 1; i >= pk; i--) B[i] -= B[i - pk] * 0.8; const g = 10 ** (-3 / (f * (n > 72 ? 1.5 : 2.3))); for (let i = 0, p = 0; i < len; i++) { const v = B[p]; const u = (v + x1) * 0.5 * g, y = ap * u + z - ap * y1; z = u; y1 = y; x1 = v; B[p] = y; d[i] = v; p = (p + 1) % N; } let pkv = 0; for (const v of d) pkv = Math.max(pkv, Math.abs(v)); for (let i = 0; i < len; i++) d[i] *= 0.9 / pkv * Math.min(1, (len - i) / 4000) * Math.min(1, i / 24); return d; },
  marimba: n => modes(hz(n), [[1, 0.8, 0.75], [3.93, 0.2, 0.16], [9.2, 0.07, 0.05]], 0.9, 0.5),
  kalimba: n => modes(hz(n), [[1, 0.75, 1.5], [2, 0.08, 0.6], [5.42, 0.16, 0.18], [8.2, 0.05, 0.07]], 1.6, 0.35),
  glock: n => modes(hz(n), [[1, 0.62, 2.2], [2.76, 0.2, 0.9], [5.4, 0.09, 0.35], [8.93, 0.04, 0.14]], 2.3, 0.12),
  box: n => modes(hz(n), [[1, 0.6, 1.6], [2.01, 0.16, 0.9], [4.18, 0.14, 0.4], [6.27, 0.08, 0.2], [9.1, 0.04, 0.08]], 1.8, 0.2),
  bass: n => modes(hz(n), [[1, 0.6, 1.5], [2, 0.42, 1], [3, 0.24, 0.6], [4.01, 0.12, 0.35], [5.02, 0.07, 0.2]], 1.5, 0.22),
  anvil: n => modes(hz(n), [[1, 0.34, 1.1], [1.58, 0.28, 0.9], [2.24, 0.2, 0.8], [2.92, 0.17, 0.55], [4.16, 0.12, 0.3], [5.43, 0.08, 0.18]], 1.4, 0.5),
  wood: n => modes(hz(n), [[1, 0.7, 0.13], [2.57, 0.34, 0.07], [4.7, 0.12, 0.03]], 0.2, 0.4),
  drip: n => { const len = SR * 0.24, d = new Float32Array(len); let ph = 0; for (let i = 0; i < len; i++) { const t = i / SR; ph += 2 * Math.PI * hz(n) * (1 + t * 3.2) / SR; d[i] = Math.sin(ph) * Math.exp(-t * 26) * Math.min(1, i / 60) * 0.7; } return d; },
  taiko: () => { const len = SR * 0.8, d = new Float32Array(len); let ph = 0, l = 0; for (let i = 0; i < len; i++) { const t = i / SR; ph += 2 * Math.PI * (62 + 78 * Math.exp(-t * 26)) / SR; l += ((Math.random() * 2 - 1) - l) * 0.2; d[i] = Math.sin(ph) * Math.exp(-t * 6.4) * 0.85 + l * Math.exp(-t * 55) * 0.5; } for (let i = 0; i < 30; i++) d[i] *= i / 30; return d; },
  shaker: () => { const len = SR * 0.1, d = new Float32Array(len); let a = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1, t = i / len; d[i] = (w - a) * 0.32 * Math.min(1, t * 7) * (1 - t) ** 2; a = w; } return d; },
};
const FIXED = { taiko: 1, shaker: 1 }, NONE = () => {};

export class AudioKit {
  constructor() { this.on = true; this.ctx = null; this.mood = 0; this.place = 'sea'; this.night = 0; this.vol = { music: 0.8, fx: 0.9 }; this.bank = {}; this.said = {}; this.busy = 0; this.rnd = Math.random; }
  /** safe to call at any time: a browser that refuses sound must never stop the game */
  start() {
    if (this.ctx) { this.wake(); return; } if (this.broken) return;
    try { this.open(); } catch (e) { this.broken = true; this.ctx = null; clearInterval(this.timer); console.info('no sound', e?.message); }
  }
  wake() { if (this.ctx && this.ctx.state !== 'running') try { this.ctx.resume()?.catch?.(NONE); } catch { /* closed by the browser */ } }
  sleep() { if (this.ctx?.state === 'running') try { this.ctx.suspend()?.catch?.(NONE); } catch { /* closed by the browser */ } }
  /** offline: a context to render into (used by tools/audio.mjs), instead of the speakers */
  open(offline = null) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!offline && !AC) { this.broken = true; return; }
    const c = this.ctx = offline || new AC({ latencyHint: 'balanced' }), G = (v, ...to) => { const g = c.createGain(); g.gain.value = v; to.forEach(t => g.connect(t)); return g; }; this.G = G; this.offline = !!offline;
    // master: rumble filter, limiter, then a soft ceiling that nothing can cross
    const top = c.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1), a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22)); } top.curve = curve; top.connect(c.destination);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(top); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 34; hp.connect(lim); this.master = G(this.on ? 1 : 0, hp);
    // a room: bright first echoes, then a tail that gets darker as it dies
    const len = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < len; i++) { const t = i / len, a = 0.55 * (1 - t) ** 1.5 + 0.03; l += ((Math.random() * 2 - 1) - l) * a; d[i] = l * Math.exp(-5.2 * t) * Math.min(1, i / 900) * (1.2 / Math.sqrt(a)); } for (const ms of [11, 19, 29, 43, 61]) d[Math.floor((ms + k * 3.7) / 1000 * c.sampleRate)] += 1.6 / (1 + ms / 20); }
    this.rev = c.createConvolver(); this.rev.normalize = true; this.rev.buffer = ir; const rh = c.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 180; this.revM = G(0.9); this.rev.connect(rh); rh.connect(this.revM);
    this.music = G(0, this.master); const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 2200; air.gain.value = 6; air.connect(this.music); this.duckG = G(1, air); this.revM.connect(this.duckG); this.fx = G(0, this.master); const fr = c.createConvolver(); fr.buffer = ir; fr.connect(G(0.5, this.fx)); this.fxs = G(0.32, fr); this.fxs.connect(this.fx); this.fxd = G(1, this.fx); this.fxd.connect(G(0.22, fr)); this.volume('music', this.vol.music, true); this.volume('fx', this.vol.fx, true);
    this.tone_ = c.createBiquadFilter(); this.tone_.type = 'lowpass'; this.tone_.frequency.value = 1500; this.tone_.Q.value = 0.3; this.padOut = G(1); this.tone_.connect(this.padOut); // the strings share one filter that breathes
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; lfo.connect(G(420, this.tone_.frequency)); lfo.start();
    const W = h => c.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h])); this.wave = { string: W([1, 0.55, 0.34, 0.2, 0.13, 0.09, 0.06, 0.04]), flute: W([1, 0.2, 0.1, 0.025, 0.012]), reed: W([1, 0.06, 0.42, 0.05, 0.2, 0.03, 0.09, 0.02, 0.04]) };
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0, a = 0, b = 0, e = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; a = 0.997 * a + 0.03 * w; b = 0.96 * b + 0.09 * w; e = 0.55 * e + 0.2 * w; nd[i] = (a + b + e) * 0.75; } // pink enough
    // sea (two swells that never meet), wind, and the air rushing past the boat
    const bed = (type, f, q, g, pan, rate = 1) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = rate; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = G(g); s.connect(b); b.connect(a); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; a.connect(p); p.connect(this.fx); } else a.connect(this.fx); s.start(0, pan > 0 ? 1.3 : 0); return { f: b.frequency, g: a.gain }; };
    this.sea = [bed('lowpass', 520, 0.2, 0.05, -0.45, 0.9), bed('lowpass', 760, 0.2, 0.04, 0.5, 1.1)]; this.sea.forEach((b, i) => { const o = c.createOscillator(); o.frequency.value = [0.083, 0.061][i]; o.connect(G(0.026, b.g)); o.connect(G(160, b.f)); o.start(); });
    this.windBed = bed('bandpass', 700, 0.7, 0, 0.1); this.rush = bed('highpass', 2400, 0.3, 0, -0.1, 1.3); this.fire = bed('lowpass', 190, 0.5, 0, 0, 0.7);
    this.next = c.currentTime + 0.25; this.track(); if (!offline) this.timer = setInterval(() => this.fill(c.currentTime + 1.3), 200);
  }
  live() { return this.ctx && (this.offline || this.ctx.state === 'running'); }
  setOn(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 1 : 0, this.ctx.currentTime, 0.12); }
  /** 'music' | 'fx' (effects and ambience), 0..1 */
  volume(k, v, now) { this.vol[k] = v; const g = this.ctx && this[k]?.gain; if (!g) return; const x = clamp(v) ** 1.7 * (k === 'music' ? 1.25 : 1.15); if (now) g.value = x; else g.setTargetAtTime(x, this.ctx.currentTime, 0.05); }
  /** the music steps back while someone speaks */
  duck(v) { if (this.ctx && v !== this._dk) { this._dk = v; this.duckG.gain.setTargetAtTime(v ? 0.5 : 1, this.ctx.currentTime, v ? 0.12 : 0.6); } }
  /** speed of the air, 0..1; cheap enough to be called at every frame */
  wind(k) { if (!this.ctx) return; const t = this.ctx.currentTime; if (Math.abs(k - (this._wk ?? -1)) < 0.015 || t - (this._wt || -1) < 0.07) return; this._wk = k; this._wt = t; this.windBed.g.setTargetAtTime(k * 0.15, t, 0.35); this.windBed.f.setTargetAtTime(380 + k * 760, t, 0.4); this.rush.g.setTargetAtTime(Math.max(0, k - 0.45) * 0.1, t, 0.25); }
  /** 0 = on an island (calm), 1 = tension, 2 = in flight (merry) */
  setMood(m) { this.mood = m; this.track(); }
  /** where the player is ('sea' or an island) and how dark it is, 0..1 */
  scene(place, night = this.night) { this.place = PIECE[place] ? place : 'sea'; this.night = clamp(night); this.track(); }
  /** changes the piece when the place or the mood asks for another one: the old one fades out under the new one */
  track() {
    const c = this.ctx; if (!c) return; const id = this.mood === 2 ? 'sea' : this.place === 'sea' ? 'title' : this.place, key = id + (this.mood === 1 ? '!' : ''); this.fire.g.setTargetAtTime(this.place === 'forge' && this.mood !== 2 ? 0.16 : 0, c.currentTime, 1); if (key === this.key) return;
    const t = c.currentTime, first = !this.deck, O = this.deck; if (O) { O.g.gain.cancelScheduledValues(t); O.g.gain.setTargetAtTime(0, t, 0.45); O.s.gain.setTargetAtTime(0, t, 0.5); if (!this.offline) setTimeout(() => { O.g.disconnect(); O.s.disconnect(); }, 4200); }
    this.key = key; const P = this.mood === 1 ? { ...PIECE.storm, root: PIECE[id].root } : PIECE[id]; this.P = P; P.bars ||= P.mel.split(' ').flatMap(s => { const L = split(s), out = []; for (let i = 0; i < L.length; i += P.m) out.push(L.slice(i, i + P.m)); return out; }); P.chs ||= [...P.ch.replace(/ /g, '')].map(Number);
    const g = this.G(0, this.duckG), s = this.G(0, this.rev); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(P.vol ?? 1, t + (first ? 0.05 : 1.2)); s.gain.setValueAtTime(0, t); s.gain.linearRampToValueAtTime(P.vol ?? 1, t + (first ? 0.05 : 1.2)); // near and far, five places from left to right
    const pan = [-0.6, -0.28, 0, 0.28, 0.6].map(x => { if (!c.createStereoPanner) { const n = this.G(1, g); n.connect(this.G(0.3, s)); return n; } const p = c.createStereoPanner(); p.pan.value = x; p.connect(g); p.connect(this.G(0.34, s)); return p; }); this.padOut.disconnect(); this.padOut.connect(g); this.padOut.connect(this.G(0.5, s)); this.deck = { g, s, pan }; this.step = 0; this.next = Math.max(first ? 0 : t + (this.mood === 1 ? 0.25 : 0.7), first ? this.next : 0); this.last = null;
  }
  /** midi note of a step of the current scale (1 = tonic) */
  deg(d, up = 0) { const P = this.P || PIECE.title, S = SCALE[P.scale], i = d - 1; return P.root + S[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7) + 12 * up; }
  /** plays one note of an instrument */
  hit(name, n, t, v, out, pan = 2) {
    const c = this.ctx, base = FIXED[name] ? 60 : Math.round(n / 5) * 5, id = name + base; let b = this.bank[id]; if (!b) { const d = INST[name](base); b = this.bank[id] = c.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = FIXED[name] ? 1 + (n - 60) / 24 : 2 ** ((n - base) / 12); g.gain.value = v; s.connect(g); g.connect(out || this.deck.pan[pan]); s.start(Math.max(0, t)); this.busy++; s.onended = () => { this.busy--; g.disconnect(); };
  }
  /** a note that is held: flute, reed or strings */
  sing(kind, n, t, d, v, out, { a = 0.06, r = 0.18, vib = 1, det = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = hz(n); o.setPeriodicWave(this.wave[kind]); o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + d - 0.02)); g.gain.linearRampToValueAtTime(v * 0.75, Math.max(t + a, t + d)); g.gain.setTargetAtTime(0, Math.max(t + a, t + d), r / 3); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + r * 2); const L = [g];
    if (vib && d > 0.35) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = 4.9; k.gain.setValueAtTime(0, t); k.gain.setTargetAtTime(f * 0.0052 * vib, t + 0.22, 0.2); l.connect(k); k.connect(o.frequency); l.start(t); l.stop(t + d + r * 2); L.push(k); } if (kind === 'flute' && !this.lean) { const s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = Math.min(7000, f * 2); b.Q.value = 1.4; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * 0.42, t + 0.03); e.gain.setTargetAtTime(v * 0.07, t + 0.05, 0.05); e.gain.setTargetAtTime(0, t + d, 0.05); s.connect(b); b.connect(e); e.connect(out); s.start(t, this.rnd() * 2); s.stop(t + d + 0.3); L.push(e); } o.onended = () => L.forEach(x => x.disconnect());
  }
  /** writes the music up to a given time */
  fill(until) {
    const c = this.ctx; if (!this.live() || !this.P) return; if (!this.offline && this.next < c.currentTime) { const late = Math.ceil((c.currentTime + 0.05 - this.next) / this.P.q); this.next += late * this.P.q; this.step += late; } const quiet = !this.on || this.vol.music <= 0.001;
    while (this.next < until) { const P = this.P, s = this.step % P.m, bar = Math.floor(this.step / P.m); if (!quiet) this.beat(P, s, bar, this.next); this.next += P.q; this.step++; } if (!this.offline) this.life(until);
  }
  beat(P, s, bar, t) {
    const nb = P.bars.length, L = 8, pass = Math.floor(bar / L), F = P.form[pass % P.form.length], k = bar % nb, d = P.chs[k % P.chs.length], D = this.deck, R = this.rnd, dim = this.night, hum = () => (R() - 0.5) * 0.014, vel = () => 0.88 + R() * 0.24, on = x => F.includes(x), first = s === 0, swell = 0.86 + 0.14 * Math.sin((bar % L) / L * Math.PI);
    if (first) { // chord: each voice moves to the nearest note
      const mid = P.low ? 55 : 60, near = n => { while (n < mid - 6) n += 12; while (n >= mid + 6) n -= 12; return n; }; const V = [d, d + 2, d + 4, ...(d === 5 || P.low ? [] : [d + (d === 1 || d === 4 ? 8 : 6)])].map(x => near(this.deg(x))); this.last = V.sort((a, b) => a - b); const len = P.q * P.m; if (on('s') || pass === 0 || P.low) { const v = (on('s') ? 0.024 : 0.017) * (P.low ? 1.15 : 1); this.tone_.frequency.setTargetAtTime((P.low ? 1000 : 2600) - dim * 900, t, 0.8); V.forEach((n, i) => { this.sing('string', n, t + i * 0.03, len * 0.96, v, this.tone_, { a: Math.min(0.7, len * 0.4), r: 1.1, vib: 0, det: -5 }); if (!this.lean) this.sing('string', n, t + i * 0.03, len * 0.96, v, this.tone_, { a: Math.min(0.9, len * 0.45), r: 1.1, vib: 0, det: 6 }); }); }
    }
    const B = P.bass[s]; if (B !== '.') { let n = this.deg(d + (B === '2' ? 4 : 0)); while (n > 48) n -= 12; while (n < 36) n += 12; this.hit('bass', n, t + hum(), (first ? 0.17 : 0.11) * vel(), null, 2); }
    if (on('a')) { const [ins, pat, v] = P.arp, x = (P._ap ||= pat.split(' '))[s]; if (x !== '.') { const V = this.last || [], n = (V[x % V.length] ?? 60) + 12; this.hit(ins, n, t + hum(), v * 0.3 * vel() * swell * (s % 2 ? 0.8 : 1), null, 1 + (x % 3)); } }
    for (const p in P.perc) if ((on('p') || (p === 'drip' && on('a'))) && P.perc[p][s] === 'x') { if (p === 'anvil' && bar % 4 !== 3) continue; const v = { taiko: 0.16, shaker: 0.17, wood: 0.12, anvil: 0.05, drip: 0.12 }[p] * (1 - dim * 0.45) * (first ? 1 : 0.72); this.hit(p, p === 'wood' ? 79 + (s % 3) * 2 : p === 'anvil' ? this.deg(1, 2) : p === 'drip' ? this.deg([1, 3, 5][bar % 3], 2) : 60, t + hum(), v * vel(), null, p === 'taiko' ? 2 : p === 'shaker' ? 3 : 4); }
    // the tune: a note lasts until the next sign that is not a hold
    if (!on('l')) return; const M = P.bars[k], x = M?.[s]; if (!x || x === '-' || x === '.') return; let h = 1; for (let b = k, i = s + 1; h < P.m * 2; h++, i++) { if (i === P.m) { i = 0; b = (b + 1) % nb; } if (P.bars[b][i] !== '-') break; } const g = +x[0] + 7 * (x.split("'").length - 1) - 7 * (x.split(',').length - 1), n = this.deg(g), dur = h * P.q, T = t + hum() * 0.6, talk = P.talk ? (bar % 4 < 2 ? 1 : 3) : 2;
    const play = (ins, n, v, pan) => { if (ins === 'flute' || ins === 'reed') { let m = n; while (m > 88) m -= 12; this.sing(ins, m, Math.max(0, T), dur * 0.94, v * (ins === 'reed' ? 0.062 : 0.085), D.pan[pan], { a: 0.05, r: 0.2 }); } else { let m = n + (ins === 'glock' || ins === 'box' ? 12 : 0); while (m > 96) m -= 12; this.hit(ins, m, T, v * { harp: 0.42, kalimba: 0.36, marimba: 0.32, glock: 0.17, box: 0.24 }[ins], null, pan); } };
    play(P.lead, n, vel() * swell, P.twin ? 1 : talk); if (on('d')) play(P.dbl, P.twin ? this.deg(g - 2) : n, 0.62 * vel(), P.twin ? 3 : 4 - talk);
  }
  /** gulls, crickets, birds, a buoy: rare, far away, and never twice at the same moment */
  life(until) {
    if (this.vol.fx <= 0.001 || !this.on || this.mood === 1) return; const c = this.ctx, t = Math.max(c.currentTime, this._lf || 0); if (this._lf === undefined) { this._lf = t + 5; return; } if (t > until || t < this._lf) return; const R = this.rnd, p = this.place, n = this.night, o = this.fxs, at = c.currentTime + 0.1; this._lf = c.currentTime + 6 + R() * 11;
    if (n > 0.55 && p !== 'sea' && R() < 0.7) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) this.beep(at + i * 0.55 + j * 0.055, 4300, 4200, 0.035, 0.012, 'sine', o); // crickets
    else if (p === 'genesis') this.hit('drip', this.deg(3, 2) + Math.floor(R() * 5), at, 0.12, o); else if (p === 'pali' || p === 'fourches') { const f = 2300 + R() * 900; for (let i = 0; i < 3 + R() * 3; i++) this.beep(at + i * 0.13, f * (1 + R() * 0.2), f * (0.86 + R() * 0.3), 0.08, 0.018, 'sine', o); } else if (p === 'sea' && R() < 0.4) [0, 0.9].forEach((d, i) => this.hit('anvil', 64, at + d, 0.035 - i * 0.012, o)); // buoy
    else if (n < 0.75) for (let i = 0; i < 2 + R() * 2; i++) { const a = at + i * 0.34; this.beep(a, 1250, 1720, 0.09, 0.016, 'triangle', o); this.beep(a + 0.09, 1700, 1050, 0.2, 0.016, 'triangle', o); } // gulls
  }
  // ---------- effects ----------
  env(g, t, a, v, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  beep(t, f0, f1, d, v, type = 'sine', out = this.fxd) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); this.env(g, t, Math.min(0.012, d * 0.3), v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.08); o.onended = () => g.disconnect(); }
  air(t, d, f0, f1, v, { type = 'bandpass', q = 1, a = 0.02, pan = 0, to = pan } = {}) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); this.env(g, t, a, v * 1.7, d); s.connect(b); b.connect(g); let e = g; if ((pan || to) && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.setValueAtTime(pan, t); e.pan.linearRampToValueAtTime(to, t + a + d); g.connect(e); } e.connect(this.fxd); s.start(t, this.rnd() * 2.5); s.stop(t + a + d + 0.08); s.onended = () => { g.disconnect(); e.disconnect(); }; }
  /** two plain tools for the islands that make a sound of their own */
  noise(t, d, f0, f1, v, type = 'bandpass', q = 1) { if (this.live()) this.air(t, d, f0, f1, v, { type, q, a: Math.min(0.02, d * 0.2) }); }
  tone(t, f0, f1, d, v, type = 'sine') { if (this.live()) this.beep(t, f0, f1, d, v, type); }
  bell(n, t, v, ins = 'glock') { while (n > 100) n -= 12; this.hit(ins, n, t, v, this.fxs); }
  /** notes that always agree with the music: steps of a pentatonic scale on the tonic of the place */
  penta(i, up = 1) { const M = SCALE[this.P?.scale || 'ionian'][2] === 3, S = M ? [1, 3, 4, 5, 7] : [1, 2, 3, 5, 6], n = this.deg(S[((i % 5) + 5) % 5] + 7 * Math.floor(i / 5), up); return this.P?.root > 63 ? n - 12 : n; }
  /** rising scale, for the wind rings */
  note(i) { this.play('ring', { pitch: i }); }
  /** one word of a character: a short vowel, in the voice of the speaker */
  voice(role, word = '') {
    const t0 = this.ctx?.currentTime ?? 0; if (!this.live() || !this.on || t0 - (this._vo ?? -1) < 0.045) return; this._vo = t0; const [n, sp, fm, type] = VOICE[role] || VOICE.ship, c = this.ctx, end = /[.!…]$/.test(word), ask = /\?$/.test(word); let h = 0; for (const x of word) h = (h * 31 + x.charCodeAt(0)) % 997; const f = hz(n + (end ? -2 : ask ? 4 : (h % sp) - sp / 2)), d = 0.045 + Math.min(0.05, word.length * 0.006), o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * (ask ? 1.16 : end ? 0.88 : 1.03), t0 + d); b.type = 'peaking'; b.frequency.value = fm * (0.85 + (h % 7) * 0.06); b.gain.value = 9; b.Q.value = 1.5; this.env(g, t0, 0.008, 0.05, d); o.connect(b); b.connect(g); g.connect(this.fxd); o.start(t0); o.stop(t0 + d + 0.06); o.onended = () => g.disconnect();
  }
  /** tap pick drop good bad burst lock hammer whoosh page tick charge star alarm dock hover open close lamp boost ring medal quest wind count go photo step great perfect combo stop thunder */
  has(n) { return /^(tap|pick|drop|good|bad|burst|lock|hammer|whoosh|page|tick|charge|star|alarm|dock|hover|open|close|lamp|boost|ring|medal|quest|wind|count|go|photo|step|great|perfect|combo|stop|thunder)$/.test(n); }
  play(name, o = {}) {
    if (!name || !this.live() || !this.on || this.vol.fx <= 0.001) return; const c = this.ctx, t = (o.at ?? c.currentTime) + 0.002, p = o.pitch || 0, S = this.said; if (t - (S[name + p] ?? -1) < 0.03 || this.busy > 90) return; S[name + p] = t; const R = this.rnd, X = this.fxs, dry = this.fxd;
    switch (name) {
      case 'hover': this.hit('wood', 91, t, 0.035, dry); break;
      case 'tap': this.hit('wood', 82 + R() * 1.5, t, 0.2, dry); this.beep(t, 640, 900, 0.05, 0.05); break;
      case 'step': this.hit('wood', 52 + R() * 5, t, 0.16, dry); this.air(t, 0.05, 900, 500, 0.05); break;
      case 'pick': this.hit('kalimba', this.penta(3), t, 0.24, X); this.beep(t, 420, 820, 0.09, 0.05, 'triangle'); break;
      case 'drop': this.hit('wood', 57, t, 0.32, dry); this.beep(t, 210, 95, 0.14, 0.2); this.air(t, 0.07, 800, 300, 0.07); break;
      case 'tick': this.hit('kalimba', this.penta(p, 1), t, 0.2, X); break;
      case 'open': this.air(t, 0.2, 700, 2600, 0.08, { a: 0.04 }); this.hit('harp', this.penta(0), t + 0.02, 0.26, X); this.hit('harp', this.penta(3), t + 0.08, 0.24, X); break;
      case 'close': this.air(t, 0.16, 2200, 600, 0.07, { a: 0.02 }); this.hit('harp', this.penta(3), t, 0.2, X); this.hit('harp', this.penta(0), t + 0.07, 0.22, X); break;
      case 'page': this.air(t, 0.09, 1700, 3600, 0.3, { a: 0.03, pan: 0.3, to: -0.3 }); this.air(t + 0.09, 0.07, 4200, 2200, 0.2, { a: 0.012, pan: -0.3 }); break;
      case 'good': [0, 2, 3, 5].forEach((i, k) => { this.bell(this.penta(i), t + k * 0.075, 0.25); this.hit('harp', this.penta(i), t + k * 0.075, 0.3, X); }); break;
      case 'quest': [3, 5].forEach((i, k) => { this.hit('harp', this.penta(i), t + k * 0.12, 0.46, X); this.bell(this.penta(i), t + k * 0.12, 0.24, 'box'); }); break;
      case 'star': [-2, 0, 1, 2, 3, 5].forEach((i, k) => { const a = t + k * 0.095; this.bell(this.penta(i), a, 0.19 + k * 0.008); this.hit('harp', this.penta(i), a, 0.22, X); }); [0, 2, 3].forEach(i => this.hit('bass', this.penta(i, -1) + (this.P?.root < 60 ? 12 : 0), t + 0.48, 0.16, X)); this.air(t + 0.4, 0.9, 5200, 8200, 0.035, { type: 'highpass', a: 0.25 }); break;
      case 'lamp': this.air(t, 0.24, 900, 260, 0.22, { a: 0.012 }); this.beep(t, 150, 78, 0.18, 0.16); this.bell(this.penta([0, 2, 3, 5][p % 4] ?? p), t + 0.05, 0.26); this.hit('kalimba', this.penta([0, 2, 3, 5][p % 4] ?? p), t + 0.05, 0.3, X); break;
      case 'bad': this.hit('marimba', this.penta(1, 0), t, 0.42, X); this.hit('marimba', this.penta(1, 0) - 1, t + 0.13, 0.4, X); this.beep(t + 0.13, 130, 88, 0.2, 0.09); break;
      case 'burst': this.beep(t, 170, 44, 0.36, 0.28); this.air(t, 0.5, 2400, 300, 0.26, { a: 0.006 }); for (let i = 0; i < 7; i++) this.bell(this.penta(5 + Math.floor(R() * 6)), t + 0.1 + R() * 0.55, 0.03 + R() * 0.035, 'box'); break;
      case 'lock': this.beep(t, 88, 41, 0.7, 0.4); this.hit('anvil', 62, t, 0.3, X); this.hit('wood', 60, t + 0.004, 0.5, dry); this.hit('wood', 72, t + 0.085, 0.4, dry); [0, 2, 3, 5].forEach((i, k) => this.bell(this.penta(i), t + 0.1 + k * 0.012, 0.14)); this.air(t, 0.07, 3200, 1100, 0.13, { a: 0.003 }); break;
      case 'hammer': this.hit('anvil', 79 + R() * 1.2, t, 0.34, X); this.beep(t, 140, 46, 0.2, 0.42); this.air(t, 0.05, 5200, 1500, 0.16, { a: 0.002 }); break;
      case 'whoosh': { const d = o.d || 0.9, z = R() < 0.5 ? 1 : -1; this.air(t, d * 0.65, 320, 1500, 0.34, { q: 0.8, a: d * 0.35, pan: -0.55 * z, to: 0.55 * z }); break; }
      case 'wind': this.air(t, 1.1, 380, 950, 0.24, { q: 0.7, a: 0.7, pan: -0.5, to: 0.5 }); break;
      case 'boost': this.air(t, 0.85, 420, 2600, 0.34, { q: 0.7, a: 0.09, pan: -0.2, to: 0.2 }); this.beep(t, 74, 150, 0.6, 0.18); [0, 3, 5].forEach((i, k) => this.hit('harp', this.penta(i), t + k * 0.045, 0.26, X)); break;
      case 'ring': { const i = Math.min(p, 13); this.bell(this.penta(i), t, 0.36); this.hit('harp', this.penta(i), t, 0.42, X); this.bell(this.penta(i + 2), t + 0.07, 0.2, 'box'); this.air(t, 0.22, 900, 3200, 0.07, { a: 0.02 }); break; }
      case 'great': { const i = Math.min(p, 11); this.bell(this.penta(i), t, 0.34); this.hit('harp', this.penta(i), t, 0.42, X); this.hit('harp', this.penta(i + 2), t + 0.06, 0.32, X); this.air(t, 0.16, 1200, 3600, 0.07, { a: 0.02 }); break; }
      case 'perfect': { const i = Math.min(p, 9); [0, 2, 5].forEach((q, k) => { this.bell(this.penta(i + q), t + k * 0.05, 0.32 - k * 0.05); this.hit('harp', this.penta(i + q), t + k * 0.05, 0.4, X); }); this.beep(t, 96, 52, 0.18, 0.22); this.air(t, 0.32, 2600, 7200, 0.09, { type: 'highpass', a: 0.03 }); break; }
      case 'combo': [0, 1, 2, 3, 5].forEach((q, k) => this.hit('harp', this.penta(q + 3), t + k * 0.045, 0.34, X)); this.air(t, 0.5, 900, 4200, 0.12, { a: 0.12 }); break;
      case 'stop': [5, 3, 2, 0].forEach((q, k) => { this.hit('harp', this.penta(q), t + k * 0.09, 0.4, X); this.bell(this.penta(q), t + k * 0.09, 0.18); }); this.hit('wood', 52, t + 0.36, 0.4, dry); break;
      case 'thunder': this.beep(t, 62, 30, 1.9, 0.16); this.air(t, 2.4, 240, 70, 0.3, { q: 0.6, a: 0.22, pan: -0.4, to: 0.3 }); this.air(t + 0.5, 1.8, 160, 60, 0.2, { q: 0.6, a: 0.3 }); break;
      case 'charge': { const d = o.d || 1.1, g = c.createGain(), b = c.createBiquadFilter(), n = this.penta(0, -1); b.type = 'lowpass'; b.frequency.setValueAtTime(260, t); b.frequency.exponentialRampToValueAtTime(2600, t + d); this.env(g, t, d * 0.8, 0.085, d * 0.3); b.connect(g); g.connect(X); [0, 7, 12].forEach((k, i) => { const q = c.createOscillator(); q.type = 'sawtooth'; q.frequency.setValueAtTime(hz(n + k), t); q.frequency.exponentialRampToValueAtTime(hz(n + k + 12), t + d); q.detune.value = i * 5 - 5; q.connect(b); q.start(t); q.stop(t + d * 1.12 + 0.05); if (!i) q.onended = () => g.disconnect(); }); this.air(t, d * 0.3, 700, 3800, 0.09, { a: d * 0.75 }); break; }
      case 'alarm': [0, 0.34].forEach((d, k) => { for (const [m, v] of [[0, 0.1], [7, 0.06]]) { const a = hz(this.penta(3, 0) + m - k * 3); this.beep(t + d, a, a * 0.985, 0.3, v, 'triangle'); } }); this.beep(t, 78, 60, 0.6, 0.12); break;
      case 'dock': this.hit('wood', 48, t, 0.38, dry); this.beep(t, 120, 62, 0.22, 0.26); this.air(t, 0.5, 900, 300, 0.12, { a: 0.05 }); [0, 3].forEach((i, k) => this.hit('harp', this.penta(i, 0), t + 0.12 + k * 0.1, 0.32, X)); break;
      case 'count': this.hit('wood', 72, t, 0.28, dry); this.hit('marimba', this.penta(0), t, 0.4, X); this.bell(this.penta(0), t, 0.16); break;
      case 'go': [0, 2, 3, 5].forEach(i => { this.bell(this.penta(i), t, 0.16); this.hit('harp', this.penta(i), t + i * 0.012, 0.28, X); }); this.beep(t, 120, 48, 0.4, 0.42); this.air(t, 0.6, 700, 3600, 0.22, { a: 0.03 }); break;
      case 'medal': { const T = [[-2, 0], [0, 0.17], [1, 0.34], [2, 0.51], [5, 0.85]]; T.forEach(([i, d]) => { this.sing('reed', this.penta(i, 0) + 12, t + d, d > 0.8 ? 1.1 : 0.15, 0.085, X, { a: 0.02, r: 0.3 }); this.hit('harp', this.penta(i), t + d, 0.32, X); this.bell(this.penta(i), t + d, 0.18); }); [0, 2, 3].forEach(i => this.sing('reed', this.penta(i, 0), t + 0.85, 1.1, 0.045, X, { a: 0.03, r: 0.5 })); [0, 0.17, 0.34, 0.51, 0.62, 0.73, 0.85].forEach((d, i) => this.hit('taiko', 60, t + d, i === 6 ? 0.42 : 0.14 + i * 0.015, X)); this.air(t + 0.8, 1.5, 6200, 4200, 0.09, { type: 'highpass', a: 0.06 }); break; }
      case 'photo': this.air(t, 0.03, 3600, 2400, 0.34, { a: 0.002 }); this.hit('wood', 88, t, 0.24, dry); this.air(t + 0.1, 0.045, 2300, 3300, 0.28, { a: 0.003 }); this.hit('wood', 80, t + 0.1, 0.26, dry); break;
    }
  }
}
