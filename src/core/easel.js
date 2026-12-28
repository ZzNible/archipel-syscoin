// The graphics card works beside the page. This file is how the game asks it for something without ever standing there waiting: shaders that are being made, drawings that are being done, pictures painted once.
import * as THREE from 'three';

/** the shaders of this material are made: using them holds nobody up */
export const ready = (r, m) => { const L = r.properties.get(m).programs?.values() || []; for (const p of L) if (p.program && !p.isReady()) return false; return true; };
/** the page answers and draws here, even when it is hidden behind another one: only timers are slowed down there */
export const breath = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
const eyes = new Set();
/** looks from time to time. Nobody sees a hidden page: it does not have to be gentle, and timers are slow there */
const soon = (look, every) => new Promise(ok => { const see = () => { if (!eyes.has(see)) return true; let done = true; try { done = globalThis.document?.hidden || look(); } catch { /* the card is gone: nobody has to wait for it */ } if (done) { eyes.delete(see); ok(); } return done; }, on = () => { if (!see()) setTimeout(on, every); }; eyes.add(see); setTimeout(on, 0); });
/** all those who wait for the card look now. True when one of them has seen what it was waiting for. The works (works.js) do it between two pieces: timers come late when the page is busy */
export const peek = () => { let seen = false; for (const see of [...eyes]) seen = see() || seen; return seen; };
/** kept when the graphics card has done all that was asked so far */
export const drained = r => { const g = r.getContext(); if (g.isContextLost()) return Promise.resolve(); const s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); return soon(() => { if (s && !g.isContextLost() && g.clientWaitSync(s, 0, 0) === g.TIMEOUT_EXPIRED) return false; g.deleteSync(s); return true; }, 4); };
/** kept when the shaders of these materials are made. The renderer has the same in compileAsync(), but stumbles over a material that is thrown away in the meantime: a shader that is gone (the player leaves the lesson) is never ready, and nobody needs it. A browser that cannot say so makes them one after the other: when it has done all that was asked, they are there */
export const made = (r, L) => { if (!r.extensions.has('KHR_parallel_shader_compile')) return drained(r); const left = new Set(L); return soon(() => { for (const m of left) if (ready(r, m)) left.delete(m); else return false; return true; }, 8); };
/** never more than some pieces of work waiting on the card, and never an empty hand either: yield* lane.pass() after each one, yield* lane.end() after the last */
export class Lane {
  constructor(r, n = 2) { this.r = r; this.n = n; this.L = []; }
  *pass() { this.L.push(drained(this.r)); if (this.L.length > this.n) yield this.L.shift(); else yield; }
  *end() { yield Promise.all(this.L.splice(0)); }
}
/** the time of a picture of the game: one piece of work after each, while somebody plays */
export const beat = () => new Promise(ok => globalThis.document?.hidden ? setTimeout(ok, 60) : requestAnimationFrame(() => setTimeout(ok, 0)));
/** plays a work by itself (works.js does the same for many of them): one piece, a breath for the page, the next one. quiet: never more than one piece for each picture */
export async function play(g, quiet = false) { for (;;) { const x = g.next(); if (x.done) return x.value; await (x.value || breath()); if (quiet) await beat(); } }

/** what stops a painting whose pictures are not wanted any more */
export const OVER = Symbol('over');
/** Paints pictures one stroke at a time. A brush is a fragment shader that reads vUv; a painting is a generator: it leaves after each stroke, and never has more than one or two of them waiting on the card. */
export class Easel {
  /** few: pictures are drawn meanwhile. Each brush is asked for just before it is used, instead of all of them at once */
  constructor(r, few = false) { this.r = r; this.few = few; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.o.frustumCulled = false; this.load = 0; this.wait = new Map(); this.gone = false; this.done = new Promise(ok => { this._ok = ok; }); }
  brush(fragmentShader, uniforms = {}) { return new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader }); }
  /** asks for these brushes all at once, in the order in which they will be used: the card makes several at a time, or says how far it is */
  ask(L) {
    const r = this.r, old = r.getRenderTarget(), many = r.extensions.has('KHR_parallel_shader_compile'), go = L => { const s = new THREE.Scene(); for (const m of L) s.add(new THREE.Mesh(this.o.geometry, m)); r.compile(s, this.cam); }; r.setRenderTarget(this.small ||= new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));
    try { if (many) go(L); else for (const m of L) { go([m]); this.wait.set(m, drained(r)); } } finally { r.setRenderTarget(old); }
  }
  /** one picture, or the layer `at` of a stack. last: the smaller copies of the whole are made after it ; bands: a heavy one is painted in strips ; load: what a strip costs, 1 = as much as the card should have to do at once */
  *paint(m, rt, { at = 0, last = true, bands = 1, load = 0.34 } = {}) {
    if (this.few && !this.r.properties.get(m).programs) this.ask([m]); const w = this.wait.get(m); if (w || !ready(this.r, m)) { yield w || made(this.r, [m]); this.wait.delete(m); this.check(); }
    for (let i = 0; i < bands; i++) { this.stroke(m, rt, at, last && i === bands - 1, i, bands); if ((this.load += load) >= 1) { this.load = 0; yield drained(this.r); } else yield; this.check(); }
  }
  stroke(m, rt, at, last, i, n) {
    const r = this.r, t = rt.texture, old = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate, x0 = Math.floor(rt.width * i / n), x1 = Math.floor(rt.width * (i + 1) / n); this.o.material = m; rt.scissorTest = n > 1; rt.scissor.set(x0, 0, x1 - x0, rt.height);
    t.generateMipmaps = false; r.initRenderTarget(rt); t.generateMipmaps = last; r.shadowMap.autoUpdate = false; r.autoClear = true; try { r.setRenderTarget(rt, at); r.render(this.o, this.cam); } finally { r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; r.autoClear = auto; }
  }
  check() { if (this.gone) throw OVER; }
  /** somebody else paints all of it again */
  stop() { this.gone = true; this._ok(); }
  free() { this.o.geometry.dispose(); this.small?.dispose(); this._ok(); }
}
