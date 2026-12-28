// A small square of living water that follows the eye: height, speed and foam, computed by the graphics card. Boats, whales and stones stir it.
import * as THREE from 'three';

export class Ripples {
  constructor(renderer, n) {
    this.r = renderer; this.n = n; this.size = n * 0.42; this.at = new THREE.Vector2(); this.active = false; this.rest = 0; this.drops = [];
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.a = new THREE.WebGLRenderTarget(n, n, o); this.b = new THREE.WebGLRenderTarget(n, n, o);
    this.u = { t: { value: null }, uShift: { value: new THREE.Vector2() }, uPx: { value: 1 / n }, uDt: { value: 0.016 }, uSize: { value: this.size }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uT: { value: 0 } };
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }', fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 uShift; uniform float uPx, uDt, uSize, uT; uniform vec4 uA, uB, uD;
      float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p-a, d = b-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-6),0.0,1.0)); }
      void main(){ vec2 u = vUv+uShift; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) { gl_FragColor = vec4(0.0); return; }
        vec4 c = texture2D(t,u); float n = texture2D(t,u+vec2(0.0,uPx)).r, s = texture2D(t,u-vec2(0.0,uPx)).r, e = texture2D(t,u+vec2(uPx,0.0)).r, w = texture2D(t,u-vec2(uPx,0.0)).r;
        float lap = (n+s+e+w)*0.25-c.r, v = (c.g + lap*uDt*88.0)*exp(-uDt*0.75), h = (c.r + v*uDt)*exp(-uDt*0.22), f = c.b*exp(-uDt*0.55);
        vec2 p = (vUv-0.5)*uSize; // metres around the centre
        if (uA.z > 0.0) { float d = seg(p, uA.xy, uB.xy); vec2 dir = uB.xy-uA.xy; dir /= max(length(dir),1e-4); float side = abs(dot(p-uB.xy, vec2(-dir.y,dir.x))); h -= exp(-d*d*1.4)*uA.z*uDt*4.2; v += (exp(-pow(abs(d-1.25),2.0)*3.0)*0.9)*uA.z*uDt*9.0; f = max(f, uA.z*(exp(-d*d*0.9)*0.95 + exp(-pow(abs(side-1.1),2.0)*5.0)*exp(-d*0.5)*0.6)); }
        if (uD.w > 0.0) { float d = length(p-uD.xy)/uD.z; h -= exp(-d*d*2.0)*uD.w*0.9; f = max(f, exp(-d*d*0.8)*min(uD.w,1.0)); }
        vec2 ed = smoothstep(vec2(0.0), vec2(0.06), 0.5-abs(vUv-0.5)); float k = ed.x*ed.y; gl_FragColor = vec4(clamp(h,-1.5,1.5)*k, clamp(v,-9.0,9.0)*k, clamp(f,0.0,1.2)*k, 1.0); if (any(isnan(gl_FragColor))) gl_FragColor = vec4(0.0); }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.dir = new THREE.Vector3(); this.p0 = null; this.p1 = null; this.k = 0;
  }
  get texture() { return this.a.texture; }
  boat(x, z, yaw, k) { this.p1 = [x, z]; this.k = Math.min(1.2, k); }
  drop(x, z, r, k) { if (this.drops.length < 8) this.drops.push([x, z, r, k]); }
  step(dt, eye, camera, t) {
    const busy = this.p1 || this.drops.length; if (busy) this.rest = 7; else this.rest -= dt; const was = this.active; this.active = this.rest > 0; if (!this.active || dt <= 0) { this.p0 = null; return; } // still water costs nothing
    // the square is centred ahead of the eye and moves by whole cells
    camera.getWorldDirection(this.dir); this.dir.y = 0; this.dir.normalize(); const cell = this.size / this.n, D = this.size * 0.30, x = Math.round((eye.x + this.dir.x * D) / cell) * cell, z = Math.round((eye.z + this.dir.z * D) / cell) * cell;
    if (!was) this.at.set(x, z); const sx = (x - this.at.x) / this.size, sz = (z - this.at.y) / this.size; this.at.set(x, z); const u = this.u, r = this.r, old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const steps = dt > 0.034 ? 3 : dt > 0.02 ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      u.t.value = this.a.texture; u.uShift.value.set(i ? 0 : sx, i ? 0 : sz); u.uDt.value = Math.min(dt / steps, 0.03); u.uT.value = t; u.uA.value.z = 0; u.uD.value.w = 0; if (!was && !i) u.uShift.value.set(5, 5); // starts from calm water
      if (this.p1 && i === 0) { const a = this.p0 && Math.hypot(this.p1[0] - this.p0[0], this.p1[1] - this.p0[1]) < 14 ? this.p0 : this.p1; u.uA.value.set(a[0] - x, a[1] - z, this.k, 0); u.uB.value.set(this.p1[0] - x, this.p1[1] - z, 0, 0); }
      const d = this.drops.shift(); if (d) u.uD.value.set(d[0] - x, d[1] - z, d[2], d[3]);
      r.setRenderTarget(this.b); r.render(this.q, this.cam); [this.a, this.b] = [this.b, this.a];
    }
    this.p0 = this.p1; this.p1 = null; r.setRenderTarget(old); r.shadowMap.autoUpdate = au;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.m.dispose(); }
}
