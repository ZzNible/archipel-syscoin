// The garden: a round gate one walks through, and a tree in blossom that leans over it.
import { THREE, PAL, G, Builder, xf, arch, villager } from '../core/kit.js';
import { turned, melt, Lamp } from '../core/stage_set.js';
import { Sprig } from '../world_flora.js';
import { leafMat } from '../world_mat.js';

export const GATE = { x: -8.0, z: -8.2, ry: 0.72, r: 3.5, y: 3.95, s: 0.86 };
export function landmark(I, app) {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), A = new THREE.Group(), { r, y } = GATE; arch.plaza(b, 14.6, 0.02); arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6); g.add(b.build());
  // the ring: a soft section, one line of brass on its inner edge
  { const w = 0.5, d = 0.62, q = 0.22, S = []; const arc = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; S.push(new THREE.Vector2(cx + Math.cos(a) * q, cy + Math.sin(a) * q)); } }; arc(r + w - q + w * 0, d - q, 0); arc(r - w + q, d - q, Math.PI / 2); arc(r - w + q, -d + q, Math.PI); arc(r + w - q, -d + q, -Math.PI / 2); S.push(S[0].clone()); const ring = new THREE.LatheGeometry(S, 128).rotateX(Math.PI / 2); ring.computeVertexNormals(); k.add(ring, PAL.stoneL, xf(0, y, 0), 'plaster'); }
  for (const z of [0.63]) k.add(new THREE.TorusGeometry(r, 0.022, 8, 128), PAL.brass, xf(0, y, z), 'brass');
  // it stands on a long low stone; two quiet walls hold it and go down to the ground
  k.add(G.rbox(9.6, 0.36, 2.5, 0.12, 4), PAL.stone, xf(0, 0.18, 0), 'stone'); k.add(G.rbox(4.4, 0.34, 1.8, 0.12, 4), PAL.stoneL, xf(0, 0.42, 0), 'stone');
  for (const s of [-1, 1]) { const S = new THREE.Shape(); S.moveTo(s * 2.35, 0.2); S.lineTo(s * 5.1, 0.2); S.bezierCurveTo(s * 5.15, 1.0, s * 4.6, 1.75, s * 3.35, 2.15); S.lineTo(s * 2.9, 2.2); S.bezierCurveTo(s * 2.65, 1.6, s * 2.4, 1.0, s * 2.35, 0.2); k.add(new THREE.ExtrudeGeometry(S, { depth: 0.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5, curveSegments: 24 }), PAL.stoneL, xf(0, 0.05, -0.25), 'plaster'); }
  // the tree: one leaning trunk, three limbs, blossom in soft clouds
  k.add(melt([{ p: [[4.9, -0.5, -1.7], [4.75, 1.6, -1.65], [3.9, 3.8, -1.5], [3.5, 5.8, -1.3], [2.5, 7.6, -1.1]], r: u => 0.46 - 0.28 * u }, { p: [[3.95, 3.7, -1.5], [5.1, 5.2, -1.6], [5.9, 6.6, -1.5]], r: u => 0.24 - 0.11 * u }, { p: [[3.6, 5.4, -1.35], [2.3, 6.5, -0.7], [0.7, 7.7, -0.5]], r: u => 0.2 - 0.1 * u }], { k: 0.5, cell: 0.12 }), '#a98a78', null, 'wood');
  const bloom = new Sprig(9); bloom.crown([[2.9, 8.7, -1.1, 1.7], [1.2, 8.5, -0.6, 1.25], [4.6, 8.35, -1.5, 1.5], [3.4, 8.0, 0.2, 1.15], [3.6, 9.5, -1.6, 1.15]], 1, '#dfa3b4', '#fdeaee', { flat: 0.72 }); bloom.crown([[6.0, 7.1, -1.5, 1.2], [5.3, 7.0, -0.7, 0.9], [6.7, 6.8, -1.9, 0.7]], 1, '#dfa3b4', '#fdeaee', { flat: 0.7 }); bloom.crown([[0.1, 7.75, -0.4, 0.85], [-0.7, 7.6, -0.3, 0.6]], 1, '#dfa3b4', '#fdeaee', { flat: 0.66 }); const crown = new THREE.Mesh(bloom.build(), leafMat()); crown.castShadow = crown.receiveShadow = true; A.add(crown);
  k.add(turned([[1.35, 0], [1.35, 0.2], [1.2, 0.3], [0.2, 0.32]], 48, 16), '#a9c487', xf(4.9, 0, -1.7), 'leaf'); A.add(k.build()); const L = new Lamp({ r: 0.26, halo: 10 }), wire = new Builder(); wire.add(G.cyl(0.012, 0.012, 1.1, 6), PAL.brass, xf(0, y + r - 1.55, 0), 'brass'); A.add(wire.build()); L.position.set(0, y + r - 1.75, 0); A.add(L); A.position.set(GATE.x, 0, GATE.z); A.rotation.y = GATE.ry; A.scale.setScalar(GATE.s); g.add(A);
  let lit = 0, on = 0.2, next = 1; const p = new THREE.Vector3(); return { group: g, gate: A, lamp: L, setLit(v) { lit = v; }, reset() {}, update(dt, t, here) { on += (0.3 + lit * 0.7 - on) * Math.min(1, dt * 3); L.set(on);
    next -= dt; if (next < 0 && app?.fx?.emit && here) { next = 0.7; A.localToWorld(p.set(1 + Math.random() * 5, 7, -1.2 + Math.random() * 1.6)); app.fx.emit(p, '#f7c6d2', { v: [0.4, -0.55, 0.25], life: 6, size: 0.12, k: 0.9, kind: 3, add: 0, grow: 1, drag: 0.1 }); } } };
}
export function crew(ctx, { hana = [-5.45, 0, -0.7, 0.75] } = {}) { const H = villager('#c4477f', { hat: 'straw', scale: 1.4 }); H.position.set(hana[0], hana[1], hana[2]); H.rotation.y = hana[3]; ctx.add(H); return { hana: H, all: [H] }; }
