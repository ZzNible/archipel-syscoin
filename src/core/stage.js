// The lesson kit. Every chapter shows blocks, chains, locks and payments with the pieces of this file, so that one thing always has one look.
//
//   const S = stage(ctx);                                  one per chapter
//   const c = S.chain({ at: [0, 1.4, 0], axis: 'x' });     beads on one thread of light: oldest left or below, newest right or above
//   const b = await c.push({ ours: true });                a new block arrives, hooks on, the older ones slide away and fade
//   const d = c.branch(1, { lane: [0, 2.3, 0] });          a second version of the story, on its own lane, that never crosses the first
//   await c.lock(b);                                       a mint ring closes around the block, the edges of everything below turn mint
//   const p = S.pearl(); await p.into(b);                  our payment, the only golden thing on screen, and it stays visible inside the glass
//   S.frame([c, d], { dur: 1.4 });                         the camera that shows exactly these things between the instruction and the caption, on any screen
//   S.label(b, 'key', { side: 'r' });                      two labels at most: the oldest one leaves by itself
//
// Rules: at most three kinds of things, five blocks per chain, nothing that overlaps. Kinds of glass: sys, nevm, zk, btc, bad, old, clear.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, glow } from './kit.js';
import { uniforms, patch, SKY_GLSL, HAZE_GLSL } from './env.js';
import { clamp, damp } from './noise.js';
import { GLASS, MINT, GOLD, once, lit, C, V, rnd, Thread, PRINT_GLSL } from './stage_base.js';
import { Print, Lanterns, Key, Hammer } from './stage_pieces.js';
import { Basin } from './stage_basin.js';
import { PLAY } from './stage_play.js';
export { GLASS, MINT, GOLD, Thread, Print, Lanterns, Key, Hammer, Basin };
const N = 10, Y = new THREE.Vector3(0, 1, 0);
const FLOOR = '-0.365'; // height of the inner floor of a block: under it, a thick base of clear glass
const TIERS = [[-0.25, 0.21], [0.03, 0.24], [0.28, 0.17], [-0.2, -0.07], [0.09, -0.05], [0.3, -0.13], [-0.27, -0.29], [0.02, -0.29], [0.22, -0.31], [-0.08, 0.07]]; // where payments rest on the floor of a block; the second place is ours

// ---------- glass ----------
/** The light of a pearl, the same outside and inside the glass: amber below, gold, champagne on top, a satin glow, one clear window, a breath of colour at the rim. g = 1 for ours. signOf: the line that a signature leaves around it */
const NACRE = /* glsl */`vec3 nacre(vec3 n, vec3 v, vec3 key, vec3 sc, float day, float g){
  vec3 rf = reflect(v, n); float up = n.y*0.5 + 0.5, nv = clamp(-dot(v, n), 0.0, 1.0), w = clamp(dot(n, key)*0.52 + up*0.40 + 0.10, 0.0, 1.0), rm = pow(1.0 - nv, 2.6), s = max(dot(rf, key), 0.0), li = mix(0.74, 1.0, day);
  vec3 a = mix(vec3(0.46, 0.54, 0.74), vec3(0.56, 0.165, 0.004), g), b = mix(vec3(0.84, 0.885, 0.98), vec3(1.0, 0.455, 0.028), g), d = mix(vec3(1.06, 1.05, 1.03), vec3(1.22, 0.86, 0.30), g);
  vec3 c = mix(a, b, smoothstep(0.02, 0.46, w)); c = mix(c, d, smoothstep(0.42, 0.98, w)*0.92); c *= mix(vec3(1.0), sc, 0.3)*li; c += mix(vec3(0.10, 0.12, 0.16), vec3(0.42, 0.17, 0.02), g)*pow(1.0 - up, 2.4)*li;
  c += mix(vec3(0.20), vec3(0.42, 0.28, 0.10), g)*pow(s, 5.0)*li; float t = nv*2.3 + n.y*0.55 + n.x*0.35; vec3 ir = 0.5 + 0.5*cos(6.28318*(t + vec3(0.02, 0.36, 0.70))); c = mix(c, c*(0.80 + 0.44*ir) + ir*0.05, 0.55*smoothstep(0.86, 0.18, nv));
  c = mix(c, mix(skyBase(vec3(rf.x, abs(rf.y), rf.z)), vec3(1.25, 0.98, 0.62)*mix(0.8, 1.0, day), 0.45*g), 0.03 + 0.42*rm); c += vec3(1.0, 0.985, 0.95)*(smoothstep(0.955, 0.985, s)*0.62 + pow(s, 26.0)*0.16)*mix(0.8, 1.0, day); return c + g*vec3(0.20, 0.08, 0.0)*(1.0 - day); }
vec2 signOf(vec3 q, float k, float w){ vec3 A = normalize(vec3(0.34, 1.0, 0.20)), T = normalize(cross(A, vec3(0.0, 0.0, 1.0))), B = cross(A, T); float d = abs(dot(q, A)), g = atan(dot(q, T), dot(q, B))/6.28318 + 0.5, on = step(g, k); w += 1e-4; return vec2(smoothstep(0.033 + w, 0.033 - w, d), smoothstep(0.115, 0.03, d))*on; }`;
const VERT = /* glsl */`varying vec3 vO, vN, vWP, vC, vWN; void main(){ vO = position; vN = normal; vec4 w = modelMatrix*vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix)*normal); vC = (inverse(modelMatrix)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
/** One ray goes through the glass, bounces once on the inner faces, and meets the payments on its way. No extra pass, no texture but the number. */
const FRAG = /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
varying vec3 vO, vN, vWP, vC, vWN; uniform vec3 uA, uB, uC, uKeyDir, uKeyCol, uBounce, uAxis; uniform vec4 uP[${N}]; uniform float uGold, uMint, uClear, uFade, uLit, uDense, uNumK, uCardS; uniform vec4 uCard; uniform vec3 uCardC; uniform sampler2D uNum;
${PRINT_GLSL}
${NACRE}
const float S = 0.485, F = ${FLOOR};
vec3 look(vec3 d){ vec3 g = uBounce*1.5 + uLow*0.22; return d.y > 0.0 ? skyBase(d) : mix(skyBase(vec3(d.x, 0.02, d.z))*0.9, g, smoothstep(0.0, -0.45, d.y)); }
float out3(vec3 o, vec3 r, out vec3 n){ vec3 q = (vec3(S) - o*sign(r))/(abs(r) + 1e-4); float t = max(min(q.x, min(q.y, q.z)), 0.0); n = normalize(vec3(q.x <= t + 1e-5 ? 1.0 : 0.0, q.y <= t + 1e-5 ? 1.0 : 0.0, q.z <= t + 1e-5 ? 1.0 : 0.0)*sign(r)); return t; }
float seam(vec3 e){ vec3 a = abs(e); float m = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); return smoothstep(0.440, 0.478, m); }
void main(){
  float foot = length(fwidth(vO))*0.8; vec3 n = normalize(vN), rd = normalize(vO - vC), wn = normalize(vWN), wv = normalize(vWP - cameraPosition), an = abs(n); float mx = max(an.x, max(an.y, an.z)), nv = max(-dot(rd, n), 0.0), fz = 0.035 + 0.75*pow(1.0 - nv, 5.0), sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)), day = 1.0 - uNight; vec3 sc = uKeyCol/max(sun, 1e-3);
  // the bevel bends the light less than a real one would: what is inside keeps its shape
  vec3 fl = vec3(an.x >= mx ? sign(n.x) : 0.0, an.y >= mx && an.x < mx ? sign(n.y) : 0.0, an.z >= mx && an.x < mx && an.y < mx ? sign(n.z) : 0.0), r = refract(rd, normalize(mix(fl, n, 0.35)), 1.0/1.33), o = clamp(vO, vec3(-S), vec3(S)), n1, n2; float t = out3(o, r, n1), len = t; vec3 e = o + r*t, x = refract(r, -n1, 1.33), lit; float sm = seam(e);
  if (dot(x, x) < 0.01) { vec3 r2 = reflect(r, n1); float t2 = out3(e, r2, n2); len += t2; vec3 e2 = e + r2*t2; x = refract(r2, -n2, 1.33); if (dot(x, x) < 0.01) x = r2; sm = max(sm, seam(e2)*0.5); lit = look(x)*0.9; } else lit = look(x);
  float mid = o.y + r.y*t*0.5, grey = dot(lit, vec3(0.3, 0.55, 0.15)); lit = mix(lit, vec3(grey), 0.60);
  vec3 dip = pow(max(uA, vec3(0.012)), vec3((len + 0.10)*0.80*uDense)), body = lit*dip*1.12; // short ways through the glass stay pale, long ones take its full colour
  body += uB*(0.16 + 0.22*uNight) + uA*(0.05 + 0.30*smoothstep(-0.30, 0.50, mid)*(0.55 + 0.45*day))*0.62; // light falls from above into the colour
  body += uC*sm*0.16; vec3 lens = -uKeyDir; if (n1.y < -0.5) { vec2 pc = e.xz - lens.xz/max(uKeyDir.y, 0.35)*0.16; body += (uA*0.75 + uC*0.35)*exp(-dot(pc, pc)*9.0)*0.42*(0.25 + 0.75*day); } // the pool of light on the bottom
  body = mix(body, (vec3(0.86, 0.92, 1.0)*0.55 + lit*0.45)*(0.93 + 0.10*sm), uClear*0.82);
  // the thick base of the glass: one fine line where the payments rest
  float tb = r.y < -1e-3 ? (F - o.y)/r.y : -1.0; if (tb > 0.0 && tb < t) { vec3 q = abs(o + r*tb); float b = max(q.x, q.z); body = mix(body, body*0.90 + uC*0.05, 0.8); body += uC*(smoothstep(0.012, 0.0, abs(b - 0.40)) + 0.0)*0.10; }
  // the thread of the chain goes through the block
  if (dot(uAxis, uAxis) > 0.5) { vec3 cx = cross(r, uAxis); float d = abs(dot(o, cx))/max(length(cx), 1e-3), s = -dot(o - uAxis*dot(o, uAxis), r - uAxis*dot(r, uAxis))/max(1.0 - pow(dot(r, uAxis), 2.0), 1e-3); body += (uA*0.45 + uC*0.5)*(exp(-pow(d*70.0, 2.0))*0.34 + exp(-d*16.0)*0.05)*step(0.0, s)*step(s, t)*(1.0 - uClear*0.6); }
  // the payments: satin pearls, ours is golden and lights the glass around it
  float best = 1e3; int hit = -1; vec3 hn = vec3(0.0); for (int i=0;i<${N};i++){ vec4 q = uP[i]; if (q.w <= 0.001) continue; vec3 oc = o - q.xyz; float b = dot(oc, r), h = b*b - dot(oc, oc) + q.w*q.w; if (h > 0.0) { float s = -b - sqrt(h); if (s > 0.0 && s < best) { best = s; hit = i; hn = (oc + r*s)/q.w; } } }
  float gi = 0.0; if (uGold > 0.0 && uP[1].w > 0.001) { vec3 oc = o - uP[1].xyz; vec3 cp = oc - r*min(dot(oc, r), 0.0); gi = exp(-max(length(cp) - uP[1].w, 0.0)*8.0)*uGold; }
  if (hit >= 0) { float g = hit == 1 ? uGold : 0.0; vec3 p = nacre(hn, r, uKeyDir, sc, day, g); if (g < 0.5) p = mix(p, p*(uA*0.5 + 0.62), 0.55); else { vec2 q_ = signOf(hn, 1.0, foot/uP[1].w); p = mix(p*(1.0 - 0.26*q_.y), vec3(1.06, 1.04, 0.98)*mix(0.84, 1.0, day), q_.x); } float hide = (1.0 - exp(-best*mix(0.70, 0.10, g)))*0.58*(1.0 - uClear*0.6); hide = max(hide, 1.0 - smoothstep(0.950, 0.992, mx)); hide = max(hide, (1.0 - smoothstep(0.22, 0.60, nv))*0.92); body = mix(p, body, hide); }
  // a tile with a fingerprint stands in the glass
  if (uCard.w > 0.001) { float s = (uCard.z - o.z)/r.z; vec2 q = (o.xy + r.xy*s - uCard.xy)/uCard.w, aq = abs(q); vec2 dq = max(aq - 0.74, 0.0); float d = length(dq) - 0.24, fw = fwidth(q.x) + 1e-4; if (s > 0.0 && s < t && s < best) { float in_ = smoothstep(fw, -fw, d), k_ = inkOf(q/0.80, uCardS); vec3 p = mix(vec3(0.97, 0.98, 1.0)*mix(0.72, 1.0, day), uCardC, k_); p = mix(p, body, (1.0 - exp(-s*0.35))*0.35); body = mix(body, p, in_*0.96*smoothstep(0.955, 0.992, n.z)); } }
  body += vec3(1.0, 0.50, 0.08)*gi*(hit == 1 ? 0.05 : 0.26 + 0.25*uNight);
  // the surface: the sky, a tall window, the sun, one hairline of light in the middle of the bevel
  vec3 rf = reflect(wv, wn), c = mix(body, look(vec3(rf.x, abs(rf.y), rf.z)), fz); vec3 rs = normalize(cross(uKeyDir, vec3(0.0, 1.0, 0.0))); vec2 w = vec2(dot(rf, normalize(uKeyDir*vec3(1.0, 0.0, 1.0) + rs*0.55 + 1e-4)), rf.y); c += (0.25 + 0.75*sc)*smoothstep(0.90, 0.94, w.x)*smoothstep(0.05, 0.10, w.y)*smoothstep(0.62, 0.55, w.y)*0.16*mix(0.35, 1.0, day);
  c += sc*pow(max(dot(rf, uKeyDir), 0.0), 420.0)*1.6; float band = smoothstep(0.997, 0.90, mx), aa = fwidth(mx) + 0.004, line = smoothstep(0.775 + aa, 0.775 - aa, mx), up = smoothstep(-0.35, 0.8, wn.y); c = mix(c, c*1.10 + uC*0.10, band*(0.35 + 0.65*up)); c = mix(c, uC*mix(0.72, 1.0, day) + 0.14, line*(0.20 + 0.50*up)); c = mix(c, vec3(0.16, 0.95, 0.66)*1.12, uMint*max(line, band*0.22));
  c += (uA*0.5 + 0.5)*uLit*(0.26 + 0.5*line); if (n.z > 0.9 && uNumK > 0.0) { vec2 uv = (vO.xy - vec2(-0.385, 0.215))/vec2(0.555, 0.185); if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = mix(c, mix(vec3(0.98), vec3(0.09, 0.20, 0.42), uClear), texture2D(uNum, uv).a*0.92*uNumK); }
  float dist = distance(cameraPosition, vWP); vec4 hz = sysHaze(wv, dist, cameraPosition.y); c = mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)); if (any(isnan(c)) || any(isinf(c))) c = uB;
  gl_FragColor = vec4(min(c, vec3(8.0)), 1.0 - uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** What the sun draws on the ground through a block: for each point, the way of the light inside the glass gives its colour. One quad, multiplied with the ground. */
const SHADE = [/* glsl */`varying vec3 vP; void main(){ vec4 p = vec4(position, 1.0); vP = (modelMatrix*p).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); }`, /* glsl */`varying vec3 vP; uniform mat4 uInv; uniform vec3 uKeyDir, uA; uniform float uK, uClear, uDense, uNight;
float way(vec3 o, vec3 d){ vec3 a = (-0.5 - o)/d, b = (0.5 - o)/d, m = min(a, b), x = max(a, b); return max(min(min(x.x, x.y), x.z) - max(max(max(m.x, m.y), m.z), 0.0), 0.0)*length(d); }
void main(){ vec3 o = (uInv*vec4(vP, 1.0)).xyz, u = normalize(cross(uKeyDir, vec3(0.31, 0.17, 0.93))), v = cross(uKeyDir, u), T = vec3(0.0); float in_ = 0.0;
  for (int i=0;i<9;i++) { float a = float(i)*2.39996, r = sqrt(float(i)/9.0)*0.085; vec3 d = (uInv*vec4(uKeyDir + (u*cos(a) + v*sin(a))*r, 0.0)).xyz; float s = way(o, d), h = smoothstep(0.0, 0.22, s); in_ += h; T += mix(vec3(1.0), pow(max(mix(uA, vec3(0.93, 0.96, 1.0), uClear), vec3(0.03)), vec3((s + 0.10)*0.62*uDense))*0.86, h); }
  T /= 9.0; in_ /= 9.0; vec3 f = mix(vec3(0.60, 0.63, 0.70), vec3(1.0), T); f += (uA*0.30 + 0.02)*pow(in_, 3.0)*0.42*(1.0 - uNight*0.6)*(1.0 - uClear); gl_FragColor = vec4(mix(vec3(1.0), f, uK*mix(1.0, 0.65, uNight)), 1.0); }`];
class Shade extends THREE.Mesh {
  constructor(b) { super(once('st-quad', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uKeyDir: uniforms.uKeyDir, uNight: uniforms.uNight, uInv: { value: new THREE.Matrix4() }, uA: b.u.uA, uClear: b.u.uClear, uDense: b.u.uDense, uK: { value: 1 } }, vertexShader: SHADE[0], fragmentShader: SHADE[1] })); this.b = b; this.renderOrder = -1; this.frustumCulled = false; this.raycast = () => {}; }
  /** y = height of the ground in the world */
  tick(y) { const b = this.b, m = b.body, u = this.material.uniforms; let on = b.visible; for (let o = b.parent; on && o; o = o.parent) if (!o.visible) on = false; if (!on || !b.parent) { this.visible = false; return !!b.parent; } m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements, L = uniforms.uKeyDir.value, r = Math.hypot(e[0], e[1], e[2]) * 0.87, h = e[13] - y; this.visible = h > -0.2 && h < 14; if (!this.visible) return true; u.uInv.value.copy(m.matrixWorld).invert(); const k = 1 / Math.max(L.y, 0.2), x = -L.x * k, z = -L.z * k, a = Math.max(0, h - r), c = h + r; const x0 = Math.min(x * a, x * c) - r, x1 = Math.max(x * a, x * c) + r, z0 = Math.min(z * a, z * c) - r, z1 = Math.max(z * a, z * c) + r; this.position.set(e[12] + (x0 + x1) / 2, y + 0.015, e[14] + (z0 + z1) / 2); this.scale.set(x1 - x0, 1, z1 - z0); u.uK.value = (1 - b.u.uFade.value) * clamp(1.25 - h * 0.07); return true; }
}
const boxGeo = () => once('st-box', () => new RoundedBoxGeometry(1, 1, 1, 4, 0.115)), eyeGeo = () => once('st-eye', () => new THREE.TorusGeometry(0.052, 0.013, 10, 26).rotateY(Math.PI / 2)), noNum = () => once('st-nonum', () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; });
/** the number of a block, engraved small in a corner of its front */
function engrave(s) { const c = document.createElement('canvas'); c.width = 240; c.height = 80; const x = c.getContext('2d'); x.font = '600 58px "Google Sans Flex Rounded", sans-serif'; x.fillStyle = '#fff'; x.textBaseline = 'middle'; const w = x.measureText(s).width; if (w > 232) x.font = `600 ${58 * 232 / w}px "Google Sans Flex Rounded", sans-serif`; x.fillText(s, 2, 43); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }

/** One block. size = its side in metres. It is an ordinary Group: position, rotation and scale are yours. */
export class Block extends THREE.Group {
  constructor({ kind = 'sys', n = '', pays = 5, ours = false, size = 1.5, clear = kind === 'clear', heavy = 0, seed = Math.random() * 99 } = {}) {
    super(); this.size = size; this.seed = seed; this.kind = kind; this.pays = pays; this.isBlock = true; const T = GLASS[kind].map(C), P = this.P = Array.from({ length: N }, (_, i) => new THREE.Vector4(TIERS[i][0] + (rnd(seed + i) - 0.5) * 0.05, -0.25, TIERS[i][1] + (rnd(seed + i + 40) - 0.5) * 0.05, 0)); this.R = P.map((p, i) => 0.094 + rnd(seed + i + 70) * 0.022);
    const u = this.u = { ...uniforms, uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uP: { value: P }, uGold: { value: 0 }, uMint: { value: 0 }, uClear: { value: 0 }, uFade: { value: 0 }, uLit: { value: 0 }, uDense: { value: 1 }, uNum: { value: noNum() }, uNumK: { value: 0 }, uAxis: { value: new THREE.Vector3() }, uCard: { value: new THREE.Vector4(0, 0.06, -0.16, 0) }, uCardS: { value: 1 }, uCardC: { value: new THREE.Color() } };
    this.m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG }); this.m.userData.shared = false; this.body = new THREE.Mesh(boxGeo(), this.m);  this.body.scale.setScalar(size); this.add(this.body); this.glass = kind;
    this.heavy(heavy); this.clear(clear ? 1 : 0); this.number(n); this.show(pays, ours);
  }
  /** its number, or '' */
  number(s) { s = String(s ?? ''); this.n = s; if (this.u.uNum.value !== noNum()) this.u.uNum.value.dispose(); this.u.uNum.value = s ? engrave(s) : noNum(); this.u.uNumK.value = s ? 1 : 0; return this; }
  /** how many payments rest inside, at once; ours = the golden pearl is one of them */
  show(pays = this.pays, ours = this.ours) { this.pays = pays; this.ours = !!ours; this.u.uGold.value = ours ? 1 : 0; for (let i = 0; i < N; i++) this.put(i, i === 1 ? (ours ? 1 : pays > 1 ? 1 : 0) : i < pays ? 1 : 0); return this; }
  /** place i, 0 = not there, 1 = resting on the floor; in between it falls */
  put(i, k) { const p = this.P[i], r = i === 1 && this.ours ? 0.150 : this.R[i], y0 = +FLOOR + r; p.w = k <= 0 ? 0 : r * Math.min(1, k * 5); p.y = y0 + (k >= 1 || k <= 0 ? 0 : Math.abs(Math.cos(k * Math.PI * 1.5)) * (1 - k) * 0.66); }
  /** a fingerprint stands inside: kind = whose block it is, seed = its drawing, k 0..1 = how much of it is there */
  card(kind, seed, k = 1) { const u = this.u; if (kind) { u.uCardC.value.set(GLASS[kind][0]); u.uCardS.value = seed; } u.uCard.value.w = 0.215 * k; return this; }
  /** where the tile stands, in the space of the parent of this block */
  slot(out = new THREE.Vector3()) { const c = this.u.uCard.value; return out.set(c.x, c.y, c.z).multiplyScalar(this.size).applyQuaternion(this.quaternion).multiply(this.scale).add(this.position); }
  /** where our payment rests, in the space of the parent of this block */
  spot(out = new THREE.Vector3()) { return out.set(this.P[1].x, +FLOOR + 0.15, this.P[1].z).multiplyScalar(this.size).applyQuaternion(this.quaternion).multiply(this.scale).add(this.position); }
  clear(k) { this.u.uClear.value = k; return this; } heavy(k) { this.w = k; this.u.uDense.value = 1 + k * 1.1; this.body.scale.setScalar(this.size * (1 + k * 0.16)); return this; }
  mint(k) { this.u.uMint.value = k; return this; } lit(k) { this.u.uLit.value = k; return this; }
  /** an open block: its lid waits above it, a little tilted. 1 = open, 0 = closed */
  open(k = 1) { if (!this.lid) { if (k <= 0) return this; const l = this.lid = new THREE.Mesh(once('st-lid', () => new RoundedBoxGeometry(1, 0.10, 1, 5, 0.05)), once('st-lidm', () => patch(new THREE.MeshLambertMaterial({ color: '#dcebff', transparent: true, depthWrite: false }), { rim: 0, local: true, key: 'lid', extraFrag: `{ float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), fz = pow(1.0 - nv, 2.0); vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.05, rf.z))); float e = smoothstep(0.90, 0.40, max(abs(vON.x), max(abs(vON.y), abs(vON.z)))), hl = pow(max(dot(rf, uKeyDir), 0.0), 120.0); outgoingLight = mix(vec3(0.72, 0.86, 1.05)*mix(0.55, 1.0, 1.0 - uNight), sk, 0.35 + 0.4*fz) + vec3(0.10, 0.22, 0.42)*e + uKeyCol*hl*0.35; diffuseColor.a = clamp(0.30 + 0.30*fz + 0.55*e + hl, 0.0, 0.95); }` }))); l.renderOrder = 3; this.add(l); } const s = this.size, e = clamp(k); this.lid.visible = e > 0.004; this.lid.scale.setScalar(s * 1.002); this.lid.position.set(0.12 * s * e, s * (0.45 + 0.44 * e), -0.10 * s * e); this.lid.rotation.set(0.16 * e, 0, -0.16 * e); return this; }
  /** 0 = there, 1 = gone in the light */
  fade(k) { this.u.uFade.value = clamp(k); const on = k > 0.002; this.m.transparent = on; /* the same shader draws both: nothing to prepare again */ this.visible = k < 0.995; if (this.eyes) this.eyes.visible = k < 0.4; return this; }
  /** colour between two kinds of glass */
  tint(kind, k = 1) { const from = (this.from ||= GLASS[this.glass].map(C)), to = GLASS[kind].map(C); ['uA', 'uB', 'uC'].forEach((q, i) => this.u[q].value.lerpColors(from[i], to[i], k)); if (k >= 1) { this.glass = kind; this.from = null; } return this; }
  /** the thread goes through: axis 'x' or 'y' */
  thread(axis) { this.u.uAxis.value.copy(axis === 'y' ? Y : new THREE.Vector3(1, 0, 0)); this.eyes?.removeFromParent(); const m = once('st-eyem', () => lit('#eaf4ff', 0.55)), g = this.eyes = new THREE.Group(), s = this.size, h = this.body.scale.x / 2; for (const k of [-1, 1]) { const e = new THREE.Mesh(eyeGeo(), m); e.scale.setScalar(s); if (axis === 'y') { e.rotation.z = Math.PI / 2; e.position.y = k * h; } else e.position.x = k * h; g.add(e); } this.add(g); return this; }
  dispose() { this.m.dispose(); if (this.u.uNum.value !== noNum()) this.u.uNum.value.dispose(); }
}

// ---------- the lock: a mint ring with a small clasp ----------
export class Lock extends THREE.Group {
  constructor(size = 1.5) {
    super(); const R = 0.86 * size; this.isLock = true; this.u = { value: 0 };
    const g = once('st-ring', () => { const P = [], n = 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push(new THREE.Vector2(1 + Math.cos(a) * 0.020, Math.sin(a) * 0.060)); } return new THREE.LatheGeometry(P, 128); });
    const m = this.m = lit(MINT, 0.42, { roughness: 0.28 }), k = this.u, f = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f?.call(m, sh, r); sh.uniforms.uArc = k; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vArc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vArc = atan(position.x, -position.z)/6.28318 + 0.5;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vArc; uniform float uArc;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (abs(vArc - 0.5)*2.0 < 1.0 - uArc) discard;'); }; m.customProgramCacheKey = () => (ck ? ck.call(m) : '') + '|arc';
    this.ring = new THREE.Mesh(g, m); this.ring.scale.setScalar(R); this.ring.castShadow = false; this.position.y = 0.13 * size; const c = this.clasp = new THREE.Mesh(once('st-clasp', () => new RoundedBoxGeometry(0.30, 0.20, 0.10, 4, 0.045)), lit('#eafff7', 0.35, { roughness: 0.2 })); c.scale.setScalar(size * 0.9); c.position.z = R; c.visible = false; const dot = new THREE.Mesh(once('st-dot', () => new THREE.CircleGeometry(0.034, 24)), lit(MINT, 0.5)); dot.position.z = 0.0505; c.add(dot); this.add(this.ring, c); this.R = R; this.set(0);
  }
  /** 0 = open, 1 = the ring is complete (it grows from the back towards the clasp) */
  set(k) { this.u.value = clamp(k); this.ring.visible = k > 0.002; return this; }
  clip(k) { this.clasp.visible = k > 0.01; this.clasp.scale.setScalar(Math.max(0.001, k) * this.R); return this; }
  /** 0 = there, 1 = gone */
  fade(k) { for (const m of [this.m, this.clasp.material, this.clasp.children[0].material]) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = 1 - clamp(k); } this.visible = k < 0.995; return this; }
  dispose() { this.m.dispose(); this.clasp.material.dispose(); this.clasp.children[0].material.dispose(); }
}

// ---------- payments ----------
/** the same light as inside the glass, so that a payment looks the same before and after it goes in */
const pearlMat = (gold, own) => { const make = () => { const m = new THREE.ShaderMaterial({ uniforms: { ...uniforms, uG: { value: gold ? 1 : 0 }, uSign: { value: 0 } }, vertexShader: 'varying vec3 vN, vW, vO; void main(){ vO = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}
${NACRE}
varying vec3 vN, vW, vO; uniform vec3 uKeyDir, uKeyCol; uniform float uG, uSign; void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); float day = 1.0 - uNight, sun = max(uKeyCol.r, max(uKeyCol.g, uKeyCol.b)); vec3 c = nacre(n, v, uKeyDir, uKeyCol/max(sun, 1e-3), day, uG);
  if (uSign > 0.0) { vec2 g = signOf(normalize(vO), uSign, length(fwidth(vO))*0.8); c = mix(c*(1.0 - 0.26*g.y), vec3(1.06, 1.04, 0.98)*mix(0.84, 1.0, day), g.x); }
  vec4 hz = sysHaze(v, distance(cameraPosition, vW), cameraPosition.y); gl_FragColor = vec4(mix(c, hz.rgb, hz.w*(1.0 - uCalm.w*0.9)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); return m; }; return own ? make() : once('st-pearl' + gold, make); };
export class Pearl extends THREE.Group {
  constructor(S, { ours = true, r = ours ? 0.24 : 0.15 } = {}) { super(); this.S = S; this.ours = ours; this.r = r; this.ball = new THREE.Mesh(once('st-ball', () => new THREE.SphereGeometry(1, 48, 32)), pearlMat(ours, ours)); this.ball.scale.setScalar(r); this.add(this.ball); this.isPearl = true; if (ours) { this.halo = glow('#ffc65a', r * 5.2, 0.28); this.add(this.halo); S.ctx.on(dt => { this.ball.rotation.y += dt * 0.35; }); } }
  dispose() { if (this.ours) { this.ball.material.dispose(); this.halo.material.dispose(); } }
  /** signed: a thin white line runs once around it, and stays. k 0..1 */
  sign(k = 1) { this.signed = k; this.ball.material.uniforms.uSign.value = k; return this; }
  /** flies along a soft arc */
  fly(to, { dur = 0.8, arc = 1.1, ease = 'io' } = {}) { const a = this.position.clone(), b = V(to), m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + arc; const q = new THREE.QuadraticBezierCurve3(a, m, b); return this.S.ctx.tween(dur, k => { q.getPoint(clamp(k), this.position); }, ease); }
  /** goes into a block through its top, then rests inside: from now on the block shows it */
  async into(b, { dur = 0.85 } = {}) { const c = this.S.ctx, p = b.spot(), top = p.clone(); top.y = b.position.y + b.size * 0.62; const s = this.parent && this.parent !== b.parent ? b.parent : null; if (s) s.attach(this); await this.fly(top, { dur, arc: 0.7 }); c.sfx('drop'); b.show(b.pays, this.ours || b.ours); const i = this.ours ? 1 : 0; this.visible = false; await c.tween(0.42, k => { b.put(i, 0.12 + 0.88 * k); b.lit(0.35 * Math.sin(k * Math.PI)); }, 'lin'); b.put(i, 1); b.lit(0); return this; }
  /** comes out of a block */
  async from(b, to, o) { this.position.copy(b.spot()); this.visible = true; b.show(b.pays, false); b.put(1, 0); return this.fly(to, o); }
}

// ---------- chains ----------
/**
 * Blocks on one thread. axis 'x' (computers) or 'y' (phones); 'auto' picks for you. at = place of the newest block at the start.
 * count blocks are there at the beginning, never more than `max` are visible: the chain slides, the oldest melt.
 */
export class Chain extends THREE.Group {
  constructor(S, { at = [0, 1.5, 0], axis = 'auto', kind = 'sys', size = 1.5, gap = 0.55, first = 1000, count = 3, max = (axis === 'y' || axis === 'auto' && S.ctx.portrait) ? 4 : 5, pays = 5, base = null, lane = [0, 0, 0], numbers = true } = {}) {
    super(); this.S = S; this.kind = kind; this.numbers = numbers; this.size = size; this.axis = axis === 'auto' ? (S.ctx.portrait ? 'y' : 'x') : axis; this.dir = this.axis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); this.step = size * (1 + gap); this.max = max; this.room = this.axis === 'y' ? max - 1 : 0; this.pays = pays; this.base = base; this.lane = V(lane); this.off = 0; this.go = 0; this.blocks = []; this.locks = []; this.kids = [];
    this.at = V(at); this.first = base ? base.i + 1 : first; this.next = this.first; this.line = new Thread([[0, 0, 0], [1, 0, 0]], { color: { btc: '#ff9a3c', bad: '#ff4a5e', nevm: '#9b80ff', zk: '#9b80ff' }[kind] || '#4c97ff', width: size * 0.036 }); this.add(this.line); this.shift = 0; this.want = 0;
    for (let i = 0; i < count; i++) this._make({}); if (!base) this.shift = this.want = this._goal(); this.settle(); S.ctx.on(dt => this.tick(dt));
  }
  _make(o) { const b = o.isBlock ? o : new Block({ kind: this.kind, size: this.size, pays: this.pays, n: this.numbers ? this.S.num(this.next) : '', ...o }); b.i = this.next++; b.chain = this; b.thread(this.axis); this.blocks.push(b); this.add(b); this.S.cast(b); return b; }
  /** a chain that lies on its side keeps its newest block at `at` ; a chain that stands grows from `at`, and slides down once it is as tall as allowed */
  _goal(i = this.blocks.at(-1)?.i ?? this.first) { return -i + Math.min(this.room, i - this.first); }
  /** place of number i along the thread */
  place(i, out = new THREE.Vector3()) { const root = this.root; return out.copy(root.at).addScaledVector(this.dir, (i + root.shift) * this.step).add(this.lane); }
  get root() { let c = this; while (c.base) c = c.base.chain; return c; }
  get tip() { return this.blocks.at(-1) || this.base; }
  block(i) { return this.blocks.find(b => b.i === i) || this.base?.chain.block(i); }
  tick(dt) { const r = this.root; if (r === this && Math.abs(this.want - this.shift) > 1e-4) this.shift = damp(this.shift, this.want, 5, dt); this.settle(); }
  /** puts everything in its place: positions, fading of the old end, thread */
  settle() {
    const r = this.root, last = r.lead ?? r.blocks.at(-1)?.i ?? 0, p = new THREE.Vector3(); for (const b of this.blocks) { if (!b.free) b.position.copy(this.place(b.i, p)); const age = r.room - (b.i + r.shift) - (this.max - 1), f = clamp(age) * 0.999; b.fade(Math.max(f, b.gone || 0)); } void last;
    const B = this.blocks.filter(b => !b.free), head = B.at(-1), end = head ? head.position : this.base?.position; if (!end) return; let pts; if (this.base) { const a = this.base.position, f = B[0]?.position || this.place(this.first, p).clone(), m = this.step * 0.5; pts = [a, a.clone().addScaledVector(this.dir, m * 0.55).addScaledVector(this.lane, 0.1), f.clone().addScaledVector(this.dir, -m * 0.75).addScaledVector(this.lane, -0.04), f]; if (head && head !== B[0]) pts.push(end.clone()); this.line.u.uTail.value = 0; } else { const a = this.place(Math.max(this.first - 1.4, r.room - r.shift - this.max + 0.2), p).clone(); if (this.axis === 'y') a.y = Math.max(a.y, (this.S.floor ?? -9) + 0.02); pts = [a, end.clone()]; this.line.u.uTail.value = 0.18; } this.line.set(pts);
    if (this.hope && head) { const h = this.hope; h.now = damp(h.now || 0, h.want || 0, 6, 0.016); h.k(h.now); if (h.now > 0.004) h.set([head.position.clone().addScaledVector(this.dir, this.size * 0.5), this.place(this.next, p).clone().addScaledVector(this.dir, -this.size * 0.5)]); }
  }
  /** a new block comes from `from` (default: from above) and hooks on */
  async push(o = {}, { from = [0, 2.6, 1.2], dur = 0.75, sound = 'lock', slide = true } = {}) { const c = this.S.ctx, b = this._make(o); b.free = true; const r = this.root; if (slide && !this.base) r.want = this._goal(b.i); const w0 = V(from); b.fade(0.99); await c.tween(dur, (k, t) => { const p = this.place(b.i); b.position.copy(p).addScaledVector(w0, Math.pow(1 - t, 2.4)); b.gone = 1 - Math.min(1, t * 2.2); b.fade(b.gone); }, 'lin'); b.free = false; b.gone = 0; c.sfx(sound); this.line.pulse(1); await c.tween(0.35, k => { b.lit(0.55 * (1 - k)); this.line.pulse(1 - k * 0.4); }, 'out'); this.line.pulse(-1); return b; }
  /** a block that is already on the stage drops into its place at the end of the chain */
  async hook(b, { dur = 0.26, sound = 'lock', slide = true } = {}) { const c = this.S.ctx, a = b.position.clone(), q = b.quaternion.clone(), one = new THREE.Quaternion(); this._make(b); b.free = true; const r = this.root; if (slide && !this.base) r.want = this._goal(b.i); await c.tween(dur, k => { b.position.lerpVectors(a, this.place(b.i), k); b.quaternion.slerpQuaternions(q, one, k); }, 'in'); b.free = false; this.wait(0); c.sfx(sound); this.line.pulse(1); await c.tween(0.35, k => { b.lit(0.55 * (1 - k)); this.line.pulse(1 - k * 0.4); }, 'out'); this.line.pulse(-1); return b; }
  /** makes room for the next block before it comes. max = how many blocks stay in view from now on */
  ahead(max = this.max) { this.max = max; if (this.axis === 'y') this.room = max - 1; this.want = this._goal(this.next); return this; }
  /** the whole chain comes out of the light */
  async show(dur = 0.8) { const c = this.S.ctx, L = [...this.blocks]; await c.tween(dur, k => { for (const b of L) b.gone = 1 - k; this.line.k(k); }, 'out'); return this; }
  /** the whole chain moves so that its reference place (see _goal) comes to a point */
  shiftTo(at, dur = 1.1) { const a = this.at.clone(), b = V(at); return this.S.ctx.tween(dur, k => { this.at.lerpVectors(a, b, k); }, 'io'); }
  /** the thread goes on, dotted, towards the place that waits for the next block. k 0..1 */
  wait(k = 1) { if (!this.hope) { if (k <= 0) return this; this.hope = new Thread([[0, 0, 0], [1, 0, 0]], { color: '#2a78ff', width: this.size * 0.026, dots: this.size * 0.15, tail: 0, head: 0.25 }); this.add(this.hope); } this.hope.want = k; return this; }
  /** removes the newest block: it lifts and melts */
  async pop({ dur = 0.5, to = [0, 1.6, 0.8] } = {}) { const c = this.S.ctx, b = this.blocks.at(-1); if (!b) return null; b.free = true; const p = b.position.clone(), w = V(to); await c.tween(dur, k => { b.position.copy(p).addScaledVector(w, k); b.gone = k; b.fade(k); }, 'in'); this.blocks.pop(); this.next--; this.remove(b); b.dispose(); return b; }
  /** another version of the story that starts from block number i. lane = how far aside it runs (never closer than 1.6 block sides) */
  branch(i, { lane = this.axis === 'y' ? [2.5 * this.size / 1.5, 0, 0] : [0, 2.4 * this.size / 1.5, 0], kind = this.kind, count = 0, ...o } = {}) { const b = this.block(i), c = new Chain(this.S, { base: b, lane: V(lane).add(this.lane), axis: this.axis, kind, size: this.size, gap: this.step / this.size - 1, max: this.max, count, ...o }); this.S.g.add(c); this.kids.push(c); return c; }
  /** the ring closes on block b; everything below turns mint. k drives the ring by hand if you want to share it between several signatures */
  async lock(b = this.tip, { dur = 0.9, quiet = false } = {}) { const c = this.S.ctx, L = this.ring(b); const k0 = L.u.value; await c.tween(dur * (1 - k0), k => L.set(k0 + (1 - k0) * k), 'io'); if (!quiet) c.sfx('lock'); c.tween(0.35, k => L.clip(k), 'back').catch(() => {}); await this.seal(b); return L; }
  /** the open ring around a block, to be filled with .set(0..1) */
  ring(b) { let L = this.locks.find(l => l.b === b); if (!L) { L = new Lock(b.body.scale.x); L.b = b; b.add(L); this.locks.push(L); } return L; }
  /** the mint runs down the chain from block b */
  async seal(b) { const c = this.S.ctx, L = []; for (let q = b; q; q = q.chain.block(q.i - 1)) { L.push(q); if (L.length > 12) break; } await Promise.all(L.map((q, j) => c.tween(0.35 + Math.min(j, 5) * 0.09, (k, t) => { const s = clamp(t * (0.35 + Math.min(j, 5) * 0.09) / 0.35 - Math.min(j, 5) * 0.257); q.mint(Math.max(q.u.uMint.value, s)); q.lit(0.4 * Math.sin(s * Math.PI)); }, 'lin'))); }
  /** nobody follows this version any more: it turns grey and leaves */
  async abandon({ keep = 0.0, dur = 0.9 } = {}) { const c = this.S.ctx; await c.tween(dur, k => { for (const b of this.blocks) { b.tint('old', k); b.gone = k * (1 - keep); } this.line.k(1 - k * (1 - keep * 0.6)); }, 'io'); }
  free() { this.removeFromParent(); this.blocks.forEach(b => b.dispose()); this.locks.forEach(l => l.dispose()); this.line.dispose(); this.hope?.dispose(); }
}

// ---------- the stage of a chapter ----------
export class Stage {
  constructor(ctx) { this.ctx = ctx; this.g = new THREE.Group(); ctx.add(this.g); this.tags = []; this.safe = null; this.floor = 0; this.shades = new Set(); this.under = new THREE.Group(); ctx.app.scene.add(this.under); ctx.on(() => this._shade()); ctx.offs.push(() => { this.g.traverse(o => o !== this.g && o.dispose && (o.isBlock || o.isThread || o.isLock || o.isPrint || o.isLanterns || o.isKey || o.isPearl || o.isHammer || o.isBasin) ? o.dispose() : 0); for (const q of this.shades) q.material.dispose(); this.under.removeFromParent(); }); }
  /** the light that falls through a block on the ground (S.floor = its height on the stage, null = no ground) */
  cast(b) { for (const q of this.shades) if (q.b === b) return b; const q = new Shade(b); this.shades.add(q); this.under.add(q); return b; }
  _shade() { if (this.floor == null) { this.under.visible = false; return; } this.under.visible = true; const y = this.ctx.stage.localToWorld(new THREE.Vector3(0, this.floor, 0)).y; for (const q of this.shades) if (!q.tick(y)) { q.removeFromParent(); q.material.dispose(); this.shades.delete(q); } }
  /** numbers are written the way the player reads them */
  num(n) { return typeof n === 'number' ? n.toLocaleString(this.ctx.lang === 'fr' ? 'fr-FR' : 'en-US').replace(/\u202f/g, '\u2009') : n; }
  add(...o) { this.g.add(...o); return o[0]; }
  chain(o) { return this.add(new Chain(this, o)); }
  block(o) { return this.cast(this.add(new Block(o))); }
  pearl(o) { return this.add(new Pearl(this, o)); }
  thread(p, o) { return this.add(new Thread(p, o)); }
  /** the fingerprint of a block. Same seed, same drawing */
  print(o) { return this.add(new Print(o)); }
  lanterns(places, o) { return this.add(new Lanterns(places, o)); }
  key(o) { return this.add(new Key(o)); }
  /** the wide blue bowl of Core: see stage_basin.js */
  basin(o) { const b = this.add(new Basin(o)); this.ctx.on(dt => b.update(dt)); return b; }
  hammer(o) { return this.add(new Hammer(this, o)); }
  /** the fingerprint of a block comes off its front, ready to be carried. z = how far in front it stops */
  async peel(b, { seed = 1, size = 0.62, z = 0.5, to, dur = 0.7 } = {}) { const c = this.ctx, k = b.kind === 'clear' ? 'sys' : b.kind, p = this.print({ kind: k, seed, size: size * b.size / 1.5 }), a = b.position.clone().add(new THREE.Vector3(0, 0, b.size * 0.42)), e = to ? V(to) : a.clone().add(new THREE.Vector3(0, 0, z)); p.r = size * 0.5; p.position.copy(a); p.ink(0).glow(1); c.sfx('pick'); await c.tween(dur, (q, t) => { p.position.lerpVectors(a, e, q); p.scale.setScalar(0.35 + 0.65 * Math.min(1, t * 2)); p.ink(clamp(t * 2 - 0.4)); p.glow(1 - 0.8 * t); }, 'out'); return p; }
  /** two labels at most: the oldest leaves. side: r, l, t, b */
  label(obj, key, { side = 'r', vars, cls = '', r = (obj.size || obj.r * 2 || 1) / 2, text } = {}) { const T = this.ctx.tag(obj, text ?? this.ctx.t(key, vars), { cls, side: { r: 'right', l: 'left', t: 'up', b: 'down' }[side], r, line: false }); this.tags.push(T); while (this.tags.length > 2) this.tags.shift().remove(); return T; }
  unlabel() { this.tags.splice(0).forEach(t => t.remove()); }
  /** part of the screen left free by the instruction (top) and the caption (bottom), in fractions */
  area() { const w = innerWidth, h = innerHeight, p = w < h, flat = !p && h < 480; return { x0: Math.max(18, w * 0.05) / w, x1: 1 - Math.max(18, w * 0.05) / w, y0: (p ? 112 : flat ? 64 : Math.max(84, h * 0.12)) / h, y1: 1 - (p ? Math.min(250, h * 0.30) : flat ? 88 : Math.max(150, h * 0.27)) / h, ...this.safe }; }
  /** every corner of the things to show, in stage coordinates */
  corners(list, pad = 0) { const P = [], b = new THREE.Box3(), m = new THREE.Matrix4(), s = this.ctx.stage; s.updateWorldMatrix(true, false); m.copy(s.matrixWorld).invert(); for (const o of [].concat(list)) { if (o.isVector3 || Array.isArray(o)) { P.push(V(o)); continue; } if (o.at && o.w) { const [x, y, z] = o.at; for (const i of [-1, 1]) for (const j of [-1, 1]) P.push(new THREE.Vector3(x + i * o.w / 2, y + j * o.h / 2, z)); continue; } const list = o.blocks ? o.blocks.filter(q => (q.gone || 0) < 0.5 && q.visible) : [o]; for (const q of list) { q.updateWorldMatrix(true, true); if (q.isBlock) { const h = q.body.scale.x / 2 * q.scale.x, c = q.getWorldPosition(new THREE.Vector3()).applyMatrix4(m); for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) P.push(new THREE.Vector3(c.x + i * h, c.y + j * h, c.z + k * h)); } else { b.setFromObject(q); if (b.isEmpty()) continue; for (const i of [b.min.x, b.max.x]) for (const j of [b.min.y, b.max.y]) for (const k of [b.min.z, b.max.z]) P.push(new THREE.Vector3(i, j, k).applyMatrix4(m)); } } } if (pad) { const c = P.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(P.length); for (const p of P) p.add(p.clone().sub(c).setLength(pad)); } return P; }
  /**
   * The camera that shows all these things, and only them, inside the free area of the screen. The view does not move when a caption opens or closes.
   * fill = part of the free area that is used, yaw 0 = from the front, pitch in radians above the horizon.
   * soft = how much what is behind the lesson goes out of focus (0 = everything stays sharp).
   * big = how large a thing of 1.5 m may get, in parts of the smaller side of the screen: a lesson breathes. Give 0.6 for a close-up.
   */
  frame(what, { dur = 1.4, yaw = 0, pitch = 0.2, fov = 30, pad = 0, fill = 1, min = 0, big = this.ctx.portrait ? 0.36 : 0.23, area, ease = 'cine', soft = 0.85 } = {}) {
    const rig = this.ctx.app.rig, P = this.corners(what, pad), solve = () => {
      const a = { ...this.area(), ...area }, asp = this.ctx.app.camera.aspect, ty = Math.tan(fov * Math.PI / 360), tx = ty * asp, b = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new THREE.Vector3().crossVectors(b, r), mid = (p, q) => [(p + q) / 2 - (q - p) / 2 * fill, (p + q) / 2 + (q - p) / 2 * fill], [x0, x1] = mid(a.x0, a.x1), [y0, y1] = mid(a.y0, a.y1), X = [2 * x0 - 1, 2 * x1 - 1], U = [1 - 2 * y1, 1 - 2 * y0], Q = P.map(p => [p.dot(r), p.dot(u), p.dot(b)]);
      const room = (D, i, k, L) => { let lo = -1e9, hi = 1e9; for (const q of Q) { const d = D - q[2]; if (d < 0.5) return null; lo = Math.max(lo, q[i] - L[1] * k * d); hi = Math.min(hi, q[i] - L[0] * k * d); } return [lo, hi]; }; let lo = 0.5, hi = 400; for (let i = 0; i < 44; i++) { const D = (lo + hi) / 2, h = room(D, 0, tx, X), v = room(D, 1, ty, U); if (h && v && h[0] <= h[1] && v[0] <= v[1]) hi = D; else lo = D; } const D = Math.max(hi, min, Math.max(...Q.map(q => q[2])) + 1.5 / (2 * Math.min(tx, ty) * big)), h = room(D, 0, tx, X), v = room(D, 1, ty, U), cx = (h[0] + h[1]) / 2, cy = (v[0] + v[1]) / 2, zm = Q.reduce((s, q) => s + q[2], 0) / Q.length, eye = r.clone().multiplyScalar(cx).addScaledVector(u, cy).addScaledVector(b, D); return { pos: eye, look: eye.clone().addScaledVector(b, -(D - zm)), fov }; };
    const f = solve(), box = { solve, safe: true }; this.ctx.dir.rest = null; if (soft) { const m = P.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(P.length), r = Math.max(...P.map(p => Math.abs(p.z - m.z))); const at = this.ctx.stage.localToWorld(m), o = { range: 3.4 + r, blur: soft }; this.ctx.dir.rest = [at, o]; this.ctx.app.post?.focus?.(at, o); } return this.ctx.cam._go(f.pos, f.look, f.fov, 0, dur, ease, box);
  }
  /**
   * A picture composed like on the storyboard: places in % of the free area of the screen (x to the right, y down), one pair for a phone held upright, one for a wide screen.
   *   const P = S.board({ at: [0, 2.8, 1], tall: 104, wide: 92 });    pixels for one metre: free area 350 x 480 on a phone, 1180 x 430 on a computer
   *   block.position.copy(P([50, 34], [50, 44])); P.look({ dur: 1.2 }); P.m(96) = the length of 96 px of this picture
   */
  board({ at = [0, 2.8, 0], tall = 100, wide = 84 } = {}) { const port = this.ctx.portrait, px = port ? tall : wide, W = port ? 350 : 1180, H = port ? 480 : 430, c = V(at), f = (a, b = a, z = 0) => { const [x, y] = port ? a : b; return new THREE.Vector3(c.x + (x / 100 - 0.5) * W / px, c.y + (0.5 - y / 100) * H / px, c.z + z); }; f.m = n => n / px; f.box = { at: c.toArray(), w: W / px, h: H / px }; f.look = (o = {}) => this.frame([f.box], { big: 9, pitch: 0.12, ...o }); return f; }
  /** the scenery melts into the light around the lesson. k 0..1, r0 = metres that stay clear around the middle of the stage */
  calm(k = 0.1, { r0, r1, dur = 1.2 } = {}) { const E = this.ctx.env; E.calm?.({ k, ...(r0 != null && { r0 }), ...(r1 != null && { r1 }) }, dur); return this; }
  /** several things arrive one after the other */
  async enter(list, { gap = 0.09, dur = 0.5 } = {}) { const c = this.ctx; await Promise.all([].concat(list).map(async (o, i) => { const s = o.scale.x || 1; o.visible = false; await c.wait(i * gap); o.visible = true; await c.tween(dur, k => o.scale.setScalar(Math.max(0.001, s * k)), 'back'); })); }
  async leave(list, { gap = 0.05, dur = 0.35 } = {}) { const c = this.ctx; await Promise.all([].concat(list).map(async (o, i) => { const s = o.scale.x || 1; await c.wait(i * gap); await c.tween(dur, k => o.scale.setScalar(Math.max(0.001, s * (1 - k))), 'in'); o.visible = false; o.scale.setScalar(s); })); }
}
Object.defineProperties(Stage.prototype, Object.getOwnPropertyDescriptors(PLAY));
export const stage = ctx => ctx._stage ||= new Stage(ctx);
