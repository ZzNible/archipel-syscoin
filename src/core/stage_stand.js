// What the model stands on (stage_model.js): a plinth of oak with its moulding, two turned columns of brass, a pair of rails for each floor and a board on top;
// and the plates, enamel melted in a frame of brass and held by two screws.
import { THREE, G, xf } from './kit.js';
import { patch } from './env.js';
import { clamp } from './noise.js';
import { C, once } from './stage_base.js';
import { ROOM_GLSL, piece, together, tool } from './stage_craft.js';
import { tier } from './stage_glass.js';

const shape = (P, N, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
/** a moulding that runs round a rectangle, mitred at its four corners. pts = [how far out, height] from the foot to the top, hx, hz = half the rectangle. A point told twice keeps its edge sharp */
function mould(pts, hx, hz) {
  const P = [], N = [], I = [], same = (a, b) => !a || !b || (a[0] === b[0] && a[1] === b[1]), n = pts.map((p, i) => { const a = same(pts[i - 1], p) ? p : pts[i - 1], b = same(pts[i + 1], p) ? p : pts[i + 1], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
  for (const [ux, uz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const o = P.length / 3, flip = ux > 0 || uz < 0; pts.forEach(([d, y], i) => { for (const e of [-1, 1]) { const out = (ux ? hx : hz) + d, w = e * ((ux ? hz : hx) + d); P.push(ux ? ux * out : w, y, ux ? w : uz * out); N.push(ux * n[i][0], n[i][1], uz * n[i][0]); } });
    for (let i = 0; i < pts.length - 1; i++) { if (same(pts[i], pts[i + 1])) continue; const a = o + i * 2; if (flip) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  } return shape(P, N, I);
}
/** one board of a floor, laid along x from z0 to z1: its two long edges are broken, so that a fine groove runs between two boards */
function plank(hx, z0, z1, y, b = 0.007) { const P = [], N = [], I = []; for (const [a, ya, c, yc, ny, nz] of [[z0, y - b, z0 + b, y, 0.707, -0.707], [z0 + b, y, z1 - b, y, 1, 0], [z1 - b, y, z1, y - b, 0.707, 0.707]]) { const o = P.length / 3; P.push(-hx, ya, a, -hx, yc, c, hx, ya, a, hx, yc, c); for (let i = 0; i < 4; i++) N.push(0, ny, nz); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } return shape(P, N, I); }

/** the stand. TOP = height of the board at the top, BACK = where the columns are, SIDE = how far outside the blocks, lamps = heights of the lanterns, arm = their way out of the column, floors = those of the model */
export function stand(W, port, { TOP, BACK, SIDE, lamps, arm, floors }) {
  const q = tier(), L = [], x1 = W / 2 + SIDE, H = TOP - 0.22, sides = [10, 14, 24][q], add = (g, kind, rub, x = 0, y = 0, z = 0, s = 0.03) => L.push(piece(g, kind, { rub, s, m: xf(x, y, z) }));
  const brass = (pts, x, y, z, rub = 0.35, n = sides) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n), 'bronze', rub, x, y, z), rod = (r, l) => G.cyl(r, r, l, q ? 10 : 8);
  // the plinth: a dark base, a hollow moulding, then the floor of boards. Each board has its own shade
  const hx = (W + 1.05) / 2, hz = 1.25, zc = -0.25, arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }), bend = [2, 4, 7][q], two = p => [p, p];
  add(mould([[0.125, -0.08], ...two([0.125, 0.052]), ...two([0.112, 0.066]), ...two([0.094, 0.066]), ...arc(0.094, 0.120, 0.072, 0.054, 270, 180, bend), ...two([0.010, 0.120])], hx, hz), 'wood', 0.82, 0, 0, zc);
  add(mould([...two([0.010, 0.120]), ...arc(-0.022, 0.152, 0.026, 0.032, -50, 0, bend >> 1), ...arc(-0.030, 0.206, 0.034, 0.034, 0, 90, bend)], hx, hz), 'wood', 0.30, 0, 0, zc);
  const ends = [-hz + 0.030, -0.66, -0.02, 0.60, hz - 0.030], shade = [0.48, 0.22, 0.42, 0.28]; for (let i = 0; i < 4; i++) add(plank(hx - 0.030, ends[i], ends[i + 1], 0.240), 'wood', shade[i], 0, 0, zc);
  const tx = (W + 1.0) / 2, tz = 0.575, ty = TOP - 0.02, tc = BACK + 0.42; add(mould([[-0.045, ty - 0.0375], ...arc(-0.022, ty - 0.0155, 0.022, 0.022, -90, 0, bend >> 1), ...arc(-0.026, ty + 0.0115, 0.026, 0.026, 0, 90, bend >> 1)], tx, tz), 'wood', 0.34, 0, 0, tc); add(plank(tx - 0.026, -tz + 0.026, 0.02, ty + 0.0375), 'wood', 0.44, 0, 0, tc); add(plank(tx - 0.026, 0.02, tz - 0.026, ty + 0.0375), 'wood', 0.26, 0, 0, tc);
  add(new THREE.PlaneGeometry(tx * 2 - 0.09, tz * 2 - 0.09).rotateX(Math.PI / 2), 'wood', 0.5, 0, ty - 0.0375, tc);
  // the columns: a foot in three rings, a slender shaft, a cup that carries the board
  for (const s of [-1, 1]) {
    const x = x1 * s; brass([[0.170, 0.238], [0.170, 0.262], [0.158, 0.276], [0.140, 0.286], [0.132, 0.318], [0.108, 0.352], [0.112, 0.366], [0.112, 0.388], [0.098, 0.402], [0.078, 0.424], [0.064, 0.470]], x, 0, BACK); brass([[0.063, 0.46], [0.050, 0.2 + H]], x, 0, BACK, 0.15); brass([[0.050, H - 0.02], [0.066, H + 0.005], [0.066, H + 0.030], [0.056, H + 0.042], [0.070, H + 0.085], [0.100, H + 0.135], [0.126, H + 0.160]], x, 0, BACK);
    const ring = y => brass([[0.055, y - 0.018], [0.080, y - 0.008], [0.086, y + 0.010], [0.086, y + 0.078], [0.080, y + 0.096], [0.055, y + 0.108]], x, 0, BACK, 0.45);
    for (const p in floors) { const F = floors[p], y = F.y - F.size * 0.5 - 0.028, w = F.size * 0.30; if (p !== 'btc') { add(rod(0.020, F.z + w - BACK).rotateX(Math.PI / 2), 'bronze', 0.3, x, y - 0.03, BACK); ring(y - 0.08); } }
    for (const y of lamps) { add(rod(0.020, Math.hypot(...arm)).rotateX(Math.PI / 2).rotateY(s * Math.atan2(...arm)), 'bronze', 0.3, x, y - 0.036, BACK); brass([[0.001, y - 0.080], [0.018, y - 0.076], [0.030, y - 0.060], [0.046, y - 0.030], [0.155, y - 0.022], [0.158, y - 0.010], [0.155, y - 0.002], [0.001, y - 0.002]], x + arm[0] * s, 0, BACK + arm[1]); ring(y - 0.08); }
  }
  for (const p in floors) { const F = floors[p], y = F.y - F.size * 0.5 - 0.028, w = F.size * 0.30, l = W + SIDE * 2 + 0.04; for (const z of [F.z - w, F.z + w]) if (p !== 'btc') add(rod(0.018, l).rotateZ(Math.PI / 2).translate(l / 2, 0, 0), 'bronze', 0.5, 0, y, z); }
  // the rest of the key, the cup of the payment
  const kx = port ? 0.05 : -0.2, px = port ? 1.05 : 1.0, t = TOP + 0.0175; for (const d of [-0.05, 0.27]) brass([[0.034, t], [0.034, t + 0.018], [0.022, t + 0.032], [0.012, t + 0.044], [0.012, TOP + 0.38], [0.017, TOP + 0.39], [0.001, TOP + 0.40]], kx + d, 0, -0.1); brass([[0.134, t], [0.134, t + 0.020], [0.118, t + 0.036], [0.050, t + 0.052], [0.026, t + 0.078], [0.022, TOP + 0.150], [0.040, TOP + 0.174], [0.110, TOP + 0.212]], px, 0, -0.1);
  const m = new THREE.Mesh(together(...L), tool()); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; return new THREE.Group().add(m);
}

// ---------- the plates ----------
const FRAME = 0.0165, cell = ([w, h]) => [Math.round(198 * w / h / 16) * 16, 198]; // width of the brass around the enamel, in metres ; pixels of one plate in the picture of the letters
/** the letters of all plates, one under the other: white where the white enamel is. The colour of a plate comes with its form */
const letters = (names, size, key) => once('md-ink' + key, () => {
  const c = document.createElement('canvas'), [W, H] = cell(size), x = c.getContext('2d'), f = (w, p) => `${w} ${p}px "Google Sans Flex Rounded", sans-serif`; c.width = W; c.height = H * names.length; x.fillRect(0, 0, W, c.height); x.textBaseline = 'middle';
  names.forEach(([s, l], i) => { const y = i * H + H / 2; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = f(680, 122); const w = x.measureText(s).width; if (!l) return x.fillText(s, W / 2, y + 7); x.font = f(700, 74); const lw = x.measureText(l).width + 50, a = (W - w - lw - 34) / 2; x.beginPath(); x.roundRect(a, y - 50, lw, 100, 22); x.fill(); x.fillStyle = '#000'; x.fillText(l, a + lw / 2, y + 4); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = f(680, 122); x.fillText(s, a + lw + 34, y + 7); });
  const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.anisotropy = 8; return t;
});
const ENAMEL = /* glsl */`
  vec2 p = vOP.xy, h = uPlate.xy, Q = abs(p) - h + 0.020, c = p - vec2(sign(p.x)*(h.x - 0.060), 0.0), pw = fwidth(p); float px = max(pw.x, pw.y) + 1e-5, see = min(1.0, 0.016/px), d = length(max(Q, 0.0)) + min(max(Q.x, Q.y), 0.0) - 0.020, r = length(c), side = vON.z < 0.0 ? -1.0 : 1.0, front = smoothstep(0.55, 0.75, abs(vON.z));
  vec2 g = min(Q.x, Q.y) > 0.0 ? normalize(Q)*sign(p) : Q.x > Q.y ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y)); // the way out of the plate
  float fr = mix(1.0, smoothstep(px*-0.5, px*0.5, d + ${FRAME}), front), sc = smoothstep(px*0.5, px*-0.5, r - 0.0165)*front, m = max(fr, sc), cu = smoothstep(-0.055, -${FRAME}, d)*(1.0 - m), a_ = texture2D(tNoise, p*0.8 + vColor.rg).r, b_ = texture2D(tNoise, p*vec2(2.1, 2.7) + vColor.gb*3.0).b;
  // white enamel sharpened at every size, and the shade it throws: it stands a little above the colour
  vec2 tx = fwidth(vMapUv)*uPlate.zw; float gain = clamp(2.2/max(max(tx.x, tx.y), 0.25), 1.25, 5.0), k = clamp((texture2D(map, vMapUv, -0.8).r - 0.5)*gain + 0.5, 0.0, 1.0)*(1.0 - m), k2 = texture2D(map, vMapUv + vec2(-0.0042, 0.0026), -0.5).r;
  float x = clamp((d + ${FRAME / 2})/${FRAME / 2}, -1.0, 1.0); if (front > 0.5) sysN = normalize(mat3(modelMatrix)*vec3(g*(fr*x*0.95 + cu*0.50)*see + c/0.0165*sc*0.75*see + (a_ - 0.5)*0.05*(1.0 - m), side));
  vec3 en = vColor.rgb*(0.80 + 0.36*a_)*(1.0 - 0.45*cu); en = mix(en, en*en*0.6, 0.55*k2*(1.0 - k)*see); en = mix(en, vec3(0.90, 0.885, 0.845)*(0.95 + 0.08*b_), k);
  float line = d + ${FRAME} + 0.0022, joint = exp(-line*line/max(8e-6, px*px*0.5))*min(1.0, 0.006/px)*front, chip = smoothstep(0.63, 0.69, b_ + 0.16*cu)*see*(1.0 - k); en *= (1.0 - 0.65*joint)*(1.0 - 0.5*exp(-max(r - 0.0165, 0.0)*170.0)*front); en = mix(en, vec3(0.030, 0.024, 0.022), chip*0.8);
  vec3 br = vec3(0.80, 0.555, 0.225)*(0.66 + 0.55*a_)*(1.0 - 0.45*x*x*fr*front); br *= 1.0 - 0.75*sc*smoothstep(0.0022 + px*0.5, 0.0022 - px*0.5, abs(dot(c, vec2(0.80, 0.60*sign(p.x)))))*see;
  diffuseColor.rgb = mix(en, br*roomOf(reflect(sysV, sysN)), m); roughnessFactor = mix(0.16 + 0.10*a_ + 0.4*chip, 0.26 + 0.16*a_, m); metalnessFactor = m;`;
const enamel = (names, size, key, pale) => { const [W, H] = cell(size), make = () => patch(new THREE.MeshStandardMaterial({ map: letters(names, size, key), vertexColors: true, roughness: 0.2, metalness: 0, transparent: pale }), { rim: 0.03, key: 'plate', uni: { uPlate: { value: new THREE.Vector4(size[0] / 2, size[1] / 2, W, H * names.length) } }, pars: `uniform mat4 modelMatrix; uniform vec4 uPlate;\n${ROOM_GLSL}`, surf: ENAMEL }); return pale ? make() : once('md-plate' + key, make); };
/** a plate of enamel. names = [word, badge, colour] of every plate ; front = the name of this row, back = the question mark (row 0) ; key = which family of names. m.pale() gives it a matter of its own, that can fade */
export function plate(row, names, size, key = '') {
  const [w, h] = size, n = names.length, g = G.rbox(w, h, 0.045, 0.02, 2), p = g.attributes.position, q = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3), hue = [0, row].map(r => C(names[r][2]));
  for (let i = 0; i < p.count; i++) { const back = q.getZ(i) < 0, u = clamp(p.getX(i) / w + 0.5, 0.004, 0.996), v = clamp(p.getY(i) / h + 0.5, 0.01, 0.99), r = back ? 0 : row; uv[i * 2] = u; uv[i * 2 + 1] = 1 - (r + (back ? v : 1 - v)) / n; hue[back ? 0 : 1].toArray(col, i * 3); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, enamel(names, size, key, false)); m.pale = () => { m.material = enamel(names, size, key, true); return m; }; m.castShadow = true; m.raycast = () => {}; m.rotation.x = Math.PI; return m;
}
