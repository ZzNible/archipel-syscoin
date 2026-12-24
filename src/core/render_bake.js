// Textures painted once by the graphics card when the game starts: noise, ripples, sculpted clouds and the Milky Way.
// Nothing is loaded, nothing is drawn again afterwards, and every shader only has to read them.
import * as THREE from 'three';
import { current } from './quality.js';

const blank = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
/** shared texture uniforms, filled in by bake() */
export const maps = {
  tNoise: { value: blank(128, 128, 128, 0) }, // r soft fractal noise, g billows, b fine noise, a caustics
  tRip: { value: blank(128, 128, 128, 0) }, // rg slope of ripples, b their height, a lace of foam
  tCloud: { value: blank(128, 128, 255, 0) }, // rg normal, b light in the folds, a density, 8 clouds (4 x 2)
  tMilky: { value: blank(0, 0, 0, 255) }, // the galaxy, unrolled along its own equator
};

const HASH = /* glsl */`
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
  vec2 w = u + vec2(fbmT(u*4.0,4.0,11.0,3), fbmT(u*4.0,4.0,12.0,3))*0.06; vec2 c = cells(w*9.0,9.0,30.0), d = cells(w*21.0,21.0,31.0); float lace = max(1.0-smoothstep(0.02,0.30,c.y-c.x), (1.0-smoothstep(0.02,0.34,d.y-d.x))*0.72); lace = clamp(lace*0.8 + fbmT(u*7.0,7.0,33.0,4)*0.75, 0.0, 1.0);
  gl_FragColor = vec4(clamp(g*0.052+0.5,0.0,1.0), clamp(h*0.22+0.5,0.0,1.0), lace); }`;

// ---------- clouds: heaps of round puffs carrying smaller puffs, first as a relief, then as normals and folds ----------
const RELIEF = `${HASH} varying vec2 vUv; uniform vec2 uTiles;
  float zz = 0.0, ff = -1.0;
  float smax(float a, float b, float k){ float h = max(k-abs(a-b),0.0)/k; return max(a,b)+h*h*k*0.25; }
  void puff(vec2 p, vec2 c, float R, float z0){ vec2 d = p-c; float L = length(d); ff = smax(ff, R-L, 0.035); if (L < R) zz = smax(zz, z0 + sqrt(R*R-L*L), 0.03); }
  float caps(vec2 p, float s, float id){ float d = cells(p*s, 4096.0, id).x; return sqrt(max(0.0, 1.0-d*d*1.25)); }
  void main(){ vec2 t = vUv*uTiles, i = floor(t), q = fract(t); float id = i.x + i.y*uTiles.x; q = vec2(q.x*2.0-1.0, q.y); vec3 K = h3(vec3(id, 3.0, 9.0)); float kind = mod(id, 4.0); // tower, wide, small, long bank
    float W = kind<0.5 ? 0.58 : kind<1.5 ? 0.74 : kind<2.5 ? 0.46 : 0.80, H = kind<0.5 ? 0.66 : kind<1.5 ? 0.46 : kind<2.5 ? 0.32 : 0.21, top = (K.x-0.5)*0.8, base = 0.13;
    vec2 p = q + vec2(fbmT(q*3.0+id*3.1,4096.0,7.0+id,3), fbmT(q*3.0+9.0+id*1.7,4096.0,17.0+id,3))*0.030;
    for (int a=0;a<11;a++){ vec3 r = h3(vec3(float(a), id, 5.0)); float u = (float(a)+0.5)/11.0*2.0-1.0 + (r.x-0.5)*0.14, e = exp(-pow(abs(u-top)/0.46,2.6))*0.68 + 0.34*pow(max(0.0,1.0-u*u),0.7)*(0.55+0.6*sin(u*5.0+K.z*6.3)*sin(u*2.0+K.y*6.3)); e = max(e,0.03)*mix(0.74,1.0,r.y);
      float R = mix(0.085,0.165,r.z)*mix(0.62,1.15,e)*(kind>2.5?0.74:kind>1.5?0.78:1.0); vec2 c = vec2(u*W, base + R*0.35 + e*H*mix(0.6,1.0,r.y)); if (abs(p.x-c.x) > R*2.5) continue;
      // a column of puffs down to the base, so that a cloud never floats in pieces
      for (int k=0;k<4;k++){ float g = float(k)/3.0; vec3 s = h3(vec3(float(a), float(k)+id*8.0, 6.0)); vec2 cc = vec2(c.x + (s.x-0.5)*R*1.1*g, mix(c.y, base+R*0.3, g)); float RR = R*mix(0.92,1.22,g*0.7+s.y*0.3); puff(p, cc, RR, 0.02+g*0.05+s.z*0.04);
        for (int j=0;j<5;j++){ vec3 m = h3(vec3(float(a*5+j), float(k)+id*8.0, 8.0)); float an = mix(-0.5, 3.64, (float(j)+m.x)/5.0), d = RR*mix(0.55,0.98,m.y); puff(p, cc+vec2(cos(an),sin(an))*d, RR*mix(0.30,0.52,m.z), 0.03+g*0.05+s.z*0.04+sqrt(max(0.0,RR*RR-d*d))*0.8); } } }
    float b1 = caps(p, 13.0, 40.0+id), b2 = caps(p, 29.0, 41.0+id); ff += (b1-0.62)*0.032 + (b2-0.62)*0.012; zz += b1*0.022 + b2*0.008;
    float w = fbmT(q*7.0+id*5.0,4096.0,27.0,4); float under = (q.y-base+w*0.030)*0.8; ff = min(ff, under); zz *= smoothstep(-0.02,0.10,under+0.03); vec2 ed = smoothstep(vec2(0.0),vec2(0.05),vec2(1.0-abs(q.x),1.0-q.y));
    gl_FragColor = vec4(zz*step(0.0,ff+0.02), clamp(ff/0.11,-1.0,1.0)*0.5+0.5, 0.0, 1.0)*vec4(1.0,min(ed.x,ed.y),1.0,1.0); }`;
const CLOUD = /* glsl */`varying vec2 vUv; uniform sampler2D tR; uniform vec2 uPx;
  float z(vec2 u, float l){ return textureLod(tR, u, l).r; }
  vec2 grad(float l, float e){ vec2 d = uPx*e; return vec2(z(vUv-vec2(d.x,0.0),l)-z(vUv+vec2(d.x,0.0),l), z(vUv-vec2(0.0,d.y),l)-z(vUv+vec2(0.0,d.y),l))/(2.0*e*uPx.y); }
  void main(){ vec2 g = grad(0.0,1.0)*0.30 + grad(2.0,4.0)*0.42 + grad(4.0,14.0)*1.0; vec3 n = normalize(vec3(g, 1.05)); float h = z(vUv,1.0), fold = 0.55 + (h-z(vUv,4.0))*5.5 + (h-z(vUv,5.5))*3.0; float a = max(textureLod(tR,vUv,0.0).g*2.0-1.0, 0.0);
    gl_FragColor = vec4(n.xy*0.5+0.5, clamp(fold,0.0,1.0), a); }`;

// ---------- the galaxy: light, dark rifts and dust, unrolled along its equator ----------
const MILKY = `${HASH} varying vec2 vUv; void main(){ float a = vUv.x*6.2831853, v = (vUv.y-0.5)*2.0; vec3 p = vec3(cos(a), sin(a), v*1.25)*2.1;
  float w = fb3(p*1.3+4.0,4)-0.5, core = 0.5+0.5*cos(a-1.9); core = core*core*core; float lat = v + w*0.16; float wide = mix(0.24,0.40,core);
  float glow = exp(-pow(abs(lat)/wide,1.7)), inner = exp(-pow(abs(lat)/(wide*0.42),2.0));
  float d1 = fb3(p*2.6+vec3(1.0,5.0,2.0),5), d2 = fb3(p*6.5+vec3(8.0,1.0,4.0),4), cl = fb3(p*3.4+20.0,5);
  float rift = smoothstep(0.50,0.66,d1*0.72+d2*0.34+0.02)*exp(-pow(abs(lat+0.03+w*0.12)/(wide*0.55),2.0)); float veil = smoothstep(0.30,0.74,cl);
  vec3 c = vec3(0.17,0.21,0.42)*glow*(0.35+0.85*veil); c += mix(vec3(0.34,0.36,0.56), vec3(0.72,0.50,0.42), core)*inner*(0.22+0.95*veil)*(0.42+0.95*core);
  c += vec3(0.62,0.20,0.34)*smoothstep(0.62,0.80,fb3(p*4.4+31.0,3))*inner*0.55 + vec3(0.16,0.42,0.62)*smoothstep(0.62,0.80,fb3(p*4.0+51.0,3))*glow*0.45;
  c *= 1.0-0.86*rift; vec2 g = vUv*vec2(900.0,225.0); vec3 r = h3(vec3(floor(g),77.0)); vec2 o = fract(g)-0.5-(r.xy-0.5)*0.6; float st = step(0.86-0.34*inner-0.12*glow, r.z)*exp(-dot(o,o)*26.0); c += mix(vec3(0.75,0.85,1.0),vec3(1.0,0.86,0.70),r.x)*st*(0.10+0.55*glow+0.3*inner)*(1.0-0.7*rift);
  c *= smoothstep(1.0,0.72,abs(v)); gl_FragColor = vec4(sqrt(clamp(c,0.0,1.0)), 1.0); }`;

let done = null;
/** paints all the textures; safe to call several times, works only when something is missing */
export function bake(renderer) {
  const q = current(), ch = q.cloudTex; if (done === ch) return; const first = done === null; done = ch;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.PlaneGeometry(2, 2), old = renderer.getRenderTarget(), auto = renderer.autoClear;
  const paint = (slot, w, h, frag, { uniforms = {}, wrapS = THREE.RepeatWrapping, wrapT = THREE.RepeatWrapping, aniso = 4, type = THREE.UnsignedByteType } = {}) => {
    const rt = new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS, wrapT, anisotropy: aniso });
    const m = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: frag }), o = new THREE.Mesh(geo, m); o.frustumCulled = false;
    renderer.setRenderTarget(rt); renderer.render(o, cam); m.dispose(); slot.rt?.dispose(); slot.rt = rt; slot.value = rt.texture;
  };
  const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
  if (first) { paint(maps.tNoise, 256, 256, NOISE); paint(maps.tRip, 256, 256, RIP, { aniso: 8 }); paint(maps.tMilky, 1536, 384, MILKY, { wrapT: THREE.ClampToEdgeWrapping }); }
  const clamp = { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }, relief = {};
  paint(relief, ch * 8, ch * 2, RELIEF, { ...clamp, type: THREE.HalfFloatType, uniforms: { uTiles: { value: new THREE.Vector2(4, 2) } } });
  paint(maps.tCloud, ch * 8, ch * 2, CLOUD, { ...clamp, uniforms: { tR: relief, uPx: { value: new THREE.Vector2(1 / (ch * 8), 1 / (ch * 2)) } } }); relief.rt.dispose();
  renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh; renderer.autoClear = auto; geo.dispose();
}
