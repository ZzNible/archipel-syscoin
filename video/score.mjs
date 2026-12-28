// The music and the sounds of the film: 50 seconds, one bar = 2 seconds, one beat = 1 second = 30 pictures. D major, the motif of the game: 5 1' 2' 3'.
export default { sec: 50, score: T => {
  const { K } = T, Q = 1 / 3, D = 62, bus = K.fxs;
  const sea = T.piece('title', { q: Q, perc: { shaker: 'x.xx.x', taiko: 'x.....' } }), forge = T.piece('forge', { q: 0.25, root: 52, perc: { taiko: 'x..x..x.', wood: '..x...x.', anvil: '....x...' } });
  // bars of one second for the end: the motif climbs to the comet, the phrase closes on the tonic
  const peak = T.piece('title', { q: Q, m: 3, ch: '4511451', mel: "5-- 1'-2' 3'-- 5'-3' 4'-3' 2'-7 1'--", arp: ['harp', '0 2 3', 0.5], bass: '0..', perc: { taiko: 'x..', shaker: 'xxx' } });
  const pearl = (t, v = 0.34) => { K.hit('glock', D + 24, t, v, bus); K.hit('box', D + 24, t, v * 0.5, bus); K.hit('harp', D + 12, t, v * 0.5, bus); }; // the note of the pearl: comes back six times
  T.level([[0, 1.1], [4.6, 1.0], [5, 0.9], [9, 0.94], [12, 0.8], [18, 0.86], [19.4, 0.9], [20, 1.0], [21.8, 0.95], [22, 0.86], [25.7, 0.8], [26, 0.9], [30, 0.9], [36, 0.8], [38, 0.72], [39.4, 0.66], [39.95, 0.5], [40, 1.14], [44, 1.0], [46, 0.9], [50, 0.8]]);
  T.sea([[0, 2.0], [4.8, 1.6], [6, 0.9], [12, 0.5], [12.4, 0.25], [21.8, 0.2], [22.1, 1.1], [25.8, 1], [26.1, 0.3], [43.6, 0.3], [44.6, 1.3], [48, 1.6], [50, 1.5]]);
  T.wind([[0, 0.05], [4.8, 0.1], [5.6, 0.62], [8.6, 0.45], [10, 0.4], [11.8, 0.35], [12.2, 0], [26, 0.1], [29, 0.18], [33, 0.12], [35, 0], [44, 0], [45, 0.22], [50, 0.12]]);
  T.fire([[0, 0], [12, 0], [12.4, 0.5], [16, 0.9], [18.4, 1.2], [19, 2.6], [19.6, 1.6], [21.7, 1.1], [22, 0], [50, 0]]);

  // 0 to 5: free. Water, one harp note, a fifth that breathes, the note of the pearl
  T.hit('harp', D - 12, 0.02, 0.4, 1); T.hit('harp', D + 7, 0.06, 0.26, 3); T.bright([[0, 1500]]); for (const [n, v] of [[50, 0.024], [57, 0.02], [62, 0.013]]) for (const det of [-5, 6]) T.grow('string', n, 0.2, 4.9, v * 0.5, v, { det, a: 1.2 });
  T.fx('whoosh', 0.05, { d: 1.1, vol: 0.4 }); pearl(2.0); T.hit('harp', D + 4, 2.9, 0.2, 3); T.hit('harp', D + 7, 3.4, 0.2, 1); T.fx('close', 3.7);

  // 5 to 12: the pulse starts with the flight; three islands, three steps
  T.fx('whoosh', 4.85, { d: 1.7, vol: 0.55 }); T.play(sea, 5, [[0, 'las'], [1, 'las'], [2, 'lap'], [3, 'lap', 0, 3]]); K.bell(D + 33, 7.5, 0.10); K.bell(D + 36, 7.58, 0.07, 'box');
  [[9, 0], [10, 4], [11, 7]].forEach(([t, n], i) => { K.hit('kalimba', D + 12 + n, t, 0.34, bus); K.hit('glock', D + 24 + n, t + 0.02, 0.16, bus); K.air(t, 0.22, 900, 300, 0.12, { a: 0.012, pan: [-0.4, 0, 0.4][i] }); });

  // 12 to 18: the forge, light and curious; the finger plays three notes, the key touches the pearl, the line of light rings
  T.play(forge, 12, [[0, 'a'], [1, 'a'], [2, 'ap', 0, 8]]); T.fx('tap', 12.8); [[13.0, 64], [13.8, 69], [14.4, 71]].forEach(([t, n]) => { K.hit('marimba', n + 12, t, 0.3, bus); K.hit('kalimba', n + 12, t, 0.2, bus); }); T.fx('tick', 14.7, { pitch: 5 }); T.fx('whoosh', 14.55, { d: 1.75, vol: 0.35 });
  T.fx('ring', 16.0, { pitch: 5 }); pearl(16.0, 0.3); K.hit('glock', D + 31, 17.17, 0.13, bus); K.hit('harp', D + 19, 17.17, 0.16, bus); // the line has gone round

  // 18 to 22: half a second of fire, one blow, two chains, and the pulse comes back fuller
  T.play(forge, 18, [[3, 'ap', 0, 2]]); T.fx('hammer', 19.0); K.hit('anvil', 67, 19.0, 0.6, K.fxd); K.hit('wood', 64, 19.0, 1.1, K.fxd); /* the knock that a small speaker can say */ T.fx('burst', 19.0, { vol: 0.55 }); T.hit('taiko', 60, 19.0, 0.5); K.beep(19.0, 74, 38, 0.8, 0.3); for (const n of [40, 52, 59]) K.hit('bass', n, 19.0, 0.2, K.deck.pan[2]);
  T.fx('lock', 19.2, { vol: 0.45 }); K.bell(D + 26, 19.24, 0.22); K.bell(D + 14, 19.18, 0.24); T.play(forge, 18, [[3, 'ap', 6, 8], [4, 'ldap']]);

  // 22 to 26: no drums, harp and wide strings; the page lands on every column, three echoes
  T.bright([[21.9, 2600]]); T.play(sea, 22, [[4, 'las'], [5, 'las']]); T.fx('lock', 24.0, { vol: 0.42 }); pearl(24.0, 0.34); [[24.36, 0.17, -0.5], [24.74, 0.10, 0.5], [25.14, 0.06, -0.6]].forEach(([t, v]) => { K.hit('glock', D + 24, t, v, bus); K.hit('wood', 72, t, v, bus); });

  // 26 to 30: one low bass, three blows, the pearl goes out, silence
  T.bright([[26, 620]]); for (const [n, v] of [[35, 0.036], [47, 0.02], [54, 0.010]]) for (const det of [-6, 5]) T.grow('string', n, 26, 2.95, v, v * 1.25, { det, a: 0.12, r: 0.1 });
  T.fx('thunder', 26.3, { vol: 0.6 }); [[27, 47], [27.5, 45], [28, 42]].forEach(([t, n], i) => { T.fx('drop', t, { pitch: -6 - i, vol: 0.8 }); K.hit('wood', 60 - 2 * i, t, 1.5, K.fxd); K.hit('wood', 72 - 2 * i, t + 0.012, 0.9, K.fxd); K.hit('anvil', 54 - 2 * i, t, 1.4, bus); K.beep(t, 96 - i * 12, 34 - i * 3, 0.5, 0.27); T.hit('taiko', 57 - i * 2, t, 0.5 + i * 0.05); K.hit('bass', n - 12, t, 0.26, K.deck.pan[2]); K.air(t, 0.16, 500, 160, 0.12, { a: 0.004 }); });
  [[28.55, 86], [28.66, 81], [28.78, 78], [28.9, 74]].forEach(([t, n], i) => K.hit('glock', n, t, 0.17 - i * 0.03, bus)); T.fx('close', 28.62); T.mute(29.06, 30.0, 0.22, 0.02, 0.6);

  // 30 to 34: a heart that beats, three lights, a chord left open, a breath that stops dead
  T.bright([[30, 900], [32, 1700]]); for (const [n, v] of [[45, 0.03], [57, 0.016]]) for (const det of [-5, 6]) T.grow('string', n, 30.02, 3.9, v * 0.5, v * 1.5, { det, a: 0.6, r: 0.1 });
  for (let i = 0; i < 4; i++) { T.hit('taiko', 56, 30 + i, 0.30 + i * 0.03); T.hit('taiko', 53, 30.28 + i, 0.17 + i * 0.02); K.hit('wood', 60, 30 + i, 0.4, K.fxd); K.hit('wood', 58, 30.28 + i, 0.24, K.fxd); }
  [[31, 69], [32, 73], [33, 76]].forEach(([t, n], i) => { K.air(t, 0.24, 900, 260, 0.2, { a: 0.012 }); K.beep(t, 150, 78, 0.18, 0.14); K.hit('glock', n + 12, t + 0.03, 0.24, bus); K.hit('harp', n, t + 0.03, 0.42, bus); K.hit('kalimba', n + 12, t + 0.03, 0.2, bus); for (const det of [-5, 6]) T.grow('string', n - 12, t, 34 - t, 0.012, 0.024, { det, a: 0.25, r: 0.08 }); });
  T.fx('charge', 33.35, { d: 0.62 }); T.mute(34.0, 35.0, 0.03, 0.004);

  // 34 to 36: silence, the clack, the light runs back to the pearl
  T.fx('lock', 35.0); K.hit('anvil', 57, 35.0, 0.15, K.fxd); K.hit('wood', 60, 35.0, 0.4, K.fxd); K.beep(35.0, 70, 34, 0.9, 0.42); K.hit('anvil', 57, 35.0, 0.34, bus); K.hit('wood', 48, 35.0, 0.5, K.fxd); [[35.3, 83], [35.533, 81], [35.767, 78]].forEach(([t, n]) => { K.hit('kalimba', n, t, 0.26, bus); K.hit('glock', n + 12, t, 0.10, bus); });

  // 36 to 40: the chord resolves, and one single rise goes to the comet
  pearl(36.0, 0.36); T.bright([[36, 900], [37.5, 1500], [38.8, 2600], [39.6, 3600]]); for (const [n, a, b, v0, v1] of [[38, 36, 40, 0.03, 0.075], [45, 36, 40, 0.024, 0.055], [50, 36, 40, 0.02, 0.05], [54, 36, 38, 0.014, 0.024], [57, 36.5, 39, 0.012, 0.03], [55, 38, 39, 0.02, 0.03], [59, 38, 39, 0.02, 0.034], [57, 39, 40, 0.03, 0.05], [61, 39, 40, 0.026, 0.046], [64, 39, 40, 0.022, 0.044], [69, 39, 40, 0.014, 0.034]]) for (const det of [-6, 5]) T.grow('string', n, a, b - a, v0, v1, { det, a: 0.45, r: 0.2 });
  [[36.33, 62], [36.67, 66], [37, 69], [37.33, 74], [37.67, 69]].forEach(([t, n], i) => T.hit('harp', n, t, 0.2 + i * 0.02, 1 + i % 3));
  T.fx('dock', 38.0); pearl(38.0, 0.28); T.fx('open', 38.4); K.air(38.4, 1.4, 180, 420, 0.2, { a: 0.4, q: 0.6 }); T.play(peak, 38, [[0, 'ld'], [1, 'ld']]);
  [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { const t = 38.55 + i * 0.165; K.bell(K.penta(i - 1), t, 0.10 + i * 0.012); K.hit('harp', K.penta(i - 1), t, 0.12 + i * 0.022, bus); }); for (let i = 0; i < 9; i++) T.hit('taiko', 56 + i * 0.4, 39 + i / 9, 0.05 + 0.024 * i, 1 + i % 3); K.air(39.0, 0.12, 700, 5200, 0.09, { a: 0.88, type: 'highpass' });

  // 40 to 44: the comet. The only full orchestra of the film
  T.bright([[40, 3600]]); T.play(peak, 40, [[2, 'ldasp'], [3, 'ldasp'], [4, 'ldasp'], [5, 'ldasp']]); K.beep(40, 82, 36, 1.4, 0.3); T.hit('taiko', 60, 40, 0.5); T.fx('great', 40.0, { pitch: 5 }); K.air(40.0, 2.6, 7200, 4200, 0.06, { a: 0.02, type: 'highpass' }); K.bell(D + 24, 40.02, 0.3); K.bell(D + 28, 40.06, 0.24); K.bell(D + 31, 40.1, 0.22);
  for (const [n, a, b, v] of [[38, 40, 42, 0.07], [50, 40, 42, 0.045], [57, 40, 42, 0.04], [66, 40, 42, 0.034], [69, 40, 42, 0.03], [43, 42, 43, 0.07], [55, 42, 43, 0.045], [62, 42, 43, 0.04], [71, 42, 43, 0.034], [45, 43, 44, 0.07], [57, 43, 44, 0.045], [64, 43, 44, 0.04], [73, 43, 44, 0.034]]) for (const det of [-7, 6]) T.grow('string', n, a, b - a, v, v * 1.08, { det, a: 0.05, r: 0.35 });
  T.hit('taiko', 58, 42, 0.5); T.hit('taiko', 58, 43, 0.42); for (const [t, n] of [[40.67, 93], [41.33, 98], [42.2, 95], [42.8, 90], [43.4, 98]]) K.bell(n, t, 0.07, 'box');

  // 44 to 50: the last chord rings, the sea comes back, the wings open, the pearl says good night
  T.play(peak, 44, [[6, 'ld']]); K.beep(44, 74, 37, 1.6, 0.26); for (const [n, v] of [[38, 0.05], [50, 0.034], [57, 0.03], [62, 0.026], [66, 0.026], [69, 0.02]]) for (const det of [-6, 5]) T.grow('string', n, 44, 2.4, v, v * 0.35, { det, a: 0.06, r: 3.2 }); [62, 66, 69, 74, 78, 81].forEach((n, i) => T.hit('harp', n, 44.02 + i * 0.07, 0.34 - i * 0.02, i % 5));
  T.fx('whoosh', 45.0, { d: 1.5, vol: 0.4 }); pearl(46.0, 0.32); T.hit('harp', D, 47.2, 0.16, 1); T.hit('harp', D + 7, 47.7, 0.14, 3); T.end(49.35, 0.65);
} };
