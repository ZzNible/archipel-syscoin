// The sound of the film: the game's own instruments, played from a score, with the effects at the exact picture where things happen.
// node sound.mjs <score.mjs> <out.wav> [--lufs -15] [--solo music|fx]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process';
const pw = createRequire('/opt/')('playwright'), TRIAL = process.env.WORK + '/trial', esbuild = createRequire(TRIAL + '/package.json')('esbuild');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, score = (await import(pathToFileURL(path.resolve(A[0])) + '?' + Date.now())).default, out = path.resolve(A[1]);
const js = (await esbuild.build({ stdin: { contents: "import { AudioKit, PIECE } from './src/core/audio.js'; window.AudioKit = AudioKit; window.PIECE = PIECE;", resolveDir: TRIAL }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const b = await pw.chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('>', m.text())); await p.setContent('<!doctype html>'); await p.addScriptTag({ content: js });
const r = await p.evaluate(async ([src, sec, solo, data]) => {
  const SR = 48000, c = new OfflineAudioContext(2, Math.ceil(SR * sec), SR), K = new window.AudioKit(); let s = 11; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; K.rnd = Math.random; K.vol = { music: solo === 'fx' ? 0 : 0.8, fx: solo === 'music' ? 0 : 0.9 }; K.place = 'sea'; K.mood = 0; K.open(c); K.busy = -1e6; // the limit on the number of sounds at once is for phones
  const split = t => t.match(/[1-7][',]*|[-.]/g) || [], T = {
    K, c, PIECE: window.PIECE, data,
    /** a piece ready to be played: one of the game, changed by `o` */
    piece: (name, o = {}) => { const P = { ...window.PIECE[name], ...o }; delete P._ap; P.bars = P.mel.split(' ').flatMap(t => { const L = split(t), q = []; for (let i = 0; i < L.length; i += P.m) q.push(L.slice(i, i + P.m)); return q; }); P.chs = [...P.ch.replace(/ /g, '')].map(Number); return P; },
    /** plays bars of a piece from second t: list of [bar number of the piece, parts]. l tune, d double, a arpeggio, p percussion, s strings. Returns the second where it ends */
    play: (P, t, L) => { K.P = P; K.last = null; const sw = K.beat; let n = 0; L.forEach(([bar, parts, from = 0, to = P.m]) => { const Q = { ...P, form: [parts] }; Q._ap = undefined; for (let q = 0; q < P.m; q++) if (q >= from && q < to) sw.call(K, Q, q, bar + 8 * 1000, t + (n * P.m + q) * P.q); n++; }); return t + n * P.m * P.q; }, // from, to: only these steps of the bar
    /** volume of the music over the film: [[second, 0..1.4], ...] */
    level: L => { const g = K.duckG.gain; g.cancelScheduledValues(0); g.setValueAtTime(L[0][1], 0); for (const [t, v] of L) g.linearRampToValueAtTime(v, Math.max(0.001, t)); },
    /** volume of the sea over the film */
    sea: L => { K.sea.forEach((b, i) => { b.g.cancelScheduledValues(0); b.g.setValueAtTime(L[0][1] * [0.05, 0.04][i], 0); for (const [t, v] of L) b.g.linearRampToValueAtTime(v * [0.05, 0.04][i], Math.max(0.001, t)); }); },
    wind: L => { K.windBed.g.setValueAtTime(0, 0); for (const [t, v] of L) { K.windBed.g.linearRampToValueAtTime(v * 0.15, Math.max(0.001, t)); K.windBed.f.linearRampToValueAtTime(380 + v * 760, Math.max(0.001, t)); } },
    /** an effect of the game at a second of the film; vol: how loud, 1 = as in the game */
    fx: (name, at, o = {}) => { const d = K.fxd, x = K.fxs; if (o.vol != null) { K.fxd = K.G(o.vol, d); K.fxs = K.G(o.vol, x); } K.play(name, { ...o, at }); K.fxd = d; K.fxs = x; },
    chord: (notes, t, len, v = 0.03, kind = 'string') => notes.forEach((n, i) => { K.sing(kind, n, t + i * 0.02, len, v, K.tone_, { a: Math.min(1.2, len * 0.4), r: 1.6, vib: 0, det: -5 }); K.sing(kind, n, t + i * 0.02, len, v, K.tone_, { a: Math.min(1.2, len * 0.45), r: 1.6, vib: 0, det: 6 }); }),
    /** a silence: everything stops, echoes too, between two seconds. floor: what is left of it, 0 = nothing at all */
    mute: (a, b, down = 0.05, up = 0.01, floor = 0) => { const g = K.master.gain; g.setValueAtTime(1, a); g.linearRampToValueAtTime(floor, a + down); g.setValueAtTime(floor, b - up); g.linearRampToValueAtTime(1, b); },
    /** the fire of the kiln over the film */
    fire: L => { const g = K.fire.g; g.cancelScheduledValues(0); g.setValueAtTime(L[0][1] * 0.16, 0); for (const [t, v] of L) g.linearRampToValueAtTime(v * 0.16, Math.max(0.001, t)); },
    /** one note: instrument, midi, second, force, place 0..4 */
    hit: (ins, n, t, v, pan = 2) => K.hit(ins, n, t, v, K.deck.pan[pan], pan),
    sing: (kind, n, t, d, v, o = {}) => K.sing(kind, n, t, d, v, o.string ? K.tone_ : K.deck.pan[o.pan ?? 2], { a: 0.06, r: 0.3, ...o }),
    /** a held note that grows from v0 to v1 */
    grow: (kind, n, t, d, v0, v1, o = {}) => { const osc = c.createOscillator(), g = c.createGain(); osc.setPeriodicWave(K.wave[kind]); osc.frequency.value = 440 * 2 ** ((n - 69) / 12); osc.detune.value = o.det || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v0, t + (o.a ?? 0.4)); g.gain.linearRampToValueAtTime(v1, t + d); g.gain.setTargetAtTime(0, t + d, (o.r ?? 0.6) / 3); osc.connect(g); g.connect(K.tone_); osc.start(t); osc.stop(t + d + (o.r ?? 0.6) * 2); },
    bright: L => { for (const [t, v] of L) K.tone_.frequency.setTargetAtTime(v, t, 0.5); },
    end: (t, d) => { const g = K.master.gain; g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + d); },
  };
  await (new Function('return (' + src + ')')())(T); const B = await c.startRendering(), L = B.getChannelData(0), R = B.getChannelData(1), D = new Float32Array(L.length * 2); let pk = 0; for (let i = 0; i < L.length; i++) { D[i * 2] = L[i]; D[i * 2 + 1] = R[i]; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const u = new Uint8Array(D.buffer); let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode.apply(0, u.subarray(i, i + 32768)); return { pk, d: btoa(q) };
}, [score.score.toString(), score.sec, opt('solo', ''), score.data || null]); await b.close();
const d = Buffer.from(r.d, 'base64'), h = Buffer.alloc(44), raw = out.replace(/\.wav$/, '') + '.raw.wav'; h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(384000, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(raw, Buffer.concat([h, d]));
// loudness: measured first, then a plain gain with a soft ceiling, so that the quiet beginning stays quiet
const ff = a => { try { return execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...a], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }); } catch (e) { return e.stderr; } }, probe = f => { const t = execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -i "${f}" -af ebur128=peak=true -f null - 2>&1 | tail -14`], { encoding: 'utf8' }); return { I: +(/I:\s*(-?[\d.]+)/.exec(t)?.[1] ?? -70), LRA: +(/LRA:\s*(-?[\d.]+)/.exec(t)?.[1] ?? 0), peak: +(/Peak:\s*(-?[\d.]+)/.exec(t)?.[1] ?? 0) }; };
const m = probe(raw), gain = +opt('lufs', -15) - m.I; ff(['-y', '-i', raw, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.76:attack=3:release=80:level=false`, '-c:a', 'pcm_s16le', out]); console.log('raw', m, 'gain', gain.toFixed(1), 'dB, final', probe(out), out);
