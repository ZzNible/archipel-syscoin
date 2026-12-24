// The set of "Tempête sur les feux": four lighthouses at sea, the gallery and its brass lamp, the squall.
import { THREE, PAL, G, Builder, xf, rng, lum } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { maps } from '../core/render_bake.js';
const TAU = Math.PI * 2, BRASS = '#d39a52', BRASS_D = '#a06a34', DARK = '#332e58', IVORY = '#efe0c8', V3 = THREE.Vector3;

/** a lighthouse on its rock, 22 m tall, base on y = 0: each quorum has its own */
export function farLight(i) {
  const b = new Builder(i * 7), R = rng(31 + i * 5), W = ['#e0604c', '#4a5fb8', '#4c8f92', '#8d84ad'][i], h = 16.5;
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + R(), d = k ? 2.6 + R() * 3.4 : 0, s = k ? 1.3 + R() * 1.9 : 4.6; b.add(G.rock(s, 60 + i * 11 + k), (x, y) => new THREE.Color('#3d3860').lerp(new THREE.Color('#8b81a4'), THREE.MathUtils.clamp((y + 1) / 3.4, 0, 1)), xf(Math.cos(a) * d, k ? -0.4 : -0.6, Math.sin(a) * d * 0.8, 0, a, 0, 1, k ? 0.8 : 0.72, 1)); }
  const r = y => 2.25 - y * 0.058, seg = (y0, y1, c, n = 14) => b.add(G.cyl(r(y1), r(y0), y1 - y0, n), c, xf(0, y0 + 1.4, 0));
  if (i === 0) for (let k = 0; k < 6; k++) seg(k * h / 6, (k + 1) * h / 6, k % 2 ? IVORY : W);
  else if (i === 1) { seg(0, h * 0.45, IVORY); seg(h * 0.45, h * 0.6, W); seg(h * 0.6, h, IVORY); for (let k = 0; k < 4; k++) b.add(G.tor(r(h * 0.45) + 0.1, 0.12, 4, 16).rotateX(Math.PI / 2), BRASS, xf(0, 1.4 + h * (0.45 + k * 0.05), 0)); }
  else if (i === 2) { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add(G.cyl(0.1, 0.14, h, 4), W, xf(Math.cos(a) * 1.7, 1.4, Math.sin(a) * 1.7, -Math.sin(a) * 0.045, 0, Math.cos(a) * 0.045)); } for (let k = 1; k < 6; k++) b.add(G.tor(1.86 - k * 0.13, 0.1, 4, 14).rotateX(Math.PI / 2), W, xf(0, 1.4 + k * h / 6, 0)); b.add(G.cyl(0.62, 0.7, h, 10), IVORY, xf(0, 1.4, 0)); }
  else { seg(0, h, W, 8); for (const k of [0.22, 0.5, 0.78]) b.add(G.cyl(r(h * k) + 0.22, r(h * k) + 0.22, 0.4, 8), IVORY, xf(0, 1.4 + h * k, 0)); }
  for (let k = 0; k < 3; k++) b.glow(G.box(0.55, 0.95, 0.3), PAL.lamp, xf(0, 4 + k * 4.4, (i === 2 ? 0.62 : r(3 + k * 4.4) - 0.02)), 1.5);
  const y = 1.4 + h; b.add(G.cyl(2.1, 1.3, 0.8, 14), IVORY, xf(0, y - 0.7, 0)); b.add(G.cyl(2.2, 2.2, 0.18, 16), DARK, xf(0, y, 0)); b.add(G.tor(2.1, 0.07, 4, 18).rotateX(Math.PI / 2), BRASS, xf(0, y + 1, 0)); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; b.add(G.slab(0.08, 1, 0.08), BRASS, xf(Math.cos(a) * 2.1, y, Math.sin(a) * 2.1)); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add(G.slab(0.13, 2.3, 0.13), DARK, xf(Math.cos(a) * 1.15, y + 0.2, Math.sin(a) * 1.15)); } b.add(G.dome(1.45, 14, 5), W, xf(0, y + 2.4, 0)); b.add(G.cyl(0.05, 0.08, 1.6, 4), DARK, xf(0, y + 3.7, 0)); return b.build({ receive: false });
}

/** the lamp the player holds: a brass barrel on a fork. .gun turns, .glass can be lit */
export function brassLamp() {
  const g = new THREE.Group(), b = new Builder(), q = new Builder(); b.add(G.cyl(0.5, 0.7, 0.3, 16), DARK); b.add(G.cyl(0.24, 0.32, 0.9, 12), BRASS_D, xf(0, 0.2, 0)); b.add(new THREE.TorusGeometry(1.02, 0.11, 8, 22, Math.PI).rotateZ(Math.PI), BRASS, xf(0, 2, 0)); for (const s of [-1, 1]) { b.add(G.cyl(0.2, 0.2, 0.3, 12).rotateZ(Math.PI / 2), BRASS_D, xf(s * 1.02 + 0.15, 2, 0)); b.add(G.cyl(0.32, 0.32, 0.1, 12).rotateZ(Math.PI / 2), BRASS, xf(s * 1.2 + 0.05, 2, 0)); } g.add(b.build({ receive: false }));
  // barrel along -z, seen from behind by the player
  const tube = (r0, r1, l, c, z, n = 26) => q.add(new THREE.CylinderGeometry(r1, r0, l, n).rotateX(-Math.PI / 2), c, xf(0, 0, z)); tube(0.74, 0.8, 1.2, BRASS, -0.3); tube(0.62, 0.74, 0.24, BRASS_D, 0.4); tube(0.3, 0.62, 0.14, DARK, 0.58); for (let k = 0; k < 4; k++) q.add(G.tor(0.8, 0.055, 6, 28), k % 2 ? BRASS : '#ecc27a', xf(0, 0, 0.2 - k * 0.26)); q.add(G.tor(0.94, 0.12, 8, 30), '#ecc27a', xf(0, 0, -0.95)); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; q.add(G.ico(0.055), IVORY, xf(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.53)); q.glow(G.box(0.07, 0.3, 0.05), PAL.lamp, xf(Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0.4, 0, 0, a + Math.PI / 2), 1.9); }
  for (const s of [-1, 1]) { q.add(new THREE.TorusGeometry(0.2, 0.05, 6, 12, Math.PI).rotateY(Math.PI / 2), DARK, xf(s * 0.46, 0, 0.62, 0, 0, Math.PI / 2)); } q.glow(new THREE.CylinderGeometry(0.86, 0.86, 0.06, 26).rotateX(Math.PI / 2), PAL.lamp, xf(0, 0, -1), 3); q.add(G.cyl(0.16, 0.2, 0.42, 10), DARK, xf(0, 0.74, -0.2)); q.add(G.cone(0.3, 0.2, 10), BRASS, xf(0, 1.14, -0.2));
  const gun = new THREE.Group(); gun.position.y = 2; gun.add(q.build({ receive: false })); g.add(gun); g.gun = gun; return g;
}

/** the stone tower under the feet of the player, with its rail. y = 0: the floor */
export function gallery(depth = 16) {
  const b = new Builder(), R = 3.6; b.add(G.cyl(R, R * 0.8, 0.8, 20), '#8d84ad', xf(0, -1, 0)); b.add(G.cyl(R + 0.15, R + 0.15, 0.22, 24), '#6d6490', xf(0, -0.22, 0)); b.add(G.cyl(2.5, 3.1, depth, 16), '#a59bb8', xf(0, -1 - depth, 0)); for (let i = 0; i < 4; i++) b.add(G.cyl(2.72 + i * 0.1, 2.74 + i * 0.1, 0.35, 16), '#6d6490', xf(0, -3.4 - i * 3.6, 0));
  const n = 20; for (let i = 0; i < n; i++) { const a = i / n * TAU; b.add(G.slab(0.09, 1.05, 0.09), DARK, xf(Math.cos(a) * R, 0, Math.sin(a) * R)); b.add(G.ico(0.1), BRASS, xf(Math.cos(a) * R, 1.12, Math.sin(a) * R)); } b.add(G.tor(R, 0.075, 6, 40).rotateX(Math.PI / 2), BRASS, xf(0, 1.02, 0)); b.add(G.tor(R, 0.045, 4, 36).rotateX(Math.PI / 2), DARK, xf(0, 0.55, 0));
  return b.build();
}

/** a squall: a slanted curtain of rain between u0 and u1 of the screen (0..1), foot at height v of the screen */
export function squall() {
  const u = { uTime: uniforms.uTime, tNoise: maps.tNoise, uX: { value: new THREE.Vector4(-0.3, 0.1, 0.8, 1.7) }, uK: { value: 0 }, uC: { value: lum('#8fa4d8', 0.32) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'uniform vec4 uX; varying vec2 vU; void main(){ vU=position.xy; float x=uX.x+position.x*uX.y*1.5+(position.y-0.2)*0.16/uX.w*1.7; gl_Position=vec4(x*2.0-1.0, mix(1.0-uX.z*2.0,1.05,position.y), 0.0, 1.0); }',
    fragmentShader: `uniform float uTime,uK; uniform vec4 uX; uniform vec3 uC; uniform sampler2D tNoise; varying vec2 vU; float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){ float x=vU.x*uX.y*uX.w, e=smoothstep(1.0,0.4,abs(vU.x)*(1.0+0.7*smoothstep(0.3,0.0,vU.y))), y=vU.y; float n=texture2D(tNoise,vec2(x*1.6,y*0.35+uTime*0.55)).g, n2=texture2D(tNoise,vec2(x*0.5+uTime*0.03,y*0.2+uTime*0.1)).r+0.5; float c=x*130.0, i=floor(c), k=h1(i), f=fract(y*2.6+uTime*(3.0+k*1.4)+k*9.0), st=step(0.45,k)*smoothstep(0.5,0.0,abs(fract(c)-0.5))*smoothstep(0.0,0.7,f)*smoothstep(1.0,0.9,f);
        float foot=smoothstep(0.13,0.05,y)*smoothstep(0.0,0.05,y-0.02*n)*(0.5+0.8*n), top=smoothstep(1.0,0.62,y)*smoothstep(0.0,0.07,y-0.03*n); float a=e*uK*top*clamp(0.34+n*0.30*n2+foot*0.22,0.0,0.8); vec3 col=uC*(0.55+n*0.7)+vec3(0.55,0.68,0.95)*(st*0.42+foot*0.16); gl_FragColor=vec4(col,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.userData.own = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.u = u; o.visible = false; return o;
}
export { V3 };
