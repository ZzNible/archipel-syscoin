// What only this island needs: a white anchor on its line, still water with a rim of stone, the mint clip that marks the landmark, and the light a Sentry throws on what it looks at.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, PAL, Builder } from '../core/kit.js';
import { patch } from '../core/env.js';
import { MINT, once, lit, C, V, Thread } from '../core/stage_base.js';
import { anchorGeo, pool } from './set_ancre.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- the anchor: porcelain, its ring of brass. Its origin is its middle, `size` = its height ----------
export class Anchor extends THREE.Group {
  constructor(size = 1) {
    super(); this.size = size; this.r = size * 0.5; const arm = this.arm = new THREE.Group(), put = (n, g, m) => { const q = new THREE.Mesh(once('an-' + n, g), m); q.castShadow = true; arm.add(q); return q; };
    put('body', () => anchorGeo(1, 0.018), once('an-white', () => patch(new THREE.MeshPhysicalMaterial({ color: '#fbf8f3', emissive: '#fff6ea', emissiveIntensity: 0.12, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }), { rim: 0.14 })));
    const brass = once('an-brass', () => patch(new THREE.MeshStandardMaterial({ color: '#c9a566', roughness: 0.3, metalness: 0.45 }), { rim: 0.15 })); put('ring', () => new THREE.TorusGeometry(0.088, 0.018, 14, 48).translate(0, -0.05, 0), brass); for (const s of [-1, 1]) put('tip' + s, () => new THREE.SphereGeometry(0.034, 20, 14).translate(s * 0.2, -0.235, 0), brass);
    arm.scale.setScalar(size); arm.position.y = size / 2; this.add(arm); this.push = 0; this.t = 0;
  }
  /** a push makes it swing from its ring */
  swing(v = 1) { this.push = Math.max(this.push, v); this.t = 0; return this; }
  tick(dt, calm = 1) { this.t += dt; this.push = Math.max(0, this.push - dt * 0.9 * (0.3 + this.push)); this.arm.rotation.z = Math.sin(this.t * 5.2) * 0.42 * this.push + Math.sin(this.t * 1.5) * 0.045 * calm; }
  /** where its line is tied, in the space of its parent */
  eye(out = new THREE.Vector3()) { return out.set(0, this.size * 0.5, 0).applyQuaternion(this.quaternion).multiplyScalar(this.scale.x).add(this.position); }
}

/** the line between our block and the anchor. a() and b() give its two ends ; sag = how loose it is */
export class Line extends Thread {
  constructor(a, b, width = 0.05) { super([[0, 0, 0], [0.5, 0, 0], [1, 0, 0]], { color: '#3f8dff', width }); this.a = a; this.b = b; this.sag = 0; }
  tick() { const p = this.a(), q = this.b(), m = p.clone().lerp(q, 0.5), d = Math.abs(q.x - p.x); m.y -= this.sag * d; this.set([p, m, q]); }
}

// ---------- still water in a rim of pale stone, round or long ----------
export function water(r, len = 0) {
  const g = new THREE.Group(), b = new Builder(), way = (S, R) => { S.moveTo(-len / 2, -R); S.lineTo(len / 2, -R); S.absarc(len / 2, 0, R, -Math.PI / 2, Math.PI / 2, false); S.lineTo(-len / 2, R); S.absarc(-len / 2, 0, R, Math.PI / 2, Math.PI * 1.5, false); return S; }, rim = way(new THREE.Shape(), r + 0.13); rim.holes.push(way(new THREE.Path(), r + 0.03));
  b.add(new THREE.ExtrudeGeometry(rim, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 48 }).rotateX(-Math.PI / 2).translate(0, 0.03, 0), PAL.stoneL, null, 'stone'); g.add(b.build());
  const w = pool(r); if (len) w.geometry = new THREE.ShapeGeometry(way(new THREE.Shape(), r + 0.03), 40).rotateX(-Math.PI / 2); w.position.y = 0.055; g.add(w); return g;
}

// ---------- the clip: a thin mint bracket that holds a block by one side. It marks the landmark that the Sentries have checked ----------
export class Clip extends THREE.Group {
  /** h = side of the block it holds ; turn = 0: on its right, -1: from below */
  constructor(h = 1, turn = 0) {
    super(); this.h = h; const k = 0.585, r = 0.13, P = new THREE.CurvePath(), q = (x, y) => new THREE.Vector3(x, y, 0); P.add(new THREE.LineCurve3(q(0.24, k), q(k - r, k))); P.add(new THREE.QuadraticBezierCurve3(q(k - r, k), q(k, k), q(k, k - r))); P.add(new THREE.LineCurve3(q(k, k - r), q(k, r - k))); P.add(new THREE.QuadraticBezierCurve3(q(k, r - k), q(k, -k), q(k - r, -k))); P.add(new THREE.LineCurve3(q(k - r, -k), q(0.24, -k)));
    const m = this.m = lit(MINT, 0.42, { roughness: 0.28 }), arm = this.arm = new THREE.Group(), put = (n, g, mat) => { const e = new THREE.Mesh(once('an-' + n, g), mat); arm.add(e); return e; }; put('clip', () => new THREE.TubeGeometry(P, 120, 0.030, 12), m); for (const s of [-1, 1]) put('end' + s, () => new THREE.SphereGeometry(0.030, 16, 12).translate(0.24, s * k, 0), m);
    const c = this.clasp = put('clasp', () => new RoundedBoxGeometry(0.115, 0.30, 0.10, 4, 0.045), once('an-claspm', () => lit('#eafff7', 0.35, { roughness: 0.2 }))); c.position.set(k, 0, 0.01); const d = put('clipdot', () => new THREE.CircleGeometry(0.030, 24), m); d.position.set(k, 0, 0.0615);
    arm.scale.setScalar(h); arm.rotation.z = turn * Math.PI / 2; arm.position.z = h * 0.46; this.add(arm); this.out = V([turn ? 0 : 1, turn ? -1 : 0, 0]); this.open = 0; this.at = new THREE.Vector3();
  }
  /** a = the middle of the block it holds ; open 0..1 = how far it stands back */
  tick() { this.position.copy(this.at).addScaledVector(this.out, this.open * this.h * 0.34); }
  glow(k) { this.m.emissiveIntensity = 0.42 + k * 0.9; return this; } dispose() { this.m.dispose(); }
}

// ---------- the light of a lantern on what it looks at: a soft fan that widens and fades ----------
export class Gleam extends THREE.Mesh {
  constructor(color = '#fff3d2') {
    const u = { uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3(1, 0, 0) }, uW: { value: new THREE.Vector2(0.1, 0.5) }, uCol: { value: C(color) }, uK: { value: 0 } };
    super(once('an-fan', () => new THREE.PlaneGeometry(1, 1, 1, 1)), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, vertexShader: 'uniform vec3 uP, uQ; uniform vec2 uW; varying vec2 vU; varying float vW; void main(){ vec3 d = uQ - uP, s = normalize(vec3(-d.y, d.x, 0.0)); vU = uv; vW = mix(uW.x, uW.y, uv.x); gl_Position = projectionMatrix*modelViewMatrix*vec4(uP + d*uv.x + s*(uv.y*2.0 - 1.0)*vW, 1.0); vU.y = (uv.y*2.0 - 1.0)*vW; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uK; varying vec2 vU; varying float vW; void main(){ float y = abs(vU.y/vW), a = smoothstep(1.0, 0.62, y)*(0.55 + 0.45*pow(1.0 - vU.x, 0.8))*smoothstep(0.0, 0.06, vU.x)*uK; if (a < 0.004) discard; gl_FragColor = vec4(uCol*(1.05 + 0.35*(1.0 - y)), a*0.86); }' }));
    this.u = u; this.frustumCulled = false; this.renderOrder = 1; this.raycast = () => {}; this.k(0);
  }
  aim(p, q, w0, w1) { this.u.uP.value.copy(p); this.u.uQ.value.copy(q); this.u.uW.value.set(w0, w1); return this; } color(c) { this.u.uCol.value.set(c); return this; }
  k(v) { this.u.uK.value = clamp(v); this.visible = v > 0.004; return this; } dispose() { this.material.dispose(); }
}
