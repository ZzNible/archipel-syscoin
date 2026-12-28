// What only the last island needs: the four tools of the journey, the place of the violet twin, the knots of light that count the blocks, the lock in the door of the dome.
import { THREE, glow, G, Builder, xf } from '../core/kit.js';
import { raw } from '../core/masonry.js';
import { sweep } from '../core/sculpt.js';
import { piece, together, turn, tool, plainly } from '../core/stage_craft.js';
import { uniforms } from '../core/env.js';
import { current } from '../core/quality.js';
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
/** The oak bench on which the four tools wait: two thick planks, splayed legs held by a beam and its wedges. Each tool has its own rest: a forged fork, a hook, a small plinth.
 * list: the tools in their order, at their places ; top: height of the wood */
export class Bench extends THREE.Group {
  constructor(list, top) {
    super(); const b = new Builder(31), x = list.map(t => t.position.x), u = list[0].u, a = Math.min(...x) - u * 0.78, z = Math.max(...x) + u * 0.78, m = (a + z) / 2, L = z - a, D = u * 0.98, oak = k => raw('#7d5a3a', k), S = [], hi = current().veg > 0.8, box = (w, y, d, r) => hi ? G.rbox(w, y, d, r, 2) : new THREE.BoxGeometry(w, y, d);
    for (const [i, d] of [-1, 1].entries()) b.add(box(L - 0.03 * i, 0.085, D / 2 - 0.007, 0.018), oak(0.92 + 0.16 * i), xf(m + 0.01 * i, top - 0.0425, d * D / 4), 'wood');
    const q = L / 2 - u * 0.62, h = top - 0.085; for (const s of [-1, 1]) { const w = m + s * q; b.add(box(0.10, 0.075, D * 0.92, 0.014), oak(0.72), xf(w, h - 0.0375, 0), 'wood'); for (const d of [-1, 1]) b.add(box(0.085, h * 1.02, 0.095, 0.014), oak(0.80), xf(w, h / 2 - 0.02, d * (D * 0.30 + 0.05), d * -0.17), 'wood'); b.add(box(0.05, 0.12, 0.030, 0.008), oak(1.15), xf(w + s * 0.075, h * 0.42, 0, 0, 0, s * 0.08), 'wood'); } b.add(box(q * 2 + 0.26, 0.075, 0.045, 0.012), oak(0.86), xf(m, h * 0.42, 0), 'wood');
    for (const t of list) { const { x: X, y: Y } = t.position, up = Y - top;
      if (t.name === 'twin') b.add(box(u * 0.92, up - u * 0.40, u * 0.86, 0.012), raw('#3d2c20'), xf(X, top + (up - u * 0.40) / 2, 0), 'wood');
      else if (t.name === 'lock') S.push(hook(u, up).translate(X, top, 0));
      else { const e = t.name === 'key' ? up + 0.01 * u : up + 0.03 * u, B = -0.115 * u; S.push(piece(turn([[0.17 * u, 0], [0.17 * u, 0.014], [0.12 * u, 0.026], [0.03 * u, 0.034], [0.018 * u, 0.06 * u], [0.014 * u, e - 0.09 * u]], { r: 0.006, n: plainly() ? 8 : hi ? 24 : 14 }).translate(0, 0, B), 'dark').translate(X, top, 0), piece(sweep([[-0.10 * u, 0.02 * u, B + 0.11 * u], [-0.085 * u, -0.03 * u, B + 0.03 * u], [0, -0.09 * u, B], [0.085 * u, -0.03 * u, B + 0.03 * u], [0.10 * u, 0.02 * u, B + 0.11 * u]], 0.016 * u, { sides: hi ? 7 : 5, steps: hi ? 18 : 9 }), 'dark').translate(X, top + e, 0)); } }
    this.add(b.build(), this.rests = new THREE.Mesh(together(...S), tool())); this.rests.castShadow = hi; this.rests.receiveShadow = true; this.traverse(o => { o.raycast = () => {}; });
  }
  dispose() { this.rests.geometry.dispose(); }
}
/** a slender iron stem with a hook: the lock hangs from it by the back of its band. up: height of the middle of the lock above the foot */
const hook = (u, up) => { const B = -0.40 * u, h = up + 0.27 * u, f = turn([[0, 0], [0.20 * u, 0], [0.20 * u, 0.014], [0.14 * u, 0.028], [0.035 * u, 0.038], [0.024 * u, 0.09 * u], [0.018 * u, 0.10 * u]], { r: 0.006, n: plainly() ? 8 : current().veg > 0.8 ? 28 : 14 }).translate(0, 0, B); return together(piece(f, 'dark'), piece(sweep([[0, 0.02, B], [0, h * 0.5, B - 0.012 * u], [0, h - 0.10 * u, B - 0.075 * u], [0, h - 0.01 * u, B - 0.062 * u], [0, h + 0.010 * u, B - 0.004 * u], [0, h + 0.050 * u, B + 0.055 * u]], 0.0175 * u, current().veg > 0.8 ? { sides: 7, steps: 30 } : { sides: 5, steps: 14 }), 'dark')); };
export class Post extends THREE.Mesh { constructor(u, up) { super(hook(u, up), tool()); this.castShadow = this.receiveShadow = true; this.raycast = () => {}; } dispose() { this.geometry.dispose(); } }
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
  constructor(r = 0.1) { super(); this.r = r; this.m = lit('#cfe4ff', 0.95, { roughness: 0.3 }); this.ball = new THREE.Mesh(once('ob-knot', () => new THREE.SphereGeometry(1, current().veg > 0.8 ? 28 : 14, current().veg > 0.8 ? 20 : 10)), this.m); this.halo = glow('#6aa8ff', r * 6.5, 0.5); this.add(this.halo, this.ball); this.k(0); }
  k(v) { this.kv = v; this.ball.scale.setScalar(Math.max(0.001, this.r * v)); this.halo.material.opacity = 0.42 * Math.min(1, v); this.visible = v > 0.004; return this; }
  /** grey when its branch is abandoned */ grey(k) { this.m.color.set('#cfe4ff').lerp(C(GLASS.old[1]), k); this.m.emissive.copy(this.m.color); this.m.emissiveIntensity = 0.95 * (1 - 0.75 * k); this.halo.material.opacity = 0.42 * Math.min(1, this.kv) * (1 - k); return this; }
  dispose() { this.m.dispose(); this.halo.material.dispose(); }
}

/** the lock around the pearl, in the door of the dome: a mint ring that faces us */
export class Halo extends THREE.Mesh {
  constructor(r = 0.9) { super(new THREE.TorusGeometry(r, r * 0.05, current().veg > 0.8 ? 20 : 12, current().veg > 0.8 ? 120 : 80), lit(MINT, 0.55, { roughness: 0.25 })); this.raycast = () => {}; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}
