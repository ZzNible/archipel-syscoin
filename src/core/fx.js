import { THREE, PAL, lum } from './kit.js';
/** Drawings a particle can use: one small atlas, one draw call for every particle of the game. */
export const KIND = { glow: 0, star: 1, bubble: 2, petal: 3, foam: 4, leaf: 5, streak: 6, paper: 7 };
function atlas() {
  const S = 64, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d');
  const at = (k, f) => { x.save(); x.beginPath(); x.rect((k % 4) * S, (k >> 2) * S, S, S); x.clip(); x.translate((k % 4) * S + S / 2, (k >> 2) * S + S / 2); f(); x.restore(); };
  const rad = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S); };
  at(0, () => rad(31, [[0, 1], [0.18, 0.55], [0.45, 0.14], [1, 0]]));
  at(1, () => { rad(20, [[0, 0.9], [0.4, 0.2], [1, 0]]); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4.2 : 29; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  at(2, () => { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 16, 3.6, 4.6); x.stroke(); rad(24, [[0, 0], [0.8, 0.06], [1, 0.12]]); });
  at(3, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 25); x.bezierCurveTo(-26, 10, -20, -24, -3, -23); x.lineTo(0, -17); x.lineTo(3, -23); x.bezierCurveTo(20, -24, 26, 10, 0, 25); x.fill(); });
  at(4, () => { for (const [a, b, r, o] of [[0, 0, 19, 0.8], [-10, 6, 12, 0.7], [11, 3, 12, 0.7], [3, -11, 11, 0.7], [-7, -9, 9, 0.6]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,255,255,${o})`); g.addColorStop(0.55, `rgba(255,255,255,${o * 0.55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); } });
  at(5, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-27, 0); x.quadraticCurveTo(-4, -20, 27, 0); x.quadraticCurveTo(-4, 20, -27, 0); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-24, 0); x.lineTo(24, 0); x.stroke(); });
  at(6, () => { const g = x.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 30, 3.6, 0, 0, 7); x.fill(); });
  at(7, () => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-15, -20, 30, 40, 4); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
/** Particle bursts, rings, beams and trails. One pooled Points object: cheap on phones. */
export class FX {
  constructor(scene) {
    this.scene = scene; const N = this.N = 1900; this.i = 0; this.items = []; this.density = 1;
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.siz = new Float32Array(N); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.grav = new Float32Array(N); this.s0 = new Float32Array(N); this.drag = new Float32Array(N).fill(1);
    this.look = new Float32Array(N * 3); /* drawing, angle, how much it adds light (1) or covers what is behind (0) */ this.spin = new Float32Array(N); this.grow = new Float32Array(N); this.fade = new Float32Array(N).fill(1);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 3)); g.setAttribute('fade', new THREE.BufferAttribute(this.fade, 1)); for (const a of Object.values(g.attributes)) a.setUsage(THREE.DynamicDrawUsage);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas() }, uS: { value: 600 } },
      vertexShader: 'attribute float size; attribute float fade; attribute vec3 color; attribute vec3 look; varying vec3 vC; varying vec4 vL; varying float vF; uniform float uS; void main(){ vC=color; vF=fade*smoothstep(0.6,4.0,-(modelViewMatrix*vec4(position,1.0)).z); vL=vec4(mod(look.x,4.0),floor(look.x/4.0),look.y,look.z); vec4 m=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(size*uS/max(-m.z,0.1),220.0); if(size<=0.0) m.z=10.0; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform sampler2D map; varying vec3 vC; varying vec4 vL; varying float vF; void main(){ vec2 p=gl_PointCoord-0.5; float s=sin(vL.z), c=cos(vL.z); p=vec2(c*p.x-s*p.y, s*p.x+c*p.y); if(max(abs(p.x),abs(p.y))>0.49) discard; vec2 uv=(vec2(vL.x,1.0-vL.y)+vec2(p.x+0.5,0.5-p.y))*vec2(0.25,0.5); vec4 t=texture2D(map,uv);
        gl_FragColor=vec4(vC*t.rgb,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n float a=t.a*vF; if(vL.y>0.5&&vL.x<0.5) a*=0.3+0.35*t.a; gl_FragColor=vec4(gl_FragColor.rgb*a, a*(1.0-vL.w)); }` });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts); this._c = new THREE.Color(); this._v = new THREE.Vector3();
  }
  /** emit one particle at a world position. kind: see KIND; add: 1 = light, 0 = matter (foam, leaves, paper) */
  emit(p, color, { v = [0, 0, 0], life = 1, size = 0.5, grav = 0, k = 1.6, drag = 1.2, kind = 0, add = 1, rot = 0, spin = 0, grow = 0 } = {}) {
    const i = this.i, j = i * 3; this.i = (i + 1) % this.N; this.pos[j] = p.x; this.pos[j + 1] = p.y; this.pos[j + 2] = p.z; this._c.set(color); this.col[j] = this._c.r * k; this.col[j + 1] = this._c.g * k; this.col[j + 2] = this._c.b * k; this.vel[j] = v[0]; this.vel[j + 1] = v[1]; this.vel[j + 2] = v[2];
    this.life[i] = this.max[i] = life; this.s0[i] = size; this.grav[i] = grav; this.drag[i] = drag; this.look[j] = typeof kind === 'string' ? KIND[kind] || 0 : kind; this.look[j + 1] = rot; this.look[j + 2] = add; this.spin[i] = spin; this.grow[i] = grow;
  }
  burst(p, color = PAL.sys, n = 40, { speed = 6, size = 0.55, life = 1.1, grav = -4, up = 2, kind = 0, add = 1, k = 1.6, spin = 0, drag = 1.2 } = {}) { n = Math.max(1, Math.round(n * this.density)); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = speed * (0.3 + Math.random() * 0.8); this.emit(p, Array.isArray(color) ? color[i % color.length] : color, { v: [Math.cos(a) * r * s, u * s + up, Math.sin(a) * r * s], life: life * (0.5 + Math.random() * 0.7), size: size * (0.4 + Math.random()), grav, kind, add, k, drag, rot: Math.random() * 6.28, spin: spin * (Math.random() - 0.5) * 2 }); } }
  /** small papers for a victory at sea, in the three colours of the game: white, blue, mint */
  confetti(p, n = 70, { speed = 11, colors = ['#ffffff', '#bfe0ff', '#9af0d2'] } = {}) { this.burst(p, colors, n, { speed, life: 2.8, grav: -4.2, up: 5, kind: KIND.paper, add: 0, k: 1, size: 0.24, spin: 7, drag: 1.7 }); }
  _temp(o, dur, step) { this.scene.add(o); this.items.push({ o, t: 0, dur, step }); step(0); return o; }
  /** expanding ring, horizontal by default */
  ring(p, color = PAL.sys, { size = 8, r = size, dur = 0.9, normal = [0, 1, 0], width = 0.12 } = {}) {
    const m = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 72), new THREE.MeshBasicMaterial({ color: lum(color, 1.8), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal).normalize());
    return this._temp(m, dur, k => { m.scale.setScalar(0.2 + r * (1 - Math.pow(1 - k, 3))); m.material.opacity = 1 - k; });
  }
  /** a beam between two world points that fades out */
  beam(a, b, color = PAL.sys, { r = 0.12, life = 0.8, dur = life, arc = 0 } = {}) {
    const mid = a.clone().lerp(b, 0.5); mid.y += arc; const cv = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone()), m = new THREE.Mesh(new THREE.TubeGeometry(cv, arc ? 28 : 1, r, 6), new THREE.MeshBasicMaterial({ color: lum(color, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const n = m.geometry.index.count; return this._temp(m, dur, k => { m.geometry.setDrawRange(0, Math.floor(n * Math.min(1, k * 3) / 6) * 6); m.material.opacity = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6; });
  }
  update(dt) {
    const { pos, vel, life, max, siz, s0, grav, drag, look, spin, grow, fade, N } = this;
    for (let i = 0; i < N; i++) { if (life[i] <= 0) { if (siz[i]) siz[i] = 0; continue; } life[i] -= dt; const j = i * 3, f = Math.exp(-drag[i] * dt); vel[j] *= f; vel[j + 1] = vel[j + 1] * f + grav[i] * dt; vel[j + 2] *= f; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt; const k = Math.max(0, life[i] / max[i]), cover = look[j + 2] < 0.5; siz[i] = s0[i] * (1 + grow[i] * (1 - k)) * (cover ? Math.min(1, (1 - k) * 9 + 0.25) : Math.min(1, k * 1.6)); fade[i] = cover ? Math.min(1, k * 2.4) : 1; if (spin[i]) look[j + 1] += spin[i] * dt; }
    for (const a of ['position', 'color', 'size', 'look', 'fade']) this.geo.attributes[a].needsUpdate = true;
    this.items = this.items.filter(e => { e.t += dt; const k = Math.min(1, e.t / e.dur); e.step(k); if (k >= 1) { this.scene.remove(e.o); e.o.geometry?.dispose(); e.o.material?.dispose(); return false; } return true; });
  }
}
/** A ribbon of light left behind by a moving point (wing tips, tail). Always faces the camera. */
export class Ribbon {
  constructor(scene, color = PAL.lamp, { n = 44, width = 0.16, k = 1.5 } = {}) {
    this.n = n; this.w = width; this.k = k; this.p = Array.from({ length: n }, () => ({ v: new THREE.Vector3(), a: 0 })); this.arr = new Float32Array(n * 6); this.al = new Float32Array(n * 2); this.live = 0; const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(this.arr, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); g.setAttribute('side', new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => i % 2 ? -1 : 1), 1));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: lum(color, k) } }, vertexShader: 'attribute float al,side; varying float vA,vS; void main(){ vec4 m=modelViewMatrix*vec4(position,1.0); vS=side; vA=al*smoothstep(3.0,14.0,-m.z); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 c; varying float vA,vS; void main(){ float e=max(0.0,1.0-vS*vS); gl_FragColor=vec4(c,vA*e*e);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m); this._d = new THREE.Vector3(); this._s = new THREE.Vector3(); this._e = new THREE.Vector3();
  }
  color(c) { this.m.material.uniforms.c.value.copy(lum(c, this.k)); }
  clear() { this.p.forEach(q => { q.a = 0; q.old = true; }); this.first = true; this.m.visible = false; }
  /** head: world position of the emitter; a: 0..1 strength now; eye: camera position */
  push(head, a, eye, dt) {
    const P = this.p; if (this.first !== false) { P.forEach(q => { q.v.copy(head); q.a = 0; }); this.first = false; } this.acc = (this.acc || 0) + dt; const step = 1 / 45; if (this.acc >= step) { this.acc %= step; const last = P.pop(); last.v.copy(head); last.a = a; P.unshift(last); } P[0].v.copy(head); P[0].a = a;
    let any = 0; const { n, arr, al, w, _d: d, _s: s, _e: e } = this; for (let i = 0; i < n; i++) { const A = P[Math.max(0, i - 1)].v, B = P[Math.min(n - 1, i + 1)].v, q = P[i], k = 1 - i / (n - 1); d.subVectors(A, B); e.subVectors(eye, q.v); s.crossVectors(d, e); const L = s.length(); if (L > 1e-5) s.multiplyScalar(w * (0.25 + 0.75 * k) * Math.min(1, e.length() / 11) / L); else s.set(0, 0, 0); const j = i * 6; arr[j] = q.v.x + s.x; arr[j + 1] = q.v.y + s.y; arr[j + 2] = q.v.z + s.z; arr[j + 3] = q.v.x - s.x; arr[j + 4] = q.v.y - s.y; arr[j + 5] = q.v.z - s.z; const o = q.a * k * k; al[i * 2] = al[i * 2 + 1] = o; if (o > any) any = o; }
    this.m.visible = any > 0.01; if (this.m.visible) { this.m.geometry.attributes.position.needsUpdate = true; this.m.geometry.attributes.al.needsUpdate = true; }
  }
}
/** two curtains of water thrown up on each side of a hull that touches the sea: one draw call, all the shape is in the shader */
export class Spray {
  constructor(scene, n = 26) {
    this.n = n; const g = new THREE.BufferGeometry(), at = [], idx = [], rows = 4; for (const e of [-1, 1]) for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) at.push(i, e, r / (rows - 1)); const q = (s, i, r) => (s * n + i) * rows + r; for (let s = 0; s < 2; s++) for (let i = 0; i < n - 1; i++) for (let r = 0; r < rows - 1; r++) idx.push(q(s, i, r), q(s, i + 1, r), q(s, i, r + 1), q(s, i + 1, r), q(s, i + 1, r + 1), q(s, i, r + 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
    this.P = Array.from({ length: n }, () => new THREE.Vector4()); this.Q = Array.from({ length: n }, () => new THREE.Vector4(9, 0, 0, 0)); this.d = 0; this.last = null; this.acc = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { P: { value: this.P }, Q: { value: this.Q }, D: { value: 0 }, tint: { value: new THREE.Color('#dff0ff') }, warm: { value: new THREE.Color('#ffe3c4') } }, defines: { N: n }, vertexShader: `uniform vec4 P[N]; uniform vec4 Q[N]; uniform float D; varying vec3 vU; varying float vA, vN;
void main(){ int i=int(position.x+0.5); float e=position.y, v=position.z; vec4 p=P[i], q=Q[i]; float age=q.x, s=q.y; float h=max(0.0, s*(6.4*age-8.6*age*age)); float o=0.55+age*(2.2+3.4*v)*(0.5+0.5*s); vec3 w=vec3(p.x+p.z*e*o, 0.12+q.w+h*v*(1.0-0.18*v), p.y+p.w*e*o); vU=vec3(q.z, v, age); float back=D-q.z; if(back<0.0) back+=900.0; vA=smoothstep(0.0,0.35,s)*smoothstep(0.86,0.3,age)*smoothstep(0.0,0.05,age)*smoothstep(15.0,6.0,back); vec4 m=viewMatrix*vec4(w,1.0); vN=smoothstep(3.0,8.5,-m.z); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform vec3 tint, warm; varying vec3 vU; varying float vA, vN; float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ float v=vU.y, a=vU.z; float n=ns(vec2(vU.x*2.1+v*1.2, v*3.0-a*4.0))*0.44+ns(vec2(vU.x*6.5+v*3.0, v*8.0-a*9.0))*0.34+ns(vec2(vU.x*19.0, v*17.0-a*12.0))*0.22; float cut=0.27+0.40*v+0.30*a+0.35*smoothstep(0.16,0.0,v); float k=smoothstep(cut-0.05,cut+0.2,n+0.06); float drops=smoothstep(0.8,0.9,ns(vec2(vU.x*15.0,v*14.0-a*9.0)))*smoothstep(1.0,0.5,v)*smoothstep(0.1,0.4,v); float al=clamp(k*0.58*(1.0-0.5*v)+drops*0.6,0.0,0.78)*vA*vN; if(al<0.004) discard; gl_FragColor=vec4(mix(tint,warm,clamp(v*0.7+k*0.2,0.0,1.0))*(0.62+0.34*n+0.12*v),al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.visible = false; scene.add(this.m);
  }
  clear() { this.Q.forEach(q => q.set(9, 0, 0, 0)); this.m.visible = false; this.last = null; }
  /** x, z: hull on the water; yaw: heading; s: 0..1.4 how hard it cuts; y: height of the water there */
  push(x, z, yaw, s, y, dt) {
    const { P, Q } = this; let any = 0; for (const q of Q) { q.x += dt; if (q.x < 0.86 && q.y > 0.01) any = 1; } if (!any && s <= 0.01) { this.m.visible = false; this.last = null; return; }
    if (this.last) this.d += Math.hypot(x - this.last[0], z - this.last[1]); this.last = [x, z]; this.d %= 900; this.m.material.uniforms.D.value = this.d; this.acc += dt; if (this.acc >= 1 / 30) { this.acc %= 1 / 30; P.unshift(P.pop()); Q.unshift(Q.pop()); } P[0].set(x, z, Math.cos(yaw), -Math.sin(yaw)); Q[0].set(0, s, this.d, y); this.m.visible = true;
  }
}
