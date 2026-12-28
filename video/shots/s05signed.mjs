// Shot 5, "Signed": the line of light draws itself around the pearl, the key falls away.
// Its first picture is the last one of shot 4 once enlarged by the editor (computer picture, pearl at 62 %, 46 %, size 29.7): same camera, same crop, same second of the sky.
export default { id: 's05signed', hash: 'forge', sec: 2.5,
  pre: async (g, F) => {
    await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /clé|key/i.test(F.obj())); F.hour(0.47); await F.wait(1);
    g.ctx.stage.traverse(o => { if (o.isPearl) F.pearl = o; if (o.isKey) F.key = o; });
    /** a camera that keeps the pearl at the place x, y (0 to 1) of the picture: distance, turn (0 = from the front), height, field */
    F.keep = (d, yaw, pitch, x = 0.62, y = 0.46, f = 28) => { const q = F.at(F.pearl), a = g.ctx.stage.rotation.y + yaw, b = [Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)], r = [Math.cos(a), 0, -Math.sin(a)], u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]], h = 2 * d * Math.tan(f * Math.PI / 360), sx = (0.5 - x) * h * innerWidth / innerHeight, sy = (y - 0.5) * h, l = q.map((v, i) => v + r[i] * sx + u[i] * sy); return { p: l.map((v, i) => v + b[i] * d), l, f }; };
    /** the cut of the editor inside the picture of the game: pearl at PX, PY there, at 62 %, 46 % here, S times bigger. The tool calls clearViewOffset on every picture, so it comes back every time */
    F.PX = 0.58926; F.PY = 0.42782; F.S = 29.7 / 18.37; const C = g.camera; F.crop = () => { const w = innerWidth, h = innerHeight, S = F.S; C.setViewOffset(w, h, (F.PX - 0.62 / S) * w, (F.PY - 0.46 / S) * h, w / S, h / S); }; const clear = C.clearViewOffset.bind(C); C.clearViewOffset = () => F.live ? F.crop() : clear();
    // one empty normal at the pole of the ball gives a white dot: fill it
    { const G = F.pearl.ball.geometry, n = G.attributes.normal, q = G.attributes.position; for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, Math.sign(q.getY(i)), 0); n.needsUpdate = true; }
    /** a cleaner blur of the lens, without grain: number of samples, radius (part of the height of the picture; 0.0135 is the one of the game) */
    F.soft = (n, r) => { const P = g.post, build = P.build.bind(P); P.build = q => { build({ ...q, dof: q.dof && n }); P.q = q; if (P.mDof) P.mDof.fragmentShader = P.mDof.fragmentShader.replace('0.0135', r.toFixed(4)); }; P.free(); };
    F.soft(64, 0.0135 * F.S); // the enlarged picture has a blur S times larger: the same here
    /** the lens at once, without gliding: point, depth that stays sharp, strength */
    F.lens = (at, range, blur, c = F.cam(F.t)) => { const w = c.l.map((v, i) => v - c.p[i]), n = Math.hypot(...w), f = g.post.f; f.p = f.v.set(...at); f.range = f.r = range; f.want = f.blur = blur; f.z = w.reduce((s, v, i) => s + v / n * (at[i] - c.p[i]), 0); };
    // the line of the game, lit from inside while it is being drawn: brightest at its head, then it cools down
    const P = F.pearl, m = P.ball.material; m.uniforms.uHot = { value: 0 }; m.uniforms.uTail = { value: 5 };
    m.fragmentShader = m.fragmentShader.replace('uniform float uG, uSign, uGlow;', 'uniform float uG, uSign, uGlow, uHot, uTail;').replace(/if \(uSign > 0\.0\) c = signed_\(.*?\), day\);/, s => `${s} if (uSign > 0.0 && uHot > 0.0) {
      vec3 A_ = normalize(vec3(0.34, 1.0, 0.20)), T_ = normalize(cross(A_, vec3(0.0, 0.0, 1.0))), B_ = cross(A_, T_); float g_ = atan(dot(q, T_), dot(q, B_))/6.28318 + 0.5, w_ = length(fwidth(vO))*0.8 + 1e-4, h_ = (uSign - 0.5)*6.28318, a_ = distance(q, T_*sin(h_) + B_*cos(h_)), b_ = distance(q, -B_);
      bool in_ = g_ <= uSign; float d_ = in_ ? abs(dot(q, A_)) : min(a_, b_), age_ = in_ ? uSign - g_ : a_ < b_ ? 0.0 : uSign; c += vec3(1.0, 0.95, 0.84)*uHot*exp(-age_*uTail)*(smoothstep(0.0165 + w_, 0.0165 - w_, d_)*4.0 + exp(-d_*d_*260.0)*0.5); }`); m.needsUpdate = true; F.lit = m.fragmentShader.includes('g_');
    // the glow around it swells with the line, breathes out once when the line closes, then stays
    const aura = F.aura = P.halo.clone(); aura.material = P.halo.material.clone(); aura.material.color.set('#ffb04a'); Object.assign(aura.material, { blending: 5, blendEquation: 100, blendSrc: 204, blendDst: 201, blendEquationAlpha: 100, blendSrcAlpha: 200, blendDstAlpha: 201 }); /* adds light and leaves alpha alone: the lens reads its blur there */ aura.scale.setScalar(P.r * 7); aura.material.opacity = 0; P.add(aura);
    F.after = (g, F, t) => { if (!F.live) return; m.uniforms.uG.value = 1.5; F.lens(F.at(P), 3.4, 0.85); aura.material.opacity = 0.8 * (0.6 * F.ease.sine(t / 1.15) + 0.9 * F.ease.sine((t - 1.0) / 0.17) * (1 - 0.6 * F.ease.sine((t - 1.17) / 0.9))); m.uniforms.uHot.value = F.clamp(t / 0.06) * (t < 1.15 ? 1 : 1 - F.ease.out((t - 1.15) / 0.9)); m.uniforms.uTail.value = t < 1.0 ? 5 : F.mix(5, 0, F.ease.sine((t - 1.0) / 0.2)); };
    await F.wait(9.813 - 1.2 - g.time); const g0 = g.time; g.doHint(g.getHint()); await F.until(g => P.signed >= 0, 6); P.ball.rotation.y = -0.5; return 'shader changed ' + F.lit + ' clock ' + g0.toFixed(3) + ' ' + g.time.toFixed(3) + ' (9.813 at the cut in shot 4)';
  },
  each: (g, F, t, i) => {},
  cam: t => { const F = window.F, k = F.ease.sine(t / 2.6), c = [5.17, -0.215, -0.06]; return F.keep(F.mix(6.3135, c[0], k), F.mix(-0.00245, c[1], k), F.mix(0.0567, c[2], k), F.PX, F.PY, 30); },
};
