// The lock closes on block 4005 (click at 1.0 s), then its light comes back, block after block, to our pearl in 4001 (2.0 s).
export default { id: 's10locked', hash: 'observatoire', sec: 4.5,
  pre: async (g, F) => {
    await F.until(g => g.mode === 'level' && g.ctx); await F.robot(() => /Appuie, et rel/i.test(F.obj()), { max: 260 }); await F.wait(0.4);
    const B = F.B = {}, st = g.ctx.stage, P0 = g.player.pos, v = (x, y, z) => P0.clone().set(x, y, z), rad = Math.PI / 180, { clamp, mix } = F; let pearl; st.traverse(o => { if (o.isBlock && o.i >= 4001 && o.i <= 4005) B[o.i] = o; if (o.isPearl && o.ours) pearl = o; });
    const A = F.A = B[4001].chain, K = F.K = A.locks[0]; A.line.cut = () => [B[4001]]; const  S = B[4001].size, up = K.position.y, low = 0.13 * S, h = g.getHint(); h.hold.onDown(g.input); await F.wait(2.9); h.hold.onUp(g.input); await F.until(() => K.position.y < up - 0.002, 6);
    const rays = F.rays = []; st.traverse(o => { if (o.line?.isThread && o.air?.isThread) rays.push(o); });
    // the row leaves on a soft curve, so that the last block and its ring stand clear of the others. heading of each step in degrees, positive = away from us
    F.lay = (H, turn = 0.5, end = 1.9, step = 2.48, y = 8.04) => { let x = 2.49, z = 0; const P = [v(x, y, z)]; for (const a of H) { x += Math.cos(a * rad) * step; z -= Math.sin(a * rad) * step; P.push(v(x, y, z)); } P.forEach((p, i) => { B[4001 + i].position.copy(p); B[4001 + i].rotation.y = i ? (H[i - 1] + H[Math.min(3, i)]) / 2 * rad * turn : 0; }); F.way = [v(P[0].x - 4, P[0].y, P[0].z), v(P[0].x - 0.9, P[0].y, P[0].z) /* it comes straight to the bolt */, ...P, P[4].clone().add(P[4].clone().sub(P[3]).multiplyScalar(end))]; F.P = P; };
    F.fan = L => { const p = F.P[4].clone(); p.y -= 0.47 * S; rays.forEach((r, i) => { r.line.set([v(...L[i]), p]); r.air.set([v(...L[i]), p]); }); };
    // the ring shows itself to an eye on the left and a little below: clasp towards the eye, near side up
    F.tilt = (yaw, a) => { K.quaternion.setFromAxisAngle(v(0, 1, 0), yaw * rad).multiply(K.quaternion.clone().setFromAxisAngle(v(1, 0, 0), -a * rad)); };
    F.halo = (parent, color, size) => { const s0 = pearl.halo, m = s0.material.clone(); m.onBeforeCompile = s0.material.onBeforeCompile; m.customProgramCacheKey = s0.material.customProgramCacheKey; m.color.set(color); m.opacity = 0; m.depthTest = false; const s = new s0.constructor(m); s.scale.setScalar(size); s.renderOrder = 4; s.raycast = () => {}; parent.add(s); return s; };
    F.lay([20, 14, 0, -32]); F.fan([[4.2, 3.3, -4], [7.2, 3.3, -3.4], [10.2, 3.3, -2.6]]); F.tilt(-52, 24); K.scale.setScalar(1.14); K.ms.emissive.set('#c8e6de'); K.ms.emissiveIntensity = 0.10; K.m.emissive.set('#0fae7c'); K.m.emissiveIntensity = 0.35;
    // stars stay sharp (the alpha of the sky tells the lens to leave it alone); the chain is solid, so that it follows the focus
    g.sky.traverse(o => { const m = o.material, f = 'gl_FragColor = vec4(c, 0.0)'; if (m?.fragmentShader?.includes(f)) { m.fragmentShader = m.fragmentShader.replace(f, 'gl_FragColor = vec4(c, 1.0)'); m.needsUpdate = true; } }); A.line.material.transparent = false; A.line.material.needsUpdate = true;
    const mint = F.mint = F.halo(B[4005], '#2ee6b0', S * 2.4), gold = F.gold = F.halo(B[4001], '#ffb640', S * 1.7), b1 = B[4001], r1 = b1.P[1].w; gold.position.set(b1.P[1].x * S, -0.24 * S, b1.P[1].z * S);
    /** the lens, by hand: p = what is sharp (world), range = depth that stays sharp, blur */
    F.lens = (p, range, blur) => { const c = F.cam(F.t), f = g.post.f, d = c.l.map((q, i) => q - c.p[i]), n = Math.hypot(...d); f.v.set(...p); f.p = f.v; f.range = f.r = range; f.want = f.blur = blur; f.z = p.reduce((s, q, i) => s + (q - c.p[i]) * d[i] / n, 0); };
    const s = F.s = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, hit = (x, down) => x < -0.07 ? 0 : x < 0 ? s(x, -0.07, 0) : Math.exp(-x * down), T = F.T = { 4005: 1.0, 4004: 1.30, 4003: 1.5333, 4002: 1.7667, 4001: 2.0 };
    K.ring.onBeforeRender = () => { const w = K.flow.value, t = F.t, x = t - 1; w.x = (0.18 * t + (x > 0 ? 0.5 * (1 - Math.exp(-x * 1.6)) : 0)) % 1; w.y = 0.9 + 1.6 * hit(x, 1.8); w.z = 0.40 + 0.12 * s(t, 0, 0.9) + 0.75 * hit(x, 2.2); };
    F.after = (g, F, t) => {
      A.line.set(F.way); A.line.u.uHead.value = A.line.u.uTail.value = 0; const k = F.ease.sine(t / 0.88), c = clamp((t - 0.86) / 0.14); K.position.y = mix(up, low, k); K.set(0.66 + 0.34 * k); K.clip(t < 0.86 ? 0 : 1.6 - 0.6 * c * c);
      const f = s(t, 0.97, 1.28); for (const r of rays) { r.k(1 - s(t, 1.12, 1.32)); r.line.from(f); r.air.from(f); r.pulse(-1); }
      // the picture of a block says 'I am glass' in its alpha, and the lens leaves glass sharp: told otherwise, it follows the focus like the rest. Its colour does not change
      for (let i = 4001; i <= 4005; i++) { const b = B[i], x = t - T[i]; b.mint(s(x, -0.10, 0.06)); b.lit(i === 4005 ? (x < 0 ? 0.16 + 0.22 * s(t, 0, 0.95) : 0.75 * Math.exp(-x * 4)) : (i === 4001 ? 0.30 : 0.62) * hit(x, 4.2)); b.u.uFade.value = 0.99; }
      mint.material.opacity = 0.10 + 0.08 * s(t, 0, 0.95) + 0.36 * hit(t - 1, 3.2) - 0.05 * s(t, 1.4, 2.4);
      const y = t - 2, G = y < -0.07 ? 0 : (y < 0.10 ? s(y, -0.07, 0.10) : 0.68 + 0.32 * Math.exp(-(y - 0.10) * 2.2)) + 0.05 * Math.sin(Math.max(0, y) * 2.4), big = y < -0.05 ? 0 : Math.sin(Math.PI * clamp((y + 0.05) / 0.75)) ** 2 * Math.exp(-Math.max(0, y) * 0.6);
      gold.material.opacity = 0.06 + 0.26 * G; b1.u.uGold.value = 1 + 0.12 * G; const w = r1 * (1 + 0.10 * big); b1.P[1].y += w - b1.P[1].w; b1.P[1].w = w; b1.children.forEach(o => { if (o.isSprite && o !== gold) o.visible = false; });
      const q = F.ease.io((t - 0.95) / 1.0), a = F.at(B[4005]), z = F.at(b1); F.lens(mix(a, z, q), mix(2.2, 2.6, q), mix(0.62, 0.2, q)); /* the far numbers and the lock stay readable while the pearl is the one that is seen */
    };
    // only the stage is seen: no top of a rock at the lower edge
    for (let o = st; o.parent && o.parent !== g.scene; o = o.parent) o.parent.children.forEach(c => { if (c !== o) c.visible = false; });
    F.mark = () => ({ pearl: F.at(gold), ring: F.at(K) });
    const GLINT = o => { const m = o.material, a = '(1.0 + 9.0*fw)', b = 'min(c, vec3(8.0))'; if (m?.fragmentShader?.includes(a) && m.fragmentShader.includes(b)) { m.fragmentShader = m.fragmentShader.replace(a, '(1.0 + 60.0*fw)').replace(b, 'min(c, vec3(1.5))'); m.needsUpdate = true; F.glints = (F.glints || 0) + 1; } }; /* the bright hairs along the edges of the glass, held lower: a clean line instead of white dashes */ st.traverse(GLINT);
    return 'glints ' + F.glints + ' ' + F.where() + ' ' + JSON.stringify([S, up, low, r1, rays.length]);
  },
  each: (g, F, t, i) => { F.slow = t < 0.9999 ? 0.5373 : 1; },
  cam: t => { const F = window.F; return { p: F.W('observatoire', -0.35, 7.24, 4.25), l: F.W('observatoire', 4.45, 8.15, 0), f: 38 }; },
};
