// s08 "erased": a heavier red branch lands above ours, our blocks turn to ash, the pearl goes out. Observatory, step 4, the answer "Open".
// The game makes the pieces (its function erased); the seconds are ours: red blocks at 1.0, 1.5, 2.0 ; the gold dies from 2.4 to 3.0 ; then nothing moves.
export default {
  id: 's08erased', hash: 'observatoire', sec: 4.5,
  pre: async (g, F) => {
    await F.until(g => g.mode === 'level' && g.ctx);
    await F.robot(() => document.querySelectorAll('#acts [data-act]').length === 2, { max: 260 }); await F.wait(1.2);
    const old = new Set(), S = g.ctx.stage, W = (x, y, z) => F.W('observatoire', x, y, z); S.traverse(o => old.add(o)); document.querySelector('#acts [data-act="0"]').click(); await F.step(1 / 30);
    const B = F.box = { O: [], R: [], up: 2.2, dx: 2.08, xr: -0.25, root: 2.1 }; S.traverse(o => { if (o.isBlock && (o.i === 4001 || o.i === 4002)) B.O.push(o); if (o.isBlock && o.kind === 'bad' && !old.has(o)) B.R.push(o); if (o.isThread && !o.isLinks && !old.has(o)) B.way = o; if (o.isPearl) B.pearl = o; if (o.isPointLight) B.ember = o; });
    B.O.sort((a, b) => a.i - b.i); B.R.sort((a, b) => a.at.x - b.at.x); await F.wait(0.62); // the lock that waited aside has left, our row is in its place
    S.traverse(o => { if (o.isGroup && Math.abs(o.position.x + 4.1) < 0.01 && Math.abs(o.position.z - 1) < 0.01) B.astra = o; }); if (B.astra) B.astra.visible = false; // she would be cut by the left edge
    const C = B.O[0].u.uA.value.constructor, col = L => L.map(h => new C(h)), x = B.O[0].position.x + 1.8 /* a little further from the dome, which keeps the left edge only */, y = B.O[0].position.y, step = 2.48;
    B.q = [x, y, 0]; B.blue = col(['#1c82fa', '#063a9e', '#a9d6ff']); B.ash = col(['#79818d', '#3c434f', '#b9c0ca']);
    { const h = B.pearl.halo, M = h.material, m = new M.constructor({ map: M.map, color: '#ffb84a', transparent: true, opacity: 0, blending: M.blending, depthWrite: false }); m.onBeforeCompile = M.onBeforeCompile; m.customProgramCacheKey = M.customProgramCacheKey; const s = B.glow = new h.constructor(m); s.scale.setScalar(2.3); B.O[0].add(s); s.position.set(B.O[0].P[1].x * 1.6, -0.32, 0.88); }
    // the common past of both branches keeps its own chain: only what follows our fork dies
    const now = B.O[0].chain.line, past = B.past = new now.constructor({ size: 1.6, color: '#4c97ff' }); now.parent.add(past); past.u.uTail.value = 0;
    B.way.u.uCol.value.set('#ff2338'); B.way.u.uCore.value.set('#ff7d86'); B.way.u.uW.value = 0.115;
    // the lens, by hand, so that it is already settled at the first picture (the one of the game glides for a second) ; [point of the stage, half depth that stays sharp, blur]
    B.lens = [[x + 1.6, 2.8, 0], 2.7, 0.95]; B.focus = t => { const c = F.cam(t), f = g.post.f, d = c.l.map((q, i) => q - c.p[i]), n = Math.hypot(...d), [q, r, k] = B.lens; f.v.set(...W(...q)); f.p = f.v; f.range = f.r = r; f.want = f.blur = k; f.z = f.v.toArray().reduce((s, w, i) => s + (w - c.p[i]) * d[i] / n, 0); };
    const LAND = [1, 1.5, 2], FALL = 0.40, seg = (t, a, b) => { const k = F.clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
    F.after = (g, F, t) => { const { O, R, way, up, dx } = B, xr = x + B.xr, y1 = y + up, rx = x - B.root, hit = (k, w) => LAND.reduce((s, T) => { const a = t - T; return a > 0 ? s + Math.exp(-k * a) * Math.sin(w * a) : s; }, 0);
      const ash = seg(t, 2.4, 3.0), au = 1 - seg(t, 2.5, 3.0), sag = -0.030 * hit(6, 20), y0 = y + sag;
      O.forEach((b, i) => { b.position.set(x + i * step, y0, 0); b.tint('old', ash * 0.999); ['uA', 'uB', 'uC'].forEach((q, j) => b.u[q].value.lerpColors(B.blue[j], B.ash[j], ash)); b.u.uDust.value = 0.62 * ash; b.u.uGold.value = b.ours ? au : 0; b.lit(0.10 * Math.max(0, hit(9, 20))); });
      past.set([[x - 9.5, y0, 0], [rx + 0.05, y0, 0]]); past.k(1); now.set([[rx + 0.05, y0, 0], [x + step, y0, 0]]); now.u.uTail.value = 0; now.k(1 - 0.75 * ash);
      R.forEach((b, i) => { const q = F.clamp((t - LAND[i] + FALL) / FALL), a = t - LAND[i]; b.position.set(xr + i * dx + 0.5 * (1 - q), y1 + 4.8 * (1 - q * q) - 0.055 * hit(6, 20), 0.3 * (1 - q)); b.fade(q > 0 ? 0 : 1); b.lit(a > 0 ? 0.22 * Math.exp(-8 * a) : 0); });
      const P = [[rx, y0, 0], [rx + 0.02, y + up * 0.45, 0], [rx + 0.16, y + up * 0.80, 0], [xr - 0.98, y1, 0], [xr, y1, 0], [xr + 2 * dx, y1, 0]], A = up + 0.45, Z = A + 0.98 + 2 * dx; way.set(P); way.k(seg(t, 0, 0.15)); way.go(t < 1 ? A / Z * F.ease.sine(t / 0.96) : (A + 0.98 + 2 * dx * seg(t, 1.2, 2)) / Z);
      B.glow.material.opacity = 0.30 * au; B.glow.visible = au > 0.01; if (B.ember) B.ember.intensity *= 1 - 0.35 * ash; B.focus(t); }; // the light of the terrace sinks a little with it
    // a point q of the stage at (u, v) of the picture, seen from yaw (left < 0) and pitch (up > 0), d metres away
    F.aim = (q, u, v, yaw, pitch, d, f = 40) => { const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, T = Math.tan(f * Math.PI / 360), D = [-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], R = [Math.cos(a), 0, -Math.sin(a)], U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]], h = (2 * u - 1) * T * 16 / 9 * d, w = (1 - 2 * v) * T * d, p = [0, 1, 2].map(i => q[i] - D[i] * d - R[i] * h - U[i] * w); return { p: W(...p), l: W(...[0, 1, 2].map(i => p[i] + D[i] * d)), f, eye: p.map(n => +n.toFixed(2)) }; };
    F.slow = 0.78; F.sharp = null;
    // the label stands left of the bend of the red thread, always 13 % of the width away from it (the label is centred there)
    F.mark = t => { const c = F.cam(t), n = c.l.map((v, i) => v - c.p[i]), L = Math.hypot(...n), D = n.map(v => v / L), r = Math.hypot(D[0], D[2]), R = [-D[2] / r, 0, D[0] / r], q = W(x - B.root + 0.16, y + B.up * 0.86, 0), z = q.reduce((s, v, i) => s + (v - c.p[i]) * D[i], 0), w = 0.13 * 2 * z * Math.tan(c.f * Math.PI / 360) * 16 / 9; return { cheat: q.map((v, i) => v - R[i] * w) }; };
    const GLINT = o => { const m = o.material, a = '(1.0 + 9.0*fw)', b = 'min(c, vec3(8.0))'; if (m?.fragmentShader?.includes(a) && m.fragmentShader.includes(b)) { m.fragmentShader = m.fragmentShader.replace(a, '(1.0 + 60.0*fw)').replace(b, 'min(c, vec3(1.5))'); m.needsUpdate = true; F.glints = (F.glints || 0) + 1; } }; /* the bright hairs along the edges of the glass, held lower: a clean line instead of white dashes */ S.traverse(GLINT);
    g.sky.traverse(o => { const m = o.material, f = 'gl_FragColor = vec4(c, 0.0)'; if (m?.fragmentShader?.includes(f)) { m.fragmentShader = m.fragmentShader.replace(f, 'gl_FragColor = vec4(c, 1.0)'); m.needsUpdate = true; } }); /* stars stay sharp: the alpha of the sky tells the lens to leave it alone */
    return `glints ${F.glints} ours ${B.O.map(b => b.n)} red ${B.R.length} way ${!!B.way} pearl ${!!B.pearl} astra ${!!B.astra} ember ${!!B.ember}`;
  },
  each: () => {},
  // the caption has two lines and ends at x 60 %, y 73 %: our block stays above it, the red row stays whole in the picture
  cam: t => F.aim(F.box.q, 0.67, 0.58, -36, 5.5, F.mix(10.7, 9.0, F.ease.sine(t / 3)), 40),
};
