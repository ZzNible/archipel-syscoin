// The greenhouse: a dome of glass on thin white ribs, and one tree inside. What grows here is shown to everybody.
import { THREE, PAL, G, Builder, xf, glow, arch, villager } from '../core/kit.js';
import { turned, hoop, door, melt, limb, pane, Lamp } from '../core/stage_set.js';
import { Sprig } from '../world_flora.js';
import { leafMat } from '../world_mat.js';

export const DOME = { x: -8.2, z: -8.4, ry: 0.68, r: 4.7, y: 1.15 };
export function landmark() {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), D = new THREE.Group(), { r, y } = DOME, H = 1.22; arch.plaza(b, 16.4, 0.02); arch.stairs(b, 0, 0, 16, 0, 7, 4.6); g.add(b.build());
  k.add(turned([[r + 0.62, 0], [r + 0.62, 0.3], [r + 0.52, 0.42], [r + 0.2, 0.44]], 96, 22), PAL.stone, null, 'stone'); k.add(turned([[r + 0.12, 0.4], [r + 0.12, y - 0.08], [r + 0.06, y], [r - 0.16, y], [r - 0.2, y - 0.1], [r - 0.2, 0.45]], 96, 36), PAL.stoneL, null, 'plaster'); k.add(hoop(r + 0.1, y - 0.16, 0.02, 120), PAL.brass, null, 'brass');
  // twelve ribs as thin as a finger, two rings, a small crown
  const n = 12, size = () => [0.085, 0.13]; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, P = []; for (let j = 0; j <= 14; j++) { const e = j / 14 * Math.PI / 2 * 0.965; P.push([0, y + Math.sin(e) * r * H, Math.cos(e) * r]); } const R = limb(P, size, { n: 44, m: 10, up: [0, 0.4, 1], caps: false, square: 0.3 }); k.add(R.rotateY(a), PAL.stoneL, null, 'plaster'); }
  for (const e of [0.42, 0.86]) k.add(hoop(Math.cos(e) * r, y + Math.sin(e) * r * H, 0.036, 120), PAL.stoneL, null, 'plaster'); const top = y + r * H; k.add(turned([[0.5, top - 0.12], [0.56, top], [0.44, top + 0.1], [0.4, top + 0.12]], 40, 14), PAL.stoneL, null, 'plaster');
  // the way in: a small arch
  { const w = 0.95, h = 1.35, S = door(new THREE.Shape(), w + 0.2, h); S.holes.push(door(new THREE.Path(), w, h, 0.01)); k.add(new THREE.ExtrudeGeometry(S, { depth: 0.95, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 28 }), PAL.stoneL, xf(0, 0.42, r - 0.42), 'plaster'); k.add(new THREE.TorusGeometry(w + 0.2, 0.02, 8, 40, Math.PI), PAL.brass, xf(0, 0.42 + h, r + 0.59), 'brass'); k.add(G.rbox(2.6, 0.22, 1.0, 0.06, 3), PAL.stone, xf(0, 0.11, r + 0.95), 'stone'); }
  // the tree
  k.add(turned([[0.1, 0.52], [r - 0.3, 0.52]], 72, 4), '#a9c487', null, 'leaf'); k.add(melt([{ p: [[0, 0.3, 0], [0.1, 1.5, 0], [-0.05, 2.7, 0], [0.1, 3.7, 0]], r: u => 0.24 - 0.12 * u }, { p: [[0, 1.9, 0], [0.55, 2.7, 0.15], [1.05, 3.3, 0.2]], r: u => 0.13 - 0.06 * u }, { p: [[0, 2.2, 0], [-0.6, 2.9, -0.2], [-1.0, 3.5, -0.2]], r: u => 0.12 - 0.05 * u }], { k: 0.25, cell: 0.075 }), '#b89a7c', null, 'wood');
  const leaves = new THREE.Mesh(new Sprig(5).crown([[0.05, 4.6, 0, 1.2], [1.2, 3.95, 0.25, 0.92], [-1.15, 4.0, -0.2, 0.96], [0.1, 3.8, 0.95, 0.86], [0, 3.85, -1.0, 0.86], [0.5, 5.2, -0.1, 0.7]], 1, '#7f9f72', '#c6daa2', { flat: 0.9 }).build(), leafMat()); leaves.castShadow = leaves.receiveShadow = true; D.add(leaves);
  D.add(k.build()); const glass = new THREE.Mesh(new THREE.SphereGeometry(r, 72, 32, 0, Math.PI * 2, 0, Math.PI / 2), pane('#e6f4f2', { edge: 0.55, veil: 0.045 })); glass.scale.y = H; glass.position.y = y; glass.renderOrder = 2; D.add(glass);
  const L = new Lamp({ r: 0.24, halo: 11 }), warm = glow('#ffd9a0', 7, 0); L.position.y = top + 0.42; warm.position.y = 2.6; D.add(L, warm); D.position.set(DOME.x, 0, DOME.z); D.rotation.y = DOME.ry; g.add(D); let lit = 0, on = 0.2;
  return { group: g, dome: D, glass, setLit(v) { lit = v; }, reset() {}, update(dt) { on += (0.25 + lit * 0.75 - on) * Math.min(1, dt * 3); L.set(on); warm.material.opacity = 0.05 + 0.1 * on; } };
}
export function crew(ctx, { zelie = [-6.2, 0, -0.9, 0.75] } = {}) { const Z = villager('#17907a', { hat: 'bun', scale: 1.4 }); Z.position.set(zelie[0], zelie[1], zelie[2]); Z.rotation.y = zelie[3]; ctx.add(Z); return { zelie: Z, all: [Z] }; }
