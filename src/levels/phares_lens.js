// The great lens: one beam of light on a sea at night, fleets of lanterns, quorums. Shared by the story (slowly) and by the challenge.
import { THREE, G, Builder, xf, newMat, matGlow, lum } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { current } from '../core/quality.js';
import { clamp, damp } from '../core/noise.js';
import { maps } from '../core/render_bake.js';
import { PLAZA_Y, toWorld } from '../world_shape.js';
import { BRASS, DARK, SEA } from './phares_props.js';

const V3 = THREE.Vector3, N3 = v => v.map(x => x.toFixed(6)).join(',');
/** the four quorums: a colour and a shape, so that nobody needs to tell the colours apart */
export const FLEET = [{ c: '#46d2ff', shape: 0 }, { c: '#a98bff', shape: 1 }, { c: '#6dffa8', shape: 2 }, { c: '#ff86bd', shape: 3 }];
export const WARM = '#ffd79a', GOLD = '#ffc44a', RED = '#ff4a3d';

/** where a point of the screen falls on the sea or in the air: a camera that never shakes, used to lay things out for every shape of screen */
export class Eye {
  constructor(pos, { yaw = 0, pitch = 0.1, fov = 48 } = {}) { this.p = new V3(...pos); this.yaw = yaw; this.pitch = pitch; this.fov = fov; this.a = innerWidth / innerHeight; this.T = Math.tan(fov * Math.PI / 360); const c = Math.cos(pitch), s = Math.sin(pitch); this.f = new V3(-Math.sin(yaw) * c, -s, -Math.cos(yaw) * c); this.r = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); this.u = this.r.clone().cross(this.f); }
  dir(u, v, o = new V3()) { return o.copy(this.f).addScaledVector(this.r, (u * 2 - 1) * this.T * this.a).addScaledVector(this.u, (1 - v * 2) * this.T); }
  /** the point of the sea seen at (u, v), 0..1 from the top left corner. d: distance along the axis */
  sea(u, v, o = new V3()) { this.dir(u, v, o); const k = o.y < -1e-3 ? (SEA - this.p.y) / o.y : 900; o.multiplyScalar(Math.min(k, 900)).add(this.p); o.d = Math.min(k, 900); return o; }
  at(u, v, d, o = new V3()) { return this.dir(u, v, o).multiplyScalar(d).add(this.p); }
  /** metres for one pixel at distance d */
  px(d) { return 2 * this.T * d / innerHeight; }
  /** the height on the screen (0..1) of the horizon */
  get horizon() { return 0.5 - Math.tan(this.pitch) / this.T / 2; }
}

// the swell of sea.js, so that light can lie on the water
const WAVES = [[0.55, 47, 0.250, 0.78], [1.15, 29, 0.175, 1.02], [0.05, 19, 0.115, 1.27], [1.85, 12.5, 0.070, 1.58], [-0.55, 8.2, 0.040, 1.96]].map(([a, l, h, w]) => { const k = 2 * Math.PI / l; return [Math.cos(a) * k, Math.sin(a) * k, h * 2.2, w]; });
const SWELL = `vec3 swell(vec2 p, float t){ vec3 s = vec3(0.0); ${WAVES.map(w => `{ vec4 w = vec4(${N3(w)}); float a = dot(p,w.xy)-t*w.w, e = exp(sin(a)-1.0); s += vec3(w.x*cos(a)*e, e-0.4658, w.y*cos(a)*e)*w.z; }`).join('\n')} return s; }`;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** without the lens effects, lights that add up burn to white: they are drawn softer. Called at each frame by whoever uses them */
const uQ = { value: 1 };
export const softer = () => { uQ.value = current().post ? 1 : 0.42; };
const WHITE = new THREE.Color('#ffffff'), LIGHT = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const bare = (geo, m, order) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order; o.userData.noPick = true; return o; };

/** light lying on the waves: the pool of the beam, and golden waves that run over the sea. One mesh, one draw call */
export function seaLight(ctx, eye, { nx = 62, ny = 40, top = 0.035, low = 1.04 } = {}) {
  const P = [], K = [], I = [], sea = ctx.app.sea, h = eye.horizon, p = new V3();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = h + top + (low - h - top) * Math.pow(j / ny, 1.25); eye.sea(-0.12 + 1.24 * i / nx, v, p); const [X, Z] = toWorld('phares', p.x, p.z); P.push(X, 0, Z); const d = Math.max(0, sea.bedAt(X, Z)), q = clamp((d - 0.3) / 6.2); K.push(0.1 + 0.9 * q * q * (3 - 2 * q)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g.userData.own = true;
  const u = { uTime: uniforms.uTime, tRip: maps.tRip, tNoise: maps.tNoise, uSw: sea.u.uSwell, uAim: { value: new THREE.Vector4(0, 0, 0.2, 1) }, uC: { value: lum(WARM, 1) }, uK: { value: 0 }, uW: { value: new THREE.Vector4() }, uWC: { value: lum(GOLD, 1.5) }, uQ };
  const m = new THREE.ShaderMaterial({ ...LIGHT, uniforms: u,
    vertexShader: `uniform float uTime,uSw; attribute float aK; varying vec3 vW; varying vec2 vS; varying vec4 vC; ${SWELL} void main(){ vec3 w=vec3(position.x,0.05,position.z), s=swell(w.xz,uTime)*uSw*aK; w.y+=s.y; vS=s.xz; vW=w; vec3 e=normalize(cameraPosition-w); gl_Position=projectionMatrix*viewMatrix*vec4(w+e*min(1.6,0.012*distance(cameraPosition,w)),1.0); vC=gl_Position; }`,
    fragmentShader: `uniform float uTime,uK,uQ; uniform vec4 uAim,uW; uniform vec3 uC,uWC; uniform sampler2D tRip,tNoise; varying vec3 vW; varying vec2 vS; varying vec4 vC;
      void main(){ vec2 p=vW.xz; vec3 V=cameraPosition-vW; float D=length(V); V/=D; vec2 q=vC.xy/vC.w-uAim.xy; q.x*=uAim.w; float d=length(q)/uAim.z, wd=length(p-uW.xy)-uW.z, band=uW.w*exp(-wd*wd/(18.0+uW.z*uW.z*0.012))*smoothstep(0.0,6.0,uW.z);
        float pool=uK*smoothstep(1.04,0.35,d), spill=uK*exp(-d*1.15)*0.16; if(pool+spill+band<0.004) discard;
        vec4 r1=texture2D(tRip,p*0.021+vec2(uTime*0.0065,uTime*0.0042)), r2=texture2D(tRip,p*0.063-vec2(uTime*0.013,-uTime*0.0088)), r3=texture2D(tRip,p*0.171+vec2(uTime*0.021,uTime*0.016));
        float n=exp(-D*0.0085); vec2 sl=vS+((r1.xy-0.5)*0.9+(r2.xy-0.5)*0.9*n+(r3.xy-0.5)*0.7*n)*1.5; vec3 N=normalize(vec3(-sl.x,1.0,-sl.y)); float f=max(dot(N,V),0.0), relief=smoothstep(0.02,0.62,f), glint=pow(clamp(f*1.25,0.0,1.0),7.0);
        float lace=smoothstep(0.50,0.80,r2.a*0.6+r3.a*0.4)*(0.35+0.65*relief), ring=uK*exp(-pow((d-1.0)*20.0,2.0));
        vec3 c=uC*(pool*(0.10+relief*0.85+glint*2.2+lace*0.9)+spill*(0.10+relief)+ring*0.34);
        c+=uWC*band*(0.10+relief*0.9+glint*2.5+lace*0.6); gl_FragColor=vec4(c,1.0);${OUT} gl_FragColor.rgb*=uQ; }` });
  const me = bare(g, m, 2); me.matrixAutoUpdate = false; me.u = u; return me;
}

/** the beam itself, drawn on the lens between two points of the scene: dust, rain and rays inside. Always in front, very cheap */
const ribbonGeo = () => { const g = new THREE.BufferGeometry(), P = [], I = [], n = 20; for (let i = 0; i <= n; i++) P.push(i / n, -1, 0, i / n, 1, 0); for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
let RG = null;
export function beam(color = WARM, { order = 6, rain = 1, tail = 0.3 } = {}) {
  const u = { uTime: uniforms.uTime, tNoise: maps.tNoise, uA: { value: new THREE.Vector3(0, -1.2, 0.05) }, uB: { value: new THREE.Vector3(0, 0, 0.17) }, uAsp: { value: 1 }, uC: { value: lum(color, 1) }, uK: { value: 0 }, uP: { value: new THREE.Vector2(rain, tail) }, uQ };
  const m = new THREE.ShaderMaterial({ ...LIGHT, depthTest: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'uniform vec3 uA,uB; uniform float uAsp; varying vec2 vT; varying vec2 vP; void main(){ vec2 a=vec2(uA.x*uAsp,uA.y), b=vec2(uB.x*uAsp,uB.y), d=normalize(b-a+vec2(1e-4)), n=vec2(-d.y,d.x); float t=position.x*1.04, w=mix(uA.z,uB.z,min(t,1.0))*1.12; vec2 p=mix(a,b,t)+n*position.y*w; vT=vec2(t,position.y*1.12); vP=p; gl_Position=vec4(p.x/uAsp,p.y,0.0,1.0); }',
    fragmentShader: `uniform float uTime,uK,uQ; uniform vec2 uP; uniform vec3 uC; uniform sampler2D tNoise; varying vec2 vT,vP; float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){ float s=vT.x>1.0?1.0:abs(vT.y), t=vT.x; float e=smoothstep(1.02,0.55,s)*0.55+exp(-s*s*5.0)*0.45; float f=mix(1.0,uP.y,smoothstep(0.0,1.0,t))*smoothstep(1.02,0.90,t);
        float dust=texture2D(tNoise,vec2(vT.y*0.22+uTime*0.013,t*0.55-uTime*0.05)).r*0.9+0.5, rays=0.88+0.12*sin(vT.y*17.0+sin(uTime*0.4)*2.0);
        vec2 q=vec2((vP.x+vP.y*0.16)*104.0,vP.y*4.6+uTime*6.4); float c=floor(q.x), k=h1(c), y=fract(q.y+k*7.0), drop=step(0.62,h1(c+floor(q.y+k*7.0)*3.7))*smoothstep(0.42,0.0,abs(fract(q.x)-0.5))*smoothstep(0.0,0.75,y)*smoothstep(1.0,0.86,y);
        gl_FragColor=vec4(uC*uK*e*f*(dust*rays*0.44+drop*uP.x*0.85),1.0);${OUT} gl_FragColor.rgb*=0.4+0.6*uQ; }` });
  const me = bare(RG ||= ribbonGeo(), m, order); me.u = u; const a = new V3(), b = new V3();
  /** from one point of the world to another; ra, rb: half widths in pixels */
  me.between = (cam, A, B, ra, rb) => { const H = innerHeight; a.copy(A).project(cam); b.copy(B).project(cam); me.visible = a.z < 1 && b.z < 1 && u.uK.value > 0.004; u.uAsp.value = cam.aspect; u.uA.value.set(a.x, a.y, ra * 2 / H); u.uB.value.set(b.x, b.y, rb * 2 / H); };
  return me;
}

/**
 * Signs of light that always face the player: the four shapes of the quorums, round pips, gauges. One draw call for all of them.
 * put(i, position, { px, shape, color, fill 0..1, on 0..1, dim, streak })
 */
export function signs(n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, A = at('aP', 4), B = at('aQ', 4), C = at('aC', 3), D = at('aD', 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: uniforms.uTime, uQ },
    vertexShader: 'attribute vec4 aP,aQ; attribute vec3 aC; attribute vec2 aD; varying vec2 vU,vD; varying vec4 vQ; varying vec3 vC; void main(){ vU=position.xy*2.6; vQ=aQ; vC=aC; vD=aD; vec4 v=modelViewMatrix*vec4(aP.xyz,1.0); v.xy+=vU*aP.w; if(aP.w<=0.0) v.z=10.0; gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform float uTime,uQ; varying vec2 vU,vD; varying vec4 vQ; varying vec3 vC;
      float tri(vec2 p){ p.y+=0.12; p*=1.02; const float k=1.7320508; p.x=abs(p.x)-0.86; p.y+=0.86/k; if(p.x+k*p.y>0.0) p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.0; p.x-=clamp(p.x,-1.72,0.0); return -length(p)*sign(p.y); }
      float sd(vec2 p,float s){ if(s<0.5) return tri(p)-0.14; if(s<1.5){ p=abs(p); return (p.x+p.y-0.94)*0.7071-0.1; } if(s<2.5){ p=abs(p)-0.6; return length(max(p,0.0))+min(max(p.x,p.y),0.0)-0.16; } return length(p)-0.82; }
      void main(){ vec2 p=vU; float fill=vQ.y, on=vQ.z, dim=vQ.w, d=sd(p,vQ.x), aa=max(fwidth(d),0.02), body=1.0-smoothstep(-aa,aa,d), edge=1.0-smoothstep(0.0,aa*1.6,abs(d+0.10)-0.085), lev=smoothstep(-0.03,0.03,(fill*2.1-1.05)-p.y-0.05*sin(p.x*5.0+uTime*6.0)*step(0.01,fill)*(1.0-on)), hot=exp(-dot(p,p)*2.2);
        vec3 c=vC*(edge*(0.75+0.95*on)+body*(0.10+lev*0.62*(1.0-on*0.45)+on*0.42*uQ))+vec3(1.0,0.96,0.86)*hot*on*0.6*uQ; c+=vC*exp(-max(d,0.0)*2.3)*(1.0-body)*(0.10+0.16*fill+0.40*on)*uQ*smoothstep(2.6,1.7,length(p)); float a=body*(0.72-0.25*on);
        if(vD.x>0.0&&p.y<-1.0){ float y=(-p.y-1.0)/1.6, w=0.16+y*0.22, wob=sin(y*15.0-uTime*4.0+vD.y)*0.10*(0.3+y); c+=vC*vD.x*uQ*exp(-pow((p.x+wob)/w,2.0))*(1.0-smoothstep(0.55,1.0,y))*(0.55+0.45*sin(y*30.0-uTime*5.0+vD.y*3.0))*(0.18+0.9*on+0.3*fill); }
        gl_FragColor=vec4(c*dim,1.0);${OUT} gl_FragColor.a=a*dim; }` });
  const me = bare(g, m, 5), c = new THREE.Color(); g.userData.own = true;
  me.put = (i, p, o) => { A.setXYZW(i, p.x, p.y, p.z, o.size ?? 1); B.setXYZW(i, o.shape ?? 3, o.fill ?? 0, o.on ?? 0, o.dim ?? 1); if (o.color) { c.set(o.color); C.setXYZ(i, c.r, c.g, c.b); } D.setXY(i, o.streak ?? 0, i * 1.7); };
  me.hide = i => A.setW(i, 0); me.flush = () => { A.needsUpdate = B.needsUpdate = C.needsUpdate = D.needsUpdate = true; }; for (let i = 0; i < n; i++) { me.hide(i); C.setXYZ(i, 1, 1, 1); } return me;
}

/** the tide: a thick ring of light around the block, in five parts like the five blocks it still has. It empties clockwise and turns red. Drawn in units of the block */
export const TIDE = 1.4;
export function tide() {
  const u = { uTime: uniforms.uTime, uQ, uK: { value: 1 }, uO: { value: 0 }, uWon: { value: 0 }, uA: { value: lum('#7fb0ff', 1.1) }, uB: { value: lum('#ffb23e', 1.15) }, uC: { value: lum('#ff3d2b', 1.35) }, uG: { value: lum(GOLD, 1.5) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*1.95; vec4 v=modelViewMatrix*vec4(0.0,0.0,0.0,1.0); v.xy+=vU*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform float uTime,uQ,uK,uO,uWon; uniform vec3 uA,uB,uC,uG; varying vec2 vU;
      void main(){ float r=length(vU), d=abs(r-${TIDE.toFixed(2)})-0.115, aa=max(fwidth(r),0.004), a=fract(atan(vU.x,vU.y)/6.2831853+1.0), gone=1.0-uK, arc=6.2831853*r;
        float s=fract(a*5.0), gap=min(s,1.0-s)/5.0*arc, cut=mix(smoothstep(0.022,0.022+aa*1.5,gap),1.0,uWon), body=(1.0-smoothstep(-aa,aa,d))*cut, lit=smoothstep(-aa,aa,(a-gone)*arc)*step(0.002,uK), hot=smoothstep(0.42,0.24,uK)*(1.0-uWon);
        vec3 c=mix(mix(uA,uB,smoothstep(0.68,0.5,uK)),uC,smoothstep(0.40,0.26,uK)); c=mix(c,uG,uWon); float beat=1.0+hot*0.55*sin(uTime*11.0), rim=smoothstep(0.02,-0.115,d);
        float tip=exp(-pow((a-gone)*arc*9.0,2.0))*step(0.01,uK)*(1.0-uWon); vec3 o=vec3(0.008,0.011,0.05)*body+c*lit*body*(0.62+0.5*rim)*beat+vec3(1.0,0.95,0.85)*tip*body*1.2; o+=c*lit*exp(-max(d,0.0)*8.0)*(1.0-body)*0.34*beat*uQ;
        gl_FragColor=vec4(o*uO,1.0);${OUT} gl_FragColor.a=body*0.78*uO; }` });
  const me = bare(new THREE.PlaneGeometry(2, 2), m, 5); me.u = u; me.visible = false; return me;
}

/** the buoys that carry the signs: one draw call for the whole fleet */
export function buoys(n) {
  const b = new Builder(); b.add(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.92, 0.7, 0.92), '#8c3f3a', xf(0, 0.28, 0)); b.add(G.cyl(0.8, 0.95, 0.34, 10), '#f3dcc0', xf(0, 0.26, 0)); b.add(G.cyl(0.62, 0.78, 0.24, 10), '#8c3f3a', xf(0, 0.6, 0)); b.add(G.tor(0.95, 0.09, 5, 14).rotateX(Math.PI / 2), DARK, xf(0, 0.27, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; b.add(G.cyl(0.045, 0.06, 1.35, 4), BRASS, xf(Math.cos(a) * 0.42, 0.75, Math.sin(a) * 0.42, Math.sin(a) * 0.2, 0, -Math.cos(a) * -0.2)); } b.add(G.tor(0.34, 0.05, 4, 10).rotateX(Math.PI / 2), BRASS, xf(0, 1.95, 0));
  const geo = b.build().userData.lit.geometry, m = newMat('#ffffff', { rough: 0.62 }); m.vertexColors = true; const me = new THREE.InstancedMesh(geo, m, n); me.frustumCulled = false; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V3(), P = new V3();
  me.put = (i, x, y, z, s, rx = 0, rz = 0, ry = 0) => me.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(Math.max(1e-4, s)))); const C = new THREE.Color(); me.shine = (i, k, c = '#ffffff') => me.setColorAt(i, C.set(c).lerp(WHITE, 0.5).multiplyScalar(k)); for (let i = 0; i < n; i++) me.shine(i, 1); return me;
}

/** blocks of the chain seen from afar: the light is painted on them, one draw call for all. Colour per instance */
export function cubes(n) {
  const b = new Builder(), W = '#ffffff', f = (g, m, k) => b.glow(g, W, m, k), P = () => new THREE.PlaneGeometry(0.9, 0.9), h = Math.PI / 2; f(P(), xf(0, 0, 0.47), 0.42); f(P(), xf(0, 0, -0.47, 0, Math.PI), 0.2); f(P(), xf(0.47, 0, 0, 0, h), 0.2); f(P(), xf(-0.47, 0, 0, 0, -h), 0.3); f(P(), xf(0, 0.47, 0, -h), 0.72); f(P(), xf(0, -0.47, 0, h), 0.13);
  f(G.box(0.4, 0.4, 0.02), xf(0, 0, 0.48, 0, 0, Math.PI / 4), 0.95); f(G.box(0.24, 0.24, 0.03), xf(0, 0, 0.485, 0, 0, Math.PI / 4), 0.3); for (const s of [-1, 1]) f(G.box(0.02, 0.4, 0.4), xf(s * 0.48, 0, 0, Math.PI / 4), 0.6);
  for (const y of [-1, 1]) for (const z of [-1, 1]) { const k = y > 0 ? 1.25 : 0.62; f(G.box(1, 0.09, 0.09), xf(0, y * 0.47, z * 0.47), k); f(G.box(0.09, 0.09, 1), xf(z * 0.47, y * 0.47, 0), k * 0.9); f(G.box(0.09, 1, 0.09), xf(y * 0.47, 0, z * 0.47), z > 0 ? 0.95 : 0.6); }
  const me = new THREE.InstancedMesh(b.build().userData.glow.geometry, matGlow(), n), C = new THREE.Color(); me.frustumCulled = false; me.count = 0; me.tint = (i, c, k = 1) => me.setColorAt(i, C.set(c).multiplyScalar(k)); for (let i = 0; i < n; i++) me.tint(i, W); return me;
}

/** height of the sea at a point of the stage */
export const waterAt = (app, x, z) => { const [X, Z] = toWorld('phares', x, z); return app.sea.heightAt(X, Z) - PLAZA_Y; };

/** the hand of the player on the light: finger, mouse or arrows. Gives where the light is wanted, in pixels */
export class Hand {
  constructor(app, { lift = 74 } = {}) { this.app = app; this.x = innerWidth / 2; this.y = innerHeight * 0.62; this.lift = lift; this.off = 0; this.keys = false; this.vx = this.vy = 0; this.lx = app.input.ptr.x; this.ly = app.input.ptr.y; this.on = false; }
  update(dt) {
    const I = this.app.input, p = I.ptr, K = I.keys, W = innerWidth, H = innerHeight, h = (...c) => c.some(q => K.has(q)), kx = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA', 'KeyQ') ? 1 : 0) + (I.pad?.x || 0), ky = (h('ArrowDown', 'KeyS') ? 1 : 0) - (h('ArrowUp', 'KeyW', 'KeyZ') ? 1 : 0) - (I.pad?.y || 0);
    if (kx || ky) this.keys = true; else if (p.x !== this.lx || p.y !== this.ly) { this.keys = false; this.on = true; } const S = Math.min(1100, 520 + W * 0.36); this.vx = damp(this.vx, kx * S, 9, dt); this.vy = damp(this.vy, ky * S * 0.72, 9, dt);
    if (this.keys) { this.on = true; this.x += this.vx * dt; this.y += this.vy * dt; } else if (p.x !== this.lx || p.y !== this.ly || p.down) { const touch = p.type !== 'mouse'; this.off = damp(this.off, touch ? this.lift : 0, 9, dt); if (!touch || p.down) { this.x = p.x; this.y = p.y - this.off; } }
    this.lx = p.x; this.ly = p.y; this.x = clamp(this.x, 0, W); this.y = clamp(this.y, 0, H); return this;
  }
}

/** a flash of lightning between the clouds and the sea, far away */
export function bolt(ctx, host = ctx.root) {
  const g = new THREE.BufferGeometry(), N = 26, B = 3, P = new Float32Array((N + 12 * B) * 12), I = []; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (let i = 0; i < N + 12 * B; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(I); g.userData.own = true;
  const m = new THREE.MeshBasicMaterial({ color: lum('#cfe0ff', 4), ...LIGHT, side: THREE.DoubleSide, fog: false }), me = bare(g, m, 1); me.visible = false; host.add(me); let t = 9, busy = null;
  const strip = (o, n, a, b, w, j, R) => { let p = a.clone(); for (let i = 0; i < n; i++) { const k = (i + 1) / n, q = a.clone().lerp(b, k).add(new V3((R() - 0.5) * j * Math.sin(Math.PI * Math.min(1, k * 1.3 + 0.05)), 0, 0)), w0 = w * (1 - i / n * 0.6), w1 = w * (1 - (i + 1) / n * 0.6), c = (o + i) * 12; P.set([p.x - w0, p.y, p.z, p.x + w0, p.y, p.z, q.x - w1, q.y, q.z, q.x + w1, q.y, q.z], c); if (i % 7 === 3) strip.out.push(p.clone()); p = q; } };
  me.strike = (top, foot, { w = 0.5, flash = 0.1 } = {}) => { const R = Math.random, L = top.distanceTo(foot); strip.out = []; strip(0, N, top, foot, w, L * 0.16, R); const f = strip.out; for (let i = 0; i < B; i++) { const s = f[(i + 1) % f.length] || top; strip(N + i * 12, 12, s, new V3(s.x + (R() - 0.5) * L * 0.6, s.y - L * (0.12 + R() * 0.2), s.z), w * 0.45, L * 0.07, R); } g.attributes.position.needsUpdate = true; t = 0; me.flash = ctx.app.reduced ? 0 : flash; ctx.sfx('thunder'); };
  const U = ctx.app.post?.grade?.uniforms?.uFlash; ctx.offs.push(() => { if (U) U.value = 0; }); ctx.on(dt => { t += dt; const k = t < 0.07 ? 1 : t < 0.13 ? 0.15 : t < 0.2 ? 0.9 : Math.max(0, 1 - (t - 0.2) / 0.35); me.visible = k > 0.01; if (busy || me.visible) { m.color.copy(lum('#cfe0ff', 5 * k)); if (U) U.value = (me.flash || 0) * k; busy = me.visible; } }); return me;
}
