// The pieces of the challenge: two towers of glass storeys, thin lines of light, and the tube where a coin melts to pay. Nothing else is on the screen.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE } from '../core/kit.js';
import { uniforms, patch, SKY_GLSL, HAZE_GLSL } from '../core/env.js';
import { clamp } from '../core/noise.js';
import { GLASS, MINT, C, once } from '../core/stage_base.js';
import { Coin } from '../levels/jumeaux_parts.js';

/** height of one floor, of the glass, depth ; a thin gap stays between two floors, and the thread goes through it */
export const FLOOR = 1.16, BODY = 1.0, DEEP = 1.34;
const H = FLOOR, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), O = new THREE.Vector3(), CL = new THREE.Color(), FRONT = DEEP / 2;
export const BLUE = '#2f7dff', VIO = '#8a5cf0', GO = '#12b985', BRASS = '#ffb72e', STOP = '#e0283f';

// ---------- a storey: the glass of the lesson, of any width, with round corners that never stretch ----------
const VERT = /* glsl */`attribute vec4 aA, aB; varying vec3 vO, vN, vWP, vC, vWN, vB; varying vec4 vA, vI;
void main(){ vA = aA; vI = aB; float w = aA.x; vB = vec3(w, ${BODY.toFixed(2)}, ${DEEP.toFixed(2)})*0.5; vec3 p = position; p.x += sign(p.x)*(w - 1.0)*0.5; vO = p; vN = normal; mat4 m = modelMatrix*instanceMatrix; m[0] /= w; vec4 q = m*vec4(p, 1.0); vWP = q.xyz; vWN = normalize(mat3(m)*normal); vC = (inverse(m)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*q; }`;
const FRAG = /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vN, vWP, vC, vWN, vB; varying vec4 vA, vI; uniform vec3 uA, uB, uC, uOa, uOb, uOc, uKeyDir, uKeyCol, uBounce; uniform sampler2D uDig; uniform float uSide;
float h1(float s){ return fract(sin(s*91.7 + 12.3)*43758.5453); }
vec3 look(vec3 d){ vec3 g = uBounce*1.5 + uLow*0.22; return d.y > 0.0 ? skyBase(d) : mix(skyBase(vec3(d.x, 0.02, d.z))*0.9, g, smoothstep(0.0, -0.45, d.y)); }
float out3(vec3 o, vec3 r, vec3 b, out vec3 n){ vec3 q = (b - o*sign(r))/(abs(r) + 1e-4); float t = max(min(q.x, min(q.y, q.z)), 0.0); n = normalize(vec3(q.x <= t + 1e-5 ? 1.0 : 0.0, q.y <= t + 1e-5 ? 1.0 : 0.0, q.z <= t + 1e-5 ? 1.0 : 0.0)*sign(r)); return t; }
float seam(vec3 e, vec3 b){ vec3 a = abs(e) - b + 0.075; float m = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); return smoothstep(0.0, 0.055, m); }
void main(){
  float day = 1.0 - uNight, off = vI.w, gold = vA.z, sd = floor(vI.x*32.0 + 0.5)/32.0; /* the same value on the whole face: a difference too small to see would scatter the drawing */ vec3 a = mix(uA, uOa, off), b = mix(uB, uOb, off), c3 = mix(uC, uOc, off), B = vB - 0.016, n = normalize(vN), rd = normalize(vO - vC), wn = normalize(vWN), wv = normalize(vWP - cameraPosition), an = abs(n); float mx = max(an.x, max(an.y, an.z)), nv = max(-dot(rd, n), 0.0), fz = 0.035 + 0.75*pow(1.0 - nv, 5.0);
  vec3 fl = vec3(an.x >= mx ? sign(n.x) : 0.0, an.y >= mx && an.x < mx ? sign(n.y) : 0.0, an.z >= mx && an.x < mx && an.y < mx ? sign(n.z) : 0.0), r = refract(rd, normalize(mix(fl, n, 0.35)), 1.0/1.33), o = clamp(vO, -B, B), n1, n2; float t = out3(o, r, B, n1), len = t; vec3 e = o + r*t, x = refract(r, -n1, 1.33), lit; float sm = seam(e, B);
  if (dot(x, x) < 0.01) { vec3 r2 = reflect(r, n1); float t2 = out3(e, r2, B, n2); len += t2; x = refract(r2, -n2, 1.33); if (dot(x, x) < 0.01) x = r2; sm = max(sm, seam(e + r2*t2, B)*0.5); lit = look(x)*0.9; } else lit = look(x);
  float mid = (o.y + r.y*t*0.5)/vB.y, grey = dot(lit, vec3(0.3, 0.55, 0.15)); lit = mix(lit, vec3(grey), 0.6);
  vec3 body = lit*pow(max(a, vec3(0.012)), vec3((min(len, 2.4) + 0.12)*0.62))*1.12; body += b*(0.16 + 0.22*uNight) + a*(0.05 + 0.30*smoothstep(-0.7, 1.0, mid)*(0.55 + 0.45*day))*0.62; body += c3*sm*0.15;
  // light gathers on the floor of the glass
  if (n1.y < -0.5) { vec2 q = (e.xz + uKeyDir.xz/max(uKeyDir.y, 0.35)*0.16)/vec2(vB.x*0.8, 0.5); body += (a*0.75 + c3*0.35)*exp(-dot(q, q)*1.8)*0.36*(0.25 + 0.75*day); }
  float F = -vB.y + 0.15, tb = r.y < -1e-3 ? (F - o.y)/r.y : -1.0; if (tb > 0.0 && tb < t) body = mix(body, body*0.90 + c3*0.05, 0.8);
  // the thread goes through, from floor to floor
  { vec3 cx = cross(r, vec3(0.0, 1.0, 0.0)); float d = abs(dot(o, cx))/max(length(cx), 1e-3); body += (a*0.45 + c3*0.5)*(exp(-pow(d*60.0, 2.0))*0.30 + exp(-d*13.0)*0.05)*(1.0 - off); }
  // a few payments rest inside
  float best = 1e3, gi = 0.0; vec3 hn = vec3(0.0); float hg = 0.0; for (int i=0;i<3;i++) { float f = float(i), u = h1(sd + f*3.1), R = 0.135 + 0.03*h1(sd + f*5.7); vec3 q = vec3((f - 1.0)*0.56 + 0.12 + (u - 0.5)*0.18, F + R, (h1(sd + f*7.9) - 0.5)*0.4); bool g = i == 1 && gold > 0.0; if (g) { R = mix(R, 0.20, gold); q = vec3(0.0, F + R, 0.12); } if (abs(q.x) > vB.x - 0.24 || (u > 0.8 && !g) || (vB.x < 0.7 && !g)) continue; vec3 oc = o - q; float k = dot(oc, r), h = k*k - dot(oc, oc) + R*R; if (g) { vec3 cp = oc - r*min(k, 0.0); gi = exp(-max(length(cp) - R, 0.0)*7.0)*gold; } if (h > 0.0) { float s = -k - sqrt(h); if (s > 0.0 && s < best) { best = s; hn = (oc + r*s)/R; hg = g ? gold : 0.0; } } }
  if (best < t) { float w = clamp(dot(hn, uKeyDir)*0.5 + hn.y*0.25 + 0.38, 0.0, 1.0); vec3 p = mix(mix(vec3(0.46, 0.54, 0.74), vec3(1.04, 1.03, 1.0), smoothstep(0.05, 0.95, w))*(a*0.42 + 0.66), mix(vec3(0.62, 0.20, 0.006), vec3(1.2, 0.82, 0.26), smoothstep(0.05, 0.95, w)), hg)*mix(0.74, 1.0, day); vec3 rh = reflect(r, hn); p += smoothstep(0.95, 0.99, max(dot(rh, uKeyDir), 0.0))*0.5; float hide = max((1.0 - exp(-best*0.5))*0.55, 1.0 - smoothstep(0.945, 0.99, mx)); body = mix(p, body, clamp(hide + off*0.35, 0.0, 1.0)); }
  body += vec3(1.0, 0.50, 0.08)*gi*0.34;
  vec3 rf = reflect(wv, wn), sc = uKeyCol/max(max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)), 1e-3), c = mix(body, look(vec3(rf.x, abs(rf.y), rf.z)), fz); c += sc*pow(max(dot(rf, uKeyDir), 0.0), 420.0)*1.4;
  float band = smoothstep(0.997, 0.90, mx), aa = fwidth(mx) + 0.004, line = smoothstep(0.775 + aa, 0.775 - aa, mx), up = smoothstep(-0.35, 0.8, wn.y); vec3 ed = mix(c3, vec3(1.0, 0.62, 0.12), gold); c = mix(c, c*1.10 + c3*0.10, band*(0.35 + 0.65*up)); c = mix(c, ed*mix(0.72, 1.0, day) + 0.14*(1.0 - gold), line*mix(0.20 + 0.50*up, 0.9, gold)); c = mix(c, vec3(0.16, 0.95, 0.66)*1.1, clamp(-vA.y, 0.0, 1.0)*max(line, band*0.25)); c += (a*0.5 + 0.5)*max(vA.y, 0.0)*(0.24 + 0.5*line);
  // its number, engraved in the corner
  vec2 u = (vO.xy - vec2(-vB.x + 0.16, vB.y - 0.45))/vec2(0.185, 0.34), gx = dFdx(u)*vec2(0.1, 1.0), gy = dFdy(u)*vec2(0.1, 1.0);
  if (vI.y > 0.5 && n.z > 0.9 && !(gold > 0.0 && vB.x < 0.7)) { float k = floor(vI.y + 0.5), N = k > 99.5 ? 3.0 : k > 9.5 ? 2.0 : 1.0;  float i = floor(u.x); if (i >= 0.0 && i < N && u.y > 0.0 && u.y < 1.0) { float d = floor(mod(k/pow(10.0, N - 1.0 - i) + 0.001, 10.0)); c = mix(c, vec3(0.99), textureGrad(uDig, vec2((d + clamp(fract(u.x), 0.04, 0.96))/10.0, u.y), gx, gy).a*0.92*smoothstep(0.62, 0.8, vB.x*2.0)); } }
  float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(wv, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*0.45); if (any(isnan(c)) || any(isinf(c))) c = b;
  gl_FragColor = vec4(min(c, vec3(8.0)), vI.z);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const digits = () => once('jy-dig', () => { const c = document.createElement('canvas'); c.width = 640; c.height = 118; const x = c.getContext('2d'); x.font = '620 100px "Google Sans Flex Rounded", sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(String(i), 32 + i * 64, 64); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
// ---------- lines: the outline of a place, a thread, an arrow that goes down ----------
const LINE = [/* glsl */`attribute vec4 aL; attribute vec3 aC; varying vec2 vP; varying vec4 vL; varying vec3 vCol; uniform float uH; void main(){ vL = aL; vCol = aC; vP = position.xy*aL.xy; mat4 m = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix; vec3 p = position; if (aL.z > 0.5 && aL.z < 1.5) { vec4 c = m*vec4(0.0, 0.0, 0.0, 1.0); float k = max(1.0, 3.0/(min(aL.x, aL.y)*projectionMatrix[1][1]/c.w*uH*0.5)); if (aL.x > aL.y) p.y *= k; else p.x *= k; } /* a thread is never thinner than three pixels */ gl_Position = m*vec4(p, 1.0); }`, /* glsl */`varying vec2 vP; varying vec4 vL; varying vec3 vCol;
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d*clamp(dot(q, d)/dot(d, d), 0.0, 1.0)); }
void main(){ float w = fwidth(vP.x) + fwidth(vP.y) + 1e-5, d, k; vec3 c = vCol; vec2 h = vL.xy*0.5; if (vL.z < 0.5) { vec2 q = abs(vP) - h + 0.16; d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.13) - 0.019; k = smoothstep(w*0.7, -w*0.7, d); }
  else if (vL.z < 1.5) { float r = min(h.x, h.y); vec2 q = abs(vP) - h + r; d = length(max(q, 0.0))/r; k = smoothstep(1.0, 0.72, d); c = mix(vCol, vec3(1.0), smoothstep(0.62, 0.15, d)*0.8); }
  else { d = min(seg(vP, vec2(-0.36, 0.16), vec2(0.0, -0.16)), seg(vP, vec2(0.36, 0.16), vec2(0.0, -0.16))) - 0.075; k = smoothstep(w*0.7, -w*0.7, d); }
  k *= vL.w; if (k < 0.004) discard; gl_FragColor = vec4(c, k);
  #include <colorspace_fragment>
}`];
const storey = () => once('jy-box', () => new RoundedBoxGeometry(1, BODY, DEEP, 4, 0.125));

/** All the storeys of both towers, the pair that swings, the pieces that fall, and the lines: a handful of draw calls whatever the height */
class Stack {
  constructor(cap) {
    const g = this.group = new THREE.Group(), inst = (geo, mat, n, attrs, cast) => { const q = geo.clone(), m = new THREE.InstancedMesh(q, mat, n); for (const [k, s] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!cast; m.count = 0; m.raycast = () => {}; g.add(m); return m; };
    const old = GLASS.old.map(C), mat = (kind, soft) => { const T = GLASS[kind].map(C); return new THREE.ShaderMaterial({ uniforms: { ...uniforms, uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uOa: { value: old[0] }, uOb: { value: old[1] }, uOc: { value: old[2] }, uDig: { value: digits() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: soft, depthWrite: !soft }); }, at = [['aA', 4], ['aB', 4]];
    this.full = ['sys', 'nevm'].map(k => inst(storey(), mat(k, false), cap, at, true)); this.pale = ['sys', 'nevm'].map(k => inst(storey(), mat(k, true), 24, at, false)); this.pale.forEach(m => { m.renderOrder = 3; });
    this.line = inst(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uH: { value: innerHeight } }, vertexShader: LINE[0], fragmentShader: LINE[1] }), 260, [['aL', 4], ['aC', 3]], false); this.line.renderOrder = 4; this.begin();
  }
  begin() { this.line.material.uniforms.uH.value = innerHeight; for (const m of [...this.full, ...this.pale, this.line]) m.count = 0; }
  /** one storey. side 0 = Core, 1 = NEVM; y = its underside; w = its width; o: { z, rot, rx, lit (negative: a green edge), gold 0..1, off 0..1 = grey glass, a = opacity, n = number, sq = squash } */
  put(side, x, y, w, { z = 0, rot = 0, rx = 0, lit = 0, gold = 0, off = 0, a = 1, n = 0, sq = 1, k = 1, seed = 0 } = {}) {
    const m = a < 0.995 ? this.pale[side] : this.full[side], i = m.count; if (i >= m.instanceMatrix.count || a < 0.004) return; m.count++; Q.setFromEuler(E.set(rx, 0, rot)); O.set(0, BODY / 2 * sq + (H - BODY) / 2, 0).multiplyScalar(k).applyQuaternion(Q);
    const ww = w * (1.6 - 0.6 * sq); M.compose(P.set(x + O.x, y + O.y, z + O.z), Q, S.set(ww * k, sq * k, k)); m.setMatrixAt(i, M); m.geometry.attributes.aA.setXYZW(i, ww, lit, gold, 0); m.geometry.attributes.aB.setXYZW(i, seed * 40, n, a, off);
  }
  _ink(mode, x, y, z, w, h, color, a) { const m = this.line, i = m.count; if (i >= m.instanceMatrix.count || a < 0.01) return; m.count++; m.setMatrixAt(i, M.makeScale(w, h, 1).setPosition(x, y, z)); m.geometry.attributes.aL.setXYZW(i, w, h, mode, a); CL.set(color); m.geometry.attributes.aC.setXYZ(i, CL.r, CL.g, CL.b); }
  /** the outline of a storey */ frame(x, y, w, color, a, z = FRONT + 0.02, grow = 0) { this._ink(0, x, y + H / 2, z, w + 0.06 + grow, BODY + 0.06 + grow, color, a); }
  /** a thread, lying or standing */ lie(x0, x1, y, z, t, color, a = 1) { this._ink(1, (x0 + x1) / 2, y, z, Math.max(t, Math.abs(x1 - x0) + t), t, color, a); } stand(x, y0, y1, z, t, color, a = 1) { this._ink(1, x, (y0 + y1) / 2, z, t, Math.max(t, y1 - y0), color, a); }
  arrow(x, y, z, k, color, a) { const m = this.line, i = m.count; if (i >= m.instanceMatrix.count) return; m.count++; m.setMatrixAt(i, M.makeScale(k, k * 0.6, 1).setPosition(x, y, z)); m.geometry.attributes.aL.setXYZW(i, 1, 0.6, 2, a); CL.set(color); m.geometry.attributes.aC.setXYZ(i, CL.r, CL.g, CL.b); }
  end() { for (const m of [...this.full, ...this.pale, this.line]) { m.visible = m.count > 0; if (!m.visible) continue; for (const a of [m.instanceMatrix, ...Object.values(m.geometry.attributes).filter(q => q.isInstancedBufferAttribute)]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } } }
  dispose() { for (const m of [...this.full, ...this.pale, this.line]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}

export class Yard {
  constructor(g, { D, W0 }) {
    this.g = g; this.D = D; this.stack = new Stack(150); g.add(this.stack.group); this.bits = []; this.ghosts = []; this.warn = 0; this.warnK = 0; this.gusts = []; g.offs.push(() => this.stack.dispose());
    // two low feet of porcelain: the towers stand on the square
    const stone = patch(new THREE.MeshStandardMaterial({ color: '#f3ede2', roughness: 0.7 }), { rim: 0.12 }), foot = new RoundedBoxGeometry(W0 + 0.72, 0.62, DEEP + 0.72, 5, 0.12);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(foot, stone); a.position.set(s * D, -0.31, 0); a.castShadow = a.receiveShadow = true; a.raycast = () => {}; g.add(a); } g.offs.push(() => [foot, stone].forEach(q => q.dispose()));
  }
  // ----- threads of light
  /** two storeys of the same height are tied by one thread; another one goes down to the floor below */
  weave(f, y, t, under) { const x = f.r - f.w / 2, c = f.gold > 0.5 ? BRASS : '#8fb0ff'; this.stack.lie(-x, x, y + H / 2, 0, 0.058, c, f.best ? 0.95 : 0.6); if (under) for (const s of [-1, 1]) this.stack.stand(s * (f.r + under.r) / 2, y - 0.09, y + 0.09, 0, 0.05, s < 0 ? '#4c97ff' : '#9b80ff', 0.95); }
  threads(q, y, near) { const x = q.p - q.w / 2; if (q.dark) { const e = 0.16 * x; this.stack.lie(-x, -e, y + H / 2, 0, 0.05, '#4c97ff', 0.9); return; } this.stack.lie(-x, x, y + H / 2, 0, 0.062 + 0.02 * near, near > 0.5 ? GO : '#8fb0ff', 1); }
  /** the place that waits for the pair: it turns green when the pair is exactly above it */
  place(f, y, near, a) { for (const s of [-1, 1]) this.stack.frame(s * f.r, y, f.w, near > 0.5 ? GO : s < 0 ? BLUE : VIO, a * (0.62 + 0.38 * near)); }
  /** a floor of the branch that is going away: pale glass, one thin outline */
  ghost(f, y, t, a = 1, i = 0) { const p = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.7); for (const s of [0, 1]) { const x = (s ? 1 : -1) * f.r; this.stack.put(s, x, y, f.w, { seed: f.seed, off: 0.92, a: (0.26 + 0.10 * p) * a, lit: 0.1 }); this.stack.frame(x, y, f.w, STOP, (0.45 + 0.45 * p) * a); } }
  // ----- events
  fall(r, y, w, seed, dir, push) { for (const s of [0, 1]) { const e = s ? 1 : -1; this.bits.push({ side: s, x: e * r, y, z: 0.1, w: Math.max(0.26, w), vx: e * dir * (0.25 + push * 0.5), vy: 0.6, vz: 1.5, rot: 0, vr: -e * dir * (1.2 + push), rx: 0, seed, t: 0 }); } }
  land(r, w, y, best, streak) { const g = this.g, n = g.app.reduced ? 0 : 5; for (const s of [-1, 1]) { const c = best ? MINT : s < 0 ? BLUE : VIO; for (let i = 0; i < n; i++) { const e = i & 1 ? 1 : -1; g.fx.emit(g.world([s * r + e * w / 2, y + 0.1, FRONT * (Math.random() - 0.2)]), c, { v: [e * (0.5 + Math.random()), 0.5 + Math.random(), 0.4], life: 0.45 + Math.random() * 0.3, size: 0.16, grav: -4 }); } if (best) g.fx.ring(g.world([s * r, y + 0.1, 0]), streak > 2 ? BRASS : MINT, { size: 1.7 + streak * 0.05, dur: 0.4, width: 0.035 }); } }
  grow(r, w, y) { const g = this.g; for (const s of [-1, 1]) g.fx.ring(g.world([s * r, y + 0.5, 0]), BRASS, { size: w * 0.95, dur: 0.5, width: 0.04 }); }
  /** a floor nobody can undo any more: its edge turns to gold */
  lock(f, y) { const g = this.g; for (const s of [-1, 1]) g.fx.ring(g.world([s * f.r, y + 0.5, 0]), BRASS, { size: 2.0, dur: 0.8, width: 0.035 }); }
  lift(f, y) { this.ghosts.push({ f, y, t: 0 }); }
  answer(r, y) { const g = this.g; g.fx.ring(g.world([r, y + H / 2, FRONT + 0.2]), VIO, { size: 1.5, normal: [0, 0, 1], dur: 0.45, width: 0.045 }); }
  arrows(n) { this.warn = n; }
  /** the wind: a few long, thin lines that cross the picture */
  wind(k, y) { if (this.g.app.reduced || Math.random() > 0.10) return; const s = Math.random() < 0.5 ? -1 : 1; this.gusts.push({ s, y: y - 1.2 + Math.random() * 4.5, x: s * 0.6, t: 0, k, l: 1.2 + Math.random() * 1.4 }); }

  tick(dt, t) {
    const g = this.g, K = this.stack; this.bits = this.bits.filter(b => { b.t += dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.vr * dt; b.rx += dt * 0.6; if (b.t > 0.9) return false; K.put(b.side, b.x, b.y, b.w, { z: b.z, rot: b.rot, rx: b.rx, seed: b.seed, a: b.t > 0.35 ? (0.9 - b.t) / 0.55 : 1 }); return true; });
    this.ghosts = this.ghosts.filter(b => { b.t += dt; const k = b.t / 0.42; if (k >= 1) return false; this.ghost(b.f, b.y + k * k * 1.8, t, 1 - k); return true; });
    this.gusts = this.gusts.filter(b => { b.t += dt; b.x += b.s * dt * 13; const a = Math.sin(clamp(b.t / 0.6) * Math.PI); if (b.t > 0.6) return false; K.lie(b.x, b.x + b.s * b.l, b.y, 1.1, 0.03, '#ffffff', 0.75 * a * b.k); return true; });
    this.warnK += ((this.warn ? 1 : 0) - this.warnK) * Math.min(1, dt * 9); if (this.warnK > 0.02) { const mid = (g.floors.length - this.warn / 2) * H; for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; K.arrow(0, mid + 0.75 - k * 1.5, 0.9, 0.86, STOP, this.warnK * Math.sin(k * Math.PI)); } }
  }
}

// ---------- to pay: a coin of 100 melts whole in a tube of clear glass; stop the light at the amount, the rest comes back as change ----------
const clearGlass = () => patch(new THREE.MeshLambertMaterial({ color: '#dcebff', transparent: true, depthWrite: false, side: THREE.DoubleSide }), { rim: 0, local: true, key: 'jy-tube', extraFrag: '{ float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), fz = pow(1.0 - nv, 2.4); vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.05, rf.z))); float hl = smoothstep(0.90, 0.985, dot(normalize(vec3(rf.x, 0.0, rf.z) + 1e-4), normalize(vec3(uKeyDir.x, 0.0, uKeyDir.z) + 1e-4))); outgoingLight = mix(vec3(0.80, 0.90, 1.05), sk, 0.4) + hl*0.3; diffuseColor.a = clamp(0.10 + 0.75*fz + 0.35*hl, 0.0, 0.92); }' });
const lightIn = u => patch(new THREE.MeshLambertMaterial({ color: '#2f7dff' }), { rim: 0, local: true, uni: u, key: 'jy-liq', pars: 'uniform vec3 uA, uB, uC;', extraVert: 'vOP = position;', extraFrag: '{ float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), top = step(0.9, vON.y); vec3 c = mix(uB*0.75, uA*1.05, smoothstep(0.0, 1.0, vOP.y)*0.7 + 0.25*nv); c += uC*0.16*pow(1.0 - nv, 2.0) + uC*0.25*smoothstep(0.965, 1.0, vOP.y); outgoingLight = mix(c, uA*0.6 + uC*0.55, top); }' });
const BIG = 1.32; // the tube is alone on the picture while it fills
export class Pour {
  constructor(g) {
    this.g = g; this.on = false; this.n = 0; const o = this.o = new THREE.Group(), h = this.h = 2.9; o.visible = false; g.add(o); const T = GLASS.sys.map(C), u = this.u = { uA: { value: T[0].clone() }, uB: { value: T[1].clone() }, uC: { value: T[2].clone() } }; this.tone = { sys: T, good: [C('#1fc795'), C('#067a58'), C('#b8ffe4')], bad: GLASS.bad.map(C) }; const R = 0.52, porc = patch(new THREE.MeshStandardMaterial({ color: '#f3f5f8', roughness: 0.35 }), { rim: 0.15 }), keep = [porc];
    const add = (geo, mat, y = 0, order = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.renderOrder = order; m.raycast = () => {}; o.add(m); keep.push(geo); return m; }, turned = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 64);
    add(turned([[0.001, -0.17], [0.60, -0.17], [0.655, -0.155], [0.67, -0.11], [0.67, -0.05], [0.65, -0.01], [0.60, 0.0], [0.001, 0.0]]), porc); add(turned([[R - 0.02, h - 0.03], [R + 0.03, h - 0.04], [R + 0.055, h], [R + 0.03, h + 0.04], [R - 0.02, h + 0.03], [R - 0.03, h], [R - 0.02, h - 0.03]]), porc);
    const G1 = lightIn(u), G2 = clearGlass(); keep.push(G1, G2); this.liq = add(new THREE.CylinderGeometry(R - 0.045, R - 0.045, 1, 64).translate(0, 0.5, 0), G1); this.tube = add(new THREE.CylinderGeometry(R, R, h, 64, 1, true).translate(0, h / 2, 0), G2, 0, 5);
    // the mark: one clear ring around the glass
    this.mm = new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }); keep.push(this.mm); this.mark = add(new THREE.TorusGeometry(R + 0.055, 0.04, 14, 80).rotateX(Math.PI / 2), this.mm, 0, 6); this.coins = []; g.offs.push(() => { keep.forEach(q => q.dispose()); this._coins([]); });
  }
  _coins(list) { this.coins.forEach(c => { c.removeFromParent(); c.dispose(); }); this.coins = list.map(n => { const c = new Coin(String(n), 0.52); c.visible = false; c.traverse(q => { q.raycast = () => {}; }); this.g.add(c); return c; }); }
  /** calm: the first tube of a game says what to do */
  start(y, amount, rate, calm = false) {
    const g = this.g; this.on = true; this.n++; this.t = 0; this.lvl = 0; this.done = null; this.amount = amount; this.goal = amount / 100; this.rate = rate; this.y = y; this.o.visible = true; this._coins([100, amount, 100 - amount]); this.mark.position.y = this.h * this.goal; ['uA', 'uB', 'uC'].forEach((k, i) => this.u[k].value.copy(this.tone.sys[i])); g.audio.play('whoosh'); this.tag = g.tag([0, 0, 1.2], g.t(calm ? 'cue' : 'pay', { n: amount }), { cls: 'big', line: false }); return g._p(ok => { this.ok = ok; });
  }
  stop() { if (!this.on || this.done || this.t < 0.5) return; const d = this.lvl - this.goal, a = Math.abs(d), q = a <= 0.04 ? 'perfect' : a <= 0.085 ? 'great' : a <= 0.15 ? 'good' : null; this.close(q ? { q } : { key: d < 0 ? 'less' : 'more' }); }
  close(res) { const g = this.g; this.done = res || {}; this.te = 0; this.tag?.remove(); this.tag = null; this.to = res?.q ? this.tone.good : this.tone.bad; if (res?.q) { g.audio.play('drop'); this.coins.forEach((c, i) => { c.visible = i > 0; c.fly = i ? { s: i === 1 ? 1 : -1, t: 0 } : null; }); } this.ok?.(res); this.ok = null; }
  cancel() { if (this.on && !this.done) this.close(null); }
  /** seconds before the light reaches the mark */
  hint() { if (this.done) return { wait: true }; return { key: 'tap', id: 'm' + this.n, in: Math.max(0, (this.goal - this.lvl) / this.rate + Math.max(0, 0.5 - this.t)) }; }
  tick(dt, t) {
    this.coins.forEach(c => { const f = c.fly; if (!f) return; f.t += dt; const k = clamp(f.t / 0.9), e = 1 - (1 - k) ** 3; c.position.set(f.s * 0.66 * e, this.y - 0.9 + this.h * BIG + 1.0 * e, 1.2); c.disc.rotation.y = f.s * (1 - e) * Math.PI * 1.5; c.scale.setScalar(Math.max(0.001, 0.8 * clamp(k * 5) * (1 - clamp((k - 0.78) / 0.22) ** 2))); if (k >= 1) { c.visible = false; c.fly = null; } }); if (!this.on) return;
    this.t += dt; const o = this.o, h = this.h, inn = clamp(this.t / 0.28); let s = 1 - (1 - inn) ** 3; if (this.done) { this.te += dt; const q = clamp(this.te / 0.12); ['uA', 'uB', 'uC'].forEach((k, i) => this.u[k].value.lerpColors(this.tone.sys[i], this.to[i], q)); s *= 1 - clamp((this.te - 0.42) / 0.22) ** 2; if (this.te > 0.64) { this.on = false; o.visible = false; return; } }
    o.position.set(0, this.y - 0.9, 0.9); o.scale.setScalar(Math.max(0.001, s * BIG)); if (this.tag) this.tag.pos.set(0, o.position.y + h * BIG + 2.15, 0.9); // above the tube: nothing hides the mark, nor the towers
    const c = this.coins[0]; if (!this.done && c) { const k = clamp((this.t - 0.08) / 0.42), z = clamp((k - 0.72) / 0.28); c.visible = k < 1; c.position.set(0, this.y - 0.9 + h * BIG + 0.95 - k * k * 0.9, 0.9); c.scale.setScalar(Math.max(0.001, (0.85 + 0.15 * (1 - k)) * (1 - z * z))); c.disc.rotation.y = 0.5 * Math.sin(t * 5); if (this.t > 0.5) { if (!this.lvl) this.g.audio.play('charge', { d: 1 }); this.lvl += this.rate * dt; if (this.lvl >= 1) { this.lvl = 1; this.close({ key: 'more' }); } } }
    this.liq.visible = this.lvl > 0.004; this.liq.scale.y = Math.max(0.004, this.lvl * h); const near = clamp(1 - Math.abs(this.lvl - this.goal) / 0.085); this.mm.color.set(BLUE).lerp(CL.set(GO), this.done ? (this.done.q ? 1 : 0) : near); this.mark.scale.setScalar(1 + 0.04 * near);
  }
}
