// The crossing: the skiff hangs by its anchor from a garland of Bitcoin lanterns and swings from one block to the next.
// Scenery and physics only: the challenge (ancre.js) and the chapter of the Anchor decide what happens and when.
import { THREE, PAL, G, Builder, xf, glowMat, glow, block, villager, matFlat, glyphTex, canvasTex } from '../core/kit.js';
import { clamp, damp, lerp, smooth } from '../core/noise.js';
import { Ribbon } from '../core/fx.js';
import { release } from '../core/flow.js';
import { skiff } from '../flight_skiff.js';
import { drawAnchor } from '../levels/ancre_set.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), UP = V3(0, 1, 0), RAD = Math.PI / 180;
/** sizes in metres: the blocks that count, the ends of the branches, the anchor and where it holds a block, the rope from the anchor to the mast, the skiff */
const BIG = 2.35, MID = 1.5, AK = 0.28, OFF = V3(0, 1.47, 1.33), ROPE = 3.72, SK = 0.74;
export const LIMIT = { lag: 36, age: 120, rival: 2 };

/**
 * What a careful signer decides. s = { ref, cand: { h, on: 'a' | 'b' | 'x' }, a: { tip }, b: { from, tip } | null, age: minutes }
 * a and b are two branches that part after the block b.from; the longer one is Bitcoin's active chain. 'x' = a hash that belongs to no chain.
 */
export function verdict(s) {
  const c = s.cand, b = s.b, lead = b && b.tip > s.a.tip ? 'b' : 'a', top = Math.max(s.a.tip, b ? b.tip : 0);
  if (c.on === 'x') return 'ghost'; if (b && c.h > b.from && c.on !== lead) return 'orphan';
  if (c.h < s.ref) return 'back'; if (top - c.h > LIMIT.lag) return 'far'; if (s.age > LIMIT.age) return 'old';
  if (b && Math.abs(s.a.tip - b.tip) <= LIMIT.rival) return 'rival'; return 'ok';
}

const FRAG = `uniform float uK,uN,uN2,uM,uA,uF; uniform vec3 uC,uC2,uD; varying vec2 vP;
float band(float r,float R,float w){float p=fwidth(r)*1.2;return smoothstep(w+p,w-p,abs(r-R));}
void main(){ float r=length(vP),a=fract(atan(vP.x,vP.y)/6.28318+1.0),f=fract(a*uM),s=floor(a*uM); float gap=smoothstep(.03,.06,f)*smoothstep(.97,.94,f);
 float seg=band(r,.6,.032)*gap, on=step(s+.5,uN), o2=step(uM-s,uN2+.5); vec3 c=mix(mix(uD,uC,on),uC2,o2); on=max(on,o2); c*=on>.5?1.5:.55; float al=seg*(on>.5?1.:.6);
 float th=band(r,.52,.008); c=mix(c,uC*1.1,th); al=max(al,th*.8);
 float R=mix(1.02,.6,uK), ap=uK>0.0&&uK<1.0?band(r,R,.014+.012*uK):0.0; c=mix(c,mix(vec3(1.),uC,.25)*(.9+1.2*uK),ap); al=max(al,ap*smoothstep(.0,.25,uK));
 float fl=uF*smoothstep(.98,.45,r)*smoothstep(.30,.6,r); c=mix(c,uC*2.2,max(fl,step(.001,fl)*(1.-max(seg,th)))); al=max(al,fl*.9);
 gl_FragColor=vec4(c,al*uA); if(gl_FragColor.a<.004) discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** a dial drawn on a card: the reticle (the ring closes in uK 0..1 while the segments count Syscoin blocks) or the clock of the last Bitcoin block */
export function dial(size, n, color, dim = '#6a6fb0', color2 = PAL.btc) {
  const u = { uK: { value: 0 }, uN: { value: 0 }, uN2: { value: 0 }, uM: { value: n }, uA: { value: 1 }, uF: { value: 0 }, uC: { value: C(color) }, uC2: { value: C(color2) }, uD: { value: C(dim) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vP; void main(){ vP=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: FRAG }));
  m.renderOrder = 8; m.frustumCulled = false; m.u = u; return m;
}

const GROUP = `uniform float uL,uR,uS,uW,uA,uF; uniform vec3 uCL,uCR,uG; uniform sampler2D uT; varying vec2 vP;
float mark(float i, vec2 q){ if(max(abs(q.x),abs(q.y))>.5) return 0.; return texture2D(uT,vec2((i+q.x+.5)/12.,q.y+.5)).a; }
void main(){ float r=length(vP), w=fwidth(r)*1.2, left=step(vP.x,0.); vec3 mine=mix(uCR,uCL,left), won=mix(uCL,uCR,uW);
 float al=.88*smoothstep(.95+w,.95-w,r); vec3 c=mix(vec3(.016,.020,.075),vec3(.05,.035,.02),uS);
 float u=(atan(abs(vP.x),-vP.y)/3.14159-.075)/.85, f=fract(u*8.), on=step(floor(u*8.)+.5,mix(uR,uL,left)), gap=smoothstep(.05,.13,f)*smoothstep(.95,.87,f)*step(0.,u)*step(u,1.), seg=smoothstep(.085+w,.085-w,abs(r-.76))*gap;
 c=mix(c,mine*mix(.20,1.45,on),seg); al=max(al,seg*mix(.75,1.,on));
 float n=mark(mix(floor(uR+.5),floor(uL+.5),left),(vP-vec2(mix(.29,-.29,left),.0))/vec2(.53,.70))*(1.-uS); c=mix(c,mix(mine,vec3(1.),.35)*1.9,n); al=max(al,n);
 float bar=smoothstep(.012+w,.012-w,abs(vP.x))*step(abs(vP.y),.3)*(1.-uS)*.5; c=mix(c,vec3(.5,.55,.8),bar);
 float k=mark(10.,vP/(vec2(.80,1.06)*mix(1.7,1.,uS)))*uS; c=mix(c,uG*2.1,k); al=max(al,k);
 float rim=smoothstep(.028+w,.028-w,abs(r-.925)); c=mix(c,mix(vec3(.30,.34,.62),uG*1.7,uS),rim); al=max(al,rim*mix(.75,1.,uS));
 c+=(uG*1.4+.4)*uF*smoothstep(1.,.2,r); al=max(al,uF*.9*smoothstep(1.,.8,r)); gl_FragColor=vec4(c,al*uA); if(gl_FragColor.a<.004) discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
let marks = null; // the ten digits and a closed padlock, in one small picture
const marksTex = () => marks ||= canvasTex(96 * 12, 128, x => {
  x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 116px "Figtree Variable", Figtree, sans-serif'; for (let i = 0; i < 10; i++) x.fillText(i, 48 + i * 96, 68);
  const c = 48 + 960; x.lineWidth = 12; x.beginPath(); x.moveTo(c - 19, 64); x.lineTo(c - 19, 44); x.arc(c, 44, 19, Math.PI, 0); x.lineTo(c + 19, 64); x.stroke(); x.beginPath(); x.roundRect(c - 33, 58, 66, 52, 9); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(c, 79, 7.5, 0, 7); x.fill(); x.beginPath(); x.roundRect(c - 3.5, 80, 7, 16, 3); x.fill(); x.globalCompositeOperation = 'source-over';
});
/** one group of Sentries: its KEEP voices light the left arc, its ADVANCE voices the right one, each with its own count. A full arc of eight closes the padlock */
function groupDial(size) {
  const u = { uL: { value: 0 }, uR: { value: 0 }, uS: { value: 0 }, uW: { value: 0 }, uA: { value: 0 }, uF: { value: 0 }, uCL: { value: C(PAL.sysLight).lerp(C(PAL.sys), 0.35) }, uCR: { value: C(PAL.btc) }, uG: { value: C(PAL.lock) }, uT: { value: marksTex() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vP; void main(){ vP=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: GROUP }));
  m.renderOrder = 9; m.frustumCulled = false; m.u = u; m.a = m.k = m.pop = 0; return m;
}

/**
 * The two answers, one per side of the screen: a large word (keys b_keep, b_adv) and a small one under it (s_keep, s_adv).
 * In the challenge they only show: the gesture is taken anywhere on that side. In a chapter (tap: true) they are buttons
 */
export function pads(g, t, { tap = false } = {}) {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;pointer-events:none;'; const P = {}, O = { box, on: null };
  const one = (id, side, word, sub, c1, c2, clip, arrow) => {
    const e = document.createElement(tap ? 'button' : 'div'); if (tap) { e.type = 'button'; e.dataset.pad = id; e.onclick = () => O.on?.(id); }
    e.style.cssText = `position:absolute;${side}:calc(clamp(8px,1.9vw,26px) + var(--s${side[0]}));bottom:calc(clamp(10px,2.6vh,22px) + var(--sb));width:clamp(134px,14.5vw,186px);transform-origin:${side} bottom;padding:0;border:0;background:none;font:inherit;transition:opacity .2s;filter:drop-shadow(0 8px 12px #0b0e3a80);${tap ? 'cursor:pointer;' : ''}`;
    e.innerHTML = `<span style="display:grid;justify-items:center;gap:1px;padding:clamp(8px,1.6vh,13px) 8px clamp(9px,1.8vh,15px);clip-path:${clip};background:linear-gradient(${c1},${c2});color:#fff;text-shadow:0 1px 5px #0006"><b style="font:800 clamp(18px,1.8vw,24px)/1.05 var(--body);letter-spacing:.01em;white-space:nowrap">${arrow[0]}${word}${arrow[1]}</b><span style="font:700 max(14px,var(--t1))/1.1 var(--body);white-space:nowrap">${sub}</span></span>`; box.append(e); P[id] = { e, k: 1, v: 0, dim: 1, want: 1 };
  };
  one('left', 'left', t('b_keep'), t('s_keep'), '#4b80ff', '#1746d8', 'polygon(9% 0,91% 0,100% 50%,91% 100%,9% 100%,0 50%)', ['‹ ', '']); one('right', 'right', t('b_adv'), t('s_adv'), '#d9690c', '#a84a04', 'polygon(0 0,88% 0,100% 50%,88% 100%,0 100%,6% 50%)', ['', ' ›']); g.ui.el.append(box);
  const off = g.on(dt => { const q = Math.min(dt, 0.033); for (const id in P) { const p = P[id]; p.v += (p.want - p.k) * 520 * q - p.v * 20 * q; p.k += p.v * q; p.e.style.transform = `scale(${p.k.toFixed(3)})`; p.e.style.opacity = p.dim; if (tap) p.e.style.pointerEvents = O.on ? 'auto' : 'none'; } });
  const remove = () => { off(); box.remove(); }; g.offs.push(remove); return Object.assign(O, { press(id, ok = true) { P[id].v = ok ? -5 : -3; }, want(l, r) { P.left.want = l; P.right.want = r; }, dim(l, r) { P.left.dim = l; P.right.dim = r; }, remove });
}
/** one answer, without any clock: the buttons, a swipe or the arrows. Resolves to 'left' or 'right' */
export function ask(ctx, P, good) {
  return ctx._p(ok => {
    const dom = ctx.app.input.dom; let s = null; const end = d => { P.on = null; ctx.onKey = null; ctx.hint = null; dom.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); ok(d); };
    const down = e => { if (e.isPrimary && !ctx.ui.$('#card')) s = { x: e.clientX, y: e.clientY }; }, move = e => { if (!s) return; const dx = e.clientX - s.x; if (Math.abs(dx) < Math.min(70, innerWidth * 0.14) || Math.abs(dx) < Math.abs(e.clientY - s.y)) return; s = null; end(dx < 0 ? 'left' : 'right'); }, up = () => { s = null; };
    dom.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); ctx.offs.push(() => { dom.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); });
    P.on = end; ctx.onKey = k => { const d = { ArrowLeft: 'left', q: 'left', a: 'left', ArrowRight: 'right', d: 'right' }[k.length === 1 ? k.toLowerCase() : k]; if (!d || ctx.ui.$('#card')) return false; end(d); return true; }; ctx.hint = { dom: `[data-pad="${good}"]` };
  });
}

const N = 104, NL = 190, COL = { live: C(PAL.btc), light: C(PAL.btcLight), dead: C('#5a5688'), rival: C('#ff4f6a'), ref: C('#ffd36a'), ghost: C('#8fd8ff'), rope: C('#6ea2ff') };
const lanternGeo = () => { // cage and light of a small lantern, one unit wide
  const b = new Builder(), W = '#d9dcff'; for (const y of [-0.44, 0.44]) b.add(G.rbox(1, 0.14, 1, 0.05, 1), W, xf(0, y, 0)); for (const x of [-0.43, 0.43]) for (const z of [-0.43, 0.43]) b.add(G.box(0.12, 0.8, 0.12), W, xf(x, 0, z)); return b.build().userData.lit.geometry;
};

export class Crossing {
  /** o: { radius: distance to the middle of the archipelago, y, from: angle in degrees, maren, drift, draw(h, branch): the drawing of a block } */
  constructor(g, o = {}) {
    this.g = g; this.o = { radius: 104, y: 15.5, from: -84, maren: true, drift: 0.9, ...o }; this.port = g.portrait; this.flat = !this.port && innerHeight < 480; this.big = this.port ? 2.15 : BIG; const q = this.low = g.app.quality === 'low' || g.app.quality?.id === 'low';
    const root = this.root = new THREE.Group(); g.add(root); this.arc = 0; this.t = 0; this.vw = { x: 0, y: 0, z: 1, ly: 0 }; this.e = 1; this.dur = 1;
    // the garland: one lantern per Bitcoin block, so that the player can count
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.count = 0; m.setColorAt(0, C('#fff')); root.add(m); return m; };
    this.cage = inst(lanternGeo(), matFlat(), N); this.core = inst(new THREE.OctahedronGeometry(0.4, 1), glowMat('#ffffff', 1), N);
    this.links = inst(new THREE.TorusGeometry(0.34, 0.1, 5, 10).scale(1.5, 1, 1), glowMat('#ffffff', 1), NL);
    this.pool = Array.from({ length: 6 }, () => { const b = block('btc', 1, o.draw ? { hash: o.draw(0, 'a') } : {}); b.visible = false; root.add(b); b.traverse(m => { if (m.isMesh) m.castShadow = false; }); return { b, s: 0, to: 0, h: null, on: 'a', role: null, col: '' }; });
    // the anchor and the skiff
    { const b = new Builder(); drawAnchor(b, xf(0, 0, 0, 0, 0, Math.PI, AK), '#7c74b4', '#ffd58a'); this.anchor = b.build({ receive: false }); this.halo = glow(PAL.sysLight, 6, 0); this.anchor.add(this.halo); this.halo.position.y = -1.3; root.add(this.anchor); }
    this.boat = skiff(); this.boat.scale.setScalar(SK); this.boat.rotation.order = 'ZYX'; root.add(this.boat); g.app.player.g.visible = false; g.offs.push(() => { g.app.player.g.visible = true; });
    if (this.o.maren && !q) { const m = this.maren = villager('#20707c', { hat: 'bun', scale: 0.62 }); m.position.set(0, -0.12, 0.86); this.boat.add(m); }
    this.lampK = 0; this.lampG = glow(PAL.lock, 9, 0); this.lampG.position.set(0, 1.4, 0); this.boat.add(this.lampG); this.dawnK = 0; this.dawn = glow(PAL.lock, 60, 0); this.dawn.visible = false; root.add(this.dawn);
    if (!q) { const mk = (c, x) => new Ribbon(g.app.scene, c, x), L = [this.rib = mk(PAL.lamp, { n: 46, width: 0.15, k: 1.5 }), this.trail = mk(PAL.btc, { n: 20, width: 0.3, k: 1.3 })]; this.free = () => { for (const r of L) { r.m.removeFromParent(); r.m.geometry.dispose(); r.m.material.dispose(); } }; g.offs.push(this.free); }
    // the reticle on the candidate, the clock of the last Bitcoin block
    this.ret = dial(this.port ? 7.7 : 7.9, 5, '#ffe2a8'); this.clock = dial(5.4, 12, '#ffd58a'); this.clock.u.uA.value = 0; root.add(this.ret, this.clock); this.tipGlow = glow(PAL.btcLight, 6, 0.5); root.add(this.tipGlow); this.ret.u.uA.value = 0;
    this.at = { cand: new THREE.Object3D(), tip: new THREE.Object3D(), rival: new THREE.Object3D(), ref: new THREE.Object3D(), votes: new THREE.Object3D() }; root.add(...Object.values(this.at));
    // physics of the pendulum
    this.th = 0.12; this.vth = 0; this.L = this.L0 = ROPE; this.mast = V3(); this.piv = V3(); this.fly = null; this.drops = []; this.roll = 0; this.lag = 0; this.punch = 0; this.sp = 0.3; this.litA = 1; this.litB = 0; this.bk = 0; this.age = 0; this.grip = 0; this.aim = V3(); this.kick = 0; this.jolt = 0; this.run = -1; this.heat = 0; this.puff = 0; this.side = 0; this.doubts = true;
    this.S = { ref: 100, cand: { h: 103, on: 'a' }, a: { tip: 104 }, b: null, age: 8 }; this.A0 = this.A1 = this.layout(this.S); this.hook = { h: 100, on: 'a' };
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._p = V3(); this._r = V3(); this._s = V3(); this._c = C(0); this._d = V3();
    const rig = g.cam.rig; rig.framed = null; this.p0 = rig.pos.clone(); this.l0 = rig.look.clone(); this.f0 = rig.fov; this.k0 = rig.fitK; this.mix = 0; this.mixDur = o.glide ?? 1.4; g.cam._id = {}; g.app.focusOverride = this.eye = V3(); g.offs.push(() => { g.app.focusOverride = null; g.app.post?.focus?.(null); });
    this.place(0); this.assign(true); this.off = g.on(dt => this.update(dt));
  }
  // ---------- where the blocks hang ----------
  layout(s) {
    const P = this.port, c = s.cand, top = s.a.tip, n = Math.max(0, top - c.h), far = n > 14, back = c.h < s.ref, off_ = s.b ? c.h > s.b.from && c.on === 'b' : false, K = []; let ref, cand, tip;
    const step = (P ? [0, 4.3, 5.2, 6.4] : [0, 4.4, 6.4, 8.3])[Math.min(3, n)], H = this.big / 2 + 0.22, h = MID / 2 + 0.16;
    if (P) { ref = V3(-2.8, -2.2); cand = off_ ? V3(-1.7, 3.5) : c.on === 'x' ? V3(-0.6, 3.2) : V3(0.6, 2.2); tip = V3(cand.x + step * 0.2, cand.y + step * 0.62, -n * 0.6); if (back) { cand = V3(-2.2, -0.9); ref = V3(1.3, 3); tip = V3(2.7, 7, -2); } if (far) tip = V3(4.5, 19, -46); }
    else { ref = V3(-5.5, 1); cand = off_ || c.on === 'x' ? V3(0, 2.3) : V3(0.4, 1.35); tip = V3(cand.x + step, cand.y + step * 0.2, -n * 0.6); if (back) { cand = V3(-5, 1.1); ref = V3(2.1, 1.9); tip = V3(8.5, 3.2, -2); } if (far) tip = V3(19, 13.5, -46); }
    const B = P ? V3(-1.2, -1.5, 0) : V3(-1.6, -0.34, 0), E = P ? V3(0.4, 1.7, -0.3) : V3(2, 0.4, -0.3), list = back ? [[c.h, cand, H], [s.ref, ref, H], [Math.max(top, s.ref + 1), tip, h]] : [[s.ref, ref, H], [Math.max(c.h, s.ref + 1), cand, off_ || c.on === 'x' ? 0.45 : H], [top, tip, h]];
    for (const e of list) if (!K.length || e[0] > K[K.length - 1][0]) K.push(e);
    return { K, E, B, off: P ? off_ || c.on === 'x' ? V3(2.8, -1.8, 0.6) : V3(2.6, -1.1, 0.6) : off_ || c.on === 'x' ? V3(0.6, -2.7, 0.7) : V3(1.5, -2.9, 0.7), from: s.b?.from ?? 1e9, low: P ? V3(-0.4, 0, 1.5) : V3(0.1, 0, 2) };
  }
  /** between two large blocks the small ones share the free room equally: each of them can be counted */
  _on(A, h, on, out) { // place of the block of height h in the layout A
    const K = A.K, n = K.length, beyond = (e, D, d) => { const l = D.length(); return out.copy(e[1]).addScaledVector(D, (e[2] + 0.1 + (d - 0.5) * l) / l); }; let sag = 0;
    if (h <= K[0][0]) { const d = K[0][0] - h; if (d) beyond(K[0], A.B, d); else out.copy(K[0][1]); } else if (h >= K[n - 1][0]) { const d = h - K[n - 1][0]; if (d) beyond(K[n - 1], A.E, d); else out.copy(K[n - 1][1]); }
    else for (let i = 1; i < n; i++) if (h <= K[i][0]) { const a = K[i - 1], b = K[i], m = b[0] - a[0], j = h - a[0], D = a[1].distanceTo(b[1]), u = j === m ? 1 : (a[2] + (D - a[2] - b[2]) * (j - 0.5) / (m - 1)) / D; out.lerpVectors(a[1], b[1], u); sag = Math.min(1, 0.13 * m) * 3.2 * u * (1 - u); break; }
    out.y -= sag; if (on === 'b') out.addScaledVector(A.off, smooth(0, 1.7, h - A.from)); else if (on === 'x') out.addScaledVector(A.off, 0.9).add(A.low); return out;
  }
  at_(h, on, out = V3()) { this._on(this.A1, h, on, out); if (this.e < 1) { this._on(this.A0, h, this.swap && on === 'a' ? 'b' : on === 'x' || (on === 'b' && this.A0.from > 1e8) ? 'a' : on, this._s); out.lerpVectors(this._s, out, this.ek); } if (on === 'b' && this.side > 0.01) { const k = this.side * smooth(0, 1.7, h - this.A1.from); out.x += k * (this.port ? 4 : 8); out.y -= k * 2; } return out; }
  // ---------- the situation ----------
  /** the next candidate: the whole garland slides so that it comes to the middle. The state object is kept and may be changed by grow(). A close rival comes sliding in */
  set(s, dur = 0.42, swap = false) {
    if (this.S.b && this.bk > 0.05 && !swap) this.crumble('b', false); if (swap) for (const it of this.pool) if (it.on === 'b' || it.h <= this.S.b.from) it.on = 'a'; else it.h = null; const x0 = this.at_(this.hook.h, this.hook.on, this._p).x; this.A0 = this.A1; this.swap = swap; this.S = s; this.A1 = this.layout(s); this.e = 0; this.ek = 0; this.dur = dur; this.bk = 0; this.litA = 1; this.litB = 0; this.grip = 0; this.heat = 0; this.hook.h = s.ref; this.hook.on = 'a';
    this.side = s.b && s.b.tip > s.b.from && s.cand.on === 'a' && Math.abs(s.a.tip - s.b.tip) <= LIMIT.rival ? 1 : 0; const x1 = this._on(this.A1, s.ref, 'a', this._p).x; this.slide = Math.max(0, x0 - x1); this.assign(); this.age = Math.min(this.age, s.age); this.ret.u.uC.value.set('#ffe2a8'); this.ret.u.uF.value = 0; this.ret.u.uK.value = 0; this.ret.u.uN.value = 0; this.shown = 0;
  }
  assign(now) {
    const s = this.S, lead = s.b && s.b.tip > s.a.tip ? 'b' : 'a', want = [['ref', s.ref, 'a', this.big]]; if (!this.bare) want.push(['cand', s.cand.h, s.b && s.cand.h <= s.b.from ? 'a' : s.cand.on, this.big]); const same = (h, on) => want.some(w => w[1] === h && w[2] === on);
    if (!same(s.a.tip, 'a')) want.push(['tip', s.a.tip, 'a', MID]); if (s.b && s.b.tip > s.b.from && !same(s.b.tip, 'b')) want.push(['rival', s.b.tip, 'b', MID]); const free = new Set(this.pool), use = [];
    for (const w of want) { const it = [...free].find(i => i.h === w[1] && i.on === w[2]); if (it) { free.delete(it); use.push([it, w]); } else use.push([null, w]); }
    for (const u of use) { if (!u[0]) { u[0] = [...free].sort((a, b) => a.s - b.s)[0]; free.delete(u[0]); u[0].s = 0; u[0].b.setState(''); } const [it, w] = u; if (it.cracked) { it.cracked = false; it.b.setState(''); } it.role = w[0]; it.h = w[1]; it.on = w[2]; it.to = w[3]; if (this.o.draw) it.b.userData.face.material.map = glyphTex(this.o.draw(it.h, it.on)); if (now) it.s = it.to; }
    for (const it of free) it.to = 0; this.lead = lead;
  }
  /** a new block on a branch, while the player is deciding */
  grow(on, n = 1) { const s = this.S, b = on === 'b' ? s.b : s.a; b.tip += n; if (on === (s.b && s.b.tip > s.a.tip ? 'b' : 'a')) s.age = 0; this.A0 = this.A1; this.swap = false; this.A1 = this.layout(s); this.e = 0; this.ek = 0; this.dur = 0.22; this.slide = 0; this.assign(); const it = this.pool.find(i => i.h === b.tip && i.on === on); if (it) it.s = 0.01; this.at_(b.tip, on, this._p); }
  /** two blocks born at the same height: a branch starts after the last block */
  fork() { const s = this.S; s.b = { from: s.a.tip, tip: s.a.tip + 1 }; this.bk = 0; this.grow('a'); }
  // ---------- the anchor ----------
  /** the anchor takes a short run-up, flies to a block and grabs it: resolves on the clang */
  throwTo(h, on, d = 0.13, w = 0.1) { return new Promise(res => { this.fly = { p: this.anchor.position.clone(), r: this.anchor.rotation.z, h, on, t: 0, d, w, res }; this.kick = 1; }).catch(() => {}); }
  /** hooked: the boat, left behind, swings under the new block */
  swing(k = 1) { const P = this.piv.copy(this.at_(this.hook.h, this.hook.on)).add(OFF), dx = this.mast.x - P.x, dy = P.y - this.mast.y, r = this.g.app.reduced ? 0.35 : 1; this.L = Math.max(ROPE * 0.86, Math.hypot(dx, dy)); this.th = clamp(Math.atan2(dx, dy), -1.35, 1.35) * r; this.vth = 2.2 * k * r; this.punch = 1 * r; this.jolt = r; this.run = 0; }
  async advance(q = 1, loop = false) { const s = this.S; await this.throwTo(s.cand.h, s.b && s.cand.h > s.b.from ? s.cand.on : 'a'); this.hook = { h: s.cand.h, on: s.b && s.cand.h > s.b.from ? s.cand.on : 'a' }; this.swing(0.7 + q * 0.5); if (loop && !this.g.app.reduced) { this.vth = 15; this.loop = true; } this.flash(PAL.btc); const w = this.world(this.anchor.position); this.g.app.fx.burst(w, [PAL.btcLight, '#fff4df'], 10 + Math.round(q * 14), { speed: 7, life: 0.5, size: 0.5 }); return w; }
  /** the anchor holds: a pulse runs down the rope and the doubt settles by itself */
  keep(why) { this.grip = 1; this.run = 0; this.vth += this.th > 0 ? -1.1 : 1.1; this.flash(PAL.sysLight); const s = this.S; if (why === 'orphan' && s.cand.on === 'b') this.crumble('b'); else if (why === 'orphan') this.crumble('a'); else if (why === 'rival') this.crumble(s.a.tip >= s.b.tip ? 'b' : 'a'); else if (why === 'ghost') this.crumble('x'); }
  /** a vote for a doubtful block: the anchor grabs it, it gives way, the skiff falls and the anchor comes back to its last sure block */
  async slip(why) {
    const s = this.S, on = s.cand.on === 'a' || (s.b && s.cand.h <= s.b.from) ? 'a' : s.cand.on; await this.throwTo(s.cand.h, on, 0.15); const old = { h: s.ref, on: 'a' }; this.hook = { h: s.cand.h, on }; this.swing(0.4); this.flash('#ff5a6e'); const it = this.pool.find(i => i.role === 'cand'); if (it) { it.b.setState('bad'); it.cracked = true; } await this.g.wait(0.24);
    if (why === 'rival') { this.crumble('a'); this.litB = 1; } else if (why === 'orphan' || why === 'ghost') this.crumble(s.cand.on === 'x' ? 'x' : s.cand.on); this.hook = null; this.vy = 1; await this.g.wait(0.42); await this.throwTo(old.h, old.on, 0.16, 0); this.hook = old; this.swing(1.1); this.kick = 0; await this.g.wait(0.18);
  }
  flash(c) { this.ret.u.uC.value.set(c); this.ret.u.uF.value = 1; this.ret.u.uK.value = 1; this.ret.u.uN.value = 5; }
  /** the blocks of a branch come loose and fall into the sea */
  crumble(on, hard = true) {
    const s = this.S, from = s.b ? s.b.from : s.cand.h - 1, to = on === 'x' ? s.cand.h : on === 'b' ? s.b.tip : s.a.tip, col = on === 'x' ? COL.ghost : on === 'b' && this.litB > 0.6 ? COL.rival : on === 'a' ? COL.live : COL.dead; let i = 0;
    for (let h = on === 'x' ? to : from + 1; h <= Math.min(to, from + 12); h++, i++) { const p = this.at_(h, on), it = this.pool.find(k => k.h === h && k.on === on && k.to > 0), n = it && hard ? 5 : 1; if (it) { it.to = 0; it.s = 0; it.h = null; } for (let j = 0; j < n; j++) { const R = Math.random; this.drops.push({ p: p.clone().add(V3((R() - 0.5) * (n - 1) * 0.5, (R() - 0.5) * (n - 1) * 0.5, 0)), v: V3((R() - 0.5) * 4, 1 + R() * 2, (R() - 0.5) * 2), s: it ? (n > 1 ? 0.8 : 1.1) : this.size(h) * 0.9, c: col, t: -i * 0.035, r: R() * 6 }); } }
    if (on === 'b') this.bk = 0; else if (on === 'a') this.gone = true; else this.xk = 0; while (this.drops.length > 40) this.drops.shift();
  }
  size(h) { const K = this.A1.K; if (h > K[0][0]) for (let i = 1; i < K.length; i++) if (h <= K[i][0]) { const m = K[i][0] - K[i - 1][0]; return m < 2 ? 0.9 : clamp((K[i][1].distanceTo(K[i - 1][1]) - K[i][2] - K[i - 1][2]) / (m - 1) * 0.62, 0.2, 0.95); } return 0.86; }
  // ---------- the voices of the other Sentries ----------
  /** where the picture looks while the groups vote: 'ref' = the block the anchor holds, 'cand' = the block to judge, null = back to normal */
  gaze(on) { const P = this.port, x = on === 'ref' ? (P ? -1.6 : -4.2) : P ? 0 : 0.3; const y = P ? 0 : this.flat ? 1.75 : 2.1; this.view = on ? { x, y, z: 1, ly: y } : { x: 0, y: 0, z: 1, ly: 0 }; this.cx = x; }
  /**
   * Four groups of twelve, above the block: KEEP (blue) on the left of each dial, ADVANCE (orange) on the right, never added up.
   * a, k: how many voices for ADVANCE and for KEEP in each group. With eight of the same kind a group is ready. Resolves with the groups that are ready
   */
  async votes(a, k, dur = 1) {
    const P = this.port, F = this.flat, g = this.g; if (!this.groups) { const cx = this.cx || 0, S = P ? 2.42 : F ? 2.45 : 3, y = P ? 7.7 : F ? 4.2 : 4.7; this.groups = [0, 1, 2, 3].map(i => { const d = groupDial(S), j = i - 1.5; d.home = V3(cx + j * (P ? 2.5 : F ? 2.7 : 3.2), y - (Math.abs(j) > 1 ? 0.2 : 0), 1.6); d.position.copy(d.home); this.root.add(d); return d; }); this.at.votes.position.set(cx, y - S / 2, 1.6); await g.tween(0.4, (q, r) => this.groups.forEach((d, i) => { const z = clamp(r * 1.9 - i * 0.3); d.u.uA.value = z; d.position.y = d.home.y + (1 - z) * 0.8; })); }
    const G4 = this.groups, a0 = G4.map(d => d.a), k0 = G4.map(d => d.k); let said = G4.reduce((q, d) => q + Math.round(d.a) + Math.round(d.k), 0); await g.tween(dur, q => { let sum = 0; G4.forEach((d, i) => { d.a = lerp(a0[i], a[i], q); d.k = lerp(k0[i], k[i], q); const A = Math.round(d.a), B = Math.round(d.k); if (A !== d.u.uR.value || B !== d.u.uL.value) d.pop = Math.max(d.pop, 0.35); d.u.uR.value = A; d.u.uL.value = B; sum += A + B; }); if (sum > said + 3) { said = sum; g.sfx('tick', { pitch: Math.min(10, sum >> 2) }); } }, 'sine');
    return G4.filter(d => d.k >= 8 || d.a >= 8);
  }
  /** three groups agree: their padlocks snap one after the other, their light goes to the anchor, the ChainLock closes around the block it holds and the news runs down the rope to the skiff */
  async lock(full) {
    const g = this.g, post = g.app.post, L = PAL.lock; for (const [i, d] of full.entries()) { d.u.uW.value = d.k >= 8 ? 0 : 1; d.u.uF.value = 1; d.pop = 1; g.tween(0.16, q => { d.u.uS.value = q; }, 'out').catch(() => {}); g.burst(g.stage.worldToLocal(d.getWorldPosition(V3())), L, 14, { speed: 4, life: 0.5, size: 0.4 }); g.sfx('dock', { pitch: i * 2 }); g.sfx('tick', { pitch: 6 + i * 2 }); g.cam.shake(0.06 + i * 0.03); await g.wait(0.24); }
    await g.wait(0.12); g.sfx('charge', { d: 0.4 }); const to = this.spot('ref'); for (const d of full) g.beam(g.stage.worldToLocal(d.getWorldPosition(V3())), to, L, { life: 0.75, r: 0.09 });
    if (!this.seal) { const S = this.seal = new THREE.Group(), m = this.sealM = glowMat(L, 1.9); m.transparent = true; S.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), m)); for (let i = 0; i < 8; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), m); o.position.set(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4), 0); S.add(o); } this.root.add(S); }
    const S = this.seal, r = this.big * 0.84; S.visible = true; this.sealH = this.hook?.h; this.sealK = 1; await g.tween(0.34, (q, z) => { S.scale.setScalar(lerp(r * 3.4, r, q)); S.rotation.z = (1 - q) * 1.6; this.sealM.opacity = Math.min(1, z * 3); }, 'in'); this.sealK = 0.999; const held = this.pool.find(i => i.h === this.sealH && i.role === 'ref'); held?.b.setState('locked');
    g.sfx('lock'); g.cam.shake(0.42); this.grip = 1.6; this.run = 0; this.jolt = 0.5; this.dawnK = 1; const at = this.spot('ref'); post?.pulse?.(g.app.reduced ? 0.4 : 1.1, this.at.ref.getWorldPosition(V3())); g.burst(at, [L, '#fff4df', PAL.btcLight], 80, { speed: 10, size: 0.7 }); g.ring(at, L, { size: 9, dur: 1, normal: this.facing() }); g.ring(at, PAL.lamp, { size: 5, dur: 0.7, normal: this.facing(), width: 0.2 });
    const n0 = g.env.target; g.env.target = Math.max(0, n0 - 0.22); g.wait(1.3).then(() => { g.env.target = n0; }, () => {}); this.boat.pilot.emote('joy', 1.4); await g.wait(0.95);
  }
  async hushVotes() { const L = this.groups; if (!L) return; this.groups = null; await this.g.tween(0.3, q => L.forEach(d => { d.u.uA.value = 1 - q; })); L.forEach(d => { d.removeFromParent(); d.geometry.dispose(); d.material.dispose(); }); }
  /** the end of the crossing, in a chapter: everything goes and the camera is free again */
  leave() { this.off(); this.free?.(); release(this.root); this.g.root.remove(this.root); this.g.app.focusOverride = null; this.g.app.post?.focus?.(null); this.g.app.player.g.visible = true; }
  world(p) { return this.root.localToWorld(p.clone()); }
  /** the same point, in the space of the stage: what hit(), burst() and tag() expect */
  spot(role = 'cand') { return this.g.stage.worldToLocal(this.at[role].getWorldPosition(V3())); }
  /** direction from the garland to the player, in world space */
  facing() { const a = this.o.from * RAD + this.arc / this.o.radius; return [-Math.cos(a), 0, -Math.sin(a)]; }
  // ---------- every frame ----------
  place(dt) {
    const o = this.o, a = o.from * RAD + this.arc / o.radius, st = this.g.stage, w = this._p.set(Math.cos(a) * o.radius, o.y, Math.sin(a) * o.radius); this.eye?.copy(w); st.updateWorldMatrix(true, false); this.root.position.copy(st.worldToLocal(w)); this.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) - st.rotation.y; this.root.updateMatrixWorld(true);
  }
  camera(dt) {
    const rig = this.g.cam.rig, as = this.g.app.camera.aspect, P = this.port, fov = P ? 50 : 34, tn = Math.tan(fov * RAD / 2), D = P ? Math.max(22, 5.15 / (tn * as)) : Math.max(19.6, 10.5 / (tn * as)), pu = this.punch * 0.045, k = this.k = Math.min(1, this.mix / this.mixDur), e = k * k * (3 - 2 * k), w = this.vw, v = this.view; if (v) { const q = Math.min(1, dt * 2.6); w.x += ((v.x || 0) - w.x) * q; w.y += ((v.y || 0) - w.y) * q; w.z += ((v.z || 1) - w.z) * q; w.ly += ((v.ly || 0) - w.ly) * q; }
    const p = this._p.set(-this.lag, P ? -3.4 : -2.6, D * (1 - pu)), l = this._r.set(-this.lag * 0.7, P ? 1.1 : 0.5, 0); p.x += w.x; p.y += w.y; p.z *= w.z; l.x += w.x; l.y += w.ly; p.applyAxisAngle(UP, this.root.rotation.y).add(this.root.position); l.applyAxisAngle(UP, this.root.rotation.y).add(this.root.position);
    rig.busy = false; if (e < 1) { rig.pos.lerpVectors(this.p0, p, e); rig.look.lerpVectors(this.l0, l, e); rig.fov = lerp(this.f0, fov, e); rig.fitK = this.k0 * (1 - e); this.mix += dt; } else { rig.pos.copy(p); rig.look.copy(l); rig.fov = fov; rig.fitK = 0; } rig.leanTo = 0;
    const z = this.sharp; if (z && !this.g.dir?.focus) this.g.app.post?.focus?.(z.p, z); // the shore behind stays readable: chain and island in focus, only the far sea is soft
  }
  update(dt) {
    const g = this.g, t = this.t += dt, s = this.S, m = this._m, q = this._q, p = this._p, r = this._r, sc = V3(), c = this._c; const f = Math.min(dt, 0.05);
    if (this.e < 1) { const was = this.ek; this.e = Math.min(1, this.e + dt / this.dur); this.ek = 1 - Math.pow(1 - this.e, 2.6); this.arc += this.slide * (this.ek - was) * (this.port ? 2.3 : 1); this.lag = damp(this.lag, this.slide * (this.ek - was) / Math.max(dt, 1e-3) * 0.05, 9, f); } else this.lag = damp(this.lag, 0, 4, f);
    this.arc += this.o.drift * dt * (this.port ? 1.3 : 1); this.place(dt); this.bk = damp(this.bk, s.b ? 1 : 0, 9, dt); this.side = damp(this.side, 0, 5, dt); this.xk = damp(this.xk ?? 0, s.cand.on === 'x' ? 1 : 0, 9, dt); if (this.e === 0 || this.shown === 0) { this.gone = false; this.shown = 1; }
    const lead = s.b && s.b.tip > s.a.tip ? 'b' : 'a', near = s.b && Math.abs(s.a.tip - s.b.tip) <= LIMIT.rival; this.litA = damp(this.litA, lead === 'a' || near ? 1 : 0, 8, dt); this.litB = damp(this.litB, s.b && (lead === 'b' || near) ? 1 : 0, 8, dt); this.age = damp(this.age, s.age, 7, dt); const stale = this.age > LIMIT.age - 0.5, why = this.bare || !this.doubts ? 'ok' : verdict(s); this.heat = damp(this.heat, why === 'ok' ? 0 : 1, 3.2, dt); if (why === 'ok' && this.heat < 0.05) this.heat = 0;
    // ----- lanterns and links
    let n = 0, L = 0; const h0 = Math.min(s.ref, s.cand.h) - (this.port ? 3 : 5), h1 = s.a.tip; const prev = V3(), have = { v: false };
    const bead = (P, k, col, lum_, rx, rz, tw = 0) => { if (n >= N || k < 0.02) return; this._eu ||= new THREE.Euler(); this._eu.set(rx, tw, rz); q.setFromEuler(this._eu); m.compose(P, q, sc.setScalar(k)); this.cage.setMatrixAt(n, m); this.core.setMatrixAt(n, m); this.cage.setColorAt(n, c.copy(col).lerp(C1, 0.35).multiplyScalar(0.5 + 0.5 * Math.min(1, lum_))); this.core.setColorAt(n, c.copy(col).multiplyScalar(0.25 + 1.9 * lum_)); n++; };
    const wire = (A, B, col, k, step = 0.62, w = 0.34) => { r.subVectors(B, A); const d = r.length(), cnt = Math.min(14, Math.max(1, Math.round(d / step))); q.setFromUnitVectors(X, r.normalize()); for (let i = 0; i < cnt && L < NL; i++) { this._q2.setFromAxisAngle(X, i % 2 ? Math.PI / 2 : 0.2); this._q2.premultiply(q); m.compose(sc.copy(A).addScaledVector(r, d * (i + 0.5) / cnt), this._q2, S1.setScalar(w * Math.min(1.25, d / cnt / step))); this.links.setMatrixAt(L, m); this.links.setColorAt(L, c.copy(col).multiplyScalar(k)); L++; } };
    const big = (h, on) => { for (const it of this.pool) if (it.s > 0.05 && it.h === h && it.on === on) return it.s; return 0; };
    const glad = this.dawnK * 1.6, run = (on, from, to, col, lit, grow, fresh) => { have.v = false; let rad = 0; for (let h = from; h <= to; h++) { this.at_(h, on, p); const wave = on === lead && !stale ? Math.pow(Math.max(0, Math.sin(h * 0.55 - t * 4.6)), 6) : 0, z = clamp(grow * (to - from + 2) - (h - from) * 0.9), dead = 1 - lit, B = big(h, on), hid = clamp(B / 1.1); p.y += Math.sin(t * 1.3 + h * 1.7) * 0.05 - dead * 0.12 * (h - from); const sz = this.size(h) * z * (1 - hid) * (1 - 0.25 * dead), R = Math.max(sz, B) * 0.5; if (h > from || fresh) bead(p, sz, col, lit * (0.62 + 0.9 * wave + glad) * (stale ? 0.45 : 1) + 0.04, dead * 0.5 * Math.sin(h * 3.1), dead * 0.5 * Math.cos(h * 2.3) + (on === 'b' && lit > 0.5 && lead !== 'b' ? Math.PI / 4 : 0), h * 0.4); if (have.v && z > 0.3) { const d = prev.distanceTo(p), a = (rad + 0.06) / d, b = (R + 0.06) / d; if (d > 0.36 && a + b < 0.94 && (dead < 0.7 || h % 2)) wire(V3().lerpVectors(prev, p, a), V3().lerpVectors(prev, p, 1 - b), col, (0.3 + 0.75 * wave + glad) * (0.25 + 0.75 * lit), 0.52, 0.27); } prev.copy(p); rad = R; have.v = true; } };
    const hot = this.near = s.b && near; COLA.copy(COL.live); if (!this.gone) run('a', h0, h1, COLA, this.litA, 1, true); else run('a', h0, s.b ? s.b.from : s.cand.h - 1, COLA, 1, 1, true);
    if (s.b && this.bk > 0.02) { COLB.copy(COL.dead).lerp(lead === 'b' ? COL.live : this.bare ? COL.live : COL.rival, this.litB); run('b', s.b.from, s.b.tip, COLB, Math.max(0.06, this.litB * (hot && !this.bare ? 0.8 + 0.2 * Math.sin(t * 9) : 1)), this.bk, false); }
    for (const d of this.drops) { d.t += dt; if (d.t > 0) { d.v.y -= 26 * dt; d.p.addScaledVector(d.v, dt); } d.r += dt * 5; bead(d.p, d.s * clamp(1.5 - d.t * 0.8), d.c, 0.5 * clamp(1 - d.t), d.r, d.r * 0.7); } this.drops = this.drops.filter(d => d.t < 1.4 && d.p.y > -26);
    // ----- the big lanterns: reference, candidate and the ends of the branches
    for (const it of this.pool) {
      it.s = damp(it.s, it.to, it.to > it.s ? 13 : 16, dt); const b = it.b; b.visible = it.s > 0.05 && it.h != null; if (!b.visible) continue; this.at_(it.h, it.on, p); const x = it.on === 'x', lit = x ? 0.5 + 0.35 * Math.sin(t * 11) * Math.sin(t * 7.3) : it.on === 'b' ? this.litB : this.litA, col = it.role === 'ref' ? 'ref' : x ? 'ghost' : it.on === 'b' ? (this.litB > 0.5 ? (lead === 'b' || this.bare ? 'live' : 'rival') : 'dead') : lit > 0.4 ? 'live' : 'dead'; if (it.col !== col) { it.col = col; b.setColor('#' + COL[col].getHexString()); b.setState(''); it.cracked = false; }
      const ill = it.role === 'cand' && (why === 'orphan' || why === 'ghost') ? this.heat : 0; if (ill > 0.45 && why === 'orphan' && !it.cracked) { it.cracked = true; b.setState('bad'); g.app.fx.burst(this.world(p), '#8d86b8', 12, { speed: 3.4, life: 0.6, size: 0.4 }); } if (ill > 0.3) p.x += Math.sin(t * 41) * 0.035 * ill;
      p.y += Math.sin(t * 1.3 + it.h * 1.7) * 0.05; b.position.copy(p); const dead = 1 - clamp(lit * 1.4); b.rotation.set(0, Math.sin(t * 0.6 + it.h) * 0.18, x ? Math.sin(t * 2) * 0.25 : dead * 0.32 + (col === 'rival' ? Math.PI / 4 : 0)); b.scale.setScalar(it.s * (x ? this.xk : 1) * (1 + (it.role === 'ref' ? 0.1 * this.grip : 0))); b.setGlow(it.role === 'ref' ? 0.75 + 0.5 * this.grip : (it.role === 'tip' && stale ? 0.12 : 0.1 + 0.75 * lit));
    }
    for (const M of [this.cage, this.core]) { M.count = n; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
    // ----- the doubt shows on the blocks themselves: smoke over an abandoned one, dust on a chain without news
    if (this.heat > 0.35 && !this.low && (why === 'orphan' || why === 'old')) { this.puff += dt * (why === 'orphan' ? 15 : 22) * this.heat; while (this.puff > 1) { this.puff--; const R = Math.random, W = this._d; if (why === 'orphan') { this.at_(s.cand.h, s.b && s.cand.h > s.b.from ? s.cand.on : 'a', W).add(sc.set((R() - 0.5) * 1.7, 0.3 + R() * 0.8, 0.9)); g.app.fx.emit(this.world(W), R() < 0.5 ? '#6d669c' : '#494372', { v: [(R() - 0.5) * 0.7, 1.3 + R(), 0], life: 1.1 + R() * 0.5, size: 0.85 + R() * 0.7, k: 1, drag: 0.6, kind: 4, add: 0, spin: 0.8, grow: 1.2, rot: R() * 6 }); } else { this.at_(R() < 0.6 ? s.a.tip : s.cand.h + Math.floor(R() * (s.a.tip - s.cand.h + 1)), 'a', W).add(sc.set((R() - 0.5) * 1.6, 0.5 + R() * 0.5, 0.8)); g.app.fx.emit(this.world(W), R() < 0.5 ? '#b8a88e' : '#8b8199', { v: [(R() - 0.5) * 0.6, -0.4, 0], life: 1.2, size: 0.3 + R() * 0.35, k: 1, grav: -1.6, drag: 0.8, kind: 4, add: 0, grow: 0.5 }); } } }
    // ----- marks that follow the blocks
    this.at_(s.cand.h, s.b && s.cand.h <= s.b.from ? 'a' : s.cand.on, p); this.at.cand.position.copy(p); if (!this.seen) { this.aim.copy(p); this.seen = true; } this.aim.lerp(p, 1 - Math.exp(-dt * (this.e < 1 ? 26 : 16))); this.ret.position.copy(this.aim).add(sc.set(0, 0, 1.3)); this.at_(s.a.tip, 'a', p); this.at.tip.position.copy(p); this.clock.position.copy(p).add(sc.set(0, 0, 1)); this.tipGlow.position.copy(p); this.tipGlow.material.opacity = stale ? 0.06 : 0.34 + 0.12 * Math.sin(t * 3); this.tipGlow.scale.setScalar(6 * (p.z < -20 ? 2.2 : 1)); if (s.b) { this.at_(s.b.tip, 'b', p); this.at.rival.position.copy(p); } this.at_(s.ref, 'a', p); this.at.ref.position.copy(p); this.dawnK = damp(this.dawnK, 0, 1.5, dt); this.dawn.visible = this.dawnK > 0.02; if (this.dawn.visible) { this.dawn.position.set(p.x, p.y + 2, -14); this.dawn.material.opacity = 0.6 * this.dawnK; }
    if (this.seal?.visible) { this.seal.position.copy(p); if (this.sealK < 1) { this.sealK -= dt / 0.9; this.sealM.opacity = clamp(this.sealK * 1.4); this.seal.scale.setScalar(this.big * 0.84 * (1 + 0.5 * (1 - this.sealK) ** 2)); if (this.sealK <= 0) this.seal.visible = false; } }
    const cu = this.clock.u, showAge = s.age >= 60 && this.o.clock !== false; cu.uA.value = damp(cu.uA.value, showAge ? 1 : 0, 10, dt); cu.uN.value = Math.floor(this.age / 10 + 0.01); cu.uC.value.copy(stale ? COL.rival : COL.ref); this.ret.u.uF.value = damp(this.ret.u.uF.value, 0, 7, dt); this.clock.visible = cu.uA.value > 0.02; if (this.groups) for (const d of this.groups) { d.u.uF.value = damp(d.u.uF.value, 0, 5, dt); d.pop = damp(d.pop, 0, 7, dt); d.scale.setScalar(1 + 0.16 * d.pop); }
    // ----- anchor, rope, skiff
    const an = this.anchor.position; this.kick = damp(this.kick, 0, 5, dt); this.grip = damp(this.grip, 0, 2.6, dt); this.punch = damp(this.punch, 0, 3.4, dt); this.jolt = damp(this.jolt, 0, 5.5, dt); if (this.run >= 0) { this.run += dt / 0.42; if (this.run > 1.25) { this.run = -1; this.lampK = 1; } } this.lampK = damp(this.lampK, 0, 2.4, dt); this.lampG.material.opacity = 0.7 * this.lampK;
    if (this.fly) {
      const F = this.fly; F.t += dt; this.at_(F.h, F.on, p).add(OFF); const D = this._d.subVectors(p, F.p); D.y -= 0.5; D.normalize(); const back = 0.62; if (F.t < F.w) { const k = Math.sin(F.t / F.w * Math.PI / 2); an.copy(F.p).addScaledVector(D, -back * k); this.anchor.rotation.z = lerp(F.r, 0.55, k); }
      else { const k = Math.min(1, (F.t - F.w) / F.d); an.copy(F.p).addScaledVector(D, F.w ? -back : 0).lerp(p, k); an.y += Math.sin(Math.PI * k) * 1.2; this.anchor.rotation.z = lerp(F.w ? 0.55 : F.r, 0, k) - Math.sin(Math.PI * k) * 0.9; this.mast.y -= dt * 2; if (k >= 1) { this.fly = null; F.res(); } }
    } else if (this.hook) { this.at_(this.hook.h, this.hook.on, p).add(OFF); an.copy(p); this.anchor.rotation.z = this.th * 0.3; const w = 4.3, sub = Math.max(1, Math.ceil(f / 0.012)), h = f / sub; for (let i = 0; i < sub; i++) { this.vth += (-w * w * Math.sin(this.th) - 2 * (this.loop ? 0.05 : 0.26) * w * this.vth) * h; this.th += this.vth * h; if (this.th > Math.PI) { this.th -= 2 * Math.PI; this.roll -= 2 * Math.PI; this.loop = false; this.vth *= 0.7; } } this.L = damp(this.L, this.L0, 7, dt); const thw = this.th + Math.sin(t * 0.9) * 0.035; this.mast.set(an.x + Math.sin(thw) * this.L, an.y - Math.cos(thw) * this.L, an.z - 0.7); this.vy = 0; } else { this.vy = (this.vy || 0) + 26 * dt; this.mast.y -= this.vy * dt; an.lerp(p.copy(this.mast).add(sc.set(0.5, 2.8, 0)), 1 - Math.exp(-dt * 6)); this.anchor.rotation.z = damp(this.anchor.rotation.z, 0.5, 5, dt); }
    this.halo.material.opacity = 0.15 + 0.6 * Math.min(1, this.grip); if (this.trail) { this.root.updateMatrixWorld(true); this.trail.push(this.anchor.localToWorld(sc.set(0, -1.2, 0)), this.fly && this.fly.t > this.fly.w ? 0.9 : 0, g.app.camera.position, Math.max(dt, 1e-4)); }
    { const A = V3(0, -9.95 * AK, 0).applyAxisAngle(Z, this.anchor.rotation.z).add(an), d = A.distanceTo(this.mast), cnt = Math.max(2, Math.round(d / 0.34)); r.subVectors(this.mast, A).normalize(); q.setFromUnitVectors(X, r); const px = -r.y, py = r.x; for (let i = 0; i < cnt && L < NL; i++) { const u = (i + 0.5) / cnt, jo = this.jolt * 0.34 * Math.sin(u * Math.PI) * Math.sin(t * 44 - u * 7), lit = this.run >= 0 ? Math.exp(-(((u - this.run) / 0.2) ** 2)) : 0; this._q2.setFromAxisAngle(X, i % 2 ? Math.PI / 2 : 0.2); this._q2.premultiply(q); m.compose(sc.copy(A).lerp(this.mast, u).add(S1.set(px * jo, py * jo, 0)), this._q2, S1.setScalar(0.2 * (1 + lit * 0.9))); this.links.setMatrixAt(L, m); this.links.setColorAt(L, c.copy(COL.rope).multiplyScalar(0.85 + 1.4 * Math.min(1, this.grip)).lerp(COLR, clamp(lit))); L++; } }
    this.links.count = L; this.links.instanceMatrix.needsUpdate = true; this.links.instanceColor.needsUpdate = true;
    const B = this.boat, sp = clamp(Math.abs(this.vth) * 0.35 + this.kick * 0.5); this.sp = damp(this.sp, 0.25 + sp * 0.7, 5, dt); this.roll = damp(this.roll, this.hook ? this.th * lerp(0.62, 1, clamp(Math.abs(this.th) - 0.9)) : -0.35, 12, dt); B.rotation.set(0.0, Math.PI / 2 - 0.62, 0); B.rotation.z = this.roll; B.position.set(0, -3.02 * SK, 0).applyAxisAngle(Z, this.roll).add(this.mast); B.animate(g.time, this.sp, { climb: clamp(-this.vth * 0.4, -0.6, 1), boost: this.kick * 0.5, turn: this.th * 0.4 }); if (this.rib) { this.root.updateMatrixWorld(true); this.rib.push(B.localToWorld(this._p.set(0, 1.2, 2.9)), clamp(Math.abs(this.vth) * 0.3 - 0.12, 0, 0.9), g.app.camera.position, Math.max(dt, 1e-4)); } this.camera(dt);
  }
}
const X = V3(1, 0, 0), Z = V3(0, 0, 1), S1 = V3(), C1 = C('#ffffff'), COLA = C(0), COLB = C(0), COLR = C('#ffe28a').multiplyScalar(3.4);
