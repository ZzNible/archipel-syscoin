// "La Luciole": the flying skiff. A smooth hull of pale lacquer and light oak, one tall white sail, two slender foils that carry it in the air,
// and at the bow, in a cup of glass, the golden pearl: our payment, the thread of the whole story and the only golden thing at sea.
import { THREE, G, Builder, xf, glow, lum, canvasTex, logoTex, mesh, rng } from './core/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { patch, uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { clamp, damp, lerp, smooth } from './core/noise.js';
import { track } from './core/lamps.js';
import { sitter } from './core/people.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;

// ---------- what the player can choose at the boatyard ----------
/** lacquer: [below the line, the line, above the line, 1 if the lower half is bare oak] */
export const HULLS = { bois: ['#d9b588', '#c6a260', '#f8f4ec', 1], ivoire: ['#efe4d0', '#c6a260', '#fbf7ee', 0], corail: ['#f7eee2', '#c6a260', '#ec9a86', 0], menthe: ['#f4f1e6', '#c6a260', '#a9cdb4', 0], nuit: ['#efe7da', '#c6a260', '#2c4a85', 0], glycine: ['#f5f0ea', '#c6a260', '#b9b4cf', 0] };
/** the wake: a thin line of foam, and what flies out of it. n: how much of it */
export const TRAILS = { lueurs: { kind: 0, c: ['#ffffff', '#eef8fb'], add: 0, grav: -1.6, size: 0.09, n: 0.45, k: 1 }, bulles: { kind: 2, c: ['#e4f5fb', '#ffffff', '#cfeef0'], grav: 0.6, size: 0.3, n: 0.5, k: 1 }, feuilles: { kind: 5, c: ['#a9c487', '#c7d9a4', '#8fb08a'], add: 0, grav: -0.8, size: 0.27, spin: 3, n: 0.45, k: 1 }, petales: { kind: 3, c: ['#f8d5d2', '#ffffff', '#f1b9b6'], add: 0, grav: -0.7, size: 0.26, spin: 3, n: 0.5, k: 1 }, papier: { kind: 7, c: ['#ffffff', '#dcecf6', '#f3ead9'], add: 0, grav: -1, size: 0.19, spin: 6, n: 0.45, k: 1 }, etoiles: { kind: 1, c: ['#ffffff', '#dbe8ff'], size: 0.27, spin: 2, n: 0.45 } };

/** the lantern and the pennants have left the boat; the boatyard still knows their names */
export const LAMPS = {}, FLAGS = {};

// ---------- the sail ----------
const SAIL = { y0: 1.9, y1: 4.5, w: 1.95 }, chord = s => SAIL.w * Math.pow(Math.max(0, 1 - Math.pow(s, 2.15)), 0.6);
/** the mast bends backwards like a reed */
const MAST = new THREE.CatmullRomCurve3([V3(0, 1.78, 0.17), V3(0, 2.7, 0.13), V3(0, 3.7, -0.02), V3(0, 4.62, -0.32)]);
const luff = (() => { const L = MAST.getPoints(60); return (y, o) => { let i = 0; while (i < 59 && L[i + 1].y < y) i++; return o.copy(L[i]).lerp(L[i + 1], clamp((y - L[i].y) / (L[i + 1].y - L[i].y))); }; })();
/** sail drawings: the cloth stays white, one soft colour, one motif, a lot of air. w wide, h high, the head at the top, the mast on the left */
const cloth0 = (x, w, h, foot = '#f3f1ea') => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#fdfcf8'); g.addColorStop(1, foot); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const dot = (x, X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
const star = (x, X, Y, r) => { x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * r, Y + Math.sin(a) * r); x.quadraticCurveTo(X, Y, X + Math.cos(b) * r, Y + Math.sin(b) * r); } x.fill(); };
export const SAILS = {
  luciole(x, w, h = w) { cloth0(x, w, h); x.save(); x.translate(w * 0.37, h * 0.36); x.scale(w / 512, w / 512); x.strokeStyle = '#8ea6c4'; x.lineWidth = 5; x.lineCap = 'round'; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * 5, 6); x.bezierCurveTo(k * 26, -34, k * 58, -32, k * 50, -10); x.bezierCurveTo(k * 44, 8, k * 20, 12, k * 5, 6); x.stroke(); } x.fillStyle = '#8ea6c4'; dot(x, 0, 24, 9); x.restore(); },
  raies(x, w, h = w) { cloth0(x, w, h); x.fillStyle = '#9cc3dd'; for (let i = 0, y = h; i < 7; i++) { const t = h * (0.062 - i * 0.0075); y -= t; x.globalAlpha = 0.95 - i * 0.09; x.fillRect(0, y, w, t); y -= h * 0.036; } x.globalAlpha = 1; },
  spirale(x, w, h = w) { cloth0(x, w, h, '#eaf1fb'); const s = Math.round(w * 0.4), c = document.createElement('canvas'); c.width = c.height = s; const y = c.getContext('2d'); y.drawImage(logoTex().image, 0, 0, s, s); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#5b8be0'; y.fillRect(0, 0, s, s); x.drawImage(c, w * 0.16, h * 0.42 - s / 2); },
  vagues(x, w, h = w) { cloth0(x, w, h); [['#d3ecef', 0.44], ['#abd8e0', 0.31], ['#7fbfcf', 0.19], ['#5aa6bf', 0.08]].forEach(([c, k], i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let X = 0; X <= w; X += 6) x.lineTo(X, h * (1 - k) - Math.sin(X / w * 7 + i * 1.9) * h * 0.022); x.lineTo(w, h); x.fill(); }); },
  soleil(x, w, h = w) { cloth0(x, w, h, '#fdf3ea'); const r = w * 0.36, g = x.createLinearGradient(0, h * 0.75 - r, 0, h * 0.75 + r); g.addColorStop(0, '#ffd2b4'); g.addColorStop(1, '#f39f8c'); x.fillStyle = g; dot(x, w * 0.46, h * 0.75, r); },
  fleurs(x, w, h = w) { cloth0(x, w, h); const R = rng(12); for (let i = 0; i < 17; i++) { const k = i / 17, X = w * (0.12 + R() * 0.8), Y = h * (0.98 - k * k * 0.62 - R() * 0.06), r = w * (0.062 - k * 0.022); x.save(); x.translate(X, Y); x.rotate(R() * 6); if (i % 3 === 2) { x.fillStyle = '#b7cd9b'; x.beginPath(); x.ellipse(0, 0, r * 0.36, r, 0, 0, 7); x.fill(); } else { x.fillStyle = i % 2 ? '#f6c5c1' : '#f0a9a6'; for (let p = 0; p < 5; p++) { x.rotate(TAU / 5); x.beginPath(); x.ellipse(0, -r * 0.6, r * 0.36, r * 0.52, 0, 0, 7); x.fill(); } x.fillStyle = '#fff8ef'; dot(x, 0, 0, r * 0.2); } x.restore(); } },
  empreinte(x, w, h = w) { cloth0(x, w, h); x.strokeStyle = '#9db0cd'; x.lineWidth = w * 0.013; x.lineCap = 'round'; for (let i = 0; i < 11; i++) { const r = w * (0.05 + i * 0.043), a = i * 1.7; x.setLineDash([r * 2.6, r * 0.34]); x.lineDashOffset = a * r; x.beginPath(); x.ellipse(w * 0.45, h * 0.66, r * 0.82, r, -0.25, 0, TAU); x.stroke(); } x.setLineDash([]); },
  etoiles(x, w, h = w) { cloth0(x, w, h); const g = x.createLinearGradient(0, h, 0, h * 0.2); g.addColorStop(0, '#27457f'); g.addColorStop(0.5, 'rgba(74,113,172,.86)'); g.addColorStop(1, 'rgba(160,190,226,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const R = rng(33); x.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const k = Math.sqrt(R()), X = w * (0.05 + R() * 0.9), Y = h * (0.42 + k * 0.55); x.globalAlpha = 0.55 + R() * 0.45; if (i % 4) dot(x, X, Y, w * (0.004 + R() * 0.004)); else star(x, X, Y, w * (0.03 + R() * 0.02)); } x.globalAlpha = 1; },
};
/** the drawing, then what a sailmaker adds: seams, battens and a hem that follows the curve of the cloth */
const sailTex = id => canvasTex(512, 684, (x, w, h) => {
  x.save(); (SAILS[id] || SAILS.luciole)(x, w, h); x.restore(); const at = s => [chord(s) / SAIL.w * w, (1 - s) * h];
  for (const s of [0.17, 0.36, 0.55, 0.73]) { const [X, Y] = at(s); x.strokeStyle = 'rgba(70,92,124,.20)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, Y + h * 0.018); x.lineTo(X, Y); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, Y + h * 0.018 + 4); x.lineTo(X, Y + 4); x.stroke(); }
  x.strokeStyle = 'rgba(70,92,124,.16)'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 60; i++) { const [X, Y] = at(i / 60 * 0.985); x.lineTo(X - 15, Y); } x.stroke(); x.fillStyle = 'rgba(70,92,124,.13)'; x.fillRect(0, 0, 13, h); x.fillRect(0, h - 12, w, 3);
});
/** white cloth: when the sun is behind it, the light comes through */
const clothMat = (map, color = '#ffffff', through = 0.42) => patch(new THREE.MeshLambertMaterial({ map, color, side: THREE.DoubleSide }), { rim: 0, key: 'cloth' + through, extraFrag: `{ float t = clamp(-dot(sysN, uKeyDir)*0.9 + 0.1, 0.0, 1.0); outgoingLight += diffuseColor.rgb * uKeyCol * t * ${through.toFixed(2)} * (0.35 + 0.65*sysSh); }` });

// ---------- hull ----------
const Z0 = -2.25, Z1 = 2.5, FLOOR = -0.24, PIT = { z: -0.78, l: 1.06, w: 0.54, p: 2.6 };
/** one slice of the hull. u: 0 stern, 1 bow */
function sec(u) { const s = 2 * u - 1, a = Math.abs(s), f = s > 0, top = 0.12 + (f ? 0.42 * Math.pow(a, 2.4) : 0.16 * Math.pow(a, 2.3)); return { z: lerp(Z0, Z1, u), w: 0.86 * (f ? Math.pow(1 - Math.pow(a, 2.05), 0.92) : Math.pow(1 - Math.pow(a, 3), 0.62)), top, keel: lerp(-0.52, top - 0.03, Math.pow(a, f ? 4.6 : 4)) }; }
const uOf = z => (z - Z0) / (Z1 - Z0), pit = z => { const q = Math.abs((z - PIT.z) / PIT.l); return q < 1 ? PIT.w * Math.pow(1 - Math.pow(q, PIT.p), 1 / PIT.p) : 0; }, deckY = (S, x) => S.top + 0.012 + 0.05 * (1 - (S.w > 1e-3 ? (x / S.w) ** 2 : 1));
const skin = (u, v, o = 0) => { const S = sec(u), f = Math.abs(v) * Math.PI / 2, sn = Math.pow(Math.sin(f), 0.92), cs = Math.pow(Math.cos(f), 1.15); return [Math.sign(v) * (S.w * sn + o * sn), S.top - (S.top - S.keel) * cs - o * cs, S.z]; };

/** a sheet of points: f(u, v) gives [x, y, z], k(u, v, p) gives [matter, its coordinate, shade]. turn: the other face looks outside */
function sheet(U, V, f, k, turn = false) {
  const p = [], a = [], ix = [], n = V.length; U.forEach((u, i) => V.forEach((v, j) => { const q = f(u, v); p.push(...q); a.push(...k(u, v, q)); if (i && j) { const d = i * n + j, c = d - 1, b = d - n, e = b - 1; turn ? ix.push(e, c, b, b, c, d) : ix.push(e, b, c, b, d, c); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** any geometry of the engine, made of one matter */
const part = (g, id, m, shade = 1, y = null) => { if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = id; a[i * 3 + 1] = y ? y(p.getX(i), p.getY(i), p.getZ(i)) : p.getX(i) + p.getY(i); a[i * 3 + 2] = shade; } g.setAttribute('aK', new THREE.BufferAttribute(a, 3)); return g; };
/** tube along points, thick at one end and fine at the other; flat < 1 squeezes it */
function reed(pts, r0, r1, seg = 24, sides = 8) { const cv = pts.getPoint ? pts : new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, seg, 1, sides), p = g.attributes.position, q = V3(); for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, q); const r = lerp(r0, r1, i / seg); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } } return g; }
const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), n), span = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const LACQUER = 0, DECK = 1, OAK = 2, BRASS = 3, BLADE = 4;

const uHull = { uHullLow: { value: C('#d9b588') }, uHullLine: { value: C('#c6a260') }, uHullUp: { value: C('#f8f4ec') }, uHullOak: { value: 1 } };
/** one material for the whole boat: lacquer, oak and brass are told apart by an attribute, so that everything that does not move is one draw call */
function boatMat(uni) {
  const m = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0 }), { rim: 0.12, key: 'skiff', extraVert: 'vK = aK;', uni, pars: `varying vec3 vK; uniform vec3 uHullLow, uHullLine, uHullUp; uniform float uHullOak;
    vec3 oak(float along, float across){ float a = texture2D(tNoise, vec2(along*0.055, across*0.83)).r, b = texture2D(tNoise, vec2(along*0.21 + 0.3, across*3.1)).r; return mix(vec3(0.60,0.415,0.225), vec3(0.80,0.625,0.405), clamp(a*0.75 + b*0.45, 0.0, 1.0)); }`, surf: `
    vec3 c = uHullUp; float ro = 0.24, me = 0.0;
    if (vK.x < 0.5) { float fw = max(fwidth(vK.y), 1e-4), low = 1.0 - smoothstep(-fw, fw, vK.y - 0.60), l = 1.0 - smoothstep(0.011, 0.011 + fw*1.4, abs(vK.y - 0.60)); vec3 lo = mix(uHullLow, oak(vOP.z, vOP.y + abs(vOP.x)*0.5)*1.04, uHullOak); c = mix(c, lo, low); ro = mix(ro, mix(0.30, 0.46, uHullOak), low); c = mix(c, uHullLine, l); me = l*0.9; ro = mix(ro, 0.30, l); }
    else if (vK.x < 1.5) { float q = vK.y/0.088, n = floor(q), f = abs(fract(q) - 0.5), fw = max(fwidth(q), 1e-4); c = oak(vOP.z + n*1.7, vK.y) * (0.94 + 0.12*fract(sin(n*12.98)*43758.5)); float l = smoothstep(0.5 - 0.045 - fw, 0.5 - 0.02, f) * (1.0 - smoothstep(0.35, 0.9, fw)); c = mix(c, vec3(0.25,0.17,0.11), l*0.62); ro = 0.55; }
    else if (vK.x < 2.5) { c = oak(vOP.z + vOP.y, vK.y); ro = 0.44; }
    else if (vK.x < 3.5) { c = uHullLine; me = 0.9; ro = 0.32; }
    float dry = smoothstep(0.95, 0.30, vWP.y + (texture2D(tNoise, vWP.xz*0.06).r-0.5)*0.9); // the tide mark of the rocks is not for us
    diffuseColor.rgb = c * vK.z / mix(vec3(1.0), vec3(0.70,0.69,0.67), dry); roughnessFactor = ro / (1.0-0.55*dry); metalnessFactor = me;` });
  const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.vertexShader = 'attribute vec3 aK; varying vec3 vK;\n' + sh.vertexShader; }; return m;
}

function hullGeo() {
  const L = [], ring = [...span(40), ...[0, 0.004, 0.014, 0.034, 0.07, 0.13].flatMap(k => [uOf(PIT.z - PIT.l * (1 - k)), uOf(PIT.z + PIT.l * (1 - k))])].sort((a, b) => a - b);
  // the shell, in one piece from one side to the other
  L.push(sheet(span(46), span(26, -1, 1), (u, v) => skin(u, v), (u, v, q) => [LACQUER, Math.pow(Math.abs(v), 0.9), lerp(0.80, 1, smooth(-0.5, 0.05, q[1]))]));
  // the deck: planks bent along the rail, open around the helm
  for (const s of [1, -1]) L.push(sheet(ring, span(4), (u, v) => { const S = sec(u), x = lerp(Math.min(pit(S.z), S.w), S.w, v); return [s * x, deckY(S, x), S.z]; }, (u, v, q) => { const S = sec(u), e = S.w - Math.abs(q[0]); return [DECK, e, lerp(0.86, 1, clamp(e * 9))]; }, s > 0));
  // the well where one stands
  const loop = t => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / PIT.p; return [Math.sign(c) * Math.pow(Math.abs(c), e) * PIT.w, PIT.z + Math.sign(s) * Math.pow(Math.abs(s), e) * PIT.l]; };
  L.push(sheet(span(56), [0, 0.25, 0.6, 0.85, 1], (t, v) => { const [x, z] = loop(t), S = sec(uOf(z)), k = 1 - 0.10 * smooth(0.5, 1, v); return [x * k, lerp(deckY(S, x), FLOOR, v), PIT.z + (z - PIT.z) * k]; }, (t, v, q) => [OAK, q[1], lerp(0.92, 0.52, v)]));
  L.push(sheet(span(20, -0.905, 0.905), span(6, -1, 1), (u, v) => { const z = PIT.z + u * PIT.l; return [v * pit(z) * 0.93, FLOOR + 0.004, z]; }, (u, v, q) => [DECK, q[0] + 0.044, 0.60 - 0.12 * Math.abs(v)], true));
  const lip = new THREE.CatmullRomCurve3(span(44).slice(0, -1).map(t => { const [x, z] = loop(t); return V3(x, deckY(sec(uOf(z)), x) + 0.012, z); }), true); L.push(part(new THREE.TubeGeometry(lip, 72, 0.021, 7, true), OAK));
  // the rail, one line around the boat
  const rail = [...span(26, 0.004, 0.996).map(u => [u, 1]), ...span(26, 0.996, 0.004).map(u => [u, -1])].map(([u, s]) => { const S = sec(u); return V3(s * (S.w + 0.006), S.top + 0.02, S.z); }); L.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail, true), 132, 0.031, 8, true), OAK, null, 1.02, (x, y, z) => x * 0.2 + y));
  // two reeds of oak rise from the sides, meet and become the mast: from the helm, the pearl shines between them
  for (const s of [1, -1]) L.push(part(reed([V3(s * 0.80, 0.13, 0.52), V3(s * 0.73, 0.78, 0.50), V3(s * 0.42, 1.40, 0.36), V3(s * 0.02, 1.80, 0.17)], 0.033, 0.024, 26, 9), OAK)); L.push(part(reed(MAST, 0.034, 0.011, 30, 9), OAK));
  L.push(part(new THREE.TorusGeometry(0.046, 0.013, 8, 24).rotateX(Math.PI / 2), BRASS, xf(0, 1.80, 0.17))); L.push(part(new THREE.SphereGeometry(0.022, 12, 10), BRASS, xf(0, 4.63, -0.325)));
  // a tiller, and at the bow the foot that carries the cup
  L.push(part(reed([V3(0, 0.36, -2.0), V3(0.03, 0.47, -1.75), V3(0.14, 0.50, -1.42)], 0.022, 0.015, 14, 7), OAK)); const B = sec(uOf(BOW.z)), y = deckY(B, 0); BOW.y = y + 0.235;
  L.push(part(lathe([[0, 0], [0.10, 0], [0.094, 0.014], [0.05, 0.026], [0.026, 0.06], [0.021, 0.14], [0.032, 0.185], [0.075, 0.212], [0.125, 0.235], [0.128, 0.242], [0.116, 0.243], [0, 0.222]]), BRASS, xf(0, y - 0.006, BOW.z)));
  return mergeGeometries(L);
}
/** where the payment stands: y is the top of its foot */
const BOW = { z: 1.98, y: 0.6 };

/** a foil: a slender blade that leaves the hull, dips, and lifts its tip like a wing. Root at the origin, tip towards +x */
function foilGeo() {
  const c = s => 0.44 * Math.pow(Math.max(0, 1 - Math.pow(s, 2.4)), 0.72) + 0.015, P = (s, a) => { const w = c(s), e = Math.cos(a), t = Math.sin(a) * w * 0.058 * (1 + 0.6 * e); return [s * 2.05, -0.40 * s + 0.86 * s ** 3 + t, -0.34 * s ** 1.6 + e * w / 2]; };
  return sheet(span(20), span(14), (s, v) => P(s, v * TAU), (s, v) => [BLADE, s, 1]);
}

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
const glassMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms }, vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `${SKY_GLSL}\nuniform vec3 uKeyDir, uKeyCol; varying vec3 vN, vW; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.0) n = -n; float f = pow(1.0 - clamp(-dot(n, v), 0.0, 1.0), 2.4); vec3 r = reflect(v, n), c = mix(vec3(0.80,0.93,1.0), skyBase(normalize(vec3(r.x, abs(r.y) + 0.03, r.z)))*1.15, 0.55); float s = pow(max(dot(r, uKeyDir), 0.0), 160.0); gl_FragColor = vec4(c + uKeyCol*s, clamp(0.10 + 0.80*f + s, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
/** the golden pearl and what holds it: 0 a cup of glass, 1 a small block of blue glass, 2 the same block with its thin mint ring */
function payment() {
  const g = new THREE.Group(), pearl = mesh(new THREE.SphereGeometry(0.15, 32, 24), patch(new THREE.MeshStandardMaterial({ color: '#ffb72e', roughness: 0.24, metalness: 0.05, emissive: '#ff9a1a', emissiveIntensity: 0.5 }), { rim: 0.2, key: 'pearl', surf: 'float dry = smoothstep(0.95, 0.30, vWP.y + (texture2D(tNoise, vWP.xz*0.06).r-0.5)*0.9); diffuseColor.rgb /= mix(vec3(1.0), vec3(0.70,0.69,0.67), dry);' }), { receive: false });
  const cup = mesh(lathe([[0.03, 0], [0.09, 0.012], [0.155, 0.05], [0.195, 0.115], [0.205, 0.19], [0.2, 0.245], [0.193, 0.247], [0.197, 0.19], [0.187, 0.12], [0.148, 0.058], [0.085, 0.02], [0.0, 0.01]], 40), glassMat(), { cast: false, receive: false }); cup.renderOrder = 3; pearl.position.y = 0.168;
  const bm = blockMat(), block = mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.115), bm, { receive: false }), mint = new THREE.MeshBasicMaterial({ color: lum('#4fe3b5', 1.25) }), ring = new THREE.Group(); ring.add(mesh(new THREE.TorusGeometry(0.8, 0.024, 10, 72).rotateX(Math.PI / 2), mint, { cast: false, receive: false })); { const c = mesh(new RoundedBoxGeometry(0.17, 0.13, 0.09, 3, 0.04), mint, { cast: false, receive: false }); c.position.z = -0.8; ring.add(c); } block.add(ring);
  const halo = glow('#ffb347', 1.5, 0.4); halo.position.y = 0.2; halo.renderOrder = 4; g.add(pearl, cup, block, halo); const st = { n: 0, b: 0, l: 0, pop: 0, /** the pearl leaves its cup and comes close to the eye: 0..1, and where it goes */ up: 0, rise: 0 };
  /** n: 0, 1 or 2; still: without the little ceremony */
  g.hold = (n, still) => { if (n === st.n && !still) return; if (!still && n > st.n) st.pop = 1; st.n = n; if (still) { st.b = n > 0 ? 1 : 0; st.l = n > 1 ? 1 : 0; } }; g.state = st;
  g.animate = (t, dt) => {
    st.b = damp(st.b, st.n > 0 ? 1 : 0, 5, dt); st.l = damp(st.l, st.n > 1 ? 1 : 0, 5, dt); st.pop = damp(st.pop, 0, 1.6, dt); const b = st.b > 0.004, A = 0.43, k = A * smooth(0, 1, st.b) * (1 + 0.16 * Math.sin(st.pop * Math.PI)); block.visible = b; cup.visible = pearl.visible = st.b < 0.6; cup.scale.setScalar(1 - smooth(0, 0.6, st.b) * 0.5);
    if (b) { block.scale.setScalar(Math.max(k, 1e-3)); block.position.y = 0.03 + A / 2 + Math.sin(t * 1.7) * 0.012; block.rotation.y = Math.sin(t * 0.6) * 0.10; bm.uniforms.uLock.value = st.l; ring.visible = st.l > 0.01; ring.scale.setScalar(lerp(1.7, 1, smooth(0, 1, st.l))); }
    st.up = damp(st.up, st.rise, st.rise ? 2.4 : 4.6, dt); { const e = smooth(0, 1, st.up); pearl.position.y = 0.168 + e * (0.62 + Math.sin(t * 1.3) * 0.02); pearl.scale.setScalar(1 + 0.75 * e); halo.position.y = 0.2 + 0.6 * e; }
    const n = uniforms.uNight.value; halo.material.opacity = (0.26 + 0.30 * n) * (1 - 0.86 * st.b) + st.pop * 0.4; halo.scale.setScalar(1.25 + 0.5 * n + st.pop * 1.4 + Math.sin(t * 1.9) * 0.04);
  }; g.hold(0, true); return g;
}

let shapes = null; const shape = () => shapes ||= { hull: hullGeo(), foil: foilGeo() };

export function skiff() {
  const g = new THREE.Group(), uni = Object.fromEntries(Object.entries(uHull).map(([k, v]) => [k, { value: v.value.isColor ? v.value.clone() : v.value }])), M = boatMat(uni), S = shape(), hull = mesh(S.hull, M); g.add(hull);
  const foils = [1, -1].map(s => { const p = new THREE.Group(), m = mesh(S.foil, M, { receive: false }); if (s < 0) { m.geometry = foilMirror(S); } p.position.set(s * 0.72, -0.06, 0.18); p.add(m); g.add(p); return { p, s, L: 2.05, m }; });
  // the sail: its luff is held by the mast, the rest follows the wind a little late
  const NS = 22, NC = 10, SS = span(NS).map(v => 1 - Math.pow(1 - v, 1.45)), CC = span(NC), pos = new Float32Array((NS + 1) * (NC + 1) * 3), uv = [], ix = []; SS.forEach((s, i) => CC.forEach((c, j) => { uv.push(c * chord(s) / SAIL.w, s); if (i && j) { const d = i * (NC + 1) + j; ix.push(d - NC - 2, d - NC - 1, d - 1, d - NC - 1, d, d - 1); } }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix); const sail = mesh(sg, clothMat(sailTex('luciole'))); sail.frustumCulled = false; g.add(sail);
  const boom = mesh(part(new THREE.CylinderGeometry(0.015, 0.02, 1, 8).translate(0, 0.5, 0).rotateX(-Math.PI / 2), OAK), M, { receive: false }); boom.position.set(0, SAIL.y0 - 0.02, 0.165); g.add(boom);
  const pay = payment(); pay.position.set(0, BOW.y, BOW.z); g.add(pay); g.pay = pay; const light = new THREE.PointLight('#ffbe63', 0, 9, 1.8); light.position.set(0, BOW.y + 0.55, BOW.z - 0.25); g.add(track(light));
  const P = pilot(); P.g.position.set(-0.02, FLOOR, -1.2); g.add(P.g); g.pilot = P;
  // sockets used by the trails and the parcel; tips: where the foils cut the air
  g.tips = foils; const tail = new THREE.Group(); tail.position.set(0, 0.1, Z0 - 0.1); g.add(tail); g.tail = tail; const cargo = new THREE.Group(); cargo.position.set(0, 0.24, 1.18); g.add(cargo); g.cargo = cargo;
  const w = { a: 0.3, v: 0, side: 1, belly: 1, out: 1, flex: 0, t: 0 }, q = V3(), a = V3(), b = V3(), Y = V3(0, 0, -1);
  const trim = (t, sp, still) => { for (let i = 0, k = 0; i <= NS; i++) { const s = SS[i]; luff(lerp(SAIL.y0, SAIL.y1, s), q); const ch = chord(s), th = w.a + w.belly * 0.13 * s + Math.sin(t * 2.3 - s * 2.4) * 0.018, sn = Math.sin(th), cs = Math.cos(th), rise = 0.10 * (1 - s) ** 3; for (let j = 0; j <= NC; j++) { const c = CC[j], e = c * ch, n = w.belly * 0.125 * ch * Math.sin(Math.PI * Math.pow(c, 0.7)) + Math.sin(c * 8 - t * (5 + sp * 5) + s * 4) * 0.018 * c * c * still; pos[k++] = q.x + sn * e + cs * n; pos[k++] = q.y + rise * c * c; pos[k++] = q.z - cs * e + sn * n; } } sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); };
  /** t: seconds, sp: speed 0..1, F: { turn, climb, boost, brake, dock } from the flight model */
  g.animate = (t, sp, F = {}) => {
    const dt = clamp(t - w.t, 0, 0.1); w.t = t; const turn = F.turn || 0, climb = F.climb || 0, bo = F.boost || 0, dock = F.dock || 0;
    // the sail swings to the outside of the turn, with the weight of real cloth: a spring, a little overshoot, no jump
    if (Math.abs(turn) > 0.22) w.side = turn > 0 ? -1 : 1; const goal = w.side * (0.40 + Math.abs(turn) * 0.22 + dock * 0.08 - bo * 0.12), r = Math.min(dt, 0.05); w.v += ((goal - w.a) * 17 - w.v * 4.4) * r; w.a += w.v * r; w.belly = damp(w.belly, clamp(w.a * 4, -1, 1) * (0.72 + 0.28 * sp + bo * 0.2), 5, dt); trim(t, sp, uniforms.uWind.value * (1.1 - 0.5 * sp));
    { const k = (NC + 1) * 3 - 3; a.copy(boom.position); b.set(pos[k], pos[k + 1] - 0.02, pos[k + 2]).sub(a); boom.scale.z = b.length() + 0.05; boom.quaternion.setFromUnitVectors(Y, b.normalize()); }
    // the foils come out of the hull when it flies and slide back in when it floats
    w.out = damp(w.out, dock ? 0 : 1, 3.2, dt); w.flex = damp(w.flex, climb * 0.12 + bo * 0.05 + (F.bump || 0) * 0.2, 5, dt); for (const f of foils) { f.p.visible = w.out > 0.02; f.p.scale.set(Math.max(w.out, 0.02), 1, lerp(0.7, 1, w.out)); f.p.rotation.set(-climb * 0.10 - turn * f.s * 0.10, f.s * bo * 0.16, f.s * (0.05 + w.flex + Math.sin(t * 1.5) * 0.018) - turn * 0.05); }
    pay.animate(t, dt); light.intensity = (0.25 + 3.2 * uniforms.uNight.value) * (1 - 0.3 * pay.state.b); P.animate(t, dt, sp, F);
  };
  /** changes the looks: { sail, hull } */
  g.dress = (o = {}) => {
    if (o.sail && o.sail !== g._sail) { const old = sail.material.map; if (g._sail || o.sail !== 'luciole') { sail.material.map = sailTex(o.sail); old?.dispose(); } g._sail = o.sail; }
    if (o.hull) { const [lo, li, up, gr] = HULLS[o.hull] || HULLS.bois; uni.uHullLow.value.set(lo); uni.uHullLine.value.set(li); uni.uHullUp.value.set(up); uni.uHullOak.value = gr; }
  };
  /** what the payment travels in: 0 the cup, 1 the block, 2 the locked block */
  g.hold = (n, still) => pay.hold(n, still);
  /** modest devices: the boom is not drawn */
  g.lite = v => { boom.visible = !v; };
  g.dress({ hull: 'bois', sail: 'luciole' }); g.animate(0.01, 0); return g;
}
/** the same blade for the other side: mirrored in the geometry, so that its light stays right */
function foilMirror(S) { if (S.liof) return S.liof; const g = S.foil.clone(), p = g.attributes.position, i = g.index.array.slice(); for (let k = 0; k < p.count; k++) p.setX(k, -p.getX(k)); for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } g.setIndex([...i]); g.computeVertexNormals(); return S.liof = g; }

/** Nova at the helm: the same person as in the lessons, so that she can also turn her head and talk when the boat waits at the quay */
function pilot() {
  const g = new THREE.Group(), me = sitter('nova'), S = { lean: 0, turn: 0 }; me.scale.setScalar(0.72); g.add(me);
  return { g, me, emote: k => me.emote(k), /** world point to look at, or null */ look: p => me.look(p), animate(t, dt, sp, F) { S.turn = damp(S.turn, F.turn || 0, 5, dt); S.lean = damp(S.lean, clamp((F.boost || 0) * 0.16 + sp * 0.07 - (F.climb || 0) * 0.14, -0.2, 0.3), 4, dt); g.rotation.set(S.lean, 0, S.turn * 0.12); } };
}

/** the skiff of your best run: a hull and a sail made of light */
export function ghostSkiff(color = '#bfe0ff') {
  const L = [sheet(span(20), span(12, -1, 1), (u, v) => skin(u, v), () => [0, 0, 1]), sheet(span(12), span(5), (s, c) => { const q = luff(lerp(SAIL.y0, SAIL.y1, s), V3()), e = c * chord(s); return [q.x + 0.28 * e + 0.1 * chord(s) * Math.sin(Math.PI * c), q.y, q.z - 0.96 * e]; }, () => [0, 0, 1])];
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: lum(color, 1.1) }, k: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.0); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f=1.0-abs(dot(normalize(vN),vV)); gl_FragColor=vec4(c,(0.10+0.55*pow(clamp(f,0.0,1.0),1.8))*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const g = new THREE.Group(); g.add(mesh(mergeGeometries(L), m, { cast: false, receive: false })); g.userData.mat = m; g.rotation.order = 'YXZ'; g.scale.setScalar(1.15); return g;
}

/** a small friend that flies beside the boat */
export const PALS = ['aucun', 'mouette', 'poisson', 'grue', 'nuage', 'renard'];
export function companion(id) {
  if (!id || id === 'aucun') return null; const g = new THREE.Group(), b = new Builder(), inner = new THREE.Group(); g.add(inner); g.rotation.order = 'YXZ'; let anim = () => {}; const M = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0.2 });
  const wing = (L, W, c, tip = c) => { const s = new THREE.Shape(); s.moveTo(0, W * 0.5); s.quadraticCurveTo(L * 0.5, W * 0.72, L, W * 0.05); s.quadraticCurveTo(L * 0.5, -W * 0.15, 0, -W * 0.5); const q = new Builder(); q.add(new THREE.ShapeGeometry(s, 5).rotateX(Math.PI / 2), x => x > L * 0.72 ? tip : c); return q.build({ receive: false, material: M }); };
  if (id === 'mouette') { b.add(new THREE.SphereGeometry(0.2, 12, 9).scale(0.8, 0.78, 1.9), (x, y) => y < 0 ? '#e9eef2' : '#ffffff'); b.add(G.sph(0.13, 10, 8), '#ffffff', xf(0, 0.12, 0.38)); b.add(G.cone(0.045, 0.2, 6), '#e9a48c', xf(0, 0.1, 0.48, Math.PI / 2)); for (const s of [-1, 1]) b.add(G.sph(0.022, 6, 5), '#2b3a52', xf(s * 0.09, 0.15, 0.46)); b.add(G.cone(0.13, 0.32, 5), '#e7ecfa', xf(0, 0, -0.3, -Math.PI / 2, 0, 0, 1, 1, 0.3)); inner.add(b.build({ receive: false, material: M })); const w = [-1, 1].map(s => { const p = new THREE.Group(), q = wing(0.95, 0.36, '#ffffff', '#7f93ad'); q.scale.x = s; p.position.set(s * 0.12, 0.06, 0.08); p.add(q); inner.add(p); return { p, s }; }); anim = (t, sp) => { const k = Math.sin(t * (6 + sp * 5)) * (Math.sin(t * 0.7) > 0.1 ? 0.6 : 0.12) + 0.15; w.forEach(q => { q.p.rotation.z = q.s * k; }); }; }
  if (id === 'poisson') { const seg = []; for (let i = 0; i < 5; i++) { const q = new Builder(), r = [0.17, 0.22, 0.19, 0.12, 0.06][i], r2 = [0.22, 0.19, 0.12, 0.06, 0.02][i]; q.add(new THREE.CylinderGeometry(r, r2, 0.2, 18, 1, false).rotateX(Math.PI / 2).scale(0.72, 1.15, 1), i % 2 ? '#ffffff' : '#9cc9d6'); if (i === 0) { q.add(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.72, 1.15, 1), '#ffffff', xf(0, 0, 0.18)); for (const s of [-1, 1]) q.add(G.sph(0.035, 7, 6), '#2b3a52', xf(s * 0.115, 0.05, 0.12)); } if (i === 4) { q.add(new THREE.ConeGeometry(0.24, 0.36, 4).rotateX(Math.PI / 2).scale(0.22, 1.2, 1), '#9cc9d6', xf(0, 0, -0.2)); } if (i === 1) for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.12, 0.34, 4).scale(1, 1, 0.2), '#cfe6ec', xf(s * 0.24, -0.04, 0, 0, 0, s * 2)); const m = q.build({ receive: false, material: M }); inner.add(m); seg.push(m); } anim = t => { let x = 0; seg.forEach((m, i) => { const a = Math.sin(t * 5 - i * 0.8) * 0.09 * i; x += a * 0.6; m.position.set(x * 0.5, 0, 0.3 - i * 0.2); m.rotation.y = -a * 1.5; }); }; }
  if (id === 'grue') { b.add(new THREE.ConeGeometry(0.16, 0.6, 4).rotateX(Math.PI / 2), '#ffffff', xf(0, 0, 0)); b.add(new THREE.ConeGeometry(0.05, 0.6, 4), '#ffffff', xf(0, 0.2, 0.34, 0.7)); b.add(new THREE.ConeGeometry(0.045, 0.2, 4), '#e9a48c', xf(0, 0.38, 0.6, 2.0)); b.add(new THREE.ConeGeometry(0.06, 0.6, 4), '#fbeee8', xf(0, 0.12, -0.42, -0.9)); inner.add(b.build({ receive: false, material: M })); const w = [-1, 1].map(s => { const p = new THREE.Group(), q = wing(0.75, 0.52, '#ffffff', '#f6d3c8'); q.scale.x = s; p.position.set(s * 0.05, 0.08, 0); p.add(q); inner.add(p); return { p, s }; }); anim = (t, sp) => w.forEach(q => { q.p.rotation.z = q.s * (0.3 + Math.sin(t * (7 + sp * 4)) * 0.5); }); }
  if (id === 'nuage') { for (const [x, y, z, r] of [[0, 0, 0, 0.3], [0.28, -0.04, 0.02, 0.22], [-0.3, -0.05, 0, 0.23], [0.1, 0.16, -0.04, 0.22], [-0.12, 0.12, 0.06, 0.2], [0.02, -0.08, 0.16, 0.22]]) b.add(new THREE.SphereGeometry(r, 12, 9), (a, q) => C('#dfe8f2').lerp(C('#ffffff'), clamp(q * 1.6 + 0.6)), xf(x, y, z)); for (const s of [-1, 1]) { b.add(G.sph(0.03, 7, 6), '#2b3a52', xf(s * 0.1, 0, 0.36)); b.add(G.sph(0.035, 7, 6), '#f6c5c1', xf(s * 0.18, -0.06, 0.32, 0, 0, 0, 1, 0.6, 0.5)); } inner.add(b.build({ receive: false, material: M })); anim = t => { const k = Math.sin(t * 2.2) * 0.05; inner.scale.set(1 + k, 1 - k, 1 + k); }; }
  if (id === 'renard') { b.add(new THREE.SphereGeometry(0.19, 12, 9).scale(0.85, 0.85, 1.5), (x, y) => y < -0.07 ? '#ffffff' : '#e8a88a'); b.add(G.sph(0.17, 12, 9), (x, y, z) => z > 0.42 && y < 0.14 ? '#ffffff' : '#e8a88a', xf(0, 0.12, 0.32)); b.add(G.cone(0.07, 0.16, 7), '#ffffff', xf(0, 0.08, 0.44, Math.PI / 2)); b.add(G.sph(0.03, 6, 5), '#2b3a52', xf(0, 0.1, 0.61)); for (const s of [-1, 1]) { b.add(G.cone(0.07, 0.2, 4), '#e8a88a', xf(s * 0.1, 0.23, 0.3, 0, 0, s * -0.25)); b.add(G.sph(0.022, 6, 5), '#2b3a52', xf(s * 0.08, 0.15, 0.47)); b.add(G.sph(0.05, 6, 5), '#8a6f66', xf(s * 0.1, -0.16, 0.16)); } const m = b.build({ receive: false, material: M }); inner.add(m); const tl = new Builder(); tl.add(new THREE.SphereGeometry(0.14, 10, 8).scale(0.9, 0.9, 2), (x, y, z) => z < -0.32 ? '#ffffff' : '#e8a88a', xf(0, 0, -0.2)); const tg = new THREE.Group(); tg.position.set(0, 0.04, -0.24); tg.add(tl.build({ receive: false, material: M })); inner.add(tg); const w = [-1, 1].map(s => { const p = new THREE.Group(), q = wing(0.6, 0.4, '#fff3ea'); q.scale.x = s; p.position.set(s * 0.1, 0.12, 0); p.add(q); inner.add(p); return { p, s }; }); anim = (t, sp) => { tg.rotation.set(0.3 + Math.sin(t * 2.4) * 0.2, Math.sin(t * 3.1) * 0.45, 0); w.forEach(q => { q.p.rotation.z = q.s * (0.35 + Math.sin(t * (10 + sp * 6)) * 0.55); }); }; }
  g.anim = anim; return g;
}
