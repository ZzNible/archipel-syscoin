// s02mission: the boat leaves towards the Observatory, still closed ; 2.5 the pale comet brightens once.
// The camera (CAM), the comet and the island are the same as in s12end: change them in both files or not at all
export default { id: 's02mission', sec: 4.5,
  pre: async (g, F) => {
    const P = g.player, st = P.g.pay.state, V3 = P.pos.constructor, E = F.ease, C = F.clamp, LM = g.world.isles.observatoire.landmark;
    // ---------- the same in s02 and s12 ----------
    const CAM = F.CAM = { eye: [8.014, 3.5, -113.141], yaw: 0.26054, pitch: 0.20944, f: 40 }, COMET = { at: [0.71, 0.20], tail: 27 };
    const cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch), cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw), n = new V3(sy * cp, sp, cy * cp), fw = new V3(sy, 0, cy), rt = new V3(-cy, 0, sy), up = new V3(-sy * sp, cp, -cy * sp), eye = new V3(...CAM.eye), H = Math.tan(CAM.f * Math.PI / 360), W = H * 16 / 9;
    F.ray = (x, y) => n.clone().addScaledVector(rt, (x * 2 - 1) * W).addScaledVector(up, (1 - y * 2) * H); // towards the point (x, y) of the picture, one metre deep
    F.eye = m => { const p = eye.clone().addScaledVector(fw, m); return { p: p.toArray(), l: p.addScaledVector(n, 20).toArray(), f: CAM.f }; }; // m metres further than the start
    const comet = (g.story || g.flight.story).comet, cm = comet.m.material, cu = cm.uniforms; { const h = F.ray(...COMET.at).normalize(), a = COMET.tail * Math.PI / 180, x = rt.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); x.addScaledVector(h, -x.dot(h)).normalize(); cu.uH.value.copy(h); cu.uX.value.copy(x); cu.uY.value.copy(new V3().crossVectors(h, x)); }
    cm.vertexShader = cm.vertexShader.replace('mix(-0.05,', 'mix(-0.14,').replace('position.y*0.17', 'position.y*0.32'); cm.needsUpdate = true; // a wider card, so that the glow of the head ends by itself
    let dome = null; (g.sky || g.scene).traverse(m => { if (m.isMesh && m.material.vertexShader?.includes('vD = position')) dome = m.material; }); // the painted clouds, turned without turning the light
    F.clouds = a => { dome.fragmentShader = dome.fragmentShader.replace('heaps(d, c, calm, px)', `heaps(vec3(${Math.cos(a).toFixed(5)}*d.x + ${Math.sin(a).toFixed(5)}*d.z, d.y, ${Math.cos(a).toFixed(5)}*d.z - ${Math.sin(a).toFixed(5)}*d.x), c, calm, px)`); dome.needsUpdate = true; };
    for (const o of [...g.world.group.children]) if (/^(birds|swallows|balloons|bouteille)$/.test(o.name) || o.isLine) o.removeFromParent(); // specks at this distance: gulls, the balloon and its rope, the bottle cut by the left edge
    // ---------- the end of a golden day ----------
    F.clouds(1.55); g.env.sunAz = 1.85; F.hour(0.33); LM.open(0); LM.setLit(0); LM.inside(0); LM.turn(0.06, 5);
    // the way of the boat: metres to the right of the camera, metres ahead, height of the keel ; k = 0..1
    const way = [[7.2, 17, 2.35], [5.4, 28, 3.6], [7.5, 39.5, 8.3]]; F.boat = { p: [0, 0, 0], yaw: 0 };
    F.fly = k => { const q = (i, a = way) => (1 - k) ** 2 * a[0][i] + 2 * k * (1 - k) * a[1][i] + k * k * a[2][i], d = i => 2 * (1 - k) * (way[1][i] - way[0][i]) + 2 * k * (way[2][i] - way[1][i]), p = eye.clone().addScaledVector(rt, q(0)).addScaledVector(fw, q(1)), h = rt.clone().multiplyScalar(d(0)).addScaledVector(fw, d(1)); F.boat = { p: [p.x, q(2), p.z], yaw: Math.atan2(h.x, h.z), up: Math.atan2(d(2), Math.hypot(d(0), d(1))) }; };
    const beat = t => Math.sin(t * 3.75 + 0.5); F.lean = null;
    g.flight.cine.title = (dt, t) => { const u = F.t, B = (F.fly(C(u / 4.6, 0, 1.05)), F.boat); P.bank = F.lean ?? 0.26 + 0.06 * Math.sin(u * 1.1); P.yaw = B.yaw; P.pitch = 0; P.pos.set(B.p[0], B.p[1] - 0.06 * beat(u), B.p[2]); P.speed = 14; P.boosting = 0; P.climbing = 0.2; P.heading(); P.roll = P.bank * 0.45; P.g.rotation.set(-B.up * 0.7, P.yaw, P.roll); P.show(dt, t); P.g.pilot?.look(null); return P.pos; };
    // the lantern must be found at once, even small: a deeper gold in the pearl, a warm air around it
    const [pearl, , , halo] = P.g.pay.children, gold = pearl.material.uniforms, lamp = P.g.children.find(o => o.isPointLight), aura = halo.clone(); aura.material = halo.material.clone(); aura.material.blending = 1; aura.material.color.set('#ffb62e'); aura.renderOrder = -1; aura.scale.setScalar(1.6); P.g.pay.add(aura);
    F.after = (g, F, t) => { aura.position.y = pearl.position.y; aura.material.opacity = 0.85; gold.uG.value = 1.8; gold.uGlow.value = 0.5; if (lamp) lamp.intensity = 8;
      const a = F.mix(0.30, 0.17, t / 4), b = beat(t); for (const f of P.g.tips) f.p.rotation.set(0.12 - 0.16 * Math.cos(t * 3.75 + 0.5), 0, f.s * (0.14 + a * b));
      const on = E.out((t - 2.5) / 0.3), off = E.sine((t - 2.95) / 1.1), k = on * (1 - off * 0.62); comet.k.value = 0.62 + 0.38 * k; comet.s.value = 0.95 + 0.17 * k; comet.m.visible = true; }; // 2.5: once
    F.focus = () => F.boat.p; F.mark = () => ({ boat: F.boat.p }); st.rise = st.up = 0;
    F.t = 0; F.lean = 0.5; await F.wait(2.2); F.lean = null; await F.wait(0.8); F.cam = () => F.eye(0); for (let i = 0; i < 5; i++) await F.step(1 / 30, true);
  },
  each: () => {},
  cam: t => window.F.eye(2 * window.F.ease.sine(t / 5.4) + 0.25 * t / 4.5), // two metres forward, already moving
};
