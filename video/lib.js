// What a shot can use, inside the page, as `F`. Time only moves with F.step(): the film is smooth however slow the machine is.
(() => {
  const K = window.__clock, F = window.F = { t: 0, i: 0, sound: [], touch: [], marks: [], /* names that follow a thing on the screen: { btc: [x, y, z] in world metres } or a function of t; a label of the edit takes its place from here */ mark: null, cam: null, focus: null, hand: null, live: false }, $ = s => document.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
  Object.assign(F, { clamp, mix, $,
    /** soft curves, 0..1 to 0..1 */
    ease: { io: k => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); }, sine: k => 0.5 - Math.cos(Math.PI * clamp(k)) / 2, out: k => 1 - (1 - clamp(k)) ** 3, in: k => clamp(k) ** 3, lin: k => clamp(k) },
    /** a camera that goes from A to B: { p: where the eye is, l: what it looks at, f: field of view in degrees (vertical), roll } */
    move: (A, B, k) => ({ p: mix(A.p, B.p, k), l: mix(A.l, B.l, k), f: mix(A.f ?? 40, B.f ?? A.f ?? 40, k), roll: mix(A.roll || 0, B.roll || 0, k) }),
    /** a smooth path through several cameras: [[second, camera], ...] (Catmull-Rom) */
    path: (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1] || b, d = L[Math.min(L.length - 1, i + 2)], u = clamp((t - b[0]) / Math.max(1e-6, c[0] - b[0])), cr = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u), v = k => a[1][k].map((_, j) => cr(a[1][k][j], b[1][k][j], c[1][k][j], d[1][k][j])); return { p: v('p'), l: v('l'), f: cr(a[1].f, b[1].f, c[1].f, d[1].f), roll: 0 }; },
    /** turns around a point: at, distance, yaw (0 = seen from +z), pitch, field */
    orbit: (at, d, yaw, pitch, f = 40) => ({ p: [at[0] + Math.sin(yaw) * Math.cos(pitch) * d, at[1] + Math.sin(pitch) * d, at[2] + Math.cos(yaw) * Math.cos(pitch) * d], l: at, f }),
    /** a point of an island (stage metres, y = 0 is the ground of the plaza) in world metres */
    W: (isle, x, y, z) => { const v = F.g.player.pos.clone().set(x, y, z); const s = F.g.world.isles[isle].stage; s.updateWorldMatrix(true, false); s.localToWorld(v); return [v.x, v.y, v.z]; },
    /** where an object is, in world metres */
    at: o => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; },
    /** where a point of the world falls on the screen, in pixels: [x, y] */
    screen: p => { const v = F.g.player.pos.clone().set(...p).project(F.g.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; },
    /** hour of the day: 0 morning, 0.26 deep sunset, 0.47 dusk, 1 night of the comet. Changes at once */
    hour: h => { const e = F.g.env; F.g.nightFor = () => h; F.g.titleLight = () => h; e.target = h; e.t = h; e.apply(h); e._farAge = 99; if (e.far?.shadow) e.far.shadow.needsUpdate = true; },
    /** moves the game by dt seconds. draw = false: nothing is painted, it is fast */
    step: async (dt = 1 / 30, draw = false, take = 0) => { K.go(dt * 1000); F.g.noRender = !draw; F.g.step(dt, dt, true); const shot = take ? new Promise(r => F.g.renderer.domElement.toBlob(r, 'image/jpeg', take)) : null; /* read at once: the browser wipes the picture as soon as it has shown it */ if (window.__lastError) throw new Error('game: ' + window.__lastError); await K.rest(); return shot; },
    /** lets the game run by itself */
    wait: async (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) await F.step(dt); },
    until: async (done, max = 60, dt = 1 / 30) => { const t0 = F.g.time; while (!done(F.g)) { if (F.g.time - t0 > max) throw new Error('until: not reached after ' + max + ' s, ' + F.where()); await F.step(dt); } },
    obj: () => { const o = $('#obj'); return !o || o.hidden ? '' : o.textContent.trim(); }, says: () => $('#dlg p')?.textContent.trim() || '', where: () => `mode ${F.g.mode} | objective "${F.obj()}" | says "${F.says()}" | hint ${JSON.stringify(Object.keys(F.g.getHint?.() || {}))}`,
    /** plays the lesson alone, without painting, until done(g) is true: reads the bubbles, does the gestures, answers the question */
    robot: async (done, { max = 400, dt = 1 / 30, log = false } = {}) => {
      const g = F.g, t0 = g.time; let last = -9, said = ''; while (!done(g)) {
        if (g.time - t0 > max) throw new Error('robot: not reached after ' + max + ' s, ' + F.where()); await F.step(dt); if (log && said !== F.says() + F.obj()) { said = F.says() + F.obj(); console.warn(`${(g.time - t0).toFixed(1)}s ${F.where()}`); } if (done(g) || g.time - last < 0.35) continue;
        const card = $('#card'), dlg = $('#dlg'); if (card) { const b = card.querySelector('.foot .btn'), a = card.querySelectorAll('.quiz button')[g.ui.quizOk]; if (b) { b.click(); last = g.time; } else if (a) { a.click(); last = g.time; } continue; }
        if (dlg && !dlg.classList.contains('wait')) { (dlg.querySelector('.go') || dlg).click(); last = g.time; continue; }
        const h = g.getHint?.(); if (!h || h.wait || h.tap && !h.tap.enabled || h.drag && !h.drag.enabled) continue; g.doHint(h); last = g.time + (h.hold ? (h.ms || 900) / 1000 : 0); }
    },
    /** a finger: F.hand = { x, y, down } in pixels. Real touches are sent to the game, and the place of the finger is kept for the film */
    finger: h => { const c = F.g.renderer.domElement, o = F.hand, fire = (n, el, b) => el.dispatchEvent(new PointerEvent(n, { pointerId: 7, isPrimary: true, pointerType: 'touch', clientX: h.x, clientY: h.y, button: 0, buttons: b, bubbles: true, cancelable: true })); if (!h) { if (o?.down) { h = o; fire('pointerup', window, 0); } F.hand = null; return; } if (h.down && !o?.down) fire('pointerdown', c, 1); else if (!h.down && o?.down) fire('pointerup', window, 0); else fire('pointermove', window, h.down ? 1 : 0); F.hand = { ...h }; },
    /** list of what stands on the stage of the lesson, to place a camera */
    list: (deep = 2) => { const out = [], walk = (o, d) => { if (!o.visible || d > deep) return; const p = F.at(o); out.push(`${'  '.repeat(d)}${o.name || o.type}${o.isBlock ? ' block ' + (o.n || o.label || '') : ''} [${p.map(v => v.toFixed(2)).join(', ')}] local [${o.position.toArray().map(v => v.toFixed(2)).join(', ')}]`); o.children.forEach(c => walk(c, d + 1)); }; walk(F.g.ctx.stage, 0); return out.join('\n'); },
    /** the lens: what is sharp. point in world metres, range = depth that stays sharp, blur 0..1. null gives the focus back to the game */
    sharp: null,
    /** speed of the game: a number or a function of the second. The camera keeps its own time */
    slow: 1, pace: () => typeof F.slow === 'function' ? F.slow(F.t) : F.slow ?? 1,
    /** (g, F, t): the last word, after the game has updated everything and before the camera and the painting */
    after: null,
  });
  F.install = g => {
    F.g = g; g.adapt = () => {}; g.manual = true; g.sharp = 1; g.resize?.(); g.reduced = false;
    const play = g.audio.play.bind(g.audio); g.audio.play = (n, o = {}) => { if (F.live && n) F.sound.push([+F.t.toFixed(3), n, { pitch: o.pitch || 0, vol: o.vol, pan: o.pan }]); return play(n, o); };
    const eu = g.env.update.bind(g.env), C = g.camera; g.env.update = (dt, f) => { F.after?.(g, F, F.t); const c = typeof F.cam === 'function' ? F.cam(F.t) : F.cam; if (c) { C.clearViewOffset(); C.position.set(...c.p); C.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); C.lookAt(...c.l); C.fov = c.f || 40; C.updateProjectionMatrix(); C.updateMatrixWorld(); } if (F.sharp && g.post.focus) { const s = typeof F.sharp === 'function' ? F.sharp(F.t) : F.sharp; g.post.focus(g.player.pos.clone().set(...s.at), { range: s.range ?? 6, blur: s.blur ?? 0.5 }); } const q = F.focus && (typeof F.focus === 'function' ? F.focus(F.t) : F.focus); return eu(dt, q ? g.player.pos.clone().set(...q) : f); };
    g.renderer.setAnimationLoop(null); K.start();
  };
})();
