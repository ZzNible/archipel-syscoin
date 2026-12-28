// s09 "three": three lighthouses answer one after the other (1.0, 2.0, 3.0) and send their ray to the last block, the fourth stays dark. Observatory, step 6.
// The game makes the pieces and its rays; the places, the light and the seconds are ours. Seen from the left like s08 and s10: the pearl is the nearest, the lighthouses stand on the right, the caption has its corner.
export default {
  id: 's09three', hash: 'observatoire', sec: 4.5,
  pre: async (g, F) => {
    await F.until(g => g.mode === 'level' && g.ctx);
    await F.robot(g => !!g.getHint?.()?.hold, { max: 260 }); await F.wait(2.2);
    const S = g.ctx.stage, W = (x, y, z) => F.W('observatoire', x, y, z), V = g.player.pos, v = (x, y, z) => V.clone().set(x, y, z), rad = Math.PI / 180, seg = (t, a, b) => { const k = F.clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
    const B = F.box = { O: [], L: [], x0: -1.2, y: 6.6, yaw: -39, head: 18, step: 2.6, past: 3.2, U: [0.62, 0.715, 0.81, 0.905], Z: 17.5, ON: [1, 2, 3], end: 11.5, go: 1.33, face: -40, lens: [14.3, 4.2, 0.8], lean: 28, turn: Math.PI + 0.1, up: 2.45, open: 0.66 };
    S.traverse(o => { if (o.isBlock && o.i >= 4001 && o.i <= 4005) B.O.push(o); if (o.lamp && o.beam && o.eye) B.L.push(o); if (o.isPearl) B.pearl = o; if (o.press && o.show && o.material?.uniforms?.uR) B.finger = o; if (o.isGroup && Math.abs(o.position.x + 4.1) < 0.01 && Math.abs(o.position.z - 1) < 0.01) B.astra = o; }); g.scene.traverse(o => { if (o.isPointLight && o.name === 'dark' && o.visible) B.lamp ||= o; });
    B.O.sort((a, b) => a.i - b.i); B.L.sort((a, b) => a.position.x - b.position.x); B.L = [1, 0, 3, 2].map(i => B.L[i]); const [b1, , , , b5] = B.O, A = b1.chain.line, K = B.K = b1.chain.locks[0]; B.hold = g.getHint().hold;
    // a point q of the stage at (u, v) of the picture, seen from yaw (left < 0) and pitch (up > 0), d metres away ; foot: the ground under u, z metres deep
    F.aim = (q, u, v, yaw, pitch, d, f = 38) => { const a = yaw * rad, b = pitch * rad, T = Math.tan(f * rad / 2), D = [-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], R = [Math.cos(a), 0, -Math.sin(a)], U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]], h = (2 * u - 1) * T * 16 / 9 * d, w = (1 - 2 * v) * T * d, p = [0, 1, 2].map(i => q[i] - D[i] * d - R[i] * h - U[i] * w); return { p: W(...p), l: W(...[0, 1, 2].map(i => p[i] + D[i] * d)), f, eye: p, D, R, T }; };
    F.foot = (c, u, z) => { const h = (2 * u - 1) * c.T * 16 / 9 * z, k = Math.hypot(c.D[0], c.D[2]); return [c.eye[0] + c.D[0] / k * z + c.R[0] * h, c.eye[2] + c.D[2] / k * z + c.R[2] * h]; };
    B.cam = d => F.aim([B.x0, B.y, 0], 0.22, 0.262, B.yaw, 7.5, d);
    const halo = (parent, color, size) => { const h = B.pearl.halo, M = h.material, m = new M.constructor({ map: M.map, color, transparent: true, opacity: 0, blending: M.blending, depthWrite: false }); m.onBeforeCompile = M.onBeforeCompile; m.customProgramCacheKey = M.customProgramCacheKey; const s = new h.constructor(m); s.scale.setScalar(size); s.raycast = () => {}; parent.add(s); return s; };
    const gold = halo(b1, '#ffb84a', 2.3), mint = halo(b5, '#2ee6b0', 5.2), G = B.L.slice(0, 3).map(() => [halo(S, '#24d8a2', 3.2), halo(S, '#b8ffe6', 0.95)]); gold.position.set(b1.P[1].x * 1.6, -0.32, 0.88); mint.position.set(0, -0.4, 0.2); mint.material.depthTest = false; mint.renderOrder = 4; // the glass itself fills with mint
    K.scale.setScalar(1.2); K.m.emissive.set('#0fae7c'); K.m.emissiveIntensity = 0.35; K.ring.onBeforeRender = () => { const w = K.flow.value; w.x = 0.18 * F.t % 1; w.y = 0.9; w.z = 0.45; };
    // the lens, by hand, so that it is already settled at the first picture (the one of the game glides for a second) ; [metres, half depth that stays sharp, blur]
    B.focus = t => { const c = typeof F.cam === 'function' ? F.cam(t) : F.cam, f = g.post.f, d = c.l.map((q, i) => q - c.p[i]), n = Math.hypot(...d), e = B.cam(B.end), [z, r, k] = B.lens; f.v.set(...W(...[0, 1, 2].map(i => e.eye[i] + e.D[i] * z))); f.p = f.v; f.range = f.r = r; f.want = f.blur = k; f.z = f.v.toArray().reduce((s, q, i) => s + (q - c.p[i]) * d[i] / n, 0); };
    let rays = [];
    F.after = (g, F, t) => {
      const c = B.cam(B.end), a = (B.yaw + B.head) * rad, P = [-B.past, 0, 1, 2, 3, 4, 5.05].map(i => v(B.x0 + i * B.step * Math.cos(a), B.y, -i * B.step * Math.sin(a))), end = P[5].clone(), swell = seg(t, 3.35, 4.0), shiver = 1 + 0.07 * swell * Math.sin(t * 31) + 0.05 * swell * Math.sin(t * 47 + 1); end.y -= 0.75;
      B.O.forEach((b, i) => { b.position.copy(P[i + 1]); b.rotation.y = a; }); A.set(P); A.u.uTail.value = 0; for (const o of [B.finger, B.astra]) if (o) o.visible = false; // no sign of the game in the sky, nobody cut by the left edge
      K.quaternion.setFromAxisAngle(v(0, 1, 0), B.face * rad).multiply(K.quaternion.clone().setFromAxisAngle(v(1, 0, 0), -B.lean * rad)); K.ring.rotation.y = B.turn; K.position.y = B.up; K.set(B.open); K.clip(0);
      if (rays.length < 3) { rays = []; S.traverse(o => { if (o.line?.isThread && o.air?.isThread) rays.push(o); }); }
      B.focus(t); let sum = 0, hit = 0; const m = [0, 0, 0]; B.L.forEach((T, i) => { const [x, z] = F.foot(c, B.U[i], B.Z), y = (T.h + 0.84) * 0.4, x_ = i < 3 ? t - B.ON[i] : -1, k = x_ < -0.04 ? 0 : seg(x_, -0.04, 0.06), flash = x_ < 0 ? 0 : Math.exp(-4.5 * x_), eye = v(x, y, z); T.position.x = x; T.position.z = z; T.lamp.set(k * (1 + 0.8 * flash)); if (i > 2) return; sum += k; m[0] += k * x; m[1] += k * y; m[2] += k * z;
        const [big, core] = G[i]; for (const s of [big, core]) s.position.copy(eye).addScaledVector(v(...c.D), -0.4); big.material.opacity = k * (0.34 + 0.50 * flash + 0.16 * swell) * shiver; core.material.opacity = k * (0.75 + 0.25 * flash); core.scale.setScalar(0.95 * (1 + 0.9 * flash + 0.25 * swell));
        const r = rays[i]; if (r) { r.visible = x_ > 0; r.line.set([eye, end]); r.air.set([eye, end]); r.go(F.ease.sine(x_ / 0.30)); r.k(1); r.pulse(-1); r.line.u.uW.value = 0.075 * (1 + 0.40 * swell) * shiver; r.air.u.uW.value = 0.62 * (1 + 0.32 * swell) * shiver; r.air.u.uK.value = 0.55 + 0.35 * swell; } const h = x_ - 0.28; hit += h < 0 ? 0 : seg(h, 0, 0.08) * (0.33 + 0.75 * Math.exp(-5 * h)); });
      b5.lit(Math.min(0.55, 0.05 * sum + 0.16 * hit * (1 - 0.5 * swell) + 0.20 * swell)); mint.material.opacity = Math.min(0.95, 0.24 * hit + 0.24 * swell) * shiver; gold.material.opacity = 0.30 + 0.03 * Math.sin(t * 3.1);
      if (B.lamp) { B.lamp.color.set('#2fe6b0'); B.lamp.distance = 4.2; B.lamp.intensity = 2.2 * sum * (1 + 0.4 * swell) * shiver; if (sum > 0) B.lamp.position.set(...W(m[0] / sum - c.D[0] * 1.3, m[1] / sum + 0.1, m[2] / sum - c.D[2] * 1.3)); } // their light on the stones, from our side, short enough to leave the fourth in the dark
    };
    const c = B.cam(B.end); F.slow = 0.9001; F.sharp = null;
    return `blocks ${B.O.map(b => b.n)} lighthouses ${B.L.length} light ${!!B.lamp} finger ${!!B.finger} astra ${!!B.astra} feet ${B.U.map(u => Math.hypot(...F.foot(c, u, B.Z)).toFixed(1))}`;
  },
  // the finger goes down so that the game makes its three rays on the beats, and lets go before the fourth
  each: (g, F, t, i) => { if (i === 18) F.box.hold.onDown(g.input); if (i === 112) F.box.hold.onUp(g.input); },
  cam: t => F.box.cam(F.box.end + F.box.go * (1 - F.ease.sine((t + 0.5) / 5.5))),
};
