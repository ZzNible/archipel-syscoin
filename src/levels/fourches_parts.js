// What the forks add to the lesson kit: a balance, a shallow bowl, and the outline of a block that somebody still has to make.
import { THREE } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Block } from '../core/stage.js';
import { soft } from '../core/stage_pieces.js';
import { once } from '../core/stage_base.js';
import { limb, seam, hoop } from '../core/stage_set.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const porcelain = () => once('fk-porcelain', () => patch(new THREE.MeshPhysicalMaterial({ color: '#fbf8f3', emissive: '#fff6ea', emissiveIntensity: 0.10, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 }), { rim: 0.12 })), brass = () => once('fk-brass', () => patch(new THREE.MeshStandardMaterial({ color: '#cfb68b', roughness: 0.34, metalness: 0.45 }), { rim: 0.12 }));
const blue = () => once('fk-blue', () => patch(new THREE.MeshStandardMaterial({ color: '#3f8dff', emissive: '#3f8dff', emissiveIntensity: 0.9, roughness: 0.35 }), { rim: 0.1 }));
const put = (to, g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = true; to.add(q); return q; };

/**
 * A balance: a slim beam on a turned foot, a plate at each end that always stays level, and a round pin that holds the beam still.
 * Its origin is the foot. arm = half length of the beam, high = height of its axis.
 */
export class Balance extends THREE.Group {
  constructor(ctx, { arm = 1.6, high = 0.56 } = {}) {
    super(); this.ctx = ctx; this.arm = arm; this.high = high; this.a = 0; this.v = 0; this.goal = null;
    put(this, soft([[0, 0], [0.30, 0], [0.30, 0.035], [0.13, 0.10], [0.055, 0.26], [0.045, high - 0.02], [0, high - 0.02]], 0.05, 48), porcelain()); put(this, hoop(0.303, 0.018, 0.007, 64), brass());
    const beam = this.beam = new THREE.Group(), L = [[-arm, 0, 0], [-arm / 2, 0, 0], [0, 0, 0], [arm / 2, 0, 0], [arm, 0, 0]], size = k => { const e = Math.abs(k * 2 - 1); return [0.17 - 0.095 * e ** 1.4, 0.20 - 0.07 * e]; }; beam.position.y = high; this.add(beam);
    put(beam, limb(L, size, { n: 96, m: 28, square: 0.5 }), porcelain()); put(beam, seam(L, size, 0.0085, { from: 0.03, to: 0.97 }), brass());
    put(beam, new THREE.CylinderGeometry(0.062, 0.062, 0.25, 32).rotateX(Math.PI / 2), brass()); put(beam, new THREE.SphereGeometry(0.034, 24, 16).translate(0, 0, 0.125), porcelain());
    this.pans = [-1, 1].map(s => { const p = new THREE.Group(); p.side = s; put(p, soft([[0, 0.02], [0.035, 0.02], [0.045, 0.07], [0.30, 0.105], [0.47, 0.135], [0.47, 0.165], [0, 0.165]], 0.022, 56), porcelain()); put(p, hoop(0.471, 0.150, 0.006, 72), brass()); put(p, new THREE.SphereGeometry(0.050, 24, 16), brass()); this.add(p); return p; });
    const pin = this.pin = new THREE.Group(); put(pin, new THREE.SphereGeometry(0.32, 48, 32), porcelain()); put(pin, new THREE.CylinderGeometry(0.030, 0.022, 0.62, 20).translate(0, -0.46, 0), porcelain()); put(pin, new THREE.TorusGeometry(0.3205, 0.013, 12, 72).rotateX(Math.PI / 2), blue()).castShadow = false; pin.position.y = high + 0.66; pin.rotation.x = 0.16; pin.size = 0.64; this.add(pin); this.set(0);
    ctx.on(dt => { if (this.goal == null) return; for (let i = 0; i < 2; i++) { const h = Math.min(dt, 0.05) / 2; this.v += ((this.goal - this.a) * 15 - this.v * 2.5) * h; this.a += this.v * h; } this.set(this.a); });
  }
  /** a = angle of the beam, positive when the right side goes down */
  set(a) { this.a = a; this.beam.rotation.z = -a; for (const p of this.pans) p.position.set(p.side * this.arm * Math.cos(a), this.high - p.side * this.arm * Math.sin(a), 0); return this; }
  /** the top of a plate (0 left, 1 right), in the space of the parent of the balance */
  plate(i, out = V(0, 0, 0)) { return out.copy(this.pans[i].position).setY(this.pans[i].position.y + 0.165).multiplyScalar(this.scale.x).add(this.position); }
  /** the pin jumps out like a cork */
  async pop() { const p = this.pin, a = p.position.clone(); await this.ctx.tween(0.75, (k, t) => { p.position.set(a.x - 0.35 * t, a.y + 3.4 * t - 2.6 * t * t, a.z + 1.9 * t); p.rotation.z = 2.6 * t; p.scale.setScalar(Math.max(0.001, 1 - Math.max(0, t - 0.55) / 0.45)); }, 'lin'); p.visible = false; }
  /** the beam draws back to its axis and the foot follows */
  async melt(dur = 0.6) { await this.ctx.tween(dur, k => { const s = Math.max(0.001, 1 - k); this.beam.scale.set(s, Math.max(0.001, 1 - k * k), Math.max(0.001, 1 - k * k)); this.pans.forEach(p => p.scale.setScalar(s)); this.children[0].scale.set(1 - k * 0.999, s, 1 - k * 0.999); this.children[1].scale.setScalar(s); }, 'io'); this.visible = false; }
}

/** The waiting room: a wide shallow bowl of white porcelain, one line of brass under its lip. Its origin is the middle of its lip. */
export class Bowl extends THREE.Group {
  constructor({ r = 0.95, deep = 0.36 } = {}) { super(); this.r = r; const h = -deep; put(this, soft([[0, h - 0.06], [r * 0.36, h - 0.06], [r * 0.38, h], [r * 0.72, h * 0.72], [r, -0.01], [r - 0.012, 0.012], [r - 0.04, 0], [r * 0.70, h * 0.62], [r * 0.34, h + 0.05], [0, h + 0.045]], 0.12, 96), porcelain()).receiveShadow = true; put(this, hoop(r * 0.965, -0.058, 0.0085, 120), brass()); }
}

/** A block that does not exist yet: only its edges, in the red of the cheater. fill(k) = how far the work has come; the red glass rises inside */
export class Shell extends THREE.Group {
  constructor(size, { seed = 1 } = {}) {
    super(); this.size = size; this.k = 0; this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, uK: { value: 1 } }, vertexShader: 'varying vec3 vN, vD, vM; void main(){ vN = normal; vM = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vD = normalize(w.xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vN, vD, vM; uniform float uK, uNight; void main(){ vec3 a = abs(normalize(vN)); float m = max(a.x, max(a.y, a.z)), f = fwidth(m) + 0.004, l = smoothstep(0.815 + f, 0.815 - f, m), z = pow(1.0 - clamp(-dot(normalize(vD), normalize(vM)), 0.0, 1.0), 3.0); vec3 c = mix(vec3(0.92, 0.30, 0.36), vec3(0.80, 0.07, 0.15), l); gl_FragColor = vec4(c*(1.0 + uNight*0.5), (0.07 + 0.16*z + 0.88*l)*uK);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.box = new THREE.Mesh(once('fk-shell', () => new RoundedBoxGeometry(1, 1, 1, 6, 0.115)), this.m); this.box.scale.setScalar(size); this.box.renderOrder = 4; this.add(this.box); this.glass = new Block({ kind: 'bad', size: size * 0.965, pays: 0, seed }); this.glass.visible = false; this.add(this.glass);
  }
  show(k) { this.m.uniforms.uK.value = k; return this; }
  fill(k) { this.k = Math.min(1, k); const s = this.glass.size, y = Math.max(0.001, this.k), b = this.glass.body; this.glass.visible = this.k > 0.004; b.scale.set(s, s * y, s); b.position.y = -s / 2 * (1 - y); return this; }
  dispose() { this.m.dispose(); this.glass.dispose(); }
}
