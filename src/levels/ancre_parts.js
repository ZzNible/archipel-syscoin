// What only this island needs: an iron anchor, the beads of glass of what is still in preparation (a line, a ring), the telescope of the fundraiser, a gift in bitcoin, the light a Sentry throws
// on what it looks at. For the challenge: the iron chain of the anchor, still water in a rim of granite, the clip of enamel and steel.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, G, Builder, xf, matFlat, glow } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { current } from '../core/quality.js';
import { sweep } from '../core/sculpt.js';
import { MINT, once, C, V, Thread, rnd } from '../core/stage_base.js';
import { piece, together, turn, forged, tool, plainly } from '../core/stage_craft.js';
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

// ---------- what is still in preparation: beads of glass, one after the other, and nothing that holds them yet ----------
/** the matter of the beads: the colour of each one is its light too */
const glassy = () => once('an-bead', () => patch(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }), { rim: 0.22, key: 'an-bead', surf: 'float up_ = vON.y*0.5 + 0.5; totalEmissiveRadiance += diffuseColor.rgb*mix(0.52, 0.16, up_)*(1.0 + 0.9*uNight); diffuseColor.rgb *= mix(0.72, 1.0, up_);' }));
class Beads extends THREE.InstancedMesh {
  constructor(n, r, color) { super(once('an-ball' + fine(), () => new THREE.SphereGeometry(1, [12, 18, 28][fine()], [8, 12, 20][fine()])), glassy(), n); this.r = r; this.max = n; this.tone = C(color); this.flash = C('#ffffff'); this.o = new THREE.Object3D(); this.c = C('#ffffff'); this.castShadow = true; this.frustumCulled = false; this.raycast = () => {}; for (let i = 0; i < n; i++) this.setColorAt(i, this.c); this.run = 0; this.beat = -1; this.glow = 0; }
  /** bead i at a point: s = its size 0..1, g = how much light goes through it */
  bead(i, p, s, g = 0) { const o = this.o; o.position.copy(p); o.scale.setScalar(Math.max(1e-4, this.r * s * (1 + 0.45 * g))); o.updateMatrix(); this.setMatrixAt(i, o.matrix); this.setColorAt(i, this.c.copy(this.tone).lerp(this.flash, Math.min(1, g) * 0.9).multiplyScalar(1 + g * 0.7 + this.glow * 0.5)); }
  drawn(n) { this.count = n; this.instanceMatrix.needsUpdate = this.instanceColor.needsUpdate = true; return this; }
  /** its colour, and the colour of the light that goes through it */
  color(c, light = '#ffffff') { this.tone.set(c); this.flash.set(light); return this; }
  dispose() { super.dispose(); }
}
/** a dotted line between two moving points a() and b(): its beads go slowly from a to b. k = how far it reaches, pulse(0..1) = a light on its way from b back to a, sag = how loose it is */
export class Dots extends Beads {
  constructor(a, b, { r = 0.046, gap = 0.185, color = '#1f6bff' } = {}) { super(64, r, color); this.a = a; this.b = b; this.gap = gap; this.on = 1; this.sag = 0; this.p = new THREE.Vector3(); }
  k(v) { this.on = v; this.visible = v > 0.004; return this; } pulse(v) { this.beat = v; return this; }
  tick(dt) { if (!this.visible) return; this.run = (this.run + dt * 0.42) % 1; const a = this.a(), b = this.b(), L = a.distanceTo(b), n = Math.min(this.max - 1, Math.max(1, Math.round(L / this.gap))); let m = 0; for (let i = 0; i <= n; i++) { const k = (i + this.run - 0.5) / n; if (k < 0 || k > this.on) continue; const e = clamp(k * n * 1.6 + 0.2) * clamp((this.on - k) * n * 1.6 + 0.2), g = this.beat < 0 ? 0 : Math.exp(-(((1 - k - this.beat) * 5.5) ** 2)); this.p.lerpVectors(a, b, k).y -= this.sag * 4 * k * (1 - k) * L; this.bead(m++, this.p, e, g); } this.drawn(m); }
}
/** a ring of beads around one block: the landmark. at = the middle of the block, h = its side, k = how much of the ring is there, open = how far it stands off */
export class Ring extends Beads {
  constructor(h = 1, { n = 28, r = 0.050, color = '#17b98a' } = {}) { super(n, r, color); this.h = h; this.at = new THREE.Vector3(); this.on = 1; this.open = 0; this.p = new THREE.Vector3(); }
  k(v) { this.on = v; this.visible = v > 0.004; return this; }
  tick(dt) { if (!this.visible) return; this.run = (this.run + dt * 0.05) % 1; const n = this.max, a = this.h * (0.565 + this.open * 0.22), c = a * 0.36, s = 2 * (a - c), q = Math.PI * c / 2, L = 4 * (s + q); for (let i = 0; i < n; i++) { let u = ((i / n + this.run) % 1) * L, d = 0; while (u >= s + q) { u -= s + q; d++; } const w = Math.max(0, (u - s) / c), x = Math.min(u, s) - s / 2 + Math.sin(w) * c, y = a - c + Math.cos(w) * c, A = -d * Math.PI / 2, X = Math.cos(A), Y = Math.sin(A), g = this.beat < 0 ? 0 : Math.exp(-((((i / n - this.beat + 1.5) % 1 - 0.5) * 7) ** 2)); this.p.set(this.at.x + x * X - y * Y, this.at.y + x * Y + y * X, this.at.z + this.h * 0.47); this.bead(i, this.p, clamp(this.on * n * 1.02 - i), g); } this.drawn(n); }
}

/** a few beads that run after each other along a way: the light that comes back into an eye, a question that goes from thing to thing. way(pts) = its corners, flow(k) = 0 nothing yet .. 1 all of them have arrived */
export class Trail extends Beads {
  constructor(n = 7, { r = 0.06, gap = 0.13, color = '#ffffff', light = '#ffffff' } = {}) { super(n, r, color); this.color(color, light); this.gap = gap; this.visible = false; this.p = new THREE.Vector3(); this.head = new THREE.Vector3(); }
  way(pts) { this.pts = pts; this.len = [0]; for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + pts[i].distanceTo(pts[i - 1])); return this; }
  at(d, out) { const L = this.len; let i = 1; while (i < L.length - 1 && d > L[i]) i++; return out.lerpVectors(this.pts[i - 1], this.pts[i], clamp((d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]))); }
  flow(k) { this.visible = k > 0 && k < 1; if (!this.visible) return this; const n = this.max, end = this.len[this.len.length - 1], d0 = k * (end + this.gap * n); let m = 0; for (let i = 0; i < n; i++) { const d = d0 - i * this.gap; if (d < 0 || d > end) continue; const e = clamp(Math.min(d, end - d) / this.gap + 0.25); this.bead(m++, this.at(d, this.p), e * (1 - 0.6 * i / n), 1 - i / n); } this.at(clamp(d0, 0, end), this.head); this.drawn(m); return this; }
}

// ---------- the telescope of the fundraiser: white enamel, rings of silver, a tripod of ash. It stands in the block where its contract lives ----------
/** size = its height, its feet are at 0. aim(a) = how high it looks, face(a) = to which side, shine(k) = the light in its lens, blush(k) = something is wrong */
export class Scope extends THREE.Group {
  constructor(size = 1) {
    super(); const q = plainly() ? 0 : 1, n = q ? 44 : 20, lathe = P => turn(P, { r: 0.006, n, bend: q ? 2 : 1 }).rotateZ(-Math.PI / 2), T = (P, m) => piece(lathe(P), m, { s: 0.02 }), paint = (g, c) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const v = C(c), A = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < A.length; i += 3) v.toArray(A, i); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return g; }, up = (g, y = 0.172) => g.translate(-0.10, y, 0);
    const white = once('an-white' + q, () => together(paint(lathe([[0.02, -0.29], [0.112, -0.29], [0.116, -0.27], [0.116, 0.20], [0.10, 0.21]]), '#f7f5f0'), paint(lathe([[0.118, 0.17], [0.148, 0.175], [0.152, 0.19], [0.152, 0.43], [0.146, 0.445], [0.132, 0.445], [0.128, 0.40]]), '#f7f5f0'), paint(up(lathe([[0, -0.14], [0.026, -0.14], [0.030, -0.13], [0.030, 0.12], [0.036, 0.13], [0.036, 0.17], [0.030, 0.17], [0.028, 0.15]])), '#f7f5f0'), paint(lathe([[0.130, 0.400], [0.100, 0.414], [0.055, 0.424], [0, 0.427]]), '#123a78'), paint(up(lathe([[0.029, 0.156], [0, 0.160]])), '#123a78')));
    const metal = once('an-metal' + q, () => together(T([[0.112, 0.135], [0.134, 0.142], [0.138, 0.155], [0.134, 0.170], [0.116, 0.178]], 'silver'), T([[0.140, 0.395], [0.160, 0.402], [0.163, 0.425], [0.156, 0.452], [0.138, 0.456], [0.130, 0.442]], 'silver'), T([[0.02, -0.325], [0.105, -0.325], [0.124, -0.312], [0.126, -0.275], [0.114, -0.262]], 'silver'), T([[0.02, -0.43], [0.056, -0.43], [0.060, -0.42], [0.060, -0.32]], 'silver'), T([[0, -0.53], [0.040, -0.53], [0.048, -0.515], [0.048, -0.455], [0.038, -0.425]], 'dark'),
      piece(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 12).rotateX(Math.PI / 2).translate(-0.375, -0.035, 0.06), 'silver'), ...[-0.08, 0.08].map(x => piece(new THREE.BoxGeometry(0.022, 0.075, 0.030).translate(-0.10 + x, 0.135, 0), 'silver'))));
    const legs = once('an-legs' + q, () => { const L = [piece(turn([[0, -0.17], [0.070, -0.17], [0.078, -0.155], [0.078, -0.125], [0.050, -0.110], [0.040, -0.06], [0.040, -0.02], [0, -0.02]], { r: 0.006, n, bend: q ? 2 : 1 }), 'silver', { s: 0.02 })], u = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 3; i++) { const a = Math.PI / 6 + i * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a), p = new THREE.Vector3(c * 0.045, -0.13, s * 0.045), e = new THREE.Vector3(c * 0.30, -0.60, s * 0.30), l = p.distanceTo(e), M = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(u, e.clone().sub(p).normalize()), new THREE.Vector3(1, 1, 1)); L.push(piece(forged([[0, 0.034, 0.028, 4], [l * 0.55, 0.032, 0.026, 4], [l * 0.93, 0.024, 0.020, 4]], { n: q ? 16 : 8, steps: 2, dent: 0.001 }), 'wood', { m: M }), piece(new THREE.CylinderGeometry(0.030, 0.020, l * 0.10, q ? 14 : 8).translate(0, l * 0.95, 0), 'steel', { m: M })); }
      L.push(piece(new THREE.CylinderGeometry(0.105, 0.105, 0.016, q ? 28 : 12).translate(0, -0.37, 0), 'silver')); return together(...L); });
    const skin = this.skin = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.10, emissive: '#ff3b52', emissiveIntensity: 0 }), { rim: 0.16, key: 'an-enamel', surf: 'totalEmissiveRadiance += diffuseColor.rgb*(0.20 + 0.14*uNight);' });
    const head = this.head = new THREE.Group(), g = this.body = new THREE.Group(), put = (o, geo, m) => { const e = new THREE.Mesh(geo, m); e.raycast = () => {}; e.receiveShadow = true; o.add(e); }; put(head, white, skin); put(head, metal, tool()); put(g, legs, tool()); const s = this.star = glow('#bcd8ff', 0.9, 0); s.position.set(0.45, 0, 0); head.add(s); g.add(head); g.position.y = 0.606; const o = new THREE.Group(); o.scale.setScalar(size / 1.04); o.add(g); this.add(o); this.size = size; this.aim(0.62).face(-0.35);
  }
  aim(a) { this.head.rotation.z = a; return this; } face(a) { this.body.rotation.y = a; return this; }
  shine(k) { this.star.material.opacity = clamp(k); this.star.visible = k > 0.004; return this; } blush(k) { this.skin.emissiveIntensity = k * 0.85; return this; } dispose() { this.skin.dispose(); this.star.material.dispose(); }
}

// ---------- a gift in bitcoin: a payment like the others, tied with a ribbon of orange silk ----------
/** p = a white pearl of the kit. Its ribbon follows its size */
export function gift(p) {
  const f = fine(), silk = once('an-silk', () => patch(new THREE.MeshPhysicalMaterial({ color: '#ff7d12', roughness: 0.46, sheen: 1, sheenRoughness: 0.35, sheenColor: C('#ffd9a8'), side: THREE.DoubleSide }), { rim: 0.16, key: 'an-silk', surf: 'totalEmissiveRadiance += diffuseColor.rgb*(0.16 + 0.20*uNight);' }));
  const geo = once('an-ribbon' + f, () => { const L = [], put = (g, m) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); if (m) q.applyMatrix4(m); L.push(q); }, n = [28, 44, 72][f], belt = w => new THREE.LatheGeometry([[-w, 1.0], [-w, 1.032], [-w / 2, 1.040], [0, 1.042], [w / 2, 1.040], [w, 1.032], [w, 1.0]].map(([a, r]) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)), n);
    put(belt(0.17), xf(0, 0, 0, 0, 0, Math.PI / 2)); put(belt(0.17)); const s = [6, 8, 10][f], k = [12, 18, 28][f];
    for (const e of [-1, 1]) { put(sweep([[0, 0, 0], [0.26 * e, 0.30, 0], [0.62 * e, 0.40, 0], [0.80 * e, 0.20, 0], [0.58 * e, 0.02, 0], [0.24 * e, 0.02, 0], [0, 0, 0]], 0.030, { sides: s, steps: k, flat: 6.4 }), xf(0, 1.06, 0.02, 0.18, e * -0.16)); put(sweep([[0, 0, 0], [0.22 * e, -0.02, 0.20], [0.36 * e, -0.20, 0.42], [0.50 * e, -0.44, 0.52]], 0.024, { sides: s, steps: k, flat: 5.6 }), xf(0, 1.05, 0.05)); } put(new THREE.SphereGeometry(0.155, 16, 12).scale(1.05, 0.86, 1.15), xf(0, 1.09, 0.03)); return mergeGeometries(L); });
  const m = p.bow = new THREE.Mesh(geo, silk); m.scale.setScalar(p.r); m.castShadow = true; m.raycast = () => {}; p.add(m); p.rotation.set(0.20, -0.42, 0); return p;
}

/**
 * A real thing inside a block of glass. The glass paints what is in it by itself, and hides whatever stands behind its front: so the thing is laid on the way from its true place to the eye, just in
 * front of the glass, and as much smaller. The eye sees no difference. o: the thing, b(): the block it is in ; at = its place in a block of side 1 ; r = how far the thing reaches around it ;
 * foot = [how far under `at` it touches the floor, how wide its shadow is, the colour of this shadow]
 */
export class Inside extends THREE.Group {
  constructor(S, o, b, { at = [0, 0, 0], r = 0.4, foot = null } = {}) {
    super(); this.S = S; this.o = o; this.b = b; this.spot = V(at); this.r = r; this.k = 1; this.c = new THREE.Vector3(); this.q = new THREE.Vector3(); this.add(o); S.add(this); S.ctx.on(() => this.tick());
    if (foot) { const m = this.dark = new THREE.Mesh(once('an-foot', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uC: { value: C(foot[2]) } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; varying vec2 vU; void main(){ float r = dot(vU, vU), a = 0.62*exp(-r*3.4)*smoothstep(1.0, 0.6, r); if (a < 0.004) discard; gl_FragColor = vec4(uC, a); }' })); m.position.y = 0.004 - foot[0]; m.scale.set(foot[1], 1, foot[1] * 0.8); m.raycast = () => {}; this.add(m); }
  }
  tick() { const b = this.b(), S = this.S, c = S.ctx.stage.worldToLocal(this.c.copy(S.ctx.app.camera.position)); let seen = !!b && this.k > 0.004; for (let p = b; p && seen; p = p.parent) if (!p.visible) seen = false; this.visible = seen; if (!seen) return; const s = b.size * b.scale.x, p = S.where(b, this.q); p.addScaledVector(this.spot, s); const D = p.distanceTo(c), f = (D - s * 0.62) / (D + this.r * s) - 0.004, k = this.k * (1 - Math.min(1, b.u.uFade.value * 1.02)); this.position.copy(c).lerp(p, f); this.scale.setScalar(Math.max(1e-4, f * s * k)); this.quaternion.copy(b.quaternion); }
  dispose() { this.dark?.material.dispose(); this.o.dispose?.(); }
}
