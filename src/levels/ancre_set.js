// Scenery and props of chapter 3 (the Anchor): monument, train, telescope view, council rings, violet city.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, block, glyphMesh, logoGeo, matFlat, arch, rng } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { energyMat, gear, crates, crystal } from './_props.js';

export const BR = '#c98b4a', BRL = '#e9ba72', BRD = '#8c5a3a', IRON = '#4a4570', NIGHT = '#141a4c', KEEP = PAL.sysLight, ADV = PAL.btc;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), RAD = Math.PI / 180;

// ---------- anchor ----------
const armGeo = () => { const s = new THREE.Shape(), R = 4.9, a0 = 205 * RAD, a1 = 335 * RAD, ex = Math.cos(a1) * R * 0.9, ey = 4.9 + Math.sin(a1) * R + 0.42, c2 = 7.5, r2 = Math.hypot(ex, ey - c2), b1 = Math.atan2(ey - c2, ex); s.absarc(0, 4.9, R, a0, a1, false); s.lineTo(ex, ey); s.absarc(0, c2, r2, b1, -Math.PI - b1, true); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 1, curveSegments: 20 }).translate(0, 0, -0.45); };
const flukeGeo = s => { const p = new THREE.Shape(); p.moveTo(s * 5.35, 5.1); p.lineTo(s * 5.75, 2.2); p.lineTo(s * 4.5, 2.75); p.lineTo(s * 3.15, 3.35); p.closePath(); return new THREE.ExtrudeGeometry(p, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 1 }).translate(0, 0, -0.75); };
/** admiralty anchor, 10.6 m tall, crown at y = 0 */
export function drawAnchor(b, M, col, trim) {
  const at = m => M ? M.clone().multiply(m) : m, c = col, t = trim || BRL;
  b.add(G.cyl(0.4, 0.66, 8.6, 8), c, at(xf(0, 0.6, 0))); b.add(armGeo(), c, at(xf())); b.add(flukeGeo(1), t, at(xf())); b.add(flukeGeo(-1), t, at(xf())); b.add(G.cone(0.72, 1.1, 4), t, at(xf(0, 0.55, 0, Math.PI, Math.PI / 4)));
  for (const [y, r] of [[1.35, 0.92], [4.6, 0.72], [7.4, 0.66], [8.95, 0.6]]) b.add(G.cyl(r, r, 0.34, 8), t, at(xf(0, y, 0)));
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 6.2, 8).rotateZ(Math.PI / 2), c, at(xf(0, 8.25, 0))); for (const s of [-1, 1]) { b.add(G.sph(0.52, 9, 7), t, at(xf(s * 3.2, 8.25, 0))); b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 8).rotateZ(Math.PI / 2), t, at(xf(s * 1.1, 8.25, 0))); }
  b.add(G.tor(0.86, 0.2, 7, 20), t, at(xf(0, 9.95, 0)));
}
/** hand-sized copy: the probe and the marker of the current reference. Its ring sits at the origin. */
export function miniAnchor(size = 1, col = BRL, bright = 0) { const b = new Builder(), s = size / 10.6; drawAnchor(bright ? { add: (q, c, m) => b.glow(q, c, m, bright) } : b, xf(0, -9.95 * s, 0, 0, 0, 0, s), col, '#fff0cc'); const g = b.build({ receive: false }); const h = glow(PAL.lamp, size * 1.7, 0.35); h.position.y = -size * 0.55; g.add(h); return g; }

/** rounded square frame: every place where a fingerprint can be engraved */
const frameGeo = (w, t, r, d) => { const sq = (P, a, q) => { P.moveTo(-a + q, -a); P.lineTo(a - q, -a); P.quadraticCurveTo(a, -a, a, -a + q); P.lineTo(a, a - q); P.quadraticCurveTo(a, a, a - q, a); P.lineTo(-a + q, a); P.quadraticCurveTo(-a, a, -a, a - q); P.lineTo(-a, -a + q); P.quadraticCurveTo(-a, -a, -a + q, -a); return P; }, s = sq(new THREE.Shape(), w / 2, r); if (t) s.holes.push(sq(new THREE.Path(), w / 2 - t, r * 0.7)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -d / 2); };
function slotPlate(b, w, x, y, z) { b.add(frameGeo(w * 1.2, 0, 0.2, 0.2), BRD, xf(x, y, z - 0.12)); b.add(frameGeo(w, 0, 0.14, 0.08), NIGHT, xf(x, y, z - 0.02)); }
const slotRing = (w, c, k) => mesh(frameGeo(w * 1.1, 0.07, 0.17, 0.1), glowMat(c, k), { cast: false, receive: false });

// ---------- links of light ----------
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6).rotateX(Math.PI / 2);
export function link(color = PAL.btcLight, r = 0.06, k = 1.3, opacity = 1) { const m = mesh(unitCyl, glowMat(color, k, opacity), { cast: false, receive: false }); m.userData.r = r; m.userData.noPick = true; return m; }
export function stretch(m, a, b) { const d = a.distanceTo(b), r = m.userData.r; m.position.copy(a).lerp(b, 0.5); m.scale.set(r, r, Math.max(0.001, d)); m.quaternion.setFromUnitVectors(V3(0, 0, 1), b.clone().sub(a).normalize()); return m; }

// ---------- the monument ----------
export const TIP = V3(-2.8, 19.5, -13), CONS = [[-20.4, 24.8, -15], [-12.7, 27.2, -15], [-5, 28.5, -15], [2.7, 28.8, -15], [10.4, 28, -15], [18, 26.1, -15]].map(p => V3(...p));
const TAIL = [[-28.2, 27, -21], [-35, 31, -28], [-41, 36.6, -36], [-46, 43.6, -45]].map(p => V3(...p));

function lanternInto(b, p, s) { const t = 0.05 * s, h = s / 2, k = 1.15; for (const a of [-h, h]) for (const c of [-h, h]) { b.glow(G.box(s + t, t, t), PAL.btcLight, xf(p.x, p.y + a, p.z + c), k); b.glow(G.box(t, s + t, t), PAL.btcLight, xf(p.x + a, p.y, p.z + c), k); b.glow(G.box(t, t, s + t), PAL.btcLight, xf(p.x + a, p.y + c, p.z), k); } b.glow(G.ico(0.2 * s, 1), PAL.btc, xf(p.x, p.y, p.z), 2.3); }
function constellation(pts, sizes, join) {
  const g = new THREE.Group(), b = new Builder(); pts.forEach((p, i) => lanternInto(b, p, sizes(i))); const all = join ? [join, ...pts] : pts;
  for (let i = 1; i < all.length; i++) { const a = all[i - 1], c = all[i], d = c.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.clone().normalize()), L = d.length() - 4.4; if (L > 0) b.glow(new THREE.CylinderGeometry(0.1, 0.1, L, 5).rotateX(Math.PI / 2), PAL.btcLight, new THREE.Matrix4().compose(a.clone().lerp(c, 0.5), q, V3(1, 1, 1)), 1.4); }
  const grp = b.build({ cast: false, receive: false }); g.add(grp); const shells = new THREE.InstancedMesh(G.rbox(1, 1, 1, 0.1, 1), newMat(PAL.btc, { flat: false, opacity: 0.4, rough: 0.12, emissive: PAL.btc, ei: 0.4, rim: 0.5 }), pts.length), m = new THREE.Matrix4(); pts.forEach((p, i) => { const s = sizes(i) * 0.97; m.makeScale(s, s, s).setPosition(p); shells.setMatrixAt(i, m); }); shells.frustumCulled = false; g.add(shells); return g;
}

export function landmark(I) {
  const g = new THREE.Group(), b = new Builder(), ST = ['#8f7f97', '#a39099', '#7c6f92'], R = rng(77); arch.plaza(b, 14.6, 0.02, '#c0aca6', '#857a98', 4);
  // compass rose inlaid in the plaza
  { const star = (n, r1, r2, off) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = off + i / (n * 2) * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2); }; b.add(star(4, 2.8, 0.8, Math.PI / 4), '#6a5f8c', xf(0, 0.1, -3.2)); b.add(star(4, 3.9, 0.85, Math.PI / 2), BR, xf(0, 0.13, -3.2)); b.add(new THREE.TorusGeometry(4.15, 0.09, 4, 48).rotateX(Math.PI / 2), BR, xf(0, 0.12, -3.2)); }
  // cliff rocks that carry the crane
  for (const [x, y, z, s, k] of [[12.6, -1.2, -13.4, 4.4, 5], [16.2, -1.6, -11.4, 3.2, 8], [9.6, -1.4, -16.6, 3.6, 12], [15.4, 0.4, -15.6, 2.8, 17], [5.4, -2, -17.8, 3, 21], [-6.5, -2.2, -17.2, 2.9, 25], [-11.6, -1.8, -14.6, 3.1, 31], [18.6, -1.6, -7.4, 2, 33]]) b.add(G.rock(s, k), (px, py) => new THREE.Color('#5f5580').lerp(new THREE.Color('#a58f9c'), clamp((py + 1) / 4)), xf(x, y, z, 0, k, 0, 1, 1.15, 1));
  // the crane: a tapering horn of stone voussoirs
  const horn = new THREE.CatmullRomCurve3([[13.4, -1.5], [13.9, 5], [13, 11.6], [9.8, 17.4], [4.9, 20.9], [0.6, 21.3], [-1.6, 20.5]].map(p => V3(p[0], p[1], -13))), N = 27;
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, p = horn.getPointAt(u), t = horn.getTangentAt(u), w = 4 - 2.7 * Math.pow(u, 0.85), a = Math.atan2(t.y, t.x), L = horn.getLength() / N; b.add(G.box(L * 0.97, w, w * 0.86 + 0.3), ST[i % 3], new THREE.Matrix4().makeRotationZ(a).setPosition(p)); if (i % 5 === 3) { b.add(G.box(0.46, w + 0.34, w * 0.86 + 0.62), BR, new THREE.Matrix4().makeRotationZ(a).setPosition(p)); b.glow(G.box(0.2, 0.5, 0.06), PAL.lamp, new THREE.Matrix4().makeRotationZ(a).setPosition(p.x, p.y, p.z + w * 0.43 + 0.33), 2); } }
  b.add(G.slab(6.2, 1.1, 5.6), '#6a5f86', xf(13.4, -0.1, -13)); b.add(G.slab(5.3, 0.9, 4.8), '#a39099', xf(13.45, 0.9, -13)); b.add(G.box(5.5, 0.16, 5), BR, xf(13.45, 1.84, -13)); for (const [x, y] of [[11.5, 5.2], [11.3, 8.6]]) b.glow(G.box(0.4, 0.75, 0.1), PAL.lamp, xf(x + 2, y, -11.1), 1.8);
  // brass head of the crane, where the chain runs through
  b.add(new THREE.TorusGeometry(1.35, 0.26, 8, 24).rotateX(Math.PI / 2), BRL, xf(TIP.x, TIP.y, TIP.z)); b.add(new THREE.TorusGeometry(1.35, 0.14, 6, 24).rotateX(Math.PI / 2), BRD, xf(TIP.x, TIP.y - 0.45, TIP.z)); b.add(G.box(1.3, 0.55, 0.9), BR, xf(-1.3, 19.85, -13, 0, 0, 0.45)); b.add(G.box(1.5, 1.5, 1.7), BR, xf(-1.35, 20.7, -13, 0, 0, -0.35));
  // brace ropes and hanging lanterns
  const rope = (p, q, sag, r = 0.05) => { const m = p.clone().lerp(q, 0.5); m.y -= sag; return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, m, q), 14, r, 4); }, lant = (x, y, z) => { b.add(G.cyl(0.02, 0.02, 0.5, 4), PAL.dark, xf(x, y, z)); b.add(G.cone(0.26, 0.2, 5), PAL.dark, xf(x, y - 0.02, z)); b.glow(G.cyl(0.17, 0.2, 0.36, 6), PAL.lamp, xf(x, y - 0.4, z), 2.2); };
  for (const [x, y] of [[9.7, 14.3], [6.3, 17.2], [2.6, 18.6]]) lant(x, y, -12.4);
  // telescope turret on the left
  const T = [-10.4, 0, -6.6]; b.add(G.cyl(3, 3.5, 1, 8), '#6a5f86', xf(T[0], 0, T[2])); b.add(G.cyl(2.3, 2.75, 1.7, 8), '#a39099', xf(T[0], 1, T[2])); b.add(G.cyl(2.6, 2.4, 0.34, 8), BR, xf(T[0], 2.7, T[2])); b.add(G.cyl(0.95, 1.2, 0.6, 10), IRON, xf(T[0], 3.02, T[2])); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; if (i % 2) b.glow(G.box(0.36, 0.7, 0.12), PAL.lamp, new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(T[0] + Math.cos(a) * 2.36, 1.9, T[2] + Math.sin(a) * 2.36), 1.7); }
  arch.stairs(b, T[0] + 1.7, 2.6, T[2] + 2.1, 0.7, 8, 1.7, '#a39099');
  // rails across the plaza, with a portal at each end
  for (const s of [-0.55, 0.55]) { b.add(G.box(31, 0.12, 0.12), '#b9b4d6', xf(0, 0.3, 4.2 + s)); b.add(G.box(31, 0.06, 0.24), IRON, xf(0, 0.23, 4.2 + s)); } for (let i = 0; i < 34; i++) b.add(G.box(0.36, 0.12, 1.75), i % 2 ? PAL.wood : '#7a4f42', xf(-15 + i * 0.91, 0.16, 4.2, 0, (R() - 0.5) * 0.06, 0)); b.add(G.slab(30, 0.12, 2.3), '#75698c', xf(0, 0.03, 4.2));
  for (const s of [-1, 1]) { const M = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(s * 15.2, -0.3, 4.2), at = m => M.clone().multiply(m); b.add(G.arch(4.5, 5, 1.2, 0.7), '#a39099', at(xf())); b.add(G.arch(5, 4.6, 0.7, 0.62), '#6a5f86', at(xf())); b.add(G.box(0.8, 0.9, 1.5), BR, at(xf(0, 4.75, 0))); b.glow(G.oct(0.26), PAL.sys, xf(s * 14.55, 4.5, 4.2), 2.4); b.glow(G.oct(0.26), PAL.sys, xf(s * 14.3, 4.45, 4.2), 2.2); }
  // edge of the cliff: bollards and rope
  { const pts = []; for (let i = 0; i <= 9; i++) { const a = (-152 + i * 13.6) * RAD; pts.push(V3(Math.cos(a) * 14.1, 0, Math.sin(a) * 14.1)); } pts.forEach((p, i) => { b.add(G.cyl(0.16, 0.22, 1, 7), IRON, xf(p.x, 0, p.z)); b.add(G.sph(0.22, 7, 5), BR, xf(p.x, 1.08, p.z)); if (i) b.add(rope(pts[i - 1].clone().setY(0.92), p.clone().setY(0.92), 0.5), '#d8b48a', xf()); }); }
  for (const [x, z] of [[-13, 7.6], [13, 7.6], [-13.6, 0.4], [13.6, 0.2], [-5.6, 12.4], [5.6, 12.4], [6.6, -11.4]]) arch.lamp(b, x, 0, z, 2.6, '#ffb45a');
  // signal flags
  const flags = (p, q, sag, n) => { const m = p.clone().lerp(q, 0.5); m.y -= sag; const c = new THREE.QuadraticBezierCurve3(p, m, q); b.add(new THREE.TubeGeometry(c, 14, 0.035, 4), '#5b4a5e', xf()); for (let i = 1; i < n; i++) { const o = c.getPoint(i / n), t = c.getTangent(i / n), s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0, -0.74); s.closePath(); b.add(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), [PAL.btc, '#f3e6d2', PAL.sys, '#e0685a'][i % 4], new THREE.Matrix4().makeRotationY(-Math.atan2(t.z, t.x)).setPosition(o)); } };
  b.add(G.cyl(0.09, 0.14, 6.2, 6), PAL.woodD, xf(-13.4, 0, 1.8)); flags(V3(-10.4, 7.4, -7.6), V3(-13.4, 6.1, 1.8), 1.1, 11); b.add(G.cyl(0.09, 0.14, 6.2, 6), PAL.woodD, xf(13.6, 0, 2)); flags(V3(13, 9.6, -11), V3(13.6, 6.1, 2), 1.4, 14); b.add(G.cyl(0.07, 0.09, 4.2, 6), BR, xf(-10.4, 3.4, -7.9));
  arch.house(b, 12.4, 0.1, -5.4, -0.95, 1.12, '#4d5fa8', '#e2c6a6'); crates(b, 9.6, -8.8, 6); crates(b, -13, -1.8, 11); arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6, '#a39099');
  // coil of spare chain and a capstan
  for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(1.05 - i * 0.12, 0.17, 5, 18).rotateX(Math.PI / 2), i % 2 ? BRD : BR, xf(4.6, 0.28 + i * 0.3, -9.4)); b.add(G.cyl(0.62, 0.86, 1.3, 9), PAL.woodD, xf(-5.6, 0.05, -10.2)); b.add(G.cyl(0.95, 0.8, 0.3, 9), BR, xf(-5.6, 1.35, -10.2)); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 5).rotateZ(Math.PI / 2), PAL.wood, xf(-5.6, 1.5, -10.2, 0, i * Math.PI / 4, 0));
  g.add(b.build());
  // the anchor itself, swinging a little
  const swing = new THREE.Group(); swing.position.copy(TIP); const ab = new Builder(), tone = (lo, hi) => (x, y) => new THREE.Color(lo).lerp(new THREE.Color(hi), clamp((y + 14.6) / 9)).lerp(new THREE.Color('#5fa394'), clamp(0.42 - (y + 14.6) / 6) * (0.75 + 0.5 * Math.sin(x * 2.3 + y * 1.7))); drawAnchor(ab, xf(0, -14.7, 0, 0, 0, 0, 1), tone('#7a4a34', '#d1944f'), tone('#a06a40', '#f0c27c')); swing.add(ab.build());
  const inlayM = glowMat(PAL.sysLight, 0.25), ib = new Builder(); for (const z of [0.5, -0.5]) { ib.glow(G.box(0.16, 5.4, 0.05), '#fff', xf(0, -9.6, z * 1.3), 1); for (const s of [-1, 1]) ib.glow(G.box(2.1, 0.12, 0.05), '#fff', xf(s * 1.75, -6.45, z * 0.62), 1); } const lg = logoGeo(1.55, 0.12); lg.translate(0, -13.95, 0.66); ib._add(ib.e, lg, '#fff', null, 1); const inlay = ib.build({ cast: false }).userData.glow; inlay.material = inlayM; swing.add(inlay); g.add(swing);
  // telescope
  const scope = new THREE.Group(); scope.position.set(T[0], 5.1, T[2]); { const tb = new Builder(), X = (y, r1, r2, h, c) => tb.add(new THREE.CylinderGeometry(r1, r2, h, 14).translate(0, y, 0), c, xf()); X(0.4, 0.62, 0.5, 4.8, '#3f4f94'); X(2.9, 0.82, 0.66, 0.7, BRL); X(3.3, 0.9, 0.9, 0.22, BR); X(1.2, 0.68, 0.68, 0.24, BR); X(-0.6, 0.62, 0.62, 0.24, BR); X(-2.3, 0.36, 0.48, 0.9, BRL); X(-3, 0.22, 0.22, 0.7, IRON); X(-3.4, 0.32, 0.26, 0.2, BRL); tb.add(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 10).translate(0.86, 0.6, 0), BR, xf()); tb.glow(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 18).translate(0, 3.42, 0), '#9fd0ff', xf(), 1.5); const tube = tb.build(); tube.rotation.x = -0.86; tube.rotation.order = 'YXZ'; scope.userData.tube = tube; scope.add(tube); const fb = new Builder(); for (const s of [-1, 1]) { fb.add(G.box(0.24, 2.4, 0.7), BR, xf(s * 0.95, -0.7, 0)); fb.add(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 10).rotateZ(Math.PI / 2), BRL, xf(s * 0.98, 0.15, 0)); } fb.add(G.box(2.2, 0.3, 0.8), BRD, xf(0, -1.85, 0)); scope.add(fb.build()); } scope.rotation.y = -0.5; g.add(scope);
  const g1 = gear(1.15, 14, 0.4, BR), g2 = gear(0.72, 9, 0.36, '#7d7aa8'); g1.position.set(1.2, 21.2, -11.9); g2.position.set(3.05, 20.95, -11.9); g.add(g1, g2);
  // portals
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4.1), energyMat(PAL.sys, '#101238', { opacity: 0.85, scale: 0.8, speed: 1.1, k: 1 })); m.rotation.y = Math.PI / 2; m.position.set(s * 15.2, 1.8, 4.2); g.add(m); }
  // chain: bronze links + a halo of light on the lit ones
  const MAX = 58, lgeo = new THREE.TorusGeometry(0.46, 0.15, 5, 9).scale(1, 1.5, 1), chain = new THREE.InstancedMesh(lgeo, newMat('#c08a50', { rim: 0.35 }), MAX), aura = new THREE.InstancedMesh(new THREE.TorusGeometry(0.46, 0.185, 5, 9).scale(1, 1.46, 1.04), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), MAX); chain.castShadow = true; chain.frustumCulled = aura.frustumCulled = false; g.add(chain, aura);
  const shackle = new Builder().add(G.tor(1, 0.24, 6, 16), BRL, xf()).add(G.sph(0.34, 8, 6), BR, xf(0, 1, 0)).build(); g.add(shackle);
  const O = { hook: V3(0, 0, 0), glow: 0, lit: 0, n: 0 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), one = V3(1, 1, 1), zero = V3(0, 0, 0), cA = new THREE.Color(PAL.btc), cB = new THREE.Color(PAL.sysLight), cc = new THREE.Color();
  const paint = () => { for (let i = 0; i < MAX; i++) { const u = 1 - i / Math.max(1, O.n - 1), on = clamp((O.glow * 1.15 - (1 - u)) * 9); aura.setColorAt(i, cc.copy(cB).lerp(cA, clamp(u * 1.5 - 0.3)).multiplyScalar(i < O.n ? 0.85 * on : 0)); } aura.instanceColor.needsUpdate = true; };
  // u = 1 at the sky end: O.glow lights the links from the Bitcoin block down to the anchor
  const lay = h => { O.hook.copy(h); const top = V3(TIP.x, TIP.y - 4.4, TIP.z), d = h.distanceTo(TIP), mid = TIP.clone().lerp(h, 0.45).add(V3(0, -d * 0.1, clamp((h.x + 4) / 6) * 4.4)), cv = new THREE.CatmullRomCurve3([top, TIP.clone(), mid, h.clone()], false, 'catmullrom', 0.5), L = cv.getLength(), n = Math.min(MAX, Math.floor(L / 1.06)); O.n = n; for (let i = 0; i < MAX; i++) { if (i >= n) { m4.compose(zero, q.identity(), V3(0, 0, 0)); chain.setMatrixAt(i, m4); aura.setMatrixAt(i, m4); continue; } const u = (i + 0.5) / n, p = cv.getPointAt(u), t = cv.getTangentAt(u); q.setFromUnitVectors(UP, t).multiply(q2.setFromAxisAngle(UP, i % 2 ? Math.PI / 2 : 0.1)); m4.compose(p, q, one); chain.setMatrixAt(i, m4); aura.setMatrixAt(i, m4); } chain.instanceMatrix.needsUpdate = aura.instanceMatrix.needsUpdate = true; shackle.position.copy(h); paint(); };
  // constellation of Bitcoin blocks
  const main = constellation(CONS, () => 4.6), tail = constellation(TAIL, i => 4 - i * 0.35, CONS[0]); tail.add(...[TAIL[0], TAIL[2]].map(p => { const s = glow(PAL.btc, 9, 0.22); s.position.copy(p); return s; })); g.add(main, tail); const HOOK = CONS[0].clone().add(V3(0.4, -2.9, 0.4)); lay(HOOK);
  const L = new THREE.PointLight('#ffb070', 170, 34, 1.7); L.position.set(-0.5, 7.4, -5.6); g.add(L); const lights = []; for (const [x, y, z] of [[13.4, 9, -9.9], [-10.4, 8.4, -7.9]]) { const c = crystal(PAL.sys, { size: 0.9 }); c.position.set(x, y, z); c.userData.y = y; g.add(c); lights.push(c); }
  const A = {
    group: g, main, tail, chain: O, hook: lay, HOOK, scope, swing,
    setGlow(k) { O.glow = k; paint(); inlayM.color.copy(lum(PAL.sysLight, 0.25 + 1.45 * clamp(k * 3 - 2))); },
    setLit(k) { O.lit = k; A.setGlow(k); lights.forEach(c => { c.visible = k > 0; }); },
    /** the great anchor and its chain, seen or not: they leave the picture while another chain is being read */
    hang(v) { chain.visible = aura.visible = shackle.visible = swing.visible = v; },
    reset() { main.visible = true; A.hang(true); lay(HOOK); A.setGlow(O.lit); },
    update(dt, t) { swing.rotation.z = Math.sin(t * 0.55) * 0.022; swing.rotation.y = 0.16 + Math.sin(t * 0.31) * 0.07; g1.rotation.z += dt * 0.35; g2.rotation.z -= dt * 0.55; if (main.visible) main.position.y = Math.sin(t * 0.5) * 0.14; scope.rotation.y = -0.5 + Math.sin(t * 0.16) * 0.22; lights.forEach((c, i) => { c.rotation.y = t * 0.8 + i; c.position.y = c.userData.y + Math.sin(t + i * 2) * 0.2; }); },
  }; return A;
}

// ---------- Bitcoin block with a drawing large enough to be compared ----------
export function btc(size, hash, dim) { const B = block('btc', size, { opacity: 0.5 }), f = glyphMesh(hash, 0.88, dim ? '#b9b2d8' : '#fff1d6', dim ? 0.8 : 1.45); f.position.z = 0.56; B.add(f); { const q = new THREE.Mesh(frameGeo(0.9, 0, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: dim ? '#221c40' : '#3d1a16', transparent: true, opacity: dim ? 0.5 : 0.76, depthWrite: false })); q.position.z = 0.53; q.renderOrder = 3; f.renderOrder = 4; q.userData.noPick = true; B.add(q); } B.userData.face = f; B.userData.shell.material.roughness = 0.68; /* polished glass flashed white next to the lamps */ if (dim) { B.userData.shell.material.opacity = 0.3; B.userData.shell.material.color.set('#6b659a'); B.userData.cage.material.color.set('#8d86b8'); } const g0 = B.setGlow; B.setGlow = k => { g0(k); if (!dim) { B.userData.shell.material.emissiveIntensity = 0.24 + 0.4 * k; B.userData.shell.material.opacity = 0.62; } }; B.setGlow(dim ? 0.06 : 0.5); return B; }

// ---------- a Syscoin block is a wagon ----------
let wagonGeo = null;
export function wagon({ slots = true, size = 1 } = {}) {
  const g = new THREE.Group(); if (!wagonGeo) { const b = new Builder(); b.add(G.box(3.6, 0.3, 1.9), '#55508a', xf(0, 0.86, 0)); b.add(G.box(3.76, 0.12, 2.04), BR, xf(0, 1.04, 0)); b.add(G.box(2.7, 0.22, 1.2), '#37335f', xf(0, 0.64, 0)); for (const x of [-1.12, 1.12]) for (const z of [-0.7, 0.86]) { b.add(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 12).rotateX(Math.PI / 2), '#8d88b4', xf(x, 0.72 - 0.0, z)); b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 8).rotateX(Math.PI / 2), BRL, xf(x, 0.72, z)); } for (const s of [-1, 1]) { b.add(G.box(0.36, 0.16, 0.22), IRON, xf(s * 1.95, 0.8, 0)); b.add(G.box(0.12, 0.42, 1.6), BR, xf(s * 1.82, 1.2, 0)); } b.add(G.cyl(0.62, 0.72, 0.16, 12), '#8f88bd', xf(0, 1.08, -0.12)); wagonGeo = b.build().userData.lit.geometry; }
  const body = mesh(wagonGeo, matFlat()); g.add(body);
  const B = block('sys', 1.42); B.position.set(0, 2.02, -0.2); B.setGlow(0.5); g.add(B); const W = { g, B, engraved: null };
  if (slots) for (const [k, x, c] of [['b', -1.22, '#ff7d1c'], ['r', 1.22, '#fff0b0']]) {
    const s = new THREE.Group(); s.position.set(x, 1.84, 0.86); const fb = new Builder(); slotPlate(fb, 1.02, 0, 0, 0); fb.add(G.box(0.2, 0.7, 0.14), BRD, xf(0, -0.75, -0.14)); s.add(fb.build()); const ring = slotRing(1.02, c, k === 'b' ? 1.25 : 0.72); s.add(ring); s.userData.ring = ring; s.userData.c = c; g.add(s); W[k] = s;
  }
  const lock = new THREE.Group(); lock.add(mesh(G.tor(1.14, 0.06, 8, 40).rotateX(Math.PI / 2), glowMat(PAL.lock, 1.25), { cast: false, receive: false })); for (let i = 0; i < 4; i++) lock.add(mesh(G.oct(0.16), glowMat(PAL.lock, 1.7), { cast: false, receive: false, pos: [Math.cos(i * Math.PI / 2) * 1.12, 0, Math.sin(i * Math.PI / 2) * 1.12] })); lock.position.set(0, 2.02, -0.2); lock.visible = false; g.add(lock); W.lock = lock;
  W.engrave = (slot, hash, color) => { const s = W[slot]; s.userData.gl?.removeFromParent(); const m = glyphMesh(hash, 0.98, color, 1.6); m.position.z = 0.06; s.add(m); s.userData.gl = m; if (slot === 'b') W.engraved = hash; return m; };
  g.scale.setScalar(size); return W;
}

/** the miner's work: a block in Bitcoin format, still being computed, and the drawing of the block it extends */
export function parentStand(hash) {
  const g = new THREE.Group(), b = new Builder(); b.add(G.cyl(1.2, 1.4, 0.3, 10), '#6a5f86', xf()); b.add(G.cyl(0.5, 0.75, 1.1, 8), BR, xf(0, 0.3, -0.35)); b.add(G.cyl(0.95, 0.6, 0.24, 10), BRL, xf(0, 1.4, -0.35)); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; b.add(G.cyl(0.05, 0.05, 1.3, 5), BRD, xf(Math.cos(a) * 0.85, 1.5, -0.35 + Math.sin(a) * 0.85)); }
  slotPlate(b, 1.4, 0, 1.12, 1); b.add(G.box(0.26, 0.6, 0.16), BRD, xf(0, 0.3, 0.86)); g.add(b.build());
  const ring = slotRing(1.4, '#ff7d1c', 1.25); ring.position.set(0, 1.12, 1); g.add(ring); const B = block('btc', 1.4, { opacity: 0.36 }); B.position.set(0, 2.75, -0.35); B.setGlow(0.35); g.add(B); const plate = new THREE.Group(); plate.position.set(0, 1.12, 1.07); g.add(plate);
  const P = { g, B, plate, ring, set(h) { plate.clear(); plate.add(glyphMesh(h, 1.34, PAL.btcLight, 1.6)); P.hash = h; } }; P.set(hash); return P;
}
/** the small receipt of a certificate: a stamped ticket with its own drawing */
export function receipt(hash, color, size = 1) {
  const g = new THREE.Group(), s = new THREE.Shape(), w = 0.62, h = 0.8; s.moveTo(-w, h - 0.12); s.quadraticCurveTo(-w, h, -w + 0.12, h); s.lineTo(w - 0.12, h); s.quadraticCurveTo(w, h, w, h - 0.12); s.lineTo(w, -h); for (let i = 1; i <= 6; i++) { const x = w - i * w / 3; s.lineTo(x + w / 6, -h + 0.13); s.lineTo(x, -h); } s.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.05), newMat('#fff0cf', { emissive: '#ffdba6', ei: 0.8 })));
  const f = glyphMesh(hash, 0.86, '#43296b', 1); f.position.set(0, -0.12, 0.07); g.add(f); g.add(mesh(G.box(w * 2 + 0.02, 0.24, 0.14), glowMat(color, 1.15), { cast: false, receive: false, pos: [0, h - 0.26, 0] })); const a = glow(color, 2.7, 0.32); a.position.z = -0.2; g.add(a); g.scale.setScalar(size); return g;
}
/** drum that holds the rope of the probe */
export function winch() { const b = new Builder(); b.add(G.slab(1.9, 0.24, 1.2), PAL.woodD, xf()); for (const s of [-1, 1]) { b.add(G.slab(0.18, 1.15, 0.5), BR, xf(s * 0.72, 0.2, 0)); b.add(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 14).rotateZ(Math.PI / 2), BRL, xf(s * 0.55, 1, 0)); } b.add(new THREE.CylinderGeometry(0.4, 0.4, 1.05, 12).rotateZ(Math.PI / 2), '#d8b48a', xf(0, 1, 0)); for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.42, 0.05, 4, 12).rotateY(Math.PI / 2), '#b98f62', xf(-0.4 + i * 0.2, 1, 0)); return b.build(); }

// ---------- NEVM, the violet city ----------
export function city() {
  const g = new THREE.Group(), b = new Builder(), R = rng(19), W = ['#5b459c', '#6f55b8', '#8468cc'];
  b.add(G.rock(3.4, 9), (x, y) => new THREE.Color('#3a2f6b').lerp(new THREE.Color('#8f79bd'), clamp((y + 2.4) / 2.6)), xf(0, -1.35, 0, 0, 0, 0, 1, 1.05, 0.8)); b.add(G.cone(1.7, 2.6, 7), '#3d3270', xf(0, -1.9, 0, Math.PI)); b.add(G.cyl(3.3, 3, 0.4, 10), '#a08bd0', xf(0, -0.25, 0, 0, 0, 0, 1, 1, 0.8)); b.add(new THREE.TorusGeometry(3.25, 0.09, 5, 40).rotateX(Math.PI / 2).scale(1, 1, 0.8), '#d9c6ff', xf(0, 0.2, 0));
  const tw = (x, z, h, r, i) => { const s = 6; b.add(G.cyl(r * 0.84, r, h, s), W[i % 3], xf(x, 0.1, z)); b.add(G.cyl(r * 1.02, r * 1.02, 0.14, s), '#cdb8f7', xf(x, h + 0.02, z)); b.add(G.cone(r * 0.98, r * 2.3, s), i % 2 ? '#a88be8' : '#c3aaf6', xf(x, h + 0.14, z)); b.glow(G.oct(r * 0.17), PAL.nevmLight, xf(x, h + 0.2 + r * 2.4, z), 2); for (let k = 0; k < Math.floor(h / 0.62); k++) for (let j = 0; j < 3; j++) if (R() > 0.3) { const a = (j - 1) * 1.05 + Math.PI / 2; b.glow(G.box(0.13, 0.24, 0.05), R() > 0.35 ? '#ffd79a' : PAL.nevmLight, new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(x + Math.cos(a) * r * 0.84, 0.5 + k * 0.62, z + Math.sin(a) * r * 0.84), 1.7); } };
  [[-2.3, 0.2, 1.9, 0.46], [-1.45, -0.7, 3.1, 0.56], [-1.35, 0.95, 1.3, 0.42], [1.35, -0.6, 3.5, 0.58], [2.35, 0.1, 2.1, 0.48], [1.5, 0.95, 1.5, 0.44], [0.55, -1.2, 2.7, 0.44], [-0.6, -1.25, 2.3, 0.42]].forEach((t, i) => tw(...t, i)); b.add(G.cyl(0.5, 0.72, 2.7, 8), '#cdb8f7', xf(0, 0.1, 0.1)); b.add(G.cyl(0.95, 0.5, 0.36, 8), BR, xf(0, 2.8, 0.1)); for (const s of [-1, 1]) b.add(G.tube([V3(s * 0.85, 3.1, 0.1), V3(s * 1.25, 4.1, 0.1), V3(s * 0.95, 5.1, 0.1)], 0.07, 10, 5), BRL, xf()); g.add(b.build());
  const beacon = new THREE.Group(); beacon.position.set(0, 4.15, 0.1); g.add(beacon); const B = block('btc', 1.6, { opacity: 0.5 }); beacon.add(B); { const q = new THREE.Mesh(frameGeo(1.3, 0, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: '#3d1a16', transparent: true, opacity: 0.6, depthWrite: false })); q.position.z = 0.82; q.renderOrder = 3; beacon.add(q); } const h = glow(PAL.nevm, 13, 0.3); h.position.y = 1.4; g.add(h);
  return { g, beacon, B, set(hash) { const n = glyphMesh(hash, 1.12, '#fff1d6', 1.6); n.position.z = 0.86; n.renderOrder = 4; beacon.userData.gl?.removeFromParent(); beacon.add(n); beacon.userData.gl = n; return n; } };
}
export function valve() { const g = new THREE.Group(), b = new Builder(); b.add(G.tor(0.92, 0.12, 8, 28), '#ff7a5c', xf()); b.glow(G.tor(0.92, 0.035, 5, 32), '#ffb45a', xf(0, 0, 0.12), 1.5); for (let i = 0; i < 3; i++) b.add(G.box(1.75, 0.13, 0.12), '#e98a6a', xf(0, 0, 0, 0, 0, i * Math.PI / 3)); b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 10).rotateX(Math.PI / 2), BRL, xf()); const w = b.build(); g.add(w); g.wheel = w; return g; }
export function valvePost(h) { const b = new Builder(); b.add(G.slab(1.7, 0.3, 1.2), '#6a5f86', xf()); b.add(G.cyl(0.42, 0.55, h, 9), BR, xf(0, 0.2, 0)); b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.72, 12).rotateX(Math.PI / 2), BRD, xf(0, h, 0)); b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 8).rotateX(Math.PI / 2), BRL, xf(0, h, 0.6)); return b.build(); }
export function bell() { const g = new THREE.Group(), b = new Builder(); b.add(G.cyl(0.5, 0.6, 0.24, 9), '#6a5f86', xf()); b.add(G.cyl(0.09, 0.12, 2.9, 7), PAL.woodD, xf(-0.45, 0.2, 0)); b.add(G.box(1.1, 0.12, 0.14), PAL.woodD, xf(0, 3, 0)); g.add(b.build()); const h = new THREE.Group(), q = new Builder(); q.add(G.sph(0.13, 8, 6), BRD, xf(0, -0.98, 0)); q.add(G.tor(0.56, 0.05, 5, 20).rotateX(Math.PI / 2), BRD, xf(0, -0.94, 0)); h.add(q.build(), mesh(new THREE.LatheGeometry([[0, 0], [0.2, -0.02], [0.3, -0.16], [0.34, -0.5], [0.44, -0.78], [0.58, -0.95]].map(p => new THREE.Vector2(...p)), 14), newMat(BRL, { side: THREE.DoubleSide }))); h.position.set(0.15, 2.92, 0); g.add(h); g.swing = h; return g; }
