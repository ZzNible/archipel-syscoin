// The circular console of the summit: a star map in a brass ring, with one small instrument per island.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, lum, glow, canvasTex, logoTex, rng } from '../core/kit.js';
import { patch, uniforms } from '../core/env.js';
import { damp } from '../core/noise.js';

export const CZ = 4.6, RING = 4.25;
const GOLD = '#dba65a', GOLDL = '#ffd48a', GOLDD = '#a9743f', IV = '#d9cfe4', ST = '#7b729f', STD = '#544d7e';
/** one instrument per island, clockwise from the front left; the two that a simple payment does not need are at the sides */
export const TOOLS = [
  { k: 'pali', c: PAL.pali }, { k: 'genesis', c: PAL.zk }, { k: 'forge', c: PAL.btc }, { k: 'jumeaux', c: PAL.nevm }, { k: 'fourches', c: '#6ea2ff' }, { k: 'ancre', c: '#ffbf70' }, { k: 'phares', c: PAL.lock },
];

const ringSlab = (r0, r1, h, n = 56) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); const p = new THREE.Path(); p.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(p); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: n }).rotateX(-Math.PI / 2); };

const MAKE = {
  pali(b) { b.glow(G.tor(0.36, 0.1, 6, 20), '#ff7f9c', xf(0, 1.28, 0), 0.75); b.add(G.cyl(0.085, 0.085, 1, 8), '#ffd0dc', xf(0, 0, 0)); b.add(G.box(0.34, 0.12, 0.12), '#ffd0dc', xf(0.2, 0.12, 0)); b.add(G.box(0.24, 0.12, 0.12), '#ffd0dc', xf(0.16, 0.36, 0)); b.add(G.cyl(0.15, 0.15, 0.1, 8), GOLDL, xf(0, 0.9, 0)); b.glow(G.oct(0.19), PAL.pali, xf(0, 1.28, 0), 2); },
  forge(b) { b.add(G.slab(0.66, 0.2, 0.46), '#4a4570', xf(0, 0, 0)); b.add(G.slab(0.36, 0.3, 0.3), '#6d6896', xf(0, 0.18, 0)); b.add(G.slab(0.92, 0.24, 0.42), '#a5a0ca', xf(0, 0.46, 0)); b.add(G.cone(0.19, 0.46, 7), '#a5a0ca', xf(-0.44, 0.58, 0, 0, 0, Math.PI / 2)); b.glow(G.box(0.44, 0.12, 0.24), PAL.btc, xf(0.05, 0.76, 0), 2.1); b.add(G.cyl(0.05, 0.05, 0.95, 6), '#8a5a44', xf(0.62, 0.86, 0, 0, 0, 0.85)); b.add(G.box(0.3, 0.52, 0.3), GOLD, xf(0.02, 1.4, 0, 0, 0, 0.85)); },
  jumeaux(b) { for (const [s, c, l] of [[-1, '#3f6dff', PAL.sysLight], [1, '#9a6bff', PAL.nevmLight]]) { b.add(G.cyl(0.21, 0.25, 1.25, s < 0 ? 10 : 6), c, xf(s * 0.32, 0, 0)); b.add(G.cyl(0.27, 0.23, 0.12, s < 0 ? 10 : 6), GOLDL, xf(s * 0.32, 1.22, 0)); b.add(G.cone(0.2, 0.34, s < 0 ? 10 : 6), c, xf(s * 0.32, 1.33, 0)); for (const y of [0.35, 0.68, 1]) b.glow(G.box(0.1, 0.13, 0.06), l, xf(s * 0.32, y, 0.23), 1.7); } for (const y of [0.42, 0.72, 1.02]) b.glow(G.cyl(0.022, 0.022, 0.3, 4), '#ffffff', xf(0.15, y, 0, 0, 0, Math.PI / 2), 1.6); },
  fourches(b) { b.add(G.cyl(0.06, 0.1, 1.35, 8), GOLD, xf(0, 0, 0)); b.add(G.sph(0.12, 8, 6), GOLDL, xf(0, 1.4, 0)); b.add(G.box(1.24, 0.07, 0.09), GOLDL, xf(0, 1.24, 0, 0, 0, 0.17)); for (const s of [-1, 1]) { const y = 1.24 + s * 0.1; for (const d of [-0.13, 0.13]) b.add(G.cyl(0.013, 0.013, 0.5, 3), GOLDD, xf(s * 0.58, y - 0.5, 0, 0, 0, d * 1.4)); b.add(G.cyl(0.26, 0.17, 0.09, 12), GOLD, xf(s * 0.58, y - 0.56, 0)); } b.glow(G.box(0.17, 0.17, 0.17), '#6ea2ff', xf(-0.58, 0.77, 0), 1.6); b.glow(G.box(0.17, 0.17, 0.17), '#6ea2ff', xf(0.52, 0.97, 0), 1.6); b.glow(G.box(0.17, 0.17, 0.17), '#6ea2ff', xf(0.66, 0.97, 0.02), 1.6); b.glow(G.box(0.17, 0.17, 0.17), '#6ea2ff', xf(-0.58, 0.77, 0), 1.6); },
  phares(b) { for (let i = 0; i < 4; i++) b.add(G.cyl(0.27 - i * 0.03, 0.3 - i * 0.03, 0.26, 10), i % 2 ? '#c8544f' : '#f3e6e0', xf(0, i * 0.26, 0)); b.add(G.cyl(0.29, 0.24, 0.08, 10), GOLD, xf(0, 1.04, 0)); b.glow(G.cyl(0.13, 0.13, 0.24, 8), PAL.lock, xf(0, 1.12, 0), 2.3); b.add(G.cone(0.23, 0.26, 10), '#4a4aa0', xf(0, 1.36, 0)); for (const s of [-1, 1]) b.glow(G.cone(0.1, 0.62, 6), PAL.lock, xf(s * 0.8, 1.24, 0, 0, 0, s * Math.PI / 2), 0.55); },
  genesis(b) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(G.cone(0.13, 0.75, 4), '#1f8f7c', xf(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)); } b.glow(new THREE.OctahedronGeometry(0.3, 0).scale(0.85, 1.75, 0.85), PAL.zk, xf(0, 0.78, 0), 1.15); b.add(G.tor(0.5, 0.03, 5, 24).rotateX(Math.PI / 2), GOLDL, xf(0, 0.86, 0, 0.25)); },
  ancre(b) { b.add(G.cyl(0.075, 0.075, 1.15, 8), '#ffb867', xf(0, 0.12, 0)); b.add(G.tor(0.16, 0.05, 6, 14), '#ffd9a0', xf(0, 1.4, 0)); b.add(G.box(0.62, 0.09, 0.09), '#ffd9a0', xf(0, 1.02, 0)); b.add(new THREE.TorusGeometry(0.44, 0.08, 6, 16, Math.PI).rotateZ(Math.PI), '#ffb867', xf(0, 0.58, 0)); for (const s of [-1, 1]) b.add(G.cone(0.15, 0.3, 4), '#ffb867', xf(s * 0.45, 0.56, 0)); b.glow(G.oct(0.11), '#ffb867', xf(0, 1.02, 0.1), 1.8); },
};

/** star map drawn once in a canvas: circles, graduations and the lines that lead to the seven instruments */
function starMap() {
  return canvasTex(1024, 1024, (x, w) => {
    const c = w / 2, R = rng(12), g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#2f48b4'); g.addColorStop(0.5, '#182668'); g.addColorStop(1, '#0c1238'); x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    x.strokeStyle = '#ffd48a'; for (const [r, l, a] of [[0.97, 5, 1], [0.9, 2, 0.8], [0.62, 2, 0.6], [0.3, 3, 0.9]]) { x.globalAlpha = a; x.lineWidth = l; x.beginPath(); x.arc(c, c, c * r, 0, 7); x.stroke(); } x.globalAlpha = 0.85; x.lineWidth = 2; for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, r1 = i % 15 ? 0.93 : 0.9; x.beginPath(); x.moveTo(c + Math.cos(a) * c * r1, c + Math.sin(a) * c * r1); x.lineTo(c + Math.cos(a) * c * 0.965, c + Math.sin(a) * c * 0.965); x.stroke(); }
    x.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.3, c + Math.sin(a) * c * 0.3); x.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); x.stroke(); }
    x.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { x.globalAlpha = 0.3 + R() * 0.7; const a = R() * 6.3, r = Math.sqrt(R()) * 0.88 * c; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 0.8 + R() * R() * 3.4, 0, 7); x.fill(); }
    x.globalAlpha = 0.9; x.strokeStyle = '#a9c6ff'; x.lineWidth = 2.5; for (let k = 0; k < 6; k++) { let a = k * 1.05 + 0.3, r = 0.42 + R() * 0.14; x.beginPath(); const P = []; for (let i = 0; i < 5; i++) { const px = c + Math.cos(a) * c * r, py = c + Math.sin(a) * c * r; P.push([px, py]); if (i) x.lineTo(px, py); else x.moveTo(px, py); a += 0.08 + R() * 0.16; r += (R() - 0.4) * 0.2; } x.stroke(); for (const p of P) { x.beginPath(); x.arc(p[0], p[1], 6, 0, 7); x.fill(); } }
  });
}

/** the largest parts of a group that hold no lamp: a pass that sees one lamp less would rebuild every material, and the picture would freeze */
export function unlit(o, out = []) { let lamp = false; o.traverse(c => { if (c.isLight) lamp = true; }); if (!lamp) out.push(o); else if (!o.isLight) o.children.forEach(c => unlit(c, out)); return out; }
/** leaves some objects out of the sea reflection; the returned function brings them back */
export function noMirror(ctx, list) { const M = ctx.app.noMirror; if (!M) return () => {}; M.push(...list); return () => list.splice(0).forEach(o => { const i = M.lastIndexOf(o); if (i >= 0) M.splice(i, 1); }); }
/** seen from the plaza, the water never shows this island: it is left out of the reflection while the camera is closer than ctx.quiet.at metres */
function quietSea(ctx) {
  const I = ctx.isle, c = ctx.app.camera; if (!I?.group || !c) return; ctx.quiet = { at: 30 }; let back = null;
  ctx.on(() => { const v = Math.hypot(c.position.x - I.pos.x, c.position.z - I.pos.z) < ctx.quiet.at; if (v && !back) back = noMirror(ctx, unlit(I.group)); else if (!v && back) { back(); back = null; } }); ctx.offs.push(() => back?.());
}

export function makeConsole(ctx, { bare = false } = {}) {
  quietSea(ctx);
  const g = new THREE.Group(); g.position.set(0, 0, CZ); ctx.add(g); const b = new Builder();
  b.add(ringSlab(3.35, 5.15, 0.24), STD, xf(0, 0.12, 0)); b.add(ringSlab(3.6, 4.9, 0.52), ST, xf(0, 0.34, 0)); b.add(ringSlab(3.42, 5.08, 0.14), IV, xf(0, 0.84, 0)); b.add(ringSlab(3.38, 3.5, 0.2), GOLD, xf(0, 0.84, 0)); b.add(ringSlab(5, 5.13, 0.2), GOLD, xf(0, 0.84, 0));
  for (let i = 0; i < 42; i++) { const a = i / 42 * Math.PI * 2; b.add(G.slab(0.12, 0.5, 0.12), i % 6 ? GOLDD : GOLD, xf(Math.sin(a) * 4.92, 0.34, Math.cos(a) * 4.92, 0, a)); }
  g.add(b.build());
  const map = mesh(new THREE.CircleGeometry(3.4, 64).rotateX(-Math.PI / 2), patch(new THREE.MeshBasicMaterial({ map: starMap() }), { rim: 0 }), { cast: false, receive: false, pos: [0, 0.26, 0] }); map.material.color.setScalar(0.85); g.add(map);
  const pool = glow(PAL.sys, 9, 0.22); pool.position.y = 0.9; g.add(pool);
  const tools = {}; if (!bare) TOOLS.forEach((T, i) => {
    const a = (i - 3) / 7 * Math.PI * 2 + Math.PI, o = new THREE.Group(); o.position.set(-Math.sin(a) * RING, 0.98, Math.cos(a) * RING); g.add(o); const s = new Builder(); s.add(G.cyl(0.6, 0.68, 0.14, 18), STD, xf()); s.add(G.cyl(0.54, 0.56, 0.1, 18), GOLD, xf(0, 0.13, 0)); o.add(s.build());
    const ring = mesh(G.ring(0.6, 0.72, 40), glowMat(T.c, 1.3), { cast: false, receive: false, pos: [0, 0.16, 0] }); o.add(ring); const fig = new THREE.Group(), f = new Builder(); MAKE[T.k](f); fig.add(f.build()); fig.position.y = 0.24; o.add(fig); const h = glow(T.c, 2.9, 0.3); h.position.y = 0.95; o.add(h); const spot = new THREE.Object3D(); spot.position.y = 0.85; o.add(spot);
    const t = { ...T, o, fig, ring, halo: h, spot, on: 0.5, want: 0.5, hot: 0, fold: 0, gone: 0, angle: a }; t.set = k => { t.want = k; }; tools[T.k] = t;
  });
  const C = { g, map, pool, tools, away: 0 }; // away = 1: every instrument folds into the ring, only the coloured rings stay ; tool.fold = 1: the same for one of them
  ctx.on((dt, t) => { map.rotation.y = t * 0.03; Object.values(tools).forEach((T, i) => { T.on = damp(T.on, T.want, 5, dt); T.hot = damp(T.hot, 0, 1.6, dt); const gone = T.gone = damp(T.gone, Math.max(C.away, T.fold), T.fold || C.away ? 3.2 : 5.5, dt); const v = T.on + T.hot; T.ring.material.color.copy(lum(T.c, 0.25 + 1.7 * v)); T.halo.material.opacity = 0.05 + 0.42 * v; T.fig.position.y = 0.24 + Math.sin(t * 1.4 + i) * 0.035 + T.hot * 0.35; T.fig.rotation.y = Math.sin(t * 0.6 + i * 1.7) * 0.28 + T.hot * 6; const s = 0.86 + 0.16 * T.on + T.hot * 0.12; T.fig.scale.setScalar(s * Math.max(0.001, 1 - gone)); T.fig.visible = gone < 0.98; T.halo.material.opacity *= 1 - gone * 0.6; }); });
  return C;
}

/** a digital coin: a disc of light with the Syscoin mark */
export function coin(r = 0.6) {
  const g = new THREE.Group(), b = new Builder(); b.add(new THREE.CylinderGeometry(r, r, 0.16, 28).rotateX(Math.PI / 2), '#3d78ff'); b.add(G.tor(r, 0.055, 6, 32), '#cfe0ff', xf(0, 0, 0)); b.add(G.tor(r * 0.8, 0.02, 4, 28), '#9fc0ff', xf(0, 0, 0.09)); const m = b.build({ receive: false, material: newMat('#ffffff', { emissive: '#1f4fd8', ei: 0.7, rim: 0.4 }) }); m.userData.lit.material.vertexColors = true; g.add(m);
  const l = new THREE.MeshBasicMaterial({ map: logoTex(), transparent: true, depthWrite: false }); l.color.copy(lum('#ffffff', 1.35)); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.15, r * 1.15), patch(l, { rim: 0 })); p.position.z = s * 0.1; if (s < 0) p.rotation.y = Math.PI; g.add(p); } const h = glow(PAL.sys, r * 5, 0.5); g.add(h); g.halo = h; return g;
}

/** the payment of the story: a small plaque of blue glass that reads 80 SYS on both faces */
export function payment() {
  const g = new THREE.Group(); g.add(mesh(G.rbox(0.92, 0.7, 0.26, 0.09, 2), newMat(PAL.sys, { rough: 0.7, metal: 0, emissive: PAL.sys, ei: 0.5, rim: 0.4, flat: false }), { receive: false })); const b = new Builder(); for (const s of [-1, 1]) { b.add(G.box(1, 0.05, 0.3), '#86a6f5', xf(0, s * 0.36, 0)); b.add(G.box(0.05, 0.76, 0.3), '#86a6f5', xf(s * 0.48, 0, 0)); } g.add(b.build({ receive: false }));
  const tx = canvasTex(256, 192, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '800 118px Unbounded, Syne, system-ui, sans-serif'; x.fillText('80', w / 2, h * 0.42); x.font = '700 44px Unbounded, Syne, system-ui, sans-serif'; x.fillText('SYS', w / 2, h * 0.84); }), m = patch(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), { rim: 0 }); m.color.copy(lum('#ffffff', 1.2)); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.63), m); p.position.z = s * 0.145; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  g.halo = glow(PAL.sys, 2.6, 0.32); g.add(g.halo); g.scale.setScalar(1.15); return g;
}

/** a bubble of golden light, bright on its edge, with slow meridians */
export function shield(r) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime, c: { value: lum(PAL.lock, 1.25) } }, vertexShader: 'varying vec3 vN,vV,vP; void main(){ vP=normalize(position); vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.0); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float uTime; uniform vec3 c; varying vec3 vN,vV,vP; void main(){ float f=pow(max(1.0-abs(dot(normalize(vN),normalize(vV))),0.0),2.6); float a=atan(vP.z,vP.x)*6.0/3.14159+uTime*0.5; float g=smoothstep(0.93,1.0,abs(fract(a)*2.0-1.0))+smoothstep(0.93,1.0,abs(fract(vP.y*4.0)*2.0-1.0)); gl_FragColor=vec4(c*(f*1.1+g*0.22+0.03),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  return new THREE.Mesh(new THREE.SphereGeometry(r, 40, 26), m);
}

/** the brass wheel of the dome */
export function wheel() {
  const g = new THREE.Group(), st = new Builder(); st.add(G.cyl(0.9, 1.15, 0.35, 18), STD, xf()); st.add(G.cyl(0.72, 0.84, 0.2, 18), GOLD, xf(0, 0.33, 0)); st.add(G.cyl(0.26, 0.42, 1.7, 10), IV, xf(0, 0.5, -0.18)); st.add(G.sph(0.42, 12, 9), GOLD, xf(0, 2.2, -0.2)); g.add(st.build());
  const w = new THREE.Group(); w.position.set(0, 2.2, 0.22); g.add(w); const b = new Builder(); b.add(G.tor(1.05, 0.12, 8, 36), GOLD); b.add(G.tor(0.72, 0.05, 6, 30), GOLDL); b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 16).rotateX(Math.PI / 2), GOLDL); for (let i = 0; i < 8; i++) { const M = new THREE.Matrix4().makeRotationZ(i / 8 * Math.PI * 2); b.add(G.cyl(0.05, 0.06, 1.2, 6), GOLDD, M.clone().multiply(xf(0, 0.1, 0))); b.add(G.cyl(0.1, 0.07, 0.36, 7), '#8d5a3a', M.clone().multiply(xf(0, 1.16, 0))); b.add(G.sph(0.1, 7, 5), GOLDL, M.clone().multiply(xf(0, 1.56, 0))); } b.glow(G.cyl(0.13, 0.13, 0.34, 12).translate(0, -0.17, 0).rotateX(Math.PI / 2), PAL.lamp, xf(), 2.4); w.add(b.build()); const h = glow(PAL.lamp, 4.6, 0.4); h.position.set(0, 2.2, 0.5); g.add(h); g.w = w; g.halo = h; return g;
}

/** the eyepiece: light of the great telescope brought down to the plaza by a brass pipe */
export function eyepiece() {
  const g = new THREE.Group(), b = new Builder(); b.add(G.cyl(0.9, 1.15, 0.35, 18), STD, xf()); b.add(G.cyl(0.72, 0.84, 0.2, 18), GOLD, xf(0, 0.33, 0)); b.add(G.cyl(0.3, 0.4, 1.1, 12), IV, xf(0, 0.5, 0)); b.add(G.cyl(0.44, 0.44, 0.14, 14), GOLD, xf(0, 1.55, 0)); const M = xf(0, 2.05, 0, 1.12); const at = m => M.clone().multiply(m);
  b.add(G.cyl(0.42, 0.42, 1.5, 16), '#e8a860', at(xf(0, -0.75, 0))); for (const y of [-0.75, -0.1, 0.5]) b.add(G.cyl(0.5, 0.5, 0.16, 16), GOLDL, at(xf(0, y, 0))); b.add(G.cyl(0.6, 0.46, 0.3, 18), '#4a3a5c', at(xf(0, 0.74, 0))); b.glow(new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), '#8fc4ff', at(xf(0, 1.05, 0)), 1.15); b.add(G.sph(0.4, 12, 8), GOLD, at(xf(0, -0.95, 0))); for (const y of [0.72, 1.5]) b.glow(G.tor(0.33 + (y > 1 ? 0.13 : 0.02), 0.03, 5, 22).rotateX(Math.PI / 2), '#ffb765', xf(0, y, 0), 1.1); g.add(b.build()); const h = glow('#9ec8ff', 3.4, 0.3); h.position.set(0, 2.45, 1.05); g.add(h); g.halo = h; const e = new THREE.Object3D(); e.position.set(0, 2.35, 0.7); g.add(e); g.eye = e; return g;
}
