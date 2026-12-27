// What is made of light on the open sea, and nothing else. ONE thin thread with a few pearls, close to the water: it links the islands already visited, always the
// short way around the bay, so that it never crosses anything. And ONE tall ray, that says where to go. Both face the eye, stay as thin as a hair at any distance, and melt into the haze.
import { THREE } from './core/kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { heightAt, ISLES, ORDER } from './world.js';
import { clamp, damp, lerp, smooth } from './core/noise.js';

const TAU = Math.PI * 2, L = ORDER.length - 1, SEG = 44, SMALL = 4, Y = 1.3, /** size of a dot of the screen, seen from one metre */ px = { value: 0.0015 }, still = { value: 0 };

/** how far from the middle the thread runs in each direction: some metres in front of the beaches, one calm curve in between */
function shore() {
  const N = 240, far = 111, near = 86, w = 12, R = Array.from({ length: N }, (_, i) => { const a = i / N * TAU; let r = near; while (r < far && heightAt(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)) < -1.3) r += 1; return r; });
  let S = R.map((_, i) => { let m = far; for (let k = -w; k <= w; k++) m = Math.min(m, R[(i + k + N) % N]); return m; }); for (let p = 0; p < 2; p++) S = S.map((_, i) => { let s = 0; for (let k = -w / 2; k <= w / 2; k++) s += S[(i + k + N) % N]; return s / (w + 1); }); // the mean never goes further out than the smallest of its neighbours
  return a => { const u = ((a / TAU) % 1 + 1) % 1 * N, i = Math.floor(u); return lerp(S[i % N], S[(i + 1) % N], u - i); };
}
const angle = k => Math.atan2(ISLES[k].p[1], ISLES[k].p[0]), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** the way from each island to the next one: arcs of the bay, and for the last one a turn towards the middle */
function ways() {
  const S = shore(), at = a => { const r = S(a); return new THREE.Vector3(Math.cos(a) * r, Y, Math.sin(a) * r); };
  return ORDER.slice(0, L).map((k, i) => { const a = angle(k), b = ORDER[i + 1]; if (Math.hypot(...ISLES[b].p) > 60) { const d = wrap(angle(b) - a); return new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, j) => at(a + d * j / 12)), false, 'centripetal'); } let r = S(a); while (r > 60 && heightAt(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5)) < -1.3) r--; const A = at(a), B = new THREE.Vector3(Math.cos(a) * r, Y, Math.sin(a) * r); return new THREE.LineCurve3(A, B); });
}

/** a ribbon turned towards the eye. r = half the width of its heart, never less than a hair; WIDE = how much further its halo goes */
const WIDE = 7, VERT = /* glsl */`attribute vec3 aT; attribute vec4 aS; uniform float uPx, uW; varying vec4 vS; varying vec3 vP;
void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vec3 e = cameraPosition - w.xyz, n = cross(aT, e); float l = length(n), r = max(uW, uPx*length(e)*0.62); w.xyz += (l > 1e-4 ? n/l : vec3(0.0, 1.0, 0.0))*aS.x*r*${WIDE}.0; vS = aS; vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const HEAD = /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}\nvarying vec4 vS; varying vec3 vP; uniform float uK, uStill; `, END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const line = (frag, uni) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uPx: px, uStill: still, uK: { value: 1 }, uW: { value: 0.04 }, ...uni }, vertexShader: VERT, fragmentShader: HEAD + frag + END });
/** points, their direction and what the shader wants to know about them: side, metres since the beginning, part of the way, number of the link */
function strip(list) {
  const pos = [], dir = [], s = [], ix = []; list.forEach(([c, n], i) => { const len = c.getLength(), p = new THREE.Vector3(), t = new THREE.Vector3(), o = pos.length / 3; for (let j = 0; j <= n; j++) { const u = j / n; c.getPointAt(u, p); c.getTangentAt(u, t); for (const q of [-1, 1]) { pos.push(p.x, p.y, p.z); dir.push(t.x, t.y, t.z); s.push(q, u * len, u, i); } if (j < n) { const k = o + j * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 4)); g.setIndex(ix); return g;
}

/**
 * The thread between the islands, with its pearls: a larger one in front of each island that is lit, small ones on the way to the next. It belongs to the voyage: it steps aside during
 * a chapter, a challenge or a race, where a second chain would read as part of the puzzle, and stays for the last chapter, whose ride follows it.
 */
export class LightChain {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.k = 1; /** null: decided by the game mode */ this.hush = null; this.go = new Array(L).fill(0); this.want = new Array(L + 1).fill(0); this.big = new Array(L + 1).fill(0);
    const W = this.ways = ways(); this.mat = line(/* glsl */`uniform float uGo[${L}];
void main(){ float go = uGo[int(vS.w + 0.5)]; if (vS.z > go || go <= 0.0) discard; float x = abs(vS.x)*${WIDE}.0, heart = smoothstep(1.5, 0.45, x), halo = exp(-x*x*0.13)*smoothstep(${WIDE}.0, ${WIDE - 2}.0, x), g = (fract(vS.y/70.0 - uTime*0.085) - 0.5)*8.0;
  float tip = go < 1.0 ? exp((vS.z - go)*30.0) : 0.0, run = exp(-g*g)*(1.0 - uStill), l = max(run*0.65, tip); vec3 v = vP - cameraPosition; float d = length(v); vec4 h = sysHaze(v/d, d, cameraPosition.y);
  vec3 c = mix(vec3(0.56, 0.80, 1.0), vec3(1.0), heart)*(1.0 + 0.2*uNight + l*0.7); gl_FragColor = vec4(mix(c, h.rgb, h.w*0.55), (heart*0.92 + halo*(0.12 + 0.20*uNight + 0.34*l))*uK*(1.0 - h.w*0.5));`, { uGo: { value: this.go } });
    this.line = new THREE.Mesh(strip(W.map(c => [c, SEG])), this.mat); this.line.renderOrder = 2; this.at = []; W.forEach((c, i) => { this.at.push({ i, u: 0, big: true, p: c.getPointAt(0) }); for (let j = 1; j <= SMALL; j++) { const u = j / (SMALL + 1); if (i < L - 1 || j === 2) this.at.push({ i, u: i < L - 1 ? u : 0.5, p: c.getPointAt(i < L - 1 ? u : 0.5) }); } }); this.at.push({ i: L, u: 0, big: true, p: W[L - 1].getPointAt(1) });
    // the pearls: white nacre, the same light as the payments of the lessons
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 22), new THREE.ShaderMaterial({ uniforms: { ...uniforms, uK: this.mat.uniforms.uK }, vertexShader: 'varying vec3 vN, vP; void main(){ vec4 w = modelMatrix*instanceMatrix*vec4(position, 1.0); vN = normal; vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}\nvarying vec3 vN, vP; uniform vec3 uKeyDir, uKeyCol; void main(){ vec3 n = normalize(vN), v = vP - cameraPosition; float dist = length(v); v /= dist; vec3 rf = reflect(v, n); float day = 1.0 - uNight, sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)), l = dot(n, uKeyDir)*0.5 + 0.5, rm = pow(1.0 - max(-dot(v, n), 0.0), 3.0); vec3 sc = uKeyCol/max(sun, 1e-3), c = mix(vec3(0.56, 0.66, 0.84), vec3(1.0), smoothstep(0.05, 0.85, l*0.65 + n.y*0.175 + 0.175))*mix(vec3(1.0), sc, 0.35)*mix(0.86, 1.02, day);
  c *= mix(vec3(1.0), 0.84 + 0.28*(0.5 + 0.5*cos(6.2832*(rm*0.8 + n.y*0.22 + vec3(0.02, 0.30, 0.62)))), 0.6); // mother-of-pearl
  c = mix(c, skyBase(vec3(rf.x, abs(rf.y), rf.z)), 0.05 + 0.35*rm) + pow(max(dot(rf, uKeyDir), 0.0), 90.0)*0.7*mix(vec3(1.0), sc, 0.4) + vec3(0.10, 0.16, 0.26)*uNight; vec4 h = sysHaze(v, dist, cameraPosition.y); gl_FragColor = vec4(mix(c, h.rgb, h.w*0.8), 1.0);${END}` }), this.at.length);
    for (const m of [this.line, this.beads]) { m.frustumCulled = false; m.userData.noPick = true; this.g.add(m); } this.m = new THREE.Matrix4(); this.place();
  }
  /** rest(true) hides the thread, rest(false) shows it, rest() gives the choice back to the game mode */
  rest(v = null) { this.hush = v; }
  /** done[i]: the island number i is lit. The thread leaves it and grows as far as the next one */
  show(done, instant) { done.forEach((d, i) => { this.want[i] = d ? 1 : 0; if (instant || !d) { this.big[i] = this.want[i]; if (i < L) this.go[i] = this.want[i]; } }); this.dirty = true; }
  clear() { this.show(this.want.map(() => 0), true); }
  place() { const w = smooth(0, 1, this.k); this.at.forEach((b, j) => { const s = b.big ? this.big[b.i] : clamp((this.go[b.i] - b.u) * 9), k = s * s * (3 - 2 * s) * w, r = Math.max(1e-4, (b.big ? 0.95 : 0.40) * (k < 1 ? k * (1.5 - 0.5 * k) : 1)); this.beads.setMatrixAt(j, this.m.makeScale(r, r, r).setPosition(b.p)); }); this.beads.instanceMatrix.needsUpdate = true; }
  update(dt, t, app = globalThis.__game) {
    const c = app?.camera; if (c) px.value = 2 * Math.tan(c.fov * Math.PI / 360) / innerHeight; still.value = app?.reduced ? 1 : 0; const off = this.hush ?? (!!app?.game || app?.mode === 'level' && (app.level?.id !== 'observatoire' || !!app.ctx?.defi)), k = clamp(this.k + (off ? -dt * 2.2 : dt * 1.1)); let move = this.dirty || k !== this.k; this.k = k; this.dirty = false;
    for (let i = 0; i <= L; i++) { if (this.big[i] < this.want[i]) { this.big[i] = Math.min(1, this.big[i] + dt * 1.6); move = true; } else if (i < L && this.go[i] < this.want[i]) { this.go[i] = Math.min(1, this.go[i] + dt * (app?.reduced ? 9 : 0.36)); move = true; } }
    this.g.visible = k > 0 && this.want.some(Boolean); if (!this.g.visible) return; this.mat.uniforms.uK.value = smooth(0, 1, k); this.line.visible = this.go.some(v => v > 0); if (move) this.place();
  }
}

/** the ray: a hair of light above the place to go to, a little blue on its edges so that a bright sky does not swallow it, and a pearl of light that comes down along it now and then */
export class Ray {
  constructor(scene) {
    const H = this.H = 150; this.mat = line(/* glsl */`
void main(){ float x = abs(vS.x)*${WIDE}.0, u = vS.z, heart = smoothstep(1.35, 0.55, x), edge = smoothstep(2.9, 1.5, x)*(1.0 - heart), halo = exp(-x*x*0.075)*smoothstep(${WIDE}.0, ${WIDE - 3}.0, x), f = smoothstep(0.0, 0.10, u)*pow(1.0 - u, 0.85);
  float q = fract(uTime*0.11)*1.7, s = (u - 1.0 + q)*${H}.0, dot_ = (s > 0.0 ? exp(-s*0.10) : exp(s*0.9))*smoothstep(1.02, 0.85, q)*(1.0 - uStill); vec3 v = vP - cameraPosition; float d = length(v), day = 1.0 - uNight; vec4 h = sysHaze(v/d, d, cameraPosition.y);
  vec3 c = mix(vec3(0.27, 0.62, 0.90), vec3(1.0), clamp(heart + halo*0.4*uNight, 0.0, 1.0))*(1.0 + 0.25*uNight + dot_*0.8); float a = heart*0.95 + edge*(0.42*day + 0.25) + halo*(0.10 + 0.16*uNight + 0.45*dot_); gl_FragColor = vec4(mix(c, h.rgb, h.w*0.35), clamp(a, 0.0, 1.0)*f*uK*(1.0 - h.w*0.25));`, { uW: { value: 0.16 } });
    this.g = new THREE.Mesh(strip([[new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, H, 0)), 24]]), this.mat); this.g.frustumCulled = false; this.g.renderOrder = 3; this.g.visible = false; this.g.userData.noPick = true; scene.add(this.g); this.k = 0; this.to = new THREE.Vector3(); this.want = null;
  }
  /** over which point of the world, or null. It never jumps: it goes out, then comes back over the new place */
  aim(p) { this.want = p; }
  update(dt, eye) {
    const w = this.want, moved = w && this.to.distanceToSquared(w) > 1; if (moved && this.k < 0.02) this.to.copy(w); const d = Math.hypot(this.to.x - eye.x, this.to.z - eye.z), on = w && !moved ? clamp((d - 74) / 56) : 0; this.k = damp(this.k, on, on < this.k ? 5 : 2.2, dt); this.g.visible = this.k > 0.012; this.g.position.copy(this.to); this.mat.uniforms.uK.value = this.k;
  }
}
