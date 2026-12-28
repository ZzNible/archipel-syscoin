// Shot 6, "Mined": one strike of the hammer, two chains move. The hammer touches at 1.0 s exactly (picture 30).
export default { id: 's06mined', hash: 'forge', sec: 4.5,
  pre: async (g, F) => {
    await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /empreinte|fingerprint/i.test(F.obj()), { max: 260 }); F.hour(0.47); await F.wait(1);
    const S = F.S = g.ctx._stage, L = () => S.g.children, A = L().find(o => o.blocks && o.kind === 'sys'), B = L().find(o => o.blocks && o.kind === 'btc'), next = F.next = L().find(o => o.isBlock && o.kind === 'sys' && !o.chain), theirs = L().find(o => o.isBlock && o.kind === 'btc' && !o.chain);
    // one payment, one block, one number until the end of the film: ours is 4001
    [3999, 4000].forEach((n, i) => A.blocks.at(i - 2).number(S.num(n)).show(5, false)); next.number(S.num(4001)).show(5, true);
    // the two chains a little closer to each other, so that both can be larger in the picture
    const D = 0.4; B.at.y -= D; B.settle(); theirs.position.y -= D;
    // the old end of a chain fades without its last ghosts (the wall behind them would be sharp), the dotted way to the next place is hidden
    for (const { line } of [A, B]) { const lay = line.lay; line.lay = function () { lay.call(this); for (let n = 0; n < this.count; n++) if (this.lk.array[n * 4 + 3] < 0.5) this.instanceMatrix.array.fill(0, n * 16, n * 16 + 15); }; }
    /** a camera of the shot: turn, height, distance, point looked at (metres of the stage), field */
    F.view = (yaw, h, d, l, f) => ({ p: F.W('forge', l[0] + Math.sin(yaw) * d, h, l[2] + Math.cos(yaw) * d), l: F.W('forge', ...l), f });
    /** the lens at once, without gliding: point, depth that stays sharp, strength */
    F.lens = (at, range, blur, c = F.cam(F.t)) => { const w = c.l.map((v, i) => v - c.p[i]), n = Math.hypot(...w), f = g.post.f; f.p = f.v.set(...at); f.range = f.r = range; f.want = f.blur = blur; f.z = w.reduce((s, v, i) => s + v / n * (at[i] - c.p[i]), 0); };
    /** a cleaner blur of the lens, without grain: number of samples, radius (part of the height of the picture; 0.0135 is the one of the game) */
    F.soft = (n, r) => { const P = g.post, build = P.build.bind(P); P.build = q => { build({ ...q, dof: q.dof && n }); P.q = q; if (P.mDof) P.mDof.fragmentShader = P.mDof.fragmentShader.replace('0.0135', r.toFixed(4)); }; P.free(); };
    F.soft(64, 0.0135);
    // from this far the bright hairs along the edges of the glass are thinner than a point: held lower, they draw a clean line instead of white dashes
    S.g.traverse(o => { const m = o.material, a = '(1.0 + 9.0*fw)', b = 'min(c, vec3(8.0))'; if (m?.fragmentShader?.includes(a) && m.fragmentShader.includes(b)) { m.fragmentShader = m.fragmentShader.replace(a, '(1.0 + 60.0*fw)').replace(b, 'min(c, vec3(1.5))'); m.needsUpdate = true; F.glints = (F.glints || 0) + 1; } });
    // three lights that the strike wakes up: at the contact, in the mouth of the kiln, around our pearl
    const kiln = g.ctx.isle.landmark.kiln, lamp = kiln.children.find(o => o.isSprite), light = (color, size, at) => { const s = lamp.clone(); s.material = lamp.material.clone(); s.material.color.set(color); s.material.opacity = 0; Object.assign(s.material, { blending: 5, blendEquation: 100, blendSrc: 204, blendDst: 201, blendEquationAlpha: 100, blendSrcAlpha: 200, blendDstAlpha: 201 }); /* leaves alpha alone: the lens reads its blur there */ s.scale.setScalar(size); s.position.set(...at); S.g.add(s); return s; };
    const T = F.top = theirs.position.clone(); T.y += theirs.body.scale.x / 2; const hot = light('#fff0d2', 3.4, [T.x, T.y + 0.05, T.z + 0.5]), fire = light('#ff8a34', 8.5, [-5.5, 2.0, -3.6]), gold = light('#ffb547', 1.5, [0, 0, 0]);
    // the hammer of the game, but the film plays it: it waits lower, it touches on picture 30, it leaves by the top
    const old = new Set(L().filter(o => o.isHammer)), leave = S.leave.bind(S), E = F.ease, M = F.mix, w = 0.44, fall = t => ((t - 0.88) / 0.12) ** 2;
    S.leave = (o, ...a) => o.isHammer ? Promise.resolve() : leave(o, ...a);
    F.after = (g, F, t) => { const h = F.ham; for (const c of [A, B]) if (c.hope) c.hope.visible = false; if (!F.live) return; F.lens(F.W('forge', 3.8, 2.8, 0.6), 1.9, 1);
      const y = t < 0.62 ? M(w + 2.4, w, E.out(t / 0.62)) : t < 0.72 ? w : t < 0.88 ? M(w, w + 0.32, E.sine((t - 0.72) / 0.16)) : t < 1 ? M(w + 0.32, 0, fall(t)) : t < 1.22 ? M(0, 0.24, E.out((t - 1) / 0.22)) : t < 1.75 ? M(0.24, 0.40, E.sine((t - 1.22) / 0.53)) : M(0.40, 4.2, E.io((t - 1.75) / 1.1));
      const up = t < 0.72 ? 1 : t < 0.88 ? M(1, 1.9, E.sine((t - 0.72) / 0.16)) : t < 1 ? M(1.9, 0, fall(t)) : M(0, 1, E.sine((t - 1) / 0.7));
      h.visible = t < 2.9; h.scale.setScalar(0.9); h.position.set(T.x + 0.1 * Math.min(1, y), T.y + y, T.z); h.arm.position.y = 0; h.arm.rotation.z = -0.24 * up;
      const a = t - 1 + 1e-6, on = a >= 0 ? 1 : 0; hot.material.opacity = on * 0.95 * Math.exp(-a * 9); fire.material.opacity = on * 0.75 * F.clamp(a / 0.1) * Math.exp(-Math.max(0, a - 0.1) * 1.3); next.spot(gold.position); gold.position.z += 0.3; gold.material.opacity = 0.42 * E.sine((t - 1.2) / 0.3) * (1 - 0.35 * E.sine((t - 1.7) / 1.2));
      const X = g.fx, ry = g.ctx.stage.rotation.y + 0.21; for (const j of F.sparks) if (X.life[j] > 0) X.look[j * 3 + 1] = Math.atan2(X.vel[j * 3 + 1], X.vel[j * 3] * Math.cos(ry) - X.vel[j * 3 + 2] * Math.sin(ry)); };
    // grains of light, thrown as the game throws them
    F.sparks = []; F.grain = (at, v, o) => { const p = F.pt ||= T.clone(); p.set(...F.W('forge', ...at)); const a = g.ctx.stage.rotation.y, i = g.fx.i; g.fx.emit(p, o.color, { ...o, v: [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)] }); return i; };
    let seed = 4001; F.rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
    F.mark = { btc: F.W('forge', 6.2, 4.31 - D, 0.6), sys: F.W('forge', 6.2, 1.72, 0.6), btcUp: F.W('forge', -0.1, 5.75 - D, 0.6), sysLow: F.W('forge', 3.78, 0.55, 0.6) };
    g.doHint(g.getHint()); await F.until(g => F.ham = L().find(o => o.isHammer && !old.has(o)), 6); F.ham.visible = false;
    F.ham.strike = (to, hit) => new Promise(r => { F.hit = () => { hit(); r(F.ham); }; }); await F.until(g => F.hit, 6); return 'glints ' + F.glints;
  },
  each: (g, F, t, i) => {
    const r = F.rnd, T = F.top;
    if (i === 30) { F.hit(); for (let n = 0; n < 30; n++) { const a = r(0, 6.283), s = r(1.6, 5.2); F.sparks.push(F.grain([T.x + Math.cos(a) * 0.3, T.y + 0.03, T.z + Math.sin(a) * 0.3], [Math.cos(a) * s, r(0.3, 3.4), Math.sin(a) * s * 0.7], { color: n % 3 ? '#ff7414' : '#ffb040', life: r(0.35, 0.9), size: r(0.34, 0.75), grav: -8, drag: 1.4, kind: 6, add: 0.15, k: 1.5 })); } }
    if (t > 1 && t < 3.8) for (let n = t < 1.4 ? 3 : i % 3 ? 0 : 1; n > 0; n--) F.grain([-5.5 + r(-0.9, 0.9), r(0.9, 2.6), -3.6 + r(-0.4, 0.4)], [r(0.1, 1.1), r(0.9, 2.6), r(0.2, 1.0)], { color: r() < 0.7 ? '#ff8a35' : '#ffc98a', life: r(1.2, 2.8), size: r(0.16, 0.32), grav: 0.2, drag: 0.5, add: 0.4, k: 2.4 });
  },
  cam: t => { const F = window.F, a = Math.max(0, t - 1), s = 0.05 * Math.exp(-9 * a) * Math.sin(50 * a); return F.view(0.21, 1.2 + s * 0.4, (t < 1 ? F.mix(14.7, 13.7, t) : F.mix(13.7, 13.2, F.ease.sine((t - 1) / 3.4))), [1.7, 2.41 + s, 0.6], 34); },
};
