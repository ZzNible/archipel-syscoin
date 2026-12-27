// The dial of the challenge of the Forge: half a ring under the block. A needle swings, a wide blue arc is the target of Syscoin, a small orange arc inside it is the target of Bitcoin.
import { THREE } from '../core/kit.js';
import { damp } from '../core/noise.js';
import { once } from '../core/stage_base.js';

const FACE = /* glsl */`uniform float uR; varying vec2 vP; void main(){ vP = position.xy; vec4 m = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy*uR*1.4; gl_Position = projectionMatrix*m; }`;
/** All angles in radians, 0 = straight down, positive to the right. The orange arc is thicker than the blue one, with a white edge: it can be told apart by its size and its place, not only by its colour */
export class Swing extends THREE.Mesh {
  /** r = radius in metres, wide = how far the track goes on each side, bold = thicker lines for a small screen */
  constructor(r = 1, wide = 1.3, bold = 1) {
    super(once('forge-swing', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uR: { value: r }, uWide: { value: wide }, uN: { value: 0 }, uT: { value: new THREE.Vector4(0, 0.4, 0, 0.1) }, uIn: { value: new THREE.Vector2() }, uMark: { value: new THREE.Vector3(0, 0, 9) }, uCall: { value: 0 }, uFlash: { value: 0 }, uDraw: { value: 0 }, uK: { value: 1 }, uV: { value: 0 }, uB: { value: bold } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uWide, uN, uCall, uFlash, uDraw, uK, uV, uB; uniform vec4 uT; uniform vec2 uIn; uniform vec3 uMark; varying vec2 vP;
    float arc(float a, float r, float c, float h, float th){ float q = min(h, th)*0.92; vec2 d = vec2(abs(a - c) - h, abs(r - 1.0) - th) + q; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - q; }
    float ray(vec2 p, float a, float r0, float r1){ vec2 u = vec2(sin(a), -cos(a)); float s = clamp(dot(p, u), r0, r1); return length(p - u*s); }
    void main(){ vec2 p = vP*1.4; float r = length(p), f = fwidth(r)*0.9 + 1e-4, a = atan(p.x, -p.y), W = uWide*uDraw; vec3 blue = vec3(0.012, 0.150, 1.0), amber = vec3(0.94, 0.170, 0.004), night = vec3(0.006, 0.018, 0.075), c = night; float A = 0.0, k;
      #define OVER(col, m) k = (m); c = mix(c, col, k/max(k + A*(1.0 - k), 1e-4)); A = k + A*(1.0 - k)
      #define FILL(d) smoothstep(f, -f, d)
      float track = arc(a, r, 0.0, W, 0.011*uB), wide = arc(a, r, uT.x, uT.y*uDraw, 0.046*uB + 0.012*uFlash), heart = arc(a, r, uT.z, uT.w*uDraw, 0.076*uB + 0.014*uFlash), nd = ray(p, uN, 0.66, 1.17), fine = uB*(0.004 + 0.012*smoothstep(0.62, 1.10, r)), old = uMark.z;
      float end = smoothstep(W + 0.02, W - 0.30, abs(a)); A = (exp(-pow(max(track - 0.004, 0.0)*34.0, 1.3))*0.34 + exp(-pow(max(track, 0.0)*11.0, 1.5))*0.10)*end + exp(-pow(max(min(wide, heart), 0.0)*15.0, 1.6))*0.10; A = min(A, 0.40);
      OVER(vec3(1.0), FILL(track)*0.98*end);
      OVER(vec3(1.0), FILL(wide - 0.013)); OVER(mix(blue, vec3(0.10, 0.42, 1.0), 0.55*uIn.x + 0.6*uFlash + 0.7*uCall), FILL(wide));
      OVER(vec3(1.0), FILL(heart - 0.017)); OVER(mix(amber, vec3(1.0, 0.34, 0.03), 0.70*uIn.y + 0.4*uFlash), FILL(heart));
      // the light that the needle leaves behind it: none when it rests
      float back = (uN - a)*sign(uV), len = 0.05 + 0.030*abs(uV); OVER(vec3(1.0), smoothstep(len, 0.0, back)*step(0.0, back)*FILL(abs(r - 1.0) - 0.028)*0.55*step(1e-3, abs(uV)));
      // where the last strike fell: a stroke that stays a moment, and a wave that leaves the arc
      if (old < 1.0) { vec3 mc = uMark.y > 1.5 ? amber : uMark.y > 0.5 ? blue : vec3(0.16, 0.19, 0.26); float g = 1.0 - old, m = ray(p, uMark.x, 0.90, 1.10); if (uMark.y > 0.5) { float w = abs(r - 1.0 - 0.05 - 0.11*(1.0 - g*g)) - 0.012*g; OVER(mc, FILL(w)*smoothstep(uT.y*1.15, uT.y*0.5, abs(a - uT.x))*g*0.9); } OVER(vec3(1.0), FILL(m - 0.024)*g); OVER(mc, FILL(m - 0.012)*g); }
      OVER(vec3(1.0), FILL(nd - fine - 0.011)); OVER(night, FILL(nd - fine)); A *= uK; if (A < 0.004) discard; gl_FragColor = vec4(c, A); }` }));
    this.frustumCulled = false; this.renderOrder = 8; this.raycast = () => {}; this.u = this.material.uniforms; this.r = r;
  }
  /** needle, its speed, target { c, s: centre and half width of the blue, e, b: same for the orange, from the middle of the blue }, zone: 0 out, 1 blue, 2 orange, call: 1 = the blue asks for a strike */
  set(n, v, t, zone, call, dt) { const u = this.u; u.uN.value = n; u.uV.value = v; u.uT.value.set(t.c, t.s, t.c + t.e, t.b); u.uIn.value.set(damp(u.uIn.value.x, zone ? 1 : 0, 30, dt), damp(u.uIn.value.y, zone > 1 ? 1 : 0, 30, dt)); u.uCall.value = call; u.uFlash.value = damp(u.uFlash.value, 0, 7, dt); u.uMark.value.z += dt / 0.5; return this; }
  /** a strike fell at angle a. q: 0 lost, 1 blue, 2 orange */
  mark(a, q) { this.u.uMark.value.set(a, q, 0); if (q) this.u.uFlash.value = 0.6; return this; }
  /** the network has just moved the target */ flash() { this.u.uFlash.value = 1; return this; }
  draw(k) { this.u.uDraw.value = k; return this; } show(k) { this.u.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.material.dispose(); }
}
