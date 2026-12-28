// Shot 4, the phone held upright, at the same step: nobody touches it. Film with --size 390x844 (780x1688 pictures), --lang fr and --lang en.
export default { id: 's04phone', hash: 'forge', sec: 4.5, ui: true, dpr: 2, touch: true,
  pre: async (g, F) => {
    g.ratio = () => Math.max(1, devicePixelRatio); g.resize();
    await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /clé|key/i.test(F.obj())); F.hour(0.47); await F.wait(2.2);
    /** a cleaner blur of the lens, without grain: number of samples, radius (part of the height of the picture; 0.0135 is the one of the game) */
    F.soft = (n, r) => { const P = g.post, build = P.build.bind(P); P.build = q => { build({ ...q, dof: q.dof && n }); P.q = q; if (P.mDof) P.mDof.fragmentShader = P.mDof.fragmentShader.replace('0.0135', r.toFixed(4)); }; P.free(); };
    F.soft(64, 0.0135);
    const css = document.createElement('style'); css.textContent = '[data-side=hint],#toast{visibility:hidden!important}'; document.head.append(css);
    g.ctx.stage.traverse(o => { if (o.isPearl) F.pearl = o; if (o.isKey) F.key = o; });
    // one empty normal at the pole of the ball gives a white dot: fill it
    { const G = F.pearl.ball.geometry, n = G.attributes.normal, q = G.attributes.position; for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, Math.sign(q.getY(i)), 0); n.needsUpdate = true; }
    const help = g.ctx._stage.g.children.filter(o => o.isThread || o.material?.uniforms?.uFill && o.material.uniforms.uDown);
    // the lens stands at its place from the first picture on (it only glides on painted pictures, so it would come late)
    F.after = () => { F.pearl.ball.material.uniforms.uG.value = 1.5; const f = g.post.f; if (f.p) { f.z = g.post.depthOf(f.v); f.r = f.range; f.blur = f.want; } for (const o of help) o.visible = false; };
    F.mark = () => ({ pearl: F.at(F.pearl), edge: F.at(F.pearl).map((v, i) => v + (i === 1 ? F.pearl.r : 0)) });
    return F.where() + ' help ' + help.length + ' pearl ' + F.screen(F.at(F.pearl)).map(Math.round) + ' key ' + F.screen(F.at(F.key)).map(Math.round) + ' ' + innerWidth + 'x' + innerHeight + ' portrait ' + g.ctx.portrait;
  },
  each: () => {},
};
