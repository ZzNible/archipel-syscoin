// Chapter 2, the decor: a crown of four lighthouses (one per roster), and the objects handled by the player.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, arch, block, glyphMesh, canvasTex, logoTex, rng } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { damp } from '../core/noise.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), ONE = new V3(1, 1, 1), TAU = Math.PI * 2, SEA = -4.6;
const BRASS = '#d39a52', IVORY = '#efe0c8', IVORY2 = '#cdb79f', SLATE = '#3c4c92', IRON = '#46619c', CORAL = '#e0604c', GRANITE = '#938ab0', GRANITE_D = '#6d6490', DARK = '#332e58';
/** x, z of each lighthouse, h = height of the lantern, ry = where the ring of lamps looks */
export const LH = [{ x: -14, z: -5.5, h: 15, ry: 0.36 }, { x: -6, z: -16, h: 22, ry: 0.12 }, { x: 6, z: -16, h: 18.2, ry: -0.12 }, { x: 14, z: -5.5, h: 16.6, ry: -0.36 }];
export const LAMPS = 40, HR = 2.95, HALO_OUT = 2.1;
const bar = (b, p, q, r, c, n = 5) => { const a = new V3(...p), d = new V3(...q).sub(a), L = d.length(); b.add(G.cyl(r, r, L, n), c, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), ONE)); };

// ---------- the four towers ----------
function rocks(b, x, z, s, seed) { const R = rng(seed); b.add(G.rock(s, seed), (px, y) => new THREE.Color('#5c5480').lerp(new THREE.Color('#a398b4'), THREE.MathUtils.clamp((y + 0.6) / 2.2, 0, 1)), xf(x, -0.5, z, 0, R() * 6, 0, 1, 0.62, 1)); for (let i = 0; i < 6; i++) { const a = R() * TAU, d = s * (0.86 + R() * 0.36), k = 0.5 + R() * 0.8; b.add(G.rock(k, seed + i + 1, 0), i % 2 ? '#8b81a4' : '#6a6190', xf(x + Math.cos(a) * d, 0, z + Math.sin(a) * d, 0, R() * 6, 0, 1, 0.8 + R() * 0.7, 1)); } }
function lantern(b, L, roof, stone) {
  const { x, z, h } = L, y = h - 1.35;
  b.add(G.cyl(1.85, 1.15, 0.75, 12), stone, xf(x, y - 0.75, z)); b.add(G.cyl(2, 2, 0.16, 16), DARK, xf(x, y, z));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(G.slab(0.07, 0.72, 0.07), BRASS, xf(x + Math.cos(a) * 1.88, y + 0.14, z + Math.sin(a) * 1.88)); } for (const q of [0.5, 0.86]) b.add(G.tor(1.88, 0.05, 3, 18).rotateX(Math.PI / 2), BRASS, xf(x, y + q, z));
  b.add(G.cyl(1.02, 1.12, 0.45, 10), stone, xf(x, y + 0.14, z)); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; b.add(G.slab(0.09, 1.65, 0.09), DARK, xf(x + Math.cos(a) * 1, y + 0.55, z + Math.sin(a) * 1, 0, -a, 0)); }
  b.add(G.cyl(1.28, 1.2, 0.16, 12), BRASS, xf(x, y + 2.15, z)); b.add(G.dome(1.16, 12, 5), roof, xf(x, y + 2.3, z)); b.add(G.cyl(0.2, 0.34, 0.4, 8), BRASS, xf(x, y + 3.38, z)); b.add(G.cyl(0.04, 0.05, 1.5, 4), DARK, xf(x, y + 3.7, z));
  // the ring of lamps: a brass hoop facing the plaza
  const M = new THREE.Matrix4().makeRotationY(L.ry).setPosition(x, h, z).multiply(xf(0, 0, HALO_OUT)); L.M = M; const at = m => M.clone().multiply(m);
  b.add(G.tor(HR + 0.26, 0.075, 3, 40), BRASS, at(xf())); b.add(G.tor(HR - 0.26, 0.055, 3, 36), '#a87638', at(xf())); for (let i = 0; i < 20; i++) b.add(G.box(0.06, 0.56, 0.06), '#a87638', at(new THREE.Matrix4().makeRotationZ(i / 20 * TAU).multiply(xf(0, HR, 0))));
  for (const a of [0.785, 2.356, 3.927, 5.498]) { const p = new V3(Math.cos(a) * (HR - 0.2), Math.sin(a) * (HR - 0.2), 0).applyMatrix4(M), q = new V3(Math.cos(a) * 1.5, Math.sin(a) * 1, -HALO_OUT + 0.5).applyMatrix4(M); bar(b, p.toArray(), q.toArray(), 0.05, BRASS, 4); }
}
const win = (b, x, y, z, ry = 0, s = 1) => { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); b.add(G.box(0.62 * s, 0.98 * s, 0.14), DARK, M.clone().multiply(xf(0, 0, 0))); b.glow(G.box(0.4 * s, 0.74 * s, 0.1), PAL.lamp, M.clone().multiply(xf(0, 0, 0.05)), 1.7); };
function striped(b, L) { // red and white classic
  const { x, z, h } = L, y0 = 1.2, y1 = h - 2.05, r = y => 2 + (1.12 - 2) * (y - y0) / (y1 - y0), n = 7; b.add(G.cyl(2.5, 2.8, 0.7, 14), GRANITE_D, xf(x, 0.6, z)); b.add(G.cyl(2.2, 2.35, 0.3, 14), GRANITE, xf(x, 1.15, z));
  for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; b.add(G.cyl(r(c), r(a), c - a, 16), i % 2 ? '#f6ece0' : CORAL, xf(x, a, z)); }
  b.add(G.slab(1, 1.7, 0.3), GRANITE, xf(x + 0.75, 1.1, z + 1.85, 0, 0.36)); b.add(G.slab(0.7, 1.4, 0.34), PAL.woodD, xf(x + 0.76, 1.1, z + 1.87, 0, 0.36)); win(b, x + 0.6, 6.2, z + 1.55, 0.36); win(b, x + 0.52, 9.6, z + 1.32, 0.36, 0.9);
}
function royal(b, L) { // tiers and balustrades, the oldest of the four
  const { x, z, h } = L; const tier = (y, r, hh, n, roof) => { b.add(G.cyl(r * 0.96, r, hh, 16), IVORY, xf(x, y, z)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; b.add(G.slab(0.32, hh, 0.26), IVORY2, xf(x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, a)); } b.add(G.cyl(r * 1.2, r * 1.04, 0.32, 16), IVORY2, xf(x, y + hh, z)); b.add(G.tor(r * 1.12, 0.075, 3, 16).rotateX(Math.PI / 2), IVORY, xf(x, y + hh + 0.86, z)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.add(G.slab(0.1, 0.56, 0.1), IVORY, xf(x + Math.sin(a) * r * 1.12, y + hh + 0.3, z + Math.cos(a) * r * 1.12)); } if (roof) b.add(G.cyl(roof, r * 0.98, 1.1, 16), SLATE, xf(x, y + hh + 0.32, z)); };
  b.add(G.cyl(3.6, 3.9, 0.8, 18), GRANITE_D, xf(x, 0.4, z)); tier(1.2, 3, 3.6, 10, 2.1); tier(6.1, 2.1, 4.4, 8, 1.6); tier(11.6, 1.62, 4.2, 8, 1.2); b.add(G.cyl(1.05, 1.22, h - 18.1, 12), IVORY, xf(x, 16.1, z));
  b.add(G.arch(1.9, 2.7, 0.5, 0.36), IVORY2, xf(x, 1.2, z + 3)); b.add(G.slab(1.2, 2, 0.3), PAL.woodD, xf(x, 1.2, z + 2.95)); for (const a of [-0.8, 0.8]) win(b, x + Math.sin(a) * 3, 3.2, z + Math.cos(a) * 3, a); for (const a of [-0.4, 0.4]) { win(b, x + Math.sin(a) * 2.08, 8.4, z + Math.cos(a) * 2.08, a); win(b, x + Math.sin(a) * 1.6, 13.7, z + Math.cos(a) * 1.6, a, 0.85); } win(b, x, 17.8, z + 1.14, 0, 0.8);
}
function iron(b, L) { // iron lattice around a stair tube
  const { x, z, h } = L, y0 = 0.9, y1 = h - 2, w = y => 2.75 + (0.92 - 2.75) * (y - y0) / (y1 - y0), lv = [0.9, 4.6, 8, 11.2, 13.9, y1], c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (k, y) => [x + c4[k % 4][0] * w(y), y, z + c4[k % 4][1] * w(y)];
  for (const [sx, sz] of c4) { b.add(G.slab(1.2, 0.9, 1.2), GRANITE, xf(x + sx * 2.75, 0.2, z + sz * 2.75)); }
  for (let i = 0; i < lv.length - 1; i++) for (let k = 0; k < 4; k++) { bar(b, P(k, lv[i]), P(k, lv[i + 1]), 0.17, IRON); bar(b, P(k, lv[i]), P(k + 1, lv[i + 1]), 0.065, '#7f97cf', 4); bar(b, P(k + 1, lv[i]), P(k, lv[i + 1]), 0.065, '#7f97cf', 4); if (i) { bar(b, P(k, lv[i]), P(k + 1, lv[i]), 0.1, IRON, 4); const q = P(k, lv[i]); b.add(G.ico(0.24), BRASS, xf(...q)); } }
  b.add(G.cyl(0.78, 0.86, y1 - 0.5, 10), '#dfe3f2', xf(x, 0.6, z)); for (let i = 0; i < 5; i++) b.add(G.cyl(0.88, 0.88, 0.16, 10), CORAL, xf(x, 2.6 + i * 2.6, z)); b.add(G.box(3.9, 0.14, 3.9), DARK, xf(x, 8.05, z)); for (let i = 0; i < 4; i++) win(b, x + (i % 2 ? 0.2 : -0.2), 3.6 + i * 2.6, z + 0.85, 0, 0.62);
}
function granite(b, L) { // six-sided granite with an outside stair
  const { x, z, h } = L, y0 = 1.1, y1 = h - 2.05, r = y => 2.25 + (1.32 - 2.25) * (y - y0) / (y1 - y0), n = 9; b.add(G.cyl(2.8, 3.1, 0.8, 6), GRANITE_D, xf(x, 0.4, z));
  for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; b.add(G.cyl(r(c), r(a), c - a - 0.1, 6), i % 2 ? '#a49bbd' : GRANITE, xf(x, a, z)); b.add(G.cyl(r(c) * 0.95, r(c) * 0.95, 0.12, 6), GRANITE_D, xf(x, c - 0.11, z)); }
  for (let i = 0; i < 44; i++) { const k = i / 43, y = 1.2 + k * (y1 - 2.2), a = 1.2 - k * TAU * 1.55, rr = r(y) + 0.42; b.add(G.box(0.42, 0.12, 1), '#c3b9d3', xf(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, 0, a)); if (i % 4 === 0) b.add(G.slab(0.06, 0.8, 0.06), BRASS, xf(x + Math.sin(a) * (rr + 0.44), y, z + Math.cos(a) * (rr + 0.44))); }
  arch.house(b, x + 3.3, 0.3, z + 1.6, -0.5, 0.92, '#4563b8', '#efdcc6'); win(b, x - 0.42, 6.9, z + 1.62, -0.26); win(b, x - 0.36, 10.8, z + 1.38, -0.26, 0.9);
}
function bridge(b, p, q) { // rope bridge with small lanterns
  const A = new V3(...p), B = new V3(...q), d = B.clone().sub(A), len = d.length(), n = Math.round(len / 0.5), ry = Math.atan2(d.x, d.z), side = new V3(d.z, 0, -d.x).normalize(), P = t => { const v = A.clone().lerp(B, t); v.y -= Math.sin(Math.PI * t) * len * 0.11; return v; };
  for (let i = 0; i <= n; i++) { const v = P(i / n); b.add(G.box(1.15, 0.09, 0.36), i % 3 ? PAL.wood : '#a8744f', xf(v.x, v.y, v.z, 0, ry, 0)); if (i % 3 === 0) for (const s of [-1, 1]) b.add(G.slab(0.05, 0.95, 0.05), '#d9c09a', xf(v.x + side.x * s * 0.58, v.y, v.z + side.z * s * 0.58)); if (i % 6 === 3) { b.add(G.slab(0.03, 0.35, 0.03), DARK, xf(v.x, v.y - 0.4, v.z)); b.glow(G.box(0.2, 0.28, 0.2), PAL.lamp, xf(v.x, v.y - 0.52, v.z), 2.2); } }
  for (const s of [-1, 1]) b.add(G.tube(Array.from({ length: 7 }, (_, i) => P(i / 6).addScaledVector(side, s * 0.58).add(new V3(0, 0.95, 0))), 0.05, 10, 3), '#e2cba6');
}
function dress(b) {
  arch.plaza(b, 16.4, 0.02, '#b3a7c4', '#7f749e', 4);
  const star = (len, w, off, c1, c2) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + off; for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * w, w); sh.lineTo(0, len); sh.closePath(); b.add(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2), s > 0 ? c1 : c2, xf(0, 0.1, 0, 0, a)); } } };
  star(5.2, 1.3, Math.PI / 4, '#8d86b8', '#5b5590'); star(7.4, 1.5, 0, '#f0dcb6', '#3f57a8'); b.add(G.tor(7.7, 0.09, 3, 48).rotateX(Math.PI / 2), BRASS, xf(0, 0.1, 0)); b.add(G.tor(4.2, 0.07, 3, 36).rotateX(Math.PI / 2), BRASS, xf(0, 0.12, 0));
  for (const L of LH) { const a = Math.atan2(L.x, L.z), d = Math.hypot(L.x, L.z) - 3.2; b.add(G.box(0.16, 0.05, d - 7.7), BRASS, xf(Math.sin(a) * (d + 7.7) / 2, 0.12, Math.cos(a) * (d + 7.7) / 2, 0, a)); }
  arch.stairs(b, 0, 0, 16, 0, 8, 8.4, '#b3a7c4'); for (const s of [-1, 1]) { b.add(G.slab(0.9, 1.5, 0.9), GRANITE_D, xf(s * 5.3, -0.2, 15.2)); b.add(G.slab(1.15, 0.22, 1.15), GRANITE, xf(s * 5.3, 1.3, 15.2)); b.glow(G.rbox(0.46, 0.6, 0.46, 0.08, 1), PAL.lamp, xf(s * 5.3, 1.9, 15.2), 2.2); b.add(G.cone(0.5, 0.4, 4), DARK, xf(s * 5.3, 2.25, 15.2, 0, Math.PI / 4)); }
  // bollards and rope along the edge
  for (const s of [-1, 1]) { const p = []; for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.18, x = s * Math.sin(a) * 15.7, z = Math.cos(a) * 15.7; b.add(G.cyl(0.2, 0.26, 1, 7), PAL.woodD, xf(x, 0, z)); b.add(G.cyl(0.27, 0.27, 0.14, 7), BRASS, xf(x, 0.98, z)); p.push([x, z]); } for (let i = 0; i < 6; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1]; b.add(G.tube([new V3(x0, 0.86, z0), new V3((x0 + x1) / 2, 0.42, (z0 + z1) / 2), new V3(x1, 0.86, z1)], 0.055, 5, 3), '#d9c09a'); } }
  for (const [x, z] of [[-11.4, 6.4], [11.4, 6.4], [-9.4, -8.6], [9.4, -8.6]]) arch.lamp(b, x, 0, z, 2.7);
  // an upturned rowing boat, an anchor, a coil of rope
  b.add(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2).scale(0.95, 0.75, 2.4), '#4f74c4', xf(-10.4, 0.1, 9.4, 0, 0.9, 0)); b.add(G.tor(1, 0.09, 4, 16).rotateX(Math.PI / 2).scale(0.98, 1, 2.45), IVORY, xf(-10.4, 0.18, 9.4, 0, 0.9, 0)); b.add(G.box(0.12, 0.14, 4.6), IVORY, xf(-10.4, 0.82, 9.4, 0, 0.9, 0));
  { const M = new THREE.Matrix4().makeRotationY(-0.6).setPosition(10.6, 0, 9).multiply(xf(0, 0.2, 0, -0.32)), at = m => M.clone().multiply(m); b.add(G.cyl(0.13, 0.17, 3.1, 7), '#6f7ba6', at(xf())); b.add(G.tor(0.34, 0.09, 5, 12), '#6f7ba6', at(xf(0, 3.4, 0))); b.add(G.box(1.7, 0.2, 0.2), PAL.woodD, at(xf(0, 2.75, 0))); b.add(new THREE.TorusGeometry(1.15, 0.15, 6, 14, Math.PI).rotateZ(Math.PI), '#6f7ba6', at(xf(0, 1.2, 0))); for (const s of [-1, 1]) b.add(G.cone(0.3, 0.6, 4), '#8f9bc4', at(xf(s * 1.15, 1.05, 0))); }
  for (let i = 0; i < 4; i++) b.add(G.tor(0.62 - i * 0.05, 0.11, 4, 10).rotateX(Math.PI / 2), i % 2 ? '#e2cba6' : '#c9ad84', xf(8.4, 0.2 + i * 0.17, 10.8));
  for (const [x, z, h] of [[-12.2, 1.2, 0.9], [-11.2, 1.9, 0.7], [-12.4, 2.6, 0.75], [-12, 1.5, 0.7]]) { const y = h === 0.7 && x === -12 ? 0.92 : 0; b.add(G.slab(h, h, h), PAL.wood, xf(x, y, z, 0, x)); b.add(G.slab(h * 1.04, 0.09, h * 1.04), PAL.woodD, xf(x, y + h * 0.42, z, 0, x)); }
}

/** cone of light along +z, radius r0 -> r1, length L, all driven by uniforms */
function beamMesh() {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 30, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime, uC: { value: new THREE.Color(PAL.lamp) }, uO: { value: 0 }, uR: { value: new THREE.Vector2(0.5, 5) }, uL: { value: 60 }, uF: { value: 0 } },
    vertexShader: 'uniform vec2 uR; uniform float uL; varying float vT; varying vec3 vN,vV; void main(){ vT=position.z; vec3 p=vec3(position.xy*mix(uR.x,uR.y,vT),vT*uL); vN=normalize(normalMatrix*vec3(position.xy,0.0)); vec4 m=modelViewMatrix*vec4(p,1.0); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uTime,uO,uF; uniform vec3 uC; varying float vT; varying vec3 vN,vV; void main(){ float e=pow(abs(dot(normalize(vN),vV)),1.8); float f=mix(pow(max(1.0-vT,0.0),1.7),1.0-0.45*vT,uF); f*=0.86+0.14*sin(vT*26.0-uTime*3.2); gl_FragColor=vec4(uC,e*f*uO);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const me = new THREE.Mesh(geo, m); me.frustumCulled = false; me.userData.noPick = true; me.renderOrder = 4; return me;
}

export function landmark() {
  const g = new THREE.Group(), b = new Builder(), I4 = new THREE.Matrix4(), col = new THREE.Color(); dress(b);
  LH.forEach((L, i) => rocks(b, L.x, L.z, [3.5, 4.6, 4.2, 3.7][i], 21 + i * 9));
  striped(b, LH[0]); royal(b, LH[1]); iron(b, LH[2]); granite(b, LH[3]); [CORAL, SLATE, '#3f8f9a', '#4563b8'].forEach((c, i) => lantern(b, LH[i], c, [IVORY, IVORY, '#c9d0ea', GRANITE][i]));
  bridge(b, [-12.9, 7.2, -7.2], [-7.9, 7.4, -14.2]); bridge(b, [-3.8, 11.1, -15.6], [4.6, 8.2, -15.6]); bridge(b, [7.9, 8.2, -14], [12.9, 6.6, -7.2]);
  g.add(b.build());
  // lamps of the rings, lenses, crystals
  const lampG = new THREE.OctahedronGeometry(0.19, 0), lamps = new THREE.InstancedMesh(lampG, patch(new THREE.MeshBasicMaterial(), { rim: 0 }), LAMPS * 4); lamps.frustumCulled = false;
  LH.forEach((L, i) => { for (let k = 0; k < LAMPS; k++) { lamps.setMatrixAt(i * LAMPS + k, L.M.clone().multiply(new THREE.Matrix4().makeRotationZ(-(k + 0.5) / LAMPS * TAU)).multiply(xf(0, HR, 0.06))); lamps.setColorAt(i * LAMPS + k, col.set('#54507e')); } L.c = new V3(L.x, L.h, L.z); L.o = new V3(0, 0, 0).applyMatrix4(L.M); }); g.add(lamps);
  const lensB = new Builder(); [[0.3, 0.42, -0.72], [0.48, 0.58, -0.4], [0.62, 0.62, -0.08], [0.58, 0.48, 0.26], [0.42, 0.28, 0.58]].forEach(([a, c, y]) => lensB.add(G.cyl(a, c, 0.24, 8), '#fff', xf(0, y, 0))); const lens = new THREE.InstancedMesh(lensB.build().userData.lit.geometry, patch(new THREE.MeshBasicMaterial(), { rim: 0 }), 4), top = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.5, 0).scale(0.75, 1.3, 0.75), patch(new THREE.MeshBasicMaterial(), { rim: 0 }), 4); lens.frustumCulled = top.frustumCulled = false; g.add(lens, top);
  LH.forEach((L, i) => { lens.setMatrixAt(i, xf(L.x, L.h + 0.1, L.z)); lens.setColorAt(i, col.set('#fff')); top.setColorAt(i, col.set('#fff')); });
  const gb = new Builder(); LH.forEach(L => gb.add(new THREE.CylinderGeometry(0.98, 0.98, 1.6, 12, 1, true), '#fff', xf(L.x, L.h, L.z))); g.add(mesh(gb.build().userData.lit.geometry, newMat('#cfe0ff', { opacity: 0.16, rough: 0.1, emissive: '#8fb4ff', ei: 0.25, side: THREE.DoubleSide }), { cast: false, receive: false }));
  // a brass notch on each ring: how many signatures the lighthouse needs, out of 400
  const notches = new THREE.InstancedMesh(G.cone(0.3, 0.66, 4), patch(new THREE.MeshBasicMaterial({ color: lum('#ffd98f', 1.25) }), { rim: 0 }), 4), notch = n => { const an = Math.PI / 2 - n / 400 * TAU; LH.forEach((L, i) => notches.setMatrixAt(i, L.M.clone().multiply(new THREE.Matrix4().makeRotationZ(an + Math.PI / 2)).multiply(xf(0, -HR - 1, 0)))); notches.instanceMatrix.needsUpdate = true; }; notches.frustumCulled = false; notch(240); g.add(notches);
  // Sentries: small lantern boats all around the reef
  const NB = 56, R = rng(5), bb = new Builder(); bb.add(new THREE.SphereGeometry(1, 7, 3, 0, TAU, Math.PI / 2, Math.PI / 2).scale(0.7, 0.62, 1.5), '#5b4a78', xf(0, 0.42, 0)); bb.add(G.cyl(1.07, 1.02, 0.12, 7).scale(0.7, 1, 1.5), BRASS, xf(0, 0.38, 0)); bb.add(G.slab(0.1, 1.9, 0.1), PAL.woodD, xf(0, 0.2, 0)); bb.add(G.cone(0.45, 0.4, 4), DARK, xf(0, 2.5, 0));
  const hull = new THREE.InstancedMesh(bb.build().userData.lit.geometry, newMat('#ffffff', { rough: 0.7 }), NB), fire = new THREE.InstancedMesh(G.box(0.48, 0.62, 0.48), patch(new THREE.MeshBasicMaterial(), { rim: 0 }), NB); hull.material.vertexColors = true; hull.frustumCulled = fire.frustumCulled = false;
  const boats = Array.from({ length: NB }, (_, i) => { const side = i % 4, a0 = [-2.45, -1.95, -1.2, -0.7][side], a = a0 + (R() - 0.5) * (side % 3 ? 0.5 : 0.95), r = 48 + R() * 34, p = new V3(Math.cos(a) * r, SEA, Math.sin(a) * r); return { side, p, ry: R() * TAU, s: 1.15 + R() * 0.5, ph: R() * 6, on: 1 }; }); const setBoat = (B, i, t) => { const y = B.p.y + Math.sin(t * 1.1 + B.ph) * 0.16; hull.setMatrixAt(i, xf(B.p.x, y, B.p.z, Math.sin(t * 0.9 + B.ph) * 0.07, B.ry, Math.cos(t * 0.7 + B.ph) * 0.06, B.s)); fire.setMatrixAt(i, xf(B.p.x, y + 2.2 * B.s, B.p.z, 0, B.ry, 0, B.s)); }; boats.forEach((B, i) => { setBoat(B, i, i); fire.setColorAt(i, lum(PAL.lamp, 2)); hull.setColorAt(i, col.set('#ffffff')); }); g.add(hull, fire);
  // beams
  const T = LH.map((L, i) => { const beam = beamMesh(); beam.position.copy(L.c); g.add(beam); const halo = glow(PAL.lamp, 9, 0.4); halo.position.copy(L.c); g.add(halo); return { L, i, beam, halo, on: 0.25, want: 0.25, col: new THREE.Color(PAL.lamp), colW: new THREE.Color(PAL.lamp), yaw: i * 1.9, spin: [0.34, -0.26, 0.3, -0.38][i], n: 0, nCol: PAL.sys, aim: null, dir: new V3(0, 0, 1), len: 52, r0: 0.45, r1: 4.4, f: 0 }; });
  const paint = i => { const t = T[i]; for (let k = 0; k < LAMPS; k++) { const f = Math.max(0, Math.min(1, t.n - k)); lamps.setColorAt(i * LAMPS + k, f > 0.02 ? lum(t.nCol, 0.5 + 2.3 * f) : col.set(t.off || '#544f7c')); } lamps.instanceColor.needsUpdate = true; };
  const lm = {
    group: g, T, boats,
    notch,
    /** hide the small boats when another fleet is on the water */
    harbor(on) { hull.visible = fire.visible = on; },
    /** number of lamps lit on ring i (0..40) */
    count(i, n, color) { const t = T[i]; if (color) t.nCol = color; t.n = n; paint(i); },
    power(i, on, color) { const t = T[i]; t.want = on; if (color) t.colW.set(color); },
    /** point a beam at a stage position, or null: it turns again */
    aim(i, p, thin = 0.55) { T[i].aim = p ? p.clone() : null; T[i].thin = thin; },
    fleet(i, on) { boats.forEach((B, k) => { if (B.side === i && (!on || !B.on)) { const keep = on || k % 3 === 0; B.on = keep; fire.setColorAt(k, keep ? lum(PAL.lamp, 2) : col.set('#2b2748')); } }); fire.instanceColor.needsUpdate = true; },
    dark() { T.forEach((t, i) => { t.aim = null; t.off = '#544f7c'; lm.power(i, 0.16, PAL.lamp); lm.count(i, 0, PAL.sys); lm.fleet(i, true); }); lm.lit = 0; },
    setLit(k) { lm.lit = k; T.forEach((t, i) => { t.aim = null; lm.power(i, k ? 1 : 0.22, k ? PAL.sys : PAL.lamp); lm.count(i, k ? LAMPS : 5, k ? PAL.sys : PAL.lamp); lm.fleet(i, true); if (!k || !t.ready) { t.on = t.want; t.col.copy(t.colW); } t.ready = true; }); },
    update(dt, t, active) {
      T.forEach((o, i) => {
        o.on = damp(o.on, o.want, 2.6, dt); o.col.lerp(o.colW, 1 - Math.exp(-3 * dt)); const u = o.beam.material.uniforms, q = o.aim ? 1 : 0; o.f = damp(o.f, q, 3.4, dt);
        if (o.aim) { const d = o.aim.clone().sub(o.L.c), L = d.length(); d.normalize(); o.dir.lerp(d, 1 - Math.exp(-(o.fast || 3.4) * dt)).normalize(); o.len = damp(o.len, L, o.fast || 3.4, dt); o.r1 = damp(o.r1, o.thin, 3.4, dt); o.yaw = Math.atan2(o.dir.x, o.dir.z); }
        else { o.yaw += dt * o.spin; const d = new V3(Math.sin(o.yaw) * 0.995, -0.06, Math.cos(o.yaw) * 0.995); o.dir.lerp(d, 1 - Math.exp(-5 * dt)).normalize(); o.len = damp(o.len, 54, 2, dt); o.r1 = damp(o.r1, 4.6, 2, dt); }
        o.beam.quaternion.setFromUnitVectors(new V3(0, 0, 1), o.dir); u.uR.value.set(0.42, o.r1); u.uL.value = o.len; u.uF.value = o.f; u.uC.value.copy(o.col).multiplyScalar(1.5); u.uO.value = o.on * (0.42 + 0.3 * o.f) * (0.96 + 0.04 * Math.sin(t * 5 + i));
        lens.setColorAt(i, col.copy(o.col).lerp(new THREE.Color('#fff'), 0.35).multiplyScalar(0.35 + 2.2 * o.on)); top.setColorAt(i, col.copy(o.col).multiplyScalar(0.4 + 1.8 * o.on)); top.setMatrixAt(i, xf(o.L.x, o.L.h + 4.35 + Math.sin(t * 1.4 + i) * 0.1, o.L.z, 0, t * 0.7 + i, 0)); o.halo.material.color.copy(o.col); o.halo.material.opacity = 0.12 + 0.44 * o.on; o.halo.scale.setScalar(6 + 5 * o.on);
      });
      lens.instanceColor.needsUpdate = top.instanceColor.needsUpdate = top.instanceMatrix.needsUpdate = true;
      if (active) { boats.forEach((B, i) => setBoat(B, i, t)); hull.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = true; }
    },
  };
  return lm;
}

// ---------- objects of the chapter ----------
/** hourglass: one turn = one block. .flip(ctx) */
export function hourglass() {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = 2.5; g.add(body); const p = new Builder();
  p.add(G.cyl(0.95, 1.1, 0.24, 14), GRANITE_D, xf()); p.add(G.cyl(0.66, 0.78, 0.62, 14), GRANITE, xf(0, 0.22, 0)); p.add(G.cyl(0.86, 0.72, 0.18, 14), '#c3b9d3', xf(0, 0.82, 0)); for (const s of [-1, 1]) { p.add(G.slab(0.16, 1.75, 0.3), BRASS, xf(s * 1.02, 0.9, 0)); p.add(G.cyl(0.16, 0.16, 0.24, 10).rotateZ(Math.PI / 2), '#ffd98f', xf(s * 1.02 + 0.12, 2.5, 0)); p.add(G.slab(0.24, 0.16, 0.5), BRASS, xf(s * 0.9, 0.86, 0)); } g.add(p.build());
  const f = new Builder(); for (const s of [-1, 1]) { f.add(G.cyl(0.78, 0.78, 0.15, 14), BRASS, xf(0, s * 1.2 - 0.075, 0)); f.add(G.cyl(0.6, 0.6, 0.06, 14), '#ffd98f', xf(0, s * 1.3 - 0.03, 0)); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; f.add(G.cyl(0.05, 0.05, 2.4, 5), BRASS, xf(Math.cos(a) * 0.68, -1.2, Math.sin(a) * 0.68)); } body.add(f.build());
  const prof = [[0.56, -1.1], [0.58, -0.8], [0.42, -0.36], [0.09, 0], [0.42, 0.36], [0.58, 0.8], [0.56, 1.1]].map(v => new THREE.Vector2(...v)); body.add(mesh(new THREE.LatheGeometry(prof, 18), newMat('#cfe2ff', { opacity: 0.22, flat: false, rough: 0.08, emissive: '#8fb4ff', ei: 0.3, side: THREE.DoubleSide, rim: 0.6 }), { cast: false, receive: false }));
  const sm = newMat(PAL.lamp, { emissive: '#ff9a2e', ei: 1.1 }), up = mesh(new THREE.ConeGeometry(0.5, 0.86, 16).rotateX(Math.PI).translate(0, 0.5, 0), sm, { cast: false }), dn = mesh(new THREE.ConeGeometry(0.52, 0.72, 16).translate(0, 0.36, 0), sm, { cast: false }), jet = mesh(G.cyl(0.03, 0.03, 0.95, 5), glowMat(PAL.lamp, 2), { cast: false }); up.position.y = 0.02; dn.position.y = -1.08; jet.position.y = -1; body.add(up, dn, jet); const h = glow(PAL.lamp, 4.4, 0.4); h.position.y = 2.5; g.add(h);
  let s = 1; const set = k => { s = k; up.scale.setScalar(Math.max(0.001, Math.cbrt(1 - k))); dn.scale.set(1, Math.max(0.001, k), 1); jet.visible = k > 0.01 && k < 0.99; }; set(1);
  g.body = body; g.halo = h; g.flip = ctx => { ctx.sfx('whoosh', { d: 0.35 }); return ctx.tween(0.36, k => { body.rotation.z = Math.PI * k; }).then(() => { body.rotation.z = 0; set(0); ctx.tween(0.9, set, 'lin').catch(() => {}); }); }; return g;
}
/** the great seal: three arcs of 267 signatures that slide down the mast like a ring */
export function seal() {
  const g = new THREE.Group(), arcs = [], jaws = [], R0 = 1.9; for (let k = 0; k < 3; k++) {
    const A = new THREE.Group(), b = new Builder(), a0 = Math.PI / 2 - Math.PI / 3 + k * TAU / 3 + 0.05, sp = TAU / 3 - 0.1; const sec = (r, t, h, c, m) => { const s = new THREE.Shape(); s.absarc(0, 0, r + t, a0, a0 + sp, false); s.absarc(0, 0, r, a0 + sp, a0, true); s.closePath(); b.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, h / 2, 0), c, m); };
    sec(R0, 0.3, 0.52, '#dfe6ff', xf()); sec(R0 + 0.28, 0.16, 0.26, '#ffffff', xf()); sec(R0 - 0.1, 0.12, 0.24, '#b9c8ff', xf()); for (let i = 0; i < 18; i++) { const a = -(a0 + sp * (i + 0.5) / 18); for (const y of [-0.17, 0.17]) b.glow(G.ico(0.055), '#ffffff', xf(Math.cos(a) * (R0 + 0.32), y, Math.sin(a) * (R0 + 0.32)), 1.7); }
    const q = b.build({ receive: false, material: newMat('#ffffff', { rough: 0.3, metal: 0.15, emissive: PAL.sys, ei: 0.5, rim: 0.5 }) }); q.userData.lit.material.vertexColors = true; A.add(q); A.userData.m = q.userData.lit.material; q.userData.glow.material = q.userData.glow.material.clone(); (g.st ||= []).push(q.userData.glow.material); const am = -(a0 + sp / 2), J = new THREE.Group(), jb = new Builder(); jb.add(G.box(1, 0.34, 0.42), '#ffffff', xf(0, 0, 0)); jb.add(G.cone(0.3, 0.42, 4), '#dfe6ff', xf(-0.48, 0, 0, 0, 0, Math.PI / 2, 1)); const jq = jb.build({ receive: false, material: A.userData.m }); J.add(jq); J.rotation.y = -am; J.userData.a = am; A.add(J); jaws.push(J); g.add(A); arcs.push(A);
  }
  const plate = new THREE.Group(); plate.add(mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.2, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), newMat('#dfe6ff', { rough: 0.3, metal: 0.15, emissive: PAL.sys, ei: 0.7 }), { receive: false })); const lm = new THREE.MeshBasicMaterial({ map: logoTex(), transparent: true, depthWrite: false }); lm.color.copy(lum('#ffffff', 1.5)); patch(lm, { rim: 0 }); const lo = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), lm); lo.position.z = 0.12; plate.add(lo); plate.position.z = R0 + 0.42; g.add(plate);
  const hl = glow(PAL.sys, 9, 0.5); g.add(hl); g.halo = hl; g.arcs = arcs; g.plate = plate; const place = d => jaws.forEach(J => { J.position.set(Math.cos(J.userData.a) * d, 0, Math.sin(J.userData.a) * d); }); place(R0 - 0.1); g.clamp = k => place(R0 - 0.1 - 0.62 * k);
  g.studs = k => g.st.forEach(m => m.color.setScalar(k)); g.tint = (c, ei = 0.5) => { arcs.forEach(A => { A.userData.m.emissive.set(c); A.userData.m.emissiveIntensity = ei; }); plate.children[0].material.emissiveIntensity = ei; plate.children[0].material.emissive.set(c); hl.material.color.set(c); }; return g;
}
/** medallion: kind 'curve' = today's elliptic curve seal, or a hash (hex string) = one-time signature */
const curveTex = () => canvasTex(256, 256, (x, w) => { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.globalAlpha = 0.4; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 128); x.lineTo(232, 128); x.moveTo(128, 24); x.lineTo(128, 232); x.stroke(); x.globalAlpha = 1; x.lineWidth = 11; const f = v => v * v * v - v + 1, P = []; for (let v = -1.3247; v <= 1.4; v += 0.01) if (f(v) >= 0) P.push([v, Math.sqrt(f(v))]); const X = v => w * (0.5 + v * 0.27), Y = v => w * (0.5 - v * 0.22); x.beginPath(); [...P].reverse().forEach(([a, c], i) => i ? x.lineTo(X(a), Y(c)) : x.moveTo(X(a), Y(c))); P.forEach(([a, c]) => x.lineTo(X(a), Y(-c))); x.stroke(); x.fillStyle = '#fff'; for (const v of [-0.75, 0.75]) { x.beginPath(); x.arc(X(v), Y(Math.sqrt(f(v))), 15, 0, 7); x.fill(); } });
let CT = null;
export function medal(kind, color, size = 1) {
  const g = new THREE.Group(), curve = kind === 'curve', n = curve ? 32 : 6, b = new Builder(); b.add(new THREE.CylinderGeometry(1.2, 1.28, 0.26, n).rotateX(Math.PI / 2), '#ffffff', xf()); b.add(curve ? G.tor(1.2, 0.13, 8, 40) : new THREE.TorusGeometry(1.24, 0.13, 6, 6).rotateZ(Math.PI / 6), '#ffffff', xf(0, 0, 0.1)); if (curve) for (let i = 0; i < 12; i++) b.add(G.ico(0.1), '#ffffff', xf(Math.cos(i / 12 * TAU) * 1.38, Math.sin(i / 12 * TAU) * 1.38, 0.05));
  const m = newMat(color, { rough: 0.3, metal: 0.1, emissive: color, ei: 0.32, rim: 0.4 }); m.vertexColors = true; const q = b.build({ receive: false, material: m }); if (!curve) q.rotation.z = Math.PI / 6; g.add(q);
  const face = mesh(new THREE.CircleGeometry(1.02, n).rotateZ(curve ? 0 : 0), newMat('#171a4c', { rough: 0.5, emissive: color, ei: 0.08 }), { cast: false }); face.position.z = 0.15; g.add(face); let art; if (curve) { CT ||= curveTex(); const am = new THREE.MeshBasicMaterial({ map: CT, transparent: true, depthWrite: false }); am.color.copy(lum(color, 1.5)); art = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), patch(am, { rim: 0 })); } else art = glyphMesh(kind, 1.5, new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.6).getStyle(), 1.5); art.position.z = 0.19; g.add(art);
  const h = glow(color, 4.6, 0.42); h.position.z = -0.3; g.add(h); g.scale.setScalar(size); g.setColor = c => { m.color.set(c); m.emissive.set(c); h.material.color.set(c); art.material.color.copy(lum(c, 1.5)); }; g.halo = h; g.mat = m; return g;
}
/** the signer's journal on its lectern. .write(hash) leaves a line on the page */
export function journal() {
  const g = new THREE.Group(), b = new Builder(); b.add(G.cyl(0.85, 1, 0.2, 10), GRANITE_D, xf()); b.add(G.cyl(0.2, 0.32, 1.35, 8), PAL.wood, xf(0, 0.2, 0)); b.add(G.cyl(0.34, 0.34, 0.12, 8), BRASS, xf(0, 0.95, 0)); g.add(b.build());
  const top = new THREE.Group(); top.position.set(0, 1.62, 0); top.rotation.x = 0.62; g.add(top); const t = new Builder(); t.add(G.box(2.75, 0.14, 1.85), PAL.woodD, xf(0, 0, 0)); t.add(G.box(2.85, 0.12, 0.14), BRASS, xf(0, 0.1, 0.94)); for (const s of [-1, 1]) { t.add(G.box(1.22, 0.16, 1.6), '#a4483f', xf(s * 0.63, 0.12, 0, 0, 0, s * 0.05)); t.add(G.box(1.15, 0.14, 1.5), '#fff1d6', xf(s * 0.6, 0.22, 0, 0, 0, s * 0.07)); for (let i = 0; i < 5; i++) t.add(G.box(0.86, 0.012, 0.035), '#c9b391', xf(s * 0.6, 0.302 - (s * s) * 0.0, -0.5 + i * 0.25, 0, 0, s * 0.07)); } t.add(G.box(0.07, 0.03, 2), CORAL, xf(0.05, 0.3, 0.2)); top.add(t.build());
  const slot = new THREE.Object3D(); slot.position.set(0, 2.15, 0.5); g.add(slot); g.slot = slot; const h = glow(PAL.lamp, 4.2, 0.0); h.position.set(0, 2, 0.4); g.add(h); g.halo = h; g.top = top; g.write = hash => { const m = glyphMesh(hash, 0.82, PAL.sys, 0.9); m.rotation.x = -Math.PI / 2; m.position.set(0.6, 0.325, 0.02); top.add(m); return m; }; return g;
}
/** black ship carrying a quantum computer: golden discs hanging under a glass bell */
export function ship() {
  const g = new THREE.Group(), b = new Builder(), HULL = '#201a38', TRIM = '#7a2f46', keel = x => 0.4 + Math.pow(Math.abs(x) / 15, 3) * 3.2, deck = x => 3.4 + Math.pow(Math.abs(x) / 14, 2.2) * (x < 0 ? 4 : 2.6), wid = x => 3.1 * Math.pow(Math.max(0, 1 - Math.pow((x + 1) / (x > -1 ? 16 : 17), x > -1 ? 2 : 6)), 0.8);
  const s = new THREE.Shape(), X = Array.from({ length: 17 }, (_, i) => -14 + i * 1.75); X.forEach((x, i) => i ? s.lineTo(x, deck(x)) : s.moveTo(x, deck(x))); [...X].reverse().forEach(x => s.lineTo(x, keel(x) - 0.6)); s.closePath(); const hg = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }).translate(0, 0, -1), p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = (y - keel(x)) / (deck(x) - keel(x)); p.setZ(i, Math.sign(p.getZ(i)) * wid(x) * (0.3 + 0.7 * Math.sqrt(Math.max(0, k)))); } hg.computeVertexNormals(); b.add(hg, HULL);
  for (const sd of [-1, 1]) { b.add(G.tube(X.map(x => new V3(x, deck(x) + 0.05, sd * wid(x))), 0.16, 26, 4), TRIM); b.add(G.tube(X.slice(1, -1).map(x => new V3(x, deck(x) - 1.1, sd * wid(x) * 0.96)), 0.09, 22, 4), '#4a2a55'); for (let i = 0; i < 6; i++) { const x = -8 + i * 3; b.glow(G.box(0.55, 0.5, 0.3), PAL.bad, xf(x, deck(x) - 1.75, sd * wid(x) * 0.86), 1.9); } }
  b.add(G.slab(4.4, 2.2, 4.4), '#2b2247', xf(-11.6, 6, 0)); b.add(G.cyl(0.2, 3.5, 1.5, 4).rotateY(Math.PI / 4), TRIM, xf(-11.6, 8.2, 0)); for (const z of [-1.2, 0, 1.2]) b.glow(G.box(0.1, 0.8, 0.6), PAL.bad, xf(-9.36, 7.2, z), 2); bar(b, [13, 5.4, 0], [19, 8.6, 0], 0.16, '#3a2f55');
  const masts = [[-6.8, 19], [7.6, 17]]; for (const [x, h] of masts) { b.add(G.cyl(0.14, 0.3, h, 6), '#3a2f55', xf(x, 3, 0)); for (const [k, w] of [[0.38, 9], [0.68, 7], [0.93, 4.4]]) b.add(G.box(0.18, 0.2, w), '#3a2f55', xf(x, 3 + h * k, 0)); b.glow(G.ico(0.35), PAL.bad, xf(x, 3.3 + h, 0), 2.2); }
  bar(b, [-6.8, 21, 0], [19, 8.6, 0], 0.05, '#4d416b', 3); bar(b, [-6.8, 21, 0], [-13.6, 9, 0], 0.05, '#4d416b', 3); g.add(b.build({ receive: false }));
  // ragged sails, seen from the side they are strongly angled
  const sb = new Builder(), R = rng(3); for (const [x, h] of masts) for (const [k0, k1, w] of [[0.1, 0.37, 8.6], [0.41, 0.67, 6.8], [0.7, 0.92, 4.4]]) { const hh = h * (k1 - k0), pg = new THREE.PlaneGeometry(w, hh, 7, 4), q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / w, v = q.getY(i) / hh; q.setZ(i, (0.25 - u * u) * 5 * (0.6 - v * 0.6)); if (v < -0.45) q.setY(i, q.getY(i) + R() * hh * 0.3); } pg.computeVertexNormals(); sb.add(pg.rotateY(Math.PI / 2 - 0.75), (px, y) => new THREE.Color('#3a2350').lerp(new THREE.Color('#b04a78'), THREE.MathUtils.clamp((y - 4) / 18, 0, 1)), xf(x, 3 + h * (k0 + k1) / 2, 0)); } const sm = newMat('#ffffff', { side: THREE.DoubleSide, rough: 0.9, emissive: '#5a1f48', ei: 0.35 }); sm.vertexColors = true; g.add(sb.build({ material: sm, receive: false }));
  // the quantum computer
  const q = new THREE.Group(); q.position.set(0.4, 11.4, 0); g.add(q); const qb = new Builder(); [[2.4, 0], [2.05, -1.5], [1.7, -2.9], [1.3, -4.2], [0.95, -5.4]].forEach(([r, y], i) => { qb.add(G.cyl(r, r, 0.24, 18), '#ffc766', xf(0, y, 0)); qb.add(G.cyl(r * 0.9, r * 0.9, 0.1, 18), '#a8703a', xf(0, y - 0.1, 0)); if (i < 4) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i * 0.3; qb.add(G.cyl(0.07, 0.07, 1.5, 4), '#ffe0a0', xf(Math.cos(a) * r * 0.62, y - 1.45, Math.sin(a) * r * 0.62)); } }); qb.glow(G.cyl(0.5, 0.3, 0.9, 8), PAL.bad, xf(0, -6.4, 0), 2.6); q.add(qb.build({ receive: false }));
  const bell = mesh(new THREE.CylinderGeometry(3, 3.2, 7.6, 20, 1, true), newMat('#ff9aa0', { opacity: 0.13, flat: false, side: THREE.DoubleSide, emissive: PAL.bad, ei: 0.35 }), { cast: false, receive: false }); bell.position.y = -2.9; const cap = mesh(G.dome(3, 20, 6), bell.material, { cast: false, receive: false }); cap.position.y = 0.9; q.add(bell, cap); const h = glow(PAL.bad, 26, 0.55); h.position.y = -3; q.add(h); g.q = q; g.halo = h; g.gun = new THREE.Object3D(); g.gun.position.set(0.4, 5, 0); g.add(g.gun); return g;
}
/** sparks that travel from one point to another: the votes of the Sentries */
export function sparks(ctx, N = 240) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), L = Array.from({ length: N }, () => ({ t: -1 })), v = new V3(), c = new THREE.Color(); let head = 0;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(siz, 1)); const pts = new THREE.Points(geo, ctx.fx.mat); pts.frustumCulled = false; pts.renderOrder = 5; ctx.add(pts);
  ctx.on(dt => { L.forEach((s, i) => { if (s.t < 0) return; s.t += dt / s.dur; const k = Math.min(1, s.t), e = k * k * (3 - 2 * k); v.lerpVectors(s.a, s.b, e); v.y += Math.sin(Math.PI * k) * s.arc; v.x += Math.sin(k * 9 + i) * 0.5 * (1 - k); pos.set([v.x, v.y, v.z], i * 3); siz[i] = s.size * Math.min(1, k * 8) * (0.75 + 0.5 * k); if (k >= 1) { s.t = -1; siz[i] = 0; s.done?.(); } }); for (const a of ['position', 'color', 'size']) geo.attributes[a].needsUpdate = true; });
  return (a, b, { dur = 0.8, color = PAL.sysLight, size = 1.1, arc = 5, k = 2, done } = {}) => { const s = L[head]; if (s.t >= 0) s.done?.(); c.set(color).multiplyScalar(k); col.set([c.r, c.g, c.b], head * 3); Object.assign(s, { t: 0, a: a.clone(), b: b.clone(), dur, size, arc, done }); head = (head + 1) % N; };
}
/** slanted rain around the plaza. .set(0..1) */
export function rain(ctx, N = 420) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), P = Array.from({ length: N }, () => [(Math.random() - 0.5) * 60, Math.random() * 30, (Math.random() - 0.5) * 60, 26 + Math.random() * 14]); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.LineBasicMaterial({ color: '#b9c8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), o = new THREE.LineSegments(geo, m); o.frustumCulled = false; ctx.add(o); let want = 0;
  ctx.on(dt => { m.opacity = damp(m.opacity, want * 0.34, 2, dt); o.visible = m.opacity > 0.01; if (!o.visible) return; P.forEach((p, i) => { p[1] -= p[3] * dt; p[0] -= p[3] * dt * 0.22; if (p[1] < -1) { p[1] = 26 + Math.random() * 6; p[0] = (Math.random() - 0.4) * 60; } pos.set([p[0], p[1], p[2], p[0] + 0.24, p[1] + 1.1, p[2]], i * 6); }); geo.attributes.position.needsUpdate = true; });
  return { set: v => { want = v; } };
}
export { block, BRASS, GRANITE, GRANITE_D, DARK, SEA, bar };
