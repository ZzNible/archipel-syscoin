// What the voyage meets, rarely: the star whale, the shards of knowledge, a few lights above an island that has just been finished.
// Birds, boats, fish and passers-by are drawn by world_life.js.
import { THREE, Builder, xf, mesh, glow, rng } from './kit.js';
import { heightAt, SPOTS, toWorld } from '../world.js';
import { lerp, smooth } from './noise.js';
import { letterGeo } from '../flight_things.js';
import { litMat } from '../flight_hull.js';

/** one long smooth body, blue as the evening, with a pale belly and some round stars on its back; two flippers and a tail like leaves */
function* whale() {
  const g = new THREE.Group(), body = new THREE.SphereGeometry(1, 56, 36), p = body.attributes.position, wide = z => z > 0 ? 1 - z * z * 0.14 : Math.pow(1 + z, 0.62) * (1 + z * 0.1) + 0.045; // blunt head, thin tail
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = wide(z), y = p.getY(i); p.setXYZ(i, p.getX(i) * 2.2 * k, y * (y < 0 ? 1.7 : 1.95) * k + (z < 0 ? z * z * 0.5 : 0), z * 7.4); } body.computeVertexNormals();
  const back = new THREE.Color('#5b7fa6'), side = new THREE.Color('#86a6c4'), belly = new THREE.Color('#eef2f2'), b = new Builder(); b.add(body, (x, y) => side.clone().lerp(back, smooth(0, 1.6, y)).lerp(belly, smooth(-0.15, -0.75, y)), xf()); yield 'whale';
  const leaf = (len, w, bend) => { const s = new THREE.SphereGeometry(1, 32, 18), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) * 0.5 + 0.5, k = Math.pow(Math.sin(Math.PI * (0.12 + u * 0.86)), 0.8); q.setXYZ(i, u * len, q.getY(i) * 0.15 * k - u * u * bend, q.getZ(i) * w * k - u * u * len * 0.42); } s.computeVertexNormals(); return s; };
  for (const s of [-1, 1]) { const flip = m => { const o = m.clone(); if (s < 0) { o.scale(-1, 1, 1); const ix = o.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } o.computeVertexNormals(); } return o; }; b.add(flip(leaf(4.4, 0.95, 1.5)), '#6f92b4', xf(s * 1.6, -0.75, 2.9)); b.add(flip(leaf(3.5, 0.85, -0.25)), '#6f92b4', xf(s * 0.05, 0.5, -7.0)); b.add(new THREE.SphereGeometry(0.11, 20, 14), '#1d2c3f', xf(s * 1.93, 0.05, 4.7)); yield 'whale'; }
  const R = rng(5); for (let i = 0; i < 17; i++) { const z = -4.6 + R() * 10.4, a = (R() - 0.5) * 1.9, u = z / 7.4, k = wide(u) * Math.sqrt(Math.max(0, 1 - u * u)); b.glow(new THREE.SphereGeometry(0.045 + R() * 0.075, 14, 10), '#e4f1ff', xf(Math.sin(a) * 2.2 * k, Math.cos(a) * 1.95 * k + (u < 0 ? u * u * 0.5 : 0), z), 1.7); }
  yield 'whale'; g.add(b.build({ receive: false })); return g;
}

export class Ambient {
  constructor(app) {
    this.app = app; const sc = this.g = new THREE.Group(); app.scene.add(sc); /** comes with the last works: nobody meets it before a minute of flight */ this.whale = null; this.wt = 55;
    this.shards = []; this.sg = new THREE.Group(); sc.add(this.sg); /* kept apart so that the mirror pass can skip them */ this.v = new THREE.Vector3(); /* what one collects: a letter rolled in its ribbon */ this.dropG = letterGeo(1.5, 0.2); this.dropM = litMat();
  }
  *growing() { if (this.whale) return; const w = yield* whale(); w.visible = false; w.rotation.order = 'YXZ'; this.g.add(w); this.whale = w; }
  /** soft lights rise above an island and open one after the other, white, blue and the mint of the locks */
  party(pos, n = 9) { const C = ['#ffffff', '#bfe0ff', '#9af0d2'], m = Math.round(n * 0.7); for (let i = 0; i < m; i++) setTimeout(() => { if (this.app.mode === 'level') return; const a = i * 2.4, r = 8 + 15 * Math.sqrt(i / m), p = new THREE.Vector3(pos.x + Math.cos(a) * r, pos.y + 26 + 5 * Math.sin(i * 1.7) + i * 0.9, pos.z + Math.sin(a) * r); this.app.fx.burst(p, C[i % 3], 54, { speed: 11, life: 2.4, grav: -2.4, size: 0.5, up: 0.4 }); if (i % 2 === 0) this.app.audio.play('burst'); }, 500 + i * 520); }
  /** facts to collect, in the places worth a detour: under an arch, above a crater, in a cave. They only show from close */
  setShards(list, found) {
    this.shards.forEach(s => s.g.removeFromParent()); this.shards = list.filter(s => !found.includes(s.id)).map(s => {
      const at = this.app.world.isles[s.at] ? s.at : 'observatoire', k = list.filter(x => x.at === s.at).indexOf(s), S = SPOTS[at], q = S[k % S.length], turn = Math.floor(k / S.length) * 1.3, [x, z] = toWorld(at, q[0] * Math.cos(turn) - q[2] * Math.sin(turn), q[0] * Math.sin(turn) + q[2] * Math.cos(turn)), y = turn ? Math.max(heightAt(x, z), 0) + 9 : q[1], g = new THREE.Group(), m = mesh(this.dropG, this.dropM, { cast: false, receive: false }), o = glow('#cfe6ff', 3.4, 0.4); m.rotation.z = 0.42; g.position.set(x, y, z); g.visible = false; g.add(m, o); this.sg.add(g); return { ...s, g, m, o, y };
    });
  }
  update(dt, t) {
    this.app.world.update?.(dt, t, this.app); const app = this.app, P = app.player.pos, v = this.v, fly = app.mode === 'fly';
    // far ahead, once in a while, the whale leaps. Not while the hands are busy
    if (fly && !app.game && !app.flight?.busy && !app.flight?.cine.run) this.wt -= dt; if (this.wt <= 0 && !this.w && fly && this.whale) { const f = app.player.fwd, a = Math.atan2(f.z, f.x) + (Math.random() - 0.5) * 0.5, x = P.x + Math.cos(a) * 88, z = P.z + Math.sin(a) * 88; let ok = Math.hypot(x, z) < 290; for (let i = -1; i <= 1; i++) if (heightAt(x + Math.sin(a) * i * 22, z - Math.cos(a) * i * 22) > -5) ok = false; if (ok) { this.w = { t: 0, x, z, a: a + Math.PI / 2 }; this.whale.visible = true; } else this.wt = 1.5; }
    if (this.w) {
      const w = this.w, W = this.whale; w.t += dt / 5; const k = w.t, X = (k - 0.5) * 44, H = Math.sin(Math.PI * k) * 16.5 - 8.5, dH = Math.cos(Math.PI * k) * 16.5 * Math.PI / 44; W.position.set(w.x + Math.cos(w.a) * X, H, w.z + Math.sin(w.a) * X); W.rotation.set(-Math.atan(dH), Math.atan2(Math.cos(w.a), Math.sin(w.a)), 0);
      if (H > -4 && H < 1.5) { for (let i = 0; i < 4; i++) { v.set(W.position.x + (Math.random() - 0.5) * 5, 0.4, W.position.z + (Math.random() - 0.5) * 5); app.fx.emit(v, '#f2f9ff', { v: [(Math.random() - 0.5) * 6, 4 + Math.random() * 6, (Math.random() - 0.5) * 6], life: 1.2, size: 0.5, grav: -11, k: 0.8, add: 0 }); } if (!w.s || (k > 0.7 && w.s < 2)) { w.s = (w.s || 0) + 1; app.audio.play('whoosh'); } }
      if (k >= 1) { this.w = null; W.visible = false; this.wt = 110 + Math.random() * 70; }
    }
    for (const S of [...this.shards]) {
      const d = S.g.position.distanceTo(P), k = fly || app.mode === 'cut' ? smooth(82, 58, d) : 0; S.g.visible = k > 0; if (!k) continue; S.g.position.y = S.y + Math.sin(t * 1.1 + S.g.position.x) * 0.35; S.m.rotation.y = t * 0.7; S.o.position.subVectors(S.g.position, app.camera.position).setLength(1.1); /* its light stays behind it */ S.g.scale.setScalar(lerp(0.2, 1, k)); S.o.material.opacity = 0.4 * k;
      if (!fly) continue; if (d < 13) S.g.position.lerp(P, 1 - Math.exp(-dt * (15 - d) * 0.5)); if (d < 3.6) { app.fx.burst(S.g.position, ['#ffffff', '#bfe0ff'], 34, { speed: 7, life: 1.2, grav: -1, size: 0.34 }); S.g.removeFromParent(); this.shards.splice(this.shards.indexOf(S), 1); app.collect(S); }
    }
  }
}

