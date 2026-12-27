// The forge: one tall kiln of pale stone at the edge of a quiet plaza, and the person who keeps it. Nothing else: the lesson takes place in front.
import { THREE, PAL, G, Builder, xf, glow, arch, villager } from '../core/kit.js';
import { patch } from '../core/env.js';
import { turned, door, hoop } from '../core/stage_set.js';

export const KILN = { x: -8.8, z: -7.6, ry: 0.72 };
/** The inside of the kiln, seen through its mouth: a deep vault lit by the embers. Nothing is modelled: the ray of the eye is followed to the wall it meets.
    r, h: half width and height of the straight sides; d: depth; k = how alive the fire is */
function hearth(r, h, d) {
  const uni = { uK: { value: 0.35 } }, m = patch(new THREE.MeshBasicMaterial(), { rim: 0, local: true, uni, key: 'hearth' + [r, h, d], extraVert: 'vON = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;', pars: 'uniform float uK;', extraFrag: /* glsl */`{
    const float R = ${r.toFixed(2)}, H = ${h.toFixed(2)}, D = ${d.toFixed(2)}; vec3 o = vec3(vOP.xy, 0.0), e = normalize(vOP - vON), n = vec3(0.0, 1.0, 0.0), F = vec3(0.0, 0.42, -D*0.66); float t = 1e3, u;
    if (e.y < 0.0) t = -o.y/e.y;
    u = (-D - o.z)/e.z; if (u > 0.0 && u < t) { t = u; n = vec3(0.0, 0.0, 1.0); }
    u = (sign(e.x)*R - o.x)/e.x; if (u > 0.0 && u < t && o.y + e.y*u <= H) { t = u; n = vec3(-sign(e.x), 0.0, 0.0); }
    float a = dot(e.xy, e.xy), b = dot(vec2(o.x, o.y - H), e.xy), q = b*b - a*(dot(vec2(o.x, o.y - H), vec2(o.x, o.y - H)) - R*R); if (q > 0.0) { u = (-b + sqrt(q))/a; if (u > 0.0 && u < t && o.y + e.y*u > H) { t = u; n = vec3(-normalize(o.xy + e.xy*u - vec2(0.0, H)), 0.0); } }
    vec3 p = o + e*t, l = F + vec3(0.0, 0.35, 0.0) - p; float w = 0.5 + 0.5*sin(uTime*1.7 + sin(uTime*0.9)*2.0), k = uK*(0.94 + 0.06*w), i = max(dot(n, normalize(l)), 0.0)/(0.35 + dot(l, l)*0.55);
    vec3 c = vec3(0.55, 0.40, 0.33)*0.16 + mix(vec3(1.0, 0.42, 0.15), vec3(1.0, 0.72, 0.42), clamp(i*0.9, 0.0, 1.0))*i*2.2*k;                            // the vault, lit by the fire
    float near = length((p - F).xz), em = texture2D(tNoise, p.xz*0.55 + vec2(0.0, uTime*0.006)).r; if (n.y > 0.5) c += vec3(1.0, 0.36, 0.10)*smoothstep(1.05, 0.15, near)*smoothstep(0.38, 0.74, em)*2.6*k;  // the embers on the floor
    float g = length(cross(F - o, e)); c += (vec3(1.0, 0.60, 0.26)*exp(-g*2.1) + vec3(1.0, 0.86, 0.62)*exp(-g*g*16.0)*0.8)*k*1.5; outgoingLight = c; }` });
  return Object.assign(m, { fire: uni.uK });
}

export function landmark(I, app) {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), kiln = new THREE.Group(); arch.plaza(b, 14.6, 0.02); arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6); g.add(b.build());
  // the kiln: a foot, one long curve up to a slim neck, three fine lines of brass
  k.add(turned([[4.55, 0], [4.55, 0.34], [4.42, 0.44], [4.2, 0.46]], 64, 24), PAL.stone, null, 'stone');
  k.add(turned([[4.02, 0.4], [4.12, 1.4], [4.02, 3.2], [3.4, 5.6], [2.35, 8.2], [1.62, 10.4], [1.34, 12.6], [1.36, 13.8]], 72, 60), PAL.stoneL, null, 'plaster');
  k.add(turned([[1.36, 13.7], [1.62, 13.86], [1.62, 14.16], [1.34, 14.2], [1.16, 14.1], [1.1, 13.2]], 48, 28), PAL.stoneL, null, 'plaster');
  for (const [y, r] of [[4.7, 3.715], [9.3, 1.995], [13.1, 1.35]]) k.add(hoop(r, y, 0.035), PAL.brass, null, 'brass');
  // its mouth: a soft arch that comes a little out of the curve
  const W = 1.42, H = 1.75, Z = 4.3;
  { const S = door(new THREE.Shape(), W + 0.36, H); S.holes.push(door(new THREE.Path(), W, H, 0.01)); k.add(new THREE.ExtrudeGeometry(S, { depth: Z + 0.42 - 3.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 32 }), PAL.stoneL, xf(0, 0.44, 3.1), 'plaster');
    k.add(G.rbox(4.0, 0.44, 1.7, 0.07, 3), PAL.stone, xf(0, 0.22, Z), 'stone'); k.add(new THREE.TorusGeometry(W + 0.36, 0.028, 8, 40, Math.PI), PAL.brass, xf(0, 0.44 + H, Z + 0.49), 'brass'); }
  kiln.add(k.build()); const fire = hearth(W, H, 3.4), mouth = new THREE.Mesh(new THREE.ShapeGeometry(door(new THREE.Shape(), W + 0.01, H), 32), fire), warm = glow('#ffb066', 7, 0.12); mouth.position.set(0, 0.44, Z); warm.position.set(0, 1.9, Z + 1.1); kiln.add(mouth, warm); kiln.position.set(KILN.x, 0, KILN.z); kiln.rotation.y = KILN.ry; g.add(kiln);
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
