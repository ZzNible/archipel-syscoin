// s01pearl: the poster (picture 0), then the golden pearl goes home into its lantern.
// 0.2 to 1.6 one beat of the wings ; 3.2 to 4.1 the pearl sinks ; 4.2 the brass cap closes on it
export default { id: 's01pearl', sec: 5.5,
  pre: async (g, F) => {
    const P = g.player, pay = P.g.pay, st = pay.state, [pearl, cup, , halo] = pay.children, cap = cup.children[1], S = P.g.scale.x, lamp = P.g.children.find(o => o.isPointLight), M = pearl.material, gold = M.uniforms, E = F.ease, C = F.clamp;
    // the picture: where the eye stands (D metres from the lighthouses, looking along v), the lens f, the place of the pearl (sx, sy), the eye `up` metres above it
    const K = F.K = { isle: 'phares', D: 110, v: 1.65, ix: 0.215, y: 7, a: 18, d0: 3.4, d1: 1.943, f: 50, sx0: 0.72, sx1: 0.74, sy0: 0.40, sy1: 0.45, up0: -0.9, up1: -0.14, sun: -0.15, hour: 0.3, blur0: 0.05, blur1: 0.42, wing: 0.28 };
    F.setup = () => { g.env.sunAz = K.sun; F.hour(K.hour); const w = Math.tan(K.f * Math.PI / 360) * 16 / 9, c = g.world.isles[K.isle].pos, look = K.v + Math.atan((K.ix * 2 - 1) * w), to = look - Math.atan((K.sx0 * 2 - 1) * w); F.e0 = [c.x - Math.sin(K.v) * K.D, K.y, c.z - Math.cos(K.v) * K.D]; F.to = to;
      F.high = [F.e0[0] + Math.sin(to) * K.d0, K.y - K.up0, F.e0[2] + Math.cos(to) * K.d0]; F.low = [F.high[0], F.high[1] - 0.58 * S, F.high[2]]; const yaw = to + Math.PI - K.a * Math.PI / 180, z = pay.position.z * S; F.boat = { yaw, p: [F.high[0] - Math.sin(yaw) * z, F.high[1] - (0.792 + pay.position.y) * S, F.high[2] - Math.cos(yaw) * z] }; }; F.setup();
    { const out = []; g.world.group.traverse(o => { if (/^(birds|swallows|pools|water)$/.test(o.name)) out.push(o); }); out.forEach(o => o.removeFromParent()); } // a gull is a speck beside the title ; ponds are not blurred by the lens and make white strokes on the far shore
    // the boat rests on the air, held there by hand instead of running along the loop of the title
    g.flight.cine.title = (dt, t) => { const B = F.boat; P.bank = 0; P.yaw = B.yaw; P.pitch = 0; P.pos.set(B.p[0], B.p[1] + Math.sin(F.t * 0.9 + 0.4) * 0.030 - 0.012, B.p[2]); P.speed = 9; P.boosting = P.climbing = 0; P.heading(); P.roll = Math.sin(F.t * 0.6) * 0.014; P.g.rotation.set(0, P.yaw, P.roll); P.show(dt, t); P.g.pilot?.look(F.t > 2.9 ? P.pos.clone().set(...F.at(pearl)) : null); return P.pos; };
    // the nacre of the pearl for a close picture: a wide satin sheen around its small window of light, a warm edge ; and a thin golden aura behind it
    M.fragmentShader = M.fragmentShader.replace('if (uSign > 0.0) c = signed_', '{ float s_ = max(dot(reflect(v, n), uKeyDir), 0.0), r_ = 1.0 - clamp(-dot(v, n), 0.0, 1.0); c += vec3(1.0, 0.94, 0.80)*(pow(s_, 11.0)*0.38 + pow(s_, 45.0)*0.40) + vec3(1.0, 0.74, 0.40)*r_*r_*r_*0.30; } if (uSign > 0.0) c = signed_'); M.needsUpdate = true;
    const aura = halo.clone(); aura.material = halo.material.clone(); aura.material.blending = 1; aura.material.color.set('#ffb62e'); aura.renderOrder = -1; pay.add(aura);
    // eye e, point c seen at (sx, sy) of the picture, horizon level
    F.aim = (e, c, sx, sy, f) => { const h = Math.tan(f * Math.PI / 360), w = h * 16 / 9, X = sx * 2 - 1, Y = 1 - sy * 2, v = [c[0] - e[0], c[1] - e[1], c[2] - e[2]]; let a = Math.atan2(v[0], v[2]) + Math.atan(X * w), b = Math.atan2(v[1], Math.hypot(v[0], v[2])) - Math.atan(Y * h), n = [0, 0, 0]; for (let i = 0; i < 9; i++) { const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b); n = [sa * cb, sb, ca * cb]; const z = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], x = (-ca * v[0] + sa * v[2]) / z, y = (-sa * sb * v[0] + cb * v[1] - ca * sb * v[2]) / z; a += (X * w - x) * 0.8; b += (y - Y * h) * 0.8; } return { p: e, l: [e[0] + n[0] * 20, e[1] + n[1] * 20, e[2] + n[2] * 20], f }; };
    { const a = cap.material, m = a.clone(); m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; m.side = 2; cap.material = m; } // the lid is seen from inside while it is open
    // the forestay passes through the place of the pearl: its points are folded together at the bow, out of sight
    F.cap0 = cap.position.y; F.stay = 0; P.g.traverse(o => { const a = o.geometry?.attributes, k = a?.aK, p = a?.position; if (!k) return; let i = 0; while (i < k.count && !(k.getX(i) === 6 && k.getZ(i) === 2)) i++; for (const q of [[0, 0.7, 2.44], [-0.86, 0.42, 0.295]]) for (let y = 99; i < k.count && k.getZ(i) === 2 && p.getY(i) < y + 0.5; i++) { y = p.getY(i); p.setXYZ(i, ...q); F.stay++; } p.needsUpdate = true; }); // the second one is the left shroud, seen behind the pearl
    F.push = t => E.io(t / 5.8); F.tilt = t => E.sine((t - 1.7) / 3.2); F.sink = t => E.sine((t - 3.2) / 0.9); F.dist = t => F.mix(K.d0, K.d1, F.push(t));
    F.after = (g, F, t) => { const s = F.sink(t), d = F.dist(t), u = C((t - 0.2) / 1.4), beat = Math.sin(Math.PI * u) ** 2, shut = E.in((t - 3.88) / 0.32), hop = t > 4.2 ? Math.sin(C((t - 4.2) / 0.16) * Math.PI) * 0.05 : 0, warm = E.sine((t - 4.15) / 0.55), k = F.mix(1.75 * d / K.d0, 1, s);
      pearl.position.y = 0.212 + 0.58 * (1 - s) + Math.sin(t * 1.3 + 0.6) * 0.016 * (1 - s); pearl.scale.setScalar(k); cap.rotation.x = -hop; { const r = 1 - C((t - 3.1) / 1.1); cap.position.y = F.cap0 + 2.2 * (r * 0.2 + r * r * r * 0.8); cap.visible = t > 3.12; } /* the lid comes down from the sky, above the picture until then, and sits on the lantern */
      halo.position.y = aura.position.y = pearl.position.y + 0.01; halo.scale.setScalar(F.mix(1.5, 1.08, s) * k * (1 + 0.08 * warm)); halo.material.opacity = 0.3 + 0.12 * warm; // smaller at the end: it must not whiten the coat of the pilot
      aura.scale.setScalar(1.09 * k); aura.material.opacity = 0.85 * (1 - 0.65 * s);
      gold.uG.value = 1.62; gold.uGlow.value = 0.06 + 0.22 * warm; if (lamp) lamp.intensity = 0.4 + 2.2 * warm;
      for (const f of P.g.tips) f.p.rotation.set(0.30 + 0.20 * Math.sin(2 * Math.PI * u) * (u < 1 ? 1 : 0), 0, f.s * (K.wing - 0.30 * beat + 0.012 * Math.sin(t * 1.1))); };
    F.sharp = t => ({ at: F.mix(F.high, F.low, F.sink(t)), range: 2.5 + 0.5 * (1 - F.push(t)), blur: F.mix(K.blur0, K.blur1, E.sine((t - 0.6) / 3.2)) }); F.focus = () => F.boat.p;
    { const post = g.post, old = post.animate.bind(post); post.animate = dt => { const f = post.f; if (F.sharp && f.p) { f.blur = Math.max(0.021, f.want); f.r = f.range; f.z = post.depthOf(f.v); } old(dt); }; } // the focus is where the shot says, at once: same picture in the preview and in the film
    F.eye = t => { const k = F.push(t), q = F.tilt(t), d = F.dist(t), c = F.mix(F.high, F.low, q), y = F.mix(K.y, F.low[1] + K.up1, k); return F.aim([F.high[0] - Math.sin(F.to) * d, y, F.high[2] - Math.cos(F.to) * d], c, F.mix(K.sx0, K.sx1, q), F.mix(K.sy0, K.sy1, q), K.f); };
    F.mark = () => ({ pearl: F.at(pearl) });
    st.rise = st.up = 1; P.place(P.pos.clone().set(...F.boat.p), F.boat.yaw); F.t = 0; await F.wait(2.5); F.cam = F.eye; for (let i = 0; i < 5; i++) await F.step(1 / 30, true); // light, shadows and reflection are settled in picture 0
  },
  each: (g, F, t, i) => { const s = g.player.g.pay.state; s.rise = s.up = 1; },
  cam: t => window.F.eye(t),
};
