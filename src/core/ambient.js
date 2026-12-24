// Life in the archipelago that reacts to the voyage: the star whale, wind rings, lantern fireworks and the shards of
// knowledge. Birds, boats, fish, balloons and passers-by are drawn by world_life.js.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, rng, matFlat } from './kit.js';
import { heightAt, ORDER, SPOTS, toWorld } from '../world.js';
import { clamp, damp } from './noise.js';

function whale() {
  const g = new THREE.Group(), body = new THREE.SphereGeometry(1, 22, 14), p = body.attributes.position; // long body, blunt head, thin tail
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0 ? 1 - z * z * 0.12 : Math.pow(1 + z, 0.62) * (1 + z * 0.1) + 0.04; p.setXYZ(i, p.getX(i) * 2.3 * k, p.getY(i) * (p.getY(i) < 0 ? 1.75 : 2.0) * k, z * 7.4); } const b = new Builder(); b.add(body, (x, y) => y < -0.35 ? '#c9d2f2' : new THREE.Color('#35408f').lerp(new THREE.Color('#5b6cc4'), clamp(y / 2)), xf());
  for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(2.6, 0.3, 4.2, -1.5); f.quadraticCurveTo(2, -1.4, 0, -1.6); b.add(new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false }).rotateX(Math.PI / 2), '#4552a8', xf(s * 1.7, -0.7, 3, 0, s < 0 ? Math.PI : 0, s * -0.35)); const t = new THREE.Shape(); t.moveTo(0, 0.5); t.quadraticCurveTo(2.2, 0.9, 3.4, -1.1); t.quadraticCurveTo(1.6, -0.5, 0, -0.7); b.add(new THREE.ExtrudeGeometry(t, { depth: 0.12, bevelEnabled: false }).rotateX(Math.PI / 2), '#4552a8', xf(0, 0.05, -7.1, 0, s < 0 ? Math.PI : 0, 0)); b.glow(G.sph(0.13, 6, 5), '#ffe9b8', xf(s * 1.98, 0.1, 4.6), 2.2); }
  const R = rng(5); for (let i = 0; i < 46; i++) { const z = -5.5 + R() * 11, a = (R() - 0.5) * 2.4, k = z > 0 ? 1 - (z / 7.4) ** 2 * 0.12 : Math.pow(1 + z / 7.4, 0.62); const q = Math.sqrt(Math.max(0, 1 - (z / 7.4) ** 2)); b.glow(G.oct(0.05 + R() * 0.1), i % 4 ? PAL.sysLight : PAL.zkLight, xf(Math.sin(a) * 2.34 * k * q, Math.cos(a) * 2.04 * k * q, z), 2.6); }
  g.add(b.build({ receive: false })); return g;
}
export class Ambient {
  constructor(app) {
    this.app = app; const sc = this.g = new THREE.Group(); app.scene.add(sc);
    // star whale
    this.whale = whale(); this.whale.visible = false; sc.add(this.whale); this.wt = 14;
    // wind rings
    this.rings = []; this.ringMat = new THREE.MeshBasicMaterial({ color: lum(PAL.lamp, 1.5), transparent: true, opacity: 0.85 }); this.ringGeo = new THREE.TorusGeometry(4.6, 0.13, 8, 56);
    this.shards = []; this.sg = new THREE.Group(); sc.add(this.sg); // the shards, kept apart so that the mirror pass can skip them
  }
  /** a path of rings from the skiff to the next island */
  path(from, yaw, to) { this.clearPath(); const d = new THREE.Vector3().subVectors(to, from); d.y = 0; const L = d.length(); if (L < 80) return; const n = Math.min(6, Math.floor((L - 50) / 24)), dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), a = from.clone(), c1 = from.clone().addScaledVector(dir, L * 0.35), e = to.clone().addScaledVector(d.normalize(), -38), mid = c1.clone().lerp(e, 0.5), m = Math.hypot(mid.x, mid.z); if (m < 96 && Math.hypot(to.x, to.z) > 60) { mid.x *= 104 / Math.max(m, 1); mid.z *= 104 / Math.max(m, 1); } e.y = Math.max(to.y + 9, 15); c1.y = mid.y = from.y + 3; const cv = new THREE.CatmullRomCurve3([a, c1.lerp(a, 0.45), mid, e]); for (let i = 1; i <= n; i++) { const u = i / (n + 0.4), p = cv.getPointAt(Math.min(1, u)), r = mesh(this.ringGeo, this.ringMat, { cast: false, receive: false }); p.y = Math.max(p.y, heightAt(p.x, p.z) + 9); r.position.copy(p); r.lookAt(p.clone().add(cv.getTangentAt(Math.min(1, u)))); r.scale.setScalar(0.01); const gl = glow(PAL.lamp, 13, 0.16); r.add(gl); this.g.add(r); this.rings.push({ m: r, i, t: -i * 0.12, hit: 0 }); } }
  /** lantern fireworks above an island */
  party(pos, n = 9) { const C = [PAL.lamp, PAL.sys, PAL.pali, PAL.zk, PAL.nevm, PAL.lock]; for (let i = 0; i < n; i++) setTimeout(() => { if (this.app.mode === 'level') return; const p = new THREE.Vector3(pos.x + (Math.random() - 0.5) * 46, pos.y + 24 + Math.random() * 20, pos.z + (Math.random() - 0.5) * 46), c = C[i % C.length]; this.app.fx.beam(new THREE.Vector3(p.x, pos.y + 2, p.z), p, c, { life: 0.5, r: 0.09 }); setTimeout(() => { this.app.fx.burst(p, c, 80, { speed: 17, life: 1.9, grav: -5, size: 0.95, up: 1 }); this.app.fx.burst(p, '#fff4df', 18, { speed: 8, life: 1.1, grav: -3, size: 0.8 }); this.app.audio.play('burst'); }, 330); }, 500 + i * 430); }
  clearPath() { this.rings.forEach(r => r.m.removeFromParent()); this.rings = []; }
  /** collectable facts, hidden in the places worth a detour: under an arch, above a crater, in a cave */
  setShards(list, found) {
    this.shards.forEach(s => s.g.removeFromParent()); this.shards = list.filter(s => !found.includes(s.id)).map((s, i) => {
      const at = this.app.world.isles[s.at] ? s.at : 'observatoire', k = list.filter(x => x.at === s.at).indexOf(s), S = SPOTS[at], q = S[k % S.length], turn = Math.floor(k / S.length) * 1.3, [x, z] = toWorld(at, q[0] * Math.cos(turn) - q[2] * Math.sin(turn), q[0] * Math.sin(turn) + q[2] * Math.cos(turn)), y = turn ? Math.max(heightAt(x, z), 0) + 9 : q[1], g = new THREE.Group(); g.position.set(x, y, z);
      const m = mesh(new THREE.OctahedronGeometry(0.9, 0).scale(0.7, 1.35, 0.7), newMat(PAL.sysLight, { emissive: PAL.sys, ei: 1.3, rough: 0.1, rim: 0.6 }), { receive: false }), o = mesh(new THREE.TorusGeometry(1.7, 0.04, 6, 40), glowMat(PAL.lock, 1.7), { cast: false, receive: false }); g.add(m, o, glow(PAL.sysLight, 9, 0.5)); this.sg.add(g); void i; return { ...s, g, m, o, y };
    });
  }
  update(dt, t) {
    this.app.world.update?.(dt, t, this.app);
    const app = this.app, fly = app.mode !== 'level', P = app.player.pos, v = this._v ||= new THREE.Vector3();
    // the whale leaps ahead of the skiff every now and then
    this.wt -= dt; if (this.wt <= 0 && !this.w && (app.mode === 'fly' || app.mode === 'title')) { const f = app.player.fwd, a = Math.atan2(f.z, f.x) + (Math.random() - 0.5) * 0.7, x = P.x + Math.cos(a) * 78, z = P.z + Math.sin(a) * 78; let ok = Math.hypot(x, z) < 290; for (let i = -1; i <= 1; i++) if (heightAt(x + Math.sin(a) * i * 22, z - Math.cos(a) * i * 22) > -5) ok = false; if (ok) { this.w = { t: 0, x, z, a: a + Math.PI / 2 }; this.whale.visible = true; } else this.wt = 1.5; }
    if (this.w) { const w = this.w; w.t += dt / 4.4; const k = w.t, X = (k - 0.5) * 46, H = Math.sin(Math.PI * k) * 17 - 8.5, dH = Math.cos(Math.PI * k) * 17 * Math.PI / 46; this.whale.position.set(w.x + Math.cos(w.a) * X, H, w.z + Math.sin(w.a) * X); this.whale.rotation.set(0, 0, 0); this.whale.rotation.order = 'YXZ'; this.whale.rotation.y = Math.atan2(Math.cos(w.a), Math.sin(w.a)); this.whale.rotation.x = -Math.atan(dH); if (H > -4 && H < 1.5) { v.copy(this.whale.position); v.y = 0.4; for (let i = 0; i < 5; i++) { const p = v.clone(); p.x += (Math.random() - 0.5) * 6; p.z += (Math.random() - 0.5) * 6; app.fx.emit(p, '#e4f3ff', { v: [(Math.random() - 0.5) * 6, 5 + Math.random() * 7, (Math.random() - 0.5) * 6], life: 1.3, size: 0.8, grav: -11, k: 0.8 }); } if (!w.s || (k > 0.7 && w.s < 2)) { w.s = (w.s || 0) + 1; app.audio.play('whoosh'); } } if (k >= 1) { this.w = null; this.whale.visible = false; this.wt = 26 + Math.random() * 25; } }
    this.g.visible = true; const pulse = 0.75 + Math.sin(t * 3) * 0.2; this.ringMat.opacity = pulse;
    for (const r of [...this.rings]) { r.m.visible = app.mode === 'fly'; if (app.mode !== 'fly') continue; r.t += dt * 1.6; const k = clamp(r.t); if (!r.hit) { r.m.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(t * 2 - r.i) * 0.03))); if (r.m.position.distanceTo(P) < 5.6) { r.hit = 0.001; app.player.speed = 46; app.audio.note?.(r.i); if (!app.reduced) app.player.spin(r.i % 2 ? 1 : -1); app.fx.burst(r.m.position, PAL.lamp, 36, { speed: 8, life: 0.9, grav: 0 }); } } else { r.hit += dt * 2.4; r.m.scale.setScalar(1 + r.hit * 1.4); if (r.hit > 1) { r.m.removeFromParent(); this.rings.splice(this.rings.indexOf(r), 1); } } }
    for (const S of [...this.shards]) { S.g.position.y = S.y + Math.sin(t * 1.3 + S.g.position.x) * 0.5; S.m.rotation.y = t * 1.4; S.o.rotation.set(1.2 + Math.sin(t * 0.7) * 0.3, t * 0.9, 0); S.g.visible = fly; const d = S.g.position.distanceTo(P); S.m.visible = S.o.visible = d < 170; /* further away only the glow is seen */ if (app.mode !== 'fly') continue; if (d < 13) S.g.position.lerp(P, 1 - Math.exp(-dt * (15 - d) * 0.5)); if (d < 3.6) { app.fx.burst(S.g.position, PAL.sysLight, 70, { speed: 9, life: 1.3, grav: -1 }); S.g.removeFromParent(); this.shards.splice(this.shards.indexOf(S), 1); app.collect(S); } }
  }
}
export { ORDER, matFlat, damp };
