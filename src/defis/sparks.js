// Sparks: grains of light thrown by a blow. They fly, slow down, fall, and each one draws its own short trail. Everything moves in the shader: one draw for a throw, none at rest.
//   const s = new Sparks(S, { n: 40, hot: '#fff2cf', cold: '#ff6a1e' }); s.throw(position, power 0..2)
import { THREE } from '../core/kit.js';
import { tier } from '../core/stage_glass.js';

const VERT = /* glsl */`attribute vec4 aDir; uniform float uT, uPow, uSize; uniform vec2 uView; varying vec2 vU; varying float vA, vH;
  vec3 at(float t){ float s = (1.6 + 4.6*aDir.w)*(0.75 + 0.45*uPow), d = 2.3; return vec3(aDir.xyz)*s*(1.0 - exp(-d*t))/d + vec3(0.0, -4.2*t*t, 0.0); }
  void main(){ float r = fract(aDir.w*17.3), life = 0.26 + 0.44*r, k = uT/life; if (k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 a = projectionMatrix*modelViewMatrix*vec4(at(uT), 1.0), b = projectionMatrix*modelViewMatrix*vec4(at(max(0.0, uT - 0.050)) - vec3(0.0, 1e-3, 0.0), 1.0);
    vec2 d = (a.xy/a.w - b.xy/b.w)*uView, u = d/max(length(d), 1e-4), n = vec2(-u.y, u.x); vec4 p = mix(b, a, uv.y); float w = uSize*projectionMatrix[1][1]*0.5*uView.y*(0.5 + 0.9*r)*(1.0 - 0.55*k); p.xy += (n*(uv.x - 0.5)*2.0*w + u*(uv.y - 0.5)*w)/uView*2.0; gl_Position = p; vU = vec2(uv.x*2.0 - 1.0, uv.y); vA = 1.0 - k*k*k; vH = k; }`;
const FRAG = /* glsl */`uniform vec3 uHot, uCold; uniform float uSolid; varying vec2 vU; varying float vA, vH; void main(){ float e = 1.0 - abs(vU.x), a = smoothstep(0.0, 0.75, e)*smoothstep(0.0, 0.7, vU.y)*smoothstep(1.0, 0.92, vU.y)*vA; vec3 c = mix(uHot, uCold, clamp(vH*1.25 + (1.0 - vU.y)*0.45 - 0.1, 0.0, 1.0)); gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb*a, a*uSolid); }`;

export class Sparks {
  /** S: the stage ; size: width of a grain in metres ; solid: 1 = they cover what is behind (for a pale sky), 0 = only light */
  constructor(S, { n = 40, hot = '#fff2cf', cold = '#ff6a1e', size = 0.028, solid = 0.8, up = 0.55 } = {}) {
    n = Math.round(n * [0.45, 0.75, 1][tier()]); const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), D = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
    for (let i = 0; i < n; i++) { const a = i * 2.39996, y = up + (1 - up) * ((i * 0.618) % 1) * 1.1 - 0.45, r = Math.sqrt(Math.max(0.05, 1 - y * y)); D.set([Math.cos(a) * r, y, Math.sin(a) * r, (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1], i * 4); } g.setAttribute('aDir', new THREE.InstancedBufferAttribute(D, 4));
    this.list = [0, 1, 2].map(() => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uT: { value: 9 }, uPow: { value: 1 }, uSize: { value: size }, uSolid: { value: solid }, uView: { value: new THREE.Vector2(1, 1) }, uHot: { value: new THREE.Color(hot).multiplyScalar(1.9) }, uCold: { value: new THREE.Color(cold).multiplyScalar(1.05) } }, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.raycast = () => {}; S.add(m); return m; }); this.i = 0;
    S.ctx.on(dt => { for (const m of this.list) if (m.visible) { const u = m.material.uniforms; u.uT.value += dt; u.uView.value.set(innerWidth, innerHeight); if (u.uT.value > 0.75) m.visible = false; } }); S.ctx.offs.push(() => { g.dispose(); this.list.forEach(m => m.material.dispose()); });
  }
  throw(p, power = 1) { const m = this.list[this.i++ % 3], u = m.material.uniforms; m.position.copy(p); m.rotation.y = this.i * 1.3; u.uT.value = 0; u.uPow.value = power; m.visible = true; }
}
