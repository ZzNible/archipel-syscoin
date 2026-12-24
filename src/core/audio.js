// Everything you hear is synthesised here: no audio file.
// an original tune: 16 bars of eight quavers, MIDI notes, 0 = rest
const DARK = [[45, 52, 57, 60], [41, 48, 53, 57], [38, 45, 53, 57], [40, 47, 52, 56]];
const SONG = {
  ch: [[48, 55, 60, 64], [43, 50, 59, 62], [45, 52, 60, 64], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 59, 62], [41, 48, 57, 60], [48, 55, 60, 64], [45, 52, 60, 64], [40, 47, 55, 59], [41, 48, 57, 60], [48, 55, 60, 64], [38, 50, 57, 65], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62]],
  tune: [[76, 0, 79, 0, 84, 0, 79, 0], [74, 0, 79, 0, 83, 81, 79, 0], [76, 0, 81, 0, 84, 83, 81, 0], [81, 0, 77, 0, 72, 0, 0, 0], [76, 0, 79, 0, 84, 0, 86, 0], [83, 0, 81, 0, 79, 0, 74, 0], [77, 0, 81, 0, 79, 77, 76, 74], [72, 0, 0, 0, 0, 0, 67, 0], [81, 0, 81, 83, 84, 0, 81, 0], [79, 0, 76, 0, 71, 0, 76, 0], [77, 0, 79, 81, 84, 0, 81, 0], [79, 0, 0, 0, 76, 0, 72, 0], [74, 0, 77, 0, 81, 0, 77, 0], [76, 0, 81, 0, 84, 0, 81, 0], [81, 79, 77, 0, 81, 0, 84, 0], [83, 0, 0, 0, 74, 0, 79, 0]],
};
export class AudioKit {
  constructor() { this.on = true; this.ctx = null; this.mood = 0; }
  /** safe to call at any time: a browser that refuses sound must never stop the game */
  start() {
    if (this.ctx) { this.wake(); return; } if (this.broken) return;
    try { this.open(); } catch (e) { this.broken = true; this.ctx = null; clearInterval(this.timer); console.info('no sound', e?.message); }
  }
  wake() { if (this.ctx && this.ctx.state !== 'running') try { this.ctx.resume()?.catch?.(() => {}); } catch { /* closed by the browser */ } }
  sleep() { if (this.ctx?.state === 'running') try { this.ctx.suspend()?.catch?.(() => {}); } catch { /* closed by the browser */ } }
  open() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { this.broken = true; return; }
    const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = this.on ? 0.85 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.master.connect(comp).connect(c.destination);
    // convolution reverb built from decaying noise
    const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg).connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 1.15; this.music.connect(this.master); this.music.connect(this.rev);
    this.fx = c.createGain(); this.fx.gain.value = 1.05; this.fx.connect(this.master); const fs = c.createGain(); fs.gain.value = 0.35; this.fx.connect(fs).connect(this.rev);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); let l = 0; for (let i = 0; i < nd.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; nd[i] = l * 9; }
    // sea + wind beds
    const bed = (f, q, g) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(b).connect(a).connect(this.master); s.start(); return { f: b.frequency, g: a.gain }; };
    this.seaBed = bed(420, 0.5, 0.05); this.windBed = bed(900, 0.8, 0.0);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 0.022; lfo.connect(lg).connect(this.seaBed.g); lfo.start();
    this.next = c.currentTime + 0.3; this.step = 0; this.timer = setInterval(() => this.schedule(), 200);
  }
  setOn(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 0.85 : 0, this.ctx.currentTime, 0.15); }
  wind(k) { if (this.ctx) { this.windBed.g.setTargetAtTime(k * 0.075, this.ctx.currentTime, 0.4); this.windBed.f.setTargetAtTime(600 + k * 900, this.ctx.currentTime, 0.5); } }
  /** tension 0..1 makes the music darker */
  setMood(m) { this.mood = m; }
  /** 0 = on an island (calm), 1 = tension, 2 = in flight (merry) */
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const S = SONG, dark = this.mood === 1, fly = this.mood === 2;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.9) {
      const e = dark ? 0.44 : fly ? 0.285 : 0.36, s = this.step % 8, bar = Math.floor(this.step / 8), k = bar % 16, ch = dark ? DARK[(bar >> 1) % 4] : S.ch[k], t = this.next + (s % 2 ? e * 0.12 : 0); // a little swing
      if (s === 0) { this.bass(ch[0] - 12, t, e * 3.4); if (bar % 2 === 0 || !fly) ch.forEach((n, i) => this.pad(n, t + i * 0.03, e * 8.6, (fly ? 0.017 : 0.022) - i * 0.002)); }
      if (s === 4 && !dark) this.bass(ch[2] - 12, t, e * 2.6);
      const arp = [0, 2, 1, 2, 3, 2, 1, 2][s]; if (dark ? s % 4 === 0 : fly ? s % 2 === 1 || Math.random() < 0.5 : s % 2 === 0 && Math.random() < 0.8) this.pluck(ch[arp] + 12, t, fly ? 0.05 : 0.038);
      const song = !dark && (fly ? bar % 32 < 24 : bar % 32 >= 16), n = S.tune[k][s]; if (song && n) { this.pluck(n, t, fly ? 0.13 : 0.06, 1.1); if (fly && bar % 32 >= 16) this.pluck(n + 12, t + 0.012, 0.03, 0.7); }
      if (fly && !dark && s % 2 === 0) this.shake(t, s % 4 === 2 ? 0.05 : 0.024);
      this.next += e; this.step++;
    }
  }
  /** warm kalimba */
  pluck(n, t, v, d = 0.8) { const c = this.ctx, g = c.createGain(); this.env(g, t, 0.004, v, d); for (const [m, a, dd] of [[1, 1, d], [3.01, 0.16, 0.12], [5.4, 0.07, 0.05]]) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = this.f(n) * m; k.gain.setValueAtTime(a, t); k.gain.exponentialRampToValueAtTime(0.0001, t + dd); o.connect(k).connect(g); o.start(t); o.stop(t + d + 0.1); } g.connect(this.music); }
  shake(t, v) { const c = this.ctx, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; h.type = 'highpass'; h.frequency.value = 5200; this.env(g, t, 0.006, v * 2.2, 0.06); s.connect(h).connect(g).connect(this.music); s.start(t, Math.random()); s.stop(t + 0.12); }
  f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  pad(n, t, d, v) { const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1300, t + d * 0.5); lp.frequency.linearRampToValueAtTime(350, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + d); for (const dt of [-5, 4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.f(n); o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + d + 0.1); } lp.connect(g).connect(this.music); }
  bell(n, t, v, out = this.music) { const c = this.ctx, g = c.createGain(); this.env(g, t, 0.004, v, 1.9); for (const [m, a] of [[1, 1], [2.01, 0.35], [3.98, 0.12]]) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = this.f(n) * m; k.gain.value = a; o.connect(k).connect(g); o.start(t); o.stop(t + 2.1); } g.connect(out); }
  bass(n, t, d) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = this.f(n); this.env(g, t, 0.06, 0.13, d); o.connect(g).connect(this.music); o.start(t); o.stop(t + d + 0.2); }
  /** rising scale, for the wind rings */
  note(i) { if (!this.ctx) return; const n = [69, 72, 74, 76, 79, 81, 84][i % 7], t = this.ctx.currentTime; this.bell(n, t, 0.16, this.fx); this.bell(n + 12, t + 0.07, 0.07, this.fx); }
  noise(t, d, f0, f1, v, type = 'bandpass', q = 1) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); this.env(g, t, Math.min(0.02, d * 0.2), v, d); s.connect(b).connect(g).connect(this.fx); s.start(t, Math.random()); s.stop(t + d + 0.1); }
  tone(t, f0, f1, d, v, type = 'sine') { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); this.env(g, t, 0.006, v, d); o.connect(g).connect(this.fx); o.start(t); o.stop(t + d + 0.1); }
  /** tap pick drop good bad burst lock hammer whoosh page tick charge star alarm dock */
  play(name, o = {}) {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; const t = c.currentTime, p = o.pitch || 0;
    switch (name) {
      case 'tap': this.tone(t, 620, 880, 0.08, 0.10); break;
      case 'pick': this.tone(t, 420, 760, 0.12, 0.12, 'triangle'); break;
      case 'drop': this.tone(t, 300, 170, 0.14, 0.2, 'triangle'); this.noise(t, 0.08, 900, 300, 0.1); break;
      case 'tick': this.bell(76 + p, t, 0.09, this.fx); break;
      case 'good': [0, 4, 7, 12].forEach((n, i) => this.bell(69 + p + n, t + i * 0.07, 0.13, this.fx)); break;
      case 'star': [0, 7, 12, 16, 19, 24].forEach((n, i) => this.bell(64 + n, t + i * 0.09, 0.13, this.fx)); break;
      case 'bad': this.tone(t, 190, 90, 0.3, 0.2, 'sawtooth'); this.tone(t, 201, 95, 0.3, 0.12, 'square'); break;
      case 'burst': this.noise(t, 0.5, 2600, 240, 0.4); this.tone(t, 160, 40, 0.5, 0.35); break;
      case 'lock': this.tone(t, 70, 45, 1.4, 0.5); [45, 57, 64, 69].forEach((n, i) => this.bell(n, t + i * 0.015, 0.16, this.fx)); this.noise(t, 0.1, 3500, 900, 0.3); break;
      case 'hammer': this.tone(t, 1250 + Math.random() * 120, 1180, 0.7, 0.16, 'triangle'); this.tone(t, 2630, 2600, 0.45, 0.07); this.noise(t, 0.06, 5000, 1200, 0.5); this.tone(t, 130, 50, 0.2, 0.4); break;
      case 'whoosh': this.noise(t, o.d || 0.9, 300, 1800, 0.34, 'bandpass', 0.9); break;
      case 'page': this.noise(t, 0.16, 2400, 4200, 0.09); break;
      case 'charge': this.tone(t, 110, 520, o.d || 1.1, 0.12, 'sawtooth'); break;
      case 'alarm': [0, 0.28].forEach(d => { this.tone(t + d, 520, 390, 0.24, 0.13, 'square'); }); break;
      case 'dock': this.tone(t, 220, 330, 0.5, 0.16, 'triangle'); this.bell(64, t + 0.1, 0.1, this.fx); break;
    }
  }
}
