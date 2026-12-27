// Four lighthouses, tall and white, around the plaza. Each one speaks for a group of Sentries: its light turns mint when the group has signed.
import { THREE, PAL, G, Builder, xf, arch, villager } from '../core/kit.js';
import { turned, hoop, door, pane, Lamp, Beam } from '../core/stage_set.js';

/** where the towers stand: [x, z, height] */
export const WIDE = [[-10.6, -5.2, 7.4], [-4.5, -10.9, 9.2], [4.5, -10.9, 8.4], [10.6, -5.2, 7.0]];
export const SIGNED = '#46dcae';
/** one lighthouse, h metres from the ground to the gallery */
export function tower(h = 8) {
  const g = new THREE.Group(), b = new Builder(), top = h; b.add(turned([[1.62, 0], [1.62, 0.26], [1.53, 0.36], [1.34, 0.38]], 56, 22), PAL.stone, null, 'stone');
  b.add(turned([[1.22, 0.34], [1.12, 1.5], [0.86, h * 0.5], [0.68, h - 1.0], [0.72, h - 0.5], [1.08, h - 0.06]], 56, 50), PAL.stoneL, null, 'plaster'); b.add(turned([[1.08, h - 0.07], [1.17, h - 0.02], [1.17, h + 0.07], [1.08, h + 0.1], [0.5, h + 0.1]], 56, 20), PAL.stoneL, null, 'stone');
  b.add(hoop(0.70, h - 0.92, 0.024), PAL.brass, null, 'brass'); // one line of brass under the gallery, and a rail as thin as a thread
  b.add(hoop(1.08, h + 0.58, 0.016), PAL.brass, null, 'brass'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.add(G.cyl(0.011, 0.011, 0.5, 6), PAL.brass, xf(Math.cos(a) * 1.08, h + 0.08, Math.sin(a) * 1.08), 'brass'); }
  b.add(turned([[0.62, h + 0.08], [0.62, h + 0.26], [0.56, h + 0.3]], 40, 12), PAL.stoneL, null, 'plaster'); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; b.add(G.cyl(0.018, 0.018, 1.12, 8), PAL.stoneL, xf(Math.cos(a) * 0.55, h + 0.28, Math.sin(a) * 0.55), 'plaster'); }
  b.add(turned([[0.56, h + 1.38], [0.76, h + 1.4], [0.76, h + 1.47], [0.6, h + 1.66], [0.32, h + 1.86], [0.05, h + 1.96]], 48, 26), PAL.stoneL, null, 'plaster'); b.add(G.cyl(0.016, 0.03, 0.5, 8), PAL.brass, xf(0, h + 1.92, 0), 'brass'); b.add(G.sph(0.06, 14, 10), PAL.brass, xf(0, h + 2.44, 0), 'brass');
  { const s = door(new THREE.Shape(), 0.34, 0.72); b.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 20 }), PAL.stoneL, xf(0, 0.36, 0.94), 'plaster'); b.add(new THREE.ExtrudeGeometry(door(new THREE.Shape(), 0.26, 0.7), { depth: 0.04, bevelEnabled: false, curveSegments: 20 }), PAL.wood, xf(0, 0.37, 1.27), 'wood'); }
  for (const [y, a] of [[0.42, 0.5], [0.66, -0.4]]) { const r = 1.22 + (0.70 - 1.22) * y * 1.02; b.glow(new THREE.ShapeGeometry(door(new THREE.Shape(), 0.09, 0.26), 12), PAL.lamp, xf(Math.sin(a) * r, h * y, Math.cos(a) * r, 0, a, 0), 1.0); }
  g.add(b.build()); const L = new Lamp({ r: 0.25, halo: 11, color: SIGNED }), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.12, 40, 1, true), pane()), beam = new Beam({ len: 20, r0: 0.16, r1: 2.0, color: SIGNED }); L.position.y = glass.position.y = beam.position.y = top + 0.84; g.add(L, beam, glass);
  let on = 0, goal = 0, ray = 0, rayGoal = 0; const eye = new THREE.Vector3(0, top + 0.84, 0);
  return Object.assign(g, { h, lamp: L, beam, eye, set(v) { goal = v; return g; },
    /** its size, 1 = as it stands on the island. The beam keeps its length */
    resize(k) { g.size = k; g.scale.setScalar(k); beam.scale.z = 1 / k; return g; }, now(v) { goal = on = v; L.set(v); return g; },
    /** turns the beam towards a point of the stage; null puts it out */
    aim(p, v = 1) { if (p) { beam.lookAt(g.parent ? g.parent.localToWorld(new THREE.Vector3(...(p.toArray?.() || p))) : new THREE.Vector3(...p)); } rayGoal = p ? v : 0; return g; },
    tick(dt) { on += (goal - on) * Math.min(1, dt * 4); L.set(on); ray += (rayGoal - ray) * Math.min(1, dt * 3); beam.set(ray); } });
}
export function landmark() {
  const g = new THREE.Group(), b = new Builder(); arch.plaza(b, 16.4, 0.02); arch.stairs(b, 0, 0, 16, 0, 7, 4.6); g.add(b.build()); const T = WIDE.map(([x, z, h]) => { const t = tower(h); t.position.set(x, 0, z); t.rotation.y = -Math.atan2(x, -z) * 0.55; t.up = t.want = 1; t.size = 1; g.add(t); return t; });
  let lit = 0, mine = false; const stand = t => { const k = t.up * t.up * (3 - 2 * t.up); t.visible = k > 0.002; t.position.y = -(1 - k) * (t.h + 2.7) * t.size; }, api = { group: g, towers: T, setLit(v) { lit = v; if (!mine) T.forEach(t => t.set(v * 0.85)); },
    /** the four towers back in their place, as they are seen from the sea */
    reset() { mine = false; T.forEach((t, i) => { const [x, z] = WIDE[i]; t.aim(null); t.set(lit * 0.85); t.resize(1); t.position.set(x, 0, z); t.up = t.want = 1; stand(t); }); },
    /** a lesson holds the lights: all dark, and the great towers go down into the plaza */
    take() { mine = true; T.forEach(t => { t.set(0); t.aim(null); t.want = 0; }); },
    /** tower i waits under the floor at this place; size = its scale */
    put(i, x, z, size) { const t = T[i]; t.resize(size); t.position.set(x, 0, z); t.up = t.want = 0; stand(t); return t; }, rise(i, v = true) { T[i].want = v ? 1 : 0; return T[i]; },
    update(dt) { for (const t of T) { if (t.up !== t.want) { t.up = t.want > t.up ? Math.min(1, t.up + dt / 0.95) : Math.max(0, t.up - dt / 0.8); stand(t); } t.tick(dt); } } }; return api;
}
/** Vega, who keeps the lights */
export function crew(ctx, { vega = [-6.6, 0, -0.4, 0.75], size = 1.4 } = {}) { const V = villager('#e2a63a', { scale: size }); V.position.set(vega[0], vega[1], vega[2]); V.rotation.y = vega[3]; ctx.add(V); return { vega: V, all: [V] }; }
