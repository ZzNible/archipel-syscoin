// The small things of the lessons: the fingerprint of a block, the lanterns of those who watch, a key, a hammer, and the signs that show a gesture.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, glow } from './kit.js';
import { uniforms, patch } from './env.js';
import { GLASS, MINT, once, lit, C, V, PRINT_GLSL } from './stage_base.js';

const porcelain = (o = {}) => patch(new THREE.MeshPhysicalMaterial({ color: '#fbf8f3', emissive: '#fff6ea', emissiveIntensity: 0.10, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, ...o }), { rim: 0.12 });
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** a profile with a soft edge: points [radius, height], every corner rounded by r */
export const soft = (pts, r = 0.02, n = 40) => { const P = []; pts.forEach(([x, y], i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return P.push([x, y]); const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(r, lu / 2, lv / 2); for (let j = 0; j <= 4; j++) { const t = j / 4, p = (1 - t) ** 2, q = 2 * t * (1 - t), s = t * t; P.push([(x + u[0] / lu * k) * p + x * q + (x + v[0] / lv * k) * s, (y + u[1] / lu * k) * p + y * q + (y + v[1] / lv * k) * s]); } }); return lathe(P, n); };

// ---------- the fingerprint of a block: a white tile with a drawing in the colour of the block ----------
export class Print extends THREE.Group {
  constructor({ kind = 'sys', seed = 1, size = 0.8 } = {}) {
    super(); this.isPrint = true; this.kind = kind; this.seed = seed; this.size = size; const u = this.u = { uSeed: { value: seed }, uInk: { value: C(GLASS[kind][0]) }, uSeen: { value: 1 }, uGlow: { value: 0 }, uWide: { value: 0.36 } };
    const m = this.m = patch(new THREE.MeshPhysicalMaterial({ color: '#fbfcff', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }), { rim: 0.15, uni: u, key: 'print', pars: `uniform float uSeed, uSeen, uGlow, uWide; uniform vec3 uInk; ${PRINT_GLSL}`, surf: 'if (vON.z > 0.6) { float k_ = inkOf(vOP.xy/uWide, uSeed)*uSeen; diffuseColor.rgb = mix(diffuseColor.rgb, uInk, k_); totalEmissiveRadiance += mix(vec3(0.34, 0.35, 0.37)*(1.0 - 0.45*uNight), uInk*(0.25 + uGlow), k_); } else { totalEmissiveRadiance += uInk*uGlow*0.25; }' });
    this.tile = new THREE.Mesh(once('st-tile', () => new RoundedBoxGeometry(1, 1, 0.16, 5, 0.075)), m); this.tile.scale.setScalar(size); this.add(this.tile); if (seed < 0) this.tile.onBeforeRender = () => { u.uWide.value = 0.42 * size * this.scale.x; }; // an exact drawing fills its tile at every size, as inside a block
  }
  /** its light 0..1, and how much of the drawing is there */
  glow(k) { this.u.uGlow.value = k; return this; } ink(k) { this.u.uSeen.value = k; return this; }
  dispose() { this.m.dispose(); }
}

// ---------- lanterns: one for each machine that watches. All of them in two draws ----------
/** off: porcelain and dark glass. Any other name or colour lights the glass */
const LAMP = { off: '#c3ccda', mint: MINT, blue: '#4b95ff', bad: '#ff5a6b' };
export class Lanterns extends THREE.Group {
  /** places: list of [x, y, z] (foot of each lantern) ; size = its height in metres */
  constructor(places, { size = 0.9, light = 'off' } = {}) {
    super(); this.isLanterns = true; this.size = size; const n = this.n = places.length;
    const shell = once('st-lamp', () => mergeGeometries([soft([[0, 0], [0.27, 0], [0.27, 0.07], [0.20, 0.11], [0, 0.11]], 0.025), soft([[0, 0.70], [0.235, 0.70], [0.235, 0.755], [0.12, 0.83], [0, 0.845]], 0.03), new THREE.TorusGeometry(0.115, 0.014, 10, 28, Math.PI).translate(0, 0.835, 0)].map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }))), glass = once('st-lampg', () => soft([[0, 0.10], [0.165, 0.10], [0.19, 0.20], [0.19, 0.60], [0.165, 0.71], [0, 0.71]], 0.05));
    this.mg = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22 }), { rim: 0.25, key: 'lamp', surf: 'float hi_ = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo_ = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), on_ = smoothstep(0.18, 0.6, (hi_ - lo_)/max(hi_, 1e-3)); totalEmissiveRadiance += diffuseColor.rgb*on_*(0.75 + 0.5*pow(max(dot(sysN, -sysV), 0.0), 2.0) + uNight*0.5);' });
    this.shell = new THREE.InstancedMesh(shell, once('st-lampm', porcelain), n); this.glass = new THREE.InstancedMesh(glass, this.mg, n); this.shell.castShadow = this.glass.castShadow = true; this.shell.frustumCulled = this.glass.frustumCulled = false; this.add(this.shell, this.glass);
    this.spots = places.map(p => { const o = new THREE.Object3D(); o.position.copy(V(p)); o.scale.setScalar(size); o.r = size * 0.3; this.add(o); return o; }); this.halos = this.spots.map(o => { const g = glow('#ffffff', size * 1.9, 0); g.position.copy(o.position).y += size * 0.42; g.raycast = () => {}; this.add(g); return g; });
    this.col = this.spots.map(() => C(LAMP.off)); this.k = this.spots.map(() => 0); for (let i = 0; i < n; i++) this.set(i, light); this.place();
  }
  /** one lantern takes a light: 'off' | 'mint' | 'blue' | 'bad' | a colour ; k = how far it is on the way */
  set(i, light = 'mint', k = 1) { const c = this.col[i].lerpColors(C(LAMP.off), C(LAMP[light] || light), light === 'off' ? 0 : k); this.k[i] = light === 'off' ? 0 : k; this.glass.setColorAt(i, c); this.glass.instanceColor.needsUpdate = true; const h = this.halos[i]; h.material.color.set(LAMP[light] || light); h.material.opacity = this.k[i] * 0.34; h.visible = this.k[i] > 0.01; return this; }
  all(light, k) { for (let i = 0; i < this.n; i++) this.set(i, light, k); return this; }
  /** after moving or scaling a spot */
  place() { this.spots.forEach((o, i) => { o.updateMatrix(); this.shell.setMatrixAt(i, o.matrix); this.glass.setMatrixAt(i, o.matrix); this.halos[i].position.copy(o.position).y += o.scale.y * 0.42; }); this.shell.instanceMatrix.needsUpdate = this.glass.instanceMatrix.needsUpdate = true; return this; }
  /** the middle of the glass of lantern i: for labels, targets and sparks */
  at(i, out = new THREE.Vector3()) { return out.copy(this.spots[i].position).setY(this.spots[i].position.y + this.spots[i].scale.y * 0.42); }
  dispose() { this.shell.dispose(); this.glass.dispose(); this.mg.dispose(); this.halos.forEach(h => h.material.dispose()); }
}

// ---------- a key: white, with a line of light in its head ----------
export class Key extends THREE.Group {
  constructor({ size = 1, light = '#3f8dff' } = {}) {
    super(); this.isKey = true; const g = once('st-key', () => mergeGeometries([new THREE.TorusGeometry(0.21, 0.062, 18, 48).translate(-0.36, 0, 0), new THREE.CapsuleGeometry(0.048, 0.60, 8, 18).rotateZ(Math.PI / 2).translate(0.16, 0, 0), new RoundedBoxGeometry(0.075, 0.20, 0.085, 4, 0.03).translate(0.26, -0.11, 0), new RoundedBoxGeometry(0.075, 0.145, 0.085, 4, 0.03).translate(0.40, -0.085, 0)].map(q => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })));
    this.shell = new THREE.Mesh(g, once('st-keym', porcelain)); this.m = lit(light, 0.9); this.heart = new THREE.Mesh(once('st-keyh', () => new THREE.TorusGeometry(0.128, 0.017, 12, 40).translate(-0.36, 0, 0)), this.m); this.add(this.shell, this.heart); this.scale.setScalar(size); this.r = 0.5 * size;
  }
  light(c, k = 0.9) { this.m.color.set(c); this.m.emissive.set(c); this.m.emissiveIntensity = k; return this; }
  dispose() { this.m.dispose(); }
}

// ---------- a hammer: porcelain head, oak handle, two lines of brass. Its origin is the face that strikes ----------
export class Hammer extends THREE.Group {
  constructor(S, { size = 1 } = {}) {
    super(); this.S = S; this.isHammer = true; const mat = (n, o) => once('st-ham' + n, () => patch(new THREE.MeshStandardMaterial(o), { rim: 0.12 })), put = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = true; this.arm.add(q); return q; }; this.arm = new THREE.Group(); this.add(this.arm); this.scale.setScalar(size);
    put(once('st-hamh', () => soft([[0, 0], [0.31, 0], [0.35, 0.05], [0.35, 0.15], [0.265, 0.24], [0.25, 0.46], [0.265, 0.68], [0.35, 0.77], [0.35, 0.87], [0.31, 0.92], [0, 0.92]], 0.045, 56)), once('st-keym', porcelain)); for (const y of [0.255, 0.665]) put(once('st-hamb' + y, () => new THREE.TorusGeometry(0.262, 0.014, 10, 48).rotateX(Math.PI / 2).translate(0, y, 0)), mat('brass', { color: '#cfb68b', roughness: 0.34, metalness: 0.45 }));
    put(once('st-hamo', () => new THREE.LatheGeometry(new THREE.SplineCurve([[0.066, 0.2], [0.062, 0.9], [0.076, 1.5], [0.088, 1.95], [0.080, 2.12]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30), 24).rotateZ(-Math.PI / 2).translate(0, 0.46, 0)), mat('oak', { color: '#cfa77b', roughness: 0.55 })); put(once('st-hamc', () => soft([[0, 0], [0.093, 0], [0.093, 0.10], [0.07, 0.15], [0, 0.16]], 0.03, 28).rotateZ(-Math.PI / 2).translate(2.08, 0.46, 0)), once('st-keym', porcelain));
    this.up = 1; let t = 0; S.ctx.on(dt => { t += dt; this.arm.position.y = Math.sin(t * 1.7) * 0.035 * this.up; this.arm.rotation.z = -0.24 * this.up + Math.sin(t * 1.3) * 0.012 * this.up; });
  }
  /** falls once on a point and comes back. onHit when it touches ; soft = it only skims, for a stroke that misses */
  async strike(to, onHit, { back = true, soft = false } = {}) {
    const c = this.S.ctx, id = this.turn = (this.turn || 0) + 1, a = (this.rest ||= this.position.clone()), s0 = this.position.clone(), b = V(to), h = a.clone().add(new THREE.Vector3(0.05, soft ? 0.12 : 0.42, 0)), go = (dur, f, e) => c.tween(dur, k => { if (id === this.turn) f(k); }, e); if (soft) b.lerp(a, 0.55);
    await go(0.17, k => { this.position.lerpVectors(s0, h, k); this.up = 1 + 0.9 * k; }, 'out'); await go(0.12, k => { this.position.lerpVectors(h, b, k); this.up = 1.9 * (1 - k) + (soft ? 0.6 * k : 0); }, 'in'); if (id !== this.turn) return this; onHit?.();
    const r = b.clone().lerp(a, 0.3); await go(0.16, k => { this.position.lerpVectors(b, r, k); this.up = 0.35 * k + (soft ? 0.6 * (1 - k) : 0); }, 'out'); if (back) await go(0.55, k => { this.position.lerpVectors(r, a, k); this.up = 0.35 + 0.65 * k; }, 'io'); return this;
  }
  dispose() {}
}

// ---------- signs: they always face the eye and lie over everything ----------
const FACE = /* glsl */`uniform float uR; varying vec2 vP; void main(){ vP = position.xy; vec4 m = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy*uR*length(modelMatrix[0].xyz); gl_Position = projectionMatrix*m; }`;
/** The closing ring of a strike. r = radius of the outline that waits, .set(k): 1 = far, 0 = it touches, below 0 = too late */
export class Aim extends THREE.Mesh {
  constructor(r = 1) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...uniforms, uR: { value: r * 2.5 }, uD: { value: 1 }, uOk: { value: 0 }, uK: { value: 1 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uD, uOk, uK; varying vec2 vP; float ring(float r, float R, float w, float f){ return smoothstep(w + f, w, abs(r - R)); }
    void main(){ float r = length(vP)*2.5, f = fwidth(r)*1.2, R = 1.0 + uD*1.35; vec3 mint = vec3(0.10, 0.80, 0.56); float wait = ring(r, 1.0, 0.020, f), move = ring(r, R, 0.034, f)*smoothstep(1.0, 0.75, uD), dark = exp(-pow((r - 1.0)*9.0, 2.0))*0.24 + exp(-pow((r - R)*7.0, 2.0))*0.28*smoothstep(1.0, 0.7, uD); float a = max(max(wait*0.92, move), dark); vec3 c = mix(vec3(0.05, 0.10, 0.22), mix(vec3(1.0), mint, uOk), max(wait, move)/max(a, 1e-3)); a *= uK; if (a < 0.004) discard; gl_FragColor = vec4(c, a); }` })); this.frustumCulled = false; this.renderOrder = 8; this.raycast = () => {}; }
  set(k, ok = 0) { this.material.uniforms.uD.value = k; this.material.uniforms.uOk.value = ok; return this; } show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.material.dispose(); }
}
/**
 * The dial of a strike: a thin ring, one arc on it is the target, a needle turns. All angles in turns, 0 = top, clockwise.
 * .set(needle, target, half width of the target, 1 if the needle is in it)
 */
export class Dial extends THREE.Mesh {
  constructor(r = 1) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...uniforms, uR: { value: r * 1.5 }, uA: { value: 0 }, uT: { value: 0.5 }, uW: { value: 0.1 }, uIn: { value: 0 }, uK: { value: 1 }, uHit: { value: 0 }, uDraw: { value: 1 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uA, uT, uW, uIn, uK, uHit, uDraw; varying vec2 vP; vec2 dir(float a){ a *= 6.28318; return vec2(sin(a), cos(a)); }
    float bar(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d*clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0)); }
    void main(){ vec2 p = vP*1.5; float r = length(p), f = fwidth(r)*1.2, g = atan(p.x, p.y)/6.28318; g = fract(g); vec3 blue = vec3(0.12, 0.42, 1.0), mint = vec3(0.06, 0.74, 0.52), night = vec3(0.04, 0.10, 0.24);
      float R = 1.0 + uHit*0.32, on = step(g, uDraw), ring = smoothstep(0.013 + f, 0.013, abs(r - R))*on, d = abs(fract(g - uT + 0.5) - 0.5), arc = d < uW ? abs(r - R) : min(length(p - dir(uT - uW)*R), length(p - dir(uT + uW)*R)); arc = smoothstep(0.052 + f, 0.052, arc)*smoothstep(0.75, 1.0, uDraw);
      float trail = fract(uA - g); trail = smoothstep(0.13, 0.0, trail)*smoothstep(0.030 + f, 0.030, abs(r - R))*0.75; float nd = bar(p, dir(uA)*0.86, dir(uA)*1.14), needle = smoothstep(0.034 + f, 0.034, nd), edge = smoothstep(0.066 + f, 0.066, nd), sh = exp(-pow(max(abs(r - R) - 0.01, 0.0)*11.0, 2.0))*0.20*on + exp(-pow(max(nd - 0.05, 0.0)*13.0, 2.0))*0.22; float gone = 1.0 - uHit; trail *= gone; needle *= gone; edge *= gone; sh *= gone;
      vec3 c = night; float a = sh; c = mix(c, vec3(1.0), ring); a = max(a, ring*0.95); vec3 tc = mix(blue, mint, uIn); c = mix(c, tc, arc); a = max(a, arc); c = mix(c, vec3(1.0), trail*(1.0 - arc*0.35)); a = max(a, trail); c = mix(c, night, edge); a = max(a, edge); c = mix(c, vec3(1.0), needle); a = max(a, needle); a *= uK; if (a < 0.004) discard; gl_FragColor = vec4(c, a); }` })); this.frustumCulled = false; this.renderOrder = 8; this.raycast = () => {}; }
  set(a, t, w, hit = 0) { const u = this.material.uniforms; u.uA.value = a; u.uT.value = t; u.uW.value = w; u.uIn.value = hit; return this; }
  /** the ring draws itself, 0..1 */ draw(k) { this.material.uniforms.uDraw.value = k; return this; } /** it opens and leaves */ hit(k) { this.material.uniforms.uHit.value = k; return this; } show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.material.dispose(); }
}
/** The finger that shows what to do: one clear dot, with a ring that fills when it has to stay down */
export class Finger extends THREE.Mesh {
  constructor(r = 0.3) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uR: { value: r * 2 }, uDown: { value: 0 }, uFill: { value: 0 }, uK: { value: 0 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uDown, uFill, uK; varying vec2 vP;
    // a clear disc with a blue rim: it reads on pale stone as well as on blue glass. Pressed, it shrinks and fills; held, a second ring fills around it
    void main(){ float r = length(vP)*2.0, f = fwidth(r)*1.3, R = 0.78 - 0.16*uDown, a = smoothstep(R + f, R - f, r), rim = smoothstep(f, -f, abs(r - R + 0.055) - 0.055), sh = exp(-pow(max(r - R, 0.0)*3.2, 1.4))*0.26, ang = atan(vP.x, vP.y)/6.28318; ang = ang < 0.0 ? ang + 1.0 : ang;
      float w = uDown*(uFill > 0.0 ? step(ang, uFill) : 0.0)*smoothstep(f, -f, abs(r - R - 0.24) - 0.05); vec3 blue = vec3(0.12, 0.42, 1.0); float fill = 0.62 + 0.10*uDown, o = max(max(a*mix(fill, 1.0, rim), w), sh*(1.0 - a)); vec3 c = a > 0.0 || w > 0.0 ? mix(mix(vec3(1.0), blue, 0.30*uDown), blue, max(rim, w*(1.0 - a))) : vec3(0.03, 0.08, 0.20); o *= uK; if (o < 0.004) discard; gl_FragColor = vec4(c, o); }` })); this.frustumCulled = false; this.renderOrder = 12; this.raycast = () => {}; this.show(0); }
  show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; } press(k, fill = 0) { this.material.uniforms.uDown.value = k; this.material.uniforms.uFill.value = fill; return this; }
  dispose() { this.material.dispose(); }
}
