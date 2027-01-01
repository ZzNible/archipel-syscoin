// The glass of the blocks: a thick brick of cast glass, polished on its faces, ground on its bevels, hollow inside.
// One ray goes through it like through the real thing: it bends when it enters, crosses the wall, falls into the hollow or runs along the wall, is thrown back where glass meets air at a low
// angle, and leaves towards the sky or the ground. The way it made inside the glass gives the colour. Nothing is drawn twice: what is behind is the painted sky and a soft ground, looked up by direction.
import { THREE } from './kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './env.js';
import { current, follow } from './quality.js';
import { clamp } from './noise.js';
import { once, PRINT_GLSL } from './stage_base.js';

export const N = 10, FLOOR = '-0.365'; // places for payments; height of the floor of the hollow: under it, a thick base
/** 2, 1 or 0: how far the light is followed */
export const tier = () => { const q = current(); return q.post ? (q.fxaa ? 2 : 1) : 0; };

/**
 * The light of a pearl, the same outside and inside the glass: thin layers of nacre over a deep colour. A soft picture of the sky and of the ground swims on it, sharper in the outer layer;
 * its rim turns from rose to green; the sun leaves one satin glow and one small window. g = 1 for ours (deep gold), l = the light it carries inside.
 */
export const NACRE = /* glsl */`uniform vec3 uBounce;
vec3 around(vec3 d, float b){ vec3 s = mix(uHor*0.45 + uLow*0.45, uMid*0.55 + uTop*0.35, smoothstep(-0.05, 0.75, d.y)); return mix(uBounce*1.15 + uLow*0.03 + uAnti*0.03, s, smoothstep(-b, b, d.y + 0.05)); }
vec3 nacre(vec3 n, vec3 v, vec3 key, vec3 sc, float day, float g, float l){
  vec3 rf = reflect(v, n); float nv = clamp(-dot(v, n), 0.0, 1.0), w = clamp(dot(n, key)*0.62 + 0.38, 0.0, 1.0), s = max(dot(rf, key), 0.0), rim = pow(1.0 - nv, 3.0), li = mix(0.62, 1.0, day);
  vec3 base = mix(vec3(0.97, 0.935, 0.89), vec3(1.0, 0.690, 0.235), g), deep = mix(vec3(0.70, 0.66, 0.67), vec3(0.92, 0.460, 0.085), g), amb = around(n, 0.9); amb = mix(amb, vec3(dot(amb, vec3(0.3, 0.55, 0.15))), 0.50) + 0.10*(1.0 - day);
  vec3 c = mix(deep, base, smoothstep(0.05, 0.95, nv))*(amb*mix(1.12, 0.92, g) + sc*li*1.22*w*w*(0.30 + 0.70*w)); c += deep*deep*(1.0 - w)*0.30*li; // light wanders in the layers and comes out on the dark side
  float t = nv*1.55 + n.y*0.42 + n.x*0.30; vec3 ir = 0.5 + 0.5*cos(6.28318*(t + vec3(0.0, 0.33, 0.62))); c *= mix(vec3(1.0), 0.74 + 0.52*ir, mix(0.44, 0.50, g)*smoothstep(1.0, 0.35, nv));
  vec3 far = around(rf, 0.62), near_ = around(rf, 0.17), tint = mix(vec3(1.0, 0.985, 0.97), vec3(1.16, 0.93, 0.62), g), gy = vec3(0.3, 0.55, 0.15); float hq = (rf.y + 0.16)*4.4; far = mix(far, vec3(dot(far, gy)), 0.40); near_ = mix(near_, vec3(dot(near_, gy)), 0.40)*(1.0 - 0.30*exp(-hq*hq)); // the line of the land runs softly across it
  c = mix(c, far*tint*1.25, 0.13 + 0.25*rim); c = mix(c, near_*tint*1.3, 0.17 + 0.40*rim); c *= 1.0 - 0.20*smoothstep(0.62, 0.28, nv)*smoothstep(0.0, 0.25, nv);
  c += sc*li*mix(vec3(1.0), vec3(1.0, 0.87, 0.60), g)*(pow(s, 7.0)*mix(0.24, 0.34, g) + pow(s, 60.0)*0.55) + sc*smoothstep(0.990, 0.9975, s)*1.9*li;
  return c + mix(vec3(0.5, 0.55, 0.65), vec3(1.15, 0.60, 0.14), g)*l*nv*nv*nv*0.8 + g*vec3(0.12, 0.05, 0.004)*(1.0 - day); }
/** the line that a signature leaves around it: x = the engraved line, y = the soft groove, z = which side of the line */
vec3 signOf(vec3 q, float k, float w){ vec3 A = normalize(vec3(0.34, 1.0, 0.20)), T = normalize(cross(A, vec3(0.0, 0.0, 1.0))), B = cross(A, T); float e = dot(q, A), d = abs(e), g = atan(dot(q, T), dot(q, B))/6.28318 + 0.5, on = step(g, k); w += 1e-4; return vec3(smoothstep(0.0165 + w, 0.0165 - w, d)*on, smoothstep(0.050 + w, 0.014, d)*on, e); }
vec3 signed_(vec3 c, vec3 q, float day){ c *= 1.0 - 0.62*q.y*(1.0 - q.x); c += vec3(0.55, 0.36, 0.12)*day*q.y*(1.0 - q.x)*smoothstep(0.0, -0.03, q.z); return mix(c, vec3(1.0, 0.97, 0.90)*mix(0.80, 1.0, day), q.x); }`;

const VERT = /* glsl */`varying vec3 vO, vN, vWP, vC, vWN; varying float vTop; uniform vec4 uP[${N}]; void main(){ vTop = -1.0; for (int i=0;i<${N};i++) if (uP[i].w > 0.001) vTop = max(vTop, uP[i].y + uP[i].w); vO = position; vN = normal; vec4 w = modelMatrix*vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix)*normal); vC = (inverse(modelMatrix)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
// The long blocks of the greenhouse change a few of these lines by their exact words (see longer() in genesis_parts.js).
const FRAG = q => /* glsl */`#define TIER ${q}
${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vN, vWP, vC, vWN; varying float vTop; uniform mat4 modelMatrix; uniform vec3 uA, uB, uC, uKeyDir, uKeyCol, uAxis; uniform vec4 uP[${N}]; uniform vec2 uFoul; uniform float uGold, uMint, uClear, uFade, uLit, uDense, uNumK, uNumS, uCardS, uDust; uniform vec4 uCard, uBub[3]; uniform vec3 uCardC; uniform sampler2D uNum, tNoise;
${PRINT_GLSL}
${NACRE}
const float S = 0.485, F = ${FLOOR}, W = 0.092, IOR = 1.5; vec3 Hc, Hh; mat3 M;
/** what is seen in a direction: the sky, a band of sea, a ground that is darker right under the glass */
vec3 look(vec3 d){ d = normalize(M*d); vec3 g = mix(uBounce*1.95 + uLow*0.07, uBounce*0.85 + uAnti*0.03, smoothstep(-0.25, -0.95, d.y)); g = mix(g, uMid*0.42 + uLow*0.10, smoothstep(-0.13, -0.05, d.y)); return mix(g, skyBase(vec3(d.x, max(d.y, 0.02), d.z)), smoothstep(-0.03, 0.02, d.y)); }
vec3 sgn(vec3 r){ return 1.0 - 2.0*step(r, vec3(0.0)); }
float out3(vec3 o, vec3 r, out vec3 n){ vec3 q = (vec3(S) - o*sign(r))/(abs(r) + 1e-4); float t = max(min(q.x, min(q.y, q.z)), 0.0); n = normalize(vec3(q.x <= t + 1e-5 ? 1.0 : 0.0, q.y <= t + 1e-5 ? 1.0 : 0.0, q.z <= t + 1e-5 ? 1.0 : 0.0)*sign(r)); return t; }
float gap = 1.0; vec3 dims(){ vec3 o = vec3(0.0), r = vec3(1.0); return (vec3(S) - o*sign(r)); }
/** the hollow, met from the glass, then left from the inside. n looks at the glass */
float into(vec3 o, vec3 r, out vec3 n){ o -= Hc; vec3 s = sgn(r), a = (-Hh*s - o)*s/(abs(r) + 1e-4), b = (Hh*s - o)*s/(abs(r) + 1e-4); float t = max(a.x, max(a.y, a.z)), e = min(b.x, min(b.y, b.z)); n = -s*step(vec3(t - 1e-5), a);
  #if TIER > 0
  gap = (t - e)*min(dot(step(vec3(t - 1e-5), a), abs(r)), dot(step(b, vec3(e + 1e-5)), abs(r)));
  #endif
  return t < e && t > 1e-4 ? t : 1e3; }
float leave(vec3 o, vec3 r, out vec3 n){ o -= Hc; vec3 s = sgn(r), b = (Hh*s - o)*s/(abs(r) + 1e-4); float t = max(min(b.x, min(b.y, b.z)), 0.0); n = s*step(b, vec3(t + 1e-5)); return t; }
float seam(vec3 e){ vec3 a = abs(e); float m = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); return smoothstep(0.425, 0.470, m); }
/** distance to the nearest edge of the hollow, for a point of its wall */
float rimOf(vec3 p){ vec3 a = Hh - abs(p - Hc); return a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); }
void main(){
  M = mat3(modelMatrix); Hc = vec3(0.0, 0.5*(F + S - W), 0.0); Hh = dims() - W; Hh.y = 0.5*(S - W - F); float foot = length(fwidth(vO))*0.8; vec3 n = normalize(vN), rd = normalize(vO - vC), wn = normalize(vWN), wv = normalize(vWP - cameraPosition), an = abs(n); float mx = max(an.x, max(an.y, an.z)), sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)), day = 1.0 - uNight; vec3 sc = uKeyCol/max(sun, 1e-3);
  // where this point lies on the cube: md = its way to the nearest edge, of which the bevel takes the last 0.047. px = the width of a pixel there: a line that is thinner pales, it never breaks into dashes
  vec3 E = dims() + 0.015 - abs(vO); float lo = min(E.x, min(E.y, E.z)), hi = max(E.x, max(E.y, E.z)), md = E.x + E.y + E.z - lo - hi, sd = md - 0.047, px = fwidth(md) + 1e-4, band = smoothstep(px*0.5, px*-0.5, sd);
  vec3 fl = vec3(an.x >= mx ? sign(n.x) : 0.0, an.y >= mx && an.x < mx ? sign(n.y) : 0.0, an.z >= mx && an.x < mx && an.y < mx ? sign(n.z) : 0.0), r = refract(rd, normalize(mix(fl, n, 0.45)), 1.0/IOR), o = clamp(vO, vec3(-S), vec3(S)), o0 = o, r0 = r, n1, n2;
  // the way of the light. el = the worn edges of the hollow: on both sides of the line where the ray just enters it or just misses it, so that this line is smooth
  vec3 p = o, d = r, co = o, cd = r, lit = vec3(0.0); float len = 0.0, l0 = 0.0, ce = -1.0, t = 0.0, sm = 0.0, rim = 0.0, el = 0.0, ao = 0.0, wl = max(0.0095, foot*1.25); bool out_ = false; vec3 w1 = vec3(0.0, 1.0, 0.0);
  for (int i=0;i<${[2, 4, 6][q]};i++) {
    float a = into(p, d, n1);
    #if TIER > 0
    if (i == 0 && a > 1e2) { float k = gap/wl; el = exp(-k*k); }
    #endif
    float b = out3(p, d, n2); if (a < b) { len += a; p += d*a; vec3 x = refract(d, n1, IOR); if (dot(x, x) < 0.01) { d = reflect(d, n1); continue; }
      float e = leave(p, x, n1); if (ce < 0.0) { float k = rimOf(p); co = p; cd = x; ce = e; w1 = -n1; l0 = len; rim = exp(-k*k*1764.0); if (i == 0) { k /= wl; el = exp(-k*k); } p += x*e; k = rimOf(p); ao = exp(-abs(k)*8.5); rim = max(rim, exp(-k*k*1156.0)*0.7); } else { p += x*e; float k = rimOf(p); rim = max(rim, exp(-k*k*1156.0)*0.7); } d = refract(x, -n1, 1.0/IOR); continue; }
    len += b; p += d*b; sm = max(sm, seam(p)); vec3 x = refract(d, -n2, IOR); if (dot(x, x) < 0.01) d = reflect(d, n2); else { lit = look(x)*(0.72 + 0.28*max(dot(x, n2), 0.0))*(1.0 - 0.42*exp(-(p.y + 0.5)*1.1/max(-x.y, 0.04))*step(x.y, 0.0)); out_ = true; break; } }
  if (!out_) lit = look(d)*0.85; t = ce; o = co; r = cd; vec3 e = o + r*max(t, 0.0);
  lit = mix(lit, vec3(dot(lit, vec3(0.3, 0.55, 0.15))), 0.30); float thick = (len + 0.03)*pow(uDense, 1.7), mid = vO.y;
  vec3 body = lit*pow(max(uA*0.86, vec3(0.008, 0.010, 0.012)), vec3(thick*3.1))*2.05; // thin walls stay pale, long ways take the full colour
  vec3 K = normalize(uKeyDir*M); float ds = out3(clamp(o0 + r0*0.10, -dims(), dims()), K, n2), top = smoothstep(-0.55, 0.50, mid), fog = 1.0 - exp(-thick*2.0), in_l = (0.03 + 1.30*exp(-ds*3.4*(0.5 + 0.5*uDense)))*mix(0.55, 1.0, day) + 0.06*top; // cast glass holds a little light: it comes in on the side of the sun and fades on its way
  body += (uA*mix(vec3(1.0), uA, 0.35)*in_l*0.62 + uB*(0.20 + 0.40*uNight) + uA*0.27*uNight)*fog + uB*0.02;
  if (n1.y < -0.5 || e.y < F + 0.004) { vec2 pc = e.xz - uKeyDir.xz/max(uKeyDir.y, 0.35)*-0.20; body += (uA*0.85 + uC*0.40)*exp(-dot(pc, pc)*11.0)*0.50*(0.20 + 0.80*day); } // the sun gathers on the floor of the hollow
  float le = exp(-ds*2.4); body += (uC*0.7 + uA*0.3)*(sm*0.16 + rim*mix(0.06, 0.55, le)); body *= 1.0 - 0.45*rim*(1.0 - exp(-ds*2.0))*(1.0 - uClear*0.6);
  // the nearer to the edge, the deeper the glass that the eye looks through: darker, fuller. Inside the hollow the corners keep the shade
  body *= mix(vec3(1.0), uA*0.46 + 0.28, 0.72*exp(-max(sd, 0.0)*11.0))*(1.0 - 0.30*ao);
  body = mix(body, (vec3(0.84, 0.91, 0.96)*0.24 + lit*0.86)*mix(vec3(0.94, 0.99, 1.0), vec3(0.50, 0.66, 0.70), fog*0.85)*(1.0 - 0.16*ao) + sm*0.12 + rim*0.13, uClear*0.90);
  body = mix(body, mix(mix(uA*0.50 + uB*0.25, uC*0.80 + uA*0.30, le*0.75 + 0.15*top), mix(vec3(0.42, 0.56, 0.62), vec3(0.96, 1.0, 1.04), le*0.7 + 0.3*top), uClear)*mix(0.50, 1.0, day), el*(0.62 + 0.30*el*el*el));
  #if TIER > 0
  if (t > 0.0) { vec3 nq; float tq = leave(e - r*0.004, K, nq), q = smoothstep(-0.02, 0.155, rimOf(e - r*0.004 + K*tq)); body *= 1.0 + (q - 0.66)*0.34*mix(0.35, 1.0, day)*(1.0 - 0.6*uClear); }
  #endif
  // the floor of the hollow: one fine line where the payments rest
  float tb = r.y < -1e-3 ? (F - o.y)/r.y : -1.0; if (tb > 0.0 && tb < t + 0.01) { vec3 q = abs(o + r*tb); float b = max(q.x, q.z); body += uC*smoothstep(0.014, 0.0, abs(b - 0.385))*0.12; }
  // the thread of the chain goes from eye to eye, outside the glass. Inside, nothing but the payments: their light comes through the walls, they shade the floor and shine in it, ours warms the glass around it
  if (t > 0.0) { float best = 1e3, gi = 0.0, sh = 0.0, cv = 1.0, mg = 0.0, nr = 1e3; int hit = -1; vec3 hn = vec3(0.0), fp = o + r*max(tb, 0.0); bool flo = tb > 0.0 && tb < t + 0.01; vec4 mr = vec4(0.0);
    if (uGold > 0.0 || min(o.y, e.y) < vTop + foot) for (int i=0;i<${N};i++){ vec4 q = uP[i]; if (q.w <= 0.001) continue; vec3 oc = o - q.xyz; float b = dot(oc, r), h = b*b - dot(oc, oc) + q.w*q.w, ec = q.w*foot*1.2; if (h > -ec) { float s = -b - sqrt(max(h, 0.0)), z = h < 0.0 ? s + 9.0 : s; if (s > -0.02) { cv *= max(0.5 - 0.5*h/ec, 0.0); if (z < nr) { nr = z; best = s; hit = i; hn = (oc + r*s)/q.w; } } }
      if (flo) { vec3 g = fp - q.xyz; float k = q.w*q.w/dot(g, g); sh = max(sh, k*k);
        #if TIER == 1
        g = vec3(oc.x, o.y + q.y - 2.0*F, oc.z); k = dot(g, r); h = k*k - dot(g, g) + q.w*q.w; if (h > 0.0) { h = sqrt(h); mr = vec4((g - r*(k + h))/q.w, h/q.w); mg = i == 1 ? uGold : 0.0; } // the same payment upside down, in the polish of the floor
        #endif
      }
      if (i == 1 && uGold > 0.0) { vec3 cp = oc - r*min(b, 0.0); gi = exp(-max(length(cp) - q.w, 0.0)*7.5)*uGold; } }
    cv = 1.0 - cv; body *= (1.0 - 0.52*sh*(1.0 - 0.5*uClear))*(1.0 - 0.55*sh*sh*sh*sh); vec3 air = mix(uA*0.36 + 0.70, vec3(0.97, 0.99, 1.0), uClear);
    #if TIER == 1
    if (mr.w > 0.0) body = mix(body, mix(vec3(0.66, 0.64, 0.63), vec3(0.80, 0.38, 0.06), mg)*air*(0.78 - 0.50*mr.y)*mix(0.55, 1.0, day), (0.12 + 0.70*pow(1.0 - abs(r.y), 4.0))*smoothstep(0.0, 0.45, mr.w));
    #endif
    #if TIER > 1
    if (cv < 1.0) { vec3 u = reflect(r, w1); float f0 = 0.10*step(0.5, w1.y*-1.0) + 0.75*pow(1.0 - abs(dot(r, w1)), 4.0); for (int i=0;i<10;i++){ vec4 q = uP[i]; if (q.w <= 0.001) continue; vec3 oc = e - q.xyz; float b = dot(oc, u), h = b*b - dot(oc, oc) + q.w*q.w; if (h > 0.0 && b < 0.0) { vec3 m = (oc + u*(-b - sqrt(h)))/q.w; body = mix(body, mix(vec3(0.62, 0.60, 0.60), vec3(0.75, 0.33, 0.05), i == 1 ? uGold : 0.0)*air*(0.40 + 0.4*m.y + 0.45*max(dot(m, K), 0.0)), min(f0, 0.65)*smoothstep(0.0, 0.35, sqrt(h)/q.w)); break; } } } // the walls and the floor mirror them
    #endif
    if (hit >= 0) { float g = hit == 1 ? uGold : 0.0, id = float(hit); vec3 wh = normalize(M*hn), wr = normalize(M*r), pc = nacre(normalize(wh + 0.045*sin(hn.yzx*5.0 + id*2.1)), wr, uKeyDir, sc, day, g, g*(0.10 + uLit*0.7 + 0.25*uNight)); float low = clamp((o.y + r.y*best - F)*4.2, 0.0, 1.0);
      pc *= mix(mix(uA*0.55 + 0.20, vec3(0.58), max(uClear, g*0.6)), vec3(1.0), smoothstep(0.0, 1.0, low + 0.12)); if (g < 0.5) pc *= mix(vec3(1.0), air, 0.72)*(0.94 + 0.12*fract(id*0.37 + uP[0].x*7.0)); else { pc = mix(pc, pc*air, 0.16); pc = signed_(pc, signOf(hn, 1.0, foot/uP[1].w), day); }
      if (uFoul.y > 0.0 && abs(id - uFoul.x) < 0.5) pc = mix(pc, vec3(0.86, 0.035, 0.085)*(0.14 + 1.20*dot(pc, vec3(0.3, 0.55, 0.15))) + pc*pc*0.10 + vec3(0.40, 0.02, 0.05)*(0.20 + 0.60*uLit + 0.40*uNight), uFoul.y); // the payment of a cheater
      float hide = (1.0 - exp(-(l0 - 0.09)*mix(3.0, 1.2, g)*uDense))*0.9*(1.0 - uClear*0.6); body = mix(body, mix(pc, body, clamp(hide, 0.0, 0.92)), cv); }
    // a tile of enamel with a fingerprint stands in the glass
    if (uCard.w > 0.001) { float s = (uCard.z - o.z)/r.z; vec2 q = (o.xy + r.xy*s - uCard.xy)/uCard.w, aq = abs(q); vec2 dq = max(aq - 0.74, 0.0); float dd = length(dq) - 0.24, fw = fwidth(q.x) + 1e-4; if (s > 0.0 && s < t && (s < best || cv < 0.5)) { float in_ = smoothstep(fw, -fw, dd), k_ = inkOf(q/0.80, uCardS); vec3 pc = mix(vec3(0.90, 0.91, 0.92)*mix(0.72, 1.0, day)*(0.94 + 0.08*q.y), uCardC, k_); pc *= 1.0 - 0.30*smoothstep(-0.10, 0.0, dd)*smoothstep(0.3, -0.6, q.y); pc += 0.18*smoothstep(-0.10, -0.02, dd)*smoothstep(0.2, 0.9, q.y); body = mix(body, pc, in_*0.97*smoothstep(0.955, 0.992, n.z)); } }
    body += vec3(1.0, 0.47, 0.07)*gi*(hit == 1 ? 0.03 : 0.20 + 0.26*uNight + 0.35*uLit); }
  #if TIER > 0
  for (int i=0;i<3;i++) { vec3 b = uBub[i].xyz - o0; float s = dot(b, r0), k = length(b - r0*s)/uBub[i].w; if (k < 1.0 && s > 0.0) { vec2 h = (b - r0*s).xy/uBub[i].w; body = mix(body*1.30 + 0.04, body*0.38, smoothstep(0.50, 0.88, k)*smoothstep(1.0, 0.94, k)*(0.6 + 0.4*h.y)); body += (0.8*smoothstep(0.34, 0.16, length(h + vec2(-0.30, 0.42))) + 0.25*smoothstep(0.30, 0.10, length(h - vec2(-0.25, 0.45))))*day; } } // tiny bubbles, caught when the glass was poured
  #endif
  // the polished skin: never quite flat, it mirrors the sky above, the ground below and the line between them, the clouds and the sun
  vec3 wm = normalize(wn + (1.0 - band)*0.014*vec3(sin(vO.y*7.0 + vO.z*5.0 + uCard.x), sin(vO.x*6.0 + vO.z*4.0), sin(vO.x*5.0 - vO.y*6.0))), rf = reflect(wv, wm), pv = (vO.x*M[0] + vO.y*vec3(0.0, length(M[1]), 0.0) + vO.z*M[2])/length(M[0])*0.42; float iv = 1.0 - max(-dot(wv, wm), 0.0), i2 = iv*iv, hz_ = rf.y + pv.y*0.70 + pv.x*0.50, fz = 0.085 + 0.80*i2*i2*(0.4 + 0.6*iv);
  vec3 mir = mix(mix(uBounce*1.45 + uLow*0.05, uBounce*0.80 + uAnti*0.04, smoothstep(-0.10, -0.70, hz_)), skyBase(normalize(vec3(rf.x + pv.x, max(hz_, 0.0) + 0.02, rf.z + pv.z))), smoothstep(-0.03, 0.03, hz_));
  #if TIER > 0
  vec3 ab = normalize(vec3(rf.x, abs(rf.y), rf.z) + pv); float cl = texture2D(tNoise, ab.xz/(ab.y + 0.55)*0.20 + vec2(0.13, 0.31)).r, cu = smoothstep(0.47, 0.66, cl)*(1.0 - band); mir += (uHor*0.5 + 0.35*day)*cu*(1.0 - 0.7*uNight); fz += 0.055*cu/(0.4 + 0.6*uDense);
  #endif
  vec3 c = mix(body, mir*mix(vec3(1.0), uC, min(0.48 + 0.4*fz, 0.72)), min(fz, 0.62)); float lid = smoothstep(0.90, 0.99, wn.y)*smoothstep(0.50, 0.86, -wv.y)*(1.0 - band)*(1.0 - uDust); if (lid > 0.0) { // seen from above, the polished lid catches the light of the sky in two slanting strokes
    float x = dot(vO.xz, vec2(0.86, -0.50)) + rf.x*0.55 + 0.06, a = 0.010 + fwidth(x), k = smoothstep(-a, a, x + 0.30)*smoothstep(a, -a, x - 0.02) + 0.55*smoothstep(-a, a, x - 0.08)*smoothstep(a, -a, x - 0.15); c = mix(c, skyBase(normalize(vec3(rf.x, 0.45, rf.z)))*0.55 + 0.42*day + 0.05, lid*(0.05 + 0.20*k)); }
  float gs = max(dot(rf, uKeyDir), 0.0); c += sc*(pow(gs, 900.0)*5.0 + pow(gs, 60.0)*0.16)*mix(0.45, 1.0, day);
  // the bevel, ground and polished again: the deep colour of the edge under a soft picture of the sky, of the horizon or of the ground, whichever it faces
  float dl = max(dot(wn, uKeyDir), 0.0), up = smoothstep(-0.55, 0.85, wn.y), gr = texture2D(tNoise, (an.x > an.y ? vO.zy : vO.xz)*2.3 + vO.y).b; vec3 frost = (uC*0.40 + uA*0.40 + 0.04)*(sc*dl*0.98*mix(0.5, 1.0, day) + (0.05 + 0.46*up*up)*mix(vec3(0.62, 0.72, 0.95), vec3(0.92, 0.98, 1.06), day))*(0.80 + 0.40*gr) + uA*0.07; frost += sc*pow(max(dot(wn, normalize(uKeyDir - wv)), 0.0), 26.0)*0.55*day;
  #if TIER > 0
  vec3 sat = around(rf, 0.30)*mix(uC, vec3(1.0), 0.55);
  #else
  vec3 sat = mir*mix(uC, vec3(1.0), 0.55);
  #endif
  c = mix(c, mix(body*mix(vec3(1.0), uA*1.15 + 0.10, 0.55*(1.0 - uClear))*(0.62 + 0.38*up), frost, 0.24) + sat*(0.13 + 0.55*i2*iv)*(0.35 + 0.95*up), band);
  // its two arrises: a hair of light that gathers the sky and flashes where the sun runs along it, and beside it the thin dark line of every thick glass
  float al = sd > 0.0 ? sd : lo*1.414, hw = max(0.0030, px*0.85), hair = exp(-al*al/(hw*hw))*0.0033/hw; vec3 en = normalize(M*(sign(vO)*step(E, vec3(0.06)))), hl = vec3((0.05 + 0.38*smoothstep(-0.7, 0.8, en.y)*mix(0.5, 1.0, day))*(0.30 + 0.95*smoothstep(-0.55, 0.60, dot(vO, K)))); float eu = hl.x;
  #if TIER > 0
  vec3 ta = normalize(M*step(vec3(hi - 1e-5), E)); float hk = dot(ta, normalize(uKeyDir - wv)), ge = max(1.0 - hk*hk, 0.0), dk = (sd - 0.0125)/max(0.0062, px*0.7);
  hl += sc*smoothstep(-0.05, 0.5, dot(en, uKeyDir))*(pow(ge, 12.0)*0.55 + pow(ge, 180.0)*1.8)*mix(0.45, 1.0, day); c *= 1.0 - 0.30*exp(-dk*dk)*min(1.0, 0.014/px)*(1.0 - 0.5*uClear);
  #endif
  c += (uC*0.6 + 0.4)*hair*hl*(0.55 + 0.9*gr);
  // the lock: enamel melted along the edges, round as a bead, so that the sky and the sun run along it
  if (uMint > 0.0) { vec3 jade = vec3(0.16, 0.95, 0.66)*1.12, bn = normalize(M*(sign(vO)*max(0.047 - E, 0.0) + clamp(vO, -0.5, 0.5)*0.012)), br = reflect(wv, bn); float bl = max(dot(bn, uKeyDir), 0.0), bu = bn.y*0.5 + 0.5; jade = jade*mix(jade, vec3(1.0), 0.36)*(0.15 + 0.56*bl + 0.38*bu*bu + 0.24*uNight)*(0.84 + 0.32*gr) + around(br, 0.42)*(0.08 + 0.50*pow(1.0 - max(-dot(wv, bn), 0.0), 4.0)) + sc*pow(max(dot(br, uKeyDir), 0.0), 50.0)*0.85*mix(0.3, 1.0, day); c = mix(c, jade + hair*(0.06 + 0.70*eu), uMint*max(band*0.97, hair*0.5)); }
  c += (uA*0.6 + 0.4)*uLit*(0.24 + 0.42*band); if (n.z > 0.9 && uNumK > 0.0) { vec2 uv = (vO.xy - vec2(-0.385, 0.215))/vec2(0.555, 0.185); uv = vec2(uv.x, uv.y - 1.0)*uNumS + vec2(0.0, 1.0); if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { float k = clamp(texture2D(uNum, uv, -0.8).a*1.5 - 0.25, 0.0, 1.0); vec3 ink = mix(vec3(0.98), vec3(0.09, 0.20, 0.42), uClear);
    #if TIER > 0
    vec2 pu = max(vec2(0.0055, 0.0165)*uNumS, fwidth(uv)*0.6); float k1 = texture2D(uNum, uv + vec2(-pu.x, pu.y), -0.6).a, k2 = texture2D(uNum, uv - vec2(-pu.x, pu.y), -0.6).a; c = mix(c, c*(uA*0.45 + 0.12), 0.62*k1*(1.0 - k)*uNumK*(1.0 - 0.5*uClear)); c += (uC*0.5 + 0.2)*k2*(1.0 - k)*0.30*uNumK; ink *= 1.0 - 0.30*(1.0 - k1)*k; // cut into the glass: the upper edge is in the shade, the lower one catches the light
    #endif
    float well = smoothstep(0.02, 0.50, texture2D(uNum, uv, 1.7).a)*smoothstep(0.0, 0.20, uv.y)*smoothstep(1.0, 0.82, uv.y)*smoothstep(0.0, 0.03, uv.x)*(1.0 - uClear)*(1.0 - uDust)*mix(0.24, 0.74, smoothstep(1.3, 0.6, uDense)); c = mix(c, uB*0.55 + uA*0.35, well*(1.0 - k)*uNumK); // pale glass is a little deeper around the figures, so that white enamel stays readable
    c = mix(c, ink*mix(0.90, 1.0, day), k*0.96*uNumK); } }
  // abandoned: dust lies on it, thicker on top and along the foot; it no longer mirrors anything
  if (uDust > 0.003) { vec2 q = an.y > 0.7 ? vO.xz : an.x > 0.7 ? vO.zy : vO.xy; float g = texture2D(tNoise, q*0.33 + 0.2).r, h = texture2D(tNoise, q*1.7 + 0.6).b, k = smoothstep(0.30, 0.85, g*0.75 + h*0.35 + 0.42*max(wn.y, 0.0) + 0.24*smoothstep(-0.15, -0.5, vO.y) + 0.10*band); vec3 du = vec3(0.50, 0.475, 0.44)*(0.36 + 0.60*dl*day + 0.30*up)*(0.88 + 0.24*h); c = mix(mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.55*uDust), du, uDust*(0.20 + 0.62*k)); }
  float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(wv, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)); if (any(isnan(c)) || any(isinf(c))) c = uB;
  gl_FragColor = vec4(min(c, vec3(8.0)), 1.0 - uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const glassMat = u => { const frag = () => once('st-frag' + tier(), () => FRAG(tier())), m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...u }, vertexShader: VERT, fragmentShader: frag() }); m.userData.shared = false; return follow(m, frag); };

/**
 * A box of glass: flat faces, a flat bevel ground at 45 degrees, its two arrises barely rounded. w, h, d = its size, c = width of the bevel on each side.
 */
export function brickGeo(w = 1, h = 1, d = 1, c = 0.047) {
  const at = [1, 0.36, 0.13, 0], P = [], O = [], I = [], H = [w / 2, h / 2, d / 2], e = 0.22; // how far from the flat towards the edge, 0..1
  for (let f = 0; f < 6; f++) { const a = f >> 1, s = f % 2 ? -1 : 1, u = (a + 1) % 3, v = (a + 2) % 3, L = () => [...at.map(t => [-1, t]), ...[...at].reverse().map(t => [1, t])], U = L(), W = L(), o = P.length / 3, n = U.length;
    for (const [gu, tu] of U) for (const [gv, tv] of W) { const m = 1 + tu + tv, p = [0, 0, 0], q = [0, 0, 0]; p[a] = s * (H[a] - c + c / m); p[u] = gu * (H[u] - c + c * tu / m); p[v] = gv * (H[v] - c + c * tv / m); q[a] = s; q[u] = gu * Math.pow(tu, e) * (tu > 0 ? 1 : 0); q[v] = gv * Math.pow(tv, e) * (tv > 0 ? 1 : 0); const l = Math.hypot(...q); P.push(...p); O.push(q[0] / l, q[1] / l, q[2] / l); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const k = o + i * n + j; if (s > 0) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); else I.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); g.setIndex(I); return g;
}

/** What the sun draws on the ground through a block: for each point, the way of the light inside the glass gives its colour, and the light bent by the bevels gathers along the border. Right under the block the ground keeps its shade. One quad, multiplied with the ground. */
const CAST = n => /* glsl */`uniform vec3 uKeyDir; uniform float uNight;
vec2 way(vec3 o, vec3 d){ vec3 a = (-0.5 - o)/d, b = (0.5 - o)/d, m = min(a, b), x = max(a, b), w = 0.105/abs(d); float l = length(d), e = max(min(min(x.x, x.y), x.z) - max(max(max(m.x, m.y), m.z), 0.0), 0.0)*l; m += w; x -= w; return vec2(e, max(min(min(x.x, x.y), x.z) - max(max(max(m.x, m.y), m.z), 0.0), 0.0)*l); }
/** o = the point and K = the way to the sun, in the space of a block whose side is 1 */
vec3 through(vec3 o, vec3 K, vec3 A, float clear, float dense){ vec3 u = normalize(cross(K, vec3(0.31, 0.17, 0.93))), v = cross(K, u), T = vec3(0.0), hue = max(mix(A, vec3(0.92, 0.96, 1.0), clear), vec3(0.012)); float in_ = 0.0, foc = 0.0;
  for (int i=0;i<${n};i++) { float a = float(i)*2.39996, r = sqrt(float(i)/${n}.0)*0.062; vec2 s = way(o, K + (u*cos(a) + v*sin(a))*r); float h = smoothstep(0.0, 0.16, s.x), g = s.x - s.y; in_ += h; foc += smoothstep(0.02, 0.22, s.x)*smoothstep(0.62, 0.30, s.x)*step(s.y, 0.001); T += mix(vec3(1.0), pow(hue, vec3((g + 0.06)*1.75*dense))*0.90, h); }
  T /= ${n}.0; in_ /= ${n}.0; foc /= ${n}.0; vec3 f = mix(vec3(0.42, 0.46, 0.55), vec3(1.0), T); f += (A*0.80 + 0.07)*(in_*in_*in_*0.34 + foc*0.62)*(1.0 - uNight*0.7)*(1.0 - clear*0.7); f += foc*clear*0.22;
  vec2 q = max(abs(o.xz) - 0.455, 0.0); f *= 1.0 - 0.58*exp(-length(q)*13.0 - max(-0.5 - o.y, 0.0)*7.0); ${n < 5 ? 'f = pow(f, vec3(0.45)); /* here the picture is already written for the eye */' : ''} return f; }`;
const SHADE = [/* glsl */`varying vec3 vP; void main(){ vec4 p = vec4(position, 1.0); vP = (modelMatrix*p).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); }`, n => /* glsl */`varying vec3 vP; uniform mat4 uInv; uniform vec3 uA; uniform float uK, uClear, uDense; ${CAST(n)}
void main(){ gl_FragColor = vec4(mix(vec3(1.0), through((uInv*vec4(vP, 1.0)).xyz, normalize((uInv*vec4(uKeyDir, 0.0)).xyz), uA, uClear, uDense), uK*mix(1.0, 0.65, uNight)), 1.0); }`];
const over = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const under = () => SHADE[1]([4, 7, 10][tier()]);
export class Shade extends THREE.Mesh {
  constructor(b) { super(once('st-quad', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.ShaderMaterial({ ...over, uniforms: { uKeyDir: uniforms.uKeyDir, uNight: uniforms.uNight, uInv: { value: new THREE.Matrix4() }, uA: b.u.uA, uClear: b.u.uClear, uDense: b.u.uDense, uK: { value: 1 } }, vertexShader: SHADE[0], fragmentShader: under() })); follow(this.material, under); this.b = b; this.renderOrder = -1; this.frustumCulled = false; this.raycast = () => {}; }
  /** y = height of the ground in the world */
  tick(y) { const b = this.b, m = b.body, u = this.material.uniforms; let on = b.visible; for (let o = b.parent; on && o; o = o.parent) if (!o.visible) on = false; if (!on || !b.parent) { this.visible = false; return !!b.parent; } m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements, L = uniforms.uKeyDir.value, r = Math.hypot(e[0], e[1], e[2]) * 0.87, h = e[13] - y; this.visible = h > -0.2 && h < 14; if (!this.visible) return true; u.uInv.value.copy(m.matrixWorld).invert(); const k = 1 / Math.max(L.y, 0.2), x = -L.x * k, z = -L.z * k, a = Math.max(0, h - r), c = h + r; const x0 = Math.min(x * a, x * c) - r, x1 = Math.max(x * a, x * c) + r, z0 = Math.min(z * a, z * c) - r, z1 = Math.max(z * a, z * c) + r; this.position.set(e[12] + (x0 + x1) / 2, y + 0.015, e[14] + (z0 + z1) / 2); this.scale.set(x1 - x0, 1, z1 - z0); u.uK.value = (1 - b.u.uFade.value) * clamp(1.25 - h * 0.07); return true; }
}
/**
 * The same light for a whole row of blocks that stand on one board, in one drawing. list = the blocks, all children of `row`, which has the same parent as this ; y = height of the board, rect = [x0, z0, x1, z1], where it ends.
 * Not drawn by a weak device.
 */
export class Pool extends THREE.Mesh {
  constructor(row, list, y, rect) {
    const n = list.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), a = k => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.setAttribute('aAt', a(4)); g.setAttribute('aHue', a(4)); g.setAttribute('aHow', a(2)); g.instanceCount = n; const frag = () => `varying vec3 vL; flat varying vec3 vK; flat varying vec4 vAt, vHue; flat varying vec2 vHow; ${CAST([4, 7, 10][tier()])}\nvoid main(){ gl_FragColor = vec4(mix(vec3(1.0), through((vL - vAt.xyz)/vAt.w, vK, vHue.rgb, vHue.w, vHow.x), vHow.y*mix(1.0, 0.65, uNight)), 1.0); }`;
    super(g, new THREE.ShaderMaterial({ ...over, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uKeyDir: uniforms.uKeyDir, uNight: uniforms.uNight, uRect: { value: new THREE.Vector4(...rect) }, uY: { value: y } }, fragmentShader: frag(), vertexShader: /* glsl */`attribute vec4 aAt, aHue; attribute vec2 aHow; uniform vec3 uKeyDir; uniform vec4 uRect; uniform float uY; varying vec3 vL; flat varying vec3 vK; flat varying vec4 vAt, vHue; flat varying vec2 vHow;
void main(){ vK = normalize(transpose(mat3(modelMatrix))*uKeyDir); float r = aAt.w*0.87, h = aAt.y - uY, k = 1.0/max(vK.y, 0.2); vec2 w = vK.xz*-k, a = w*max(h - r, 0.0), b = w*(h + r), q = clamp(aAt.xz + mix(min(a, b) - r, max(a, b) + r, position.xz + 0.5), uRect.xy, uRect.zw); vL = vec3(q.x, uY, q.y); vAt = aAt; vHue = aHue; vHow = aHow; gl_Position = projectionMatrix*modelViewMatrix*vec4(vL, 1.0); }` }));
    follow(this.material, frag); this.row = row; this.list = list; this.renderOrder = -1; this.frustumCulled = false; this.raycast = () => {};
  }
  /** called when the row has moved */
  tick() { this.visible = tier() > 0; if (!this.visible) return; const { aAt, aHue, aHow } = this.geometry.attributes, p = this.row.position; this.list.forEach((b, i) => { const u = b.u, c = u.uA.value; aAt.setXYZW(i, p.x + b.position.x, p.y + b.position.y, p.z + b.position.z, b.body.scale.x); aHue.setXYZW(i, c.r, c.g, c.b, u.uClear.value); aHow.setXY(i, u.uDense.value, b.visible ? 1 - u.uFade.value : 0); }); aAt.needsUpdate = aHue.needsUpdate = aHow.needsUpdate = true; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}

// ---------- payments ----------
/** a pearl grows layer after layer: it is almost round. Shared by all of them */
export const pearlGeo = () => once('st-ball', () => { const q = tier(), g = new THREE.SphereGeometry(1, [32, 48, 72][q], [20, 32, 48][q]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.0045 * Math.sin(x * 3.1 + y * 1.7 + 0.6) * Math.sin(z * 2.6 - y * 2.2) + 0.0025 * Math.sin(y * 5.2 + x * 2.0); p.setXYZ(i, x * k, y * k * 0.992, z * k); } g.computeVertexNormals(); const n = g.attributes.normal, W = [32, 48, 72][q]; for (let i = 0; i <= [20, 32, 48][q]; i++) { const a = i * (W + 1), b = a + W; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); } return g; });
/** the same light as inside the glass, so that a payment looks the same before and after it goes in */
export const pearlMat = (gold, own) => { const make = () => new THREE.ShaderMaterial({ uniforms: { ...uniforms, uG: { value: gold ? 1 : 0 }, uSign: { value: 0 }, uGlow: { value: 0 } }, vertexShader: 'varying vec3 vN, vW, vO; void main(){ vO = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}
${NACRE}
varying vec3 vN, vW, vO; uniform vec3 uKeyDir, uKeyCol; uniform float uG, uSign, uGlow; void main(){ vec3 q = normalize(vO), v = normalize(vW - cameraPosition), n = normalize(normalize(vN) + 0.030*sin(q.yzx*6.3 + q.zxy*4.1) + 0.012*sin(q.zxy*17.0 + 3.0*q)); float day = 1.0 - uNight, sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)); vec3 c = nacre(n, v, uKeyDir, uKeyCol/max(sun, 1e-3), day, uG, uGlow);
  if (uSign > 0.0) c = signed_(c, signOf(q, uSign, length(fwidth(vO))*0.8), day);
  vec4 hz = sysHaze(v, distance(cameraPosition, vW), cameraPosition.y); gl_FragColor = vec4(mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); return own ? make() : once('st-pearl' + gold, make); };
