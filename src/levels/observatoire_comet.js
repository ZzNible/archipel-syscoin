// An original comet: icy green-white head, straight blue gas tail, wide golden dust tail that curves away, and drifting sparks.
import { THREE, rng } from '../core/kit.js';
import { uniforms } from '../core/env.js';

const DIST = 1500, LEN = 1150;
const NOISE = 'float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return vn(p)*0.55+vn(p*2.1+7.3)*0.3+vn(p*4.3+1.7)*0.15; }';
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...o, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, ...o.uniforms } });

/** tail: a fan of rays leaving the head along +x, bent by `bend` */
function tail({ len, w0, w1, bend, cA, cB, k, rays, fall, flow, in0 = 0.02 }) {
  const g = new THREE.PlaneGeometry(1, 2, 60, 10).translate(0.5, 0, 0);
  return new THREE.Mesh(g, mat({
    uniforms: { cA: { value: new THREE.Color(cA) }, cB: { value: new THREE.Color(cB) } },
    vertexShader: `varying vec2 vU; uniform float uTime; void main(){ vU=vec2(position.x,position.y); float u=position.x; float w=mix(${w0.toFixed(1)},${w1.toFixed(1)},pow(u,0.8)); vec3 p=vec3(u*${len.toFixed(1)}, position.y*w + ${bend.toFixed(1)}*u*u + sin(u*5.0-uTime*0.35)*6.0*u, 0.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform vec3 cA,cB; uniform float uTime,uK; varying vec2 vU; ${NOISE}
      void main(){ float u=vU.x,v=vU.y; float edge=pow(max(0.0,1.0-v*v),1.6);
        float r=fb(vec2(v*${rays.toFixed(1)}+sin(u*3.0)*0.25, u*1.6-uTime*${flow.toFixed(3)})); float f=fb(vec2(v*${(rays * 2.7).toFixed(1)}+9.0, u*5.0-uTime*${(flow * 2.2).toFixed(3)}));
        float s=smoothstep(0.22,0.85,r)*(0.55+0.75*f); float along=pow(max(1.0-u,0.0),${fall.toFixed(2)})*smoothstep(0.0,${in0.toFixed(3)},u); float near=exp(-u*9.0);
        vec3 c=mix(cA,cB,smoothstep(0.0,0.75,u)); float a=edge*along*(0.18+s*0.95)+near*edge*0.16; gl_FragColor=vec4(c*${k.toFixed(2)}, clamp(a*uK,0.0,1.0));${OUT}`,
  }));
}

export function makeComet(app) {
  const g = new THREE.Group(), all = [];
  const dust = tail({ len: LEN * 0.86, w0: 14, w1: 225, bend: -345, cA: '#ffc46a', cB: '#ff7d4a', k: 0.8, rays: 5.5, fall: 1.2, flow: 0.05, in0: 0.13 });
  const mist = tail({ len: LEN * 0.6, w0: 20, w1: 150, bend: -110, cA: '#a8f0dc', cB: '#b48cff', k: 0.24, rays: 3.2, fall: 1.7, flow: 0.04, in0: 0.1 });
  const gas = tail({ len: LEN, w0: 9, w1: 74, bend: 70, cA: '#7cc8ff', cB: '#3f7dff', k: 0.95, rays: 7, fall: 1.15, flow: 0.16 });
  // head: nucleus, coma with shells and jets
  const head = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), mat({
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xy/210.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uTime,uK; varying vec2 vU; ${NOISE}
      void main(){ vec2 p=vU; float d=length(p); float back=smoothstep(-0.6,1.0,p.x/max(d,1e-3)); float dd=d*(1.0-0.34*back*smoothstep(0.02,0.5,d)); float a=atan(p.y,p.x);
        float core=exp(-d*d*3400.0)*2.6+exp(-d*58.0)*1.0; float coma=exp(-dd*9.5); float wide=exp(-dd*4.6)*0.34;
        float j=fb(vec2(a*2.6+sin(uTime*0.05)*0.4+d*3.5, d*11.0-uTime*0.22)); float shells=0.5+0.5*sin(d*86.0-uTime*0.9+a*1.2); float det=(0.55+0.75*smoothstep(0.35,0.8,j))*(0.86+0.14*shells);
        vec3 c=vec3(1.0,0.98,0.92)*core+mix(vec3(0.34,0.98,0.80),vec3(0.95,0.98,0.80),exp(-d*24.0))*coma*det*0.86+vec3(0.30,0.72,0.95)*wide;
        float o=1.0-smoothstep(0.7,1.0,d); gl_FragColor=vec4(c*o*uK,1.0);${OUT}`,
  }));
  // sparks carried away along both tails
  const N = 620, R = rng(5), q = new Float32Array(N * 3), z = new Float32Array(N * 3); for (let i = 0; i < N; i++) { q.set([R(), (R() + R() + R()) / 1.5 - 1, R()], i * 3); z.set([0.6 + Math.pow(R(), 5) * 3.4, R() * 6.28, R()], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(q, 3)); sg.setAttribute('a', new THREE.BufferAttribute(z, 3));
  const sparks = new THREE.Points(sg, mat({ uniforms: { uPR: app?.sky?.userData.stars.material.uniforms.uPR || { value: 1 }, uZoom: { value: 1 } },
    vertexShader: `attribute vec3 a; varying float vA; varying float vG; uniform float uTime,uPR,uZoom; void main(){ float u=fract(position.x+uTime*(0.006+0.012*a.z)); float g=step(0.42,position.z); vG=g; float w=mix(7.0,g>0.5?200.0:60.0,pow(u,0.8)); float bend=g>0.5?-345.0:70.0; vec3 p=vec3(u*${(LEN * 0.92).toFixed(1)}, position.y*w+bend*u*u, 0.0);
      vA=pow(max(1.0-u,0.0),1.2)*smoothstep(0.0,0.03,u)*(0.55+0.45*sin(uTime*(1.0+a.z*3.0)+a.y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); gl_PointSize=a.x*uPR*1.7*uZoom; }`,
    fragmentShader: `varying float vA; varying float vG; uniform float uK; void main(){ float d=length(gl_PointCoord-0.5); float s=smoothstep(0.5,0.0,d); gl_FragColor=vec4(mix(vec3(0.7,0.88,1.0),vec3(1.0,0.86,0.6),vG)*1.9, s*s*vA*uK);${OUT}` }));
  for (const o of [mist, dust, gas, sparks, head]) { o.frustumCulled = false; o.renderOrder = 1; o.raycast = () => {}; g.add(o); all.push(o.material); }
  // a denser star field, only shown through the eyepiece
  const FN = 420, fp = new Float32Array(FN * 3), fa = new Float32Array(FN * 3); for (let i = 0; i < FN; i++) { const r = Math.sqrt(R()) * 520, a = R() * 6.283; fp.set([Math.cos(a) * r, Math.sin(a) * r, -60], i * 3); fa.set([1.1 + Math.pow(R(), 6) * 5, R() * 6.28, R()], i * 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('a', new THREE.BufferAttribute(fa, 3)); const field = new THREE.Points(fg, mat({ uniforms: { uPR: sparks.material.uniforms.uPR }, vertexShader: 'attribute vec3 a; varying float vA; varying float vG; uniform float uTime,uPR; void main(){ vG=a.z; vA=0.55+0.45*sin(uTime*(0.6+a.z*1.6)+a.y); vec3 p=position; p.x+=uTime*0.7; p.x=mod(p.x+520.0,1040.0)-520.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); gl_PointSize=a.x*uPR*1.5; }', fragmentShader: `varying float vA; varying float vG; uniform float uK; void main(){ float d=length(gl_PointCoord-0.5); float s=smoothstep(0.5,0.0,d); gl_FragColor=vec4(mix(vec3(0.78,0.88,1.0),vec3(1.0,0.86,0.66),step(0.72,vG))*1.8, s*s*vA*uK);${OUT}` })); field.frustumCulled = false; field.raycast = () => {}; field.visible = false; g.add(field); all.push(field.material);
  g.visible = false;
  const parent = new THREE.Quaternion(), d = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Matrix4();
  /** az: from the back of the stage (-z), + to the right; el: height; ang: direction of the tail on the sky (0 = right, PI/2 = up); k: strength; s: size */
  const state = { az: -0.5, el: 0.5, ang: 2.2, k: 0, s: 1, flip: 1, free: true };
  const dirOf = (az, el, out) => out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  return {
    group: g, state, sparks, field, dirOf,
    /** direction of the tail on the sky, in stage coordinates */
    tailDir() { const z = dirOf(state.az, state.el, new THREE.Vector3()).negate(), r = new THREE.Vector3().crossVectors(up, z).normalize(), u = new THREE.Vector3().crossVectors(z, r); return r.multiplyScalar(Math.cos(state.ang)).addScaledVector(u, Math.sin(state.ang)); },
    /** direction of the head in stage coordinates */
    dir: () => dirOf(state.az, state.el, new THREE.Vector3()),
    update() {
      g.visible = state.k > 0.004; if (!g.visible || !app) return; for (const x of all) x.uniforms.uK.value = state.k;
      const P = g.parent; P.updateWorldMatrix(true, false); inv.copy(P.matrixWorld).invert(); dirOf(state.az, state.el, d); w.copy(app.camera.position).applyMatrix4(inv); g.position.copy(w).addScaledVector(d, DIST);
      // local frame: z looks at the player, x is the direction of the tail on the sky
      const z = d.clone().negate(), right = X.crossVectors(up, z).normalize().clone(), u2 = Y.crossVectors(z, right).clone(), ca = Math.cos(state.ang), sa = Math.sin(state.ang); X.copy(right).multiplyScalar(ca).addScaledVector(u2, sa); Y.crossVectors(z, X).multiplyScalar(state.flip); m.makeBasis(X, Y, z); g.quaternion.setFromRotationMatrix(state.flip < 0 ? m.makeBasis(X, Y.negate(), z) : m); g.scale.set(state.s, state.s * state.flip, state.s); void parent;
    },
  };
}
