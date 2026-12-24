// The Twin Towers: Core (blue stone and copper coins) and NEVM (violet crystal), joined by a loom, a great wheel and two bridges.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, logoGeo, canvasTex, rng, arch } from '../core/kit.js';
import { current, Q } from '../core/quality.js';
import { gear } from './_props.js';

/** tower axis, block shafts (where the floors stack), loom plane, height of floor i */
export const TX = 6.7, TZ = -10.6, SX = 4.35, SZ = -6.7, LZ = -8.3, FH = 2.1, floorY = i => 1.75 + i * FH;
const CU = ['#e8965a', '#ffc98a', '#c9743a'], C = h => new THREE.Color(h), mix = (a, b, k) => C(a).lerp(C(b), k);
/** reeded edge: the shade alternates around the axis */
export const reeded = (cx, cz, n, a, b, axis = 'y') => (x, y, z) => (Math.round((Math.atan2(axis === 'y' ? z - cz : y - cz, x - cx) / (Math.PI * 2) + 1) * n) & 1) ? a : b;

function woven(x, w, h) { // tapestry: blue comes from the left, violet from the right, they lock together in the middle
  const nx = 28, ny = 52, sx = w / nx, sy = h / ny; x.fillStyle = '#131a4d'; x.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const m = j % 26, u = Math.abs(i - 13.5), z = Math.abs(m - 13), left = i < 14; let c = left ? '#22409f' : '#50319a';
    if ((u + z) % 7 < 1.6) c = left ? '#5d8bff' : '#b08aff'; if (Math.abs(u + z * 0.9 - 9.5) < 1.1) c = '#ffd98a'; if (u + z * 0.9 < 6.2) c = ((i >> 1) + (j >> 1)) & 1 ? '#79a0ff' : '#c4a2ff'; if (u + z * 0.9 < 2.4) c = '#fff1cf'; if (i < 1 || i > 26) c = '#e0a45c';
    x.fillStyle = c; x.fillRect(i * sx + 0.6, j * sy + 0.6, sx - 1.2, sy - 1.2);
  }
}
const lanternGeo = () => { const b = new Builder(), s = 0.5, t = 0.075; for (const p of [-s, s]) for (const q of [-s, s]) { b.add(G.box(1 + t, t, t), '#fff', xf(0, p, q)); b.add(G.box(t, 1 + t, t), '#fff', xf(p, 0, q)); b.add(G.box(t, t, 1 + t), '#fff', xf(p, q, 0)); } return b.build().userData.lit.geometry; };

/** inlaid floor: blue tiles on the side of Core, violet ones on the side of NEVM, they mesh where the two halves meet */
function mosaic(b) {
  const BL = ['#3f5fc4', '#6f8fe6', '#2f479c', '#93abf0'], VI = ['#7a4fd0', '#a67df0', '#5b369f', '#c6a4f7'], tile = (r0, r1, a0, a1, c, y = 0.112) => b.add(new THREE.RingGeometry(r0, r1, 3, 1, a0, a1 - a0).rotateX(-Math.PI / 2), c, xf(0, y, 0), 'floor');
  const band = (r0, r1, n, rows) => { const h = (r1 - r0) / rows; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a0 = (i + (j & 1) * 0.5) / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n * 0.94, left = Math.cos((a0 + a1) / 2) < (j % 2 ? 0.06 : -0.06); tile(r0 + j * h + 0.03, r0 + (j + 1) * h - 0.03, a0, a1, (left ? BL : VI)[(i + j * 2) % 4]); } for (const r of [r0 - 0.06, r1 - 0.02]) b.add(G.ring(r, r + 0.09, 72), '#e8a45c', xf(0, 0.118, 0), 'brass'); };
  band(4.35, 5.6, 44, 2); band(10.6, 11.2, 84, 1);
  // two paths, from the crucible to the foot of each tower
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = i / 7, x = s * (1.9 + k * 3.4), z = -1.9 - k * 4.2; b.add(G.oct(0.5).scale(1, 0.1, 1), (s < 0 ? BL : VI)[i % 2 ? 1 : 3], xf(x, 0.1, z, 0, Math.PI / 4 * s), 'floor'); }
}
/** what the two trades leave around the square: copper and blue bricks on one side, crystals on the other, planters in between */
function dressing(b, R) {
  const planter = (x, z, k, c) => { b.add(G.cyl(0.75 * k, 0.58 * k, 0.62 * k, 8), c, xf(x, 0.06, z), 'stone'); b.add(G.cyl(0.82 * k, 0.8 * k, 0.12 * k, 8), CU[1], xf(x, 0.06 + 0.6 * k, z), 'brass'); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.42 * k * Math.sqrt(i / 7); b.add(G.ico(0.34 * k, 1), ['#4f9a68', '#6cb374', '#3f8262'][i % 3], xf(x + Math.cos(a) * r, 0.86 * k + (7 - i) * 0.05 * k, z + Math.sin(a) * r, 0, a), 'leaf'); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; b.add(G.sph(0.085 * k, 6, 5), ['#ffd98a', '#ff9f8a', '#fff1d8'][i % 3], xf(x + Math.cos(a) * 0.46 * k, 1.14 * k + R() * 0.16, z + Math.sin(a) * 0.46 * k), 'plain'); } };
  planter(-9.6, 8.7, 1.15, '#4a62b4'); planter(9.6, 8.7, 1.15, '#7a52c2'); planter(-11.8, 1.6, 0.95, '#4a62b4'); planter(11.8, 1.6, 0.95, '#7a52c2');
  // Ida: bricks on a pallet, stacks of copper
  const pal = (x, z, a) => { const m = (px, y, pz, ry = 0) => xf(x + Math.cos(a) * px + Math.sin(a) * pz, y, z - Math.sin(a) * px + Math.cos(a) * pz, 0, a + ry); b.add(G.slab(2.1, 0.16, 1.4), '#8d6250', m(0, 0.06, 0), 'wood'); return m; };
  { const m = pal(-9.9, -1.6, 0.5); for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) for (let k = 0; k < 2; k++) b.add(G.rbox(0.56, 0.34, 0.56, 0.05, 1), ['#4f6fd0', '#3d57b4', '#6f8fe6'][(i + j + k) % 3], m(-0.62 + i * 0.6 + j * 0.3, 0.4 + j * 0.36, -0.31 + k * 0.6, (R() - 0.5) * 0.12), 'stone'); for (const [x, z, n] of [[-11.2, -0.1, 7], [-8.5, -0.2, 4], [-11.6, 0.4, 3]]) for (let i = 0; i < n; i++) b.add(G.cyl(0.34, 0.34, 0.11, 18), reeded(x, z, 18, CU[i % 3], '#a85a2c'), xf(x + (R() - 0.5) * 0.06, 0.08 + i * 0.12, z + (R() - 0.5) * 0.06), 'brass'); }
  { const m = pal(9.9, -1.6, -0.5); for (let j = 0; j < 7; j++) b.add(G.cyl(0.26 + (j % 3) * 0.04, 0.3, 0.55 + (j % 3) * 0.3, 6), ['#8a5cf0', '#b48cff', '#6a3ecc'][j % 3], m(-0.75 + (j % 4) * 0.5, 0.22, j < 4 ? -0.3 : 0.32, j), 'crystal'); for (let i = 0; i < 6; i++) { const a = i * 1.1, x = 11.3 + Math.cos(a) * 0.5, z = -0.1 + Math.sin(a) * 0.5; b.add(G.oct(0.3).scale(0.7, 1.5 + (i % 3) * 0.6, 0.7), ['#b48cff', '#8a5cf0', '#e2b8ff'][i % 3], xf(x, 0.3, z, Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4), 'crystal'); } }
}

export function landmark(I) {
  const g = new THREE.Group(), b = new Builder(), L = new Builder(), R = new Builder(), rand = rng(47);
  arch.plaza(b, 15.8, 0.02, '#e0cdb0', '#a78f86', 4); mosaic(b);
  // ---------- Core: drums of blue stone between stacks of copper coins ----------
  const cx = -TX; b.add(G.cyl(4.2, 4.7, 0.7, 8), '#2c376f', xf(cx, 0, TZ, 0, 0.39)); b.add(G.cyl(3.7, 4.0, 0.6, 8), '#43539a', xf(cx, 0.7, TZ, 0, 0.39)); let y = 1.3;
  for (let i = 0; i < 6; i++) {
    const r = 2.95 - i * 0.15, h = 2.85, y0 = y; b.add(G.cyl(r - 0.12, r, h, 12), (x, yy, z) => mix('#3d57a8', '#86a4e6', (yy - y0) / h * 0.7 + (Math.round(Math.atan2(z - TZ, x - cx) * 6) & 1) * 0.12), xf(cx, y, TZ));
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6 + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); b.add(G.slab(0.34, h, 0.5), '#8b9fd8', xf(cx + ca * (r - 0.02), y, TZ + sa * (r - 0.02), 0, Math.PI / 2 - a)); }
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), d = r - 0.1, M = (q, s) => xf(cx + ca * q, y0 + h * 0.52, TZ + sa * q, 0, Math.PI / 2 - a, 0, s); b.add(new THREE.CylinderGeometry(0.74, 0.74, 0.3, 16).rotateX(Math.PI / 2), CU[k & 1], M(d, 1)); if ((i + k) % 3 === 1) b.glow(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 14).rotateX(Math.PI / 2), PAL.lamp, M(d, 1), 1.1); else L.add(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 14).rotateX(Math.PI / 2), '#fff', M(d, 1)); }
    y += h; for (let c = 0; c < 3; c++) { const q = r + 0.5 - (c === 1 ? 0.16 : 0) - (c === 2 ? 0.05 : 0); b.add(G.cyl(q, q, 0.2, 36), reeded(cx, TZ, 36, CU[c], c === 1 ? '#a85a2c' : '#f0b070'), xf(cx + (rand() - 0.5) * 0.14, y, TZ + (rand() - 0.5) * 0.14)); y += 0.215; }
  }
  const topL = y; b.add(G.cyl(2.75, 2.3, 0.5, 12), '#5c72bb', xf(cx, y, TZ)); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; b.add(G.slab(0.55, 0.55, 0.4), '#8b9fd8', xf(cx + Math.cos(a) * 2.5, y + 0.5, TZ + Math.sin(a) * 2.5, 0, Math.PI / 2 - a)); }
  b.add(G.cyl(0.9, 1.5, 0.9, 8), '#43539a', xf(cx, y + 0.5, TZ)); b.add(G.cyl(0.5, 0.7, 0.5, 8), CU[1], xf(cx, y + 1.4, TZ));
  // the great coin, turning on top
  const big = new THREE.Group(); { const c = new Builder(); c.add(new THREE.CylinderGeometry(2.5, 2.5, 0.55, 44).rotateX(Math.PI / 2), reeded(0, 0, 44, CU[1], CU[0], 'z'), xf()); c.add(new THREE.CylinderGeometry(2.2, 2.2, 0.63, 36).rotateX(Math.PI / 2), '#a4602f', xf()); c.add(new THREE.CylinderGeometry(2.02, 2.02, 0.68, 36).rotateX(Math.PI / 2), '#25409c', xf()); big.add(c.build({ receive: false })); } big.position.set(cx, topL + 4.25, TZ); g.add(big);
  const logoM = newMat(PAL.sysLight, { emissive: PAL.sysLight, ei: 0.5, flat: false }); { const a = logoGeo(3, 0.12), c = a.clone().rotateY(Math.PI); a.translate(0, 0, 0.34); c.translate(0, 0, -0.34); const B2 = new Builder(); B2.add(a, '#fff', xf()); B2.add(c, '#fff', xf()); big.add(new THREE.Mesh(B2.build().userData.lit.geometry, logoM)); }
  // ---------- NEVM: twisted prisms and living crystals ----------
  const nx = TX; b.add(G.cyl(4.2, 4.7, 0.7, 6), '#54388f', xf(nx, 0, TZ, 0, 0.2)); b.add(G.cyl(3.7, 4.0, 0.6, 6), '#7a62a6', xf(nx, 0.7, TZ, 0, 0.5)); y = 1.3;
  // the lower half is a calmer violet: the blocks of the shaft stand in front of it
  const calm = i => Math.max(0, 1 - i / 3.4), LO = [0, 1, 2, 3, 4, 5].map(i => mix('#5a2db4', '#4a3a78', calm(i))), HI = LO.map((_, i) => mix('#c593f2', '#a896c8', calm(i))); const gem = (B, x, yy, z, s, len, tilt, a, c = '#fff') => B.add(G.oct(1), c, new THREE.Matrix4().makeTranslation(x, yy, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(xf(0, 0, 0, tilt)).multiply(xf(0, len * 0.8, 0, 0, 0, 0, s, len, s)));
  for (let i = 0; i < 6; i++) {
    const r = 3.0 - i * 0.18, h = 3.05, y0 = y, tw = i * 0.36; b.add(G.cyl(r * 0.8, r, h, 6), (x, yy, z) => mix(LO[i], HI[i], Math.pow(Math.max(0, (yy - y0) / h), 1.3) * 0.55 + (Math.floor((Math.atan2(z - TZ, x - nx) + tw + 6.283) * 3 / Math.PI + 0.5) & 1) * 0.16), xf(nx, y, TZ, 0, tw)); y += h;
    b.add(G.cyl(r + 0.18, r * 0.8, 0.3, 6), '#e9c6ff', xf(nx, y, TZ, 0, tw), 'stone'); b.add(G.cyl(r * 0.92, r + 0.18, 0.16, 6), '#9c6ae0', xf(nx, y + 0.3, TZ, 0, tw)); y += 0.45;
    for (let k = 0; k < 6; k++) { const a = tw + k * Math.PI / 3, d = r * 0.93, wx = nx + Math.sin(a) * d * 0.94, wz = TZ + Math.cos(a) * d * 0.94; if ((i + k) % 4 === 1) b.glow(G.oct(0.4), PAL.lamp, xf(wx, y0 + h * 0.5, wz, 0, a, 0, 0.8, 1.7, 0.45), 1.15); else R.add(G.oct(0.4), '#fff', xf(wx, y0 + h * 0.5, wz, -0.06, a, 0, 0.85, 2.3, 0.5)); }
    for (let k = 0; k < 3; k++) { const a = tw * 1.7 + k * 2.1 + i; gem(k ? b : R, nx + Math.sin(a) * r * 0.78, y - 0.1, TZ + Math.cos(a) * r * 0.78, 0.24 + rand() * 0.14, 0.7 + rand() * 0.6, 0.55, a, k ? '#e2b8ff' : '#fff'); }
  }
  gem(R, nx, y - 0.6, TZ, 1.15, 3.7, 0, 0.4); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3; gem(k % 2 ? R : b, nx + Math.sin(a) * 1.25, y - 0.5, TZ + Math.cos(a) * 1.25, 0.55, 1.5 + (k % 3) * 0.45, 0.42, a, k % 2 ? '#fff' : '#e2b8ff'); } const topR = y;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2, d = 4.4 + (k % 2) * 0.4; gem(k % 3 ? b : R, nx + Math.sin(a) * d, -0.2, TZ + Math.cos(a) * d, 0.3, 0.8 + (k % 3) * 0.3, 0.3, a, k % 3 ? '#c79bf5' : '#fff'); }
  // ---------- bridges ----------
  const span = (yy, w, d, z) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0.7); s.lineTo(w / 2, 0.7); s.lineTo(w / 2, -1); s.absellipse(0, -1, w / 2 - 0.35, 1.35, 0, Math.PI, false); s.lineTo(-w / 2, -1); s.closePath(); const col = (x) => mix('#5f73b8', '#8369cf', x / w + 0.5); b.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -d / 2), col, xf(0, yy, z)); b.add(G.box(w, 0.16, d + 0.3), CU[1], xf(0, yy + 0.76, z)); for (const q of [-1, 1]) { for (let i = 0; i < 8; i++) b.add(G.slab(0.12, 0.62, 0.12), i < 4 ? '#7f94d6' : '#a98cf0', xf(-w / 2 + (i + 0.5) * w / 8, yy + 0.8, z + q * d * 0.46)); b.add(G.box(w, 0.1, 0.16), CU[1], xf(0, yy + 1.44, z + q * d * 0.46)); } for (let i = 0; i < 3; i++) b.glow(G.rbox(0.26, 0.36, 0.26, 0.05, 1), PAL.lamp, xf((i - 1) * w * 0.3, yy - 0.05 - (i === 1 ? -0.25 : 0.3), z + d * 0.5 + 0.12), 2.1); };
  span(12.6, 8.2, 1.7, TZ + 0.7); span(20.4, 8.8, 1.3, TZ);
  // ---------- the loom between the towers ----------
  for (const s of [-1, 1]) { b.add(G.slab(0.5, 11.2, 0.6), s < 0 ? '#5468ad' : '#6d55b5', xf(s * 3.0, 0.3, LZ)); b.add(G.slab(1.1, 0.5, 1.7), '#3a3570', xf(s * 3.0, 0, LZ)); for (let i = 0; i < 4; i++) b.add(G.box(0.6, 0.16, 0.7), CU[1], xf(s * 3.0, 1.2 + i * 3.1, LZ)); b.add(G.cyl(0.62, 0.62, 0.2, 16).rotateZ(Math.PI / 2), CU[0], xf(s * 3.45, 11.1, LZ)); b.add(G.cyl(0.62, 0.62, 0.2, 16).rotateZ(Math.PI / 2), CU[0], xf(s * 3.45 - 0.1, 0.95, LZ)); }
  b.add(G.cyl(0.36, 0.36, 6.4, 12).translate(0, -3.2, 0).rotateZ(Math.PI / 2), '#8d6250', xf(0, 11.1, LZ)); b.add(G.cyl(0.36, 0.36, 6.4, 12).translate(0, -3.2, 0).rotateZ(Math.PI / 2), '#8d6250', xf(0, 0.95, LZ)); b.add(G.box(6.6, 0.3, 0.75), '#6d5a7a', xf(0, 11.75, LZ)); b.add(G.box(6.7, 0.1, 0.85), CU[1], xf(0, 11.95, LZ));
  for (let i = 0; i < 19; i++) { const x = (i - 9) * 0.29; b.glow(G.box(0.035, 9.9, 0.035), mix(PAL.sys, PAL.nevm, i / 18), xf(x, 6, LZ), 0.62); }
  // ---------- block shafts ----------
  for (const s of [-1, 1]) { const c = s < 0 ? '#6c84c9' : '#9a80e6'; b.add(G.slab(2.7, 0.42, 2.5), s < 0 ? '#33407f' : '#443278', xf(s * SX, 0, SZ)); b.add(G.slab(2.3, 0.3, 2.1), CU[1], xf(s * SX, 0.42, SZ)); b.add(G.box(1.86, 13.9, 0.1), s < 0 ? '#141c4e' : '#120f3a', xf(s * SX, 7.65, SZ - 0.99)); for (const q of [-1, 1]) { b.add(G.slab(0.16, 14, 0.2), CU[0], xf(s * SX + q * 0.99, 0.6, SZ - 0.9)); for (let i = 0; i < 7; i++) b.add(G.box(0.3, 0.14, 0.34), CU[1], xf(s * SX + q * 0.99, 0.75 + i * FH, SZ - 0.9)); } for (let i = 1; i < 7; i++) b.add(G.box(1.9, 0.08, 0.1), c, xf(s * SX, 0.75 + i * FH, SZ - 0.95)); b.add(G.box(2.6, 0.4, 0.8), c, xf(s * SX, 14.7, SZ - 0.9)); for (let i = 0; i < 3; i++) b.add(G.box(0.24, 0.24, 1.9), '#5d5590', xf(s * (SX + 0.8), 4 + i * 4.6, SZ - 1.8)); }
  // ---------- plaza dressing: lamps, light strings, flowers, houses ----------
  const lampAt = [[-13, 6], [13, 6], [-14, -2.5], [14, -2.5], [-6.5, 13], [6.5, 13]]; for (const [x, z] of lampAt) arch.lamp(b, x, 0, z, 2.7, PAL.lamp);
  const rope = (p, q, sag, n) => { const v = k => { const o = new THREE.Vector3().lerpVectors(p, q, k); o.y -= Math.sin(Math.PI * k) * sag; return o; }; b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(v)), 14, 0.035, 4), '#4b3f6d'); for (let i = 1; i < n; i++) { const o = v(i / n); b.glow(G.oct(0.15), i % 3 === 0 ? PAL.sysLight : i % 3 === 1 ? PAL.lamp : PAL.nevmLight, xf(o.x, o.y - 0.17, o.z), 1.9); } };
  const V3 = (x, yy, z) => new THREE.Vector3(x, yy, z); rope(V3(-9, 8.2, -9.4), V3(-14, 3.2, -2.5), 1, 7); rope(V3(9, 8.2, -9.4), V3(14, 3.2, -2.5), 1, 7); rope(V3(-14, 3.2, -2.5), V3(-13, 3.2, 6), 0.8, 7); rope(V3(14, 3.2, -2.5), V3(13, 3.2, 6), 0.8, 7); rope(V3(-13, 3.2, 6), V3(-6.5, 3.2, 13), 0.7, 6); rope(V3(13, 3.2, 6), V3(6.5, 3.2, 13), 0.7, 6);
  for (let i = 0; i < 90; i++) { const a = rand() * Math.PI * 2, r = 15.2 + rand() * 4.2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.26) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r, yy = Math.max(I.ground(x, z), r < 15.9 ? 0 : -9), h = 0.35 + rand() * 0.4, c = ['#ffd27a', '#ff9fb8', '#c9b2ff', '#9fc0ff', '#fff0d0'][i % 5]; b.add(G.cone(0.03, h, 3), '#6f9a5c', xf(x, yy, z)); b.add(G.cone(0.17, 0.15, 5).rotateX(Math.PI), c, xf(x, yy + h + 0.12, z, 0.2)); b.add(G.oct(0.06), '#fff3c0', xf(x, yy + h + 0.11, z)); }
  arch.house(b, -17, I.ground(-17, -11.5) + 0.35, -11.5, 0.7, 1.15, '#3f5cb0', '#cfd4ee'); arch.house(b, 14.8, I.ground(14.8, -9.2) + 0.35, -9.2, -0.8, 1.1, '#7a55c0', '#e2d6f2'); arch.house(b, -19.4, I.ground(-19.4, -5) + 0.35, -5, 1.1, 0.9, '#3f5cb0', '#cfd4ee'); arch.stairs(b, 0, 0, 15.2, 0, 7, 5, '#d8c4aa');
  g.add(b.build()); const extra = new Builder(); dressing(extra, rand); const decor = extra.build(); g.add(new THREE.Group().add(decor)); // in a group of its own, so that the challenge can hide it with the rest
  // crystals of both towers: one material each, they beat together
  const mL = newMat('#2456e8', { emissive: '#1f5cff', ei: 0.2, rough: 0.3, rim: 0.3 }), mR = newMat('#8a4bf0', { emissive: '#8038ff', ei: 0.2, rough: 0.3, rim: 0.3 }); g.add(mesh(L.build().userData.lit.geometry, mL, { receive: false }), mesh(R.build().userData.lit.geometry, mR, { receive: false }));
  // great wheel: draws one blue thread, one violet thread, and feeds the loom
  const wheel = new THREE.Group(); { const w = new Builder(); w.add(G.tor(2.55, 0.2, 6, 40), CU[0]); w.add(G.tor(2.55, 0.1, 5, 40), CU[1], xf(0, 0, 0.2)); w.add(G.tor(1.35, 0.1, 5, 28), CU[1]); for (let i = 0; i < 12; i++) { const M = new THREE.Matrix4().makeRotationZ(i / 12 * Math.PI * 2); w.add(G.box(0.12, 2.5, 0.14), i % 2 ? '#8b9fd8' : '#b79bff', M.clone().multiply(xf(0, 1.3, 0))); w.glow(G.oct(0.2), i % 2 ? PAL.sys : PAL.nevm, M.clone().multiply(xf(0, 2.95, 0)), 2.2); } w.add(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 12).rotateX(Math.PI / 2), CU[2]); w.glow(new THREE.CylinderGeometry(0.3, 0.3, 0.78, 10).rotateX(Math.PI / 2), PAL.lamp, xf(), 1.8); wheel.add(w.build({ receive: false })); } wheel.position.set(0, 16.9, TZ + 0.3); g.add(wheel);
  { const s = new Builder(); for (const q of [-1, 1]) { s.glow(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(q * 2.4, 17.9, TZ + 0.3), V3(q * 3.2, 19.2, TZ + 1.4), V3(q * 4.4, 20.6, TZ + 2.2)]), 10, 0.05, 5), q < 0 ? PAL.sys : PAL.nevm, xf(), 1.6); s.glow(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(q * 1.9, 15.2, TZ + 0.4), V3(q * 1.7, 13.9, TZ + 2.2), V3(q * 1.2, 11.5, LZ + 0.1)]), 10, 0.05, 5), q < 0 ? PAL.sys : PAL.nevm, xf(), 1.6); } g.add(s.build()); }
  const pul = [-1, 1].map(s => { const w = gear(0.62, 10, 0.24, CU[1]); w.position.set(s * SX, 15.15, SZ - 0.75); g.add(w); return w; });
  // tapestry, woven from the bottom up: setTap(0..1)
  const tex = canvasTex(560, 1040, woven), tm = newMat('#ffffff', { unlit: true, side: THREE.DoubleSide }); tm.map = tex; tex.wrapT = THREE.RepeatWrapping; tm.color.setScalar(0.7); const tap = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 9.7).translate(0, 4.85, 0), tm); tap.position.set(0, 1.2, LZ - 0.12); g.add(tap); const setTap = k => { tap.visible = k > 0.01; tap.scale.y = Math.max(0.01, k); tex.repeat.y = Math.max(0.01, k); };
  // lanterns climbing both shafts at the same pace
  const N = 6, geo = lanternGeo(), core = new THREE.IcosahedronGeometry(0.27, 1), glass = G.rbox(0.96, 0.96, 0.96, 0.08, 1), climb = new THREE.Group(), sets = [-1, 1].map(s => { const c = s < 0 ? PAL.sys : PAL.nevm, o = { s, cage: new THREE.InstancedMesh(geo, newMat(mix(c, '#fff', 0.12), { emissive: c, ei: 0.4, rim: 0.1 }), N), core: new THREE.InstancedMesh(core, glowMat(c, 2), N), glass: new THREE.InstancedMesh(glass, newMat(c, { opacity: 0.34, emissive: c, ei: 0.4, flat: false, rough: 0.2 }), N) }; for (const k of ['cage', 'core', 'glass']) { o[k].frustumCulled = false; o[k].userData.noPick = true; climb.add(o[k]); } return o; }); g.add(climb); const m4 = new THREE.Matrix4();
  const hl = glow(PAL.sys, 13, 0), hr = glow(PAL.nevm, 13, 0); hl.position.set(cx, topL + 4, TZ + 0.5); hr.position.set(nx, topR + 2.5, TZ + 0.5); g.add(hl, hr);
  const pl = new THREE.PointLight('#ffb27a', 80, 34, 1.7), pr = new THREE.PointLight('#a47aff', 70, 34, 1.7), lp = [[-5.2, 6, -1.6], [5.2, 6, -1.6]]; pl.position.set(...lp[0]); pr.position.set(...lp[1]); g.add(pl, pr);
  let lit = 0, ph = 0; g.name = 'jumeaux-landmark'; const api = { group: g, wheel, big, lights: [pl, pr], auto: true, boost: 0, beat: 0, topL: V3(cx, topL + 4.3, TZ), topR: V3(nx, topR + 3.4, TZ), setTap,
    setLit(k) { lit = k; setTap(k ? 1 : 0.32); },
    update(dt, t, active) {
      decor.visible = current() !== Q.low;
      if (!active && !api.auto) { api.auto = true; api.boost = 0; pl.position.set(...lp[0]); pr.position.set(...lp[1]); pl.intensity = 80; pr.intensity = 70; setTap(lit ? 1 : 0.32); }
      const sp = 0.16 + lit * 0.3 + api.boost; wheel.rotation.z -= dt * sp; big.rotation.y += dt * (0.25 + lit * 0.25 + api.boost * 0.4); pul[0].rotation.z += dt * sp * 2.4; pul[1].rotation.z -= dt * sp * 2.4; api.beat = Math.max(0, api.beat - dt * 0.9);
      const p = Math.pow(0.5 + 0.5 * Math.sin(t * 1.7), 3), e = 0.16 + lit * (0.62 + 0.75 * p) + api.beat * 1.5; mL.emissiveIntensity = e; mR.emissiveIntensity = e; logoM.emissiveIntensity = 0.4 + e * 0.7; hl.material.opacity = hr.material.opacity = 0.07 + lit * (0.2 + 0.16 * p) + api.beat * 0.25; tm.color.setScalar(0.5 + lit * 0.28 + api.beat * 0.3);
      climb.visible = api.auto; if (api.auto) { ph = (ph + dt * (0.13 + lit * 0.14)) % N; for (const o of sets) { for (let i = 0; i < N; i++) { const q = (i + ph) % N, s = 1.62 * Math.min(1, q * 3, (N - q) * 3); m4.makeScale(s, s, s).setPosition(o.s * SX, floorY(0) + q * FH * 0.98, SZ); o.cage.setMatrixAt(i, m4); o.core.setMatrixAt(i, m4); o.glass.setMatrixAt(i, m4); } o.cage.instanceMatrix.needsUpdate = o.core.instanceMatrix.needsUpdate = o.glass.instanceMatrix.needsUpdate = true; o.core.material.color.copy(lum(o.s < 0 ? PAL.sys : PAL.nevm, 0.9 + lit * (0.9 + p))); o.cage.material.emissiveIntensity = 0.2 + lit * 0.35; o.glass.material.emissiveIntensity = 0.15 + lit * 0.25; } }
    } };
  setTap(0.32); return api;
}
