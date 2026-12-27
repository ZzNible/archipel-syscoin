// Rising air. It is felt and never drawn: over the crater of the forge and above the stone pipes the boat climbs by itself. The rest of the sky is quiet.
import { THREE } from './core/kit.js';
import { clamp } from './core/noise.js';
import { UPDRAFTS } from './world_wonders.js';

export class Air {
  constructor(app) { this.app = app; this.v = new THREE.Vector3(); this.inThermal = 0; this.ups = UPDRAFTS.map(u => ({ x: u.x, z: u.z, r: u.r, h: u.top })); }
  /** what the air does to the boat at p: { v, gauge } or null */
  at(p, dt) {
    let th = 0; for (const T of this.ups) { const d = Math.hypot(p.x - T.x, p.z - T.z); if (d < T.r * 1.25 && p.y < T.h) { th = clamp(1.25 - d / T.r); this.v.set(0, 11 * th * clamp((T.h - p.y) / 10), 0); break; } } this.inThermal = th; if (!th) return null;
    this.t = (this.t || 0) + dt; if (this.t > 1.1) { this.t = 0; this.app.flight.combo.add('thermal', 18, true); } return { v: this.v, gauge: 0.34 * th };
  }
}
