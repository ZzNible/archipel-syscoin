// Textures painted once by the graphics card when the game starts: noise, ripples, foam, a whole sky of clouds, the moon and the Milky Way.
// Nothing is loaded, nothing is drawn again afterwards, and every shader only has to read them. Until they are painted each of them is one plain point: the sky is clear, the sea is smooth. Who paints, and when: paint.js.
import * as THREE from 'three';
import { current } from './quality.js';
import { Easel } from './easel.js';
import { drain } from './works.js';

const blank = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
/** shared texture uniforms, filled in by paintSky() */
export const maps = {
  tNoise: { value: blank(128, 128, 128, 0) }, // r soft fractal noise, g billows, b fine noise, a caustics
  tRip: { value: blank(128, 128, 128, 0) }, // rg slope of ripples, b their height
  tFine: { value: blank(0, 90, 0, 128) }, // r fibres of cirrus, g lace of foam, b streaks of the wind
  tHeap: { value: blank(200, 200, 200, 0) }, // the fair-weather clouds all round the eye: r light of a high sun, g of a low sun, b of the sky, a cover
  tMoon: { value: blank(200, 200, 200, 255) }, // the face of the moon
  tMilky: { value: blank(0, 0, 0, 255) }, // the galaxy, unrolled along its own equator
};

/** numbers at hazard, noises and cells that repeat without a seam: for everything that is painted once */
export const HASH = /* glsl */`
precision highp int;
uvec3 pcg(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 h3(vec3 p){ return vec3(pcg(uvec3(ivec3(p) + 4096))) * (1.0/4294967295.0); }
vec2 wrap(vec2 i, float P){ return mod(i, P); }
// gradient noise that repeats every P cells, about -1..1
float gn(vec2 p, float P, float s){ vec2 i = floor(p), f = p - i, u = f*f*f*(f*(f*6.0-15.0)+10.0); float r[4];
  for (int k=0;k<4;k++){ vec2 o = vec2(float(k&1), float(k>>1)); float a = h3(vec3(wrap(i+o,P), s)).x*6.2831853; r[k] = dot(vec2(cos(a),sin(a)), f-o); }
  return mix(mix(r[0],r[1],u.x), mix(r[2],r[3],u.x), u.y) * 1.5; }
float fbmT(vec2 p, float P, float s, int n){ float a=0.5, v=0.0; for(int i=0;i<n;i++){ v += a*gn(p,P,s+float(i)); p*=2.0; P*=2.0; a*=0.5; } return v; }
// distances to the two nearest cell centres
vec2 cells(vec2 p, float P, float s){ vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o = vec2(x,y); vec2 c = o + h3(vec3(wrap(i+o,P), s)).xy*0.86+0.07 - f; float d = dot(c,c); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(vec2(a,b)); }
// 3D value noise, used on spheres and cylinders so that nothing has a seam
float vn3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.0-2.0*f); float n[8]; for(int k=0;k<8;k++) n[k] = h3(i+vec3(float(k&1),float((k>>1)&1),float(k>>2))).x; return mix(mix(mix(n[0],n[1],f.x),mix(n[2],n[3],f.x),f.y),mix(mix(n[4],n[5],f.x),mix(n[6],n[7],f.x),f.y),f.z); }
float fb3(vec3 p, int n){ float a=0.5, v=0.0; for(int i=0;i<n;i++){ v += a*vn3(p); p = p*2.03+vec3(11.3,7.1,3.7); a*=0.5; } return v; }
`;

const NOISE = `${HASH} varying vec2 vUv; void main(){ vec2 u = vUv;
  float r = fbmT(u*4.0, 4.0, 1.0, 6)*0.62+0.5;
  float g = 0.0, a = 0.56; for(int i=0;i<3;i++){ float P = 6.0*exp2(float(i)); g += a*(1.0-min(1.0, cells(u*P, P, 20.0+float(i)).x*1.05)); a *= 0.52; }
  float b = fbmT(u*18.0, 18.0, 40.0, 3)*0.66+0.5;
  vec2 w = u + vec2(fbmT(u*3.0,3.0,60.0,3), fbmT(u*3.0,3.0,70.0,3))*0.055; vec2 c = cells(w*7.0, 7.0, 80.0), d = cells(w*5.0+0.37, 5.0, 90.0);
  float k = pow(1.0-smoothstep(0.0,0.34,c.y-c.x), 2.4)*0.75 + pow(1.0-smoothstep(0.0,0.4,d.y-d.x), 2.6)*0.45;
  gl_FragColor = vec4(r, g, b, k); }`;

// the water surface: many small waves of whole periods, so that the tile repeats
const RIP = `${HASH} varying vec2 vUv; float hh(vec2 u){ float h = 0.0; for(int i=0;i<18;i++){ vec3 q = h3(vec3(float(i),7.0,3.0)); float n = 2.0 + float(i)*0.72; float a = (q.x-0.5)*3.4 + 0.6; vec2 k = floor(vec2(cos(a),sin(a))*n+0.5); float l = max(length(k),1.0); float th = dot(u,k)*6.2831853 + q.y*6.28318; h += (exp(sin(th)-1.0)-0.466)*1.1/pow(l,1.12); } return h + fbmT(u*10.0,10.0,5.0,4)*0.2; }
  void main(){ vec2 u = vUv; float e = 1.0/256.0, h = hh(u); vec2 g = vec2(hh(u+vec2(e,0.0))-h, hh(u+vec2(0.0,e))-h)/e;
  gl_FragColor = vec4(clamp(g*0.052+0.5,0.0,1.0), clamp(h*0.22+0.5,0.0,1.0), 1.0); }`;

// ---------- fibres, lace and streaks, one in each channel ----------
const FINE = `${HASH} varying vec2 vUv;
  float g2(vec2 p, vec2 P, float s){ vec2 i = floor(p), f = p - i, u = f*f*(3.0-2.0*f); float r[4]; for (int k=0;k<4;k++){ vec2 o = vec2(float(k&1), float(k>>1)); float a = h3(vec3(mod(i+o,P), s)).x*6.2831853; r[k] = dot(vec2(cos(a),sin(a)), f-o); } return mix(mix(r[0],r[1],u.x), mix(r[2],r[3],u.x), u.y)*1.5; }
  float hair(vec2 w, vec2 k, float s){ float v = 0.0, a = 0.5; for (int i=0;i<4;i++){ v += a*g2(w*k, k, s+float(i)); k *= 2.0; a *= 0.62; } return v; }
  void main(){ vec2 u = vUv, w1 = vec2(fbmT(u*3.0,3.0,110.0,2), fbmT(u*3.0,3.0,120.0,2));
    vec2 w = u + w1*vec2(0.10,0.075); w.y += 0.035*sin(6.2831853*(w.x*2.0+w1.y*0.5)); float cover = smoothstep(-0.12,0.42, fbmT(u*2.0,2.0,133.0,2)); // combed ice, in bands
    float ci = clamp(cover*(0.46 + 1.15*hair(w, vec2(2.0,17.0), 140.0)), 0.0, 1.0);
    vec2 q = u + vec2(fbmT(u*5.0,5.0,11.0,2), fbmT(u*5.0,5.0,12.0,2))*0.056; vec2 c = cells(q*9.0,9.0,30.0), d = cells(q*22.0,22.0,31.0), e = cells(u*50.0+w1*0.8,50.0,32.0); // round holes in a net, three sizes
    float lace = (1.0-smoothstep(0.02,0.34,c.y-c.x))*0.46 + (1.0-smoothstep(0.02,0.42,d.y-d.x))*0.34 + (1.0-smoothstep(0.0,0.55,e.y-e.x))*0.20 + smoothstep(0.30,0.85,c.x)*0.16 + smoothstep(0.3,0.8,d.x)*0.12 + fbmT(u*4.0,4.0,33.0,3)*0.34;
    float st = 0.5 + 0.62*fbmT(u*3.0+w1*0.12,3.0,150.0,4);
    gl_FragColor = clamp(vec4(ci, lace*0.95+0.03, st, 1.0), 0.0, 1.0); }`;

// ---------- clouds. First the plan of the sky, seen from above: how high each heap rises over the common flat base ----------
const SPAN = 15; // kilometres of sky before it repeats
const PLAN = `${HASH} varying vec2 vUv; const float S = ${SPAN.toFixed(1)};
  float smax(float a, float b, float k){ float h = max(k-abs(a-b),0.0)/k; return max(a,b)+h*h*k*0.25; }
  float wide(vec2 p){ return fbmT(p/S*5.0, 5.0, 210.0, 2); } // where the clouds gather
  float domes(vec2 p, float cell, float s, float lo, float hi, float need, float m){ float P = floor(S/cell+0.5); vec2 g = p/S*P, i = floor(g), f = g-i; float z = 0.0;
    for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 o = vec2(x,y); vec3 h = h3(vec3(wrap(i+o,P), s)); vec2 c = o + 0.12 + h.xy*0.76; float r = mix(lo,hi,h.z*h.z); r *= smoothstep(need, need+0.26, m + (h.x-0.5)*0.24); vec2 q = f-c; float d = r*r-dot(q,q); if (d > 0.0) z = smax(z, sqrt(d), 0.09); }
    return z*S/P; }
  void main(){ vec2 p = vUv*S; vec2 w = vec2(fbmT(p/S*24.0,24.0,220.0,3), fbmT(p/S*24.0,24.0,230.0,3)); p += w*0.13;
    float m = wide(p), a = domes(p, 1.25, 201.0, 0.34, 0.74, 0.12, m)*0.72, b = domes(p+0.3, 0.52, 202.0, 0.36, 0.72, 0.10, m), body = max(smax(a, b*0.8, 0.10) - 0.12*(fbmT(p/S*45.0,45.0,240.0,3)+0.22), 0.0);
    float k = smoothstep(0.0,0.16,body), c = domes(p, 0.21, 203.0, 0.34, 0.70, -9.0, m), d = domes(p, 0.10, 204.0, 0.34, 0.70, -9.0, m); // cauliflower on the heaps
    float t = body*0.80 + k*(c*0.95 + d*0.80 - 0.045); gl_FragColor = vec4(clamp(t,0.0,1.6), k, 0.0, 1.0); }`;
// ---------- then the view from the sea: a ray crosses the layer; what the sun and the sky send through the clouds is written down for two heights of the sun ----------
const AZ = -0.95; // where the sun stands (see env.js)
const HEAPS = n => `${HASH} varying vec2 vUv; uniform sampler2D tPlan, tN; const float S = ${SPAN.toFixed(1)}, B = 0.92;
  float top(vec2 p){ return textureLod(tPlan, p/S, 0.0).r; }
  float od(vec3 p, vec3 s, float e){ float a = 0.0, d = 0.05, l = 0.05; for (int i=0;i<4;i++){ vec3 q = p + s*d; a += clamp((top(q.xz)-q.y)*9.0 - e, 0.0, 1.0)*l; l = d*1.0; d += l; } return a; }
  void main(){ float y = vUv.y*vUv.y*0.94, az = (vUv.x-0.5)*6.2831853, c = sqrt(max(0.0,1.0-y*y)); vec3 v = vec3(cos(az)*c, y, sin(az)*c); if (y < 0.03) { gl_FragColor = vec4(0.7,0.7,0.7,0.0); return; }
    float t0 = B/y, t1 = min((B+0.72)/y, t0+14.0), st = (t1-t0)/${n.toFixed(1)}, t = t0 + st*h3(vec3(gl_FragCoord.xy, 5.0)).x, T = 1.0; vec4 sum = vec4(0.0);
    vec3 s1 = vec3(${[Math.sin(AZ) * 0.89, 0.455, -Math.cos(AZ) * 0.89].map(x => x.toFixed(4)).join(',')}), s2 = vec3(${[Math.sin(AZ) * 0.992, 0.12, -Math.cos(AZ) * 0.992].map(x => x.toFixed(4)).join(',')});
    float blur = clamp(log2(t0*0.10), 0.0, 3.0), fine = min(st, 0.065);
    for (int i=0;i<${n * 2};i++){ if (t > t1 || T < 0.02) break; vec3 p = v*t; p.y -= B; float h = top(p.xz);
      if (p.y > h + 0.02 || h < 0.075) { t += st; continue; } // clear air: long steps
      vec2 q = p.xz + p.y*vec2(0.62,-0.45); float n1 = textureLod(tN, q*0.62, blur).g, n2 = textureLod(tN, q*2.1+p.y*0.8, blur).g, e = (1.0-n1)*0.75 + (1.0-n2)*0.55 - 0.42; // small billows eat the edge
      float dn = clamp((h-p.y)*6.0 - e, 0.0, 1.0)*smoothstep(-0.015, 0.07 + 0.07*n1, p.y);
      if (dn > 0.01) { float a = 1.0-exp(-dn*fine*46.0), o1 = od(p, s1, e*0.5), o2 = od(p, s2, e*0.5), w = T*a, up = clamp(p.y/0.42,0.0,1.0);
        vec3 l = vec3(max(exp(-o1*13.0), 0.62*exp(-o1*3.4)), max(exp(-o2*13.0), 0.55*exp(-o2*3.0)), clamp(0.22 + 0.62*up + 0.30*(1.0-dn) , 0.0, 1.0)); l.xy *= 0.80 + 0.32*(n1*0.6+n2*0.4); sum += vec4(l, 1.0)*w; T *= 1.0-a; }
      t += fine; }
    gl_FragColor = vec4(sum.a > 0.002 ? sum.rgb/sum.a : vec3(0.75,0.7,0.6), min(sum.a*1.02, 1.0)); }`;

// ---------- the moon: its seas and its rayed craters, where they really are ----------
const SEAS = [[-0.27, 0.52, 0.30, 0.27, 1], [0.28, 0.46, 0.17, 0.16, 1], [0.48, 0.14, 0.23, 0.17, 1], [0.83, 0.29, 0.075, 0.105, 1], [0.76, -0.07, 0.10, 0.17, 0.8], [0.55, -0.26, 0.10, 0.10, 0.8], [-0.26, -0.34, 0.20, 0.17, 0.85], [-0.62, -0.40, 0.11, 0.12, 0.95], [-0.70, 0.22, 0.22, 0.40, 0.9], [-0.44, 0.02, 0.22, 0.16, 0.75], [0.02, 0.83, 0.42, 0.045, 0.7], [0.05, 0.22, 0.10, 0.08, 0.7], [-0.95, -0.09, 0.03, 0.05, 1], [-0.10, 0.78, 0.035, 0.022, 1]];
const RAYS = [[-0.14, -0.68, 0.035, 1], [-0.33, 0.17, 0.040, 0.7], [-0.60, 0.14, 0.022, 0.55], [-0.67, 0.40, 0.022, 0.8], [0.62, -0.52, 0.02, 0.35], [0.78, 0.55, 0.02, 0.3]];
const MOON = `${HASH} varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float r2 = min(dot(p,p), 0.995); vec3 n = vec3(p, sqrt(1.0-r2)); vec2 w = p + (vec2(fb3(n*5.0+3.0,4), fb3(n*5.0+13.0,4))-0.47)*0.30; float sea = 0.0, ray = 0.0;
  ${SEAS.map(a => `{ vec2 q = (w-vec2(${a[0].toFixed(3)},${a[1].toFixed(3)}))/vec2(${a[2].toFixed(3)},${a[3].toFixed(3)}); sea = max(sea, smoothstep(1.42,0.62,length(q))*${a[4].toFixed(2)}); }`).join('\n')}
  ${RAYS.map(a => `{ vec2 q = p-vec2(${a[0].toFixed(3)},${a[1].toFixed(3)}); float l = length(q), g = atan(q.y,q.x), f = 0.5+0.5*vn3(vec3(cos(g),sin(g),1.0)*4.5+l*1.2); ray += ${a[3].toFixed(2)}*(smoothstep(${(a[2] * 1.7).toFixed(3)},${(a[2] * 0.6).toFixed(3)},l)*0.9 + pow(f,5.0)*1.6*exp(-l*${(0.16 / a[2]).toFixed(2)})); }`).join('\n')}
  float pits = 0.0; for (int i=0;i<3;i++){ float P = 9.0*exp2(float(i)); vec2 u = p/(0.62+0.38*n.z), c = cells(u*P*0.5+16.0, 4096.0, 300.0+float(i)); float R = 0.10+0.16*h3(vec3(floor(u*P*0.5+16.0),9.0)).x; pits += (smoothstep(R*1.35,R,c.x)-1.7*smoothstep(R*0.92,R*0.6,c.x))*0.5/float(i+1); }
  float hi = 0.78 + 0.26*(fb3(n*9.0,4)-0.5) + pits*0.12*(1.0-sea*0.7); float a = mix(hi, 0.42+0.26*(fb3(n*7.0+31.0,3)-0.5), sea*0.90) + ray*0.24; gl_FragColor = vec4(vec3(clamp(a,0.0,1.0)), 1.0); }`;

// ---------- the galaxy: light, dark rifts and dust, unrolled along its equator ----------
const MILKY = `${HASH} varying vec2 vUv; void main(){ float a = vUv.x*6.2831853, v = (vUv.y-0.5)*1.32; vec3 p = vec3(cos(a), sin(a), v*1.25)*2.1;
  float w = fb3(p*1.3+4.0,3)-0.5, core = 0.5+0.5*cos(a-1.9); core = core*core*core; float lat = v + w*0.14, wide = mix(0.20,0.36,core);
  float glow = exp(-pow(abs(lat)/wide,1.5)), inner = exp(-pow(abs(lat)/(wide*0.44),2.0));
  vec3 q = p*2.4 + (vec3(fb3(p*2.0+7.0,3), fb3(p*2.0+17.0,3), 0.0)-0.5)*1.3; float d1 = fb3(q+vec3(1.0,5.0,2.0),5), d2 = abs(fb3(p*5.2+vec3(8.0,1.0,4.0),4)-0.48), cl = fb3(p*3.6+20.0,5);
  // the great rift: a long dark lane near the equator, that frays into threads
  float lane = exp(-pow(abs(lat+0.02+w*0.20)/(wide*0.30),2.0)), rift = clamp(lane*smoothstep(0.36,0.54,d1)*1.15 + smoothstep(0.52,0.64,d1)*glow*0.7 + smoothstep(0.075,0.0,d2)*lane*0.45, 0.0, 1.0), veil = smoothstep(0.34,0.68,cl);
  vec3 c = vec3(0.13,0.17,0.32)*glow*(0.30+0.80*veil) + mix(vec3(0.44,0.48,0.66), vec3(0.98,0.80,0.62), core)*inner*(0.25+0.85*veil)*(0.36+0.90*core);
  c += vec3(0.75,0.20,0.32)*smoothstep(0.60,0.76,fb3(p*5.0+31.0,3))*inner*0.42;
  c *= 1.0-0.90*rift; c *= smoothstep(0.65,0.42,abs(v)); gl_FragColor = vec4(sqrt(clamp(c,0.0,1.0)), 1.0); }`;

let done = null, dark = false;
/** what the level in use still lacks. night: the moon and the galaxy are wanted too: they are painted before the first dusk, not while the player waits for the first picture */
export const lacksSky = night => !current().blind && (done === null || done < current().cloudTex || !!night && !dark);
/** the brushes of what is lacking, in the order in which they will be used */
export function skyKit(E, night) {
  const q = current(), first = done === null, sky = first || done < q.cloudTex, ch = sky ? q.cloudTex : done, K = { ch, first, sky, night: !!night && !dark, low: ch < 200, all: [] }, b = (k, frag, u) => { K.all.push(K[k] = E.brush(frag, u)); };
  if (first) { b('noise', NOISE); b('rip', RIP); b('fine', FINE); } if (sky) { b('plan', PLAN); b('heaps', HEAPS(K.low ? 24 : 32), { tPlan: { value: null }, tN: maps.tNoise }); } if (K.night) { b('milky', MILKY); b('moon', MOON); } return K;
}
/** a picture of its own size takes the place of the one in `slot` as soon as it is finished */
function* fill(E, slot, m, w, h, { wrapS = THREE.RepeatWrapping, wrapT = THREE.RepeatWrapping, aniso = 4, type = THREE.UnsignedByteType, ...how } = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS, wrapT, anisotropy: aniso });
  try { yield* E.paint(m, rt, how); slot.rt?.dispose(); slot.rt = rt; slot.value = rt.texture; } finally { m.dispose(); if (slot.rt !== rt) rt.dispose(); }
}
export function* paintSky(E, K) {
  const edge = { wrapT: THREE.ClampToEdgeWrapping }, { ch, low } = K, fine = low ? 256 : ch < 300 ? 384 : 512;
  if (K.first) { yield* fill(E, maps.tNoise, K.noise, 256, 256); yield* fill(E, maps.tRip, K.rip, 256, 256, { aniso: 8 }); yield* fill(E, maps.tFine, K.fine, fine, fine, { aniso: 8 }); }
  if (K.sky) { const plan = {}; try { yield* fill(E, plan, K.plan, 384, 384, { type: THREE.HalfFloatType }); K.heaps.uniforms.tPlan.value = plan.value; yield* fill(E, maps.tHeap, K.heaps, low ? 1024 : ch * 5.6 & ~15, low ? 256 : ch * 1.2 & ~15, { ...edge, bands: 8, load: 1 }); done = ch; /* a lighter level keeps the finer clouds */ } finally { plan.rt?.dispose(); } }
  if (K.night) { yield* fill(E, maps.tMilky, K.milky, 1536, 256, { ...edge, bands: 4, load: 0.5 }); yield* fill(E, maps.tMoon, K.moon, 256, 256, { ...edge, wrapS: THREE.ClampToEdgeWrapping, load: 0.5 }); dark = true; }
}
/** paints everything that is lacking at once, and the page waits: only for a graphics card that has forgotten it all (again). Everybody else uses painting() in paint.js */
export function bake(renderer, again = false, night = false) { if (again) { done = null; dark = false; } if (!lacksSky(night)) return; const E = new Easel(renderer), K = skyKit(E, night); E.ask(K.all); drain(paintSky(E, K)); E.free(); }
