// Storeys that pile up, and the flying crane that lays them two by two: a Core storey (blue stone, round windows, copper) and its
// NEVM twin (violet crystal, pointed windows, pale gold). Used by the chapter (gentle version) and by the challenge "Two towers, one tap".
import { THREE, PAL, G, Builder, xf, mesh, newMat, glow } from '../core/kit.js';
import { patch } from '../core/env.js';

/** size of a storey: height of one floor, body, depth */
export const FLOOR = 1.16, BODY = 0.9, DEEP = 2.2;
const COPPER = new THREE.Color('#f0985a'), PEARL = new THREE.Color('#cf9bf2'), GOLD = new THREE.Color('#ffc845'), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), O = new THREE.Vector3(), CL = new THREE.Color();

/** upright prism from a flat outline (counter-clockwise, seen from above), one unit wide: x is stretched later to the width of the storey */
function prism(pts, h, top = 1) {
  const p = [], n = pts.length, quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; quad([a[0], -h / 2, a[1]], [b[0], -h / 2, b[1]], [b[0] * top, h / 2, b[1] * top], [a[0] * top, h / 2, a[1] * top]); }
  for (let i = 1; i < n - 1; i++) { p.push(pts[0][0] * top, h / 2, pts[0][1] * top, pts[i][0] * top, h / 2, pts[i][1] * top, pts[i + 1][0] * top, h / 2, pts[i + 1][1] * top); p.push(pts[0][0], -h / 2, pts[0][1], pts[i + 1][0], -h / 2, pts[i + 1][1], pts[i][0], -h / 2, pts[i][1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const cut = (w, d, c, k = c) => [[-w + c, d], [w - c, d], [w, d - k], [w, -d + k], [w - c, -d], [-w + c, -d], [-w, -d + k], [-w, d - k]];

/** painted front: lit windows drawn by the shader. The colour of each instance carries data: r = light, g = seed, b = half width in metres */
function facade(core) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  return patch(m, { rim: 0.3, key: 'stack' + (core ? 'C' : 'N'), surf: /* glsl */`
    float lamp = vColor.r, sd = vColor.g, hw = vColor.b; vec3 an = abs(vON); bool side = an.x > an.z; float u = side ? vOP.z : vOP.x, hu = side ? ${(DEEP / 2 - 0.05).toFixed(2)} : hw; vec2 g2 = vec2(u, vOP.y);
    vec4 br = texture2D(tNoise, g2 * vec2(0.31, 0.47) + sd * 7.3); float v = clamp(vOP.y / ${BODY.toFixed(2)} + 0.5, 0.0, 1.0);
    ${core ? `vec3 wall = mix(vec3(0.02,0.05,0.27), vec3(0.07,0.19,0.66), v * 0.65 + br.r * 0.45); vec2 jt = vec2(u + step(0.5, fract(vOP.y / 0.45)) * 0.31, vOP.y); wall *= 0.80 + 0.20 * smoothstep(0.0, 0.035, min(abs(fract(jt.y / 0.225 + 0.5) - 0.5) * 0.225, abs(fract(jt.x / 0.62 + 0.5) - 0.5) * 0.62));`
    : `vec3 wall = mix(vec3(0.12,0.025,0.40), vec3(0.40,0.16,0.86), v * 0.60 + br.r * 0.5); wall *= 0.86 + 0.34 * smoothstep(0.03, 0.0, abs(fract((u * 0.55 + vOP.y * 0.9 + sd * 3.0) * 0.8 + 0.5) - 0.5));`}
    float room = max(hu * 2.0 - 0.34, 0.3), n = max(1.0, floor(room / 0.56)), cw = room / n, c = (u + room * 0.5) / cw, ci = floor(c); vec2 q = vec2((fract(c) - 0.5) * cw, vOP.y - 0.02); float inside = step(0.0, c) * step(c, n) * step(an.y, 0.5);
    float h = fract(sin((ci + 1.0) * 12.98 + sd * 78.2 + (side ? 3.1 : 0.0)) * 43758.5);
    ${core ? 'float d = length(q) - 0.185, fr = 0.055;' : 'float d = max(abs(q.x) * 1.5 + abs(q.y) * 0.72 - 0.255, abs(q.x) - 0.17), fr = 0.05;'}
    float win = smoothstep(0.012, -0.012, d) * inside, ring = smoothstep(0.012, -0.012, abs(d - fr * 0.5) - fr * 0.5) * inside;
    vec3 warm = mix(vec3(1.0,0.50,0.13), vec3(1.0,0.80,0.42), h) * (0.55 + 0.75 * step(0.22, h)); float bar = smoothstep(0.018, 0.008, min(abs(q.x), abs(q.y))); float glowW = exp(-max(d, 0.0) * 9.0) * inside;
    diffuseColor.rgb = mix(mix(wall, ${core ? 'vec3(0.86,0.42,0.17)' : 'vec3(0.93,0.74,1.0)'}, ring), vec3(0.02,0.02,0.06), win); roughnessFactor = ${core ? '0.75' : '0.45'};
    totalEmissiveRadiance += warm * win * (0.08 + lamp * (1.5 - 0.8 * bar)) + wall * (0.08 + 0.20 * lamp) + warm * glowW * (1.0 - win) * 0.17 * lamp;
    totalEmissiveRadiance += (${core ? 'vec3(0.25,0.45,1.0)' : 'vec3(0.68,0.42,1.0)'}) * max(lamp - 1.0, 0.0) * 0.55 * (0.4 + 0.6 * v);` });
}
const once = f => { let v; return () => v ||= f(); };
const matC = once(() => facade(true)), matN = once(() => facade(false)), slabMat = once(() => newMat('#ffffff', { kind: 'brass', emissive: '#ffffff', ei: 0.05 })), studMat = once(() => newMat('#ffffff', { kind: 'plain', emissive: '#ffffff', ei: 0.12 }));
const linkMat = once(() => { const m = new THREE.MeshBasicMaterial({ color: '#ffffff' }); return patch(m, { rim: 0 }); });

/** All storeys of both towers, the pair on the crane and the pieces that fall: a handful of draw calls whatever the height */
export class Stack {
  constructor(cap = 220) {
    const g = this.group = new THREE.Group(), inst = (geo, mat, n, cast = true) => { const m = new THREE.InstancedMesh(mesh(geo, mat).geometry, mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = cast; m.count = 0; m.userData.noPick = true; m.raycast = () => {}; g.add(m); return m; };
    const d = DEEP / 2 - 0.05; this.body = [inst(prism(cut(0.5, d, 0.035, 0.06), BODY), matC(), cap), inst(prism(cut(0.5, d, 0.1, 0.26), BODY, 0.94), matN(), cap)];
    this.slab = [inst(prism(cut(0.5, d + 0.09, 0.04, 0.07), FLOOR - BODY - 0.03), slabMat(), cap), inst(prism(cut(0.5, d + 0.09, 0.11, 0.28), FLOOR - BODY - 0.03, 0.93), slabMat(), cap)];
    this.stud = [inst(new THREE.CylinderGeometry(0.085, 0.1, 0.8, 7), studMat(), cap * 2), inst(new THREE.OctahedronGeometry(0.15, 0).scale(0.8, 2.7, 0.8), studMat(), cap * 2)]; this.stud[1].material = studMat();
    this.link = inst(new THREE.BoxGeometry(1, 1, 1), linkMat(), 420, false); this.begin();
  }
  begin() { this.n = [0, 0]; this.s = [0, 0]; this.l = 0; }
  /** one storey. side 0 = Core, 1 = NEVM; y = its underside; w = width; o: { z, rot (z tilt), ry, rx, lamp, seed, gold 0..1, sq (squash), k (size) } */
  put(side, x, y, w, { z = 0, rot = 0, rx = 0, lamp = 1, seed = 0, gold = 0, sq = 1, k = 1, slab = true } = {}) {
    const i = this.n[side]; if (i >= this.body[side].instanceMatrix.count) return; this.n[side]++; Q.setFromEuler(E.set(rx, 0, rot)); O.set(0, BODY / 2 * sq, 0).multiplyScalar(k).applyQuaternion(Q);
    M.compose(P.set(x + O.x, y + O.y, z + O.z), Q, S.set(w * k * (2 - sq), sq * k, k)); this.body[side].setMatrixAt(i, M); this.body[side].setColorAt(i, CL.setRGB(lamp, seed, w / 2, THREE.LinearSRGBColorSpace));
    O.set(0, (BODY * sq + (FLOOR - BODY) / 2), 0).multiplyScalar(k).applyQuaternion(Q); M.compose(P.set(x + O.x, y + O.y, z + O.z), Q, S.set(slab ? (w + 0.16) * k * (2 - sq) : 1e-4, k, k)); this.slab[side].setMatrixAt(i, M); this.slab[side].setColorAt(i, CL.copy(side ? PEARL : COPPER).lerp(GOLD, gold).multiplyScalar(0.62 + lamp * 0.22 + gold * 0.35));
    for (const s of [-1, 1]) { const j = this.s[side]++; O.set(s * (w / 2 - (side ? 0.03 : 0.02)), BODY / 2 * sq, DEEP / 2 - (side ? 0.16 : 0.07)).multiplyScalar(k).applyQuaternion(Q); M.compose(P.set(x + O.x, y + O.y, z + O.z), Q, S.set(k, sq * k, k)); this.stud[side].setMatrixAt(j, M); this.stud[side].setColorAt(j, CL.copy(side ? PEARL : COPPER).lerp(GOLD, gold).multiplyScalar(0.55 + lamp * 0.35)); }
  }
  /** a straight thread of light between two points of the same height, or a vertical one */
  thread(x0, y, x1, z, t, color, k = 1, h = t) { const i = this.l; if (i >= this.link.instanceMatrix.count) return; this.l++; M.makeScale(Math.max(1e-3, Math.abs(x1 - x0)), h, t).setPosition((x0 + x1) / 2, y, z); this.link.setMatrixAt(i, M); this.link.setColorAt(i, CL.set(color).multiplyScalar(k)); }
  end() { for (const [L, N] of [[this.body, this.n], [this.slab, this.n], [this.stud, this.s]]) for (const s of [0, 1]) this._up(L[s], N[s]); this._up(this.link, this.l); }
  _up(m, n) { m.count = n; m.visible = n > 0; for (const a of [m.instanceMatrix, m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
  dispose() { for (const m of [...this.body, ...this.slab, ...this.stud, this.link]) { m.geometry.dispose(); m.dispose(); } }
}

/** half blue, half violet: one balloon carries both cranes */
function envelope(lite) {
  const r = 4.7, pts = []; for (let i = 0; i <= (lite ? 10 : 16); i++) { const k = i / (lite ? 10 : 16), a = k * Math.PI; pts.push(new THREE.Vector2(Math.max(0.02, Math.sin(a) * r * (k < 0.5 ? 0.62 + 0.38 * Math.pow(Math.sin(a), 0.7) : 1)), -Math.cos(a) * (k < 0.5 ? 6.1 : 4.6) + 6)); }
  const n = lite ? 18 : 28, g = new THREE.LatheGeometry(pts, n), b = new Builder(), C = h => new THREE.Color(h), blue = [C('#2f57d6'), C('#5f86f2')], vio = [C('#7a3fd0'), C('#b184f6')], gold = C('#ffcf7a');
  b.add(g, (x, y, z) => { const a = Math.atan2(z, x), seg = Math.floor((a / (Math.PI * 2) + 1.5) * 14), c = (x < 0 ? blue : vio)[seg & 1].clone(); if (y > 5.4 && y < 6.7) c.lerp(gold, 0.85); return c.multiplyScalar(0.72 + 0.4 * Math.min(1, y / 9)); }, xf(), 'cloth');
  b.add(G.tor(1.05, 0.09, 6, 20).rotateX(Math.PI / 2), '#ffc98a', xf(0, 0.05, 0), 'brass'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.glow(G.oct(0.13), i % 2 ? PAL.sysLight : PAL.nevmLight, xf(Math.cos(a) * 4.76, 6.05, Math.sin(a) * 4.76), 2.1); } b.glow(G.sph(0.42, 10, 8), PAL.lamp, xf(0, -0.35, 0, 0, 0, 0, 1, 1.4, 1), 2.4); return b.build({ receive: false });
}

/**
 * The flying crane. A beam under a balloon, two trolleys that run in mirror, their ropes, and between them the basket of the two keepers.
 * reach: half length of the beam; basket: false to leave it out. Local y = 0 is the height at which a hanging storey has its underside.
 */
export function crane({ reach = 5.6, basket = true, balloon = true, lite = false, drop = 3.1, nestZ = -2.1 } = {}) {
  const g = new THREE.Group(), b = new Builder(), Y = drop, L = reach * 2;
  for (const z of [-0.34, 0.34]) { b.add(G.box(L, 0.3, 0.16), '#8a5a44', xf(0, Y, z), 'wood'); b.add(G.box(L, 0.07, 0.22), '#ffc98a', xf(0, Y + 0.17, z), 'brass'); b.add(G.box(L, 0.05, 0.2), '#a4603f', xf(0, Y - 0.16, z), 'wood'); }
  const n = Math.round(L / 0.95); for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n; b.add(G.box(0.09, 0.14, 0.8), i % 2 ? '#5e3b3a' : '#e8965a', xf(x, Y + 0.02, 0)); } for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + 0.5) / n; b.add(G.box(0.05, L / n * 1.05, 0.05), '#6d4a4a', xf(x, Y - 0.02, 0, Math.PI / 2, 0, i % 2 ? 0.75 : -0.75), 'wood'); }
  for (const s of [-1, 1]) { const x = s * (reach + 0.05), c = s < 0 ? PAL.sys : PAL.nevm; b.add(G.rbox(0.3, 0.42, 1, 0.08, 1), s < 0 ? '#3d57a8' : '#7a48cf', xf(x, Y, 0)); b.glow(s < 0 ? G.sph(0.2, 10, 8) : G.oct(0.27), c, xf(x, Y - 0.42, 0), 2.3); b.add(G.cyl(0.035, 0.035, 0.24, 5), '#ffc98a', xf(x, Y - 0.33, 0)); }
  for (let i = 0; i < 18; i++) { const x = (i - 8.5) / 17 * (L - 0.7), c = x < 0 ? ['#4f7df0', '#ffd98a', '#a9c4ff'][i % 3] : ['#a071ff', '#ffd98a', '#dcc4ff'][i % 3], u = Math.abs(Math.sin(i / 17 * Math.PI * 4)), w = new THREE.Shape(); w.moveTo(-0.17, 0); w.lineTo(0.17, 0); w.lineTo(0, -0.42); w.closePath(); b.add(new THREE.ExtrudeGeometry(w, { depth: 0.02, bevelEnabled: false }), c, xf(x, Y + 0.72 - u * 0.24, 0.42, -0.12), 'cloth'); if (i % 4 === 0) b.add(G.cyl(0.03, 0.04, 0.68, 5), '#6d4a4a', xf(x, Y + 0.14, 0.4), 'wood'); }
  if (balloon) for (const [x, x1] of [[-reach * 0.86, -1], [-reach * 0.4, -0.7], [reach * 0.4, 0.7], [reach * 0.86, 1]]) for (const z of [-0.34, 0.34]) b.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x, Y + 0.1, z), new THREE.Vector3(x1, Y + 6.3, z * 2)), 1, 0.028, 4), '#c9a273', null, 'rope');
  g.add(b.build({ receive: false }));
  let bal = null; if (balloon) { bal = envelope(lite); bal.position.y = Y + 6.2; g.add(bal); }
  // trolleys and ropes
  const carts = [-1, 1].map(s => { const c = new THREE.Group(), q = new Builder(); q.add(G.rbox(0.92, 0.22, 0.96, 0.07, 1), s < 0 ? '#4c6cc8' : '#8f5fe0', xf(0, 0.1, 0)); for (const x of [-0.3, 0.3]) for (const z of [-0.5, 0.5]) q.add(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 12).rotateX(Math.PI / 2), '#ffc98a', xf(x, 0.24, z), 'brass'); q.glow(G.box(0.34, 0.1, 0.05), s < 0 ? PAL.sysLight : PAL.nevmLight, xf(0, 0.1, 0.5), 2); c.add(q.build({ receive: false })); c.position.set(s * reach * 0.6, Y - 0.32, 0); g.add(c); return c; });
  const ropeG = new THREE.CylinderGeometry(0.028, 0.028, 1, 5).translate(0, -0.5, 0), ropeM = newMat('#e2c08e', { kind: 'rope', emissive: '#e2c08e', ei: 0.18 }), ropes = [-1, 1].map(() => [-1, 1].map(() => { const r = mesh(ropeG, ropeM, { receive: false }); r.userData.noPick = true; g.add(r); return r; }));
  const hooks = [-1, 1].map(s => { const h = new THREE.Group(), q = new Builder(); q.add(G.rbox(1, 0.12, 0.5, 0.05, 1), s < 0 ? '#e8965a' : '#ecc7ff', xf(0, 0.09, 0), 'brass'); q.add(G.tor(0.13, 0.035, 5, 12), '#ffd7a2', xf(0, 0.24, 0), 'brass'); h.add(q.build({ receive: false })); g.add(h); return h; });
  // the basket, behind the storeys that swing
  let nest = null, lever = null, bell = null; if (basket) {
    nest = new THREE.Group(); nest.position.set(0, 1.18, nestZ); g.add(nest); const q = new Builder(); q.add(G.rbox(3.5, 0.2, 1.5, 0.07, 1), '#8a5a44', xf(0, 0, 0), 'wood'); q.add(G.box(3.64, 0.07, 1.62), '#ffc98a', xf(0, 0.12, 0), 'brass'); for (let i = 0; i < 9; i++) q.add(G.slab(0.09, 0.5, 0.07), i & 1 ? '#a4603f' : '#c98550', xf(-1.7 + i * 0.425, -0.42, 0.7), 'wood'); q.add(G.box(3.5, 0.08, 0.1), '#ffc98a', xf(0, -0.42, 0.7), 'brass');
    q.add(new THREE.ConeGeometry(0.62, 0.7, 10, 1, true).rotateX(Math.PI).translate(0, -0.44, 0), '#8a5a44', xf(0, -0.1, 0), 'wood');
    for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) { q.add(G.slab(0.1, 1.9 + (z < 0 ? 0.3 : 0), 0.1), '#6d4a4a', xf(s * 1.68, 0.1, z), 'wood'); q.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(s * 1.68, 1.95, z), new THREE.Vector3(s * 1.5, Y - 1.1, -nestZ + z * 0.3)), 1, 0.026, 4), '#c9a273', null, 'rope'); q.glow(s < 0 ? G.sph(0.12, 8, 6) : G.oct(0.16), s < 0 ? PAL.sysLight : PAL.nevmLight, xf(s * 1.68, 2.08 + (z < 0 ? 0.3 : 0), z), 2); }
    q.add(G.box(3.36, 0.07, 0.07), '#ffc98a', xf(0, 0.62, -0.7), 'brass'); for (const s of [-1, 1]) { q.add(G.box(0.07, 0.07, 1.4), '#ffc98a', xf(s * 1.68, 0.62, 0), 'brass'); q.add(G.box(1.02, 0.07, 0.07), '#ffc98a', xf(s * 1.17, 0.56, 0.7), 'brass'); }
    nest.add(q.build({ receive: false }));
    lever = new THREE.Group(); const l0 = new Builder(); l0.add(G.cyl(0.3, 0.4, 0.4, 10), '#33407f', xf(0, 0.1, 0)); l0.add(G.cyl(0.33, 0.33, 0.08, 14), '#e8965a', xf(0, 0.5, 0), 'brass'); lever.add(l0.build({ receive: false })); const arm = new THREE.Group(), a = new Builder(); a.add(G.cyl(0.055, 0.075, 0.95, 8), '#ffd7a2', null, 'brass'); a.add(G.sph(0.23, 14, 10), '#ff7a4e', xf(0, 1.02, 0), 'plain'); arm.add(a.build({ receive: false })); arm.position.y = 0.46; arm.rotation.x = -0.35; lever.add(arm); lever.arm = arm; const hg = glow('#ff8a5a', 2.2, 0); hg.position.y = 1.02; arm.add(hg); lever.halo = hg; lever.position.set(0, 0.1, 0.72); nest.add(lever);
  }
  const api = { group: g, nest, lever, bell, carts, balloon: bal, reach, Y,
    /** x: distance of each storey from the middle; w: its width; y: how high it hangs; top: height of what hangs; tilt: lean of the ropes */
    set(x, w, { y = 0, tilt = 0, k = 1, top = y + FLOOR } = {}) { [-1, 1].forEach((s, i) => { const cx = s * (x + tilt * 1.35), sx = s * x; carts[i].position.x = cx; hooks[i].position.set(sx, top, 0); hooks[i].rotation.z = -s * tilt * 0.55; hooks[i].scale.set(Math.max(0.3, w * 0.62), 1, 1); hooks[i].visible = k > 0.02; [-1, 1].forEach((e, j) => { const r = ropes[i][j], ax = cx + e * 0.3, ay = Y - 0.36, bx = sx + e * w * 0.26, by = top + 0.15, dx = bx - ax, dy = ay - by, l = Math.hypot(dx, dy); r.position.set(ax, ay, 0); r.scale.y = Math.max(0.05, l); r.rotation.z = Math.atan2(dx, dy); r.visible = hooks[i].visible; }); }); },
    tick(dt, t) { if (bal) { bal.rotation.y = Math.sin(t * 0.23) * 0.12; bal.position.x = Math.sin(t * 0.41) * 0.12; bal.scale.setScalar(1 + Math.sin(t * 0.9) * 0.006); } if (nest) { nest.rotation.z = Math.sin(t * 0.7) * 0.012; nest.position.y = 1.18 + Math.sin(t * 0.93) * 0.035; } } };
  api.set(reach * 0.6, 2.2); return api;
}

/** The sky lanterns of the island can drift right in front of the eye. set(0) puts them out, set(1) gives them back. `at` = middle of the island. */
export function skyLanterns(app, at) {
  const A = app.scene.getObjectByName('air')?.geometry?.attributes, L = []; if (A?.aA && A.aB) for (let i = 0; i < A.aB.count; i++) if (Math.round(A.aB.getX(i)) === 9 && Math.hypot(A.aA.getX(i) - at.x, A.aA.getZ(i) - at.z) < 45) L.push([i, A.aB.getW(i)]);
  return k => { for (const [i, s] of L) A.aB.setW(i, s * k); if (L.length) A.aB.needsUpdate = true; };
}
