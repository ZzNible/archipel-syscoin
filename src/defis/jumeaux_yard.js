// The pieces of the challenge: two towers of glass storeys, thin lines of light, and the tube where a coin melts to pay. Nothing else is on the screen.
import { THREE } from '../core/kit.js';
import { uniforms, patch, SKY_GLSL, HAZE_GLSL } from '../core/env.js';
import { clamp } from '../core/noise.js';
import { GLASS, MINT, C, once } from '../core/stage_base.js';
import { NACRE, brickGeo, tier } from '../core/stage_glass.js';
import { piece, together, turn, tool } from '../core/stage_craft.js';
import { hewn } from '../lands_forms.js';
import { Coin } from '../levels/jumeaux_parts.js';
import { Crane, Splinters, footGeo, lime } from './jumeaux_crane.js';

/** height of one floor, of the glass, depth ; a thin gap stays between two floors, and the thread goes through it */
export const FLOOR = 1.16, BODY = 1.0, DEEP = 1.34;
const H = FLOOR, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), O = new THREE.Vector3(), CL = new THREE.Color(), FRONT = DEEP / 2;
export const BLUE = '#2f7dff', VIO = '#8a5cf0', GO = '#12b985', BRASS = '#ffb72e', STOP = '#e0283f';

// ---------- a storey: a hollow brick of cast glass like in the lesson, of any width. aA: width, light (below 0 a green edge), gold, the line of light ; aB: seed, number, opacity, grey ----------
const VERT = /* glsl */`attribute vec4 aA, aB; varying vec3 vO, vN, vWP, vC, vWN; varying float vX; flat varying vec3 vB; flat varying vec4 vA, vI;
void main(){ vA = aA; vI = aB; float w = aA.x; vB = vec3(w, ${BODY.toFixed(2)}, ${DEEP.toFixed(2)})*0.5; vec3 p = position; p.x += sign(p.x)*(w - 1.0)*0.5; vO = p; vN = normal; mat4 i = instanceMatrix; i[0] /= w; vec4 l = i*vec4(p, 1.0); vX = l.x; mat4 m = modelMatrix*i; vec4 q = modelMatrix*l; vWP = q.xyz; vWN = normalize(mat3(m)*normal); vC = (inverse(m)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*q; }`;
const FRAG = q => /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vN, vWP, vC, vWN; varying float vX; flat varying vec3 vB; flat varying vec4 vA, vI; uniform vec3 uA, uB, uC, uOa, uOb, uOc, uKeyDir, uKeyCol; uniform sampler2D uDig, tNoise;
${NACRE}
const float W = 0.105, IOR = 1.5; vec3 Hc, Hh, S;
float h1(float s){ return fract(sin(s*91.7 + 12.3)*43758.5453); }
vec3 look(vec3 d){ d = normalize(d); vec3 g = mix(uBounce*1.95 + uLow*0.07, uBounce*0.85 + uAnti*0.03, smoothstep(-0.25, -0.95, d.y)); g = mix(g, uMid*0.42 + uLow*0.10, smoothstep(-0.13, -0.05, d.y)); return mix(g, skyBase(vec3(d.x, max(d.y, 0.02), d.z)), smoothstep(-0.03, 0.02, d.y)); }
vec3 sgn(vec3 r){ return 1.0 - 2.0*step(r, vec3(0.0)); }
float out3(vec3 o, vec3 r, out vec3 n){ vec3 q = (S - o*sign(r))/(abs(r) + 1e-4); float t = max(min(q.x, min(q.y, q.z)), 0.0); n = normalize(vec3(q.x <= t + 1e-5 ? 1.0 : 0.0, q.y <= t + 1e-5 ? 1.0 : 0.0, q.z <= t + 1e-5 ? 1.0 : 0.0)*sign(r)); return t; }
float into(vec3 o, vec3 r, out vec3 n){ o -= Hc; vec3 s = sgn(r), a = (-Hh*s - o)*s/(abs(r) + 1e-4), b = (Hh*s - o)*s/(abs(r) + 1e-4); float t = max(a.x, max(a.y, a.z)), e = min(b.x, min(b.y, b.z)); n = -s*step(vec3(t - 1e-5), a); return t < e && t > 1e-4 ? t : 1e3; }
float leave(vec3 o, vec3 r, out vec3 n){ o -= Hc; vec3 s = sgn(r), b = (Hh*s - o)*s/(abs(r) + 1e-4); float t = max(min(b.x, min(b.y, b.z)), 0.0); n = s*step(b, vec3(t + 1e-5)); return t; }
float mid3(vec3 a){ return a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); }
float rimOf(vec3 p){ return mid3(Hh - abs(p - Hc)); }
void main(){
  float day = 1.0 - uNight, off = vI.w, gold = vA.z, sd = floor(vI.x*32.0 + 0.5)/32.0, F = -vB.y + 0.15; vec3 a = mix(uA, uOa, off), b = mix(uB, uOb, off), c3 = mix(uC, uOc, off); S = vB - 0.012; Hc = vec3(0.0, 0.5*(F + S.y - W), 0.0); Hh = S - W; Hh.y = 0.5*(S.y - W - F);
  vec3 n = normalize(vN), rd = normalize(vO - vC), wn = normalize(vWN), wv = normalize(vWP - cameraPosition), an = abs(n), sc = uKeyCol/max(max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)), 1e-3); float mx = max(an.x, max(an.y, an.z));
  vec3 fl = vec3(an.x >= mx ? sign(n.x) : 0.0, an.y >= mx && an.x < mx ? sign(n.y) : 0.0, an.z >= mx && an.x < mx && an.y < mx ? sign(n.z) : 0.0), r = refract(rd, normalize(mix(fl, n, 0.45)), 1.0/IOR), o = clamp(vO, -S, S), n1, n2;
  // the way of the light: through the wall, the hollow, the wall again
  vec3 p = o, d = r, co = o, cd = r, lit = vec3(0.0), w1 = vec3(0.0, 1.0, 0.0); float len = 0.0, l0 = 0.0, ce = -1.0, sm = 0.0, rim = 0.0; bool gone = false;
  for (int i=0;i<${[3, 4, 5][q]};i++) { float s = into(p, d, n1), e = out3(p, d, n2); if (s < e) { len += s; p += d*s; vec3 x = refract(d, n1, IOR); if (dot(x, x) < 0.01) { d = reflect(d, n1); continue; } float f = leave(p, x, n1); if (ce < 0.0) { co = p; cd = x; ce = f; w1 = -n1; l0 = len; rim = exp(-pow(rimOf(p)*38.0, 2.0)); } p += x*f; rim = max(rim, exp(-pow(rimOf(p)*30.0, 2.0))*0.7); d = refract(x, -n1, 1.0/IOR); continue; }
    len += e; p += d*e; sm = max(sm, smoothstep(-0.075, -0.018, mid3(abs(p) - S))); vec3 x = refract(d, -n2, IOR); if (dot(x, x) < 0.01) d = reflect(d, n2); else { lit = look(x)*(0.72 + 0.28*max(dot(x, n2), 0.0)); gone = true; break; } }
  if (!gone) lit = look(d)*0.85; vec3 e = co + cd*max(ce, 0.0); lit = mix(lit, vec3(dot(lit, vec3(0.3, 0.55, 0.15))), 0.30); float thick = min(len, 2.2) + 0.03;
  vec3 body = lit*pow(max(a*0.86, vec3(0.008, 0.010, 0.012)), vec3(thick*3.3))*2.05, q2; float ds = out3(clamp(o + r*0.10, -S, S), uKeyDir, q2), top = smoothstep(-0.55, 0.50, vO.y), fog = 1.0 - exp(-thick*2.0), in_ = (0.05 + 1.25*exp(-ds*2.6))*mix(0.55, 1.0, day) + 0.08*top;
  body += (a*mix(vec3(1.0), a, 0.35)*in_*0.66 + b*(0.22 + 0.40*uNight))*fog + b*0.02;
  if (n1.y < -0.5 || e.y < F + 0.004) { vec2 u = (e.xz + uKeyDir.xz/max(uKeyDir.y, 0.35)*0.20)/vec2(max(vB.x*1.25, 0.4), 1.0); body += (a*0.85 + c3*0.40)*exp(-dot(u, u)*8.0)*0.46*(0.20 + 0.80*day); }
  body += (c3*0.7 + a*0.3)*(sm*0.16 + rim*mix(0.06, 0.50, exp(-ds*2.0))); body *= 1.0 - 0.42*rim*(1.0 - exp(-ds*2.0));
  // a few payments rest inside ; ours comes when nobody can undo the floor any more
  float best = 1e3, gi = 0.0, hg = 0.0, tb = cd.y < -1e-3 ? (F - co.y)/cd.y : -1.0, sh = 0.0; vec3 hn = vec3(0.0), fp = co + cd*max(tb, 0.0); if (ce > 0.0) for (int i=0;i<3;i++) { float f = float(i), u = h1(sd + f*3.1), R = 0.135 + 0.03*h1(sd + f*5.7); vec3 g = vec3((f - 1.0)*0.56 + 0.12 + (u - 0.5)*0.18, F + R, (h1(sd + f*7.9) - 0.5)*0.4); bool au = i == 1 && gold > 0.0; if (au) { R = mix(R, 0.20, gold); g = vec3(0.0, F + R, 0.12); } if (abs(g.x) > vB.x - 0.30 || (u > 0.8 && !au) || (vB.x < 0.7 && !au)) continue; vec3 oc = co - g; float k = dot(oc, cd), h = k*k - dot(oc, oc) + R*R; if (tb > 0.0 && tb < ce + 0.01) { vec3 z = fp - g; float s = R*R/dot(z, z); sh = max(sh, s*s); } if (au) { vec3 cp = oc - cd*min(k, 0.0); gi = exp(-max(length(cp) - R, 0.0)*7.0)*gold; } if (h > 0.0) { float s = -k - sqrt(h); if (s > -0.02 && s < best) { best = s; hn = (oc + cd*s)/R; hg = au ? gold : 0.0; } } }
  body *= 1.0 - 0.60*sh; if (best < 1e2) { vec3 pc = nacre(normalize(hn + 0.045*sin(hn.yzx*5.0 + sd*20.0)), cd, uKeyDir, sc, day, hg, hg*(0.15 + 0.25*uNight)); pc *= mix(0.55, 1.0, clamp((co.y + cd.y*best - F)*4.2, 0.0, 1.0)); pc *= mix(mix(vec3(1.0), a*0.36 + 0.70, 0.72), vec3(1.0), hg); float hide = (1.0 - exp(-(l0 - 0.10)*mix(3.0, 1.2, hg)))*0.9; body = mix(pc, body, clamp(hide + off*0.35, 0.0, 0.94)); } body += vec3(1.0, 0.47, 0.07)*gi*(0.18 + 0.2*uNight);
  // a perfect floor: one line of light runs through both twins. vA.w below 1: how far its head has gone ; then it fades to a thread
  if (vA.w > 0.0 && ce > 0.0) { float hd = min(vA.w, 1.0), gl = mix(1.0, 0.0, clamp(vA.w - 1.0, 0.0, 1.0)), dl = length(cd.yz) + 1e-4, dd = abs(co.y*cd.z - co.z*cd.y)/dl, at = vX + (co.x - vO.x) + cd.x*clamp(-dot(co.yz, cd.yz)/(dl*dl), 0.0, ce), hx = mix(-4.6, 4.6, hd), on = smoothstep(hx + 0.15, hx - 0.25, at); body += (vec3(0.80, 0.95, 1.0)*smoothstep(0.050, 0.018, dd)*1.7 + (c3*0.8 + 0.2)*exp(-dd*7.5)*0.62)*on*(gl*gl*0.94 + 0.06) + vec3(0.8, 0.95, 1.0)*exp(-dd*5.0 - abs(at - hx)*3.0)*1.1*step(vA.w, 0.999); }
  // the polished skin mirrors the sky, the clouds and the sun
  float bev = smoothstep(0.985, 0.90, mx); vec3 wm = normalize(wn + (1.0 - bev)*0.014*vec3(sin(vO.y*7.0 + vO.z*5.0 + sd*9.0), sin(vO.x*6.0 + vO.z*4.0), sin(vO.x*5.0 - vO.y*6.0))), rf = reflect(wv, wm), ab = normalize(vec3(rf.x, abs(rf.y), rf.z) + vO*0.42), mir = rf.y > 0.0 ? skyBase(rf) : mix(skyBase(ab)*0.8, uBounce*1.9 + uLow*0.06, smoothstep(0.0, -0.22, rf.y)); float fz = 0.045 + 0.80*pow(1.0 - max(-dot(wv, wm), 0.0), 4.6);
  ${q ? 'float cl = texture2D(tNoise, ab.xz/(ab.y + 0.55)*0.20 + vec2(0.13 + sd*0.02, 0.31 + vWP.y*0.012)).r, cu = smoothstep(0.47, 0.66, cl)*(1.0 - bev); mir += (uHor*0.5 + 0.35*day)*cu*(1.0 - 0.7*uNight); fz += 0.055*cu;' : ''}
  vec3 c = mix(body, mir, min(fz, 0.9)); float gs = max(dot(rf, uKeyDir), 0.0); c += sc*(pow(gs, 900.0)*5.0 + pow(gs, 60.0)*0.16)*mix(0.45, 1.0, day);
  // the ground bevel: frosted, two bright hairs where it meets the polish. Green when the place is right, leaf of gold when the floor is locked
  float dl = max(dot(wn, uKeyDir), 0.0), up = smoothstep(-0.55, 0.85, wn.y), gr = texture2D(tNoise, (an.x > an.y ? vO.zy : vO.xz)*2.3 + vO.y).b, fw = fwidth(mx); vec3 frost = (c3*0.40 + a*0.40 + 0.04)*(sc*dl*0.98*mix(0.5, 1.0, day) + (0.05 + 0.46*up*up)*mix(vec3(0.62, 0.72, 0.95), vec3(0.92, 0.98, 1.06), day))*(0.80 + 0.40*gr) + a*0.07; frost += sc*pow(max(dot(wn, normalize(uKeyDir - wv)), 0.0), 26.0)*0.55*day;
  float band = smoothstep(0.955, 0.86, mx), hair = smoothstep(0.985, 0.955, mx)*(1.0 - band)/(1.0 + 9.0*fw); c = mix(c, mix(body*1.15, frost, 0.50), band); c += (c3*0.6 + 0.4)*hair*(0.10 + 1.5*dl + 0.40*up)*(0.6 + 0.8*gr);
  vec3 leaf = vec3(1.0, 0.62, 0.16), jade = vec3(0.16, 0.95, 0.66)*1.12; c = mix(c, leaf*(0.30 + 0.75*dl*day + 0.42*up + 0.15*uNight)*(0.85 + 0.3*gr) + sc*pow(max(dot(wn, normalize(uKeyDir - wv)), 0.0), 18.0)*0.5, gold*max(band, hair*0.6)*0.95); c = mix(c, jade*(0.40 + 0.55*dl + 0.38*up), clamp(-vA.y, 0.0, 1.0)*max(band*0.94, hair*0.5)); c += (a*0.6 + 0.4)*max(vA.y, 0.0)*(0.22 + 0.42*band);
  // its number, cut in the corner
  vec2 u = (vO.xy - vec2(-vB.x + 0.17, vB.y - 0.47))/vec2(0.185, 0.34), gx = dFdx(u)*vec2(0.1, 1.0), gy = dFdy(u)*vec2(0.1, 1.0);
  if (vI.y > 0.5 && n.z > 0.9 && !(gold > 0.0 && vB.x < 0.7)) { float k = floor(vI.y + 0.5), N = k > 99.5 ? 3.0 : k > 9.5 ? 2.0 : 1.0, i = floor(u.x); if (i >= 0.0 && i < N && u.y > 0.0 && u.y < 1.0) { float g = floor(mod(k/pow(10.0, N - 1.0 - i) + 0.001, 10.0)), fd = smoothstep(0.62, 0.8, vB.x*2.0); vec2 uv = vec2((g + clamp(fract(u.x), 0.04, 0.96))/10.0, u.y); float ink = textureGrad(uDig, uv, gx, gy).a; ${q ? 'float k1 = textureGrad(uDig, uv + vec2(-0.0035, 0.035), gx, gy).a, k2 = textureGrad(uDig, uv + vec2(0.0035, -0.035), gx, gy).a; c *= 1.0 - 0.40*k1*(1.0 - ink)*fd; c += (c3*0.5 + 0.2)*k2*(1.0 - ink)*0.20*fd;' : ''} c = mix(c, vec3(0.98), ink*0.95*fd); } }
  float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(wv, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*0.45); if (any(isnan(c)) || any(isinf(c))) c = b;
  gl_FragColor = vec4(min(c, vec3(8.0)), vI.z);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const digits = () => once('jy-dig', () => { const c = document.createElement('canvas'); c.width = 640; c.height = 118; const x = c.getContext('2d'); x.font = '620 100px "Google Sans Flex Rounded", sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(String(i), 32 + i * 64, 64); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
// ---------- lines: the outline of a place, a thread, an arrow that goes down ----------
const LINE = [/* glsl */`attribute vec4 aL; attribute vec3 aC; varying vec2 vP; varying vec4 vL; varying vec3 vCol; uniform float uH; void main(){ vL = aL; vCol = aC; vP = position.xy*aL.xy; mat4 m = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix; vec3 p = position; if (aL.z > 0.5 && aL.z < 1.5) { vec4 c = m*vec4(0.0, 0.0, 0.0, 1.0); float k = max(1.0, 3.0/(min(aL.x, aL.y)*projectionMatrix[1][1]/c.w*uH*0.5)); if (aL.x > aL.y) p.y *= k; else p.x *= k; } /* a thread is never thinner than three pixels */ gl_Position = m*vec4(p, 1.0); }`, /* glsl */`varying vec2 vP; varying vec4 vL; varying vec3 vCol;
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d*clamp(dot(q, d)/dot(d, d), 0.0, 1.0)); }
void main(){ float w = fwidth(vP.x) + fwidth(vP.y) + 1e-5, d, k; vec3 c = vCol; vec2 h = vL.xy*0.5; if (vL.z < 0.5) { vec2 q = abs(vP) - h + 0.10; d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.07) - max(vL.z > 0.2 ? 0.019 : mix(0.015, 0.032, smoothstep(-0.40, -0.45, vP.y/vL.y)), w*0.7); k = smoothstep(w*0.7, -w*0.7, d); if (vL.z < 0.2) k *= mix(0.50, 1.0, max(vL.z*10.0, smoothstep(-0.20, -0.40, vP.y/vL.y))); } /* the place: its foot is drawn, the rest is only hinted */
  else if (vL.z < 1.5) { float r = min(h.x, h.y); vec2 q = abs(vP) - h + r; d = length(max(q, 0.0))/r; k = smoothstep(1.0, 0.72, d); c = mix(vCol, vec3(1.0), smoothstep(0.62, 0.15, d)*0.8); if (vL.z > 1.2) k = smoothstep(1.0, 0.3, abs(vP.y)/h.y)*pow(max(1.0 - vP.x*vP.x/(h.x*h.x), 0.0), 1.5); }
  else { d = min(seg(vP, vec2(-0.36, 0.16), vec2(0.0, -0.16)), seg(vP, vec2(0.36, 0.16), vec2(0.0, -0.16))) - 0.075; k = smoothstep(w*0.7, -w*0.7, d); }
  k *= vL.w; if (k < 0.004) discard; gl_FragColor = vec4(c, k);
  #include <colorspace_fragment>
}`];
const storey = () => once('jy-box', () => brickGeo(1, BODY, DEEP, 0.052));
/** the storey seen from afar, when the whole work is shown: only the first and the last line of points of each bevel, so the same outline with a fifth of the triangles */
const plain = () => once('jy-far', () => { const g = storey().clone(), n = Math.sqrt(g.attributes.position.count / 6), L = [0, n / 2 - 1, n / 2, n - 1], I = []; for (let f = 0; f < 6; f++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const k = (a, b) => (f * n + L[a]) * n + L[b], p = k(i, j), q = k(i + 1, j), r = k(i, j + 1), s = k(i + 1, j + 1); I.push(...(f % 2 ? [p, r, q, r, s, q] : [p, q, r, r, q, s])); } g.setIndex(I); return g; });

/** All the storeys of both towers, the pair that swings, the pieces that fall, and the lines: a handful of draw calls whatever the height */
class Stack {
  constructor(cap) {
    const g = this.group = new THREE.Group(), inst = (geo, mat, n, attrs, cast) => { const q = geo.clone(), m = new THREE.InstancedMesh(q, mat, n); for (const [k, s] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!cast; m.count = 0; m.raycast = () => {}; g.add(m); return m; };
    const old = GLASS.old.map(C), mat = (kind, soft) => { const T = GLASS[kind].map(C); return new THREE.ShaderMaterial({ uniforms: { ...uniforms, uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uOa: { value: old[0] }, uOb: { value: old[1] }, uOc: { value: old[2] }, uDig: { value: digits() } }, vertexShader: VERT, fragmentShader: FRAG(tier()), transparent: soft, depthWrite: !soft }); }, at = [['aA', 4], ['aB', 4]];
    this.full = ['sys', 'nevm'].map(k => inst(storey(), mat(k, false), cap, at, true)); this.far = ['sys', 'nevm'].map(k => inst(plain(), mat(k, false), cap, at, true)); this.pale = ['sys', 'nevm'].map(k => inst(storey(), mat(k, true), 24, at, false)); this.pale.forEach(m => { m.renderOrder = 3; });
    this.line = inst(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uH: { value: innerHeight } }, vertexShader: LINE[0], fragmentShader: LINE[1] }), 260, [['aL', 4], ['aC', 3]], false); this.line.renderOrder = 4; this.all = [...this.full, ...this.far, ...this.pale, this.line]; this.begin();
  }
  begin() { this.line.material.uniforms.uH.value = innerHeight; for (const m of this.all) m.count = 0; }
  /** one storey. side 0 = Core, 1 = NEVM; y = its underside; w = its width; o: { z, rot, rx, lit (negative: a green edge), gold 0..1, run = the line of light (0..1 its head, 1..2 it fades), off 0..1 = grey glass, a = opacity, n = number, sq = squash, far = the simple form } */
  put(side, x, y, w, { z = 0, rot = 0, rx = 0, lit = 0, gold = 0, run = 0, off = 0, a = 1, n = 0, sq = 1, k = 1, seed = 0, far = false } = {}) {
    const m = (a < 0.995 ? this.pale : far ? this.far : this.full)[side], i = m.count; if (i >= m.instanceMatrix.count || a < 0.004) return; m.count++; Q.setFromEuler(E.set(rx, 0, rot)); O.set(0, BODY / 2 * sq + (H - BODY) / 2, 0).multiplyScalar(k).applyQuaternion(Q);
    const ww = w * (1.6 - 0.6 * sq); M.compose(P.set(x + O.x, y + O.y, z + O.z), Q, S.set(ww * k, sq * k, k)); m.setMatrixAt(i, M); m.geometry.attributes.aA.setXYZW(i, ww, lit, gold, run); m.geometry.attributes.aB.setXYZW(i, seed * 40, n, a, off);
  }
  _ink(mode, x, y, z, w, h, color, a) { const m = this.line, i = m.count; if (i >= m.instanceMatrix.count || a < 0.01) return; m.count++; m.setMatrixAt(i, M.makeScale(w, h, 1).setPosition(x, y, z)); m.geometry.attributes.aL.setXYZW(i, w, h, mode, a); CL.set(color); m.geometry.attributes.aC.setXYZ(i, CL.r, CL.g, CL.b); }
  /** the outline of a storey. full: the whole of it, not only its foot */ frame(x, y, w, color, a, full = 0, z = FRONT + 0.02, grow = 0) { this._ink(full, x, y + H / 2, z, w + 0.06 + grow, BODY + 0.06 + grow, color, a); }
  /** a thread, lying or standing */ lie(x0, x1, y, z, t, color, a = 1) { this._ink(1, (x0 + x1) / 2, y, z, Math.max(t, Math.abs(x1 - x0) + t), t, color, a); } stand(x, y0, y1, z, t, color, a = 1) { this._ink(1, x, (y0 + y1) / 2, z, t, Math.max(t, y1 - y0), color, a); }
  arrow(x, y, z, k, color, a) { const m = this.line, i = m.count; if (i >= m.instanceMatrix.count) return; m.count++; m.setMatrixAt(i, M.makeScale(k, k * 0.6, 1).setPosition(x, y, z)); m.geometry.attributes.aL.setXYZW(i, 1, 0.6, 2, a); CL.set(color); m.geometry.attributes.aC.setXYZ(i, CL.r, CL.g, CL.b); }
  end() { for (const m of this.all) { m.visible = m.count > 0; if (!m.visible) continue; for (const a of [m.instanceMatrix, ...Object.values(m.geometry.attributes).filter(q => q.isInstancedBufferAttribute)]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } } }
  dispose() { for (const m of this.all) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}

export class Yard {
  constructor(g, { D, W0 }) {
    this.g = g; this.D = D; this.stack = new Stack(150); this.crane = new Crane(D); this.chips = new Splinters([24, 44, 72][tier()]); g.add(this.stack.group); g.add(this.crane.group); g.add(this.chips); this.bits = []; this.ghosts = []; this.warn = 0; this.warnK = 0; this.gusts = []; g.offs.push(() => { this.stack.dispose(); this.crane.dispose(); this.chips.dispose(); });
    const stone = lime(), foot = footGeo(W0, DEEP); for (const s of [-1, 1]) { const a = new THREE.Mesh(foot, stone); a.position.set(s * D, 0, 0); a.castShadow = a.receiveShadow = true; a.raycast = () => {}; g.add(a); } g.offs.push(() => [foot, stone].forEach(q => q.dispose()));
  }
  begin() { this.stack.begin(); this.crane.begin(); }
  // ----- what ties the twins
  /** two storeys of the same height are tied by one bar of steel ; pins go down to the floor below. run: the line of light */
  weave(f, y, run, under) { const x = f.r - f.w / 2 + 0.03, h = y + H / 2, k = this.crane; k.rod(P1.set(-x, h, 0), P2.set(x, h, 0), 0.036); if (run > 0 && run < 2) { const e = Math.min(run, 1) * 9.2 - 4.6, a = run < 1 ? 1 : (2 - run) ** 2; if (e > -x) this.stack.lie(-x, Math.min(x, e), h, 0.05, 0.075, '#dcf1ff', a); } if (under) for (const s of [-1, 1]) { const m = s * (f.r + under.r) / 2; k.rod(P1.set(m, y - 0.10, 0.2), P2.set(m, y + 0.10, 0.2), 0.05); } }
  threads(q, y, near) { const x = q.p - q.w / 2, h = y + H / 2, k = this.crane; if (q.dark) { k.rod(P1.set(-x, h, 0), P2.set(-0.16 * x, h - 0.05, 0), 0.034); return; } k.rod(P1.set(-x, h, 0), P2.set(x, h, 0), 0.034); if (near > 0.5) this.stack.lie(-x, x, h, 0.05, 0.075, GO, 1); }
  /** the place that waits for the pair: it turns green when the pair is exactly above it */
  place(f, y, near, a) { for (const s of [-1, 1]) this.stack.frame(s * f.r, y, f.w, near > 0.5 ? GO : s < 0 ? BLUE : VIO, a * (0.92 + 0.08 * near), 0.1 * near); }
  /** a floor of the branch that is going away: pale glass, one thin outline */
  ghost(f, y, t, a = 1, i = 0) { const p = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.7); for (const s of [0, 1]) { const x = (s ? 1 : -1) * f.r; this.stack.put(s, x, y, f.w, { seed: f.seed, off: 0.92, a: (0.26 + 0.10 * p) * a, lit: 0.1 }); this.stack.frame(x, y, f.w, STOP, (0.45 + 0.45 * p) * a, 0.3); } }
  /** the crane follows the pair. low: nothing is seen below this height */
  carry(q, yy, dt, t) { const g = this.g; this.crane.tick(dt, t, q, yy, g.topY, H, g.view === 'end' ? -9 : g.camY - (g.portrait ? 18 : 10), g.pour?.on); }
  // ----- events
  fall(r, y, w, seed, dir, push) { this.crane.let(push < 1 ? 0 : 0.6); for (const s of [0, 1]) { const e = s ? 1 : -1; this.bits.push({ side: s, x: e * r, y, z: 0.1, w: Math.max(0.26, w), vx: e * dir * (0.35 + push * 0.5), vy: 0.6, vz: 1.5, rot: 0, vr: -e * dir * (1.7 + push), rx: 0, seed, t: 0, k: 1 }); } }
  /** glass that hits something: it breaks into two lumps and a handful of splinters */
  crack(b) { const n = this.g.app.reduced ? 3 : [6, 10, 15][tier()], c = b.side ? VIO : BLUE, cs = Math.cos(b.rot), sn = Math.sin(b.rot); this.chips.burst(n, [b.x - sn * 0.5, b.y + 0.5, b.z], [Math.max(0.12, b.w * 0.42), 0.36, 0.4], c, { dx: b.vx * 0.7, up: 2.2, size: 0.15 }); for (const s of [-1, 1]) this.bits.push({ ...b, w: Math.max(0.26, b.w * 0.55), k: 0.62, x: b.x + cs * s * b.w * 0.25 + sn * -0.2, y: b.y + 0.2 + sn * s * b.w * 0.25, vx: b.vx + s * 0.9, vy: b.vy + 1.6, vr: b.vr * 1.4 - s * 1.5, broken: true, t: b.t }); }
  land(r, w, y, best, streak) {
    const g = this.g, calm = g.app.reduced; this.crane.let(1); for (const s of [-1, 1]) { const x = s * r; if (!calm) for (let i = 0; i < [4, 6, 9][tier()]; i++) { const e = i & 1 ? 1 : -1, u = Math.random(); g.fx.emit(g.world([x + e * w * (0.36 + 0.16 * u), y + 0.06, FRONT * (0.3 + 0.7 * Math.random())]), '#efe7d8', { v: [e * (0.5 + 1.3 * u), 0.15 + 0.5 * Math.random(), 0.7], life: 0.4 + 0.35 * u, size: 0.30 + 0.2 * u, grow: 1.6, grav: -0.4, kind: 4, add: 0, k: 1, drag: 3 }); } // dust, pressed out by the weight
      if (!best && !calm) for (const e of [-1, 1]) this.chips.burst([2, 3, 5][tier()], [x + e * w / 2, y + 0.5, 0.2], [0.03, 0.42, 0.5], s < 0 ? BLUE : VIO, { dx: e * 0.9, up: 1.2, speed: 0.9, size: 0.065 }); if (best && streak > 2) g.fx.ring(g.world([x, y + 0.1, 0]), MINT, { size: 1.7 + streak * 0.05, dur: 0.4, width: 0.03 }); }
  }
  grow(r, w, y) { const g = this.g; for (const s of [-1, 1]) g.fx.ring(g.world([s * r, y + 0.5, 0]), BRASS, { size: w * 0.95, dur: 0.5, width: 0.04 }); }
  /** a floor nobody can undo any more: its edge turns to gold */
  lock(f, y) { const g = this.g; for (const s of [-1, 1]) g.fx.ring(g.world([s * f.r, y + 0.5, 0]), BRASS, { size: 2.0, dur: 0.8, width: 0.035 }); }
  lift(f, y) { this.ghosts.push({ f, y, t: 0 }); }
  answer(r, y) { const g = this.g; g.fx.ring(g.world([r, y + H / 2, FRONT + 0.2]), VIO, { size: 1.5, normal: [0, 0, 1], dur: 0.45, width: 0.045 }); }
  arrows(n) { this.warn = n; }
  /** the wind: a few long, thin wisps and a leaf that cross the picture */
  wind(k, y) { const g = this.g; if (g.app.reduced || Math.random() > 0.10) return; const s = Math.random() < 0.5 ? -1 : 1, h = y - 1.2 + Math.random() * 4.5; this.gusts.push({ s, y: h, x: s * 0.6, t: 0, k, l: 1.6 + Math.random() * 1.8 }); if (Math.random() < 0.5) g.fx.emit(g.world([s * 0.8, h, 1.3]), '#8f9a4a', { v: [s * 7, 0.6, 0], life: 0.9, size: 0.34, grav: -1.2, kind: 5, add: 0, k: 1, drag: 0.4, rot: Math.random() * 6, spin: 8 }); }

  tick(dt, t) {
    const g = this.g, K = this.stack, more = []; this.bits = this.bits.filter(b => { b.t += dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.vr * dt; b.rx += dt * 0.6; if (b.t > 0.9) return false; if (!b.broken && b.t > 0.30) { more.push(b); return false; } K.put(b.side, b.x, b.y, b.w, { z: b.z, rot: b.rot, rx: b.rx, seed: b.seed, k: b.k, a: b.t > 0.5 ? (0.9 - b.t) / 0.4 : 1 }); return true; }); more.forEach(b => this.crack(b)); this.chips.tick(dt);
    this.ghosts = this.ghosts.filter(b => { b.t += dt; const k = b.t / 0.42; if (k >= 1) return false; this.ghost(b.f, b.y + k * k * 1.8, t, 1 - k); return true; });
    this.gusts = this.gusts.filter(b => { b.t += dt; b.x += b.s * dt * 13; const a = Math.sin(clamp(b.t / 0.6) * Math.PI); if (b.t > 0.6) return false; K._ink(1.3, b.x + b.s * b.l / 2, b.y, 1.1, b.l, 0.035, '#ffffff', 0.55 * a * b.k); return true; });
    this.warnK += ((this.warn ? 1 : 0) - this.warnK) * Math.min(1, dt * 9); if (this.warnK > 0.02) { const mid = (g.floors.length - this.warn / 2) * H; for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; K.arrow(0, mid + 0.75 - k * 1.5, 0.9, 0.86, STOP, this.warnK * Math.sin(k * Math.PI)); } }
  }
}
const P1 = new THREE.Vector3(), P2 = new THREE.Vector3();

// ---------- to pay: a coin of 100 melts whole in a tube of clear glass; stop the light at the amount, the rest comes back as change ----------
const RT = 0.52, HT = 2.9;
// a thick wall of glass: a dark line where the inside begins, windows of sky on its sides, ten marks cut and filled with white
const clearGlass = () => patch(new THREE.MeshLambertMaterial({ color: '#dcebff', transparent: true, depthWrite: false }), { rim: 0, local: true, key: 'jy-tube', extraVert: 'vOP = position;', extraFrag: /* glsl */`{ float nv = clamp(-dot(sysN, sysV), 0.0, 1.0), x_ = sqrt(max(1.0 - nv*nv, 0.0)), in_ = smoothstep(0.025, 0.0, abs(x_ - 0.885)), wall = smoothstep(0.875, 0.90, x_), side = dot(cross(sysV, sysN), vec3(0.0, 1.0, 0.0)); vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.05, rf.z))); float hl = smoothstep(0.030, 0.012, abs(side - 0.52)) + 0.45*smoothstep(0.020, 0.008, abs(side - 0.62)) + 0.5*smoothstep(0.05, 0.02, abs(side + 0.70)); vec3 c = mix(vec3(0.62, 0.74, 0.86)*(sk + 0.1), sk*1.05, wall); c = mix(c, vec3(0.10, 0.17, 0.24), in_*0.65 + smoothstep(0.975, 1.0, x_)*0.45); float al = 0.07 + 0.42*wall + 0.45*in_ + 0.25*smoothstep(0.96, 1.0, x_); c = mix(c, uKeyCol*0.30 + 0.75, clamp(hl, 0.0, 1.0)); al = max(al, clamp(hl, 0.0, 1.0)*0.78);
  float v = vOP.y/${HT.toFixed(2)}*10.0, i_ = floor(v + 0.5), an = atan(vOP.x, vOP.z), lg = mod(i_, 5.0) < 0.5 ? 0.62 : 0.40, fw = fwidth(v)*0.6, tk = smoothstep(0.055 + fw, 0.055 - fw, abs(v - i_))*step(0.5, i_)*step(i_, 9.5)*smoothstep(-0.02, 0.0, an + 0.80)*smoothstep(0.02, 0.0, an + 0.80 - lg); c = mix(c, vec3(0.97), tk); al = max(al, tk*0.92); outgoingLight = c; diffuseColor.a = clamp(al, 0.0, 0.95); }` });
// melted silver that has taken the light of the payment: it mirrors the sky in tall bands, it glows under its skin
const lightIn = u => patch(new THREE.MeshLambertMaterial({ color: '#2f7dff' }), { rim: 0, local: true, uni: u, key: 'jy-liq', pars: 'uniform vec3 uA, uB, uC; uniform float uHot;', extraVert: 'vOP = position;', extraFrag: /* glsl */`{ float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), top = step(0.9, vON.y), side = dot(cross(sysV, sysN), vec3(0.0, 1.0, 0.0)), w_ = texture2D(tNoise, vec2(side*0.35, vWP.y*0.13 - uTime*0.05)).r - 0.5; vec3 rf = reflect(sysV, normalize(sysN + vec3(w_*0.35, 0.0, 0.0))), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z))); float bands = smoothstep(0.30, 0.42, side + w_*0.2)*smoothstep(0.80, 0.62, side) + 0.55*smoothstep(-0.42, -0.60, side)*smoothstep(-0.92, -0.80, side); vec3 c = mix(uB*0.80, uA*1.05, 0.35 + 0.55*nv); c = mix(c, (sk*0.6 + 0.45)*mix(vec3(1.0), uC, 0.35), bands*0.72); c += uC*0.18*pow(1.0 - nv, 2.0); float yy = vWP.y, sf = smoothstep(0.955, 1.0, vOP.y); c += mix(uC, vec3(1.0, 0.95, 0.84), 0.5)*sf*(0.25 + 0.7*uHot); outgoingLight = mix(c, mix(uA*0.55 + uC*0.55, vec3(1.25, 1.18, 1.0), uHot*smoothstep(0.42, 0.0, length(vOP.xz))), top); }` });
/** the stand: a base of oak, a foot and a collar of brass, a post of steel that carries the crucible */
const stand = () => once('jy-stand', () => { const h = HT, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), n = [24, 36, 56][tier()], ring = (r, y, w, t, kind, rub = 0.3) => piece(turn([[r, y - w], [r + t, y - w], [r + t, y + w], [r, y + w]], { r: 0.012, n, closed: true }), kind, { rub }), px = -0.86;
  return together(piece(hewn(2.35, 0.13, 1.42, 3, { cut: 0.02, chip: 0.12, rough: 0.004 }), 'wood', { rub: 0.25, m: T(-0.16, -0.225, 0) }), piece(turn([[0.001, -0.16], [0.70, -0.16], [0.71, -0.10], [0.60, -0.06], [0.585, 0.06], [RT + 0.012, 0.085], [RT - 0.03, 0.0], [0.001, 0.0]], { r: 0.018, n }), 'brass', { rub: 0.35 }), ring(RT - 0.015, h - 0.02, 0.055, 0.06, 'brass'),
    piece(turn([[0.001, -0.16], [0.15, -0.16], [0.14, -0.10], [0.055, -0.07], [0.042, 0.0], [0.040, h + 0.98], [0.030, h + 1.0], [0.001, h + 1.0]], { r: 0.012, n: 20 }), 'steel', { rub: 0.3, m: T(px, 0, -0.22) }), piece(hewn(0.62, 0.05, 0.05, 5, { cut: 0.012, rough: 0 }), 'steel', { rub: 0.2, m: T(px + 0.27, h - 0.02, -0.18) }), piece(hewn(0.62, 0.06, 0.06, 6, { cut: 0.012, rough: 0 }), 'steel', { rub: 0.2, m: T(px + 0.29, h + 0.62, -0.16) }), ...[h - 0.02, h + 0.62].map(y => piece(turn([[0.001, -0.075], [0.075, -0.07], [0.078, 0.07], [0.001, 0.075]], { r: 0.014, n: 16 }), 'brass', { rub: 0.4, m: T(px, y, -0.22) })), ring(0.335, h + 0.62, 0.035, 0.035, 'steel'),
    piece(turn([[0.035, h + 0.22], [0.075, h + 0.215], [0.11, h + 0.28], [0.25, h + 0.38], [0.325, h + 0.58], [0.345, h + 0.86], [0.375, h + 0.90], [0.36, h + 0.93], [0.30, h + 0.92], [0.285, h + 0.60], [0.21, h + 0.44], [0.035, h + 0.40]], { r: 0.02, n }), 'steel', { rub: 0.04, s: 0.05 })); });
const BIG = 1.32; // the tube is alone on the picture while it fills
export class Pour {
  constructor(g) {
    this.g = g; this.on = false; this.n = 0; const o = this.o = new THREE.Group(), h = this.h = HT; o.visible = false; g.add(o); const T = GLASS.sys.map(C), u = this.u = { uA: { value: T[0].clone() }, uB: { value: T[1].clone() }, uC: { value: T[2].clone() }, uHot: { value: 0 } }; this.tone = { sys: T, good: [C('#1fc795'), C('#067a58'), C('#b8ffe4')], bad: GLASS.bad.map(C) }; const R = RT, keep = [];
    const add = (geo, mat, order = 0, own = true) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.raycast = () => {}; m.userData.live = true; o.add(m); if (own) keep.push(geo); return m; }, base = add(stand(), tool(), 0, false); base.castShadow = base.receiveShadow = true;
    const G1 = lightIn(u), G2 = clearGlass(), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.42, 1.12) }), n = [28, 40, 64][tier()]; keep.push(G1, G2, hot); this.liq = add(new THREE.CylinderGeometry(R - 0.065, R - 0.065, 1, n).translate(0, 0.5, 0), G1); this.tube = add(new THREE.CylinderGeometry(R, R, h, n, 1, true).translate(0, h / 2, 0), G2, 5); this.jet = add(new THREE.CylinderGeometry(0.034, 0.020, 1, 12, 6, true).translate(0, 0.5, 0), hot); this.pool = add(new THREE.CircleGeometry(0.288, 28).rotateX(-Math.PI / 2).translate(0, h + 0.80, 0), hot); this.bead = add(new THREE.SphereGeometry(0.052, 14, 10).scale(1, 1.35, 1), hot);
    // the mark: one clear ring around the glass
    this.mm = new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }); keep.push(this.mm); this.mark = add(new THREE.TorusGeometry(R + 0.050, 0.036, 12, n * 2).rotateX(Math.PI / 2), this.mm, 6); this.coins = []; g.offs.push(() => { keep.forEach(q => q.dispose()); this._coins([]); });
  }
  _coins(list) { this.coins.forEach(c => { c.removeFromParent(); c.dispose(); }); this.coins = list.map(n => { const c = new Coin(String(n), 0.52); c.visible = false; c.traverse(q => { q.raycast = () => {}; }); this.g.add(c); return c; }); }
  /** calm: the first tube of a game says what to do */
  start(y, amount, rate, calm = false) {
    const g = this.g; this.on = true; this.n++; this.t = 0; this.lvl = 0; this.done = null; this.amount = amount; this.goal = amount / 100; this.rate = rate; this.y = y; this.o.visible = true; this._coins([100, amount, 100 - amount]); this.mark.position.y = this.h * this.goal; ['uA', 'uB', 'uC'].forEach((k, i) => this.u[k].value.copy(this.tone.sys[i])); g.audio.play('whoosh'); this.tag = g.tag([0, 0, 1.2], g.t(calm ? 'cue' : 'pay', { n: amount }), { cls: 'big', line: false }); return g._p(ok => { this.ok = ok; });
  }
  stop() { if (!this.on || this.done || this.t < 0.5) return; const d = this.lvl - this.goal, a = Math.abs(d), q = a <= 0.04 ? 'perfect' : a <= 0.085 ? 'great' : a <= 0.15 ? 'good' : null; this.close(q ? { q } : { key: d < 0 ? 'less' : 'more' }); }
  close(res) { const g = this.g; this.done = res || {}; this.te = 0; this.tag?.remove(); this.tag = null; this.to = res?.q ? this.tone.good : this.tone.bad; if (res?.q) { g.audio.play('drop'); this.coins.forEach((c, i) => { c.visible = i > 0; c.fly = i ? { s: i === 1 ? 1 : -1, t: 0 } : null; }); } this.ok?.(res); this.ok = null; }
  cancel() { if (this.on && !this.done) this.close(null); }
  /** seconds before the light reaches the mark */
  hint() { if (this.done) return { wait: true }; return { key: 'tap', id: 'm' + this.n, in: Math.max(0, (this.goal - this.lvl) / this.rate + Math.max(0, 0.5 - this.t)) }; }
  tick(dt, t) {
    this.coins.forEach(c => { const f = c.fly; if (!f) return; f.t += dt; const k = clamp(f.t / 0.9), e = 1 - (1 - k) ** 3; c.position.set(f.s * 0.66 * e, this.y - 0.9 + this.h * BIG + 1.0 * e, 1.2); c.disc.rotation.y = f.s * (1 - e) * Math.PI * 1.5; c.scale.setScalar(Math.max(0.001, 0.8 * clamp(k * 5) * (1 - clamp((k - 0.78) / 0.22) ** 2))); if (k >= 1) { c.visible = false; c.fly = null; } }); if (!this.on) return;
    this.t += dt; const o = this.o, h = this.h, inn = clamp(this.t / 0.28); let s = 1 - (1 - inn) ** 3; if (this.done) { this.te += dt; const q = clamp(this.te / 0.12); ['uA', 'uB', 'uC'].forEach((k, i) => this.u[k].value.lerpColors(this.tone.sys[i], this.to[i], q)); s *= 1 - clamp((this.te - 0.42) / 0.22) ** 2; if (this.te > 0.64) { this.on = false; o.visible = false; return; } }
    o.position.set(0, this.y - 0.9, 0.9); o.scale.setScalar(Math.max(0.001, s * BIG)); if (this.tag) this.tag.pos.set(0, o.position.y + h * BIG + 2.75, 0.9); // above the crucible: nothing hides the mark, nor the towers
    const c = this.coins[0]; if (!this.done && c) { const k = clamp((this.t - 0.08) / 0.42), z = clamp((k - 0.72) / 0.28); c.visible = k < 1; c.position.set(0, this.y - 0.9 + (h + 0.55) * BIG + 0.85 - k * k * 0.75, 0.9); c.scale.setScalar(Math.max(0.001, (0.85 + 0.15 * (1 - k)) * (1 - z * z))); c.disc.rotation.y = 0.5 * Math.sin(t * 5); if (this.t > 0.5) { if (!this.lvl) this.g.audio.play('charge', { d: 1 }); this.lvl += this.rate * dt; if (this.lvl >= 1) { this.lvl = 1; this.close({ key: 'more' }); } } }
    // the coin melts in the crucible: a bright thread, then one last drop
    const lv = this.lvl * h, go = this.t > 0.44 && !this.done, end = this.done ? this.te : 0, lip = h + 0.23; this.jet.visible = go; if (go) { const from = Math.max(lv, lip - (this.t - 0.44) * 22), w = 1 + 0.16 * Math.sin(t * 31) + 0.08 * Math.sin(t * 53); this.jet.position.y = from; this.jet.scale.set(w, Math.max(0.01, lip - from), w); } this.pool.visible = this.t > 0.34 && !this.done; this.pool.position.y = -0.34 * this.lvl; this.pool.scale.setScalar(1 - 0.30 * this.lvl); const by = lip - end * end * 16; this.bead.visible = !!this.done && by > lv; this.bead.position.y = by; this.u.uHot.value += ((go && this.t > 0.5 ? 1 : 0) - this.u.uHot.value) * Math.min(1, dt * 9);
    this.liq.visible = this.lvl > 0.004; this.liq.scale.y = Math.max(0.004, this.lvl * h); const near = clamp(1 - Math.abs(this.lvl - this.goal) / 0.085); this.mm.color.set(BLUE).lerp(CL.set(GO), this.done ? (this.done.q ? 1 : 0) : near); this.mark.scale.setScalar(1 + 0.04 * near);
  }
}
