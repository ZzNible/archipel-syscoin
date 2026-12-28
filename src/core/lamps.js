// The number of point lights is written in the shader of every lit material: one lamp more or less, and nearly all of them are compiled again, in one long frame.
// So that number never changes: each time a lamp of the scene is hidden or leaves it, a dark one takes its place in the count. The picture is the same.
import * as THREE from 'three';

const all = new Set(), OWN = 1, GUESTS = 2; // the lamp at the bow is always there ; a chapter or a challenge brings two more at most
/** every point light goes through here: track(new PointLight(...)). Those of a thing that is made ready before it is shown are found by themselves, see ahead.js */
export const track = l => { if (l.name !== 'dark') all.add(l); return l; };

export class Lamps {
  /** as soon as there is a scene, before any shader is asked for: the number is the same with an empty world and with a full one */
  constructor(scene) {
    this.scene = scene; scene.traverse(o => { if (o.isPointLight) track(o); }); this.n = OWN + GUESTS; this.dark = Array.from({ length: this.n }, () => { const l = new THREE.PointLight(0x000000, 0, 0.01, 2); l.position.set(0, -500, 0); l.visible = false; l.name = 'dark'; scene.add(l); return l; }); this.level();
  }
  /** lamps that light the scene right now; those that have left it for good are forgotten */
  count() { let n = 0; for (const l of all) { let on = true, o = l; for (; o.parent; o = o.parent) if (!o.visible) on = false; if (o !== this.scene) { if (l.userData.seen) all.delete(l); continue; } l.userData.seen = true; if (on) n++; } return n; }
  /** before each picture */
  level() { const k = this.n - this.count(); this.dark.forEach((l, i) => { l.visible = i < k; }); }
}
