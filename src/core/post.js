// The lens: contact shadows, light shafts, glow, miniature depth of field, speed, pulse, film curve and grade per place.
// Everything is written here for this game: the picture is read once per effect, at half size or less, and the last pass puts it all together.
//   post.focus(point | null, { range, blur })  sharp zone around a point of the world; null = back to normal: all sharp in flight,
//                    a sharp stage in front of a soft horizon in the chapters (post.miniature = false removes every softness, at once and at every quality, until true or until the player leaves the place)
//   post.speed(k)    0..1, streaks at the edges      post.pulse(k, point?)  a short wave of light for a success, from the centre or from a point of the world
//   post.dry = true  a storm without the rain on the lens: the lesson draws its own, far behind the blocks
//   post.look(id)    'sea' | 'title' | 'storm' | an island: the colours of the film, blended smoothly. 'storm' also darkens the sky and starts the rain on the sea.
//   post.grade.uniforms.uFlash.value   white flash (thunder)
import * as THREE from 'three';
import { uniforms as U } from './env.js';
import { current } from './quality.js';
import { TONE_GLSL, GRADE } from './render_tone.js';
import { clamp, damp } from './noise.js';

// One film for the whole voyage: neutral shadows, whites that stay white, almost no vignette. The hours change the light, not the lens.
// lo, hi: tints added to the shadows and multiplied on the lights; k contrast, s saturation, e exposure, v vignette, b glow, w shafts
const film = o => ({ lo: [0.002, 0.003, 0.006], hi: [1.008, 1.0, 0.988], k: 0.13, s: 1.05, e: 1.0, v: 0.10, b: 0.62, w: 0.5, ...o });
const LOOKS = { title: film({ w: 0.6 }), sea: film({ w: 0.6 }), storm: film({ s: 0.92, e: 0.95, v: 0.2, b: 0.75 }), forge: film(), phares: film(), ancre: film(), fourches: film(), jumeaux: film(), genesis: film(), pali: film(), observatoire: film({ b: 0.7 }) };
const flat = l => [...l.lo, ...l.hi, l.k, l.s, l.e, l.v, l.b, l.w];

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SAFE = /* glsl */`vec3 safe(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 60.0); } `;
const DEPTH = /* glsl */`uniform sampler2D tDepth; uniform vec4 uPr; uniform vec2 uNF; float lin(float z){ return uNF.x*uNF.y/(uNF.y - z*(uNF.y-uNF.x)); } /* always the exact centre of a point of the depth map: between two of them, rounding draws stripes */ vec3 posAt(vec2 u){ vec2 S = vec2(textureSize(tDepth,0)); u = (floor(u*S)+0.5)/S; float d = lin(texture2D(tDepth,u).r); return vec3((u*2.0-1.0+uPr.zw)*uPr.xy*d, d); } `;
const IGN = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056,0.00583715)))); } ';

// ---------- half size copy: colour without invalid pixels (one of them would blacken every blur), and in alpha the blur circle, negative in front of the focus ----------
const HALF = `${SAFE}${DEPTH} varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform vec4 uFocus;
  void main(){ vec3 s = vec3(0.0); float w = 0.0, cv = 0.0; for (int i=0;i<4;i++){ vec2 o = vec2(i&1, i>>1)-0.5; vec4 t = texture2D(tC, vUv+o*uPx*1.0); vec3 c = safe(t.rgb); cv += t.a*0.25; float k = 1.0/(1.0+max(c.r,max(c.g,c.b))); s += c*k; w += k; }
  float coc = 0.0; if (uFocus.w > 0.0) { float z = texture2D(tDepth,vUv).r, d = lin(z)-uFocus.x; coc = clamp((abs(d)-uFocus.y)/uFocus.z,0.0,1.0)*sign(d)*uFocus.w*(z < 1.0 ? 1.0 : 0.38)*(1.0-smoothstep(0.05,0.50,cv)); } gl_FragColor = vec4(s/w, coc); }`;
// ---------- contact shadows (scalable ambient obscurance): r = light left, g = distance ----------
const AO = n => `${DEPTH}${IGN} varying vec2 vUv; uniform vec2 uPx; uniform vec2 uR;
  void main(){ float z = texture2D(tDepth,vUv).r; if (z >= 1.0) { gl_FragColor = vec4(1.0, 2000.0, 0.0, 1.0); return; } vec3 P = posAt(vUv); float fade = 1.0-smoothstep(uR.y*0.45, uR.y, P.z); if (fade <= 0.0) { gl_FragColor = vec4(1.0, P.z, 0.0, 1.0); return; }
  vec3 r = posAt(vUv+vec2(uPx.x,0.0))-P, l = P-posAt(vUv-vec2(uPx.x,0.0)), u = posAt(vUv+vec2(0.0,uPx.y))-P, d = P-posAt(vUv-vec2(0.0,uPx.y)); vec3 dx = abs(r.z)<abs(l.z)?r:l, dy = abs(u.z)<abs(d.z)?u:d, N = cross(dy,dx); float nl = length(N); if (!(nl > 0.0)) { gl_FragColor = vec4(1.0, P.z, 0.0, 1.0); return; } N /= nl; if (dot(N,P) > 0.0) N = -N;
  float R = uR.x*(1.0+P.z*0.006), sr = min(R/(P.z*uPr.y)*0.5, 0.14), R2 = R*R, phi = ign(gl_FragCoord.xy)*6.2831853, sum = 0.0; float asp = uPx.x/uPx.y;
  for (int i=0;i<${n};i++){ float a = (float(i)+0.5)/float(${n}), th = a*${(n * 0.62).toFixed(2)}*6.2831853+phi; vec3 v = posAt(vUv + vec2(cos(th)*asp, sin(th))*a*sr)-P; float vv = dot(v,v), vn = dot(v,N)-0.0022*P.z-0.012, f = max(R2-vv,0.0); sum += f*f*f*max(vn/(vv+0.012),0.0); }
  float ao = max(0.0, 1.0 - sum*4.6*R/(R2*R2*R2*float(${n}))); gl_FragColor = vec4(mix(1.0, ao, fade), P.z, 0.0, 1.0); }`;
const AOBLUR = `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uD; void main(){ vec2 c = texture2D(tC,vUv).rg; float s = c.r*0.30, w = 0.30; for (int i=-2;i<=2;i++){ if (i==0) continue; vec2 t = texture2D(tC, vUv+uD*float(i)).rg; float k = (abs(float(i))<1.5?0.25:0.16)*max(0.0, 1.0-abs(t.g-c.g)/(0.05*c.g+0.08)); s += t.r*k; w += k; } gl_FragColor = vec4(s/w, c.g, 0.0, 1.0); }`;
// ---------- glow ----------
const BRIGHT = `varying vec2 vUv; uniform sampler2D tC; uniform float uTh; void main(){ vec3 c = texture2D(tC,vUv).rgb; float l = max(c.r,max(c.g,c.b)), s = clamp(l-uTh+0.35,0.0,0.7); s = s*s/1.4; c *= max(s, l-uTh)/max(l,1e-4); gl_FragColor = vec4(min(c, vec3(9.0)), 1.0); }`;
const DOWN = `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; void main(){ vec2 p = uPx; vec3 c = texture2D(tC,vUv).rgb*0.25; c += (texture2D(tC,vUv+p*vec2(-1.0,-1.0)).rgb+texture2D(tC,vUv+p*vec2(1.0,-1.0)).rgb+texture2D(tC,vUv+p*vec2(-1.0,1.0)).rgb+texture2D(tC,vUv+p*vec2(1.0,1.0)).rgb)*0.125; c += (texture2D(tC,vUv+p*vec2(-2.0,0.0)).rgb+texture2D(tC,vUv+p*vec2(2.0,0.0)).rgb+texture2D(tC,vUv+p*vec2(0.0,-2.0)).rgb+texture2D(tC,vUv+p*vec2(0.0,2.0)).rgb)*0.0625; gl_FragColor = vec4(c,1.0); }`;
const UP = `varying vec2 vUv; uniform sampler2D tC, tB; uniform vec2 uPx; uniform vec2 uK; void main(){ vec2 p = uPx; vec3 c = texture2D(tC,vUv).rgb*0.25; c += (texture2D(tC,vUv+vec2(p.x,0.0)).rgb+texture2D(tC,vUv-vec2(p.x,0.0)).rgb+texture2D(tC,vUv+vec2(0.0,p.y)).rgb+texture2D(tC,vUv-vec2(0.0,p.y)).rgb)*0.125; c += (texture2D(tC,vUv+p).rgb+texture2D(tC,vUv-p).rgb+texture2D(tC,vUv+vec2(p.x,-p.y)).rgb+texture2D(tC,vUv+vec2(-p.x,p.y)).rgb)*0.0625; gl_FragColor = vec4(c*uK.x + texture2D(tB,vUv).rgb*uK.y, 1.0); }`;
// ---------- light shafts: bright sky around the sun or the moon, stretched away from it, twice ----------
const SHAFT = n => `${IGN} varying vec2 vUv; uniform sampler2D tC, tDepth; uniform vec4 uSun; uniform float uAsp, uFirst; void main(){ vec2 d = uSun.xy-vUv; float jit = ign(gl_FragCoord.xy); vec3 s = vec3(0.0); float span = uFirst > 0.5 ? 0.62 : 0.62/${n.toFixed(1)}; for (int i=0;i<${n};i++){ float a = (float(i)+jit)/${n.toFixed(1)}*span; vec2 u = vUv+d*a; vec3 c = texture2D(tC,u).rgb; if (uFirst > 0.5) { vec2 q = (u-uSun.xy)*vec2(uAsp,1.0); c = min(c, vec3(2.5))*step(1.0, texture2D(tDepth, clamp(u,0.001,0.999)).r)*exp(-dot(q,q)*9.0)*exp(-a*1.6); } s += c; } gl_FragColor = vec4(s/${n.toFixed(1)}, 1.0); }`;
// ---------- depth of field: a disc of samples; what is sharp in front never bleeds ----------
const DOF = n => `${IGN} varying vec2 vUv; uniform sampler2D tC; uniform float uAsp; void main(){ vec4 c = texture2D(tC,vUv); float phi = ign(gl_FragCoord.xy)*6.2831853; vec3 s = c.rgb; float w = 1.0, near = 0.0; for (int i=0;i<${n};i++){ float r = sqrt((float(i)+0.5)/${n.toFixed(1)}), th = float(i)*2.3999632+phi; vec4 t = texture2D(tC, vUv+vec2(cos(th)/uAsp,sin(th))*r*0.0135); float k = t.a > c.a ? min(abs(t.a),abs(c.a)) : abs(t.a); k = smoothstep(r-0.22, r+0.05, k); float lm = 1.0+0.5*min(max(t.r,max(t.g,t.b)),3.0); s += t.rgb*k*lm; w += k*lm; near += t.a < 0.0 ? k : 0.0; } gl_FragColor = vec4(s/w, clamp(near/${(n * 0.5).toFixed(1)},0.0,1.0)); }`;
// ---------- last pass ----------
const FINAL = luma => `${SAFE}${DEPTH}${IGN}${TONE_GLSL} varying vec2 vUv; uniform sampler2D tC, tAO, tBloom, tShaft, tDof; uniform vec2 uPx; uniform vec4 uFocus, uOn, uPulse, uCen; uniform vec3 uLo, uHi, uShaftC, uAoTint; uniform float uTime, uVig, uFlash, uK, uSat, uExp, uGlow, uSpeed, uAsp;${luma ? '' : ` uniform float uCrisp; float seen(vec2 p){ float l = max(dot(safe(texture2D(tC,p).rgb), vec3(0.2126,0.7152,0.0722)), 0.0)*uExp; return sqrt(l/(1.0+l)); }`}
  void main(){
    vec2 uv = vUv, q = (vUv-uCen.xy)*vec2(uAsp,1.0); float rad = length(q), ring = 0.0;
    if (uPulse.y > 0.001) { float x = (rad-uPulse.x)/(0.06+uPulse.x*0.16); ring = exp(-x*x)*uPulse.y; uv -= (vUv-uCen.xy)/max(rad,0.05)*ring*0.010*uPulse.z; }
    vec4 c0 = texture2D(tC,uv); vec3 c = c0.rgb; float glass = smoothstep(0.05,0.50,c0.a); if (any(isnan(c)) || any(isinf(c))) { c = texture2D(tC,uv+uPx*3.0).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.05,0.05,0.12); } c = clamp(c, 0.0, 60.0);
    float z = texture2D(tDepth,uv).r, d = lin(z);${luma ? '' : `
    float crisp = 0.0; if (uCrisp > 0.0) { // no later pass at this level: the grain of matter is brought out here, never the outlines
      vec2 o = uPx; float m = seen(uv), n = seen(uv+vec2(0.0,o.y)), s = seen(uv-vec2(0.0,o.y)), e = seen(uv+vec2(o.x,0.0)), w = seen(uv-vec2(o.x,0.0)), r = max(m,max(max(n,s),max(e,w)))-min(m,min(min(n,s),min(e,w))); crisp = clamp((m*4.0-n-s-e-w)*uCrisp*(1.0-smoothstep(0.05,0.26,r)), -0.07, 0.07); }`}
    if (uOn.y > 0.5) { // miniature photograph
      vec4 b = texture2D(tDof,uv); float coc = clamp((abs(d-uFocus.x)-uFocus.y)/uFocus.z,0.0,1.0)*uFocus.w*(z < 1.0 ? 1.0 : 0.38)*(1.0-glass); float k = clamp(max(smoothstep(0.06,0.42,coc), b.a*1.4), 0.0, 1.0); c = mix(c, b.rgb, k);${luma ? '' : ' crisp *= 1.0-k;'} }
    if (uOn.x > 0.5 && z < 1.0) { // contact shadows: the grey of the sky light, never black, and never on what glows
      float s = 0.0, w = 1e-4; for (int i=0;i<4;i++){ vec2 t = texture2D(tAO, uv+(vec2(i&1,i>>1)-0.5)*uPx*1.6).rg; float k = 1.0/(0.02+abs(t.g-d)/d); s += t.r*k; w += k; } float ao = s/w; ao = mix(ao, 1.0, max(glass, smoothstep(0.9,2.2,max(c.r,max(c.g,c.b))))); c *= mix(uAoTint, vec3(1.0), ao); }
    if (uSpeed > 0.001) { // speed: the edges stretch, thin streaks of air pass by
      vec2 e = (vUv-0.5)*vec2(uAsp,1.0); float m = smoothstep(0.34,0.95,length(e))*uSpeed; if (m > 0.003) { vec3 s = c; float j = ign(gl_FragCoord.xy); for (int i=1;i<8;i++) s += safe(texture2D(tC, vUv-(vUv-0.5)*(float(i)+j-0.5)*0.0125*m).rgb); c = s/8.0; float an = atan(e.y,e.x)*64.0, id = floor(an), h = fract(sin(id*78.233)*43758.5453), ln = smoothstep(0.34,0.02,abs(fract(an)-0.5)); float run = fract(length(e)*0.55-uTime*(1.5+h*1.8)+h*7.0); c += vec3(0.80,0.90,1.0)*step(0.80,h)*ln*smoothstep(0.0,0.6,run)*smoothstep(1.0,0.80,run)*m*m*0.24; } }
    if (uOn.w > 0.01) { // rain, two curtains
      for (int i=0;i<2;i++) { float fi = float(i), sc = 34.0+fi*30.0; vec2 r = (vUv-0.5)*vec2(uAsp,1.0); r.x += r.y*(0.13+fi*0.03); vec2 g2 = vec2(r.x*sc, r.y*(2.4+fi)+uTime*(5.2-fi*0.9)+fract(sin(floor(r.x*sc)*12.9898+fi*7.0)*43758.5453)*9.0); float h2 = fract(sin(dot(floor(g2),vec2(41.3,289.1)))*24634.63), x2 = abs(fract(g2.x)-0.5), y2 = fract(g2.y); c += mix(vec3(0.42,0.52,0.70), vec3(0.8,0.9,1.0), uFlash)*step(0.70,h2)*smoothstep(0.055+fi*0.04,0.0,x2)*smoothstep(0.0,0.75,y2)*smoothstep(1.0,0.9,y2)*(0.30-0.12*fi)*uOn.w; } }
    vec3 glow = texture2D(tBloom,uv).rgb*uGlow; c += glow; if (uOn.z > 0.5) c += texture2D(tShaft,uv).rgb*uShaftC*(0.22+0.78*smoothstep(12.0,320.0,d)); // little air, little light, in front of what is near
    if (ring > 0.001) c += ring*vec3(1.0,0.86,0.62)*(0.03 + 0.27*smoothstep(0.05, 0.55, dot(c, vec3(0.30,0.59,0.11)))); /* a wave of light on what is lit, never a ring of fog in the night */ c *= uExp*(1.0+ring*0.45);
    vec3 g = sqrt(sysTone(c)); g = sysGrade(g, uLo, uHi, uK, uSat);${luma ? '' : ' g = max(g+crisp, 0.0);'}
    vec2 v = vUv-0.5; float vg = smoothstep(0.10,0.78,dot(v,v)*1.35)*uVig; g *= mix(vec3(1.0), vec3(0.62,0.64,0.70), vg); g += uFlash;
    c = g*g; c = mix(c*12.92, 1.055*pow(max(c,vec3(0.0031308)),vec3(1.0/2.4))-0.055, step(0.0031308,c));
    c += (fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.0,vec2(12.9898,78.233)))*43758.5453)-0.5)*0.0065; // grain, it also hides the steps of the gradients
    gl_FragColor = vec4(c, ${luma ? 'dot(c, vec3(0.299,0.587,0.114))' : '1.0'}); }`;
// ---------- smoothing of what the samples of the scene cannot smooth (glows, thin ropes), and a touch of sharpness everywhere else ----------
const FXAA = `varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; float L(vec2 o){ return texture2D(tC,vUv+o*uPx).a; }
  void main(){ vec4 m = texture2D(tC,vUv); float n = L(vec2(0.0,1.0)), s = L(vec2(0.0,-1.0)), e = L(vec2(1.0,0.0)), w = L(vec2(-1.0,0.0)), lo = min(m.a,min(min(n,s),min(e,w))), hi = max(m.a,max(max(n,s),max(e,w))), r = hi-lo;
  if (r < max(0.045, hi*0.13)) { float amt = 0.16*(1.0-smoothstep(0.0,0.09,r)*0.5); float dl = (m.a*4.0-n-s-e-w)*amt; gl_FragColor = vec4(clamp(m.rgb+dl,0.0,1.0),1.0); return; }
  float nw = L(vec2(-1.0,1.0)), ne = L(vec2(1.0,1.0)), sw = L(vec2(-1.0,-1.0)), se = L(vec2(1.0,-1.0)); vec2 d = vec2(-((nw+ne)-(sw+se)), (nw+sw)-(ne+se)); d = vec2(d.x, d.y); float k = 1.0/(min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*0.03125,0.0078)); d = clamp(d*k,-8.0,8.0)*uPx;
  vec3 a = 0.5*(texture2D(tC,vUv+d*(1.0/3.0-0.5)).rgb+texture2D(tC,vUv+d*(2.0/3.0-0.5)).rgb); vec4 b1 = texture2D(tC,vUv-d*0.5), b2 = texture2D(tC,vUv+d*0.5); vec3 b = a*0.5+0.25*(b1.rgb+b2.rgb); float lb = dot(b,vec3(0.299,0.587,0.114)); gl_FragColor = vec4(lb<lo||lb>hi ? a : b, 1.0); }`;

/** leaves keep no alpha of their own: drawn straight on the page they would let its colour through, so the picture is closed at the end */
const solid = r => { const g = r.getContext(); g.disable(g.SCISSOR_TEST); g.colorMask(false, false, false, true); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); r.state.reset(); /* the engine sets its own state again. Nothing is asked of the card here: the page would wait for the whole picture */ };

export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.on = true; this.whole = false; /* true: a picture that nobody sees, which tries every pass (ahead.js) */ this.time = 0; renderer.toneMapping = THREE.CustomToneMapping; this.exposure = renderer.toneMappingExposure;
    this.reduced = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches; this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.tri.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.passes = 0;
    const V = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
    this.s = { tDepth: { value: null }, uPr: { value: V() }, uNF: { value: new THREE.Vector2(0.3, 2400) }, uFocus: { value: V(10, 10, 10, 0) }, uAsp: { value: 1 }, uTime: { value: 0 } }; // shared by several passes
    this.fu = { ...this.s, tC: { value: null }, tAO: { value: null }, tBloom: { value: null }, tShaft: { value: null }, tDof: { value: null }, uPx: { value: new THREE.Vector2() }, uOn: { value: V() }, uPulse: { value: V() }, uCen: { value: V(0.5, 0.5) }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3(1, 1, 1) }, uShaftC: { value: new THREE.Color() }, uAoTint: { value: new THREE.Vector3(0.44, 0.44, 0.48) }, uVig: { value: 1 }, uFlash: { value: 0 }, uK: { value: GRADE.k }, uSat: { value: GRADE.s }, uExp: { value: 1.08 }, uGlow: { value: 1 }, uSpeed: { value: 0 }, uCrisp: { value: 0.26 } };
    this.grade = { uniforms: this.fu }; this.th = { value: 1.8 }; this.f = { p: null, v: new THREE.Vector3(), z: 20, r: 12, range: 12, blur: 0, want: 0 }; this.crisp = null; /* the place where the soft horizon is switched off */ this.sp = { v: 0, want: 0 }; this.pu = { t: 9, k: 0, p: null }; this.lookId = null; this.lk = flat(LOOKS.title); this._v = new THREE.Vector3(); this.w = this.h = 4;
  }
  // ---------- what the others call ----------
  focus(point, { range = 12, blur = 1 } = {}, cut = false) { const f = this.f; if (point) { f.v.copy(point); f.p = f.v; f.range = range; f.want = clamp(blur, 0, 1.5); } else f.want = 0; f.cut = cut; }
  /** the soft horizon. false: everything is sharp from the next frame on, even while somebody speaks, until true or until the player leaves the place */
  get miniature() { return this.crisp !== this.place(); }
  set miniature(v) { this.crisp = v === false ? this.place() : null; if (this.crisp !== null) this.f.blur = 0; }
  place() { const g = globalThis.__game; return (g?.mode || '') + (g?.level?.id || ''); }
  speed(k) { this.sp.want = clamp(k); }
  look(id) { const g = globalThis.__game; this.lookId = LOOKS[id] ? id : 'sea'; this._place = (g?.mode || '') + (g?.level?.id || ''); /* asked for here, in this place */ }
  pulse(k = 1, point = null) { Object.assign(this.pu, { t: 0, k: clamp(k, 0, 1.5), p: point ? point.clone() : null }); }
  depthOf(p) { return Math.max(0.5, -this._v.copy(p).applyMatrix4(this.camera.matrixWorldInverse).z); }
  // ---------- machinery ----------
  resize(w, h, pr) { w = Math.max(4, Math.round(w * pr)); h = Math.max(4, Math.round(h * pr)); if (w === this.w && h === this.h) return; /* phones say it several times */ this.w = w; this.h = h; this.free(); }
  /** the shaders of the previous size are kept until the new ones have drawn once: they share the same programs, so nothing is compiled again */
  free() { for (const t of this.all || []) { t.depthTexture?.dispose(); t.dispose(); } (this.old ||= []).push(...(this.mats || [])); this.all = this.mats = null; }
  sweep() { if (this.old?.length) { for (const m of this.old) m.dispose(); this.old.length = 0; } }
  target(w, h, o = {}) { const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); this.all.push(t); return t; }
  mat(frag, uniforms = {}, blending = THREE.NoBlending) { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, blending, toneMapped: false }); this.mats.push(m); return m; }
  build(q) {
    this.free(); this.q = q; this.all = []; this.mats = []; const { w, h, s } = this, V2 = (x, y) => ({ value: new THREE.Vector2(x, y) }), T = () => ({ value: null }), hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.rt = this.target(w, h, { samples: q.msaa, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); s.tDepth.value = this.rt.depthTexture; this.fu.uPx.value.set(1 / w, 1 / h); s.uAsp.value = w / h; this.fu.tC.value = this.rt.texture;
    this.half = this.target(hw, hh); this.mHalf = this.mat(HALF, { ...s, tC: { value: this.rt.texture }, uPx: V2(1 / w, 1 / h) });
    if (q.ao) { this.ao = this.target(hw, hh, { format: THREE.RGFormat }); this.ao2 = this.target(hw, hh, { format: THREE.RGFormat }); this.mAO = this.mat(AO(q.ao), { ...s, uPx: V2(1 / hw, 1 / hh), uR: V2(1.2, 90) }); this.mAB = this.mat(AOBLUR, { tC: T(), uD: V2(0, 0) }); this.fu.tAO.value = this.ao.texture; }
    this.bl = []; let bw = hw, bh = hh; for (let i = 0; i < q.bloom && bw > 3 && bh > 3; i++) { this.bl.push({ a: this.target(bw, bh), b: this.target(bw, bh), w: bw, h: bh }); bw = Math.ceil(bw / 2); bh = Math.ceil(bh / 2); } this.mBright = this.mat(BRIGHT, { tC: { value: this.half.texture }, uTh: this.th }); this.mDown = this.mat(DOWN, { tC: T(), uPx: V2(0, 0) }); this.mUp = this.mat(UP, { tC: T(), tB: T(), uPx: V2(0, 0), uK: V2(1, 1) });
    if (q.shafts) { const sw = Math.ceil(w / 4), sh = Math.ceil(h / 4); this.sh = [this.target(sw, sh), this.target(sw, sh)]; this.mSh = this.mat(SHAFT(q.shafts), { tC: T(), tDepth: s.tDepth, uSun: { value: new THREE.Vector4() }, uAsp: s.uAsp, uFirst: { value: 1 } }); this.fu.tShaft.value = this.sh[1].texture; }
    if (q.dof) { this.dof = this.target(hw, hh); this.mDof = this.mat(DOF(q.dof), { tC: { value: this.half.texture }, uAsp: s.uAsp }); this.fu.tDof.value = this.dof.texture; }
    this.mFinal = this.mat(FINAL(q.fxaa), this.fu); if (q.fxaa) { this.ldr = this.target(w, h, { type: THREE.UnsignedByteType }); this.mFx = this.mat(FXAA, { tC: { value: this.ldr.texture }, uPx: V2(1 / w, 1 / h) }); }
  }
  /** asks for the shaders of its passes before the first picture needs them, and says which materials they belong to. Only the last pass draws on the screen, which has other colours than the pictures in between */
  ask(first = false) {
    if (!this.all || this.q !== current()) this.build(current()); const r = this.r, old = r.getRenderTarget(), last = this.mats.includes(this.mFx) ? this.mFx : this.mFinal, some = this.mats.filter(m => m !== last && !(first && (m === this.mSh || m === this.mDof && !this.f.blur && !this.f.cut))) /* the rays of the sun and the soft distance: not in every picture */, go = (L, to) => { const s = new THREE.Scene(); for (const m of L) s.add(new THREE.Mesh(this.tri.geometry, m)); r.setRenderTarget(to); return r.compile(s, this.cam); };
    try { return [...go(some, this.half), ...go([last], null)]; } finally { r.setRenderTarget(old); }
  }
  /** both of them are drawn once, in pictures that nobody reads before they are drawn again */
  try() { const q = this.q, old = this.r.getRenderTarget(); if (!this.all) return; if (q.shafts) { this.mSh.uniforms.tC.value = this.half.texture; this.draw(this.mSh, this.sh[0]); } if (q.dof) this.draw(this.mDof, this.dof); this.r.setRenderTarget(old); }
  draw(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.tri, this.cam); this.passes++; }
  /** the 3D picture itself, before any lens (tools/nan.mjs looks at it) */
  scenePass() { this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.camera); }
  animate(dt) {
    const g = globalThis.__game, f = this.f, s = this.s, fu = this.fu, cam = this.camera; this.time += dt; s.uTime.value = this.reduced ? 0 : this.time % 1000;
    const place = this.place(); if (place !== this._place) { if (this._place !== undefined) this.lookId = null; this._place = place; } // a new place brings back its own look: a storm never follows the player inside a chapter
    const id = this.lookId || (g?.mode === 'level' && LOOKS[g.level?.id] ? g.level.id : g?.mode === 'title' ? 'title' : 'sea'), L = LOOKS[id]; if (id !== this._lk) { this._lk = id; this._to = flat(L); if (g?.env) g.env.stormTarget = id === 'storm' ? 1 : 0; } const k = 1 - Math.exp(-dt * 2.2), v = this.lk; for (let i = 0; i < v.length; i++) v[i] += (this._to[i] - v[i]) * (this.time < 0.3 ? 1 : k);
    const n = U.uNight.value; fu.uLo.value.set(v[0], v[1], v[2]); fu.uHi.value.set(v[3], v[4], v[5]); fu.uK.value = v[6]; fu.uSat.value = v[7] * (1 - 0.06 * n); fu.uExp.value = this.exposure * v[8] * (1 + 0.10 * n); fu.uVig.value = v[9]; fu.uGlow.value = v[10] * (0.95 + 0.25 * n); this.th.value = 1.8 - 0.85 * n; /* sunlit stone never glows; at night a small lamp is enough */ this.wsh = v[11];
    // focus: glides from one subject to the next
    let z = 0, R = f.range, W = 0; const crisp = this.crisp === place; if (f.p && !crisp) { z = this.depthOf(f.v); W = f.want; }
    if (W === 0 && !crisp && g?.mode === 'level' && g.rig?.look) { const G = g.rig, d = G.pos.distanceTo(G.look) * (G.fit?.().back || 1); z = d; R = clamp(d * 0.62, 15, 36); W = 0.46; } // the whole stage stays sharp, only the far shore softens
    if (W > 0) { if (f.cut) f.blur = W; if (f.cut || f.blur < 0.02) { f.z = z; f.r = R; } f.z = damp(f.z, z, 5, dt); f.r = damp(f.r, R, 5, dt); } f.blur = damp(f.blur, W, 3.5, dt); if (W === 0 && f.blur < 0.01) { f.p = null; f.blur = 0; } f.cut = false; s.uFocus.value.set(f.z, f.r, Math.max(3, f.r * 1.1 + f.z * 0.35), f.blur);
    this.sp.v = damp(this.sp.v, this.sp.want, this.sp.want > this.sp.v ? 3.5 : 2.2, dt); fu.uSpeed.value = this.reduced ? 0 : this.sp.v;
    const p = this.pu; p.t += dt; const pk = clamp(p.t / 0.95), pe = 1 - (1 - pk) * (1 - pk); fu.uPulse.value.set(0.04 + pe * 1.25, pk < 1 ? p.k * (1 - pk) * (1 - pk) * Math.min(1, p.t * 14) * (this.reduced ? 0.35 : 1) : 0, this.reduced ? 0 : 1, 0); if (p.t < 1 && p.p) { this._v.copy(p.p).project(cam); fu.uCen.value.set(clamp(this._v.x * 0.5 + 0.5, -0.2, 1.2), clamp(this._v.y * 0.5 + 0.5, -0.2, 1.2), 0, 0); } else if (p.t < 1) fu.uCen.value.set(0.5, 0.5, 0, 0);
  }
  render(dt) {
    const r = this.r, q = current(), old = r.shadowMap.autoUpdate; this.animate(dt); this.passes = 0;
    if (!this.on || !q.post) { if (this.all) this.free(); this.sweep(); const p = this.fu; r.toneMappingExposure = this.fu.uExp.value * (1 + p.uPulse.value.y * 0.35 + p.uFlash.value * 2); r.setRenderTarget(null); r.render(this.scene, this.camera); solid(r); return; }
    r.toneMappingExposure = this.exposure; if (!this.all || this.q !== q) this.build(q); const { s, fu, camera: c } = this; this.scenePass(); r.shadowMap.autoUpdate = false; const e = c.projectionMatrix.elements; s.uPr.value.set(1 / e[0], 1 / e[5], e[8], e[9]); s.uNF.value.set(c.near, c.far);
    this.draw(this.mHalf, this.half);
    if (q.ao) { const lvl = globalThis.__game?.mode === 'level'; this.mAO.uniforms.uR.value.set(lvl ? 1.25 : 2.4, lvl ? 95 : 190); this.draw(this.mAO, this.ao); const d = this.mAB.uniforms, w = this.ao.width, h = this.ao.height; d.tC.value = this.ao.texture; d.uD.value.set(1 / w, 0); this.draw(this.mAB, this.ao2); d.tC.value = this.ao2.texture; d.uD.value.set(0, 1 / h); this.draw(this.mAB, this.ao); }
    // glow: down the ladder, then up again, each step adding its width
    const B = this.bl, N = B.length; this.draw(this.mBright, B[0].a); for (let i = 1; i < N; i++) { this.mDown.uniforms.tC.value = B[i - 1].a.texture; this.mDown.uniforms.uPx.value.set(1 / B[i - 1].w, 1 / B[i - 1].h); this.draw(this.mDown, B[i].a); }
    const W = [0.30, 0.22, 0.17, 0.14, 0.12, 0.13]; let up = B[N - 1].a, first = true; for (let i = N - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.tC.value = up.texture; u.tB.value = B[i].a.texture; u.uPx.value.set(1 / B[i + 1].w, 1 / B[i + 1].h); u.uK.value.set(first ? W[i + 1] : 1, W[i]); this.draw(this.mUp, B[i].b); up = B[i].b; first = false; } fu.tBloom.value = up.texture;
    // light shafts, only when the sun or the moon is in the picture or close to it
    const moon = U.uNight.value > 0.62, dir = moon ? U.uMoonDir.value : U.uSunDir.value, v = this._v.copy(dir).multiplyScalar(1000).add(c.getWorldPosition(this._w ||= new THREE.Vector3())), ahead = c.getWorldDirection(this._d ||= new THREE.Vector3()).dot(dir); let k = 0; if (q.shafts && ahead > 0.1) { v.project(c); const o = Math.max(Math.abs(v.x), Math.abs(v.y)); k = clamp((1.55 - o) / 0.6) * (moon ? 0.42 : 1) * this.wsh * (1 - U.uStorm.value * 0.7) * (moon ? 1 : clamp(1.15 - U.uNight.value * 1.3)); }
    if (this.whole && q.shafts) k = Math.max(k, 0.02); if (k > 0.01) { const u = this.mSh.uniforms; u.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0, 0); u.tC.value = this.half.texture; u.uFirst.value = 1; this.draw(this.mSh, this.sh[0]); u.tC.value = this.sh[0].texture; u.uFirst.value = 0; this.draw(this.mSh, this.sh[1]); fu.uShaftC.value.copy(moon ? this._m ||= new THREE.Color('#9fb8ff') : U.uSunCol.value).multiplyScalar(1.05 * k); }
    const dof = q.dof && (this.whole || s.uFocus.value.w > 0.015); if (dof) this.draw(this.mDof, this.dof);
    fu.uOn.value.set(q.ao ? 1 : 0, dof ? 1 : 0, k > 0.01 ? 1 : 0, this.reduced || this.dry ? 0 : U.uStorm.value); this.draw(this.mFinal, q.fxaa ? this.ldr : null); if (q.fxaa) this.draw(this.mFx, null); r.setRenderTarget(null); r.shadowMap.autoUpdate = old; this.sweep();
  }
}
export { LOOKS };
