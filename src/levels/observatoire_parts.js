// What only the last island needs: the four tools of the journey, the place of the violet twin, the knots of light that count the blocks, the lock in the door of the dome.
import { THREE, glow } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { Lock } from '../core/stage.js';
import { once, lit, C, GLASS, MINT } from '../core/stage_base.js';

/** The four tools, each in a holder: its origin is the middle of the thing, u = its height on the stage. name: key, hammer, twin, lock. `it` = the piece of the kit inside */
export function tools(S, u) {
  const hold = (name, it, fit) => { const g = new THREE.Group(), q = new THREE.Group(); q.add(it); fit(it, q); g.add(q); S.add(g); return Object.assign(g, { name, it, spin: q, r: u * 0.5, u }); };
  return {
    key: hold('key', S.key({ size: u * 1.12 }), (k, q) => { k.position.x = 0.09 * u; q.rotation.z = Math.PI / 4; }),
    // head above, handle below ; it is shorter than on the other islands, so that the head stays large
    hammer: hold('hammer', S.hammer({ size: u * 0.68 }), (h, q) => { h.up = 0; stub(h, 0.36); h.position.set(-0.31 * u, 0.26 * u, 0); h.rotation.z = -Math.PI / 2; q.rotation.z = -0.42; }),
    twin: hold('twin', S.block({ kind: 'nevm', size: u * 0.80, pays: 3, seed: 5 }), () => {}),
    // the ring is broader than around a block: from this far a thin one would be a hair
    lock: hold('lock', S.add(new Lock(u / 1.80)), (l, q) => { l.position.set(0, 0, 0); l.set(1).clip(1.25); l.ring.scale.y *= 2.6; q.rotation.x = 0.62; }),
  };
}
/** length of the handle of a hammer, 1 = as in the Forge */
export function stub(h, k) { const [, , , oak, cap] = h.arm.children; oak.scale.x = k; cap.position.x = -2.08 * (1 - k); return h; }

/** the empty place of the twin: one fine violet line in the shape of a block, that breathes */
export class Slot extends THREE.Mesh {
  constructor(size = 1) {
    super(once('ob-quad', () => new THREE.PlaneGeometry(1.2, 1.2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, uCol: { value: C('#a78cff') } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vP; uniform float uK, uTime; uniform vec3 uCol; void main(){ vec2 q = abs(vP) - 0.385; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.115, f = fwidth(d), b = 0.5 + 0.5*sin(uTime*2.2), l = smoothstep(0.009 + f, 0.009, abs(d + 0.012)), in_ = smoothstep(f, -f, d); float a = max(l*(0.72 + 0.28*b), in_*(0.10 + 0.06*b)); a = max(a, exp(-max(d, 0.0)*26.0)*(1.0 - in_)*0.20*b)*uK; if (a < 0.004) discard; gl_FragColor = vec4(mix(uCol, vec3(0.90, 0.86, 1.0), l*0.55), a); }' }));
    this.size = size; this.scale.setScalar(size); this.r = size / 2; this.raycast = () => {}; this.k(0);
  }
  k(v) { this.material.uniforms.uK.value = v; this.visible = v > 0.004; return this; }
  dispose() { this.material.dispose(); }
}

/** one block among many, seen from far: a knot of light on the thread */
export class Knot extends THREE.Group {
  constructor(r = 0.1) { super(); this.r = r; this.m = lit('#cfe4ff', 0.95, { roughness: 0.3 }); this.ball = new THREE.Mesh(once('ob-knot', () => new THREE.SphereGeometry(1, 28, 20)), this.m); this.halo = glow('#6aa8ff', r * 6.5, 0.5); this.add(this.halo, this.ball); this.k(0); }
  k(v) { this.kv = v; this.ball.scale.setScalar(Math.max(0.001, this.r * v)); this.halo.material.opacity = 0.42 * Math.min(1, v); this.visible = v > 0.004; return this; }
  /** grey when its branch is abandoned */ grey(k) { this.m.color.set('#cfe4ff').lerp(C(GLASS.old[1]), k); this.m.emissive.copy(this.m.color); this.m.emissiveIntensity = 0.95 * (1 - 0.75 * k); this.halo.material.opacity = 0.42 * Math.min(1, this.kv) * (1 - k); return this; }
  dispose() { this.m.dispose(); this.halo.material.dispose(); }
}

/** the lock around the pearl, in the door of the dome: a mint ring that faces us */
export class Halo extends THREE.Mesh {
  constructor(r = 0.9) { super(new THREE.TorusGeometry(r, r * 0.05, 20, 120), lit(MINT, 0.55, { roughness: 0.25 })); this.raycast = () => {}; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}
