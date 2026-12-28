// The forge: one tall bottle kiln of old brick at the edge of a paved plaza, and the person who keeps it. The lesson takes place in front.
import { THREE, PAL, G, Builder, xf, glow, arch, villager, pure } from '../core/kit.js';
import { patch } from '../core/env.js';
import { matter, MATTER_GLSL } from '../core/matter.js';
import { turned, door } from '../core/stage_set.js';

export const KILN = { x: -8.8, z: -7.6, ry: 0.72 };
/** The inside of the kiln, seen through its mouth: a deep vault lit by the embers. Nothing is modelled: the ray of the eye is followed to the wall it meets.
    r, h: half width and height of the straight sides; d: depth; k = how alive the fire is */
function hearth(r, h, d) {
  const uni = { uK: { value: 0.35 }, ...matter }, m = patch(new THREE.MeshBasicMaterial(), { rim: 0, local: true, uni, key: 'hearth' + [r, h, d], extraVert: 'vON = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;', pars: MATTER_GLSL + 'uniform float uK;', extraFrag: /* glsl */`{
    const float R = ${r.toFixed(2)}, H = ${h.toFixed(2)}, D = ${d.toFixed(2)}; vec3 o = vec3(vOP.xy, 0.0), e = normalize(vOP - vON), n = vec3(0.0, 1.0, 0.0), F = vec3(0.0, 0.42, -D*0.66); float t = 1e3, u;
    if (e.y < 0.0) t = -o.y/e.y;
    u = (-D - o.z)/e.z; if (u > 0.0 && u < t) { t = u; n = vec3(0.0, 0.0, 1.0); }
    u = (sign(e.x)*R - o.x)/e.x; if (u > 0.0 && u < t && o.y + e.y*u <= H) { t = u; n = vec3(-sign(e.x), 0.0, 0.0); }
    float a = dot(e.xy, e.xy), b = dot(vec2(o.x, o.y - H), e.xy), q = b*b - a*(dot(vec2(o.x, o.y - H), vec2(o.x, o.y - H)) - R*R); if (q > 0.0) { u = (-b + sqrt(q))/a; if (u > 0.0 && u < t && o.y + e.y*u > H) { t = u; n = vec3(-normalize(o.xy + e.xy*u - vec2(0.0, H)), 0.0); } }
    vec3 p = o + e*t, l = F + vec3(0.0, 0.35, 0.0) - p, T = vec3(0.0, 0.0, 1.0), B; vec2 w2; float w = 0.5 + 0.5*sin(uTime*1.7 + sin(uTime*0.9)*2.0), k = uK*(0.94 + 0.06*w), side = p.x < 0.0 ? -1.0 : 1.0;
    if (n.y > 0.5) { w2 = p.xz; T = vec3(1.0, 0.0, 0.0); } else if (n.z > 0.5) { w2 = p.xy; T = vec3(1.0, 0.0, 0.0); } else w2 = vec2(p.z, p.y <= H ? p.y : H + R*atan(p.y - H, abs(p.x))); B = cross(n, T); if (B.y < 0.0) B = -B;
    float px = (t + length(vOP - vON))*0.0011/max(0.2, abs(dot(e, n))); Mat m = matG(M_brick, w2/TILE_brick, vec2(px/TILE_brick, 0.0), vec2(0.0, px/TILE_brick)); vec3 nn = normalize(n + (T*m.n.x + B*m.n.y)*0.8); // old brick
    float i = max(dot(nn, normalize(l)), 0.0)/(0.35 + dot(l, l)*0.55), soot = texture2D(tNoise, w2*0.12 + 0.3).r, black = clamp(0.35 + 0.30*p.y + (soot - 0.5)*1.2, 0.0, 1.0); vec3 alb = mix(m.c*1.3, vec3(0.030, 0.026, 0.024)*(0.7 + 0.6*m.h), black*0.82);
    vec3 c = alb*vec3(0.30, 0.30, 0.34)*exp(p.z*0.7)*m.o + alb*mix(vec3(1.0, 0.40, 0.13), vec3(1.0, 0.66, 0.36), clamp(i*0.9, 0.0, 1.0))*i*13.0*k;                            // a little day comes in, the fire does the rest
    float near = length((p - F).xz), em = texture2D(tNoise, p.xz*0.55 + vec2(0.0, uTime*0.006)).r, lump = texture2D(tNoise, p.xz*1.7 + 0.2).g; if (n.y > 0.5) { c = mix(c, vec3(0.016, 0.014, 0.013)*(0.6 + 1.4*lump), smoothstep(1.25, 0.8, near + (lump - 0.5)*0.5)); c += vec3(1.0, 0.30, 0.07)*smoothstep(1.05, 0.15, near)*smoothstep(0.40, 0.72, em*0.6 + lump*0.4)*3.4*k; }  // the embers on the floor
    float g = length(cross(F - o, e)); c += (vec3(1.0, 0.60, 0.26)*exp(-g*2.1) + vec3(1.0, 0.86, 0.62)*exp(-g*g*16.0)*0.8)*k*1.5; outgoingLight = c; }` });
  return Object.assign(m, { fire: uni.uK });
}

/** the monument, one component at a time: a generator that returns { group, setLit, update, ... } (see core/works.js) */
export function* landmark(I, app) {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), kiln = new THREE.Group(); arch.plaza(b, 14.6, 0.02, PAL.stoneL, 'rings', ['#7c7f45', '#667239']); yield; g.add(yield* b.building()); yield;
  // the kiln: a foot of cut stone, three lifts of brick held by iron bands, a neck blackened by the smoke
  const V = [[4.0, 0.4], [4.12, 1.4], [4.02, 3.2], [3.4, 5.6], [2.35, 8.2], [1.62, 10.4], [1.36, 12.4], [1.34, 13.6]], wall = new THREE.SplineCurve(V.map(p => new THREE.Vector2(...p))).getPoints(90), R = y => { let i = 1; while (i < wall.length - 1 && wall[i].y < y) i++; const p = wall[i - 1], q = wall[i]; return p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y); };
  k.add(turned([[4.62, -0.2], [4.6, 0.34], [4.52, 0.46], [3.9, 0.47]], 72, 24), PAL.stone, null, 'ashlar'); yield;
  const lifts = [0.4, 3.1, 5.4, 7.5, 9.5, 11.5, 13.6], soot = new THREE.Color('#2a2420'), clay = new THREE.Color(PAL.brick), _t = new THREE.Color(), burnt = (x, y, z) => { const up = Math.max(0, (y - 9.6) / 4), front = Math.max(0, 1 - Math.hypot(x / 2.1, (y - 3.9) / 1.9)) * (z > 0 ? 1 : 0); return Object.assign(_t.copy(clay).lerp(soot, Math.min(0.82, up * up * 0.75 + front * 0.8)), { pure: true }); };
  for (let i = 0; i < 6; i++) { const y0 = lifts[i], y1 = lifts[i + 1], n = 14, pts = []; for (let j = 0; j <= n; j++) { const y = y0 + (y1 - y0) * j / n; pts.push(new THREE.Vector2(R(y), y)); } k.add(new THREE.LatheGeometry(pts, 88), burnt, null, 'brick'); yield; }
  for (const y of [3.1, 5.4, 7.5, 9.5, 11.5]) { const r = R(y) + 0.03; k.add(new THREE.LatheGeometry([[r - 0.03, y - 0.10], [r + 0.03, y - 0.095], [r + 0.035, y + 0.095], [r - 0.03, y + 0.10]].map(p => new THREE.Vector2(...p)), 72), PAL.iron, null, 'iron'); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + y; k.add(G.sph(0.045, 8, 6), PAL.iron, xf(Math.sin(a) * (r + 0.03), y, Math.cos(a) * (r + 0.03)), 'iron'); } const a = 0.9 + y * 0.7; k.add(G.box(0.34, 0.30, 0.10), PAL.iron, xf(Math.sin(a) * (r + 0.04), y, Math.cos(a) * (r + 0.04), 0, a), 'iron'); yield; }
  k.add(turned([[1.34, 13.5], [1.58, 13.62], [1.64, 13.9], [1.56, 14.12], [1.3, 14.18], [1.12, 14.0], [1.08, 13.0]], 64, 32), burnt, null, 'brick'); yield;
  // its mouth: a porch of brick, an arch of bricks set on edge, a sill of worn stone
  const W = 1.42, H = 1.75, Z = 4.3;
  { const S = door(new THREE.Shape(), W + 0.5, H); S.holes.push(door(new THREE.Path(), W, H, 0.01)); k.add(new THREE.ExtrudeGeometry(S, { depth: Z + 0.34 - 3.1, bevelEnabled: false, curveSegments: 32 }), burnt, xf(0, 0.44, 3.1), 'brick'); yield;
    const n = 27, rm = W + 0.24; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI, c = Math.cos(a), v = Math.sin(a), q = (i * 7 % 5) / 5; k.add(G.rbox(0.44, 0.150, 0.36, 0.018, 1), Object.assign(new THREE.Color('#8f5a45').lerp(soot, 0.22 + 0.45 * q * v), { pure: true }), xf(c * rm, 0.44 + H + v * rm, Z + 0.185 + q * 0.022, 0, 0, a), 'stone'); if (i % 9 === 8) yield; }
    k.add(G.rbox(4.3, 0.46, 1.9, 0.05, 2), PAL.stone, xf(0, 0.23, Z + 0.05), 'stone'); k.add(G.rbox(3.4, 0.20, 0.8, 0.04, 2), PAL.stoneD, xf(0, 0.10, Z + 1.25), 'stone'); yield; }
  // what the trade needs, against the wall, away from the lesson: coal, logs, a trough, tongs and a shovel
  { const rr = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 46; i++) { const a = rr(i) * Math.PI * 2, d = Math.sqrt(rr(i, 2)) * 1.05, h = Math.max(0, 0.62 - d * 0.62); k.add(G.rock(0.13 + rr(i, 3) * 0.13, i + 1), Object.assign(new THREE.Color('#23211f'), { pure: true }), xf(-4.9 + Math.sin(a) * d, h * rr(i, 4) + 0.06, 3.3 + Math.cos(a) * d, rr(i, 5) * 3, rr(i, 6) * 3), 'plain'); if (i % 12 === 11) yield; }
    const L = xf(4.55, 0, 1.15, 0, 1.22); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { const u = r * 7 + i, d = 0.145 + rr(u, 7) * 0.025, x = (i - 2 + r * 0.5) * 0.335, y = 0.16 + r * 0.285, z = (rr(u, 8) - 0.5) * 0.14; k.add(G.cyl(d, d + 0.01, 1.35, 12), ['#7b6248', '#8c7458', '#6f5a44'][u % 3], L.clone().multiply(xf(x, y, z, Math.PI / 2, rr(u, 9) * 6, 0)), 'bark').add(new THREE.CircleGeometry(d - 0.008, 16), '#b08a60', L.clone().multiply(xf(x, y, z + 0.678)), 'wood'); } yield;
    const T = xf(-3.15, 0, 5.0, 0, 0.35); k.add(G.rbox(1.5, 0.62, 0.74, 0.05, 2), PAL.stone, T.clone().multiply(xf(0, 0.31, 0)), 'stone'); k.add(G.box(1.24, 0.02, 0.5), pure('#24363a'), T.clone().multiply(xf(0, 0.60, 0)), 'crystal');
    for (const [x, t, c] of [[3.02, 0.16, PAL.iron], [3.32, 0.10, PAL.woodD]]) { k.add(G.cyl(0.028, 0.032, 2.0, 8), c, xf(x, 0.0, 4.35, -0.20, 0, t), c === PAL.iron ? 'iron' : 'wood'); k.add(G.rbox(0.26, 0.34, 0.05, 0.02, 1), PAL.iron, xf(x - Math.sin(t) * 2.05, 2.02, 4.35 - 0.41, -0.20, 0, t), 'iron'); } }
  yield; kiln.add(yield* k.building()); yield; const fire = hearth(W, H, 3.4), mouth = new THREE.Mesh(new THREE.ShapeGeometry(door(new THREE.Shape(), W + 0.01, H), 32), fire), warm = glow('#ffb066', 7, 0.12); mouth.position.set(0, 0.44, Z); warm.position.set(0, 1.9, Z + 1.1); kiln.add(mouth, warm); kiln.position.set(KILN.x, 0, KILN.z); kiln.rotation.y = KILN.ry; g.add(kiln);
  let lit = 0, heat = 0, puff = 0; const top = new THREE.Vector3(), api = {
    group: g, kiln, top: new THREE.Vector3(KILN.x, 14.4, KILN.z),
    /** the fire answers to a strike */
    blow(v = 1) { heat = Math.max(heat, v); }, setLit(v) { lit = v; }, reset() { heat = 0; },
    update(dt, t, here) {
      heat = Math.max(0, heat - dt * 0.8); fire.fire.value += (0.45 + lit * 0.35 + heat * 0.8 - fire.fire.value) * Math.min(1, dt * 5); warm.material.opacity = 0.05 + lit * 0.05 + heat * 0.16;
      puff -= dt * (0.6 + heat * 3); if (puff < 0 && app?.fx?.emit && (here || lit)) { puff = 0.55; g.localToWorld(top.copy(api.top)); app.fx.emit(top, '#f3ede6', { v: [0.35 + Math.random() * 0.2, 1.1, 0.1], life: 3.4, size: 1.1, k: 0.34, kind: 4, add: 0, grow: 2.6, drag: 0.4 }); }
    } }; return api;
}
/** the keeper of the kiln */
export function crew(ctx, { ferro = [-6.4, 0, -1.6, 0.75] } = {}) { const F = villager('#b4552d', { hat: 'helmet', scale: 1.4 }); F.position.set(ferro[0], ferro[1], ferro[2]); F.rotation.y = ferro[3]; ctx.add(F); return { ferro: F, all: [F] }; }
