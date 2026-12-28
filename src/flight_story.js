// What is told at sea: three sentences before the first departure, each with one picture; the comet of tonight, which comes closer from island to island;
// and the name of an act, written in the sky while the boat sails to its first island.
import { THREE } from './core/kit.js';
import { uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Block } from './core/stage.js';
import { GLASS, Thread } from './core/stage_base.js';
import { ACTS, TALE } from './content/voyage.js';
import { ORDER } from './world.js';
import { pol } from './world_shape.js';
import { plain } from './core/ui_text.js';
import { damp, lerp, smooth } from './core/noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', NOVA = { name: 'Nova', color: '#1f5eff' };

// ---------- the comet ----------
/** One quad as far as the stars, behind the dome when one arrives from its front, the tail away from the sun. x runs along the tail and y across it, in radians. A pale stroke by day, a light at dusk */
function farComet() {
  const H = V3(-0.556, 0.326, 0.765).normalize(), X = V3(0.679, 0.545, 0.493), L = 0.36; X.addScaledVector(H, -X.dot(H)).normalize(); const Yv = V3().crossVectors(H, X), k = { value: 0 }, s = { value: 1 };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uK: k, uS: s, uH: { value: H }, uX: { value: X }, uY: { value: Yv } },
    vertexShader: `varying vec2 vP; uniform vec3 uH, uX, uY; uniform float uS; void main(){ vP = vec2(mix(-0.05, ${L + 0.02}, position.x + 0.5), position.y*0.17); vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4((uH + (uX*vP.x + uY*vP.y)*uS)*500.0, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec2 vP; uniform float uK, uNight, uTime; void main(){ float u = clamp(vP.x/${L}, 0.0, 1.0), r = length(vP), w = 0.0035 + 0.040*pow(u, 0.85), y = (vP.y - 0.045*u*u)/w, g = (vP.y + 0.016*u)/(0.0022 + 0.012*u);
      float on = smoothstep(-0.002, 0.010, vP.x), dust = exp(-y*y*1.6)*pow(1.0 - u, 1.7)*on*(0.86 + 0.14*sin(y*5.0 + u*9.0 - uTime*0.4)), gas = exp(-g*g*1.8)*pow(1.0 - u, 1.25)*on, head = exp(-r*330.0)*1.6 + exp(-r*72.0)*0.42;
      vec3 day = vec3(1.0, 0.995, 0.97), c = mix(day, vec3(1.0, 0.86, 0.62), uNight*0.7)*dust*0.55 + mix(day, vec3(0.62, 0.84, 1.0), uNight*0.8)*gas*0.60 + mix(day, vec3(0.93, 1.0, 0.98), uNight)*head; float a = clamp(dust*mix(0.86, 0.55, uNight) + gas*mix(0.80, 0.60, uNight) + head, 0.0, 1.0);
      gl_FragColor = vec4(c/max(a, 1e-3)*mix(1.0, 1.35, uNight), a*uK*mix(0.86, 1.0, uNight));${OUT}` }));
  m.frustumCulled = false; m.renderOrder = -8; m.raycast = () => {}; m.userData.noPick = true; return { m, k: k, s, dir: H };
}

// ---------- the same book everywhere ----------
/** where the other copies stand: how far aside for one metre ahead, metres ahead. The first list is for a wide screen, the second for a phone held upright */
const FAR = [[[-0.30, 66], [0.33, 80], [-0.57, 92], [0.62, 104], [-0.185, 132], [0.20, 156], [-0.42, 170], [0.45, 196], [-0.105, 236], [0.115, 268]], [[-0.150, 74], [0.160, 92], [-0.088, 138], [0.096, 170], [-0.205, 186], [0.215, 214]]];
const SIDE = 3.4, STEP = 5.05, FOOT = 2.5, SEEN = 4;
/** Columns of blocks that stand on the sea. The nearest one is made of the glass of the lessons; all the others are one single mesh. A new page comes to every one of them at the same moment */
class Books extends THREE.Group {
  constructor(app, port, first = 2996) {
    super(); this.app = app; this.t = 0; this.s = 0; this.want = 0; this.k = 0; this.gone = false; this.said = -1; const num = i => (first + i).toLocaleString(app.lang === 'fr' ? 'fr-FR' : 'en-US').replace(/\u202f/g, '\u2009'); this.num = num;
    this.near = Array.from({ length: SEEN + 1 }, (_, i) => { const b = new Block({ size: SIDE, seed: 11 + i * 5, pays: 4 + i % 3, n: num(i) }); b.at = i; b.thread('y'); this.add(b); return b; }); this.line = new Thread([[0, -1, 0], [0, 1, 0]], { color: '#4c97ff', width: 0.11 }); this.add(this.line);
    const [a, b, c] = GLASS.sys.map(h => new THREE.Color(h)); this.at = FAR[port ? 1 : 0]; const n = this.at.length * (SEEN + 2);
    this.far = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.115), new THREE.ShaderMaterial({ uniforms: { ...uniforms, uA: { value: a }, uB: { value: b }, uC: { value: c } }, vertexShader: 'varying vec3 vO, vN, vP; void main(){ vO = position; vN = mat3(modelMatrix)*normal; vec4 w = modelMatrix*instanceMatrix*vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `${SKY_GLSL}\n${HAZE_GLSL}\nvarying vec3 vO, vN, vP; uniform vec3 uA, uB, uC, uKeyDir; void main(){ vec3 n = normalize(vN), v = vP - cameraPosition, a = abs(vO)*2.0; float d = length(v); v /= d; float edge = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)), l = dot(n, uKeyDir)*0.5 + 0.5, fz = 0.02 + 0.34*pow(1.0 - max(-dot(v, n), 0.0), 4.0); vec3 rf = reflect(v, n);
        vec3 c = mix(uB, uA, clamp(0.34 + 0.40*l + 0.42*vO.y, 0.0, 1.0)); c = mix(c, uC, smoothstep(0.76, 0.92, edge)*0.55 + 0.10*(1.0 - smoothstep(0.0, 0.5, length(vO.xy + vec2(0.0, 0.30))))); c = mix(c, skyBase(vec3(rf.x, abs(rf.y), rf.z)), fz); vec4 h = sysHaze(v, d, cameraPosition.y); gl_FragColor = vec4(mix(c, h.rgb, h.w), 1.0);${OUT}` }), n);
    this.far.frustumCulled = false; this.add(this.far); this.traverse(o => { o.userData.noPick = true; }); this.q = new THREE.Quaternion(); this.mx = new THREE.Matrix4(); this.p = V3(); this.z = V3(); this.lay(0);
  }
  /** the eye stands at e and looks along d (flat, one metre long); the nearest column is `ahead` metres in front of it */
  stand(e, d, ahead) { this.position.set(e.x + d.x * ahead, 0, e.z + d.z * ahead); this.rotation.y = Math.atan2(-d.x, -d.z); this.ahead = ahead; this.lay(0); return this; }
  /** height of page number i, and how much of it is there */
  page(i) { const u = i - this.s, late = i === this.want + SEEN - 1 ? this.fall : 0; return { y: FOOT + u * STEP + late * 17 + (this.rise - 1) * (SEEN * STEP + 4), k: u > SEEN - 0.02 ? 0 : 1 - smooth(0.55, 1, late) }; }
  lay(dt) {
    const calm = this.app.reduced; this.t += dt; this.k = calm ? (this.gone ? 0 : 1) : damp(this.k, this.gone ? 0 : 1, this.gone ? 3.2 : 2.2, dt); this.rise = this.k * (2 - this.k); const turn = calm ? 0 : Math.floor(Math.max(0, this.t - 0.9) / 3.6); if (turn > this.want && !this.gone) { this.want = turn; this.fall = 1; } this.fall = Math.max(0, (this.fall || 0) - dt / 1.15); this.s = damp(this.s, this.want, 3.4, dt); if (this.want - this.s < 1e-3) this.s = this.want;
    if (this.fall === 0 && this.want > this.said && this.want) { this.said = this.want; if (!this.gone) this.app.audio.play('lock', { vol: 0.5 }); this.flash = 1; } this.flash = Math.max(0, (this.flash || 0) - dt * 1.6);
    for (const b of this.near) { if (b.at - this.s < -1.02) { b.at += SEEN + 1; b.number(this.num(b.at)); } const g = this.page(b.at); b.position.y = g.y; b.fade(1 - g.k); b.lit(b.at === this.want + SEEN - 1 ? this.flash * 0.5 : 0); }
    const top = this.page(this.want + SEEN - 1 - (this.fall > 0.35 ? 1 : 0)).y; this.line.set([[0, -1.5, 0], [0, Math.max(top, -1.4), 0]]); let j = 0;
    for (const [x, z] of this.at) { const px = x * z, pz = this.ahead - z, put = (y, sx, sy) => { this.p.set(px, y, pz); this.z.set(sx, sy, sx); this.far.setMatrixAt(j++, this.mx.compose(this.p, this.q, this.z)); }; for (let i = 0; i <= SEEN; i++) { const g = this.page(Math.floor(this.s + 1e-3) + i); put(g.y, SIDE * Math.max(g.k, 1e-3), SIDE * Math.max(g.k, 1e-3)); } put((top - 1.5) / 2, 0.10, Math.max(0.01, top + 1.5)); }
    this.far.instanceMatrix.needsUpdate = true; return !(this.gone && this.k < 0.02);
  }
  free() { this.removeFromParent(); this.near.forEach(b => b.dispose()); this.line.dispose(); this.far.geometry.dispose(); this.far.material.dispose(); this.far.dispose(); }
}

// ---------- the story ----------
/** where the opening is told: the front of the observatory, past the two nearest islands, with nothing between the boat and the dome; then a stretch of sea without a rock. Angle and distance on the chart, and where one looks */
const FRONT = pol(-57, 134), SEA = pol(-66, 215), OUT_TO_SEA = V3(Math.cos(-25 * Math.PI / 180), 0, Math.sin(-25 * Math.PI / 180));

export class Story {
  constructor(app) { this.app = app; this.comet = farComet(); app.sky.add(this.comet.m); this.shot = -1; this.books = null; this.e = V3(); this.a = V3(); this.d = V3(); this.t = 0; this.words = null; this.left = 0; }
  /** the act that starts with island k, or null */
  static act(k) { const n = ACTS.findIndex(a => a.isles[0] === k); return n < 0 ? null : { n, ...ACTS[n], before: ACTS[n - 1] || null }; }

  /** the three sentences before the first departure, one picture each; the pages turn in the mist. port: where the voyage starts. Resolves once the pearl is back at the bow */
  async tell(port) {
    const A = this.app, dome = () => A.world.isles.observatoire.there && (A.mist || 0) * 114 < 0.6; for (let i = 0; i < TALE.fr.length; i++) { await A.ui.mist(() => this.scene(i || dome() ? i : 2, port)); /* the dome of the first picture may still be in the making, or in the mist: then the pearl is there from the beginning */ await new Promise(r => { A._line = () => A.ui.say(TALE[A.lang][i], NOVA, r); A._line(); }); }
    await this.away();
  }
  /** the third picture alone, for who has read the three sentences on the first screen */
  pearl(port) { const A = this.app; A.flight.cine.end(); A.mode = 'cut'; document.body.dataset.mode = 'cut'; this.scene(2, port); const P = A.player, to = A.world.isles[A.gaze].pos; for (let i = 0; i < 30; i++) P.hover(0.1, A.time + i * 0.1, to); /* the pearl is already up, the boat at rest */ }
  /** the pearl goes back to the bow and the camera behind the boat */
  async away() { const A = this.app; A._line = null; this.scene(-1); A.audio.play('drop'); await new Promise(r => setTimeout(r, A.test || A.reduced ? 0 : 1400)); }
  /** 0: the dome far away, and the comet above it. 1: the book, and its copies as far as one can see. 2: our payment. -1: back behind the boat */
  scene(i, port) {
    const A = this.app, P = A.player, F = A.flight, tall = innerHeight > innerWidth; if (i === this.shot) return; this.shot = i; this.t = 0; P.g.pay.state.rise = i === 2 ? 1 : 0; P.g.visible = i !== 0 || !tall; /* on a phone held upright the boat would stand in front of the dome */ A.gaze = i ? A.nextKey() : 'observatoire'; if (i < 0) return F.cine.swing(2.4); /* round the boat, never through its sail */
    if (!i || A.mode !== 'cut') { F.cine.end(); A.mode = 'cut'; document.body.dataset.mode = 'cut'; } /* whichever picture comes first */
    if (i === 0) P.place(V3(FRONT[0], 12, FRONT[1]), Math.atan2(-FRONT[0], -FRONT[1]));
    if (i === 1) { this.books?.free(); this.books = new Books(A, tall); this.look(1); this.books.stand(this.e, this.d, tall ? 39 : 44); A.scene.add(this.books); } else if (this.books) { this.books.free(); this.books = null; }
    if (i === 2 && port) P.place(port.p, port.yaw);
  }
  /** the eye e, the point a it looks at and the lens of a picture */
  look(i, t = this.t) {
    const P = this.app.player, tall = innerHeight > innerWidth, flat = innerHeight < 480, h = P.home || P.pos, e = this.e, a = this.a, d = this.d, sway = this.app.reduced ? 0 : Math.sin(t * 0.21), slow = this.app.reduced ? 0 : 3 * (1 - Math.exp(-t * 0.12));
    if (i === 0) { d.set(-FRONT[0], 0, -FRONT[1]).normalize(); e.set(FRONT[0], h.y, FRONT[1]).addScaledVector(d, slow - (tall ? 22 : 20)); e.x += d.z * (tall ? 2.6 : 7.2); e.z -= d.x * (tall ? 2.6 : 7.2); e.y += 0.8 + sway * 0.3; a.copy(e).addScaledVector(d, 60); a.y += tall ? 13.4 : 10.4; return tall ? 54 : 40; }
    if (i === 1) { d.copy(OUT_TO_SEA); e.set(SEA[0], 12 + sway * 0.5, SEA[1]).addScaledVector(d, slow * 0.6); a.copy(e).addScaledVector(d, 40); a.y -= tall ? 5.1 : flat ? 4.0 : 4.3; return tall ? 52 : flat ? 46 : 40; }
    const y = P.yaw + (tall ? 0.72 : 0.62) + sway * 0.05, D = tall ? 5.4 : 4.3; P.g.pay.getWorldPosition(a); a.y += 0.78; d.set(Math.sin(y), 0, Math.cos(y)); e.copy(a).addScaledVector(d, D); e.y += 0.55; return tall ? 36 : 32;
  }
  /** one image of the opening: the camera of the picture on screen */
  view(cam, dt) { if (this.shot < 0) return; this.t += dt; const f = this.look(this.shot); cam.position.copy(this.e); cam.up.copy(UP); cam.lookAt(this.a); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }

  /** the boat leaves for island k: the first one of an act has its name written in the sky. Returns how long it takes to read, in seconds */
  act(k) {
    const A = this.app, S = Story.act(k), l = A.lang; this.hush(); if (!S) return 0; const n = ACTS.length, over = A.ui.L.act.replace('{n}', S.n + 1).replace('{t}', n); this.words = [...(S.before ? [{ line: S.before[l].end }] : []), { over, title: S[l].name, line: S[l].line }]; this.left = 0; return this.words.reduce((s, w) => s + Story.time(w), 0);
  }
  /** everything is done: the last line of the story, over the lit archipelago */
  end() { this.hush(); this.words = [{ line: ACTS.at(-1)[this.app.lang].end }]; this.left = 1.6; }
  /** seconds that a group of words asks for */
  static time(w) { return 1.8 + plain(`${w.title || ''} ${w.line || ''}`).length * 0.05; }
  hush() { if (this.words) { this.words = null; this.app.ui.sky(null); } }

  update(dt) {
    const A = this.app, C = this.comet, on = A.mode !== 'level' && !A.progress.stars.observatoire ? 1 : 0, near = A.doneCount() / (ORDER.length - 1); C.k.value = damp(C.k.value, on * lerp(0.8, 1, near), on ? 0.9 : 6, dt); C.s.value = lerp(0.9, 1.25, near); C.m.visible = C.k.value > 0.004;
    if (A.mode !== 'cut' && this.shot >= 0) { this.shot = -1; A._line = null; A.player.g.pay.state.rise = 0; A.player.g.visible = true; if (this.books) this.books.gone = true; } if (this.books && !this.books.lay(Math.min(dt, 0.1))) { this.books.free(); this.books = null; }
    const J = this.jelly ??= A.world.group.getObjectByName('meduses') || null; if (J) J.material.visible = this.shot !== 2; // the jellyfish wait outside the portrait of the pearl
    if (!this.words) return; if (A.mode !== 'fly' || A.game) return this.hush(); if (A.ui.$('#card') || (this.left -= dt) > 0) return; const w = this.words.shift(); A.ui.sky(w || null); if (w) this.left = Story.time(w); else this.words = null;
  }
}
