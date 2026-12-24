// Small shaders of the crown: lanterns and weights, dials, seals, fuses, soft lights. Each family is one draw call, whatever the number.
import { THREE, PAL, G, glowTex } from '../core/kit.js';
import { uniforms } from '../core/env.js';

const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/**
 * n cubes of glass or iron. cubes.take() gives a free one: { x, y, z, s, sy, ry, rz, c, glow, dense, crack, seal, gems }.
 * glow 0..1: light of the heart; dense 0..1: from a feather of glass to a block of iron; gems: payments that shine inside
 */
export function cubes(n = 28) {
  const geo = G.rbox(1, 1, 1, 0.09, 2), st = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), gm = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); st.setUsage(THREE.DynamicDrawUsage); gm.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('st', st); geo.setAttribute('gm', gm);
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uGold: { value: new THREE.Color('#ffc53a') } },
    vertexShader: `attribute vec4 st; attribute float gm; varying vec3 vP,vN,vR,vC; varying vec4 vS; varying float vG;
      void main(){ vP=position; vS=st; vG=gm; vC=instanceColor; mat4 M=modelMatrix*instanceMatrix; vec4 w=M*vec4(position,1.0); vec3 c=cameraPosition-M[3].xyz; vR=position-vec3(dot(c,M[0].xyz)/dot(M[0].xyz,M[0].xyz),dot(c,M[1].xyz)/dot(M[1].xyz,M[1].xyz),dot(c,M[2].xyz)/dot(M[2].xyz,M[2].xyz)); vN=normalize(mat3(M)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uGold; varying vec3 vP,vN,vR,vC; varying vec4 vS; varying float vG;
      float mid(vec3 a){ return a.x+a.y+a.z-max(a.x,max(a.y,a.z))-min(a.x,min(a.y,a.z)); }
      float spot(vec3 o, vec3 d, vec3 c, float k){ vec3 q=o-c; float t=max(-dot(q,d),0.0); q+=d*t; return exp(-dot(q,q)*k); }
      void main(){ vec3 a=abs(vP), d=normalize(vR); float g=vS.x, den=vS.y, gold=vS.w; vec3 C=mix(vC,uGold,gold);
        float edge=smoothstep(0.36,0.42,mid(a)), stud=smoothstep(0.37,0.42,min(a.x,min(a.y,a.z)));
        float L=0.42+0.38*max(vN.y,0.0)+0.22*max(vN.z*0.4+vN.x*0.5,0.0);
        float heart=spot(vP,d,vec3(0.0),34.0), aura=spot(vP,d,vec3(0.0),6.0); float gl=0.5+0.5*sin((vP.x+vP.y*0.6)*9.0);
        vec3 glass=C*(0.10+0.24*aura)*(0.5+0.8*g)+mix(C,vec3(1.0),0.35)*heart*(0.15+2.6*g)*(1.0-min(vG,1.0)*0.6);
        for(int i=0;i<3;i++){ if(float(i)>=vG) break; float an=float(i)*2.094+uTime*0.7+0.5; vec3 c=vG<1.5?vec3(0.0):vec3(cos(an),0.35*sin(an*2.0),sin(an))*0.2; glass+=vec3(0.75,0.88,1.0)*spot(vP,d,c,300.0)*3.0+C*spot(vP,d,c,60.0)*0.9; }
        glass+=C*smoothstep(0.03,0.0,abs(vP.x*0.8+vP.y+0.28))*0.35*step(0.45,a.z);
        vec3 iron=C*L*(0.62+0.10*gl)+C*0.05; vec3 body=mix(glass,iron,den);
        vec3 rail=mix(mix(C,vec3(1.0),0.22)*(0.42+0.5*g),vec3(0.93,0.66,0.34)*1.05,den)*L*1.35; vec3 c=mix(body,rail,edge); c+=mix(C,vec3(1.0),0.4)*stud*0.35*L;
        if(gold>0.01){ vec2 q=a.z>0.45?vP.xy:a.x>0.45?vP.zy:vP.xz; float band=max(smoothstep(0.115,0.09,abs(q.x)),smoothstep(0.115,0.09,abs(q.y))); c=mix(c,uGold*(0.75+0.55*L+0.25*sin(uTime*2.0+vP.y*3.0)),band*gold); c+=uGold*smoothstep(0.2,0.14,length(q))*gold*0.6; }
        if(vS.z>0.01){ vec2 q=a.z>0.45?vP.xy:a.x>0.45?vP.zy:vP.xz; float z=abs(q.x-0.13*sin(q.y*11.0)-0.06*sin(q.y*27.0)); float z2=abs(q.y-0.12-0.10*sin(q.x*13.0+1.0)-0.35*q.x); float cr=max(smoothstep(0.055,0.03,z),smoothstep(0.045,0.025,z2)*step(q.x,0.2)); float rim=max(smoothstep(0.11,0.05,z),smoothstep(0.09,0.04,z2)*step(q.x,0.2)); c=mix(c,vec3(1.0,0.24,0.16)*1.5,rim*vS.z); c=mix(c,vec3(0.05,0.01,0.05),cr*vS.z); }
        gl_FragColor=vec4(c,1.0);${OUT}}`,
  });
  const me = new THREE.InstancedMesh(geo, m, n), list = []; me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); me.frustumCulled = false; me.castShadow = false; me.raycast = () => {};
  for (let i = 0; i < n; i++) { list.push({ i, on: false }); me.setColorAt(i, _c.set('#ffffff')); }
  me.take = (o = {}) => { const c = list.find(q => !q.on); if (!c) return { off: true }; return Object.assign(c, { on: true, x: 0, y: 0, z: 0, s: 0.5, sy: 1, ry: 0, rz: 0, c: PAL.sys, glow: 0.8, dense: 0, crack: 0, seal: 0, gems: 0, post: null }, o); };
  me.give = c => { if (c) { c.on = false; c.post = null; } return null; };
  me.flush = () => { let k = 0; for (const c of list) { if (!c.on || c.s <= 0.002) continue; const P = c.post, S = P ? P.s : 1; _p.set(c.x, c.y, c.z); if (P) _p.multiplyScalar(S).add(P.g.position); _m.compose(_p, _q.setFromEuler(_e.set(0, c.ry, c.rz)), _s.set(c.s * S / Math.sqrt(c.sy), c.s * S * c.sy, c.s * S / Math.sqrt(c.sy))); me.setMatrixAt(k, _m); me.setColorAt(k, _c.set(c.c)); st.setXYZW(k, c.glow, c.dense, c.crack, c.seal); gm.setX(k, c.gems); k++; } me.count = k; me.instanceMatrix.needsUpdate = me.instanceColor.needsUpdate = st.needsUpdate = gm.needsUpdate = true; };
  return me;
}

/** all the soft lights of the crown in one draw call. glows.take({ p: Vector3 or post, dx, dy, dz, c, s, k }) */
export function glows(app, n = 48) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n), list = []; for (const [k, a, w] of [['position', P, 3], ['color', C, 3], ['size', S, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, w).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glowTex() }, uS: app?.fx?.mat.uniforms.uS || { value: 700 } }, vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uS; void main(){ vec4 m=modelViewMatrix*vec4(position,1.0); vC=color; gl_PointSize=min(size*uS/max(-m.z,0.1),300.0); gl_Position=projectionMatrix*m; }', fragmentShader: `uniform sampler2D map; varying vec3 vC; void main(){ float t=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vC*t,1.0);${OUT}}` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; p.raycast = () => {};
  p.take = o => { const e = { post: null, x: 0, y: 0, z: 0, c: '#ffffff', s: 1, k: 1, on: true, ...o }; if (list.length < n) list.push(e); return e; };
  p.flush = () => { let k = 0; for (const e of list) { if (!e.on || e.k <= 0.004) continue; const s = e.post ? e.post.s : 1; P[k * 3] = e.x * s + (e.post ? e.post.g.position.x : 0); P[k * 3 + 1] = e.y * s + (e.post ? e.post.g.position.y : 0); P[k * 3 + 2] = e.z * s + (e.post ? e.post.g.position.z : 0); _c.set(e.c); C[k * 3] = _c.r * e.k; C[k * 3 + 1] = _c.g * e.k; C[k * 3 + 2] = _c.b * e.k; S[k++] = e.s * s; } g.setDrawRange(0, k); for (const a of ['position', 'color', 'size']) g.attributes[a].needsUpdate = true; };
  return p;
}

const plane = (r, frag, u, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uTime: uniforms.uTime, ...u }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy/' + r.toFixed(3) + '; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `uniform float uTime; varying vec2 vU; float wr(float a){ return mod(a+3.14159265,6.2831853)-3.14159265; } ${frag}` })); m.raycast = () => {}; m.renderOrder = 3; m.u = m.material.uniforms; return m; };

/** the dial of the forge: a needle, a wide blue zone and its narrow orange heart, which sticks out of the ring */
export function dial(r = 1) {
  return plane(r * 1.12, `uniform float uA,uZ,uB,uO,uH,uF,uK,uD; void main(){ vec2 p=vU*1.12; float r=length(p), a=atan(p.x,p.y), w=fwidth(r)+0.002; float aw=w/max(r,0.2);
    float ring=smoothstep(0.76-w,0.76+w,r)*smoothstep(0.98+w,0.98-w,r); float d=abs(wr(a-uZ)), h=abs(wr(a-uZ-uO));
    float zone=smoothstep(uB+aw,uB-aw,d)*ring; float heart=smoothstep(uH+aw,uH-aw,h)*smoothstep(0.70-w,0.70+w,r)*smoothstep(1.06+w,1.06-w,r);
    float tick=smoothstep(0.02+aw,0.02-aw,abs(wr(a*12.0))/12.0)*smoothstep(0.90-w,0.90+w,r)*ring; float line=(smoothstep(w*1.6,0.0,abs(r-0.98))+smoothstep(w*1.6,0.0,abs(r-0.76)))*0.8;
    float da=wr(a-uA)*uD; float needle=smoothstep(0.026+w,0.026-w,abs(sin(da))*r)*step(0.0,cos(da))*smoothstep(0.40-w,0.40+w,r)*smoothstep(1.08+w,1.08-w,r); float tail=smoothstep(-1.1,0.0,da)*step(da,0.0)*ring;
    vec3 c=vec3(0.045,0.05,0.17); float al=ring*0.95; float rimz=smoothstep(uB-0.05-aw,uB-0.05+aw,d)*zone; c=mix(c,vec3(0.03,0.20,1.0),zone); c=mix(c,vec3(0.65,0.82,1.0),rimz); c=mix(c,vec3(1.0,0.36,0.03)*1.1,heart); al=max(al,max(zone,heart)); c+=vec3(1.0,0.72,0.36)*(tick*0.5+line*0.65); al=max(al,line*0.9); c+=vec3(0.7,0.85,1.0)*tail*tail*0.55; c=mix(c,vec3(1.0,0.96,0.86)*2.4,needle); al=max(al,needle); c+=mix(vec3(0.3,0.55,1.0),vec3(1.0,0.7,0.3),step(1.5,uF))*fract(uF)*ring*1.8; gl_FragColor=vec4(c,al*uK);${OUT}}`,
  { uA: { value: 0 }, uZ: { value: 0 }, uB: { value: 0.5 }, uO: { value: 0 }, uH: { value: 0.15 }, uF: { value: 0 }, uK: { value: 1 }, uD: { value: 1 } });
}

/** the seal being gathered: four arcs, one per group of Sentries; at three the whole ring turns to gold */
export function sealRing(r = 0.75, cols) {
  return plane(r * 1.15, `uniform vec4 uL; uniform vec4 uW; uniform float uG,uK; uniform vec3 uC[4]; void main(){ vec2 p=vU*1.15; float r=length(p), a=atan(p.x,p.y)+3.14159265, w=fwidth(r)+0.002; float q=a/1.5707963; int i=int(min(floor(q),3.0)); float f=fract(q); float L=i==0?uL.x:i==1?uL.y:i==2?uL.z:uL.w; float W=i==0?uW.x:i==1?uW.y:i==2?uW.z:uW.w; vec3 C=i==0?uC[0]:i==1?uC[1]:i==2?uC[2]:uC[3];
    float gap=smoothstep(0.04,0.055,min(f,1.0-f)); float ring=smoothstep(0.80-w,0.80+w,r)*smoothstep(1.0+w,1.0-w,r)*gap; float on=step(f,0.05+0.9*L)*step(0.001,L); vec3 c=mix(vec3(0.04,0.05,0.16),mix(C*C,vec3(1.0,0.10,0.07),W)*1.05,on); c=mix(c,vec3(1.0,0.76,0.26)*1.9,uG*(1.0-W)*on); float x=W*on*step(0.5,fract((p.x+p.y)*9.0)); c*=1.0-0.75*x;
    float halo=exp(-pow((r-0.9)*7.0,2.0))*uG*0.35; gl_FragColor=vec4(c+vec3(1.0,0.7,0.25)*halo,max(ring*0.96,halo)*uK);${OUT}}`,
  { uL: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector4() }, uG: { value: 0 }, uK: { value: 1 }, uC: { value: cols.map(c => new THREE.Color(c)) } });
}

/** the fuse around each dais: the arc of light shortens as patience runs out */
export function fuses(n, r0 = 1.37, r1 = 1.5) {
  const g = new THREE.RingGeometry(r0, r1, 72, 1).rotateX(-Math.PI / 2), st = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); st.setUsage(THREE.DynamicDrawUsage); g.setAttribute('st', st);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: uniforms.uTime }, vertexShader: 'attribute vec2 st; varying vec2 vS; varying vec3 vC,vP; void main(){ vS=st; vC=instanceColor; vP=position; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vS; varying vec3 vC,vP; void main(){ float a=abs(atan(vP.x,vP.z))/3.14159265; float on=smoothstep(vS.x+0.012,vS.x-0.012,a); float hurry=smoothstep(0.42,0.22,vS.x); vec3 c=mix(vC,vec3(1.0,0.26,0.18),hurry)*(0.95+0.45*hurry*sin(uTime*9.0)); c=mix(vec3(0.07,0.07,0.2),c,on); gl_FragColor=vec4(c,(0.35+0.6*on)*vS.y);${OUT}}` });
  const me = new THREE.InstancedMesh(g, m, n); me.frustumCulled = false; me.raycast = () => {}; me.renderOrder = 2; for (let i = 0; i < n; i++) me.setColorAt(i, _c.set('#fff'));
  me.put = (i, p, s, c, fuse, lit) => { me.setMatrixAt(i, _m.compose(p, _q.identity(), _s.setScalar(s))); me.setColorAt(i, _c.set(c)); st.setXY(i, fuse, lit); }; me.flush = () => { me.instanceMatrix.needsUpdate = me.instanceColor.needsUpdate = st.needsUpdate = true; }; return me;
}

/** a cone of light from the lamp of the hub to the front post */
export function ray(color = PAL.lamp) {
  const g = new THREE.CylinderGeometry(1, 0.12, 1, 20, 1, true).translate(0, 0.5, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: 0.4 }, uTime: uniforms.uTime }, vertexShader: 'varying float vY; varying vec3 vN,vV; void main(){ vY=uv.y; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.0); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: `uniform vec3 uC; uniform float uK,uTime; varying float vY; varying vec3 vN,vV; void main(){ float a=pow(abs(dot(vN,vV)),2.0)*(1.0-vY*0.75)*(0.9+0.1*sin(uTime*2.0-vY*9.0)); gl_FragColor=vec4(uC*a*uK,1.0);${OUT}}` })); m.raycast = () => {}; m.frustumCulled = false; m.renderOrder = 3; return m;
}
