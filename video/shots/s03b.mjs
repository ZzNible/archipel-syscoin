// s03b: the lantern and its pearl always stand at the same place of the picture; behind them, the garden of Pali, its round gate and its cherry tree.
// The three files s03a, s03b, s03c are the same but for F.spot: same boat, same eye, same breath of the sea, another island, a later hour
export default { id: 's03b', sec: 1.2,
  pre: async (g, F) => {
    // the island ; the point one looks at (stage metres) ; the side the eye stands on (0 = the front of the island) ; how far ; height of the boat ; hour ; how far the light turns to the left ; second of the passage at which this picture starts
    F.spot = { isle: 'pali', at: [-7.8, 4.9, -8], side: 3.05, far: 46, up: 1.4, hour: 0.40, turn: 0.5, t0: 1 };
    // the eye, seen from the pearl: angle from the stern towards the left side, metres, height ; the pearl and the monument on the screen ; lens ; speed of the boat in metres a second ; softness of what is far
    F.rig = { a: 0.84, d: 3.6, up: 0.05, x: 0.66, y: 0.585, mx: 0.32, f: 31, v: 2.2, blur: 0.28 };
    const P = g.player, S = 1.15, V = (x, y, z) => P.pos.clone().set(x, y, z), pay = P.g.pay, glass = pay.children[1].children[2];
    // the glass of the lantern is clear in its middle: it washed the gold out
    glass.material.fragmentShader = glass.material.fragmentShader.replace('0.03 + 0.72*f', '0.60*f*f'); glass.material.needsUpdate = true;
    /** from the framing to the place of the boat: the pearl falls at (x, y) of the screen, the monument at mx */
    F.put = () => {
      const s = F.spot, r = F.rig, I = g.world.isles[s.isle], tv = Math.tan(r.f * Math.PI / 360), th = tv * innerWidth / innerHeight, pearl = V(0, pay.position.y + 0.212, pay.position.z).multiplyScalar(S);
      const eye = pearl.clone().add(V(Math.sin(r.a) * r.d, r.up, -Math.cos(r.a) * r.d)), d = pearl.clone().sub(eye), X = (r.x - 0.5) * 2 * th, Y = (0.5 - r.y) * 2 * tv, q = d.y / d.length() * Math.sqrt(1 + X * X + Y * Y), pit = Math.asin(q / Math.sqrt(1 + Y * Y)) - Math.atan(Y);
      const rel = Math.atan2(d.x, d.z) + Math.atan(X / (Math.cos(pit) - Y * Math.sin(pit))), M = V(...s.at); I.stage.updateWorldMatrix(true, false); I.stage.localToWorld(M);
      const w = s.side + I.spec.ry, cam = Math.PI + w - Math.atan((0.5 - r.mx) * 2 * th / Math.cos(pit)), yaw = cam - rel, c = Math.cos(yaw), n = Math.sin(yaw), at = V(M.x + Math.sin(w) * s.far - (eye.x * c + eye.z * n), s.up, M.z + Math.cos(w) * s.far - (eye.z * c - eye.x * n));
      F.pose = { at, yaw, deep: d.length() / Math.sqrt(1 + X * X + Y * Y), eye: V(eye.x * c + eye.z * n, eye.y, eye.z * c - eye.x * n), dir: V(Math.sin(cam) * Math.cos(pit), Math.sin(pit), Math.cos(cam) * Math.cos(pit)) }; F.hour(s.hour);
    };
    /** where the boat is at second t: straight on, with a slow breath that goes on from one picture to the next */
    F.boat = t => { const p = F.pose, k = F.spot.t0 + t; return p.at.clone().add(V(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(F.rig.v * (t - 0.5))).setY(p.at.y + Math.sin(k * 1.5) * 0.05); };
    // the opening voyage of the title is replaced by this one
    g.flight.cine.title = (dt, t) => { const k = F.spot.t0 + F.t; P.pos.copy(F.boat(F.t)); P.yaw = F.pose.yaw; P.pitch = P.bank = P.climbing = P.boosting = 0; P.speed = 12; P.heading(); P.g.rotation.set(Math.sin(k * 1.1 + 0.6) * 0.008, P.yaw, Math.sin(k * 0.9) * 0.012); P.show(dt, t, {}); return P.pos; };
    // a little more gold in the pearl: behind glass, in front of a grey rock, it must be the first thing seen
    F.gold = 1.4; F.after = () => { const u = pay.children[0].material.uniforms; if (u?.uG) u.uG.value = F.gold; F.mark = { pearl: F.at(pay.children[0]) }; };
    // the eye is in its place before the first picture: the fine or the coarse form of each thing is chosen for it
    F.eye = t => { const p = F.boat(t).add(F.pose.eye); return { p: p.toArray(), l: p.clone().add(F.pose.dir).toArray(), f: F.rig.f }; };
    g.env.pose = () => [F.spot.turn, F.spot.turn]; g.world.isles[F.spot.isle].landmark.setLit?.(1); F.put(); F.cam = F.eye; await F.wait(5); F.hour(F.spot.hour);
    // the lens is set by hand: left alone it would glide during the whole second. Then a few pictures for nothing: the mirror of the sea and the shadows are only complete from the second one on
    F.lens = () => { F.sharp = { at: F.at(pay), range: 1.2, blur: F.rig.blur }; Object.assign(g.post.f, { z: F.pose.deep, r: 1.2, blur: F.rig.blur }); };
    for (let i = 0; i < 4; i++) { F.lens(); await F.step(1 / 30, true); }
  },
  each: (g, F) => F.lens(),
  cam: t => window.F.eye(t),
};
