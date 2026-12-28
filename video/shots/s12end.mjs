// s12end: the picture of s02 again, on the last night: the Observatory is open and lit, the great comet stands above it ; 1.0 to 2.2 the waiting boat opens its wings, and stays so.
// The camera (CAM), the comet's place and the island are the same as in s02mission: change them in both files or not at all
export default { id: 's12end', sec: 6.5,
  pre: async (g, F) => {
    const P = g.player, pay = P.g.pay, st = pay.state, V3 = P.pos.constructor, E = F.ease, LM = g.world.isles.observatoire.landmark, env = g.env, C = env.seaDeep.constructor;
    // ---------- the same in s02 and s12 ----------
    const CAM = F.CAM = { eye: [8.014, 3.5, -113.141], yaw: 0.26054, pitch: 0.20944, f: 40 }, COMET = { at: [0.71, 0.20], tail: 32 };
    const cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch), cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw), n = new V3(sy * cp, sp, cy * cp), fw = new V3(sy, 0, cy), rt = new V3(-cy, 0, sy), up = new V3(-sy * sp, cp, -cy * sp), eye = new V3(...CAM.eye), H = Math.tan(CAM.f * Math.PI / 360), W = H * 16 / 9;
    F.ray = (x, y) => n.clone().addScaledVector(rt, (x * 2 - 1) * W).addScaledVector(up, (1 - y * 2) * H); // towards the point (x, y) of the picture, one metre deep
    F.eye = m => { const p = eye.clone().addScaledVector(fw, m); return { p: p.toArray(), l: p.addScaledVector(n, 20).toArray(), f: CAM.f }; }; // m metres further than the start
    for (const o of [...g.world.group.children]) if (/^(birds|swallows|balloons|bouteille)$/.test(o.name) || o.isLine) o.removeFromParent(); // specks at this distance: gulls, the balloon and its rope, the bottle cut by the left edge
    // ---------- the great comet of the last lesson, as in the shot before: blue gas above, a fan of pale peach dust below ----------
    const comet = (g.story || g.flight.story).comet, cu = comet.m.material.uniforms; { const h = F.ray(...COMET.at).normalize(), a = COMET.tail * Math.PI / 180, x = rt.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); x.addScaledVector(h, -x.dot(h)).normalize(); cu.uH.value.copy(h); cu.uX.value.copy(x); cu.uY.value.copy(new V3().crossVectors(x, h)); }
    comet.m.material = new comet.m.material.constructor({ transparent: true, depthWrite: false, blending: 2, fog: false, side: 2, uniforms: { uTime: cu.uTime, uK: cu.uK, uS: cu.uS, uH: cu.uH, uX: cu.uX, uY: cu.uY },
      vertexShader: 'varying vec2 vP; uniform vec3 uH, uX, uY; uniform float uS; void main(){ vP = vec2(mix(-0.24, 1.04, position.x + 0.5), position.y*0.98 - 0.21); vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4((uH + (uX*vP.x + uY*vP.y)*uS)*500.0, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec2 vP; uniform float uK, uTime; float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0)), f.x), f.y); }
      void main(){ float x = vP.x, u = clamp(x, 0.0, 1.0), r = length(vP), on = smoothstep(-0.004, 0.030, x), t = uTime, end = smoothstep(1.0, 0.60, u); vec2 rim = smoothstep(vec2(0.0), vec2(0.06), vec2(vP.y + 0.70, 0.28 - vP.y)); end *= rim.x*rim.y;
        float w = 0.008 + 0.185*pow(u, 0.92), y = (vP.y + 0.330*pow(u, 1.9) + 0.030*u)/w, thread = vn(vec2(y*4.6 + 7.0, u*1.7 - t*0.010))*0.62 + vn(vec2(y*13.0 + 2.0, u*3.0 - t*0.014))*0.38, band = vn(vec2((u - y*0.085 + 0.05*thread)*21.0, y*1.7 + 4.0)), far = smoothstep(0.16, 0.62, u);
        float comb = mix(0.42 + 1.05*thread, (0.34 + 1.05*thread)*(0.66 + 0.60*band), far), dust = exp(-y*y*(y > 0.0 ? 2.9 : 0.80))*(1.10*exp(-u*5.2) + 0.36*(1.0 - u))*on*comb*end;
        float wg = 0.0026 + 0.034*u, g = (vP.y - 0.085*u - 0.0030*sin(u*15.0 - t*0.40)*u)/wg, ray = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), c = (f - 1.4)*0.62 + 0.16*sin(f*4.1 + u*3.0 - t*0.05), d = (g - c)*(4.2 - 0.6*f*0.5); ray += exp(-d*d)*(0.90 - 0.16*f)*(0.55 + 0.75*vn(vec2(u*7.0 - t*0.10, f*5.3))); }
        float gas = (0.34*exp(-g*g*1.2) + 0.80*ray*smoothstep(0.02, 0.16, u))*(0.70*exp(-u*3.0) + 0.46*(1.0 - u))*on*end;
        float q = length(vec2(x < 0.0 ? x*1.30 : x*0.74, vP.y)), heart = exp(-r*r*9000.0)*3.4 + exp(-r*150.0)*1.8, coma = exp(-q*38.0)*0.80, air = exp(-q*17.0)*0.085*smoothstep(0.24, 0.10, r);
        vec3 gold = mix(vec3(1.0, 0.87, 0.76), vec3(1.0, 0.60, 0.44), smoothstep(0.02, 0.75, u + 0.10*(0.5 - thread)));
        vec3 col = gold*dust*1.45 + mix(vec3(0.42, 0.78, 1.0), vec3(0.20, 0.45, 1.0), smoothstep(0.0, 0.5, u))*gas*1.15 + vec3(1.0, 0.99, 0.94)*heart + vec3(0.42, 1.0, 0.66)*coma + vec3(0.24, 0.86, 0.66)*air;
        col += (h1(gl_FragCoord.xy + fract(t)) - 0.5)*0.005*smoothstep(0.0, 0.03, max(col.g, col.b)); gl_FragColor = vec4(max(col, 0.0)*uK, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    // ---------- the night, nearly as deep as in the lesson: env.apply sets every light again, so the dimming lives inside it ----------
    const base = env.apply, DEEP = { uTop: '#020816', uMid: '#06193a', uLow: '#0c2a54', uHor: '#23547e', uAnti: '#0a2448', uSunCol: '#2a3c5c' }, D = F.D = { sky: 0.8, key: 0.66, hemi: 0.54, fill: 0.54 };
    env.apply = function (t) { base.call(this, t); for (const k in DEEP) cu[k].value.lerp(new C(DEEP[k]), D.sky); this.key.intensity *= D.key; cu.uKeyCol.value.multiplyScalar(D.key); this.hemi.intensity *= D.hemi; for (const k of ['uFillS', 'uFillA', 'uBounce']) cu[k].value.multiplyScalar(D.fill); this.seaDeep.lerp(new C('#04121f'), 0.75 * D.sky); this.seaShal.lerp(new C('#174a5e'), 0.75 * D.sky); };
    let dome = null, stars = null; (g.sky || g.scene).traverse(m => { if (m.isMesh && m.material.vertexShader?.includes('vD = position')) dome = m.material; if (m.isPoints && m.geometry.attributes.a) stars = m; });
    { const a = -1.4, c = Math.cos(a).toFixed(5), s = Math.sin(a).toFixed(5); dome.vertexShader = dome.vertexShader.replace('vD = position;', `vD = vec3(${c}*position.x + ${s}*position.z, position.y, ${c}*position.z - ${s}*position.x);`); dome.needsUpdate = true; // the whole sky turned: clear behind the comet and under the words
      const M = stars.material; M.vertexShader = M.vertexShader.replace('atan(position.z,position.x)', `(atan(position.z,position.x) - ${a.toFixed(4)})`); M.needsUpdate = true;
      const b = 0.35, G = stars.geometry, p = G.attributes.position, A = G.attributes.a, d = new V3(); for (let i = 0; i < p.count; i++) { d.set(Math.cos(b) * p.getX(i) + Math.sin(b) * p.getZ(i), p.getY(i), Math.cos(b) * p.getZ(i) - Math.sin(b) * p.getX(i)); p.setXYZ(i, d.x, d.y, d.z); const k = d.dot(n), X = 0.5 + d.dot(rt) / k / W / 2, Y = 0.5 - d.dot(up) / k / H / 2; if (k > 0 && X > 0.05 && X < 0.51 && Y > 0.11 && Y < 0.54) A.setX(i, Math.min(A.getX(i), 1.3)); } p.needsUpdate = A.needsUpdate = true; } // no bright star among the words
    F.hour(1); LM.open(1); LM.setLit(1); LM.inside(1); LM.turn(0.06, 5); LM.scope.visible = false; // from here the telescope only cuts the light of the slit in two
    // the light of the open dome: a warm heart behind the slit, a soft air around it ; the small lamps carry further
    const lamps = []; LM.group.traverse(o => { if (o.isSprite) lamps.push(o); }); const cv = document.createElement('canvas'); cv.width = cv.height = 256; { const x = cv.getContext('2d'), q = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 40; i++) { const r = i / 40; q.addColorStop(r, `rgba(255,255,255,${((1 - r * r) ** 3 * Math.exp(-r * 1.6)).toFixed(4)})`); } x.fillStyle = q; x.fillRect(0, 0, 256, 256); }
    const halo = pay.children[3], tex = new halo.material.map.constructor(cv); tex.colorSpace = halo.material.map.colorSpace; tex.needsUpdate = true; const glow = (y, s, c, test) => { const o = halo.clone(), m = o.material = halo.material.clone(), q = F.at(LM.dome); m.map = tex; m.opacity = 1; m.color.setRGB(...c); m.depthTest = test; o.position.set(q[0], q[1] + y, q[2]); o.scale.setScalar(s); g.scene.add(o); return o; };
    F.fire = glow(5.4, 7, [4, 2.3, 0.95], true); F.air = glow(6.5, 24, [0.22, 0.13, 0.05], false);
    // ---------- the boat waits, its bow towards us ----------
    F.place = (x, y, d, a) => { const at = F.ray(x, y).multiplyScalar(d).add(eye), away = Math.atan2(at.x - eye.x, at.z - eye.z); F.boat = { p: [at.x, at.y - 0.9, at.z], yaw: away + Math.PI - a * Math.PI / 180 }; }; F.place(0.785, 0.82, 18, 19);
    g.flight.cine.title = (dt, t) => { const u = F.t, B = F.boat, w = E.sine((u - 1) / 1.2); P.bank = 0; P.yaw = B.yaw; P.pitch = 0; P.pos.set(B.p[0], B.p[1] + Math.sin(u * 1.05) * 0.045 + 0.05 * w, B.p[2]); P.speed = 0; P.boosting = P.climbing = 0; P.heading(); P.roll = Math.sin(u * 0.75) * 0.018; P.g.rotation.set(0, P.yaw, P.roll); P.show(dt, t, { dock: 1 }); P.g.pilot?.look(eye); return P.pos; };
    // the golden pearl in its lantern: a deeper gold, a warm air around it (as in s02)
    const pearl = pay.children[0], gold = pearl.material.uniforms, lamp = P.g.children.find(o => o.isPointLight), aura = halo.clone(); aura.material = halo.material.clone(); aura.material.blending = 1; aura.material.color.set('#ffb62e'); aura.renderOrder = -1; aura.scale.setScalar(1.3); pay.add(aura); F.lamp = 11;
    F.after = (g, F, t) => { comet.k.value = 1; comet.s.value = 0.56; comet.m.visible = true; env.turn2 = -1.4; if (lamp) lamp.intensity = F.lamp; aura.position.y = pearl.position.y; aura.material.opacity = 0.55; gold.uG.value = 1.8; gold.uGlow.value = 0.35; lamps.forEach((o, i) => { o.scale.setScalar(i ? 3 : 7); o.material.opacity = i ? 0.95 : 0.6; }); // the moon from the left, behind us
      const w = E.sine((t - 1) / 1.2), a = Math.max(0, t - 2.2), soft = 0.05 * Math.sin(a * 4.2) * Math.exp(-a * 1.5) + 0.02 * Math.sin(t * 1.3) * w; for (const f of P.g.tips) f.p.rotation.set(0.30 * w, f.s * 1.36 * (1 - w), f.s * (F.mix(0.30, 0.28, w) + 0.16 * Math.sin(Math.PI * w) + soft)); };
    F.focus = () => F.boat.p; F.mark = () => ({ boat: F.boat.p }); st.rise = st.up = 0;
    F.t = 0; await F.wait(3.5); F.cam = () => F.eye(0); for (let i = 0; i < 5; i++) await F.step(1 / 30, true);
  },
  each: () => {},
  cam: t => window.F.eye(0.7 * t / 6.5), // seventy centimetres forward, always at the same pace
};
