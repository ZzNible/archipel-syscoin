// The inhabitants: their skeleton, their light and the way they act. One skinned mesh per person (one draw call), everything animated by code:
// breathing, weight shift, blinking, gaze, lips and jaw, hand gestures, emotes, walking, sitting, cloth and hair that lag behind.
// Their forms and clothes are made in people_cast.js, people_head.js and people_form.js.
import * as THREE from 'three';
import { Builder, xf, glow, PAL, matGlow } from './kit.js';
import { surface, surfaceLevel } from './surface.js';
import { patch, uniforms } from './env.js';
import { rng, clamp } from './noise.js';
import { current, follow } from './quality.js';
import { CAST, HOLD, FLAME, tailoring, sewing, bearing } from './people_cast.js';
import { drain } from './works.js';
import { HC, HS, HZ, EYE, EYE_Y, EYE_Z, MOUTH_Y } from './people_head.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** set once by the camera rig: lets everybody meet the eye of the player */
export const world = { camera: null, reduced: false };
/** casting.on(role): called each time a named character enters a scene (studio.js then takes the portrait) */
export const casting = { on: null };

// ---------- skeleton: name, parent, pivot in the rest pose (feet on y = 0, facing +z, left hand at +x). From HEAD[0] to HEAD[1]: all that turns with the head ----------
const HY = EYE_Y, MY = HC + MOUTH_Y * HS, EX = EYE.x * HS;
const BONES = [
  ['root', null, 0, 0, 0], ['hips', 'root', 0, 0.76, 0], ['chest', 'hips', 0, 0.92, -0.005], ['armL', 'chest', 0.185, 1.205, -0.008], ['foreL', 'armL', 0.222, 0.965, -0.012], ['handL', 'foreL', 0.238, 0.735, 0.012], ['toolL', 'handL', ...HOLD], ['armR', 'chest', -0.185, 1.205, -0.008], ['foreR', 'armR', -0.222, 0.965, -0.012], ['handR', 'foreR', -0.238, 0.735, 0.012], ['toolR', 'handR', -HOLD[0], HOLD[1], HOLD[2]],
  ['legL', 'hips', 0.085, 0.74, 0], ['shinL', 'legL', 0.092, 0.41, 0.005], ['footL', 'shinL', 0.095, 0.085, -0.012], ['legR', 'hips', -0.085, 0.74, 0], ['shinR', 'legR', -0.092, 0.41, 0.005], ['footR', 'shinR', -0.095, 0.085, -0.012], ['skirt', 'hips', 0, 0.86, 0], ['cape', 'chest', 0, 1.20, -0.10],
  ['head', 'chest', 0, 1.305, -0.012], ['hair', 'head', 0, HC + 0.03, -0.09], ['eyes', 'head', 0, EYE_Y, EYE_Z], ['lidD', 'head', 0, EYE_Y, EYE_Z], ['irisL', 'head', EX, EYE_Y, EYE_Z], ['irisR', 'head', -EX, EYE_Y, EYE_Z], ['browL', 'head', 0.038, EYE_Y + 0.030, 0.10], ['browR', 'head', -0.038, EYE_Y + 0.030, 0.10], ['jaw', 'head', 0, HC - 0.012, HZ + 0.006], ['mouthL', 'head', 0.028, MY, 0.10], ['mouthR', 'head', -0.028, MY, 0.10], ['open', 'head', 0, MY - 0.001, 0.10],
];
const B = Object.fromEntries(BONES.map((b, i) => [b[0], i])), WIDE = /^(arm|fore|hand|tool)[LR]$/;
export const HEAD = [B.head, B.open], LIDS = [B.eyes, B.irisR];

/**
 * The face, told in a few words between 0 and 1 and shared with the photographer. shut: the lids ; wide: eyes wide open ; glad: lower lids up, cheeks up ; smile: -1..1.2 ; open: the mouth ; round: a small round mouth ; up, one, knit: the brows (both, the left one, towards each other) ; x, y: where the eyes look
 */
export function mimic(J, { shut = 0, wide = 0, glad = 0, smile = 0.4, open = 0, round = 0, up = 0, one = 0, knit = 0, x = 0, y = 0 }) {
  const r = n => J[n].userData.r; J.eyes.rotation.x = Math.max(-0.16 * wide, 0.80 * shut + 0.10 * glad * (1 - shut) - 0.16 * wide + Math.max(0, -y) * 0.30 - Math.max(0, y) * 0.14); J.lidD.rotation.x = -0.24 * glad * (1 - shut) + 0.05 * wide - 0.04 * shut;
  for (const k of ['irisL', 'irisR']) J[k].rotation.set(-y * 0.42, x * 0.46, 0);
  const s = smile * (1 - round * 0.8); J.jaw.rotation.x = open * 0.165; J.open.scale.set(1 - round * 0.35, Math.max(0.02, open * 1.75), 1); for (const [n, k] of [['mouthL', 1], ['mouthR', -1]]) { const p = r(n); J[n].position.set(p.x + k * (s * 0.0042 - round * 0.0075), p.y + s * (s > 0 ? 0.0066 : 0.0052) - open * 0.0035, p.z - Math.abs(s) * 0.0030); }
  for (const [n, k] of [['browL', 1], ['browR', -1]]) { const p = r(n); J[n].position.set(p.x - k * knit * 0.004, p.y + up * 0.011 + (k > 0 ? one : 0) * 0.009 + knit * 0.002, p.z); J[n].rotation.z = -k * (knit * 0.30 + (k > 0 ? one : 0) * 0.10); }
}

// ---------- shared resources ----------
const geos = new Map(); let mats = null;
/** wool catches the light on its edges, and the lantern they carry really lights them: a warm pool computed from the rest pose, no extra light in the scene */
const SHEEN = /* glsl */`{ float ck = vSid.x; if (ck > 6.5 && ck < 7.5) { float f = 1.0 - clamp(abs(dot(sysN, sysV)), 0.0, 1.0); outgoingLight += diffuseColor.rgb * (irradiance * 0.3183) * f * f * 0.55; } }`;
/** a nose or a fold throws no shadow of its own on the map (it is too coarse for them): only what is a hand further away does, the brim of a hat, an arm, a wall */
const SELF = THREE.ShaderChunk.shadowmap_vertex.replaceAll('shadowWorldPosition = worldPosition +', 'shadowWorldPosition = worldPosition + vec4( uKeyDir * 0.10, 0.0 ) +');
function materials() {
  if (mats) return mats; const mk = lamp => surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), { rim: 0.10, key: 'folk' + lamp, extraFrag: SHEEN + (lamp ? /* glsl */`{ vec3 lp = vec3(0.24, 0.78, 0.30) - vRest; float ld = dot(lp, lp); float lf = 0.045 / (0.04 + ld) * (0.45 + 0.55 * clamp(dot(normalize(lp + 1e-5), vRestN), -0.4, 1.0)); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.62, 0.30) * clamp(lf, 0.0, 0.8) * (0.30 + 0.90 * uNight); }` : '') }), {});
  mats = [0, 1].map(l => { const m = mk(l), f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uKeyDir;').replace('#include <shadowmap_vertex>', SELF); sh.fragmentShader = sh.fragmentShader.replace('nonPerturbedNormal, viewMatrix)) : 0.0;', '$& if (vSid.x > 10.5 && vSid.x < 11.5) sysSh = mix(1.0, sysSh, 0.55 * smoothstep(0.05, 0.45, nl) + 0.12);'); if (!l) return; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vRestN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vRestN = normal;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vRestN;'); }; m.customProgramCacheKey = () => k() + '|ppl' + l; return m; }); return mats;
}
const BOUND = new THREE.Sphere(V3(0, 0.9, 0), 1.7);
/** passers-by are sewn after the start, one at a time, or when they are first seen */
const queue = []; let needle = 0; const go = () => { const f = queue.shift(), t = performance.now(); let more = false; try { do more = f() === false; while (more && performance.now() - t < 4); } finally { if (more) queue.unshift(f); needle = queue.length ? setTimeout(go, more ? 30 : 250) : 0; } };
/** work that can wait until the game runs, one piece at a time. f: does its work, or a small part of it and answers false while something is left to do */
export const later = f => { queue.push(f); needle ||= setTimeout(go, 1500); };
/** somebody seen from afar before the tailor has finished: a few milliseconds of sewing in each picture, for all of them together */
const rush = { t: -1, ms: 0 }, some = R => { const t = uniforms.uTime.value, a = performance.now(); if (t !== rush.t) { rush.t = t; rush.ms = 4; } while (performance.now() - a < rush.ms && !R.step()); rush.ms -= performance.now() - a; };
let none = null; const nobody = () => { if (!none) { none = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aS', 4], ['aU', 4], ['skinIndex', 4], ['skinWeight', 4]]) none.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); none.setIndex([0, 1, 2]); none.userData.big = 3; none.boundingSphere = BOUND; } return none; };
const flameGeo = () => { let g = geos.get('flame'); if (!g) { const b = new Builder(); b.glow(new THREE.CylinderGeometry(0.029, 0.031, 0.066, 10), PAL.lamp, xf(0, -FLAME, 0), 1.9); g = b.build().userData.glow.geometry; geos.set('flame', g); } return g; };

/** where somebody touches the ground: the light that two soles and a body keep away from it. One quad, multiplied with the ground. uF: how far each foot is forward, and how high (left, right) ; uUp: the whole body in the air */
const under = () => /* glsl */`varying vec2 vP; uniform vec4 uF; uniform float uUp; float foot(vec2 c, float h){ vec2 q = (vP - c)/(vec2(0.088, 0.155)*(1.0 + h*4.0)); return exp(-dot(q, q))*max(0.0, 1.0 - h*4.0); }
void main(){ float r = length(vP*vec2(1.0, 1.15) - vec2(0.0, 0.03)), all = exp(-r*r*6.0)*(1.0 - smoothstep(0.45, 0.82, r))/(1.0 + uUp*5.0), k = 1.0 - (1.0 - 0.86*foot(vec2(0.10, uF.x + 0.045), uF.y))*(1.0 - 0.86*foot(vec2(-0.10, uF.z + 0.045), uF.w))*(1.0 - 0.62*all); vec3 f = mix(vec3(1.0), vec3(0.15, 0.17, 0.23), k); ${current().post ? '' : 'f = pow(f, vec3(0.45)); /* here the picture is already written for the eye */'} gl_FragColor = vec4(f, 1.0); }`;
let sole = null; const SOLE = () => sole ||= [new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), follow(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uF: { value: new THREE.Vector4() }, uUp: { value: 0 } },
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
  fragmentShader: under() }), under)];

/** the clothes and the face of a character, made one piece at a time before anybody asks for them: a generator. person() and sitter() then find them ready */
export function* sewn(role, { lantern = false, skin = null } = {}) {
  const key = `${role}|${lantern}${skin || ''}`; let R = geos.get(key); if (R) return R; /* Nova stands small in her boat and is there from the first picture: a lighter mesh */ R = yield* tailoring(role === 'nova' ? Math.min(1, surfaceLevel()) : surfaceLevel(), B, { role, lantern, skin }); if (!geos.has(key)) geos.set(key, R); return geos.get(key);
}

const BY_CLOAK = Object.fromEntries(Object.entries(CAST).map(([k, v]) => [v.cloak, k]));

// ---------- acting ----------
const spring = (s, k, to, dt, w = 9, z = 0.72) => { const v = s.v[k] || 0, x = s.x[k] ?? to, a = -w * w * (x - to) - 2 * z * w * v; s.v[k] = v + a * dt; s.x[k] = x + s.v[k] * dt; return s.x[k]; };
/** arms: shoulder forward, shoulder out, elbow, twist. Hand positions that read well from afar */
const GESTURE = { open: { R: [-0.62, 0.42, -1.05, 0.5] }, both: { R: [-0.7, 0.36, -1.1, 0.4], L: [-0.7, 0.36, -1.0, 0.4] }, chest: { R: [-0.72, 0.02, -1.95, 0.7] }, side: { R: [-0.35, 0.72, -0.9, 0.2] }, tell: { R: [-1.15, 0.2, -0.75, 0.1] } };
const EMOTE = { joy: 1.7, worry: 2.2, surprise: 1.3, nod: 1.0, wave: 1.9, think: 2.6, point: 2.0, proud: 1.8, listen: 2.4 };
/** direction of the tool in the right hand, seen from the chest */
const AIM = { ferro: [-0.42, 0.9, 0.12], maren: [-0.35, 0.5, 0.8], ida: [-0.3, 0.75, 0.6], zelie: [-0.35, 0.85, 0.4], astra: [-0.35, 0.85, 0.42] };
const tmpV = V3(0, 0, 0), tmpW = V3(0, 0, 0), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Quaternion(), STAND = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(0, 1, 0));

export function person(cloak = '#3f56b0', { hat = 'hood', lantern = true, scale = 1, role = BY_CLOAK[cloak] || null, seed = null, skin = null } = {}) {
  const sd = seed ?? [...(cloak + hat)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), key = role ? `${role}|${lantern}${skin || ''}` : `${cloak}|${hat}|${sd}|${lantern}`;
  let R = geos.get(key); if (!R) { if (role) R = drain(sewn(role, { lantern, skin })); else { const it = sewing(B, { cloak, hat, seed: sd, lantern }), step = () => { if (!R.geo) R.geo = it.next().value || null; return !!R.geo; }; R = { F: bearing(sd), geo: null, step, sew: () => { while (!step()); } }; later(step); } geos.set(key, R); }
  const F = R.F, g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.scale.setScalar(scale); body.scale.setScalar(F.tall || 1); g.role = role; g.userData.person = g;
  const bones = BONES.map(([n, , x, y, z]) => { const b = new THREE.Bone(); b.name = n; b.userData.p = V3(WIDE.test(n) ? x + Math.sign(x) * (F.dx || 0) : x, y, z); return b; }), J = {}; BONES.forEach(([n, p], i) => { J[n] = bones[i]; if (p) { const q = bones[B[p]]; q.add(bones[i]); bones[i].position.copy(bones[i].userData.p).sub(q.userData.p); } else bones[i].position.copy(bones[i].userData.p); }); for (const b of bones) b.userData.r = b.position.clone();
  J.root.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones), me = new THREE.SkinnedMesh(R.geo || nobody(), materials()[lantern ? 1 : 0]); me.add(J.root); me.bind(skel, new THREE.Matrix4()); me.castShadow = true; me.receiveShadow = true; me.onBeforeShadow = () => me.geometry.setDrawRange(0, me.geometry.userData.big); me.onAfterShadow = () => me.geometry.setDrawRange(0, Infinity); /* buttons and single locks throw no shadow of their own */ me.boundingSphere = BOUND.clone(); body.add(me); g.userData.skin = me; if (role) casting.on?.(role);
  if (lantern) { const f = new THREE.Mesh(flameGeo(), matGlow()), h = glow(PAL.lamp, 0.62, 0.3); h.position.y = -FLAME; J.toolL.add(f, h); g.userData.halo = h; }
  const feet = [0, 0, 0, 0]; if (role && role !== 'nova') { const [q, m] = SOLE(), d = new THREE.Mesh(q, m); d.position.y = 0.034; d.renderOrder = -1; d.raycast = () => {}; d.onBeforeRender = () => { m.uniforms.uF.value.fromArray(feet); m.uniforms.uUp.value = Math.max(0, J.root.position.y); m.uniformsNeedUpdate = true; }; body.add(d); }
  // chapters used to pin hats and tools on the old cone-shaped villagers: named characters already wear their own
  if (role) { const attic = new THREE.Group(); attic.visible = false; g.userData.attic = attic; for (const q of [g, body]) { const add = q.add; q.add = function (...L) { for (const x of L) { if (x.userData?.lit || x.userData?.glow) attic.children.push(x); else add.call(q, x); } return q; }; } }

  // --- state
  const S = { x: {}, v: {} }, P0 = F.pose || {}, st = { talk: 0, on: false, em: null, et: 0, look: null, walk: null, sit: 0, w: 0, ph: Math.random() * 50, phase: 0 }, rnd = rng((Math.random() * 1e6) | 0);
  let last = -1, nb = 1 + rnd() * 3, bl = 0, sac = 0, gx = 0, gy = 0, gt = 'open', gn = 0, prev = null, turn = 0; const rest = g.rest = { R: P0.R || [-0.08, 0.1, -0.25], L: P0.L || (lantern ? [-0.30, 0.13, -0.86] : [0.02, 0.10, -0.24]) }; /* the arms when they do nothing: forward, out, elbow, twist */ let slim = null;
  const aim = AIM[role] && new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(...AIM[role]).normalize());
  const step = (dt, t) => {
    const T = t + st.ph, em = st.em, ek = em ? st.et / EMOTE[em] : 0, env = em ? Math.min(1, ek * 7) * Math.min(1, (1 - ek) * 4) : 0, is = n => em === n ? env : 0; if (em) { st.et += dt; if (st.et >= EMOTE[em]) st.em = null; }
    st.talk += ((st.on ? 1 : 0) - st.talk) * (1 - Math.exp(-dt * 9)); const talk = st.talk;
    // moved by the chapter? then it walks, and turns towards where it goes
    let v = 0, dir = 0; if (prev) { tmpV.copy(g.position).sub(prev); tmpV.y = 0; const d = tmpV.length(); if (d < 1.2 && dt > 0) { v = Math.min(4, d / dt / scale); if (v > 0.15) dir = Math.atan2(tmpV.x, tmpV.z) - g.rotation.y; } } (prev ||= V3(0, 0, 0)).copy(g.position);
    const wk = st.walk ?? clamp(v / 1.3), tw = spring(S, 'w', wk, dt, 10, 1); dir = Math.atan2(Math.sin(dir), Math.cos(dir)); turn = spring(S, 'turn', v > 0.15 && st.walk == null ? dir : 0, dt, 9, 0.9); st.phase += dt * (5.2 + 4.2 * Math.min(v || wk * 1.3, 2)) * (tw > 0.02 ? 1 : 0); const ph = st.phase, sw = Math.sin(ph) * tw;
    const lift = clamp((g.position.y - (st.y0 ??= g.position.y)) * 3), up = Math.max(is('joy'), lift * 0.9), sit = spring(S, 'sit', st.sit, dt, 8, 1);
    // gaze: somebody, or something, or a wandering eye that likes to come back to the player
    let yaw = 0, pit = 0; const L = st.look === 'camera' ? world.camera?.position : st.look?.isObject3D ? st.look.getWorldPosition(tmpW) : st.look, free = !L;
    if (free) { sac -= dt; if (sac <= 0) { sac = 1.4 + rnd() * 3.2; const c = rnd(); if (c < 0.45) { gx = 9; } else { gx = (rnd() - 0.5) * 1.5; gy = (rnd() - 0.6) * 0.35; } } }
    const at = L || (gx === 9 ? world.camera?.position : null); if (at) { me.updateWorldMatrix(true, false); tmpV.copy(at); me.worldToLocal(tmpV); yaw = Math.atan2(tmpV.x, tmpV.z) - turn; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); pit = Math.atan2(tmpV.y - HY, Math.hypot(tmpV.x, tmpV.z)); const far = Math.abs(yaw) > 1.9; yaw = clamp(yaw, -1.05, 1.05) * (far && free ? 0 : 1); pit = clamp(pit, -0.45, 0.55); } else { yaw = gx === 9 ? 0 : gx; pit = gy; }
    const hy = spring(S, 'hy', yaw, dt, 7.5, 0.85), hp = spring(S, 'hp', pit, dt, 7.5, 0.85), ey = clamp((yaw - hy * 0.72) * 0.9, -1, 1), ep = clamp((pit - hp * 0.72) * 0.9, -1, 1);
    // breath, weight, bounce
    const br = Math.sin(T * 1.7), sh = Math.sin(T * 0.47) * (1 - tw), bob = Math.abs(Math.sin(ph)) * tw, hop = em === 'joy' ? Math.max(0, Math.sin(ek * Math.PI * 4)) * env : 0, sq = em === 'joy' ? Math.max(0, -Math.sin(ek * Math.PI * 4)) * env : 0, start = is('surprise') * Math.max(0, 1 - ek * 3);
    J.root.rotation.y = turn; const jump = world.reduced ? 0.3 : 1; J.root.position.y = (hop * 0.2 + start * 0.1) * jump - sit * 0.30; const hs = 1 - sq * 0.1 + hop * 0.05 + start * 0.06; J.root.scale.set(1 / Math.sqrt(hs), hs, 1 / Math.sqrt(hs));
    J.hips.position.set(sh * 0.020, J.hips.userData.r.y + bob * 0.022 - Math.abs(sh) * 0.003 - tw * 0.012, 0); J.hips.rotation.set(tw * 0.03, sw * 0.12, -sh * 0.030 + sw * 0.02);
    const worry = is('worry'), think = is('think'), beat = talk * Math.sin(T * 5.1) * 0.5 + talk * Math.sin(T * 3.3) * 0.5;
    J.chest.rotation.set(spring(S, 'cx', tw * 0.06 + worry * 0.10 - up * 0.10 - start * 0.12 + talk * 0.045 + beat * 0.025, dt, 10, 0.6), hy * 0.2 + beat * 0.05 - sw * 0.2, sh * 0.05 - sw * 0.02); J.chest.scale.set(1 + br * 0.009, 1 + br * 0.011, 1 + br * 0.017);
    const nod = is('nod') * Math.sin(ek * Math.PI * 4) * 0.24, shake = worry * Math.sin(ek * 26) * 0.16;
    J.head.rotation.set(-hp * 0.7 + nod + beat * 0.05 + worry * 0.1 - up * 0.16 - think * 0.12 - tw * 0.06, hy * 0.6 + shake, spring(S, 'hz', talk * Math.sin(T * 1.9) * 0.075 + think * 0.17 + Math.sin(T * 0.31) * 0.03 - sh * 0.03 + is('listen') * 0.14, dt, 7, 0.8), 'YXZ');
    // eyes and mouth
    nb -= dt; if (nb <= 0) { bl = 1; nb = rnd() < 0.2 ? 0.28 : 1.8 + rnd() * 3.6; } bl = Math.max(0, bl - dt * 6.5); const shut = Math.sin(Math.min(1, bl) * Math.PI), happy = up, wide = is('surprise');
    const bu = spring(S, 'bu', wide + worry * 0.25 + up * 0.5 + think * 0.3 + Math.max(0, beat) * 0.55 - shut * 0.15, dt, 16, 0.7), bt = spring(S, 'bt', worry * 1.0 - is('proud') * 0.3 + think * 0.25, dt, 14, 0.7);
    const syl = Math.abs(Math.sin(T * 10.7) * Math.sin(T * 6.1 + 1.3)), mo = Math.max(talk * (0.10 + 0.72 * syl), up * 0.95, wide * 0.9), op = spring(S, 'mo', mo, dt, 30, 0.9), sm = spring(S, 'sm', worry > 0.1 ? -0.8 : 0.45 + up * 0.75 + is('proud') * 0.5 + is('wave') * 0.55, dt, 12, 0.8);
    mimic(J, { shut, wide, glad: spring(S, 'gl', clamp(happy * 0.9 + is('wave') * 0.5 + is('proud') * 0.35 + think * 0.25), dt, 12, 0.9), smile: sm, open: Math.max(0, op), round: clamp(wide * 0.9 + talk * (0.5 + 0.5 * Math.sin(T * 7.3)) * 0.55), up: bu, one: think * 0.9, knit: bt, x: spring(S, 'ix', ey, dt, 24, 0.9), y: spring(S, 'iy', ep + think * 0.55, dt, 24, 0.9) });
    // hands talk too
    if (talk > 0.4) { gn -= dt; if (gn <= 0) { gn = 0.9 + rnd() * 1.4; const L = ['open', 'chest', 'side', 'tell', 'both', 'rest', 'open']; gt = L[Math.floor(rnd() * L.length)]; } } const ge = talk > 0.4 ? GESTURE[gt] : null, light = 0.6;
    const arm = (s, base) => {
      let [a, o2, e, w] = [...base, 0]; const q = ge?.[s], busy = s === 'L' ? lantern : role === 'orso'; if (q && !busy) { a = q[0] + beat * 0.14; o2 = q[1]; e = q[2] + beat * 0.22; w = q[3]; }
      if (up > 0.05 && !busy) { a += (-2.75 - a) * up; o2 += (0.35 - o2) * up; e += (-0.35 - e) * up; w *= 1 - up; } else if (up > 0.05 && s === 'L') { a += (-0.75 - a) * up; e += (-1.15 - e) * up; }
      if (s === 'R' && role !== 'orso') { const wv = is('wave'), pt = is('point'); if (wv > 0) { a += (-2.6 - a) * wv; o2 += (0.5 - o2) * wv; e += (-0.5 + Math.sin(T * 13) * 0.42 - e) * wv; } if (think > 0) { a += (-1.0 - a) * think; o2 += (-0.12 - o2) * think; e += (-2.15 - e) * think; } if (pt > 0) { a += (-1.5 - pit - a) * pt; o2 += (clamp(-hy, -0.4, 1.1) - o2) * pt; e += (-0.08 - e) * pt; } }
      if (wide > 0 && !busy) { a += (-0.9 - a) * wide; o2 += (0.75 - o2) * wide; e += (-1.3 - e) * wide; } if (worry > 0 && !busy) { a += (-0.85 - a) * worry; o2 += (0.02 - o2) * worry; e += (-1.7 - e) * worry; }
      a += (s === 'L' ? 1 : -1) * sw * (s === 'L' && lantern ? 0.12 : 0.62) + br * 0.018; o2 += Math.abs(sh) * 0.02; const k = s === 'L' ? 1 : -1, A = J['arm' + s], E = J['fore' + s]; A.rotation.set(spring(S, 'a' + s, a, dt, 10, light), spring(S, 't' + s, w * -k, dt, 10, 0.8), spring(S, 'o' + s, o2 * k, dt, 10, light)); E.rotation.x = spring(S, 'e' + s, e, dt, 11, light);
    }; arm('R', rest.R); arm('L', rest.L);
    // legs
    for (const [q, k] of [['L', 1], ['R', -1]]) { const fw = -sw * k, kn = Math.max(0, Math.cos(ph) * k) * tw, th = fw * 0.52 - kn * 0.42 - sit * 1.42 - hop * 0.45 - sq * 0.35, sn = kn * 1.05 + (k > 0 ? 0.11 : 0.02) * (1 - tw) + Math.max(0, -fw) * 0.22 + sit * 1.40 + hop * 0.95 + sq * 0.7; J['leg' + q].rotation.set(th + (1 - tw) * (k > 0 ? -0.05 : 0.02), k * (0.16 - 0.10 * tw) + (k > 0 ? 0.10 : 0) * (1 - tw), k * (0.025 + hop * 0.08) + J.hips.rotation.z * -1); J['shin' + q].rotation.x = sn; J['foot' + q].rotation.x = -(th + sn) * (1 - 0.35 * tw) + hop * 0.5; const i = k > 0 ? 0 : 2; feet[i] = -0.33 * Math.sin(th) - 0.325 * Math.sin(th + sn); feet[i + 1] = Math.max(0, 0.655 - 0.33 * Math.cos(th) - 0.325 * Math.cos(th + sn) + J.root.position.y); }
    // cloth, hair and lantern follow late, and feel the wind
    const wd = uniforms.uWind?.value ?? 1, gu = uniforms.uGust?.value?.w ?? 0, wind = (Math.sin(T * 1.9) * 0.5 + Math.sin(T * 3.1 + 1) * 0.3) * (0.03 + 0.05 * gu) * wd; J.skirt.rotation.set(spring(S, 'kx', -tw * 0.12 + hop * 0.2 + wind * 0.8, dt, 6, 0.4), 0, spring(S, 'kz', -sh * 0.05 - sw * 0.1 + wind, dt, 6, 0.4)); const flare = 1 - sit * 0.2 + hop * 0.12; J.skirt.scale.set(flare, 1 - sit * 0.4, flare);
    J.cape.rotation.x = spring(S, 'pc', tw * 0.5 + hop * 0.6 - lift * 0.3 + wind * 2.2 + 0.04 + 0.12 * gu, dt, 5, 0.35); J.cape.rotation.z = spring(S, 'pz', wind * 1.2, dt, 5, 0.4); J.hair.rotation.x = spring(S, 'hx', -hop * 0.35 + tw * 0.12 - J.head.rotation.x * 0.25 + wind, dt, 8, 0.3); J.hair.rotation.z = spring(S, 'hh', -J.head.rotation.z * 0.4 - hy * 0.05, dt, 8, 0.3);
    if (lantern) { const ax = J.armL.rotation.x + J.foreL.rotation.x + J.chest.rotation.x + J.hips.rotation.x; J.handL.rotation.x = -(J.foreL.rotation.x + J.armL.rotation.x) * 0.42 - 0.25; J.toolL.rotation.set(-ax - J.handL.rotation.x + spring(S, 'lx', sw * 0.4 + wind * 2 + hop * 0.5, dt, 5, 0.25), 0, -J.armL.rotation.z - J.chest.rotation.z + spring(S, 'lz', wind * 1.5 + sh * 0.1, dt, 5, 0.25)); if (g.userData.halo) g.userData.halo.material.opacity = (0.10 + 0.40 * (uniforms.uNight?.value ?? 0)) * (1 + Math.sin(T * 7) * 0.07 + Math.sin(T * 17.3) * 0.07); }
    if (role === 'hana') { const ax = J.armR.rotation.x + J.foreR.rotation.x + J.chest.rotation.x; J.handR.rotation.x = -ax * 0.45; J.toolR.rotation.x = -ax * 0.55 + sw * 0.2; } else if (role === 'orso') J.handR.quaternion.copy(tmpQ.copy(J.armR.quaternion).multiply(J.foreR.quaternion).invert()).multiply(STAND); else if (aim) { tmpQ.copy(J.armR.quaternion).multiply(J.foreR.quaternion).invert().multiply(aim); const an = 2 * Math.acos(Math.min(1, Math.abs(tmpQ.w))); J.handR.quaternion.slerp(tmpP.identity().slerp(tmpQ, Math.min(1, 0.85 / Math.max(0.01, an))), 0.9); J.toolR.quaternion.slerp(tmpP.copy(J.handR.quaternion).invert().multiply(tmpQ), 0.9); } // the tool keeps pointing the same way whatever the arm does
  };
  const tick = () => { if (!slim && me.geometry !== R.geo) { if (!R.geo) if (g.patient) some(R); else R.sew(); if (R.geo) me.geometry = R.geo; } const t = uniforms.uTime.value; if (t === last) return; const dt = last < 0 ? 0 : t - last; last = t; if (dt > 0.5) { st.ph += 0.01; } let r = Math.min(0.3, Math.max(0, dt)); do { const h = Math.min(r, 1 / 45); step(h || 0.001, t - r + h); r -= h; } while (r > 1e-4); };
  g.tick = tick; g.bob = tick; g.update = tick; me.onBeforeRender = tick; me.userData.noPick = false;
  g.talk = on => { st.on = !!on; if (on) gn = 0.35; return g; }; g.emote = n => { if (EMOTE[n]) { st.em = n; st.et = 0; } return g; }; g.look = p => { st.look = p || null; return g; }; g.walk = k => { st.walk = k == null ? null : clamp(k); return g; }; g.sit = on => { st.sit = on === false ? 0 : 1; return g; }; g.idle = () => { st.on = false; st.look = null; st.em = null; };
  /** somebody who is never seen from near: another, lighter form of the same body */
  g.slim = f => { const q = !slim && R.geo ? f(R.geo) : null; if (q) { q.userData.big = Infinity; me.geometry = slim = q; } return g; };
  g.headAt = (out = V3(0, 0, 0)) => J.head.getWorldPosition(out).add(tmpV.set(0, 0.13 * scale, 0)); g.joints = J; step(0.001, uniforms.uTime.value); return g;
}
/** the same character for a photograph: it uses the geometry that is already in memory */
export const sitter = role => { const on = casting.on; casting.on = null; try { return person(CAST[role].cloak, { role, lantern: !geos.has(`${role}|false`) && geos.has(`${role}|true`) }); } finally { casting.on = on; } };
/** has this character entered a scene already? */
export const met = role => geos.has(`${role}|false`) || geos.has(`${role}|true`);
/** the names that have a face of their own */
export const ROLES = Object.keys(CAST);
