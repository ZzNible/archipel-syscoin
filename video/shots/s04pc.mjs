// Shot 4, the computer: the real interface, first gesture of the Forge. Film with --size 1280x720 (2560x1440 pictures), --lang fr and --lang en.
// The same with --noui --size 1920x1080 gives the same framing without the interface. Film both, and shot 5, in the same quality (--q high): the bushes and the far mountains depend on it.
// The finger is recorded in track.json (touch), so are the centre of the pearl and the top of its edge (marks: pearl, edge).
export default { id: 's04pc', hash: 'forge', sec: 4.5, ui: true, dpr: 2,
  pre: async (g, F) => {
    g.ratio = () => innerWidth > 1600 ? 1.5 : Math.max(1, devicePixelRatio); g.resize(); // one point of the picture for one point of the screen, because the editor enlarges it; 1.5 is enough at 1920x1080 (the version without interface)
    await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /clé|key/i.test(F.obj())); F.hour(0.47); await F.wait(2.2);
    /** a cleaner blur of the lens, without grain: number of samples, radius (part of the height of the picture; 0.0135 is the one of the game) */
    F.soft = (n, r) => { const P = g.post, build = P.build.bind(P); P.build = q => { build({ ...q, dof: q.dof && n }); P.q = q; if (P.mDof) P.mDof.fragmentShader = P.mDof.fragmentShader.replace('0.0135', r.toFixed(4)); }; P.free(); };
    F.soft(64, 0.0135);
    const css = document.createElement('style'); css.textContent = '[data-side=hint],#toast{visibility:hidden!important}'; document.head.append(css);
    g.ctx.stage.traverse(o => { if (o.isPearl) F.pearl = o; if (o.isKey) F.key = o; });
    // the finger and the dotted way of the game's own help stay hidden: only one finger, the one that plays
    const help = g.ctx._stage.g.children.filter(o => o.isThread || o.material?.uniforms?.uFill && o.material.uniforms.uDown);
    // the gesture, in metres of the stage: the finger takes the ring of the key and brings its tip to the skin of the pearl
    F.U = innerHeight / 720; // the distances of the finger are written for 1280x720
    const P = F.pearl, K = F.key, GRAB = -0.2, touch = P.position.clone(); touch.x -= 0.63;
    F.px = p => { const w = P.parent.localToWorld(p.clone()); return F.screen([w.x, w.y, w.z]); }; F.hold = p => F.px(p.clone().setX(p.x + GRAB)); F.touch0 = touch;
    // the lens stands at its place from the first picture on (it only glides on painted pictures, so it would come late)
    F.lens = () => { const f = g.post.f; if (f.p) { f.z = g.post.depthOf(f.v); f.r = f.range; f.blur = f.want; } };
    F.after = (g, F, t) => { F.lens(); P.ball.material.uniforms.uG.value = 1.5; for (const o of help) o.visible = false; if (F.live && !F.free && K.position.x > touch.x) K.position.x = touch.x; };
    F.way = t => { const k = F.ease.sine((t - 0.85) / 1.9), a = F.from ||= F.hold(K.position), b = F.hold(touch); return { x: F.mix(a[0], b[0], k), y: F.mix(a[1], b[1], k) - Math.sin(Math.PI * k) * 20 * F.U }; };
    F.mark = () => ({ pearl: F.at(P), edge: F.at(P).map((v, i) => v + (i === 1 ? P.r : 0)) });
    K.position.x -= 0.6; // a longer way for the finger
    return 'lens ' + JSON.stringify([!!g.post.f.p, g.post.f.z, g.post.f.range, g.post.f.want].map(v => typeof v === 'number' ? +v.toFixed(2) : v)) + ' ' + F.where() + ' help ' + help.length + ' key ' + F.px(K.position).map(Math.round) + ' pearl ' + F.screen(F.at(P)).map(Math.round) + ' radius ' + g.getHint().to.radius;
  },
  each: (g, F, t, i) => {
    const h = g.getHint(); if (i === 0 && h) { const b = F.hold(F.touch0), p = F.screen(F.at(F.pearl)); h.to.radius = Math.hypot(b[0] - p[0], b[1] - p[1]) * 1.06; h.drag.tol = 60 * Math.max(1, F.U); /* the game counts in points: a larger picture needs a larger reach, or the finger misses the key */ }
    if (i < 13) return; // 0.43: the finger comes, 0.80: it presses, 1.0 to 3.4: it slides, 3.40: it lets go, 4.00: the key has turned (sound 'ring')
    if (i < 24) { const q = F.way(0), k = 1 - F.ease.out((t - 0.43) / 0.33); F.finger({ x: q.x + 34 * k * F.U, y: q.y + 46 * k * F.U, down: false }); }
    else if (i < 102) F.finger({ ...F.way(t), down: true });
    else if (i < 111) { F.free = true; F.finger({ x: F.hand.x + 1.5 * F.U, y: F.hand.y + 3 * F.U, down: false }); }
    else if (F.hand) F.finger(null);
  },
};
