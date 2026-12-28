// s07written: columns of blocks stand on the open sea; the same page falls on every one of them at the same moment, and our payment is in it
export default { id: 's07written', sec: 4.5,
  pre: async (g, F) => {
    const S = g.story, P = g.player, V = (x, y, z) => P.pos.clone().set(x, y, z), halo0 = P.g.pay.children[3];
    // the set of the prologue, opened again with our numbers (the page that falls in this shot is 4001) and with more columns: [aside for each metre ahead, metres ahead]. None stands low on the left: the caption is there; none stands behind the nearest one: it keeps a clean outline
    S.scene(0); S.scene(1); const Books = S.books.constructor, L = S.books.at; L.splice(0, 99, [0.367, 80], [0.5275, 114], [-0.4, 150], [-0.1, 162], [-0.56, 172], [-0.24, 186], [0.469, 196], [-0.47, 240], [-0.155, 262], [-0.32, 278], [-0.02, 304], [-0.52, 366], [-0.421, 352], [-0.2, 384], [0.05, 410], [0.512, 420], [-0.28, 446], [-0.049, 470], [-0.491, 500], [0.456, 560], [-0.17, 566], [-0.345, 590]);
    S.books.free(); const B = F.B = S.books = new Books(g, false, 3996); S.look(1); F.base = S.e.clone().setY(0); F.dir = S.d.clone(); F.side = V(-F.dir.z, 0, F.dir.x); g.scene.add(B);
    /** the framing: the nearest column stands `a` metres ahead, its top block lands at (x, y) of the screen, the horizon at hz */
    F.see = (a, x, y, hz, f, go = 0) => { const tv = Math.tan(f * Math.PI / 360), th = tv * innerWidth / innerHeight, pit = Math.atan((hz - 0.5) * 2 * tv), el = Math.atan((0.5 - y) * 2 * tv) + pit; return { a, f, s: -(x - 0.5) * 2 * th * a, h: 2.5 + 3 * 5.05 - a * Math.tan(el), up: Math.tan(pit), go }; };
    F.view = F.see(18.5, 0.68, 0.40, 0.60, 38, 1.4); B.stand(F.base, F.dir, F.view.a);
    // a page slows down before it lands (in the game it falls at one speed), and the column gives a little under its weight
    F.bob = 0; B.page = i => { const u = i - B.s, late = i === B.want + 3 ? B.fall : 0, k = Math.min(1, Math.max(0, (late - 0.55) / 0.45)); return { y: 2.5 + u * 5.05 + late ** 1.6 * 17 + (B.rise - 1) * 24.2 + F.bob, k: u > 3.98 ? 0 : 1 - k * k * (3 - 2 * k) }; };
    // our pearl is in every copy: a small light in the same block of each far column, a wider one around the pearl of the nearest
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), r = x.createRadialGradient(54, 48, 4, 64, 64, 60); r.addColorStop(0, '#fff0bd'); r.addColorStop(0.35, '#ffc94e'); r.addColorStop(0.85, '#f39517'); r.addColorStop(1, 'rgba(243,149,23,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128);
    const map = new halo0.material.map.constructor(cv); map.colorSpace = halo0.material.map.colorSpace; const lamp = (color, ball, order) => { const s = halo0.clone(); s.material = halo0.material.clone(); s.material.color.set(color); if (ball) { s.material.map = map; s.material.blending = 1; } s.renderOrder = order; s.visible = false; B.add(s); return s; };
    F.far = L.map(([a, z]) => ({ x: a * z, z, core: lamp('#ffffff', true, 5), halo: lamp('#ff9a2e', false, 6) })); F.near = lamp('#ffa733', false, 6);
    F.after = (g, F) => {
      const q = B.page(5), b = B.near.find(b => b.at === 5), on = b ? q.k : 0; P.g.visible = false;
      for (const l of F.far) { const k = on * (1 - 0.2 * Math.min(1, l.z / 600)), w = Math.min(3.1, 1.4 + l.z * 0.0085) /* larger far away: it must be seen on a phone */, d = w * Math.max(on, 0.05); l.core.position.set(l.x, q.y - (1.55 - 0.4 * w) * on, B.ahead - l.z + 1.9 * on); l.halo.position.copy(l.core.position); l.core.scale.setScalar(d); l.halo.scale.setScalar(d * (3.2 + 2 * B.flash)); l.core.material.opacity = k; l.halo.material.opacity = k * (0.12 + 0.45 * B.flash); l.core.visible = l.halo.visible = k > 0.01; }
      if (b) { b.lit(B.flash * 0.22); b.spot(F.near.position); F.near.position.z += 0.9; F.near.scale.setScalar(4.2 + 0.3 * Math.sin(F.t * 1.9) + 3.4 * B.flash); F.near.material.opacity = on * (0.42 + 0.5 * B.flash); } F.near.visible = on > 0.01;
    };
    // dusk: the sun has just gone down on the right, out of the picture; deeper colours, no shafts of light around the column
    g.gaze = 'observatoire'; g.env.sunAz = 1.13 + 0.9; F.hour(0.55); const look = [0.002, 0.003, 0.006, 1.008, 1.0, 0.988, 0.28, 1.35, 0.48, 0.22, 0.9, 0]; Object.assign(g.post, { _lk: 'sea', _to: look, lk: look.slice(), _place: g.post.place() });
    // the first page has fallen, every column has risen; the next one starts at picture 26 and lands at picture 60
    await F.wait(6.6); B.t = 7.215; F.cam = t => F.eye(t); F.eye = t => { const v = F.view, p = F.base.clone().addScaledVector(F.side, v.s + v.go * (t / 4 - 0.5)).setY(v.h), l = p.clone().addScaledVector(F.dir, 40); l.y += 40 * v.up; return { p: p.toArray(), l: l.toArray(), f: v.f }; };
    const lay = B.lay; B.lay = () => lay.call(B, 0); F.t = 0; await F.wait(0.2);
    // the lens is set by hand: left alone it would glide during the first second. Then a few pictures for nothing: the mirror of the sea and the shadows are only complete from the second one on
    F.lens = () => { const v = F.view; F.sharp = { at: [F.base.x + F.dir.x * v.a, v.h, F.base.z + F.dir.z * v.a], range: 14, blur: 0.25 }; Object.assign(g.post.f, { z: v.a, r: 14, blur: 0.25 }); };
    for (let i = 0; i < 4; i++) { F.lens(); await F.step(1 / 30, true); } B.lay = lay;
    // from now on the columns go down by one page as softly as a lift
    F.sink = 1; Object.defineProperty(B, 's', { get: () => F.sink, set: () => {} });
  },
  each: (g, F, t, i) => { F.sink = 1 + F.ease.io(F.clamp((t - 0.85) / 1.12)); F.bob = t > 2 ? -0.28 * Math.exp(-4.5 * (t - 2)) * Math.sin(9 * (t - 2)) : 0;
    const B = F.B, b = B.near.find(b => b.at === 5); B.t = Math.min(B.t, 11); /* no other page after ours */ if (b && !F.gold) { F.gold = b; b.show(5, true); b.u.uGold.value = 1.4; }
    // they land: a soft wave of light leaves our pearl
    if (i === 60) g.post.pulse(0.28, g.player.pos.clone().set(...F.at(F.near))); F.mark = { pearl: F.at(F.near) };
    F.lens(); },
  cam: t => window.F.eye(t),
};
