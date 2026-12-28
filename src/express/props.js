// The few things that carry the lesson: a workbench of old oak under the block that waits, a mooring stone where a chain starts, and the light that crosses the air from a lighthouse.
import { THREE, Builder, xf } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { raw } from '../core/masonry.js';
import { sweep } from '../core/sculpt.js';
import { noise3 } from '../core/noise.js';
import { once, rnd } from '../core/stage_base.js';
import { tier } from '../core/stage_glass.js';

const copy = g => { const o = new THREE.Group(); for (const m of g.children) { const q = new THREE.Mesh(m.geometry, m.material); q.castShadow = q.receiveShadow = true; q.raycast = () => {}; o.add(q); } return o; };
/** a beam of timber with its arrises planed off, its ends a little out of square */
const timber = (w, h, d, seed = 1) => { const e = Math.min(w, h, d) * 0.12, s = new THREE.Shape(), a = [w, h, d], L = a.indexOf(Math.max(...a)), [u, v] = [0, 1, 2].filter(i => i !== L), x = a[u] / 2, y = a[v] / 2; s.moveTo(-x + e, -y); for (const [p, q] of [[x - e, -y], [x, -y + e], [x, y - e], [x - e, y], [-x + e, y], [-x, y - e], [-x, -y + e]]) s.lineTo(p, q); const g = new THREE.ExtrudeGeometry(s, { depth: a[L] - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e * 0.7, bevelOffset: -e * 0.7, bevelSegments: 1, steps: 3 }).translate(0, 0, -a[L] / 2 + e), p = g.attributes.position, o = [0, 0, 0]; for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], n = 0.010 * noise3(q[2] * 1.6 + seed, q[0] * 2, q[1] * 2 + seed); o[u] = q[0] + n; o[v] = q[1] + n; o[L] = q[2]; p.setXYZ(i, o[0], o[1], o[2]); } if ((L - u + 3) % 3 !== 1 && u < v || L === 1) { const I = g.attributes.position.array; for (let i = 0; i < I.length; i += 9) for (let k = 0; k < 3; k++) { const t = I[i + 3 + k]; I[i + 3 + k] = I[i + 6 + k]; I[i + 6 + k] = t; } } g.computeVertexNormals(); g.type = 'BoxGeometry'; return g; };

/** the bench of the forge: thick planks on two crossed trestles, a rail that ties them, iron straps. h = height of its top */
export const workbench = h => copy(once('xp-bench' + h, () => {
  const b = new Builder(5), oak = i => raw(['#8a6a45', '#7d6040', '#94744d', '#86684a'][i % 4], 1.55), W = 2.5, D = 1.62, n = 4; for (let i = 0; i < n; i++) b.add(timber(W + (rnd(i + 2) - 0.5) * 0.12, 0.125, D / n - 0.014, i), oak(i), xf((rnd(i) - 0.5) * 0.05, h - 0.0625 + (rnd(i + 7) - 0.5) * 0.008, (i - (n - 1) / 2) * D / n), 'wood');
  for (const s of [-1, 1]) { const x = s * W * 0.34, H = h - 0.125; b.add(timber(0.22, 0.17, D * 0.94, 9 + s), oak(1), xf(x, H - 0.075, 0), 'wood'); for (const z of [-1, 1]) b.add(timber(0.20, H + 0.02, 0.19, 12 + s + z * 2), oak(2 + z), xf(x + s * 0.05, H / 2 - 0.06, z * D * 0.35, -z * 0.10, 0, -s * 0.06), 'wood'); b.add(timber(0.10, 0.13, D * 0.80, 20 + s), oak(3), xf(x + s * 0.06, h * 0.30, 0), 'wood'); }
  b.add(timber(W * 0.80, 0.14, 0.09, 31), oak(0), xf(0, h * 0.30 + 0.12, 0), 'wood'); for (const s of [-1, 1]) { b.add(new THREE.BoxGeometry(0.075, 0.016, D * 1.005), raw('#3f3d3b'), xf(s * W * 0.34, h + 0.006, 0), 'iron'); b.add(new THREE.BoxGeometry(0.075, 0.12, 0.016), raw('#3f3d3b'), xf(s * W * 0.34, h - 0.055, D / 2 + 0.006), 'iron'); for (const z of [-0.36, 0, 0.36, 0.5]) { const top = z < 0.5; b.add(new THREE.SphereGeometry(0.019, 8, 5), raw('#57534f'), top ? xf(s * W * 0.34, h + 0.014, z * D * 1.2, 0, 0, 0, 1, 0.6, 1) : xf(s * W * 0.34, h - 0.07, D / 2 + 0.015), 'iron'); } }
  return b.build();
}));
/** a stone set in the ground with a forged ring, where a chain begins. r = its radius, y = height of the eye it holds the chain to */
export const mooring = (r = 0.6, y = 0.3) => copy(once(`xp-moor${r}${y}`, () => {
  const b = new Builder(9), q = tier(), h = r * 0.34, g = new THREE.LatheGeometry([[0.001, h], [r * 0.40, h], [r * 0.80, h * 0.985], [r * 0.90, h * 0.93], [r * 0.955, h * 0.80], [r * 0.985, h * 0.5], [r, 0.02], [r * 1.01, -0.08]].reverse().map(([x, v]) => new THREE.Vector2(x, v)), [20, 32, 44][q]), p = g.attributes.position; // cut by hand: round, but not quite
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.035 * noise3(Math.sin(a) * 1.8 + 3, 0.4, Math.cos(a) * 1.8) + 0.012 * noise3(x * 9, p.getY(i) * 9, z * 9); p.setXYZ(i, x * k, p.getY(i) + (p.getY(i) > h * 0.6 ? 0.02 * noise3(x * 4, 2, z * 4) : 0), z * k); } g.computeVertexNormals(); b.add(g, raw('#8f8b83'), null, 'stone');
  const t = Math.max(0.026, r * 0.055), w = r * 0.20, S = [[-w, h - 0.05, 0], [-w, y - w * 0.5, 0], [-w * 0.72, y - 0.01, 0], [0, y + w * 0.12, 0], [w * 0.72, y - 0.01, 0], [w, y - w * 0.5, 0], [w, h - 0.05, 0]]; b.add(sweep(S, () => t, { sides: [6, 8, 12][q], steps: 30 }), raw('#4b4744'), null, 'iron'); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(t * 2.0, t * 2.3, t * 0.9, 14), raw('#45413e'), xf(s * w, h + t * 0.3, 0), 'iron'); return b.build();
}));

/** a lamp post of forged iron, for a lantern that has to be seen from far. h = where the lantern stands */
export const post = h => copy(once('xp-post' + h, () => {
  const b = new Builder(3), n = [8, 14, 22][tier()], c = raw('#4a4c4b'), at = (r0, r1, y0, y1) => b.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1), c, xf(0, (y0 + y1) / 2, 0), 'iron'); at(0.46, 0.42, -0.1, 0.16); at(0.34, 0.20, 0.16, 0.62); at(0.24, 0.24, 0.62, 0.70); at(0.125, 0.085, 0.70, h - 0.30); for (const k of [0.36, 0.68]) at(0.15, 0.15, h * k, h * k + 0.09); at(0.12, 0.34, h - 0.30, h - 0.07); at(0.52, 0.55, h - 0.07, h);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.6, u = Math.sin(a), v = Math.cos(a); b.add(sweep([[u * 0.09, h - 1.25, v * 0.09], [u * 0.34, h - 1.05, v * 0.34], [u * 0.42, h - 0.55, v * 0.42], [u * 0.30, h - 0.10, v * 0.30]], () => 0.028, { sides: 6, steps: 12 }), c, null, 'iron'); } return b.build();
}));

/** The light of a lighthouse that crosses the air: narrow at the lens, wider where it arrives, alive with a little dust. Same commands as a Ray: go, k, pulse */
export class Shaft extends THREE.Mesh {
  constructor(a, b, { r0 = 0.05, r1 = 0.2 } = {}) {
    super(once('xp-shaft', () => { const n = 24, P = [], I = []; for (let i = 0; i <= n; i++) { P.push(i / n, -1, 0, i / n, 1, 0); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight, tNoise: uniforms.tNoise, uFromP: { value: a.clone() }, uToP: { value: b.clone() }, uR: { value: new THREE.Vector2(r0, r1) }, uGo: { value: 0 }, uK: { value: 0 }, uPulse: { value: -1 } }, vertexShader: `uniform vec3 uFromP, uToP; uniform vec2 uR; varying vec2 vU; void main(){ vec4 a = modelViewMatrix*vec4(uFromP, 1.0), b = modelViewMatrix*vec4(uToP, 1.0); vec3 d = b.xyz - a.xyz, m = a.xyz + d*position.x, s = normalize(cross(d, m)); vU = position.xy; gl_Position = projectionMatrix*vec4(m + s*position.y*mix(uR.x, uR.y, position.x)*2.4, 1.0); }`,
      fragmentShader: `uniform sampler2D tNoise; uniform float uTime, uGo, uK, uPulse, uNight; varying vec2 vU; void main(){ float x = abs(vU.y)*2.4, heart = exp(-x*x*9.0), body = exp(-x*x*1.5)*smoothstep(2.4, 1.5, x), end = smoothstep(uGo, uGo - 0.05, vU.x)*smoothstep(0.0, 0.015, vU.x), far = 1.0 - 0.45*vU.x, d = texture2D(tNoise, vec2(vU.x*1.7 - uTime*0.02, vU.y*0.16 + uTime*0.015)).r, p = uPulse < 0.0 ? 0.0 : exp(-pow(abs(vU.x - uPulse)*6.0, 2.0)), tip = exp(-pow(abs(vU.x - uGo)*16.0, 2.0))*step(uGo, 0.99);
        float a = (body*(0.50 + 0.36*d) + heart*0.75)*far*end*uK + (p + tip)*(0.6*heart + 0.3*body)*uK*end; vec3 c = mix(vec3(0.0, 0.50, 0.32), vec3(0.66, 1.0, 0.86)*1.5, clamp(heart*heart*0.9 + 0.5*(p + tip), 0.0, 1.0)); if (a < 0.004) discard; gl_FragColor = vec4(c, min(a, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.frustumCulled = false; this.raycast = () => {}; this.renderOrder = 3; this.userData.live = true; this.u = this.material.uniforms; this.visible = false; }
  go(k) { this.u.uGo.value = k * 1.06; return this; } k(v) { this.u.uK.value = v; this.visible = v > 0.004; return this; } pulse(k) { this.u.uPulse.value = k; return this; }
  dispose() { this.material.dispose(); }
}
