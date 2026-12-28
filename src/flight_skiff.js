// "La Luciole": the flying skiff. A small clinker boat of varnished oak, a canvas sail on a gaff, two blades of forged steel that carry it in the air,
// and at the bow, in a lantern of brass and glass, the golden pearl: our payment, the thread of the whole story and the only golden thing at sea.
// Its pieces are built in flight_hull.js; here they move: the sail fills, the ropes hang and tighten, the lantern opens, the wake spreads.
import { THREE, G, Builder, xf, glow, lum, canvasTex, logoTex, mesh, rng } from './core/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { patch, uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { matter, MATTER_GLSL } from './core/matter.js';
import { clamp, damp, lerp, smooth } from './core/noise.js';
import { track } from './core/lamps.js';
import { sitter, later } from './core/people.js';
import { coarse } from './core/far.js';
import { current } from './core/quality.js';
import { birdGeo, flyMat } from './life_shapes.js';
import { V3, C, TAU, span, fine, N, Form, boatMat, hullGeo, skin, BEND, DRY, MAST, HORSE, BOW, FLOOR, Z0, BRASS, OAK, ROPE } from './flight_hull.js';
import { ribsGeo, silkGeo, silkMat, TIP } from './flight_wings.js';

// ---------- what the player can choose at the boatyard ----------
/** paint: [the lower planks, the line, the two upper planks, 1 if those are bare wood under varnish] */
export const HULLS = { bois: ['#a9713b', '#c9a052', '#7d4524', 1], ivoire: ['#a5703c', '#c9a052', '#e2d8c2', 0], corail: ['#a5703c', '#c9a052', '#b9604c', 0], menthe: ['#a5703c', '#c9a052', '#7fa08a', 0], nuit: ['#8a5a30', '#c9a052', '#24375c', 0], glycine: ['#a5703c', '#c9a052', '#8d86a3', 0] };
/** the wake: a thin line of foam, and what flies out of it. n: how much of it */
export const TRAILS = { lueurs: { kind: 0, c: ['#ffffff', '#eef8fb'], add: 0, grav: -1.6, size: 0.09, n: 0.45, k: 1 }, bulles: { kind: 2, c: ['#e4f5fb', '#ffffff', '#cfeef0'], grav: 0.6, size: 0.3, n: 0.5, k: 1 }, feuilles: { kind: 5, c: ['#a9c487', '#c7d9a4', '#8fb08a'], add: 0, grav: -0.8, size: 0.27, spin: 3, n: 0.45, k: 1 }, petales: { kind: 3, c: ['#f8d5d2', '#ffffff', '#f1b9b6'], add: 0, grav: -0.7, size: 0.26, spin: 3, n: 0.5, k: 1 }, papier: { kind: 7, c: ['#ffffff', '#dcecf6', '#f3ead9'], add: 0, grav: -1, size: 0.19, spin: 6, n: 0.45, k: 1 }, etoiles: { kind: 1, c: ['#ffffff', '#dbe8ff'], size: 0.27, spin: 2, n: 0.45 } };

// ---------- the sail ----------
/** a gaff sail. y0, y1: the foot and the throat, on the mast ; w, head: how long the boom and the gaff ; up: how much higher the peak stands ; H: from the boom to the peak */
const SAIL = { y0: 1.9, y1: 3.72, w: 1.95, head: 1.22, up: 0.86, H: 2.72 }, chord = s => lerp(SAIL.w, SAIL.head, s) + 0.05 * Math.sin(Math.PI * s), lift = s => SAIL.up * Math.pow(s, 1.35);
const luff = (() => { const L = MAST.getPoints(60); return (y, o) => { let i = 0; while (i < 59 && L[i + 1].y < y) i++; return o.copy(L[i]).lerp(L[i + 1], clamp((y - L[i].y) / (L[i + 1].y - L[i].y))); }; })();
/** sail drawings, dyed in the cloth: natural canvas, one soft colour, one motif, a lot of air. w wide, h high, the head at the top, the mast on the left */
const cloth0 = (x, w, h, foot = '#e9dfcb') => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4efe3'); g.addColorStop(0.55, '#f0e9da'); g.addColorStop(1, foot); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const dot = (x, X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
const star = (x, X, Y, r) => { x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * r, Y + Math.sin(a) * r); x.quadraticCurveTo(X, Y, X + Math.cos(b) * r, Y + Math.sin(b) * r); } x.fill(); };
/** the stamp of the boat: a firefly seen from above, its wing cases open, cut in one block of wood and printed in indigo. About 200 wide */
function firefly(x) {
  const ink = '#46628c'; x.fillStyle = x.strokeStyle = ink; x.lineCap = x.lineJoin = 'round'; const both = f => { for (const s of [1, -1]) { x.save(); x.scale(s, 1); f(); x.restore(); } };
  both(() => { x.beginPath(); x.moveTo(8, -26); x.bezierCurveTo(40, -62, 92, -60, 96, -30); x.bezierCurveTo(98, -8, 58, 8, 12, -8); x.closePath(); x.fill(); x.lineWidth = 5; x.beginPath(); x.moveTo(12, -2); x.bezierCurveTo(44, 18, 78, 20, 80, 40); x.bezierCurveTo(76, 58, 34, 44, 13, 14); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(7, -52); x.quadraticCurveTo(12, -78, 34, -84); x.stroke(); });
  x.beginPath(); x.ellipse(0, -44, 13, 12, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, -4, 11, 30, 0, 0, 7); x.fill(); x.fillStyle = '#b98a34'; x.beginPath(); x.ellipse(0, 40, 13, 17, 0, 0, 7); x.fill(); x.strokeStyle = '#b98a34'; x.lineWidth = 4.5; for (let i = -2; i <= 2; i++) { const a = i * 0.42; x.beginPath(); x.moveTo(Math.sin(a) * 27, 40 + Math.cos(a) * 27); x.lineTo(Math.sin(a) * 40, 40 + Math.cos(a) * 40); x.stroke(); }
  x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(238,229,210,.85)'; x.lineWidth = 2.4; both(() => { for (const k of [0.35, 0.7]) { x.beginPath(); x.moveTo(12, -20); x.quadraticCurveTo(52, -44 + k * 34, 90 - k * 12, -44 + k * 40); x.stroke(); } }); x.globalCompositeOperation = 'source-over';
}
export const SAILS = {
  luciole(x, w, h = w) { cloth0(x, w, h); x.save(); x.translate(w * 0.40, h * 0.50); x.scale(w / 400, w / 400); firefly(x); x.restore(); },
  raies(x, w, h = w) { cloth0(x, w, h); x.fillStyle = '#9cc3dd'; for (let i = 0, y = h; i < 7; i++) { const t = h * (0.062 - i * 0.0075); y -= t; x.globalAlpha = 0.95 - i * 0.09; x.fillRect(0, y, w, t); y -= h * 0.036; } x.globalAlpha = 1; },
  spirale(x, w, h = w) { cloth0(x, w, h, '#eaf1fb'); const s = Math.round(w * 0.4), c = document.createElement('canvas'); c.width = c.height = s; const y = c.getContext('2d'); y.drawImage(logoTex().image, 0, 0, s, s); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#5b8be0'; y.fillRect(0, 0, s, s); x.drawImage(c, w * 0.16, h * 0.42 - s / 2); },
  vagues(x, w, h = w) { cloth0(x, w, h); [['#d3ecef', 0.44], ['#abd8e0', 0.31], ['#7fbfcf', 0.19], ['#5aa6bf', 0.08]].forEach(([c, k], i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let X = 0; X <= w; X += 6) x.lineTo(X, h * (1 - k) - Math.sin(X / w * 7 + i * 1.9) * h * 0.022); x.lineTo(w, h); x.fill(); }); },
  soleil(x, w, h = w) { cloth0(x, w, h, '#fdf3ea'); const r = w * 0.36, g = x.createLinearGradient(0, h * 0.75 - r, 0, h * 0.75 + r); g.addColorStop(0, '#ffd2b4'); g.addColorStop(1, '#f39f8c'); x.fillStyle = g; dot(x, w * 0.46, h * 0.75, r); },
  fleurs(x, w, h = w) { cloth0(x, w, h); const R = rng(12); for (let i = 0; i < 17; i++) { const k = i / 17, X = w * (0.12 + R() * 0.8), Y = h * (0.98 - k * k * 0.62 - R() * 0.06), r = w * (0.062 - k * 0.022); x.save(); x.translate(X, Y); x.rotate(R() * 6); if (i % 3 === 2) { x.fillStyle = '#b7cd9b'; x.beginPath(); x.ellipse(0, 0, r * 0.36, r, 0, 0, 7); x.fill(); } else { x.fillStyle = i % 2 ? '#f6c5c1' : '#f0a9a6'; for (let p = 0; p < 5; p++) { x.rotate(TAU / 5); x.beginPath(); x.ellipse(0, -r * 0.6, r * 0.36, r * 0.52, 0, 0, 7); x.fill(); } x.fillStyle = '#fff8ef'; dot(x, 0, 0, r * 0.2); } x.restore(); } },
  empreinte(x, w, h = w) { cloth0(x, w, h); x.strokeStyle = '#9db0cd'; x.lineWidth = w * 0.013; x.lineCap = 'round'; for (let i = 0; i < 11; i++) { const r = w * (0.05 + i * 0.043), a = i * 1.7; x.setLineDash([r * 2.6, r * 0.34]); x.lineDashOffset = a * r; x.beginPath(); x.ellipse(w * 0.45, h * 0.66, r * 0.82, r, -0.25, 0, TAU); x.stroke(); } x.setLineDash([]); },
  etoiles(x, w, h = w) { cloth0(x, w, h); const g = x.createLinearGradient(0, h, 0, h * 0.2); g.addColorStop(0, '#27457f'); g.addColorStop(0.5, 'rgba(74,113,172,.86)'); g.addColorStop(1, 'rgba(160,190,226,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const R = rng(33); x.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const k = Math.sqrt(R()), X = w * (0.05 + R() * 0.9), Y = h * (0.42 + k * 0.55); x.globalAlpha = 0.55 + R() * 0.45; if (i % 4) dot(x, X, Y, w * (0.004 + R() * 0.004)); else star(x, X, Y, w * (0.03 + R() * 0.02)); } x.globalAlpha = 1; },
};

/** the drawing, then what a sailmaker adds: narrow cloths sewn side by side with two rows of stitches, bands for the reefs, leather and patches in the corners, brass eyelets ; and what years add: folds, salt, a little tan */
const sailTex = id => { const k = fine(), W = k >= 1 ? 768 : k > 0.6 ? 576 : 384; return canvasTex(W, Math.round(W * SAIL.H / SAIL.w), (x, w, h) => {
  x.save(); (SAILS[id] || SAILS.luciole)(x, w, h); x.restore(); const m = w / SAIL.w, R = rng(77), at = (s, c) => [c * chord(s) * m, h - ((SAIL.y1 - SAIL.y0) * s + lift(s) * c) * m], line = (s, a = 0, b = 1) => { x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(...at(s, lerp(a, b, i / 24))); };
  if (id !== 'etoiles') { x.fillStyle = 'rgba(236,227,208,.55)'; for (let i = 0; i < 900 * k; i++) { x.globalAlpha = 0.25 + R() * 0.5; x.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); } x.globalAlpha = 1; } x.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 26; i++) { const X = R() * w, Y = h * (0.25 + R() * 0.8), r = w * (0.06 + R() * 0.22), g = x.createRadialGradient(X, Y, r * 0.2, X, Y, r); g.addColorStop(0, `rgba(${196 + R() * 30 | 0},${176 + R() * 30 | 0},138,.13)`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  const n = 6.5; for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(150,130,100,${0.01 + (i * 7 % 5) * 0.011})`; x.fillRect(i * w / n, 0, w / n, h); x.fillStyle = 'rgba(120,98,66,.17)'; x.fillRect((i + 1) * w / n - 0.022 * m, 0, 0.022 * m, h); } // two thicknesses of cloth at every seam
  const patchAt = (s, c, r) => { const [X, Y] = at(s, c); for (const q of [1, 0.68]) { x.fillStyle = 'rgba(140,114,76,.17)'; x.beginPath(); x.arc(X, Y, r * q * m, 0, 7); x.fill(); x.strokeStyle = 'rgba(86,64,38,.55)'; x.lineWidth = 0.006 * m; x.setLineDash([0.016 * m, 0.010 * m]); x.beginPath(); x.arc(X, Y, (r * q - 0.014) * m, 0, 7); x.stroke(); x.setLineDash([]); } }; for (const q of [[0, 0, 0.30], [0, 1, 0.36], [1, 0, 0.26], [1, 1, 0.34], [0.17, 1, 0.16], [0.36, 1, 0.16], [0.17, 0, 0.14], [0.36, 0, 0.14]]) patchAt(...q);
  for (const s of [0.17, 0.36]) { x.strokeStyle = 'rgba(140,114,76,.18)'; x.lineWidth = 0.085 * m; line(s); x.stroke(); } x.strokeStyle = 'rgba(140,114,76,.20)'; x.lineWidth = 0.11 * m; line(0); x.stroke(); line(1); x.stroke(); for (const c of [0, 1]) { x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(...at(i / 30, c)); x.stroke(); }
  x.strokeStyle = 'rgba(78,58,34,.62)'; x.lineWidth = Math.max(1, 0.0045 * m); x.setLineDash([0.015 * m, 0.009 * m]); for (let i = 1; i < 7; i++) for (const d of [-0.003, -0.019]) { x.beginPath(); x.moveTo(i * w / n + d * m, 0); x.lineTo(i * w / n + d * m, h); x.stroke(); } for (const s of [0.17, 0.36]) for (const d of [-0.038, 0.038]) { x.save(); x.translate(0, d * m); line(s); x.stroke(); x.restore(); } x.setLineDash([]);
  x.globalCompositeOperation = 'source-over'; const ring = (s, c) => { const [X, Y] = at(s, c); x.fillStyle = '#8c6a34'; dot(x, X, Y, 0.017 * m); x.fillStyle = '#2b241a'; dot(x, X, Y, 0.009 * m); }; for (const s of [0.17, 0.36]) for (let i = 0; i < REEF; i++) ring(s, (i + 0.7) / (REEF + 0.4)); for (let i = 0; i < 7; i++) { ring(0.03 + i * 0.155, 0.018); ring(0.985, 0.05 + i * 0.15); } for (const [s, c] of [[0.02, 0.975], [0.98, 0.96], [0.17, 0.97], [0.36, 0.97]]) ring(s, c);
}); }, REEF = 6;
/** canvas: it puffs between its seams, pulls into folds towards its corners, and when the sun is behind it the light comes through, less where the cloth is double */
const clothMat = map => { const m = patch(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), { rim: 0, key: 'canvas', extraVert: 'vC = aC;', uni: matter, pars: `varying vec2 vC;\n${MATTER_GLSL}\n${BEND}
    float pull(vec2 p, vec2 at, float n, float k){ vec2 d = p - at; float r = length(d); return sin(atan(d.y, d.x)*n + r*2.0)*r*exp(-r*k); }
    float folds(vec2 p){ float x = p.x*3.334, h = (0.5 - 0.5*cos(x*6.2831853))*0.010; h += pull(p, vec2(-0.02, -0.02), 13.0, 3.4)*0.16 + pull(p, vec2(1.97, -0.02), 15.0, 3.0)*0.16 + pull(p, vec2(1.24, 2.72), 13.0, 3.6)*0.16 + sin(p.y*20.7 + 1.0)*0.012*exp(-p.x*4.6); h += sin(dot(p, vec2(1.35, -0.92))*9.0 + sin(p.y*2.2)*1.3)*0.0045; return h; }`, surf: `
    vec2 U = vMapUv*vec2(${SAIL.w.toFixed(2)}, ${SAIL.H.toFixed(2)}), dx = dFdx(U), dy = dFdy(U); float px = sqrt(max(max(dot(dx, dx), dot(dy, dy)), 1e-12)), near = 1.0 - smoothstep(0.002, 0.012, px), e = 0.012, h0 = folds(U); vec2 g = vec2(folds(U + vec2(e, 0.0)) - h0, folds(U + vec2(0.0, e)) - h0)/e; float sd = gl_FrontFacing ? 1.0 : -1.0;
    Mat w = matG(M_weave, U/TILE_weave, dx/TILE_weave, dy/TILE_weave); diffuseColor.rgb *= mix(vec3(1.0), w.c/matFar(M_weave), 0.65*near + 0.25)*(1.0 + clamp(h0*6.0, -0.10, 0.08)); sysN = bend(sysN, (-g*1.05*sd + w.n*0.35*near*sd), dx, dy); ${DRY}`,
  extraFrag: `{ float t = clamp(-dot(sysN, uKeyDir)*0.85 + 0.22, 0.0, 1.0); vec3 k = pow(diffuseColor.rgb, vec3(1.4))*vec3(1.08, 1.0, 0.86); outgoingLight += k*uKeyCol*t*0.34; /* the cloth is thin: it never lies in its own shadow */ }` }); const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.vertexShader = 'attribute vec2 aC; varying vec2 vC;\n' + sh.vertexShader; }; return m; };

// ---------- the running rigging ----------
/** spars and ropes that move, in one mesh. Each one: { n: points, s: sides, r: thickness along it, k: matter, L: its length } */
class Rig {
  constructor(mat, list) {
    this.list = list; let v = 0; const ix = [], K = [], U = []; for (const q of list) { q.o = v; q.pt = Array.from({ length: q.n + 1 }, () => V3()); for (let i = 0; i <= q.n; i++) for (let j = 0; j <= q.s; j++) { const r = q.r(i / q.n); K.push(...q.k); U.push(i / q.n * q.L, j / q.s * TAU * Math.max(r, 0.004), 0); if (i && j) { const d = v + i * (q.s + 1) + j, c = d - 1, b = d - q.s - 1, a = b - 1; ix.push(a, c, b, b, c, d); } } v += (q.n + 1) * (q.s + 1); }
    const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(v * 3); this.nn = new Float32Array(v * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(ix); this.mesh = mesh(g, mat, { receive: false }); this.mesh.frustumCulled = false; this.a = V3(); this.b = V3(); this.t = V3();
  }
  /** a rope between two points ; it hangs by `sag` in its middle, swept aside by `out` */
  rope(i, a, b, sag = 0, out = 0) { const q = this.list[i]; for (let k = 0; k <= q.n; k++) { const u = k / q.n, h = 4 * u * (1 - u); q.pt[k].lerpVectors(a, b, u); q.pt[k].y -= sag * h; q.pt[k].x += out * h; } }
  flush() {
    const { p, nn, a, b, t } = this; for (const q of this.list) { const P = q.pt, n = q.n; t.subVectors(P[n], P[0]).normalize(); const X = Math.abs(t.z) > 0.72; let k = q.o * 3; for (let i = 0; i <= n; i++) { const c = P[i], r = q.r(i / n); t.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize(); a.set(X ? 1 : 0, 0, X ? 0 : 1).cross(t).normalize(); b.crossVectors(t, a); for (let j = 0; j <= q.s; j++) { const w = j / q.s * TAU, x = Math.cos(w), y = Math.sin(w), ux = a.x * x + b.x * y, uy = a.y * x + b.y * y, uz = a.z * x + b.z * y; nn[k] = ux; nn[k + 1] = uy; nn[k + 2] = uz; p[k] = c.x + ux * r; p[k + 1] = c.y + uy * r; p[k + 2] = c.z + uz * r; k += 3; } } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
const spar = (r, e = 0.35) => u => u === 0 || u === 1 ? 0.003 : r * (1 - e * Math.pow(Math.abs(2 * u - 0.9), 2.2)), even = r => () => r, nut = r => u => r * Math.pow(Math.max(0.02, 1 - Math.pow(Math.abs(2 * u - 1), 3)), 0.5);

// ---------- our payment ----------
/** blue glass with the golden pearl inside, traced through the glass in the shader: one draw call, no sorting */
function blockMat() {
  return new THREE.ShaderMaterial({ uniforms: { ...uniforms, uLock: { value: 0 } }, vertexShader: 'varying vec3 vO, vN, vW, vC, vWN; void main(){ vO = position; vN = normal; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vWN = mat3(modelMatrix)*normal; vC = (inverse(modelMatrix)*vec4(cameraPosition,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}\nuniform float uLock; uniform vec3 uKeyDir, uKeyCol; varying vec3 vO, vN, vW, vC, vWN; const float B = 0.485; const vec3 cA = vec3(0.069,0.292,1.0), cB = vec3(0.003,0.050,0.694), cC = vec3(0.392,0.658,1.0), P = vec3(0.0,-0.10,0.0); const float PR = 0.27;
    vec3 around(vec3 d){ vec3 c = skyBase(normalize(vec3(d.x, abs(d.y) + 0.03, d.z))); return d.y > 0.0 ? c : mix(c, c*vec3(0.66,0.60,0.55), smoothstep(0.0, -0.8, d.y)); }
    float outT(vec3 o, vec3 r, out vec3 n){ vec3 q = (vec3(B) - o*sign(r))/(abs(r) + 1e-4); float t = max(min(q.x, min(q.y, q.z)), 0.0); n = normalize(step(q, vec3(t + 1e-5))*sign(r)); return t; }
    float seam(vec3 e){ vec3 a = abs(e); return smoothstep(0.40, 0.475, a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z))); }
    void main(){ vec3 n = normalize(vN), rd = normalize(vO - vC), wn = normalize(vWN), wv = normalize(vW - cameraPosition); float fz = 0.04 + 0.96*pow(1.0 - max(-dot(rd, n), 0.0), 5.0);
      vec3 r = refract(rd, n, 1.0/1.36), o = clamp(vO, vec3(-B), vec3(B)), ne, n2; float t = outT(o, r, ne); vec3 e = o + r*t, x1 = refract(r, -ne, 1.36), lit; float len = t, s1 = seam(e);
      if (dot(x1, x1) < 0.01) { vec3 r2 = reflect(r, ne); float t2 = outT(e, r2, n2); len += t2; lit = around(r2)*0.92; s1 = max(s1, seam(e + r2*t2)*0.6); } else lit = around(x1);
      vec3 c = lit*exp((cA - 1.0)*(len + 0.35)*1.9)*mix(0.95, 1.15, smoothstep(0.4, -0.4, e.y)) + cB*(0.10 + 0.10*(1.0 - uNight)); c = mix(c, c*0.80 + cC*0.30, s1*0.5);
      vec3 q = o - P; float b = dot(q, r), h = b*b - dot(q, q) + PR*PR, near = exp(-max(length(q - r*min(b, 0.0)) - PR, 0.0)*6.0); float hit = step(0.0, h)*step(b, 0.0);
      if (hit > 0.5) { vec3 pn = (q + r*(-b - sqrt(h)))/PR; float l = clamp(dot(pn, normalize(uKeyDir + vec3(0.0,0.3,0.0)))*0.5 + 0.5, 0.0, 1.0); c = mix(vec3(0.89,0.15,0.005), vec3(1.0,0.47,0.035), smoothstep(0.1, 0.8, l))*(0.95 + 0.35*l) + vec3(1.0,0.85,0.55)*pow(max(dot(reflect(r, pn), uKeyDir), 0.0), 50.0)*0.9 + pow(1.0 - max(-dot(r, pn), 0.0), 3.0)*0.18; }
      c += vec3(1.0,0.36,0.03)*near*(hit > 0.5 ? 0.06 : 0.07); vec3 rf = reflect(wv, wn); c = mix(c, around(rf), clamp(fz, 0.0, 1.0)); c += uKeyCol*pow(max(dot(rf, uKeyDir), 0.0), 380.0)*0.7;
      vec3 an = abs(n); float mx = max(an.x, max(an.y, an.z)), rim = smoothstep(0.995, 0.93, mx)*smoothstep(0.70, 0.80, mx); c = mix(c, mix(cC, vec3(1.0), 0.45), rim*(0.14 + 0.30*smoothstep(-0.3, 0.8, wn.y))); c = mix(c, vec3(0.16,1.0,0.60), uLock*rim*0.62);
      vec4 z = sysHaze(wv, length(vW - cameraPosition), cameraPosition.y); gl_FragColor = vec4(mix(c, z.rgb, z.w), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
const glassMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms }, vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `${SKY_GLSL}\nuniform vec3 uKeyDir, uKeyCol; varying vec3 vN, vW; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.0) n = -n; float f = pow(1.0 - clamp(-dot(n, v), 0.0, 1.0), 2.4); vec3 r = reflect(v, n), c = mix(vec3(0.80,0.93,1.0), skyBase(normalize(vec3(r.x, abs(r.y) + 0.03, r.z)))*1.15, 0.55); float s = pow(max(dot(r, uKeyDir), 0.0), 160.0); gl_FragColor = vec4(c + uKeyCol*s, clamp(0.03 + 0.72*f + s, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
/** the lantern of the bow, around the pearl. Its foot belongs to the hull ; y = 0 is the top of that foot. The cap turns on a hinge at the back */
function lanternGeo() {
  const F = new Form(), T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), n = N(28); F.lathe([[0.150, 0], [0.150, 0.014], [0.132, 0.022], [0.126, 0.040], [0.140, 0.050], [0.140, 0.058], [0.09, 0.050], [0, 0.046]], null, [BRASS], n); F.lathe([[0.176, 0.432], [0.200, 0.432], [0.206, 0.440], [0.206, 0.462], [0.196, 0.470], [0.176, 0.470], [0.176, 0.432]], null, [BRASS], n);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, p = (r, y) => V3(Math.cos(a) * r, y, Math.sin(a) * r); F.tube([p(0.136, 0.02), p(0.196, 0.075), p(0.219, 0.17), p(0.219, 0.31), p(0.203, 0.445)], 0.0062, [BRASS], { sides: 5, steps: N(9) }); } for (const [y, r] of [[0.135, 0.2175], [0.345, 0.2185]]) F.geo(new THREE.TorusGeometry(r, 0.0048, 5, N(40)).rotateX(Math.PI / 2), T(0, y, 0), [BRASS]);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, p = (r, y) => V3(Math.cos(a) * r, y, Math.sin(a) * r); F.tube([p(0.03, 0.045), p(0.085, 0.055), p(0.125, 0.105), p(0.140, 0.165)], u => 0.0065 * (1 - 0.5 * u), [BRASS, 0.9], { sides: 5, steps: 6, cap: true }); } // four claws hold the pearl
  const K = new Form(), z = 0.200; K.lathe([[0.210, 0], [0.216, 0.010], [0.206, 0.020], [0.150, 0.058], [0.098, 0.088], [0.088, 0.092], [0.088, 0.112], [0.104, 0.116], [0.104, 0.124], [0.060, 0.146], [0.020, 0.158], [0, 0.160]], T(0, 0, z), [BRASS], n); K.lathe([[0.206, 0], [0.120, 0.052], [0, 0.090]], T(0, -0.002, z), [BRASS, 0.5], n); K.geo(new THREE.TorusGeometry(0.045, 0.0058, 5, N(20)), T(0, 0.200, z), [BRASS]); K.tube([V3(-0.03, 0, -0.008), V3(0.03, 0, -0.008)], 0.009, [BRASS], { sides: 6, steps: 2, cap: true });
  return { cage: F.build(), cap: K.build(), glass: new THREE.LatheGeometry([[0.128, 0.052], [0.168, 0.085], [0.192, 0.14], [0.200, 0.21], [0.198, 0.29], [0.184, 0.38], [0.172, 0.436], [0.168, 0.436], [0.180, 0.38], [0.194, 0.29], [0.196, 0.21], [0.188, 0.14], [0.164, 0.088], [0.126, 0.056]].map(q => new THREE.Vector2(...q)), N(40)) };
}
/** a golden pearl: silk over depth. Light sinks in and comes back gold, its rim turns rose and green like all mother-of-pearl, its heart gives a little light of its own */
const pearlMat = () => { const v = h => { const c = C(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; }; return patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.42, emissive: '#ffa81c', emissiveIntensity: 0.3 }), { rim: 0.05, key: 'pearl', local: true, surf: `float f = 1.0 - clamp(-dot(sysV, sysN), 0.0, 1.0), y = texture2D(tNoise, vOP.xy*1.3 + vOP.z*0.9).r, w = texture2D(tNoise, vec2(vOP.x*0.5 - vOP.z*0.4, vOP.y*2.6 + y*0.35)).r; vec3 c = mix(${v('#b07412')}, ${v('#f1b93e')}, clamp(0.15 + 0.55*w + 0.45*(1.0 - f), 0.0, 1.0)); vec3 orient = 0.5 + 0.5*cos(6.2831*(f*f*1.15 + w*0.22 + vec3(0.0, 0.31, 0.60))); c *= mix(vec3(1.0), 0.72 + 0.56*orient, 0.25 + 0.75*f*f); diffuseColor.rgb = c*(1.0 - 0.30*pow(f, 3.0)); roughnessFactor = 0.24 + 0.14*w; ${DRY}`, extraFrag: '{ float f = 1.0 - clamp(-dot(sysV, sysN), 0.0, 1.0), l = clamp(dot(sysN, uKeyDir)*0.6 + 0.4, 0.0, 1.0); outgoingLight += vec3(1.0, 0.62, 0.16)*uKeyCol*l*l*(1.0 - f)*0.045; outgoingLight += vec3(1.0, 0.86, 0.72)*uKeyCol*pow(f, 4.0)*0.06; }' }); };
/** the golden pearl and what holds it: 0 the lantern, 1 a small block of blue glass, 2 the same block with its thin mint ring */
function payment(M) {
  const g = new THREE.Group(), S = shape().lantern, pm = pearlMat(), pearl = mesh(new THREE.SphereGeometry(0.15, 36, 26), pm, { receive: false }), cup = new THREE.Group(), glass = mesh(S.glass, glassMat(), { cast: false, receive: false }), cap = mesh(S.cap, M); glass.renderOrder = 3; cap.position.set(0, 0.468, -0.200); cup.add(mesh(S.cage, M), cap, glass); pearl.position.y = 0.212;
  const bm = blockMat(), block = mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.115), bm, { receive: false }), mint = new THREE.MeshBasicMaterial({ color: lum('#4fe3b5', 1.25) }), ring = new THREE.Group(); ring.add(mesh(new THREE.TorusGeometry(0.8, 0.024, 10, 72).rotateX(Math.PI / 2), mint, { cast: false, receive: false })); { const c = mesh(new RoundedBoxGeometry(0.17, 0.13, 0.09, 3, 0.04), mint, { cast: false, receive: false }); c.position.z = -0.8; ring.add(c); } block.add(ring);
  const halo = glow('#ffb347', 1.5, 0.4); halo.position.y = 0.22; halo.renderOrder = 4; g.add(pearl, cup, block, halo); const st = { n: 0, b: 0, l: 0, pop: 0, /** the pearl leaves its lantern and comes close to the eye: 0..1, and where it goes */ up: 0, rise: 0 };
  /** n: 0, 1 or 2; still: without the little ceremony */
  g.hold = (n, still) => { if (n === st.n && !still) return; if (!still && n > st.n) st.pop = 1; st.n = n; if (still) { st.b = n > 0 ? 1 : 0; st.l = n > 1 ? 1 : 0; } }; g.state = st;
  g.animate = (t, dt) => {
    st.b = damp(st.b, st.n > 0 ? 1 : 0, 5, dt); st.l = damp(st.l, st.n > 1 ? 1 : 0, 5, dt); st.pop = damp(st.pop, 0, 1.6, dt); const b = st.b > 0.004, A = 0.43, k = A * smooth(0, 1, st.b) * (1 + 0.16 * Math.sin(st.pop * Math.PI)); block.visible = b; cup.visible = pearl.visible = st.b < 0.6; cup.scale.setScalar(1 - smooth(0, 0.6, st.b) * 0.5);
    if (b) { block.scale.setScalar(Math.max(k, 1e-3)); block.position.y = 0.03 + A / 2 + Math.sin(t * 1.7) * 0.012; block.rotation.y = Math.sin(t * 0.6) * 0.10; bm.uniforms.uLock.value = st.l; ring.visible = st.l > 0.01; ring.scale.setScalar(lerp(1.7, 1, smooth(0, 1, st.l))); }
    st.up = damp(st.up, st.rise, st.rise ? 2.4 : 4.6, dt); { const e = smooth(0.12, 1, st.up); cap.rotation.x = -2.1 * smooth(0, 0.35, st.up); pearl.position.y = 0.212 + e * (0.58 + Math.sin(t * 1.3) * 0.02); pearl.scale.setScalar(1 + 0.75 * smooth(0.45, 1, st.up)); halo.position.y = 0.22 + 0.58 * e; }
    const n = uniforms.uNight.value; pm.emissiveIntensity = 0.12 + 0.55 * n; halo.material.opacity = (0.16 + 0.42 * n) * (1 - 0.86 * st.b) + st.pop * 0.4; halo.scale.setScalar(1.1 + 0.9 * n + st.pop * 1.4 + Math.sin(t * 1.9) * 0.04);
  }; g.hold(0, true); return g;
}

let shapes = null; const shape = () => shapes ||= { hull: hullGeo(), ribs: [ribsGeo(1), ribsGeo(-1)], silk: [silkGeo(1), silkGeo(-1)], lantern: lanternGeo() };

export function skiff() {
  const g = new THREE.Group(), uni = { uHullLow: { value: C('#a9713b') }, uHullLine: { value: C('#c9a052') }, uHullUp: { value: C('#7d4524') }, uHullOak: { value: 1 } }, M = boatMat(uni), S = shape(), hull = mesh(S.hull, M); g.add(hull);
  const wings = [1, -1].map(s => { const p = new THREE.Group(), i = s > 0 ? 0 : 1; p.position.set(s * 0.855, 0.155, 0.10); p.rotation.order = 'YZX'; p.add(mesh(S.ribs[i], M, { receive: false }), mesh(S.silk[i], silkMat(), { receive: false })); g.add(p); return { p, s, tip: TIP }; });
  // the sail: its luff is held by the mast, its head by the gaff, the rest follows the wind a little late
  const NS = N(20), NC = N(14), SS = span(NS), CC = span(NC), pos = new Float32Array((NS + 1) * (NC + 1) * 3), uv = [], cs = [], ix = []; SS.forEach((s, i) => CC.forEach((c, j) => { uv.push(c * chord(s) / SAIL.w, ((SAIL.y1 - SAIL.y0) * s + lift(s) * c) / SAIL.H); cs.push(c, s); if (i && j) { const d = i * (NC + 1) + j; ix.push(d - NC - 2, d - NC - 1, d - 1, d - NC - 1, d, d - 1); } }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setAttribute('aC', new THREE.Float32BufferAttribute(cs, 2)); sg.setIndex(ix); const sail = mesh(sg, clothMat(sailTex('luciole'))); sail.frustumCulled = false; g.add(sail);
  // spars first, then the rope sewn round the sail, sheet, halyards, reef points
  const k = fine(), wood = [OAK, 1, 57], hemp = [ROPE, 1, 0], rs = k > 0.6 ? 5 : 4, rig = new Rig(M, [{ n: 8, s: 8, r: spar(0.031), k: wood, L: 2.1 }, { n: 8, s: 8, r: spar(0.026), k: wood, L: 1.5 }, { n: 8, s: rs, r: even(0.0095), k: hemp, L: 1.85 }, { n: 8, s: rs, r: even(0.0095), k: hemp, L: 1.95 }, { n: 10, s: rs, r: even(0.0095), k: hemp, L: 2.7 }, { n: 6, s: rs, r: even(0.0095), k: hemp, L: 1.4 },
    { n: 3, s: rs, r: even(0.0095), k: hemp, L: 1.6 }, { n: 3, s: rs, r: even(0.0095), k: hemp, L: 1.6 }, { n: 9, s: rs, r: even(0.0105), k: hemp, L: 0.8 }, { n: 3, s: rs, r: even(0.0085), k: hemp, L: 0.9 }, { n: 3, s: rs, r: even(0.0085), k: hemp, L: 0.5 }, { n: 5, s: 7, r: nut(0.036), k: [OAK, 0.95, 31], L: 0.1 }, { n: 5, s: 7, r: nut(0.036), k: [OAK, 0.95, 31], L: 0.1 }, { n: 3, s: 6, r: even(0.034), k: [ROPE, 1, 1], L: 0.08 }, { n: 3, s: 6, r: even(0.030), k: [ROPE, 1, 1], L: 0.08 },
    ...Array.from({ length: k > 0.4 ? REEF * 2 : 0 }, () => ({ n: 3, s: 4, r: u => 0.0062 * (1 - 0.35 * u), k: [ROPE, 1.05, 0], L: 0.22 }))]); g.add(rig.mesh); const HEAD_ = MAST.getPoint(0.965), MID = MAST.getPoint(0.80);
  const pay = payment(M); pay.position.set(0, BOW.y, BOW.z); g.add(pay); g.pay = pay; const light = new THREE.PointLight('#ffbe63', 0, 9, 1.8); light.position.set(0, BOW.y + 0.55, BOW.z - 0.25); g.add(track(light));
  const P = pilot(); P.g.position.set(-0.02, FLOOR, -1.2); g.add(P.g); g.pilot = P;
  // sockets used by the trails and the parcel; tips: where the wings cut the air
  g.tips = wings; const tail = new THREE.Group(); tail.position.set(0, 0.1, Z0 - 0.1); g.add(tail); g.tail = tail; const cargo = new THREE.Group(); cargo.position.set(0, 0.24, 1.18); g.add(cargo); g.cargo = cargo;
  const w = { a: 0.3, v: 0, side: 1, belly: 1, out: 1, flex: 0, beat: 0, ph: 0, t: 0, ease: 0 }, q = V3(), a = V3(), b = V3(), e0 = V3(), e1 = V3(); let T_ = 0, SP = 0, WI = 1;
  /** where the point (s up the mast, c along the cloth) is now */
  const cloth = (s, c, o) => { luff(lerp(SAIL.y0, SAIL.y1, s), o); const ch = chord(s), th = w.a + w.belly * 0.16 * s + Math.sin(T_ * 2.3 - s * 2.4) * 0.014, sn = Math.sin(th), co = Math.cos(th), e = 0.045 + c * ch, n = w.belly * ch * (0.135 - 0.02 * s) * Math.sin(Math.PI * Math.pow(c, 0.72)) * (1 - 0.35 * smooth(0.80, 1, s)) + Math.sin(c * 8 - T_ * (5 + SP * 5) + s * 4) * 0.014 * c * c * WI * (1 - Math.pow(s, 6)); o.x += sn * e + co * n; o.y += lift(s) * c + 0.05 * (1 - s) ** 6 * Math.sin(Math.PI * c); o.z += sn * n - co * e; return o; };
  const trim = () => { let j = 0; for (const s of SS) for (const c of CC) { cloth(s, c, q); pos[j++] = q.x; pos[j++] = q.y; pos[j++] = q.z; } sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); };
  const haul = (sp, turn) => { // the ropes: tight when the boat hurries, slack at the quay
    const R = rig.list, along = (i, f) => R[i].pt.forEach((p, j) => f(j / R[i].n, p)), slack = w.ease; cloth(0, 0, a); a.x -= Math.sin(w.a) * 0.045; a.z += Math.cos(w.a) * 0.045; a.y -= 0.035; cloth(0, 1, b); b.y -= 0.03; e0.subVectors(b, a); b.copy(a).addScaledVector(e0, 1.045); rig.rope(0, a, b); cloth(1, 0, e0); luff(SAIL.y1, q); e0.lerp(q, 0.8); cloth(1, 1, e1); e1.sub(e0).multiplyScalar(1.05).add(e0); e0.y += 0.028; e1.y += 0.028; rig.rope(1, e0, e1);
    along(2, (u, p) => cloth(u, 0, p)); along(3, (u, p) => cloth(0, u, p)); along(4, (u, p) => cloth(u, 1, p)); along(5, (u, p) => cloth(1, u, p));
    q.lerpVectors(a, b, 0.86); q.y -= 0.075; e0.set(clamp(q.x * 0.30, -0.25, 0.25), HORSE.y + 0.075, HORSE.z); const d = V3().subVectors(q, e0).normalize(); rig.rope(11, a.copy(q).addScaledVector(d, 0.045), b.copy(q).addScaledVector(d, -0.045)); rig.rope(12, a.copy(e0).addScaledVector(d, -0.045), b.copy(e0).addScaledVector(d, 0.045)); a.copy(q).addScaledVector(d, -0.03); b.copy(e0).addScaledVector(d, 0.03); a.x += 0.022; b.x += 0.022; rig.rope(6, a, b, 0.02 * slack, 0.10 * slack); a.x -= 0.044; b.x -= 0.044; rig.rope(7, a, b, 0.02 * slack, 0.05 * slack - turn * 0.02); b.copy(e0); b.y -= 0.02; a.set(-0.60, 0.33, -1.74); rig.rope(8, b, a, 0.035 + 0.05 * slack);
    q.lerpVectors(R[1].pt[0], R[1].pt[8], 0.62); rig.rope(9, HEAD_, q, 0.01 + 0.05 * slack); rig.rope(14, a.lerpVectors(R[1].pt[0], R[1].pt[8], 0.595), b.lerpVectors(R[1].pt[0], R[1].pt[8], 0.645)); q.lerpVectors(R[1].pt[0], R[1].pt[8], 0.05); rig.rope(10, MID, q, 0.02 * slack); rig.rope(13, a.lerpVectors(R[0].pt[0], R[0].pt[8], 0.84), b.lerpVectors(R[0].pt[0], R[0].pt[8], 0.88));
    for (let i = 15; i < R.length; i++) { const j = i - 15, s = j < REEF ? 0.17 : 0.36, c = (j % REEF + 0.7) / (REEF + 0.4); cloth(s, c, a); const o = w.belly > 0 ? 1 : -1, sw = Math.sin(T_ * 5.1 + j * 1.7) * 0.02; a.x += 0.004 * o; b.copy(a); b.y -= 0.17 - 0.03 * sp; b.x += 0.012 * o + sw; b.z -= 0.05 + 0.10 * sp + sw; rig.rope(i, a, b, -0.015 * sp); } rig.flush(); };
  /** t: seconds, sp: speed 0..1, F: { turn, climb, boost, brake, dock } from the flight model */
  g.animate = (t, sp, F = {}) => {
    const dt = clamp(t - w.t, 0, 0.1); w.t = t; const turn = F.turn || 0, climb = F.climb || 0, bo = F.boost || 0, dock = F.dock || 0;
    // the sail swings to the outside of the turn, with the weight of real cloth: a spring, a little overshoot, no jump
    if (Math.abs(turn) > 0.22) w.side = turn > 0 ? -1 : 1; const goal = w.side * (0.40 + Math.abs(turn) * 0.22 + dock * 0.08 - bo * 0.12), r = Math.min(dt, 0.05); w.v += ((goal - w.a) * 17 - w.v * 4.4) * r; w.a += w.v * r; w.belly = damp(w.belly, clamp(w.a * 4, -1, 1) * (0.72 + 0.28 * sp + bo * 0.2), 5, dt); w.ease = damp(w.ease, clamp(1.1 - sp * 2.4 + dock), 2, dt); T_ = t; SP = sp; WI = uniforms.uWind.value * (1.1 - 0.5 * sp); trim(); haul(sp, turn);
    // the wings open when it flies and fold along the rail when it rests ; a slow breath at cruising speed, real beats when it climbs or hurries
    w.out = damp(w.out, dock ? 0 : 1, 2.6, dt); w.flex = damp(w.flex, clamp(climb * 0.10 + bo * 0.05 + (F.bump || 0) * 0.2, -0.25, 0.3), 5, dt); w.beat = damp(w.beat, 0.035 + 0.13 * clamp(Math.max(bo, climb * 1.2)), 3, dt); w.ph += dt * (2.0 + 5.5 * clamp(Math.max(bo, climb)) + sp * 1.2);
    const open = w.out * w.out * (3 - 2 * w.out), up = Math.sin(w.ph) * w.beat * open; for (const f of wings) f.p.rotation.set(-climb * 0.10 * open - up * 0.35, f.s * ((1 - open) * 1.36 + bo * 0.20), f.s * (lerp(0.30, 0.02, open) + w.flex + up) - turn * 0.09 * open);
    pay.animate(t, dt); light.intensity = (0.25 + 3.2 * uniforms.uNight.value) * (1 - 0.3 * pay.state.b); P.animate(t, dt, sp, F);
  };
  /** changes the looks: { sail, hull } */
  g.dress = (o = {}) => {
    if (o.sail && o.sail !== g._sail) { const old = sail.material.map; if (g._sail || o.sail !== 'luciole') { sail.material.map = sailTex(o.sail); old?.dispose(); } g._sail = o.sail; }
    if (o.hull) { const [lo, li, up, gr] = HULLS[o.hull] || HULLS.bois; uni.uHullLow.value.set(lo); uni.uHullLine.value.set(li); uni.uHullUp.value.set(up); uni.uHullOak.value = gr; }
  };
  /** what the payment travels in: 0 the lantern, 1 the block, 2 the locked block */
  g.hold = (n, still) => pay.hold(n, still);
  /** modest devices: the ropes throw no shadow */
  g.lite = v => { rig.mesh.castShadow = !v; };
  g.dress({ hull: 'bois', sail: 'luciole' }); g.animate(0.01, 0); return g;
}

/** Nova at the helm: the same person as in the lessons, so that she can also turn her head and talk when the boat waits at the quay */
function pilot() {
  const g = new THREE.Group(), me = sitter('nova'), S = { lean: 0, turn: 0 }; me.scale.setScalar(0.72); g.add(me);
  // the chase camera never comes near: the same body with its points melted by the centimeter, once the game runs. The portrait keeps the fine one
  later(() => me.traverse(m => { if (!m.isSkinnedMesh) return; const q = coarse(m.geometry, current().veg >= 1 ? 0.014 : 0.022); if (q) { q.userData.big = Infinity; m.geometry = q; } }));
  return { g, me, emote: k => me.emote(k), /** world point to look at, or null */ look: p => me.look(p), animate(t, dt, sp, F) { S.turn = damp(S.turn, F.turn || 0, 5, dt); S.lean = damp(S.lean, clamp((F.boost || 0) * 0.16 + sp * 0.07 - (F.climb || 0) * 0.14, -0.2, 0.3), 4, dt); g.rotation.set(S.lean, 0, S.turn * 0.12); } };
}

/** the skiff of your best run: a hull and a sail made of light */
export function ghostSkiff(color = '#bfe0ff') {
  const skinOf = (nu, nv, f) => { const F = new Form().grid(span(nu), span(nv), f, [0]).build(); F.deleteAttribute('aK'); F.deleteAttribute('aU'); return F; }, L = [skinOf(20, 14, (u, v) => skin(u, v * 2 - 1)), skinOf(12, 5, (s, c) => { const q = luff(lerp(SAIL.y0, SAIL.y1, s), V3()), e = c * chord(s); return V3(q.x + 0.28 * e + 0.1 * chord(s) * Math.sin(Math.PI * c), q.y + lift(s) * c, q.z - 0.96 * e); })];
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: lum(color, 1.1) }, k: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.0); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f=1.0-abs(dot(normalize(vN),vV)); gl_FragColor=vec4(c,(0.10+0.55*pow(clamp(f,0.0,1.0),1.8))*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const g = new THREE.Group(); g.add(mesh(mergeGeometries(L), m, { cast: false, receive: false })); g.userData.mat = m; g.rotation.order = 'YXZ'; g.scale.setScalar(1.15); return g;
}

// ---------- the wake ----------
/**
 * What the boat leaves on the water: a thin lace of foam behind each blade, a softer path between them. It lies on the sea, spreads and goes out. One draw call ; nothing at all when the boat flies high.
 */
export class Wake {
  constructor(scene, n = 48) {
    this.n = n; const g = new THREE.BufferGeometry(), at = [], ix = [], E = [-1, -0.5, 0, 0.5, 1], m = E.length; for (let i = 0; i < n; i++) E.forEach((e, j) => { at.push(i, e, 0); if (i && j) { const d = i * m + j; ix.push(d - m - 1, d - 1, d - m, d - m, d - 1, d); } }); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix);
    this.P = Array.from({ length: n }, () => new THREE.Vector4()); this.Q = Array.from({ length: n }, () => new THREE.Vector4(99, 0, 0, 0)); this.d = 0; this.on = false;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, P: { value: this.P }, Q: { value: this.Q } }, defines: { N: n }, vertexShader: `uniform vec4 P[N], Q[N]; varying vec4 vA; varying vec3 vP; void main(){ int i = int(position.x + 0.5); vec4 p = P[i], q = Q[i]; float w = 1.25 + min(q.x, 4.0)*0.62; vec3 c = vec3(p.x + p.z*position.y*w, q.w + 0.05, p.y + p.w*position.y*w); vA = vec4(position.y*w, q.z, q.x, q.y); vP = c; gl_Position = projectionMatrix*viewMatrix*vec4(c, 1.0); }`,
      fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}\nuniform sampler2D tNoise; uniform vec3 uKeyCol; varying vec4 vA; varying vec3 vP; void main(){ float x = abs(vA.x), age = vA.z, arm = 0.95 + age*0.50, w = 0.10 + age*0.16, sway = (texture2D(tNoise, vec2(vA.y*0.045, 0.3)).r - 0.5)*(0.10 + age*0.5), line = exp(-pow((x - arm - sway)/w, 2.0))*0.62, mid = exp(-x*x/(0.05 + age*0.22))*0.42, veil = smoothstep(arm + w, arm*0.3, x)*0.16;
        vec2 u = vec2(vA.x, vA.y); float a = texture2D(tNoise, u*vec2(0.33, 0.13)).b, b = texture2D(tNoise, u*vec2(0.95, 0.42) + 0.37).b, f = texture2D(tNoise, u*vec2(1.7, 1.1)).g; float lace = smoothstep(0.42, 0.05, min(a, b*1.25)) + (f - 0.5)*0.5, on = vA.w*exp(-age*0.85)*smoothstep(0.0, 0.10, age), k = (line + mid)*on; float al = smoothstep(0.40, 1.05, k*0.85 + lace*0.80*smoothstep(0.02, 0.30, k + veil*on))*min(1.0, k*2.2 + veil*on*1.6)*0.72;
        if (al < 0.004) discard; vec3 v = vP - cameraPosition; float d = length(v); v /= d; vec4 h = sysHaze(v, d, cameraPosition.y); vec3 c = mix(uLow, vec3(1.0), 0.55)*mix(0.92, 0.30, uNight)*(0.82 + 0.25*f); gl_FragColor = vec4(mix(c, h.rgb, h.w), al*(1.0 - h.w));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.visible = false; this.m.userData.noPick = true; scene.add(this.m);
  }
  clear() { for (const q of this.Q) { q.x = 99; q.y = 0; } this.m.visible = false; }
  /** x, z: under the blades ; yaw: where the boat goes ; a: 0..1 how much it touches ; y: height of the sea there */
  push(x, z, yaw, a, y, dt) {
    const { P, Q, n } = this; let live = a > 0.01; for (const q of Q) { q.x += dt; if (q.y > 0 && q.x < 5) live = true; } this.m.visible = live; if (!live) return; const h = P[0], l = this.last, step = l ? Math.hypot(x - l.x, z - l.z) : 9; if (step > 1.3) { if (l) { P.unshift(P.pop().copy(h)); Q.unshift(Q.pop().copy(Q[0])); } this.last = { x, z }; this.d += Math.min(step, 4); }
    const k = Math.hypot(x - this.last.x, z - this.last.z); h.set(x, z, Math.cos(yaw), -Math.sin(yaw)); Q[0].set(0, a, (this.d + k) % 600, y); if (step > 12) for (const q of Q) q.y = 0; void n;
  }
}

/** a small friend that flies beside the boat */
export const PALS = ['aucun', 'mouette', 'poisson', 'grue', 'nuage', 'renard'];
export function companion(id) {
  if (!id || id === 'aucun') return null; const g = new THREE.Group(), b = new Builder(), inner = new THREE.Group(); g.add(inner); g.rotation.order = 'YXZ'; let anim = () => {}; const M = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0.2 });
  const wing = (L, W, c, tip = c) => { const s = new THREE.Shape(); s.moveTo(0, W * 0.5); s.quadraticCurveTo(L * 0.5, W * 0.72, L, W * 0.05); s.quadraticCurveTo(L * 0.5, -W * 0.15, 0, -W * 0.5); const q = new Builder(); q.add(new THREE.ShapeGeometry(s, 5).rotateX(Math.PI / 2), x => x > L * 0.72 ? tip : c); return q.build({ receive: false, material: M }); };
  if (id === 'mouette') { const m = mesh(birdGeo('gull'), flyMat({ key: 'mate', rate: 6, glide: 0.2 }), { receive: false }); inner.add(m); }
  if (id === 'poisson') { const seg = []; for (let i = 0; i < 5; i++) { const q = new Builder(), r = [0.17, 0.22, 0.19, 0.12, 0.06][i], r2 = [0.22, 0.19, 0.12, 0.06, 0.02][i]; q.add(new THREE.CylinderGeometry(r, r2, 0.2, 18, 1, false).rotateX(Math.PI / 2).scale(0.72, 1.15, 1), i % 2 ? '#ffffff' : '#9cc9d6'); if (i === 0) { q.add(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.72, 1.15, 1), '#ffffff', xf(0, 0, 0.18)); for (const s of [-1, 1]) q.add(G.sph(0.035, 7, 6), '#2b3a52', xf(s * 0.115, 0.05, 0.12)); } if (i === 4) { q.add(new THREE.ConeGeometry(0.24, 0.36, 4).rotateX(Math.PI / 2).scale(0.22, 1.2, 1), '#9cc9d6', xf(0, 0, -0.2)); } if (i === 1) for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.12, 0.34, 4).scale(1, 1, 0.2), '#cfe6ec', xf(s * 0.24, -0.04, 0, 0, 0, s * 2)); const m = q.build({ receive: false, material: M }); inner.add(m); seg.push(m); } anim = t => { let x = 0; seg.forEach((m, i) => { const a = Math.sin(t * 5 - i * 0.8) * 0.09 * i; x += a * 0.6; m.position.set(x * 0.5, 0, 0.3 - i * 0.2); m.rotation.y = -a * 1.5; }); }; }
  if (id === 'grue') { b.add(new THREE.ConeGeometry(0.16, 0.6, 4).rotateX(Math.PI / 2), '#ffffff', xf(0, 0, 0)); b.add(new THREE.ConeGeometry(0.05, 0.6, 4), '#ffffff', xf(0, 0.2, 0.34, 0.7)); b.add(new THREE.ConeGeometry(0.045, 0.2, 4), '#e9a48c', xf(0, 0.38, 0.6, 2.0)); b.add(new THREE.ConeGeometry(0.06, 0.6, 4), '#fbeee8', xf(0, 0.12, -0.42, -0.9)); inner.add(b.build({ receive: false, material: M })); const w = [-1, 1].map(s => { const p = new THREE.Group(), q = wing(0.75, 0.52, '#ffffff', '#f6d3c8'); q.scale.x = s; p.position.set(s * 0.05, 0.08, 0); p.add(q); inner.add(p); return { p, s }; }); anim = (t, sp) => w.forEach(q => { q.p.rotation.z = q.s * (0.3 + Math.sin(t * (7 + sp * 4)) * 0.5); }); }
  if (id === 'nuage') { for (const [x, y, z, r] of [[0, 0, 0, 0.3], [0.28, -0.04, 0.02, 0.22], [-0.3, -0.05, 0, 0.23], [0.1, 0.16, -0.04, 0.22], [-0.12, 0.12, 0.06, 0.2], [0.02, -0.08, 0.16, 0.22]]) b.add(new THREE.SphereGeometry(r, 12, 9), (a, q) => C('#dfe8f2').lerp(C('#ffffff'), clamp(q * 1.6 + 0.6)), xf(x, y, z)); for (const s of [-1, 1]) { b.add(G.sph(0.03, 7, 6), '#2b3a52', xf(s * 0.1, 0, 0.36)); b.add(G.sph(0.035, 7, 6), '#f6c5c1', xf(s * 0.18, -0.06, 0.32, 0, 0, 0, 1, 0.6, 0.5)); } inner.add(b.build({ receive: false, material: M })); anim = t => { const k = Math.sin(t * 2.2) * 0.05; inner.scale.set(1 + k, 1 - k, 1 + k); }; }
  if (id === 'renard') { b.add(new THREE.SphereGeometry(0.19, 12, 9).scale(0.85, 0.85, 1.5), (x, y) => y < -0.07 ? '#ffffff' : '#e8a88a'); b.add(G.sph(0.17, 12, 9), (x, y, z) => z > 0.42 && y < 0.14 ? '#ffffff' : '#e8a88a', xf(0, 0.12, 0.32)); b.add(G.cone(0.07, 0.16, 7), '#ffffff', xf(0, 0.08, 0.44, Math.PI / 2)); b.add(G.sph(0.03, 6, 5), '#2b3a52', xf(0, 0.1, 0.61)); for (const s of [-1, 1]) { b.add(G.cone(0.07, 0.2, 4), '#e8a88a', xf(s * 0.1, 0.23, 0.3, 0, 0, s * -0.25)); b.add(G.sph(0.022, 6, 5), '#2b3a52', xf(s * 0.08, 0.15, 0.47)); b.add(G.sph(0.05, 6, 5), '#8a6f66', xf(s * 0.1, -0.16, 0.16)); } const m = b.build({ receive: false, material: M }); inner.add(m); const tl = new Builder(); tl.add(new THREE.SphereGeometry(0.14, 10, 8).scale(0.9, 0.9, 2), (x, y, z) => z < -0.32 ? '#ffffff' : '#e8a88a', xf(0, 0, -0.2)); const tg = new THREE.Group(); tg.position.set(0, 0.04, -0.24); tg.add(tl.build({ receive: false, material: M })); inner.add(tg); const w = [-1, 1].map(s => { const p = new THREE.Group(), q = wing(0.6, 0.4, '#fff3ea'); q.scale.x = s; p.position.set(s * 0.1, 0.12, 0); p.add(q); inner.add(p); return { p, s }; }); anim = (t, sp) => { tg.rotation.set(0.3 + Math.sin(t * 2.4) * 0.2, Math.sin(t * 3.1) * 0.45, 0); w.forEach(q => { q.p.rotation.z = q.s * (0.35 + Math.sin(t * (10 + sp * 6)) * 0.55); }); }; }
  g.anim = anim; return g;
}
