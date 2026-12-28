// The wings of the Firefly: oiled silk stretched on ribs of bent ash and hinged on the rail, like those of the insect it is named after.
// They spread when the boat flies, beat a little when it climbs or hurries, and fold along the hull when it rests.
import { THREE } from './core/kit.js';
import { patch } from './core/env.js';
import { matter, MATTER_GLSL } from './core/matter.js';
import { lerp } from './core/noise.js';
import { Line } from './core/quick.js';
import { V3, N, span, Form, OAK, BRASS, ROPE, LEATHER, BEND } from './flight_hull.js';

const BAYS = 5;
/** where each rib ends, from the front one to the one that follows the rail. x: away from the hull, z: towards the bow */
const RIM = new Line([[2.36, 0.52, 0.22], [2.20, 0.48, -0.28], [1.76, 0.37, -0.66], [1.20, 0.24, -0.86], [0.64, 0.11, -0.88], [0.14, 0.02, -0.72]].map(a => V3(...a)), false, 'centripetal');
/** the end of the wing, where it cuts the air */
export const TIP = [2.33, 0.52, 0.16];
/** one point of the silk: s from the hinge (0) to the hem (1), b from the front rib (0) to the last one (BAYS). Between two ribs the wind swells it and the hem draws in */
function silk(s, b, o) {
  const t = b / BAYS, bay = Math.sin(Math.PI * (b - Math.floor(b))), bow = Math.sin(Math.PI * s), z0 = lerp(0.16, -0.34, t); RIM.getPoint(t, o); const k = s * (1 - 0.050 * bay * bay);
  o.x *= k; o.y = o.y * k + bow * lerp(0.13, 0.05, t) + bay * bay * 0.055 * Math.sin(Math.PI * Math.min(1, s * 0.94)); o.z = z0 + (o.z - z0) * k + bow * 0.36 * (1 - t) ** 2.4; return o;
}
const on = (side, o) => { o.x *= side; return o; };
/** the ribs, their hinge and the cord of the hem: wood, brass and rope, drawn with the matter of the boat */
export function ribsGeo(side) {
  const F = new Form(), n = N(14); for (let k = 0; k <= BAYS; k++) { const pts = span(5).map(s => { const p = silk(s, k, V3()); p.y -= 0.010; return on(side, p); }), r0 = k ? 0.018 : 0.027, r1 = k ? 0.0065 : 0.0100; F.tube(pts, u => lerp(r0, r1, u), [OAK, 1.12, 40 + k * 7], { sides: 6, steps: n, cap: true });
    const q = on(side, silk(0.045, k, V3())), e = on(side, silk(0.075, k, V3())); F.tube([q, q.clone().lerp(e, 0.5), e], r0 * 1.42, [LEATHER, 0.8, k], { sides: 7, steps: 2, cap: true }); }
  F.tube(span(BAYS * 5).map(u => { const p = silk(1, u * BAYS - (u === 1 ? 1e-6 : 0), V3()); return on(side, p); }), 0.0058, [ROPE, 1.05, 0], { sides: 4, steps: N(BAYS * 9) });
  F.tube([V3(0, -0.010, 0.24), V3(0, -0.012, -0.08), V3(0, -0.010, -0.42)], 0.017, [BRASS, 1], { sides: 8, steps: 2, cap: true }); for (const z of [0.24, -0.42]) F.lathe([[0, -0.026], [0.018, -0.022], [0.026, 0], [0.018, 0.022], [0, 0.026]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, -0.010, z), [BRASS, 1.05], N(10));
  return F.build();
}
/** the silk. aW: s, b, metres from the hinge */
export function silkGeo(side) {
  const per = N(7), nb = BAYS * per, ns = N(16), P = [], W = [], I = [], o = V3(); for (let i = 0; i <= ns; i++) for (let j = 0; j <= nb; j++) { const s = lerp(0.02, 1, i / ns), b = Math.min(j / per, BAYS - 1e-6); on(side, silk(s, b, o)); P.push(o.x, o.y, o.z); W.push(s, j / per, o.length()); if (i && j) { const d = i * (nb + 1) + j, a = d - nb - 2, e = d - nb - 1, c = d - 1; side > 0 ? I.push(a, e, c, e, d, c) : I.push(a, c, e, e, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let mat = null;
/** ivory silk, honey near the hinge, with the veins of a wing brushed in thin ink; the light goes through it */
export const silkMat = () => { if (mat) return mat; mat = patch(new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), { rim: 0.05, key: 'wing', uni: { ...matter }, extraVert: 'vW3 = aW; { float bay = sin(3.14159*fract(aW.y)); transformed.y += (sin(uTimeV*4.6 + aW.y*2.7 - aW.x*3.0)*0.012 + sin(uTimeV*9.1 - aW.y*4.0)*0.004)*bay*aW.x*uWind; }', pars: `${MATTER_GLSL}\nvarying vec3 vW3;\n${BEND}
    float line(float x, float w, float px){ return 1.0 - smoothstep(w, w + px, x); }`, surf: `
    float s = vW3.x, b = vW3.y, r = vW3.z, f = fract(b), e = min(f, 1.0 - f), pb = fwidth(b), ps = fwidth(s), wide = max(r*0.42, 0.05); // wide: metres from one rib to the next
    vec2 U = vec2(r, b*wide), dx = dFdx(U), dy = dFdy(U); Mat w = matG(M_weave, U/TILE_weave*1.6, dx/TILE_weave*1.6, dy/TILE_weave*1.6); float near = 1.0 - smoothstep(0.003, 0.014, max(length(dx), length(dy)));
    vec3 ivory = vec3(0.86, 0.755, 0.56), honey = vec3(0.80, 0.50, 0.19), ink = vec3(0.105, 0.150, 0.335); vec3 c = mix(honey, ivory, smoothstep(0.04, 0.62, s)); c = mix(c, vec3(0.93, 0.86, 0.72), smoothstep(0.55, 1.0, s)*0.6);
    // veins: two between the ribs, bent like in a real wing, tied by short bridges
    float v = b*3.0 + 0.16*sin(s*7.0 + floor(b)*2.3)*smoothstep(0.2, 0.7, s), vf = abs(fract(v) - 0.5), vk = floor(v); float vein = line(0.5 - vf, 0.012/wide*0.5, pb*3.0*1.4)*smoothstep(0.16, 0.40, s);
    float h = fract(sin(vk*12.99)*437.5), br = abs(fract(s*(5.0 + h*2.0) + h*3.0 + (fract(v) - 0.5)*0.35*(h - 0.5)) - 0.5); vein = max(vein, line(0.5 - br, 0.028, ps*9.0)*smoothstep(0.34, 0.52, s)*0.8);
    c = mix(c, c*vec3(0.46, 0.40, 0.42), vein*0.60*mix(0.45, 1.0, near));
    // a band of indigo and a hem at the edge, a second layer of silk sewn along each rib
    float band = smoothstep(0.885 - ps, 0.885 + ps, s)*(1.0 - smoothstep(0.935 - ps, 0.935 + ps, s)); c = mix(c, ink, band*0.86); c *= 1.0 - 0.16*smoothstep(0.970 - ps, 0.970 + ps, s); float seam = line(e*wide, 0.030, pb*wide*1.5); c *= 1.0 - 0.13*seam; float stitch = line(abs(e*wide - 0.024), 0.0022, pb*wide)*step(0.45, fract(r*38.0)); c = mix(c, vec3(0.32, 0.20, 0.10), stitch*0.55*near);
    diffuseColor.rgb = c*mix(vec3(1.0), w.c/matFar(M_weave), 0.55*near + 0.2); sysN = bend(sysN, w.n*0.30*near*(gl_FrontFacing ? 1.0 : -1.0), dx, dy); float thin = 1.0 - 0.55*max(seam, band*0.6);`,
  extraFrag: `{ float t = clamp(-dot(sysN, uKeyDir)*0.9 + 0.30, 0.0, 1.0); vec3 k = pow(diffuseColor.rgb, vec3(1.35))*vec3(1.12, 1.0, 0.80); outgoingLight += k*uKeyCol*t*0.36*(1.0 - 0.5*smoothstep(0.88, 0.90, vW3.x)); }` });
  const f = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { f(sh, r); sh.vertexShader = 'attribute vec3 aW; varying vec3 vW3;\n' + sh.vertexShader; }; return mat; };
