import { THREE, PAL, glowTex, lum } from './kit.js';
/** Particle bursts, rings, beams and trails. One pooled Points object: cheap on phones. */
export class FX {
  constructor(scene) {
    this.scene = scene; const N = this.N = 1400; this.i = 0; this.items = [];
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.siz = new Float32Array(N); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.grav = new Float32Array(N); this.s0 = new Float32Array(N); this.drag = new Float32Array(N).fill(1);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glowTex() }, uS: { value: 600 } },
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uS; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(size*uS/max(-m.z,0.1),220.0); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC,t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts); this._c = new THREE.Color(); this._v = new THREE.Vector3();
  }
  /** emit one particle at a world position */
  emit(p, color, { v = [0, 0, 0], life = 1, size = 0.5, grav = 0, k = 1.6, drag = 1.2 } = {}) {
    const i = this.i; this.i = (i + 1) % this.N; this.pos.set([p.x, p.y, p.z], i * 3); this._c.set(color).multiplyScalar(k); this.col.set([this._c.r, this._c.g, this._c.b], i * 3); this.vel.set(v, i * 3); this.life[i] = this.max[i] = life; this.s0[i] = size; this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(p, color = PAL.sys, n = 40, { speed = 6, size = 0.55, life = 1.1, grav = -4, up = 2 } = {}) { for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = speed * (0.3 + Math.random() * 0.8); this.emit(p, color, { v: [Math.cos(a) * r * s, u * s + up, Math.sin(a) * r * s], life: life * (0.5 + Math.random() * 0.7), size: size * (0.4 + Math.random()), grav }); } }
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
    const { pos, vel, life, max, siz, s0, grav, drag, N } = this;
    for (let i = 0; i < N; i++) { if (life[i] <= 0) { if (siz[i]) siz[i] = 0; continue; } life[i] -= dt; const j = i * 3, f = Math.exp(-drag[i] * dt); vel[j] *= f; vel[j + 1] = vel[j + 1] * f + grav[i] * dt; vel[j + 2] *= f; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt; const k = Math.max(0, life[i] / max[i]); siz[i] = s0[i] * Math.min(1, k * 1.6); }
    for (const a of ['position', 'color', 'size']) this.geo.attributes[a].needsUpdate = true;
    this.items = this.items.filter(e => { e.t += dt; const k = Math.min(1, e.t / e.dur); e.step(k); if (k >= 1) { this.scene.remove(e.o); e.o.geometry?.dispose(); e.o.material?.dispose(); return false; } return true; });
  }
}
