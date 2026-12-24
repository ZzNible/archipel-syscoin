import { THREE, PAL, G, Builder, xf, glow, mesh, newMat, villager } from './kit.js';
import { heightAt } from '../world.js';
import { clamp, damp, lerp } from './noise.js';

/** "La Luciole": a small flying skiff with a paper sail and a lantern. */
function skiff() {
  const g = new THREE.Group(), b = new Builder();
  const hull = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).toNonIndexed(); hull.scale(0.85, 0.62, 2.1);
  b.add(hull, (x, y) => y > -0.16 ? '#f0d3a4' : '#9c5f49', xf(0, 0, 0)); b.add(new THREE.TorusGeometry(1, 0.055, 6, 28).rotateX(Math.PI / 2).scale(0.87, 1, 2.12), '#5e3b3a', xf(0, 0.02, 0));
  b.add(G.box(1.35, 0.06, 0.4), PAL.wood, xf(0, -0.08, 0.6)); b.add(G.box(1.5, 0.06, 2.2), '#7b4f41', xf(0, -0.3, -0.1));
  b.add(G.cyl(0.05, 0.07, 3.0, 6), PAL.woodD, xf(0, -0.2, -0.35)); b.add(G.cyl(0.035, 0.035, 2.4, 5), PAL.woodD, xf(-1.2, 2.55, -0.35, 0, 0, -Math.PI / 2));
  b.add(G.cone(0.1, 0.5, 6), PAL.lamp, xf(0, 0.05, -2.1, -Math.PI / 2 - 0.5));
  b.add(G.cyl(0.03, 0.03, 0.8, 5), PAL.woodD, xf(0, 0, 2.0, 0.7)); b.glow(G.rbox(0.3, 0.42, 0.3, 0.07, 1), PAL.lamp, xf(0, 0.36, 2.55), 2.8); b.add(G.cone(0.22, 0.16, 4), PAL.dark, xf(0, 0.57, 2.55, 0, Math.PI / 4));
  g.add(b.build({ receive: false }));
  const sailG = new THREE.PlaneGeometry(2.2, 2.05, 8, 8), sm = newMat('#fff3dc', { side: THREE.DoubleSide, emissive: '#ffb27a', ei: 0.22, rim: 0 }); const sail = mesh(sailG, sm, { receive: false }); sail.position.set(0, 1.48, -0.3); g.add(sail); sail.userData.p0 = sailG.attributes.position.array.slice();
  const wings = []; for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(1.4, 0.75, 2.6, 0.15); sh.quadraticCurveTo(1.7, -0.35, 1.5, -0.85); sh.quadraticCurveTo(0.7, -0.7, 0, -1.1); const w = mesh(new THREE.ShapeGeometry(sh, 6).rotateX(Math.PI / 2), newMat('#ffe3bd', { side: THREE.DoubleSide, emissive: '#ff9f6a', ei: 0.18, rim: 0 }), { receive: false }); w.scale.x = s; const p = new THREE.Group(); p.position.set(s * 0.72, 0, 0.35); p.add(w); g.add(p); wings.push(p); }
  const pilot = villager('#3d57c4', { lantern: false, scale: 0.62 }); pilot.position.set(0, -0.28, -1.05); g.add(pilot);
  const scarfG = new THREE.PlaneGeometry(0.2, 1.7, 1, 12).rotateX(-Math.PI / 2).translate(0, 0, -0.85), scarf = mesh(scarfG, newMat('#ff6f61', { side: THREE.DoubleSide, rim: 0 }), { receive: false }); scarf.position.set(0, 0.52, -1.15); g.add(scarf); scarf.userData.p0 = scarfG.attributes.position.array.slice();
  // one pennant per island relit, strung from the masthead to both sides of the hull, in view from the helm
  const FL = [PAL.btc, '#ffe28a', '#5fd0ff', '#7dff9e', '#4d7dff', PAL.nevm, PAL.pali, '#fff4df'], tri = new THREE.Shape(); tri.moveTo(-0.17, 0); tri.lineTo(0.17, 0); tri.lineTo(0, -0.46); tri.closePath(); const fg = new THREE.ShapeGeometry(tri), rope = new Builder(); const top = new THREE.Vector3(0, 2.82, -0.35), ends = [new THREE.Vector3(-1.45, 0.5, -1.0), new THREE.Vector3(1.45, 0.5, -1.0)]; for (const e of ends) rope.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(top, top.clone().lerp(e, 0.5).add(new THREE.Vector3(0, -0.18, 0)), e), 8, 0.012, 4), PAL.woodD); g.add(rope.build({ receive: false }));
  g.flags = FL.map((c, i) => { const side = i % 2, k = 0.2 + Math.floor(i / 2) * 0.2, e = ends[side], p = new THREE.QuadraticBezierCurve3(top, top.clone().lerp(e, 0.5).add(new THREE.Vector3(0, -0.18, 0)), e).getPoint(k), m = mesh(fg, newMat(c, { side: THREE.DoubleSide, emissive: c, ei: 0.35, rim: 0 }), { receive: false }); m.position.copy(p); m.visible = false; g.add(m); return m; });
  const h = glow(PAL.lamp, 5, 0.6); h.position.set(0, 0.36, 2.55); g.add(h); const light = new THREE.PointLight(PAL.lamp, 26, 30, 1.8); light.position.set(0, 0.8, 2.8); g.add(light);
  g.animate = (t, sp) => { g.flags.forEach((f, i) => { if (f.visible) f.rotation.set(0.12 + sp * 0.5 + Math.sin(t * (4 + sp * 5) + i * 1.3) * (0.14 + sp * 0.2), 0, Math.sin(t * 2.1 + i) * 0.1); });
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (Math.sin(t * (2.1 + sp * 2.4)) * (0.13 + sp * 0.1) + 0.1); });
    const p = sailG.attributes.position, o = sail.userData.p0; for (let i = 0; i < p.count; i++) { const x = o[i * 3], y = o[i * 3 + 1]; p.setZ(i, (0.42 + sp * 0.2) * Math.cos(x * 1.25) * (0.9 - y * 0.25) + Math.sin(t * 5 + x * 3 + y * 2) * 0.03); } p.needsUpdate = true; sailG.computeVertexNormals();
    const q = scarfG.attributes.position, r = scarf.userData.p0; for (let i = 0; i < q.count; i++) { const z = -r[i * 3 + 2]; q.setY(i, Math.sin(t * 7 - z * 4) * 0.13 * z - z * z * 0.12 * (1 - sp)); q.setX(i, r[i * 3] + Math.sin(t * 5 - z * 3) * 0.09 * z); } q.needsUpdate = true;
  };
  return g;
}

export class Player {
  constructor(scene, fx) {
    this.fx = fx; this.g = skiff(); this.g.scale.setScalar(1.15); this.g.rotation.order = 'YXZ'; scene.add(this.g);
    this.pos = this.g.position; this.pos.set(108, 14, 176); this.yaw = 2.72; this.pitch = 0; this.roll = 0; this.speed = 0; this.auto = null; this.acc = 0;
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.first = true; this.fwd = new THREE.Vector3();
  }
  place(p, yaw) { this.pos.copy(p); this.home = null; this.yaw = yaw; this.pitch = this.roll = this.speed = 0; this.first = true; this.auto = null; }
  /** waits in the air and turns gently towards a point while someone talks, however long the player reads */
  hover(dt, t, to) {
    if (!this.home) { this.home = this.pos.clone(); this.t0 = t; } const h = this.home, u = t - this.t0, want = to ? Math.atan2(to.x - h.x, to.z - h.z) : this.yaw, e = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)), v = clamp(e * 0.8, -0.42, 0.42);
    this.yaw += v * dt; this.pitch = damp(this.pitch, 0, 3, dt); this.roll = damp(this.roll, -v * 0.55 + Math.sin(u * 0.7) * 0.05, 2.5, dt); this.speed = damp(this.speed, 0, 2, dt); this.fwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); h.addScaledVector(this.fwd, this.speed * dt); h.y = Math.max(h.y, heightAt(h.x, h.z) + 5);
    this.pos.set(h.x + Math.sin(u * 0.23) * 1.6, h.y + Math.sin(u * 0.8) * 0.45, h.z + Math.sin(u * 0.19) * 1.6); this.g.rotation.set(-this.pitch * 0.9, this.yaw, this.roll); this.g.animate(t, 0.3);
  }
  /** a joyful barrel roll */
  spin(dir = 1) { if (!this.sp) this.sp = { t: 0, dir }; }
  setFlags(done) { this.g.flags.forEach((f, i) => { f.visible = !!done[i]; }); }
  /** fly there without the player having to steer */
  autopilot(target, onArrive) { this.auto = target ? { target, onArrive } : null; }
  update(dt, t, input) {
    this.home = null;
    let { x, y, boost } = input;
    if (this.auto) {
      if (Math.abs(x) > 0.25 || Math.abs(y) > 0.25) { this.auto = null; }
      else {
        const T = this.auto.target, dx = T.x - this.pos.x, dz = T.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d < 15) { const f = this.auto.onArrive; this.auto = null; f?.(); return; }
        // steer around the central mountain
        let tx = T.x, tz = T.z; const cx = this.pos.x, cz = this.pos.z, L = d, ux = dx / L, uz = dz / L, tca = -(cx * ux + cz * uz);
        if (tca > 0 && tca < L) { const px = cx + ux * tca, pz = cz + uz * tca, m = Math.hypot(px, pz), safe = 82; if (m < safe && Math.hypot(T.x, T.z) > 60) { const nx = m > 1 ? px / m : -uz, nz = m > 1 ? pz / m : ux; tx = px + nx * (safe - m + 12); tz = pz + nz * (safe - m + 12); } }
        const want = Math.atan2(tx - cx, tz - cz); let e = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); x = clamp(-e * 2.2, -1, 1); const alt = Math.max(T.y + 6, 15) - this.pos.y; y = clamp(alt * 0.09 - this.pitch * 1.2, -1, 1); boost = d > 45;
      }
    }
    const vmax = boost ? 44 : 26; this.speed = damp(this.speed, vmax, boost ? 1.5 : 0.9, dt);
    this.yaw -= x * dt * 1.15; this.pitch = damp(this.pitch, y * 0.62, 2.6, dt); this.roll = damp(this.roll, x * 0.62, 3.2, dt);
    this.fwd.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.pos.addScaledVector(this.fwd, this.speed * dt);
    // soft limits: sea, land, ceiling, edge of the world
    const ahead = Math.max(heightAt(this.pos.x, this.pos.z), heightAt(this.pos.x + this.fwd.x * 9, this.pos.z + this.fwd.z * 9), 0) + 3.2;
    if (this.pos.y < ahead) { this.pos.y = damp(this.pos.y, ahead, 6, dt); this.pitch = Math.max(this.pitch, 0.05); }
    if (this.pos.y > 80) this.pos.y = damp(this.pos.y, 80, 3, dt);
    const r = Math.hypot(this.pos.x, this.pos.z); if (r > 300) { const want = Math.atan2(-this.pos.x, -this.pos.z), e = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); this.yaw += e * dt * 1.6; }
    let extra = 0; if (this.sp) { this.sp.t += dt / 0.85; const k = Math.min(1, this.sp.t), e = k * k * (3 - 2 * k); extra = e * Math.PI * 2 * this.sp.dir; if (k >= 1) { this.sp = null; extra = 0; } } this.g.rotation.set(-this.pitch * 0.9, this.yaw, this.roll + extra); this.g.animate(t, clamp(this.speed / 44));
    this.g.position.y += Math.sin(t * 1.4) * 0.008;
    // sparkling wake
    this.acc += dt * (this.speed / 26) * 26; while (this.acc > 1) { this.acc--; const q = this.pos.clone().addScaledVector(this.fwd, -2.2); q.x += (Math.random() - 0.5) * 0.7; q.z += (Math.random() - 0.5) * 0.7; this.fx.emit(q, Math.random() < 0.75 ? PAL.lamp : PAL.sysLight, { v: [0, 0.2, 0], life: 1.6, size: 0.24, k: 1.3 }); }
    if (this.pos.y < 7 && heightAt(this.pos.x, this.pos.z) < -1 && Math.random() < 0.6) { const q = this.pos.clone(); q.y = 0.2; for (const s of [-1, 1]) this.fx.emit(q, '#dff1ff', { v: [Math.cos(this.yaw) * s * 3, 1.6, -Math.sin(this.yaw) * s * 3], life: 0.7, size: 0.42, grav: -4, k: 0.7 }); }
  }
  camera(cam, dt, portrait) {
    const back = portrait ? 13.5 : 11.5, up = portrait ? 5.4 : 4.8; const want = this.pos.clone().addScaledVector(this.fwd, -back); want.y += up; const gy = Math.max(heightAt(want.x, want.z), 0) + 1.6; if (want.y < gy) want.y = gy;
    const look = this.pos.clone().addScaledVector(this.fwd, 13); look.y += portrait ? 3.2 : 4.4;
    if (this.first) { this.camPos.copy(want); this.camLook.copy(look); this.first = false; }
    this.camPos.x = damp(this.camPos.x, want.x, 4.2, dt); this.camPos.y = damp(this.camPos.y, want.y, 3.2, dt); this.camPos.z = damp(this.camPos.z, want.z, 4.2, dt); this.camLook.lerp(look, 1 - Math.exp(-6 * dt));
    cam.position.copy(this.camPos); cam.up.set(0, 1, 0); cam.lookAt(this.camLook); cam.rotateZ(-this.roll * 0.16);
    const f = (portrait ? 66 : 54) + clamp((this.speed - 26) / 18) * 9; cam.fov = damp(cam.fov, f, 3, dt); cam.updateProjectionMatrix();
  }
}
export { lerp };
