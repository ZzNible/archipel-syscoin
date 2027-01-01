// The sounds of the small games, all made here: glass that sings, steel that rattles, wood that knocks. No file is loaded.
//   sound.wake()                 after the first touch only: browsers want it so
//   sound.bell(note, loud)       a glass bell. note = place in the scale, 0 is low, 14 is high
//   sound.rub(speed) / .rub(0)   a finger on wet glass
//   sound.chain(k), .thud(k), .tick(i), .good(), .bad(), .lock(), .whoosh(k)
const SCALE = [0, 2, 4, 7, 9], hz = n => 293.66 * 2 ** ((SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
class Sound {
  constructor() { this.on = true; try { this.on = localStorage.getItem('pocket.sound') !== '0'; } catch { /* private window */ } }
  set(v) { this.on = v; try { localStorage.setItem('pocket.sound', v ? '1' : '0'); } catch { /* same */ } if (v) this.wake(); if (this.out) this.out.gain.setTargetAtTime(v ? 0.8 : 0, this.c.currentTime, 0.03); }
  wake() {
    if (this.none || !this.on && !this.c) return; if (this.c) { if (this.c.state !== 'running') this.c.resume?.()?.catch?.(() => {}); return; } const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
    try { this.open(this.c = new A({ latencyHint: 'interactive' })); } catch { this.c = this.out = null; this.none = true; } // a browser that refuses sound never stops the game
  }
  open(c) {
    const o = this.out = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.attack.value = 0.004; k.release.value = 0.2; o.gain.value = this.on ? 0.8 : 0; o.connect(k).connect(c.destination);
    // the evening air: a short soft echo, darker as it dies
    const n = Math.floor(c.sampleRate * 1.7), b = c.createBuffer(2, n, c.sampleRate); for (let j = 0; j < 2; j++) { const d = b.getChannelData(j); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (0.75 - 0.6 * t); d[i] = l * (1 - t) ** 2.6; } } const v = c.createConvolver(); v.buffer = b; const w = this.wet = c.createGain(); w.gain.value = 0.42; w.connect(v).connect(o);
    const m = Math.floor(c.sampleRate * 1.5), z = this.noise = c.createBuffer(1, m, c.sampleRate), d = z.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
  }
  /** the sound, for a film */
  tap() { if (!this.c) return null; const d = this.c.createMediaStreamDestination(); this.out.connect(d); return { stream: d.stream, off: () => this.out.disconnect(d) }; }
  get now() { return this.c.currentTime; }
  get ok() { return this.on && this.c && this.c.state === 'running'; }
  /** one pure sound that is struck and dies */
  ping(f, loud, dies, at = 0, type = 'sine', wet = 0.6, bend = 0) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + dies); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dies); o.connect(g); g.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); } o.start(t); o.stop(t + dies + 0.05); }
  hiss(f, q, loud, dies, at = 0, type = 'bandpass', wet = 0.3, to = 0) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; l.type = type; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + dies); l.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dies); s.connect(l).connect(g); g.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); } s.start(t, Math.random() * 0.8); s.stop(t + dies + 0.05); }
  bell(n, loud = 0.5, at = 0) { if (!this.ok) return; const f = hz(n), a = 0.15 * loud; this.ping(f, a, 1.5, at); this.ping(f * 2.004, a * 0.34, 0.9, at); this.ping(f * 2.76, a * 0.22, 0.42, at); this.ping(f * 5.41, a * 0.08, 0.14, at, 'sine', 0.2); }
  rub(v) {
    if (!this.ok) { return; } if (!this._r) { if (v <= 0) return; const c = this.c, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; l.type = 'bandpass'; l.frequency.value = 2200; l.Q.value = 1.1; g.gain.value = 0; s.connect(l).connect(g).connect(this.out); s.start(); this._r = { s, l, g }; }
    const { l, g, s } = this._r, t = this.now; g.gain.setTargetAtTime(Math.min(0.030, v * 0.006), t, 0.04); l.frequency.setTargetAtTime(1400 + Math.min(3400, v * 700), t, 0.05); if (v <= 0) { this._r = null; g.gain.setTargetAtTime(0, t, 0.03); s.stop(t + 0.25); }
  }
  chain(k = 1) { if (!this.ok) return; const n = Math.round(5 + 9 * k); for (let i = 0; i < n; i++) { const at = Math.random() ** 1.5 * 0.42 * (0.5 + k), f = 1900 + Math.random() * 3600; this.ping(f, 0.020 * k * (0.4 + Math.random()), 0.05 + Math.random() * 0.12, at, 'triangle', 0.5); this.hiss(f * 1.3, 6, 0.030 * k * Math.random(), 0.03, at); } }
  thud(k = 1) { if (!this.ok) return; this.ping(118, 0.34 * k, 0.22, 0, 'sine', 0.25, 0.55); this.hiss(900, 0.8, 0.10 * k, 0.07); }
  /** glass that breaks: a dry blow, then the splinters, each with its own small note */
  smash(k = 1) { if (!this.ok) return; const t = this.now; if (t - (this._s || 0) < 0.03) k *= 0.5; this._s = t; this.hiss(2600, 0.7, 0.16 * k, 0.16, 0, 'highpass', 0.35); this.hiss(700, 0.8, 0.09 * k, 0.06); for (let i = Math.round(5 * k + 2); i--;) this.ping(2300 + Math.random() * 5200, 0.018 * k * (0.4 + Math.random()), 0.06 + Math.random() * 0.22, 0.02 + Math.random() ** 1.6 * 0.34, 'sine', 0.8); }
  crack(k = 1) { if (!this.ok) return; for (let i = 0; i < 4; i++) this.hiss(3200 + Math.random() * 2600, 3, 0.10 * k, 0.02, i * 0.017 + Math.random() * 0.01, 'bandpass', 0.4); this.ping(1900, 0.03 * k, 0.18, 0, 'triangle', 0.6); }
  tick(i = 0) { if (!this.ok) return; this.ping(880 + i * 26, 0.020, 0.05, 0, 'triangle', 0.25); }
  good() { if (!this.ok) return; [5, 7, 9, 12].forEach((n, i) => this.bell(n, 0.8, i * 0.075)); }
  bad() { if (!this.ok) return; this.ping(174, 0.12, 0.5, 0, 'triangle', 0.4, 0.86); this.ping(207, 0.07, 0.4, 0.02, 'sine', 0.4, 0.86); }
  lock() { if (!this.ok) return; this.thud(0.7); this.ping(1240, 0.05, 0.5, 0.05, 'triangle'); this.hiss(3200, 4, 0.07, 0.05, 0.03); }
  whoosh(k = 1) { if (!this.ok) return; this.hiss(320, 0.9, 0.085 * k, 0.5, 0, 'bandpass', 0.3, 1900); }
}
export const sound = new Sound();
// a phone lets a page sing only once a finger has been lifted, or a button pressed
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => sound.wake(), { passive: true });
/** a very short shake, on the phones that can */
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* refused */ } };
