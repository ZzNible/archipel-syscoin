// The great observatory of the central summit: the monument everybody sees from the sea, and the stage of the finale.
import { THREE, PAL, G, Builder, xf, mesh, glowMat, lum, glow, glowTex, arch, logoGeo } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { clamp, damp, lerp, rng, smooth } from '../core/noise.js';
import { crystal } from './_props.js';
import { makeComet } from './observatoire_comet.js';

export const DOME = { x: 0, z: -19.5, y: 13.6, r: 8.8 };
export const LAMP_COL = { forge: PAL.btc, phares: PAL.lock, ancre: '#ffbf70', fourches: '#7fb0ff', jumeaux: PAL.nevm, genesis: PAL.zk, pali: PAL.pali, observatoire: '#dfe9ff' };
export const LAMP_ORDER = ['forge', 'phares', 'ancre', 'fourches', 'jumeaux', 'genesis', 'pali', 'observatoire'];
const rad = THREE.MathUtils.degToRad;
/** eight lanterns, four on each side of the plaza, from the stairs to the podium */
export const lampPos = i => { const a = rad([-32, -58, -84, -110, 110, 84, 58, 32][i]); return new THREE.Vector3(Math.sin(a) * 13.1, 3.05, Math.cos(a) * 13.1); };

const IV = '#d9cfe4', IVL = '#f1e6ea', STN = '#8d84ad', STD = '#5d5686', GOLD = '#dba65a', GOLDD = '#a9743f', PURP = '#6a6194';

/** piece of a sphere whose poles lie on the x axis, so that panels run along the slit. a: across (x), b: from the front horizon (0) over the zenith to the back (PI) */
function shell(R, a0, a1, b0, b1, na, nb) {
  const p = [], P = (a, b) => [R * Math.sin(a), R * Math.cos(a) * Math.sin(b), R * Math.cos(a) * Math.cos(b)];
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = lerp(a0, a1, i / na), A = lerp(a0, a1, (i + 1) / na), b = lerp(b0, b1, j / nb), B = lerp(b0, b1, (j + 1) / nb), q = [P(a, b), P(A, b), P(A, B), P(a, B)]; p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const curve = (f, n = 24) => { const v = []; for (let i = 0; i <= n; i++) v.push(new THREE.Vector3(...f(i / n))); return v; };
const tube = (pts, r, n = 24, s = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s);

/** all soft lights of the monument in one draw call; each point has its own strength */
function halos(app, list) {
  const n = list.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), s = new Float32Array(n), k = new Float32Array(n), c = new THREE.Color();
  list.forEach((h, i) => { pos.set(h.p, i * 3); c.set(h.c); col.set([c.r, c.g, c.b], i * 3); s[i] = h.s; k[i] = h.k ?? 1; });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(s, 1)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glowTex() }, uS: app?.fx?.mat.uniforms.uS || { value: 700 }, uTime: uniforms.uTime, uL: { value: 1 } },
    vertexShader: 'attribute float size,k; attribute vec3 color; varying vec3 vC; uniform float uS,uTime; void main(){ vec4 m=modelViewMatrix*vec4(position,1.0); float f=0.9+0.1*sin(uTime*2.3+position.x*3.0+position.y); vC=color*k*f; gl_PointSize=min(size*uS/max(-m.z,0.1),260.0); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform sampler2D map; uniform float uL; varying vec3 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC,t.a*0.8*uL);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; p.raycast = () => {}; p.soft = v => { m.uniforms.uL.value = v; }; p.setK = (i, v) => { if (k[i] !== v) { k[i] = v; g.attributes.k.needsUpdate = true; } }; return p;
}

function building(I, H) {
  const b = new Builder(), { x: cx, z: cz, y: dy } = DOME, at = (r, a, y, ry = 0) => xf(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, 0, a + ry);
  // ---- summit terrace
  arch.plaza(b, 14.6, 0.02, '#a79bbd', '#7d73a0', 5);
  b.add(G.cyl(15.1, 16.4, 6.5, 40), (x, y) => new THREE.Color('#4b4576').lerp(new THREE.Color('#8078a4'), clamp((y + 6) / 5)), xf(0, -7.4, 0));
  for (const r of [9.7, 6.1]) b.add(G.ring(r - 0.09, r + 0.09, 52), GOLD, xf(0, 0.13, 0));
  // ---- podium, buttresses and foundation on the ridge
  const stone = (x, y) => new THREE.Color('#474172').lerp(new THREE.Color('#8f86b2'), clamp((y + 10) / 11));
  b.add(G.cyl(12.6, 15.6, 14, 28), stone, xf(cx, -13.8, cz)); b.add(G.cyl(12.9, 12.9, 0.5, 28), IV, xf(cx, 0, cz)); b.add(G.cyl(12.1, 12.3, 1.3, 28), STN, xf(cx, 0.4, cz)); b.add(G.cyl(12.3, 12.3, 0.28, 28), GOLD, xf(cx, 1.62, cz)); b.add(G.cyl(11.2, 11.4, 1.2, 28), '#a79dc0', xf(cx, 1.8, cz)); b.add(G.cyl(11.5, 11.5, 0.3, 28), IVL, xf(cx, 2.9, cz));
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * Math.PI * 2; if (Math.cos(a) > 0.55) continue; b.add(G.slab(1.5, 11.6, 2.2), stone, at(12.7, a, -11.2)); b.add(G.slab(1.7, 0.5, 2.3), IV, at(12.6, a, 0.3)); }
  // ---- drum: a wall washed by lamp light behind a colonnade
  const wash = (x, y) => new THREE.Color('#ffc27a').lerp(new THREE.Color('#5a4684'), smooth(3.4, 9.4, y));
  b.glow(new THREE.CylinderGeometry(7.7, 7.7, 8.2, 40, 6, true).translate(0, 4.1, 0), wash, xf(cx, 3.1, cz), 0.62);
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;
    b.add(G.cyl(0.4, 0.5, 6.7, 9), IV, at(9.5, a, 3.7)); b.add(G.slab(1.25, 0.55, 1.25), IVL, at(9.5, a, 3.15)); b.add(G.cyl(0.72, 0.44, 0.5, 9), GOLD, at(9.5, a, 10.35)); b.add(G.slab(1.35, 0.3, 1.35), IVL, at(9.5, a, 10.8));
    const m = i / 20 * Math.PI * 2; if (Math.cos(m) < 0.86) { b.add(G.arch(2.3, 5.2, 0.35, 0.34), IVL, at(7.72, m, 3.15)); b.glow(G.box(1.35, 3.5, 0.1), '#ffb45e', at(7.72, m, 5.1), 1.15); b.add(G.box(1.5, 0.1, 0.16), PURP, at(7.76, m, 5.3)); b.add(G.box(0.1, 3.5, 0.16), PURP, at(7.76, m, 5.1)); } }
  // entablature, balustrade and the rail on which the dome turns
  b.add(G.cyl(10.3, 10.3, 0.75, 32), IVL, xf(cx, 11.1, cz)); b.add(G.cyl(10.45, 10.45, 0.22, 32), GOLD, xf(cx, 11.75, cz)); b.add(G.cyl(10.8, 10.4, 0.45, 32), IV, xf(cx, 11.95, cz)); b.add(G.cyl(8.9, 9.1, 1.4, 40), STN, xf(cx, 12.2, cz));
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; b.add(G.cyl(0.11, 0.15, 0.75, 4), IVL, at(10.45, a, 12.4)); } b.add(G.tor(10.45, 0.13, 4, 40).rotateX(Math.PI / 2), IVL, xf(cx, 13.2, cz));
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; b.add(G.slab(0.5, 1.15, 0.5), IV, at(10.45, a, 12.35)); b.glow(G.sph(0.24, 8, 6), PAL.lamp, at(10.45, a, 13.75), 1.9); H.push({ p: [cx + Math.sin(a) * 10.45, 13.75, cz + Math.cos(a) * 10.45], c: PAL.lamp, s: 3, k: 0.55 }); }
  // ---- portico with four columns, pediment and the golden seal
  const pz = cz + 11.1; b.add(G.slab(9, 0.35, 4.6), IVL, xf(cx, 2.85, pz - 1.6)); for (const x of [-3.5, -1.65, 1.65, 3.5]) { b.add(G.cyl(0.42, 0.52, 6.7, 10), IVL, xf(x, 3.75, pz)); b.add(G.slab(1.2, 0.5, 1.2), IV, xf(x, 3.2, pz)); b.add(G.cyl(0.74, 0.46, 0.5, 10), GOLD, xf(x, 10.35, pz)); b.add(G.slab(1.35, 0.3, 1.35), IV, xf(x, 10.8, pz)); }
  b.add(G.slab(9.2, 0.8, 4.4), IVL, xf(cx, 11.1, pz - 1.5)); b.add(G.slab(9.5, 0.22, 4.7), GOLD, xf(cx, 11.85, pz - 1.5));
  const tri = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  b.add(tri(9.8, 3, 4.4), IV, xf(cx, 12.05, pz - 3.6)); b.add(tri(8, 2.35, 0.2), '#3a4f9e', xf(cx, 12.25, pz + 0.72)); for (const s of [-1, 1]) b.add(G.box(5.85, 0.34, 4.9), GOLD, xf(s * 2.5, 13.7, pz - 1.45, 0, 0, -s * 0.55)); b.add(G.cyl(0.95, 0.95, 0.22, 20).rotateX(Math.PI / 2), GOLD, xf(cx, 13.2, pz + 0.86)); b.glow(logoGeo(1.45, 0.08), '#fff0cf', xf(cx, 13.2, pz + 1.1), 1.25);
  b.add(G.arch(4.6, 7, 0.9, 0.62), GOLD, xf(cx, 3.1, cz + 7.9)); b.glow(G.box(3.5, 5.6, 0.1), (x, y) => new THREE.Color('#ffdf9e').lerp(new THREE.Color('#ff9a4a'), clamp((y - 3) / 6)), xf(cx, 5.8, cz + 7.75), 0.95); for (const s of [-1, 1]) { b.add(G.box(1.55, 5.2, 0.16), '#6d4a4a', xf(s * 2.15, 5.6, cz + 9.1, 0, s * 0.95)); for (const y of [4, 5.7, 7.2]) b.add(G.box(1.5, 0.16, 0.22), GOLD, xf(s * 2.15, y, cz + 9.1, 0, s * 0.95)); }
  // grand steps up to the portico
  for (let i = 0; i < 10; i++) b.add(G.slab(8.6 + i * 0.12, 0.31, 0.56), i % 2 ? '#c9bed8' : '#bcb0cf', xf(cx, 2.72 - i * 0.3, cz + 13 + i * 0.55)); for (const s of [-1, 1]) { b.add(G.slab(1.1, 3.4, 1.5), IV, xf(s * 5.15, 0, cz + 13.1)); b.add(G.slab(1.3, 0.26, 1.7), GOLD, xf(s * 5.15, 3.35, cz + 13.1)); b.add(G.slab(1, 1, 4.2), STN, xf(s * 5.15, 0, cz + 15.7)); b.add(G.slab(1.2, 0.2, 4.4), IV, xf(s * 5.15, 1, cz + 15.7)); b.add(G.cyl(0.62, 0.35, 0.7, 10), GOLD, xf(s * 5.15, 3.6, cz + 13.1)); b.glow(G.rock(0.52, 5, 1), '#ffa64a', xf(s * 5.15, 4.45, cz + 13.1), 2.2); H.push({ p: [s * 5.15, 4.6, cz + 13.1], c: '#ff9c46', s: 6.5, k: 0.75 }); }
  H.push({ p: [cx, 6, cz + 9.5], c: '#ffae58', s: 14, k: 0.2 });
  // ---- two satellite towers with their own small domes, joined by an arcade
  for (const s of [-1, 1]) { const x = s * 15.4, z = -14.5, h = s < 0 ? 8.6 : 6.4; b.add(G.cyl(3, 4, 12, 14), stone, xf(x, -11.6, z)); b.add(G.cyl(3.2, 3.2, 0.35, 16), IV, xf(x, 0.3, z)); b.add(G.cyl(2.5, 2.7, h, 14), '#a197c0', xf(x, 0.6, z)); b.add(G.cyl(3, 2.6, 0.5, 16), IVL, xf(x, h + 0.4, z)); b.add(G.cyl(3.05, 3.05, 0.16, 16), GOLD, xf(x, h + 0.9, z));
    b.add(G.dome(2.75, 18, 7), (px, py) => new THREE.Color('#2d5f86').lerp(new THREE.Color('#8fcbc4'), clamp((py - h - 0.8) / 2.7)), xf(x, h + 1, z)); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(tube(curve(t => [Math.sin(a) * Math.cos(t * 1.5) * 2.78, Math.sin(t * 1.5) * 2.78, Math.cos(a) * Math.cos(t * 1.5) * 2.78], 6), 0.06, 5, 3), GOLDD, xf(x, h + 1, z)); } b.add(G.cone(0.34, 1.7, 7), GOLD, xf(x, h + 3.7, z)); b.glow(G.sph(0.2, 8, 6), PAL.lamp, xf(x, h + 5.5, z), 2); H.push({ p: [x, h + 5.5, z], c: PAL.lamp, s: 4, k: 0.6 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; for (const y of h > 7 ? [3, 6.6] : [4.2]) { b.glow(G.box(0.62, 1.4, 0.1), '#ffb45e', xf(x + Math.sin(a) * 2.6, y, z + Math.cos(a) * 2.6, 0, a), 1.35); b.add(G.box(0.86, 0.16, 0.3), GOLD, xf(x + Math.sin(a) * 2.66, y + 0.8, z + Math.cos(a) * 2.66, 0, a)); } }
    const M = new THREE.Matrix4().makeRotationY(s * -0.75); M.setPosition((x + s * -8.2) / 2 + s * 0.2, 0, (z - 17) / 2); for (let i = -1; i <= 1; i += 2) b.add(G.arch(3.2, 4.4, 0.8, 0.5), IV, M.clone().multiply(xf(i * 1.45, 0.4, 0, 0, 0))); b.add(G.slab(6.6, 0.35, 1.4), IVL, M.clone().multiply(xf(0, 4.75, 0))); b.add(G.slab(6.4, 7, 1.2), stone, M.clone().multiply(xf(0, -6.6, 0))); H.push({ p: [x, h * 0.6, z + 2.8], c: PAL.lamp, s: 6, k: 0.4 }); }
  // ---- eight lantern pillars and their garlands
  for (let i = 0; i < 8; i++) { const p = lampPos(i), ry = Math.atan2(p.x, p.z); const o = (y, dx = 0, dz = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(p.x, 0, p.z).multiply(xf(dx, y, dz)); b.add(G.slab(1.15, 0.4, 1.15), STD, o(0)); b.add(G.cyl(0.32, 0.46, 1.75, 8), IV, o(0.4)); b.add(G.cyl(0.62, 0.36, 0.3, 8), GOLD, o(2.05)); b.add(G.cyl(0.66, 0.66, 0.12, 8), GOLDD, o(2.34)); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; b.add(G.cyl(0.05, 0.05, 1.25, 3), GOLDD, o(2.42, Math.cos(a) * 0.52, Math.sin(a) * 0.52)); } b.add(G.cone(0.82, 0.62, 8), '#3f5a9c', o(3.66)); b.add(G.sph(0.13, 6, 5), GOLD, o(4.36)); }
  for (let i = 0; i < 7; i++) { if (i === 3) continue; const a = lampPos(i), c = lampPos(i + 1), pts = curve(t => { const p = a.clone().lerp(c, t); return [p.x, 3.5 - Math.sin(Math.PI * t) * 0.95, p.z]; }, 8); b.add(tube(pts, 0.025, 10, 3), '#3a3358'); for (let k = 1; k < 8; k++) { const p = a.clone().lerp(c, k / 8); b.glow(G.oct(0.1), k % 2 ? '#ffc070' : '#ffe0a8', xf(p.x, 3.4 - Math.sin(Math.PI * k / 8) * 0.95, p.z), 1.7); } }
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) < 0.3 || Math.abs(d) > 2.1) continue; b.add(G.cyl(0.09, 0.13, 0.7, 5), IVL, xf(Math.sin(a) * 14.3, 0.1, Math.cos(a) * 14.3)); } for (const s of [0.3, -2.1]) b.add(tube(curve(t => { const a = s + t * 1.8; return [Math.sin(a) * 14.3, 0.86, Math.cos(a) * 14.3]; }, 20), 0.11, 26, 5), IVL);
  // ---- the pilgrims' stairway down the ridge
  let y = 0.05, last = 99; for (let i = 0; i < 62; i++) { const z = 14.6 + i * 0.72, bend = Math.sin(clamp((z - 16) / 34) * Math.PI) * -2.2, g = Math.max(I.ground(bend, z), I.ground(bend - 1.4, z), I.ground(bend + 1.4, z)) + 0.32; y = Math.max(y - 0.52, Math.min(y, g)); if (g < -20.5) break; b.add(G.slab(4.5, 1.7, 0.78), i % 2 ? '#a99dbb' : '#9a8fae', xf(bend, y - 1.7, z)); if (last - z < -5 || last === 99) { last = z; for (const s of [-1, 1]) { b.add(G.slab(0.6, 2.4, 0.6), STN, xf(bend + s * 2.7, y - 1.9, z)); arch.lamp(b, bend + s * 2.7, y + 0.5, z, 1.5, '#ffb45e'); H.push({ p: [bend + s * 2.7, y + 2.2, z], c: PAL.lamp, s: 3.6, k: 0.6 }); } } }
  for (const [x, z, ry, s] of [[7.4, 25, -0.5, 1.15], [-9.4, 27.5, 0.6, 1.05], [-8.6, 37, 0.5, 0.95], [16.8, 15.5, -0.9, 1.1]]) arch.house(b, x, I.ground(x, z) + 0.5, z, ry, s, '#456aa8', '#e6d3cf');
  return b;
}

function dome(H) {
  const g = new THREE.Group(), r = DOME.r, A0 = Math.asin(2.15 / r), B1 = rad(82); g.position.set(DOME.x, DOME.y, DOME.z);
  const cA = new THREE.Color('#2d5f86'), cB = new THREE.Color('#7cc0bd'), cC = new THREE.Color('#d3efe0'), col = new THREE.Color();
  const skin = (x, y, z) => { const a = Math.floor(Math.asin(clamp(x / r, -1, 1)) / 0.262 + 40), b = Math.floor(Math.atan2(y, z) / 0.3142 + 40), n = Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1; const h = clamp(y / r); col.copy(cA).lerp(cB, smooth(0, 0.7, h)).lerp(cC, smooth(0.72, 1, h) * 0.55); return col.multiplyScalar(0.86 + n * 0.24); };
  const b = new Builder(); for (const s of [-1, 1]) b.add(shell(r, s * A0, s * Math.PI / 2, s > 0 ? 0.0 : Math.PI, s > 0 ? Math.PI : 0, 9, 12), skin); b.add(shell(r, -A0, A0, B1, Math.PI, 2, 7), skin);
  const P = (a, bb, R = r) => [R * Math.sin(a), R * Math.cos(a) * Math.sin(bb), R * Math.cos(a) * Math.cos(bb)];
  for (const s of [-1, 1]) { b.add(tube(curve(t => P(s * A0, t * Math.PI, r + 0.06)), 0.2, 24, 4), GOLD); for (const a of [34, 54, 73]) b.add(tube(curve(t => P(s * rad(a), t * Math.PI, r + 0.02)), 0.08, 18, 3), GOLDD); } for (const q of [36, 72, 108, 144]) for (const s of [-1, 1]) b.add(tube(curve(t => P(s * lerp(A0, Math.PI / 2 - 0.03, t), rad(q), r + 0.02), 12), 0.07, 9, 3), GOLDD);
  b.add(G.cyl(9.15, 9.15, 0.55, 36), GOLD, xf(0, -0.35, 0)); b.add(G.cyl(9.3, 9.3, 0.16, 36), IVL, xf(0, 0.2, 0)); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; b.add(G.box(0.34, 0.34, 0.26), GOLDD, xf(Math.sin(a) * 9.2, -0.08, Math.cos(a) * 9.2, 0, a)); }
  b.add(G.box(4.4, 0.34, 0.5), GOLD, xf(0, 0.3, r + 0.1)); b.add(G.box(4.3, 0.34, 0.6), GOLD, xf(...P(0, B1, r + 0.05), rad(82)));
  g.add(b.build());
  // constellations inlaid in the copper: warm by day, blue when the island is lit
  const s = new Builder(), R = rng(21), stars = []; for (const side of [-1, 1]) for (let c = 0; c < 3; c++) { const a0 = 0.45 + c * 0.32, b0 = 0.45 + c * 0.95 + R() * 0.25, pts = []; for (let k = 0; k < 5; k++) pts.push([side * clamp(a0 + Math.sin(k * 2.1 + c) * 0.17, 0.33, 1.35), b0 + k * 0.17 + Math.cos(k * 1.7 + c) * 0.07]); pts.forEach((q, k) => { const p = P(q[0], q[1], r + 0.12), sz = 0.15 + R() * 0.12; s.glow(G.oct(sz), '#ffffff', xf(...p), 1); stars.push(p); if (k) s.glow(tube([new THREE.Vector3(...P(...pts[k - 1], r + 0.1)), new THREE.Vector3(...P((pts[k - 1][0] + q[0]) / 2, (pts[k - 1][1] + q[1]) / 2, r + 0.12)), new THREE.Vector3(...P(...q, r + 0.1))], 0.035, 3, 3), '#ffffff', null, 0.55); }); }
  const cons = s.build().userData.glow; cons.material = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { rim: 0 }); g.add(cons);
  // glowing inside
  const inn = new Builder(); const warm = (x, y) => new THREE.Color('#ffb765').lerp(new THREE.Color('#3b2c78'), smooth(0.5, 8, y)); for (const q of [-1, 1]) inn._add(inn.g, shell(r - 0.12, q * A0, q * Math.PI / 2, q > 0 ? Math.PI : 0, q > 0 ? 0 : Math.PI, 7, 10), warm); inn._add(inn.g, shell(r - 0.12, A0, -A0, B1, Math.PI, 2, 6), warm); inn._add(inn.g, new THREE.CircleGeometry(r - 0.2, 32).rotateX(-Math.PI / 2), '#8a5a3c', xf(0, 0.1, 0)); for (let i = 0; i < 9; i++) { const q = rad(20 + i * 17); for (const side of [-1, 1]) inn._add(inn.g, tube(curve(t => P(side * lerp(A0, 1.5, t), q, r - 0.2), 8), 0.07, 8, 3), '#ffd592'); }
  const im = inn.build({ cast: false, receive: false, material: patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { rim: 0 }) }).userData.lit; g.add(im);
  // bi-parting shutters
  const sh = [-1, 1].map(q => { const w = new Builder(); w.add(shell(r + 0.2, q > 0 ? 0 : -A0 - 0.02, q > 0 ? A0 + 0.02 : 0, rad(2), B1, 2, 9), skin); w.add(tube(curve(t => P(0.014 * q, rad(2) + t * (B1 - rad(2)), r + 0.24)), 0.1, 14, 4), GOLD); for (const v of [20, 40, 60]) w.add(tube(curve(t => P(q * t * A0, rad(v), r + 0.24), 4), 0.08, 4, 4), GOLDD); const m = w.build(); g.add(m); return m; });
  const seam = mesh(tube(curve(t => P(0, rad(3) + t * (B1 - rad(4)), r + 0.2)), 0.07, 24, 4), glowMat('#ffc070', 1.8), { cast: false, receive: false }); g.add(seam);
  // the great brass telescope
  const sc = new THREE.Group(); sc.position.y = 1.7; g.add(sc); const yoke = new Builder(); for (const q of [-1, 1]) { yoke.add(G.slab(0.55, 3.1, 1.5), '#6b6fa8', xf(q * 1.85, -1.6, 0)); yoke.add(G.cyl(0.62, 0.62, 0.5, 14).rotateZ(Math.PI / 2), GOLD, xf(q * 1.85 + 0.25, 0, 0)); } yoke.add(G.cyl(2.6, 3, 0.5, 20), '#565a92', xf(0, -1.7, 0)); yoke.add(G.cyl(2.65, 2.65, 0.14, 20), GOLD, xf(0, -1.24, 0)); sc.add(yoke.build());
  const el = new THREE.Group(); sc.add(el); const T = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 20, 1).rotateX(Math.PI / 2); const body = new Builder(); body.add(T(1.32, 1.2, 9), '#c98b45', xf(0, 0, 1.6)); for (const [z, w, c] of [[-2.8, 1.42, '#ffd48a'], [-0.9, 1.38, '#ffd48a'], [0.9, 1.4, '#ffd48a'], [3.4, 1.45, '#ffd48a'], [6, 1.55, '#ffd48a']]) body.add(T(w, w, 0.34), c, xf(0, 0, z)); body.add(T(0.8, 0.55, 1.6), '#8a5a34', xf(0, 0, -3.8)); body.add(T(0.36, 0.42, 1.2), '#ffd48a', xf(0, 0, -5)); body.add(T(0.24, 0.24, 5.4), '#e8b267', xf(0, 1.72, 1.2)); for (const z of [-0.6, 3]) body.add(G.box(0.2, 0.6, 0.3), GOLDD, xf(0, 1.45, z)); el.add(body.build());
  const ext = new Builder(); ext.add(T(1.12, 1.12, 5.4), '#e0a458', xf(0, 0, 0)); ext.add(T(1.42, 1.18, 0.9), '#ffd48a', xf(0, 0, 2.9)); ext.add(T(1.5, 1.5, 0.22), '#fff0c8', xf(0, 0, 3.4)); ext.glow(new THREE.CircleGeometry(1.24, 24), '#8fc4ff', xf(0, 0, 3.53), 1.5); const ex = ext.build(); el.add(ex);
  return { g, cons, im, sh, seam, el, ex, sc };
}

export function landmark(I, app) {
  const g = new THREE.Group(), H = [], b = building(I, H), D = dome(H), built = b.build(); const wall = built.userData.glow.material = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { rim: 0 }); g.add(built, D.g);
  // ---- armillary sphere on the zenith: the moving jewel of the skyline
  const arm = new THREE.Group(); arm.position.set(DOME.x, DOME.y + DOME.r + 4.1, DOME.z); g.add(arm); { const s = new Builder(); s.add(G.cyl(0.35, 1.2, 1.1, 10), GOLD, xf(0, -4.3, 0)); s.add(G.cyl(0.2, 0.26, 0.6, 8), GOLDD, xf(0, -3.3, 0)); s.add(G.tor(2.8, 0.17, 5, 36), '#ffd48a', xf()); s.add(G.cyl(0.09, 0.09, 1.5, 6), GOLD, xf(0, 2.8, 0)); s.add(G.oct(0.36), IVL, xf(0, 4.5, 0)); arm.add(s.build()); }
  const rings = [[2.45, 0.13, 0.42], [2, 0.12, 1.2]].map(([r, w, tilt]) => { const p = new THREE.Group(); p.rotation.z = tilt; const s = new Builder(); s.add(G.tor(r, w, 5, 30), '#ffd48a'); for (let i = 0; i < 8; i++) s.add(G.oct(0.18), IVL, xf(Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r, 0)); const m = s.build(); p.add(m); arm.add(p); return m; });
  const core = crystal('#ffb655', { size: 1.25 }); arm.add(core);
  // ---- lanterns
  const N0 = H.length; for (let i = 0; i < 8; i++) { const p = lampPos(i); H.push({ p: [p.x, p.y, p.z], c: LAMP_COL[LAMP_ORDER[i]], s: 5.6, k: 0 }); } const HD = H.push({ p: [DOME.x, DOME.y + 3, DOME.z], c: '#ffb45e', s: 26, k: 0 }) - 1;
  const halo = halos(app, H); g.add(halo); const glass = new THREE.InstancedMesh(G.cyl(0.4, 0.34, 1.1, 8), glowMat('#ffffff', 1), 8), m4 = new THREE.Matrix4(), c = new THREE.Color(), dark = new THREE.Color('#2c2f5c'); for (let i = 0; i < 8; i++) { const p = lampPos(i); glass.setMatrixAt(i, m4.makeTranslation(p.x, 2.46, p.z)); glass.setColorAt(i, dark); } glass.frustumCulled = false; g.add(glass);
  const light = new THREE.PointLight('#ffae62', 105, 34, 1.7); light.position.set(0, 6.2, -3.4); g.add(light);
  const comet = makeComet(app); g.add(comet.group);
  const L = {
    group: g, D, arm, core, light, comet, glass, lamps: null, open: 0, wantOpen: 0, yaw: 0, wantYaw: 0, elev: 0.16, wantElev: 0.16, ext: 0, wantExt: 0, rate: 1, aurora: null, lit: 0, dim: 1, _dim: 1,
    /** world position of the front lens */
    lens() { return D.ex.localToWorld(new THREE.Vector3(0, 0, 3.5)); },
    setLit(k) { L.lit = k; core.setColor(k > 0 ? PAL.sys : '#ffb655'); },
    update(dt, t, active) {
      L.open = damp(L.open, L.wantOpen, 2.6 * L.rate, dt); L.yaw = damp(L.yaw, L.wantYaw, 1.1 * L.rate, dt); L.elev = damp(L.elev, L.wantElev, 1.3 * L.rate, dt); L.ext = damp(L.ext, L.wantExt, 1.2 * L.rate, dt);
      D.g.rotation.y = L.yaw; D.sh[0].position.x = -L.open * 2.2; D.sh[1].position.x = L.open * 2.2; D.el.rotation.x = -L.elev; D.ex.position.z = 3.1 + L.ext * 5.6; D.sc.visible = D.im.visible = L.open > 0.02; D.seam.visible = L.open < 0.03; D.im.material.color.setScalar(0.25 + 0.75 * L.open);
      halo.soft(app?.quality === 'low' ? 0.5 : 1); /* without the lens nothing tames a sum of lights */ halo.setK(HD, L.open * 0.5); L._dim = damp(L._dim, L.dim, 1.8, dt); wall.color.setScalar(L._dim); light.intensity = 105 * L._dim;
      arm.children[0].rotation.y = Math.sin(t * 0.13) * 0.5; rings[0].rotation.y = 0.9 + Math.sin(t * 0.27) * 0.9; rings[1].rotation.x = -t * 0.5; core.rotation.y = t * 0.6; core.setGlow(1 + 0.25 * Math.sin(t * 1.7) + 0.4 * L.lit);
      const night = uniforms.uNight.value; c.set(L.lit ? '#79a8ff' : '#ffc98a').multiplyScalar(0.55 + 1.5 * night * (0.6 + 0.4 * L.lit) + 0.2 * Math.sin(t * 1.3)); D.cons.material.color.copy(c);
      const st = app?.progress?.stars || {}; for (let i = 0; i < 8; i++) { const k = L.lamps ? L.lamps[i] : st[LAMP_ORDER[i]] ? 1 : 0; if (Math.abs((L['_k' + i] ?? -1) - k) > 0.002) { L['_k' + i] = k; c.copy(lum(LAMP_COL[LAMP_ORDER[i]], 1.9)); glass.setColorAt(i, new THREE.Color().copy(dark).lerp(c, k)); glass.instanceColor.needsUpdate = true; halo.setK(N0 + i, 0.9 * k); } }
      // the night keeps a memory of the finale: a faint aurora and the comet stay in the sky once the chapter is done
      const done = st.observatoire && night > 0.6, wa = L.aurora ?? (done && !active ? 0.35 : 0), u = uniforms.uAurora; if (u.value !== wa) { u.value = damp(u.value, wa, 0.55, dt); if (Math.abs(u.value - wa) < 0.004) u.value = wa; }
      if (!active && comet.state.free) { comet.state.k = damp(comet.state.k, done ? 0.75 : 0, 0.8, dt); if (done) Object.assign(comet.state, { az: -0.62, el: 0.42 }); }
      comet.update(dt, t);
    },
    /** back to the sleeping monument (the game calls landmark.setLit by itself) */
    rest() { L.wantOpen = 0; L.wantYaw = 0; L.wantElev = 0.16; L.wantExt = 0; L.rate = 1; L.dim = 1; L.aurora = null; L.lamps = null; comet.state.free = true; },
  };
  return L;
}
