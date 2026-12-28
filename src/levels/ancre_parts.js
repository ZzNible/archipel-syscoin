// What only this island needs: an iron anchor on its chain, still water in a rim of granite, the clip of enamel and steel that marks the landmark, and the light a Sentry throws on what it looks at.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, G, Builder, xf, matFlat } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { current } from '../core/quality.js';
import { MINT, once, C, V, Thread, rnd } from '../core/stage_base.js';
import { anchorBody, stock, linkGeo, oldIron, pool } from './set_ancre.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), fine = () => current().veg >= 1 ? 2 : current().veg >= 0.5 ? 1 : 0;

// ---------- the anchor: the same iron as the great one of the quay, blackened, its edges bright where hands took it. Its origin is its middle, `size` = its height ----------
export class Anchor extends THREE.Group {
  constructor(size = 1) {
    super(); this.size = size; this.r = size * 0.5; const arm = this.arm = new THREE.Group(), q = fine();
    const geo = once('an-body', () => { const b = new Builder(7), iron = oldIron(1, { paint: -0.55, dark: 0.42 }); b.add(anchorBody(), iron, null, 'iron'); stock(b, 1, new THREE.Matrix4(), iron, 'x'); b.add(new THREE.TorusGeometry(0.086, 0.0165, [8, 10, 14][q], [24, 36, 52][q]), iron, xf(0, -0.05, 0, 0, 0.12), 'iron'); return b.build().userData.lit.geometry; }), body = new THREE.Mesh(geo, matFlat()); body.castShadow = body.receiveShadow = true; arm.add(body);
    arm.scale.setScalar(size); arm.position.y = size / 2; this.add(arm); this.push = 0; this.t = 0;
  }
  /** a push makes it swing from its ring */
  swing(v = 1) { this.push = Math.max(this.push, v); this.t = 0; return this; }
  tick(dt, calm = 1) { this.t += dt; this.push = Math.max(0, this.push - dt * 0.9 * (0.3 + this.push)); this.arm.rotation.z = Math.sin(this.t * 5.2) * 0.42 * this.push + Math.sin(this.t * 1.5) * 0.045 * calm; this.arm.rotation.y = Math.sin(this.t * 0.8) * 0.16 * calm; }
  /** where its line is tied, in the space of its parent */
  eye(out = new THREE.Vector3()) { return out.set(0, this.size * 0.5, 0).applyQuaternion(this.quaternion).multiplyScalar(this.scale.x).add(this.position); }
}

/** forged steel with an enamel in its groove: hammer marks, dark hollows */
const FORGE = 'float a_ = texture2D(tNoise, vOP.xy*0.9 + vOP.z*0.7).r, b_ = texture2D(tNoise, vOP.yz*1.1 + vOP.x*0.8 + 0.3).r, h_ = clamp((a_*0.6 + b_*0.4 - 0.28)*2.2, 0.0, 1.0); sysN = normalize(sysN + (vec3(a_, b_, texture2D(tNoise, vOP.zx*1.3 + 0.7).r) - 0.5)*0.30); diffuseColor.rgb *= mix(0.46, 1.16, h_); roughnessFactor = mix(0.60, 0.30, h_); metalnessFactor = mix(0.55, 0.92, h_);';
const steel = () => once('an-steel', () => patch(new THREE.MeshStandardMaterial({ color: '#9ba0a6', metalness: 0.9, roughness: 0.38 }), { rim: 0.10, key: 'an-steel', surf: FORGE }));

/** the chain between our block and the anchor. a() and b() give its two ends ; sag = how loose it is. Only iron: a light runs through it when something is said (pulse) */
export class Line extends Thread {
  constructor(a, b, width = 0.05) {
    super([[0, 0, 0], [0.5, 0, 0], [1, 0, 0]], { color: '#3f8dff', width: width * 0.62 }); this.a = a; this.b = b; this.sag = 0; this.h = width * 1.75; const n = this.max = 64, L = this.links = new THREE.InstancedMesh(linkGeo(0.1, 0.043, 0.0165), steel(), n); L.castShadow = true; L.frustumCulled = false; L.raycast = () => {}; L.renderOrder = 1; for (let i = 0; i < n; i++) L.setColorAt(i, C('#ffffff')); this.add(L); this.o = new THREE.Object3D(); this.tone = C('#3f8dff');
  }
  color(c) { this.tone?.set(c); return super.color(c); }
  k(v) { this.on = v; this.visible = v > 0.004; return this; }
  tick() {
    this.u.uK.value = this.u.uPulse.value >= 0 ? 0.55 * Math.sin(Math.PI * Math.min(1, this.u.uPulse.value)) : 0;
    const p = this.a(), q = this.b(), m = p.clone().lerp(q, 0.5), d = Math.abs(q.x - p.x); m.y -= this.sag * d; this.set([p, m, q]); const L = this.links, o = this.o, u = this.u, len = u.uLen.value, s = this.h / 0.1, n = Math.min(this.max, Math.max(1, Math.round(len / (this.h * 1.55)))), P = this._q || this.pts, Y = this._y ||= new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), r = this._r ||= new THREE.Quaternion(), c = this._c2 ||= C('#ffffff'), W = this._w ||= C('#ffffff');
    // the links follow the same way as the light: from the anchor back to the block, so that they never slide on their ring
    const at = (k, v) => { const x = clamp(k) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); return v.lerpVectors(P[i], P[i + 1], x - i); }; L.count = n; for (let i = 0; i < n; i++) { const k = 1 - (i + 0.5) / n, tail = u.uTail.value > 0 ? clamp(k / u.uTail.value * 1.5) : 1, z = s * tail * clamp((this.on ?? 1) * 2.5); at(k, o.position); at(k + 0.4 / n, t); t.sub(at(k - 0.4 / n, new THREE.Vector3())).normalize(); if (!(t.lengthSq() > 0.5)) t.copy(Y); o.quaternion.setFromUnitVectors(Y, t).multiply(r.setFromAxisAngle(Y, (i % 2) * Math.PI / 2 + 0.35)); o.scale.set(z, z * clamp(len / n / (this.h * 1.55), 0.7, 1.4), z); if (z < 0.02) o.scale.setScalar(0.0001); o.updateMatrix(); L.setMatrixAt(i, o.matrix); const g = u.uPulse.value >= 0 ? Math.exp(-(((k - u.uPulse.value) * 7) ** 2)) : 0; L.setColorAt(i, c.copy(W).lerp(this.tone, g * 0.8).multiplyScalar(1 + g * 1.6)); } L.instanceMatrix.needsUpdate = L.instanceColor.needsUpdate = true;
  }
  dispose() { this.links.dispose(); super.dispose(); }
}

// ---------- still water in a rim of old granite, round or long: worn stones side by side, dark where they are wet ----------
export function water(r, len = 0) {
  const g = new THREE.Group(), b = new Builder(11), q = fine(), way = (S, R) => { S.moveTo(-len / 2, -R); S.lineTo(len / 2, -R); S.absarc(len / 2, 0, R, -Math.PI / 2, Math.PI / 2, false); S.lineTo(-len / 2, R); S.absarc(-len / 2, 0, R, Math.PI / 2, Math.PI * 1.5, false); return S; }, w = 0.21, R = r + w / 2, L = 2 * len + Math.PI * 2 * R, n = Math.round(L / 0.33), t = Object.assign(new THREE.Color(), { pure: true }), wet = C('#3f3d38'), pale = [C('#8b867d'), C('#7c7870'), C('#958f82')];
  for (let i = 0; i < n; i++) { let u = (i + 0.5 + (rnd(i + 3) - 0.5) * 0.12) / n * L, x, z, a; const half = Math.PI * R; if (u < len) { x = -len / 2 + u; z = -R; a = 0; } else if ((u -= len) < half) { const e = -Math.PI / 2 + u / R; x = len / 2 + Math.cos(e) * R; z = Math.sin(e) * R; a = -e - Math.PI / 2; } else if ((u -= half) < len) { x = len / 2 - u; z = R; a = Math.PI; } else { u -= len; const e = Math.PI / 2 + u / R; x = -len / 2 + Math.cos(e) * R; z = Math.sin(e) * R; a = -e - Math.PI / 2; }
    const h = 0.12 + rnd(i + 9) * 0.022, G0 = G.rbox(L / n - 0.012, h, w + rnd(i + 5) * 0.035, 0.024, [1, 2, 3][q]), P = G0.attributes.position; if (Math.abs(x) > len / 2 - 1e-6 || !len) for (let j = 0; j < P.count; j++) P.setX(j, P.getX(j) * (1 - P.getZ(j) / R)); // stones of a round rim are cut like the slices of a cake
    const col = pale[Math.floor(rnd(i + 1) * 3)], cx = x, cz = z; b.add(G0, (px, y, pz) => { const d = Math.max(0, Math.abs(px) - len / 2), e = Math.hypot(px === 0 ? 0 : d, pz) - r; return t.copy(wet).lerp(col, clamp((e + 0.02 + (rnd(i + 2) - 0.5) * 0.05) * 9)); }, xf(cx, h / 2 - 0.012, cz, (rnd(i + 7) - 0.5) * 0.05, a, (rnd(i + 8) - 0.5) * 0.04), 'stone'); }
  g.add(b.build()); const m = pool(r + 0.05); if (len) m.geometry = new THREE.ShapeGeometry(way(new THREE.Shape(), r + 0.05), 40).rotateX(-Math.PI / 2); m.position.y = 0.045; m.receiveShadow = true; g.add(m); return g;
}

// ---------- the clip: a bracket of steel with jade enamel in its groove. It holds a block by one side and marks the landmark that the Sentries have checked ----------
/** a bar with a square section along a way, its groove in front. half: half its width */
const channel = (pts, half, deep) => { const n = pts.length, P = [], I = [], S = [[-half, -deep], [half, -deep], [half * 1.02, deep * 0.55], [half * 0.86, deep], [half * 0.74, deep * 0.62], [-half * 0.74, deep * 0.62], [-half * 0.86, deep], [-half * 1.02, deep * 0.55]], m = S.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (const [x, z] of S) P.push(p[0] + nx * x, p[1] + ny * x, z); }); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } for (const e of [0, n - 1]) for (let j = 1; j < m - 1; j++) e ? I.push(e * m, e * m + j, e * m + j + 1) : I.push(0, j + 1, j); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
export class Clip extends THREE.Group {
  /** h = side of the block it holds ; turn = 0: on its right, -1: from below */
  constructor(h = 1, turn = 0) {
    super(); this.h = h; const k = 0.585, r = 0.13, q = fine(), way = () => { const L = [[0.24, k]], n = [5, 9, 14][q]; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * (1 - i / n); L.push([k - r + Math.cos(a) * r, k - r + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 * i / n; L.push([k - r + Math.cos(a) * r, r - k + Math.sin(a) * r]); } L.push([0.24, -k]); return L; };
    const m = this.m = patch(new THREE.MeshStandardMaterial({ color: '#0f9a6d', emissive: MINT, emissiveIntensity: 0.42, roughness: 0.16 }), { rim: 0.1, key: 'an-jade', surf: 'float n_ = texture2D(tNoise, vOP.xy*1.7).r, c_ = texture2D(tNoise, vOP.xy*6.0 + 0.4).g; diffuseColor.rgb *= 0.55 + 1.0*n_ + 0.25*c_; totalEmissiveRadiance *= 0.55 + 0.9*n_;' }), arm = this.arm = new THREE.Group(), put = (n, g, mat) => { const e = new THREE.Mesh(once('an-' + n + q, g), mat); e.castShadow = true; arm.add(e); return e; };
    // the frame, its two jaws with their screws, the hinge plate of the clasp
    put('clip', () => mergeGeometries([channel(way(), 0.041, 0.034), ...[-1, 1].flatMap(s => [G.rbox(0.095, 0.115, 0.115, 0.020, 2).translate(0.235, s * k, 0), new THREE.CylinderGeometry(0.020, 0.020, 0.012, 16).rotateX(Math.PI / 2).translate(0.235, s * k, 0.060), G.rbox(0.05, 0.05, 0.125, 0.012, 2).translate(0.222, s * (k - 0.062), 0)])].map(g => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (n !== 'position' && n !== 'normal') f.deleteAttribute(n); return f; })), steel());
    put('enamel', () => { const L = way(), P = [], I = [], w = 0.0300; L.forEach((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (const [x, z] of [[-w, 0.0245], [-w * 0.5, 0.0310], [0, 0.033], [w * 0.5, 0.0310], [w, 0.0245]]) P.push(p[0] + nx * x, p[1] + ny * x, z); if (i) for (let j = 0; j < 4; j++) { const c = (i - 1) * 5 + j, d = i * 5 + j; I.push(c, c + 1, d, c + 1, d + 1, d); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }, m).castShadow = false;
    const c = this.clasp = put('clasp', () => mergeGeometries([G.rbox(0.120, 0.30, 0.105, 0.030, 4), new THREE.TorusGeometry(0.046, 0.0095, 10, 32).translate(0, 0, 0.055), ...[-0.115, 0.115].map(y => new THREE.CylinderGeometry(0.013, 0.013, 0.012, 14).rotateX(Math.PI / 2).translate(0, y, 0.054))].map(g => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (n !== 'position' && n !== 'normal') f.deleteAttribute(n); return f; })), steel()); c.position.set(k, 0, 0.01); const d = put('clipdot', () => new THREE.SphereGeometry(0.042, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55), m); d.position.set(k, 0, 0.062);
    arm.scale.setScalar(h); arm.rotation.z = turn * Math.PI / 2; arm.position.z = h * 0.46; this.add(arm); this.out = V([turn ? 0 : 1, turn ? -1 : 0, 0]); this.open = 0; this.at = new THREE.Vector3();
  }
  /** a = the middle of the block it holds ; open 0..1 = how far it stands back */
  tick() { this.position.copy(this.at).addScaledVector(this.out, this.open * this.h * 0.34); }
  glow(k) { this.m.emissiveIntensity = 0.42 + k * 0.9; return this; } dispose() { this.m.dispose(); }
}

// ---------- the light of a lantern on what it looks at: a soft fan that widens and fades ----------
export class Gleam extends THREE.Mesh {
  constructor(color = '#fff3d2') {
    const u = { uTime: uniforms.uTime, tNoise: uniforms.tNoise, uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3(1, 0, 0) }, uW: { value: new THREE.Vector2(0.1, 0.5) }, uCol: { value: C(color) }, uK: { value: 0 } };
    super(once('an-fan', () => new THREE.PlaneGeometry(1, 1, 1, 1)), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, vertexShader: 'uniform vec3 uP, uQ; uniform vec2 uW; varying vec2 vU; varying float vW; void main(){ vec3 d = uQ - uP, s = normalize(vec3(-d.y, d.x, 0.0)); vU = uv; vW = mix(uW.x, uW.y, uv.x); gl_Position = projectionMatrix*modelViewMatrix*vec4(uP + d*uv.x + s*(uv.y*2.0 - 1.0)*vW, 1.0); vU.y = (uv.y*2.0 - 1.0)*vW; }',
      fragmentShader: `uniform vec3 uCol; uniform float uK, uTime; uniform sampler2D tNoise; varying vec2 vU; varying float vW; void main(){ // light in the damp air of a harbour: bright at the glass, thin where it lands, no edge anywhere, slow breaths of mist in it
        float y = abs(vU.y/vW), m = texture2D(tNoise, vec2(vU.x*0.55 - uTime*0.020, vU.y*0.45 + uTime*0.012)).r, core = exp(-y*y*1.5)*smoothstep(1.0, 0.55, y), a = core*mix(1.0, 0.68, smoothstep(0.0, 0.85, vU.x))*smoothstep(0.0, 0.10, vU.x)*smoothstep(1.02, 0.86, vU.x)*(0.84 + 0.48*m)*uK; if (a < 0.004) discard; gl_FragColor = vec4(uCol*(1.10 + 0.35*core), min(a*1.05, 0.92)); }` }));
    this.u = u; this.frustumCulled = false; this.renderOrder = 1; this.raycast = () => {}; this.k(0);
  }
  aim(p, q, w0, w1) { this.u.uP.value.copy(p); this.u.uQ.value.copy(q); this.u.uW.value.set(w0, w1); return this; } color(c) { this.u.uCol.value.set(c); return this; }
  k(v) { this.u.uK.value = clamp(v); this.visible = v > 0.004; return this; } dispose() { this.material.dispose(); }
}
