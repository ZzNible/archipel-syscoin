// The dial of the challenge of the Forge: half a ring of brass under the block, like the scale of an old instrument. A needle of blued steel swings, a wide blue arc is the target of Syscoin, a small orange arc inside it is the target of Bitcoin.
import { THREE } from '../core/kit.js';
import { damp } from '../core/noise.js';
import { once } from '../core/stage_base.js';

const FACE = /* glsl */`uniform float uR; varying vec2 vP; void main(){ vP = position.xy; vec4 m = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy*uR*1.4; gl_Position = projectionMatrix*m; }`;
/** All angles in radians, 0 = straight down, positive to the right. The orange arc is thicker than the blue one, with a pale edge: it can be told apart by its size and its place, not only by its colour */
export class Swing extends THREE.Mesh {
  /** r = radius in metres, wide = how far the track goes on each side, bold = thicker lines for a small screen */
  constructor(r = 1, wide = 1.3, bold = 1) {
    super(once('forge-swing', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uR: { value: r }, uWide: { value: wide }, uN: { value: 0 }, uT: { value: new THREE.Vector4(0, 0.4, 0, 0.1) }, uIn: { value: new THREE.Vector2() }, uMark: { value: new THREE.Vector3(0, 0, 9) }, uCall: { value: 0 }, uFlash: { value: 0 }, uDraw: { value: 0 }, uK: { value: 1 }, uV: { value: 0 }, uB: { value: bold } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uWide, uN, uCall, uFlash, uDraw, uK, uV, uB; uniform vec4 uT; uniform vec2 uIn; uniform vec3 uMark; varying vec2 vP;
    float arc(float a, float r, float c, float h, float th){ float q = min(h, th)*0.92; vec2 d = vec2(abs(a - c) - h, abs(r - 1.0) - th) + q; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - q; }
    float ray(vec2 p, float a, float r0, float r1){ vec2 u = vec2(sin(a), -cos(a)); float s = clamp(dot(p, u), r0, r1); return length(p - u*s); }
    const vec2 SUN = vec2(0.42, 0.91);
    /** a round bar seen from above: x = across it from -1 to 1, n = the way across. The light comes from above, a little to the right */
    float bulge(float x, vec2 n){ return 0.60 + 0.42*dot(n, SUN)*x + 0.50*pow(max(0.0, 1.0 - abs(x - dot(n, SUN)*0.45)*2.2), 2.0); }
    float shine(float x, vec2 n){ return pow(max(0.0, 1.0 - abs(x - dot(n, SUN)*0.42)*3.4), 2.0); }
    void main(){ vec2 p = vP*1.4, n = normalize(p + 1e-5); float r = length(p), f = fwidth(r)*0.9 + 1e-4, a = atan(p.x, -p.y), W = uWide*uDraw, x = r - 1.0; vec3 blue = vec3(0.012, 0.150, 1.0), amber = vec3(0.94, 0.170, 0.004), night = vec3(0.006, 0.018, 0.075), brass = vec3(0.50, 0.285, 0.080), pale = vec3(1.0, 0.90, 0.72), c = night; float A = 0.0, k;
      #define OVER(col, m) k = (m); c = mix(c, col, k/max(k + A*(1.0 - k), 1e-4)); A = k + A*(1.0 - k)
      #define FILL(d) smoothstep(f, -f, d)
      float tw = 0.026*uB, track = arc(a, r, 0.0, W, tw), wt = 0.046*uB + 0.012*uFlash, ht = 0.076*uB + 0.014*uFlash, wide = arc(a, r, uT.x, uT.y*uDraw, wt), heart = arc(a, r, uT.z, uT.w*uDraw, ht), nd = ray(p, uN, 0.66, 1.17), al = smoothstep(0.62, 1.12, r), fine = uB*(0.007 + 0.018*al), old = uMark.z;
      A = exp(-pow(max(track - 0.004, 0.0)*26.0, 1.3))*0.34 + exp(-pow(max(track, 0.0)*11.0, 1.5))*0.10 + exp(-pow(max(min(wide, heart), 0.0)*15.0, 1.6))*0.10; A = min(A, 0.42);
      // the scale: turned brass, darker in its two grooves, and strokes cut every three degrees, longer every fifteen
      float turned = 0.84 + 0.20*sin(a*5.0 + 1.1) + 0.05*sin(r*620.0)*smoothstep(0.006, 0.002, f), groove = smoothstep(f + 0.003, 0.0, abs(abs(x) - tw*0.62)); vec3 metal = (brass*(0.74 + 0.30*dot(n, SUN)*x/tw)*turned + vec3(0.55, 0.42, 0.24)*pow(max(0.0, 1.0 - abs(x/tw + 0.86*sign(dot(n, SUN)))*4.0), 2.0)*0.8)*(1.0 - 0.60*groove);
      float q = a/0.05236, st = abs(fract(q + 0.5) - 0.5)*0.05236*r, big = step(abs(fract(q/5.0 + 0.5) - 0.5), 0.05), cut = smoothstep(f*0.8, -f*0.4, st - mix(0.0022, 0.0042, big)*uB)*smoothstep(f, -f, abs(x + 0.052*uB + mix(0.0, 0.010, big)*uB) - mix(0.012, 0.022, big)*uB)*smoothstep(W + 0.01, W - 0.01, abs(a));
      OVER(night, cut*0.80); OVER(metal, FILL(track));
      { float e = min(length(p - vec2(sin(W), -cos(W))), length(p - vec2(-sin(W), -cos(W)))); OVER(vec3(0.10, 0.055, 0.018), FILL(e - 0.046*uB)*step(0.02, uDraw)); OVER(brass*1.7*(0.55 + 0.6*smoothstep(0.045, 0.0, length(p - vec2(sign(p.x)*sin(W), -cos(W)) - SUN*0.012))), FILL(e - 0.040*uB)*step(0.02, uDraw)); }
      // two inlays of enamel in raised settings
      vec3 b1 = mix(blue, vec3(0.10, 0.42, 1.0), 0.55*uIn.x + 0.6*uFlash + 0.7*uCall), b2 = mix(amber, vec3(1.0, 0.34, 0.03), 0.70*uIn.y + 0.4*uFlash); float wave = sin(a*170.0 + sin(x*90.0)*1.5)*0.022*smoothstep(0.010, 0.004, f);
      OVER(vec3(0.05, 0.03, 0.012), FILL(wide - 0.021)*0.55); OVER(pale*bulge(x/(wt + 0.013), n)*1.08, FILL(wide - 0.014)); OVER(b1*(bulge(x/wt, n) + 0.22 + wave)*mix(0.62, 1.0, smoothstep(0.0, -0.014, wide)) + vec3(0.42, 0.55, 0.75)*shine(x/wt, n)*0.5, FILL(wide));
      OVER(vec3(0.05, 0.03, 0.012), FILL(heart - 0.024)*0.55); OVER(pale*bulge(x/(ht + 0.016), n)*1.12, FILL(heart - 0.017)); OVER(b2*(bulge(x/ht, n) + 0.26 + wave)*mix(0.66, 1.0, smoothstep(0.0, -0.016, heart)) + vec3(1.0, 0.72, 0.42)*shine(x/ht, n)*0.45, FILL(heart));
      // the light that the needle leaves behind it: none when it rests
      float back = (uN - a)*sign(uV), len = 0.05 + 0.030*abs(uV); OVER(vec3(1.0), smoothstep(len, 0.0, back)*step(0.0, back)*FILL(abs(x) - 0.028)*0.55*step(1e-3, abs(uV)));
      // where the last strike fell: a stroke that stays a moment, and a wave that leaves the arc
      if (old < 1.0) { vec3 mc = uMark.y > 1.5 ? amber : uMark.y > 0.5 ? blue : vec3(0.16, 0.19, 0.26); float g = 1.0 - old, m = ray(p, uMark.x, 0.90, 1.10); if (uMark.y > 0.5) { float w = abs(x - 0.05 - 0.11*(1.0 - g*g)) - 0.012*g; OVER(mc, FILL(w)*smoothstep(uT.y*1.15, uT.y*0.5, abs(a - uT.x))*g*0.9); } OVER(vec3(1.0), FILL(m - 0.024)*g); OVER(mc, FILL(m - 0.012)*g); }
      // the needle: blued steel with a ridge, one side in the light, and a small eye of brass at its tail
      vec2 h = vec2(sin(uN), -cos(uN)), s = vec2(-h.y, h.x); float side = dot(p, s)*sign(dot(s, SUN) + 1e-3), eye = length(p - h*0.665);
      OVER(vec3(1.0), FILL(min(nd - fine, eye - 0.026*uB) - 0.008)); OVER(mix(vec3(0.008, 0.020, 0.075), vec3(0.040, 0.120, 0.400), smoothstep(-0.2*fine - f, 0.2*fine + f, side)) + vec3(0.25, 0.42, 0.80)*smoothstep(0.5*fine, 0.0, abs(side - 0.35*fine))*al*0.35, FILL(nd - fine)); OVER(brass*1.2, FILL(eye - 0.026*uB)); OVER(night, FILL(eye - 0.012*uB)); A *= uK; if (A < 0.004) discard; gl_FragColor = vec4(c, A);
      #include <colorspace_fragment>
    }` }));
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
