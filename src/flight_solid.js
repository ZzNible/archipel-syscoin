// What the skiff can bump into besides the ground: monuments, houses, wonders. Shapes are turned into coarse cells, a few at a time.
import { THREE } from './core/kit.js';
const S = 1.6, key = (i, j, k) => (i + 512) * 1048576 + (k + 512) * 1024 + (j + 64);
export class Solids {
  constructor(world) { this.w = world; this.cells = new Map(); this.todo = null; this.seen = new WeakSet(); this.v = new THREE.Vector3(); }
  /** new things stand: they are looked at with the next images */
  more() { if (this.todo) this.scan(this.todo); }
  /** list of the meshes worth it: solid, opaque, not a carpet of instances, not the scenery of the horizon */
  scan(todo = []) {
    this.todo = todo; const box = new THREE.Box3(), size = new THREE.Vector3(), add = (o, isle) => o.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry?.attributes.position || m.userData.noPick || m.userData.ghost) return; const M = m.material; if (!M || Array.isArray(M) || M.isShaderMaterial || M.transparent || M.blending === THREE.AdditiveBlending) return;
      if (this.seen.has(m)) return; this.seen.add(m); m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); box.getSize(size); if (Math.max(size.x, size.z) > 90 || size.y < 1.2) return; this.todo.push({ m, i: 0, isle });
    });
    this.w.group.updateMatrixWorld(true); for (const I of Object.values(this.w.isles)) if (I.landmark?.group) add(I.landmark.group, I); for (const g of this.w.group.children) if (!Object.values(this.w.isles).some(I => I.group === g)) add(g, null); const x = this.w.wonders?.group || this.w.wondersGroup; if (x?.isObject3D) add(x, null);
  }
  /** a little work per frame until everything is known */
  build(ms = 2) {
    if (!this.todo) this.scan(); if (!this.todo.length) return; const t0 = performance.now(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    while (this.todo.length && performance.now() - t0 < ms) {
      const T = this.todo[0], g = T.m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, get = (i, o) => o.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(T.m.matrixWorld); if (T.i === 0) T.m.updateWorldMatrix(true, false);
      for (let q = 0; q < 400 && T.i + 2 < n; q++, T.i += 3) { get(T.i, a); get(T.i + 1, b); get(T.i + 2, c); const L = Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)), k = Math.min(24, Math.ceil(L / (S * 0.9))); for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, v = j / k, w = 1 - u - v; this.mark(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v); } }
      if (T.i + 2 >= n) this.todo.shift();
    }
  }
  mark(x, y, z) { this.cells.set(key(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S)), 1); }
  has(x, y, z) { return this.cells.has(key(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S))); }
  /** pushes a ball out of the cells: returns the direction to go, or null when the air is free */
  push(p, r, out) { const n = Math.ceil(r / S), i0 = Math.floor(p.x / S), j0 = Math.floor(p.y / S), k0 = Math.floor(p.z / S); let hit = 0; out.set(0, 0, 0); for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) for (let k = k0 - n; k <= k0 + n; k++) { if (!this.cells.has(key(i, j, k))) continue; const dx = p.x - (i + 0.5) * S, dy = p.y - (j + 0.5) * S, dz = p.z - (k + 0.5) * S, d = Math.hypot(dx, dy, dz), w = r + S * 0.5 - d; if (w <= 0) continue; hit = Math.max(hit, w); const f = w / Math.max(d, 0.2); out.x += dx * f; out.y += dy * f; out.z += dz * f; } if (!hit) return 0; if (out.lengthSq() < 1e-6) out.set(0, 1, 0); out.normalize(); return hit; }
}
