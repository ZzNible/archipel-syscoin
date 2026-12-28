// s03c: the lantern and its pearl always stand at the same place of the picture; behind them, the kiln of the Forge against the setting sun.
// The three files s03a, s03b, s03c are the same but for F.spot: same boat, same eye, same breath of the sea, another island, a later hour
export default { id: 's03c', sec: 1.2,
  pre: async (g, F) => {
    // the island ; the point one looks at (stage metres) ; the side the eye stands on (0 = the front of the island) ; how far ; height of the boat ; hour ; how far the light turns to the left ; second of the passage at which this picture starts
    F.spot = { isle: 'forge', at: [-8.8, 6.7, -7.6], side: 2.47, far: 60.5, up: 1.4, hour: 0.45, turn: -0.07, t0: 2 };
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
    // the sun, half hidden by the rock: a whole disc would shine more than the pearl
    g.env.sunAz += 0.042; g.env.pose = () => [F.spot.turn, F.spot.turn]; g.world.isles[F.spot.isle].landmark.setLit?.(1); F.put(); F.cam = F.eye; await F.wait(5); F.hour(F.spot.hour);
    // long grass on a bare ledge of the shore, on the left: copies of the tufts that grow there, each at the place where the eye sees the ledge
    const E = F.eye(0), p0 = V(...E.p), d0 = V(...E.l).sub(p0), R = V(0, 0, 0).crossVectors(d0, V(0, 1, 0)).normalize(), U = V(0, 0, 0).crossVectors(R, d0), tv = Math.tan(E.f * Math.PI / 360), th = tv * innerWidth / innerHeight, W = g.world, T = [], at = [];
    const hit = (x, y) => { const q = d0.clone().addScaledVector(R, (x - 0.5) * 2 * th).addScaledVector(U, (0.5 - y) * 2 * tv).normalize(); for (let k = 3; k < 90; k += 0.05) { const p = p0.clone().addScaledVector(q, k); if (W.heightAt(p.x, p.z) > p.y) return p; } return null; };
    const near = (m, L, far) => { const a = m.instanceMatrix.array, v = V(0, 0, 0); let best = [1e9, 0]; for (let i = 0; i < m.instanceMatrix.count; i++) { const D = v.fromArray(a, i * 16 + 12).distanceTo(L) + far(i); if (D < best[0]) best = [D, i]; } return best; };
    W.isles.forge.group.traverse(o => { if (o.isInstancedMesh && o.name === 'tuft') T.push(o); });
    for (let i = 0; i < 26; i++) at.push([0.150 + i * 0.0064, 0.648 + 0.030 * (i * 37 % 11) / 11, 0.62 + 0.45 * (i * 53 % 13) / 13]); at.push([0.186, 0.684, 0.7], [0.197, 0.690, 0.75], [0.209, 0.686, 0.7], [0.221, 0.682, 0.65]);
    const mid = hit(0.23, 0.66), src = mid && T.sort((a, b) => near(a, a.parent.worldToLocal(mid.clone()), () => 0)[0] - near(b, b.parent.worldToLocal(mid.clone()), () => 0)[0])[0];
    if (src) { const im = new src.constructor(src.geometry, src.material, at.length), M = im.matrix.clone(), c = src.material.color.clone(); let n = 0;
      for (const [x, y, size] of at) { const p = hit(x, y); if (!p) continue; const L = src.parent.worldToLocal(p), i = near(src, L, i => (i * 7919 + n * 104729) % 97 / 97 * 3)[1]; M.fromArray(src.instanceMatrix.array, i * 16); const k = size / Math.hypot(...M.elements.slice(0, 3)); for (let j = 0; j < 12; j++) M.elements[j] *= k; M.setPosition(L.x, L.y - 0.06, L.z); im.setMatrixAt(n, M); if (src.instanceColor) im.setColorAt(n, c.fromArray(src.instanceColor.array, i * 3)); n++; }
      im.count = n; im.receiveShadow = true; im.frustumCulled = false; src.parent.add(im); }
    // the lens is set by hand: left alone it would glide during the whole second. Then a few pictures for nothing: the mirror of the sea and the shadows are only complete from the second one on
    F.lens = () => { F.sharp = { at: F.at(pay), range: 1.2, blur: F.rig.blur }; Object.assign(g.post.f, { z: F.pose.deep, r: 1.2, blur: F.rig.blur }); };
    for (let i = 0; i < 4; i++) { F.lens(); await F.step(1 / 30, true); }
  },
  each: (g, F) => F.lens(),
  cam: t => window.F.eye(t),
};
