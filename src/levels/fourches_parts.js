// What the forks add to the lesson kit: an old precise balance, a shallow bowl, and the outline of a block that somebody still has to make.
import { THREE, Builder, xf, pure } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Block } from '../core/stage.js';
import { once } from '../core/stage_base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const GOLD = pure('#b48c4b'), WORN = pure('#7d6236'), STEEL = pure('#34465f'), IRON = pure('#6d7680'), OAK = pure('#7b5231'), OAKL = pure('#946741');
/** something turned on a lathe: [radius, height] from the foot to the top, each corner softened. Its grain runs round it, as the tool left it */
function turn(pts, n = 48, soft = 0.012) {
  const P = []; pts.forEach(([x, y], i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return P.push([x, y]); const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, k = Math.min(soft, lu / 2, lv / 2); for (let j = 0; j < 4; j++) { const t = j / 3, p = (1 - t) ** 2, q = t * t; P.push([x + u[0] / lu * k * p + v[0] / lv * k * q, y + u[1] / lu * k * p + v[1] / lv * k * q]); } });
  const g = new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n).rotateY(Math.PI), h = g.toNonIndexed(), p = h.attributes.position, uv = h.attributes.uv, U = new Float32Array(p.count * 4), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const mid = Math.max(...P.map(q => q[0]));
  for (let i = 0; i < p.count; i++) { U[i * 4] = uv.getX(i) * TAU * mid; U[i * 4 + 1] = L[Math.round(uv.getY(i) * (P.length - 1))]; U[i * 4 + 2] = U[i * 4 + 3] = 1000; } h.userData = { aU: U, along: true }; return h;
}
const bar = (a, b, r, n = 12) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n); return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); };
/** a three-sided bar of steel lying along z, its edge turned up (s = 1) or down (s = -1) */
const knife = (r, l, s = 1) => new THREE.CylinderGeometry(r, r, l, 3).rotateX(Math.PI / 2).rotateZ(s > 0 ? Math.PI : 0);

/** half of the outline of the beam, pierced to be light: x along the arm */
function truss(arm) {
  const h = x => 0.045 + 0.115 * Math.pow(1 - Math.min(1, x / arm), 0.8), S = new THREE.Shape(), n = 16; S.moveTo(-arm - 0.06, -0.035); for (let i = 0; i <= n; i++) { const x = -arm + 2 * arm * i / n; S.lineTo(x, -h(Math.abs(x)) * 0.78); } S.lineTo(arm + 0.06, -0.035); S.lineTo(arm + 0.06, 0.035); for (let i = n; i >= 0; i--) { const x = -arm + 2 * arm * i / n; S.lineTo(x, h(Math.abs(x))); } S.lineTo(-arm - 0.06, 0.035); S.closePath();
  const m = Math.round(arm / 0.36), t = 0.030; for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const a = 0.13 + (arm * 0.86 - 0.13) * i / m, b = 0.13 + (arm * 0.86 - 0.13) * (i + 1) / m - 0.045, up = x => h(x) - t, dn = x => -h(x) * 0.78 + t; if (up(b) - dn(b) < 0.035) continue; const H = new THREE.Path(), q = i % 2 ? [[a, dn(a)], [b, dn(b)], [b, up(b)]] : [[a, dn(a)], [b, up(b)], [a, up(a)]], c = [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3], w = q.map(([x, y]) => [x + (c[0] - x) * 0.10, y + (c[1] - y) * 0.10]); H.moveTo(s * w[0][0], w[0][1]); H.lineTo(s * w[1][0], w[1][1]); H.lineTo(s * w[2][0], w[2][1]); H.closePath(); S.holes.push(H); }
  return new THREE.ExtrudeGeometry(S, { depth: 0.040, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.010, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.020);
}

/**
 * An old balance: a pierced beam of brass that rests on an edge of blue steel, a foot of oak, and at each end a pan on its own edge, with a small weight below that keeps it level. A round pin holds the beam still.
 * Its origin is the foot. arm = half length of the beam, high = height of its axis.
 */
export class Balance extends THREE.Group {
  constructor(ctx, { arm = 1.6, high = 0.56 } = {}) {
    super(); this.ctx = ctx; this.arm = arm; this.high = high; this.a = 0; this.v = 0; this.goal = null; const put = (to, b) => { const g = b.build(); to.add(g); return g; };
    { const b = new Builder(5), z = 0.072; b.add(turn([[0, 0], [0.34, 0], [0.34, 0.028], [0.315, 0.040], [0.315, 0.062], [0.27, 0.090], [0.15, 0.100], [0, 0.100]], 56), OAK, null, 'wood'); b.add(turn([[0.155, 0.095], [0.155, 0.112], [0.105, 0.128], [0.050, 0.165], [0.040, 0.24], [0.062, 0.262], [0.062, 0.282], [0.040, 0.300], [0.034, high - 0.17], [0.060, high - 0.15], [0.060, high - 0.125], [0, high - 0.125]], 40), GOLD, null, 'metal'); // the column
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; b.add(turn([[0, 0.03], [0.034, 0.03], [0.034, 0.050], [0.012, 0.056], [0, 0.056]], 16, 0.006), GOLD, xf(Math.cos(a) * 0.235, 0.040, Math.sin(a) * 0.235), 'metal'); }
      for (const s of [-1, 1]) { b.add(new RoundedBoxGeometry(0.105, 0.155, 0.016, 2, 0.007), GOLD, xf(0, high - 0.078, s * z), 'metal'); b.add(new RoundedBoxGeometry(0.075, 0.020, 0.026, 1, 0.004), STEEL, xf(0, high - 0.020, s * z), 'metal'); } b.add(new RoundedBoxGeometry(0.105, 0.022, 0.160, 2, 0.008), GOLD, xf(0, high - 0.140, 0), 'metal');
      const A0 = new THREE.RingGeometry(0.330, 0.385, 28, 1, -Math.PI / 2 - 0.42, 0.84); b.add(A0, pure('#d8cfb9'), xf(0, high, 0.100), 'plain'); for (let i = -6; i <= 6; i++) { const a = i / 6 * 0.38, l = i % 3 ? 0.016 : 0.032; b.add(new THREE.BoxGeometry(0.004, l, 0.002), pure('#22252a'), xf(Math.sin(a) * (0.382 - l / 2), high - Math.cos(a) * (0.382 - l / 2), 0.1015, 0, 0, a), 'plain'); } b.add(new THREE.TorusGeometry(0.388, 0.007, 6, 28, 0.86).rotateZ(-Math.PI / 2 - 0.43), GOLD, xf(0, high, 0.100), 'metal'); b.add(new RoundedBoxGeometry(0.030, 0.030, 0.075, 1, 0.005), GOLD, xf(0, high - 0.385, 0.070), 'metal'); this.foot = put(this, b); }
    const beam = this.beam = new THREE.Group(); beam.position.y = high; this.add(beam);
    { const b = new Builder(9), r = 0.014; b.add(truss(arm), GOLD, null, 'metal'); b.add(knife(0.032, 0.19, -1), STEEL, xf(0, -0.002, 0), 'metal'); b.add(turn([[0, 0], [0.052, 0], [0.052, 0.012], [0.026, 0.020], [0, 0.020]], 24, 0.005).applyMatrix4(xf(0, 0, 0.030, Math.PI / 2)), WORN, null, 'metal');
      b.add(new THREE.CylinderGeometry(0.0085, 0.0045, 0.335, 8).translate(0, -0.1675, 0), STEEL, xf(0, 0, 0.112), 'metal'); for (const s of [-1, 1]) { b.add(knife(0.030, 0.15, 1), STEEL, xf(s * arm, 0.010, 0), 'metal'); b.add(bar(V(s * (arm + 0.05), 0, 0), V(s * (arm + 0.24), 0, 0), r, 10), IRON, null, 'metal'); for (const [x, w, q] of [[0.150, 0.050, 0.044], [0.188, 0.016, 0.034]]) b.add(new THREE.CylinderGeometry(q, q, w, 18).rotateZ(Math.PI / 2), GOLD, xf(s * (arm + x), 0, 0), 'metal'); } put(beam, b); }
    this.pans = [-1, 1].map(s => { const p = new THREE.Group(), b = new Builder(20 + s); p.side = s; // a dish with a rolled rim, a stirrup round the end of the beam, a small weight below
      b.add(turn([[0, 0.112], [0.06, 0.112], [0.10, 0.118], [0.40, 0.130], [0.462, 0.146], [0.478, 0.158], [0.476, 0.170], [0.462, 0.172], [0.452, 0.164], [0.36, 0.1645], [0, 0.165]], 64, 0.008), GOLD, null, 'metal'); b.add(new THREE.TorusGeometry(0.33, 0.004, 6, 64).rotateX(Math.PI / 2), WORN, xf(0, 0.1645, 0), 'metal'); b.add(turn([[0, 0.075], [0.055, 0.075], [0.055, 0.088], [0.030, 0.098], [0.040, 0.113], [0, 0.113]], 24, 0.006), WORN, null, 'metal');
      for (const z of [-0.062, 0.062]) { b.add(new RoundedBoxGeometry(0.046, 0.205, 0.014, 2, 0.006), GOLD, xf(0, -0.018, z), 'metal'); b.add(new RoundedBoxGeometry(0.060, 0.022, 0.022, 1, 0.004), STEEL, xf(0, 0.044, z), 'metal'); } for (const y of [0.078, -0.115]) b.add(new RoundedBoxGeometry(0.046, 0.016, 0.138, 2, 0.006), GOLD, xf(0, y, 0), 'metal');
      b.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.16, 8), IRON, xf(0, -0.19, 0), 'metal'); b.add(turn([[0, -0.345], [0.030, -0.342], [0.058, -0.322], [0.060, -0.290], [0.034, -0.262], [0.016, -0.255], [0, -0.255]], 24, 0.010), GOLD, null, 'metal'); put(p, b); this.add(p); return p; });
    { const pin = this.pin = new THREE.Group(), b = new Builder(31), R = 0.32, ball = (a, c, n = 9) => Array.from({ length: n }, (_, i) => { const t = a + (c - a) * i / (n - 1); return [Math.max(0, Math.cos(t) * R), Math.sin(t) * R]; }), h = Math.PI / 2; b.add(turn([...ball(-h * 0.80, -0.115), ...ball(-0.115, 0.115, 2), ...ball(0.115, h * 0.80)], 56, 0.004), OAKL, null, 'wood'); // a turned knob of oak, a line of blue enamel, a pin of steel
      for (const s of [-1, 1]) { b.add(turn([[0, 0], [0.105, 0], [0.105, 0.014], [0.060, 0.034], [0.030, 0.040], [0, 0.040]], 28, 0.007), GOLD, xf(0, s * 0.301, 0, s < 0 ? Math.PI : 0), 'metal'); b.add(new THREE.TorusGeometry(R * 0.994, 0.0075, 6, 72).rotateX(Math.PI / 2), GOLD, xf(0, s * 0.036, 0), 'metal'); } b.glow(new THREE.CylinderGeometry(R * 1.004, R * 1.004, 0.062, 72, 1, true), '#2f7dff', null, 0.92); b.add(new THREE.CylinderGeometry(0.030, 0.018, 0.46, 18).translate(0, -0.54, 0), STEEL, null, 'metal'); b.add(new THREE.CylinderGeometry(0.044, 0.044, 0.030, 18).translate(0, -0.350, 0), GOLD, null, 'metal'); put(pin, b); pin.position.y = high + 0.66; pin.rotation.x = 0.16; pin.size = 0.64; this.add(pin); } this.set(0);
    ctx.on(dt => { if (this.goal == null) return; for (let i = 0; i < 2; i++) { const h = Math.min(dt, 0.05) / 2; this.v += ((this.goal - this.a) * 15 - this.v * 2.5) * h; this.a += this.v * h; } this.set(this.a); });
  }
  /** a = angle of the beam, positive when the right side goes down */
  set(a) { this.a = a; this.beam.rotation.z = -a; for (const p of this.pans) p.position.set(p.side * this.arm * Math.cos(a), this.high - p.side * this.arm * Math.sin(a), 0); return this; }
  /** the top of a plate (0 left, 1 right), in the space of the parent of the balance */
  plate(i, out = V(0, 0, 0)) { return out.copy(this.pans[i].position).setY(this.pans[i].position.y + 0.165).multiplyScalar(this.scale.x).add(this.position); }
  /** the pin jumps out like a cork */
  async pop() { const p = this.pin, a = p.position.clone(); await this.ctx.tween(0.75, (k, t) => { p.position.set(a.x - 0.35 * t, a.y + 3.4 * t - 2.6 * t * t, a.z + 1.9 * t); p.rotation.z = 2.6 * t; p.scale.setScalar(Math.max(0.001, 1 - Math.max(0, t - 0.55) / 0.45)); }, 'lin'); p.visible = false; }
  /** the beam draws back to its axis and the foot follows */
  async melt(dur = 0.6) { await this.ctx.tween(dur, k => { const s = Math.max(0.001, 1 - k); this.beam.scale.set(s, Math.max(0.001, 1 - k * k), Math.max(0.001, 1 - k * k)); this.pans.forEach(p => p.scale.setScalar(s)); this.foot.scale.set(1 - k * 0.999, s, 1 - k * 0.999); }, 'io'); this.visible = false; }
  dispose() { this.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
}

/** The waiting room: a wide shallow bowl turned in one piece of oak, oiled by many hands, one line of brass under its lip. Its origin is the middle of its lip. */
export class Bowl extends THREE.Group {
  constructor({ r = 0.95, deep = 0.36 } = {}) {
    super(); this.r = r; const h = -deep, b = new Builder(12); b.add(turn([[0, h - 0.055], [r * 0.34, h - 0.055], [r * 0.355, h - 0.02], [r * 0.42, h + 0.005], [r * 0.74, h * 0.70], [r * 0.955, h * 0.26], [r, -0.010], [r - 0.010, 0.012], [r - 0.045, 0.004], [r * 0.90, h * 0.24], [r * 0.70, h * 0.58], [r * 0.34, h + 0.060], [0, h + 0.045]], 88, 0.05), OAKL, null, 'wood');
    b.add(new THREE.TorusGeometry(r * 0.972, 0.011, 8, 110).rotateX(Math.PI / 2), GOLD, xf(0, -0.066, 0), 'metal'); this.add(b.build());
  }
  dispose() { this.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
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
