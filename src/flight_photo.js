// Wonders: come close, slow down, and the picture takes itself. It goes to the logbook like a paper print.
import { THREE } from './core/kit.js';
import { ISLES, ORDER } from './world.js';
import { clamp } from './core/noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), str = (o, l) => typeof o === 'string' ? o : o?.[l] ?? o?.fr;
/** the world's own list when there is one, whatever its exact shape, after the eight monuments */
export function wondersOf(app, given) {
  const F = app.flight, L = ORDER.map(k => ({ id: k, isle: k, r: k === 'observatoire' ? 26 : 17, at: () => { const p = app.world.isles[k].pos; return V3(p.x, p.y + (k === 'observatoire' ? 11 : 7.5), p.z); }, name: () => F.t('w_' + k), text: () => '' }));
  const src = Array.isArray(given) ? given : given && typeof given === 'object' ? Object.entries(given).map(([id, w]) => ({ id, ...w })) : []; for (const w of src) { if (!w || ORDER.includes(w.id)) continue; const o = w.obj || w.object || w.mesh || w.group, p = w.pos || w.position || w.p || w.at, fn = typeof w.where === 'function' ? w.where : typeof p === 'function' ? p : null, q = () => { if (fn) { const v = fn(); return v && (v.isVector3 ? v.clone() : V3(v.x ?? v[0], v.y ?? v[1], v.z ?? v[2])); } if (o?.isObject3D) return o.getWorldPosition(V3()); if (!p) return Number.isFinite(w.x) ? V3(w.x, w.y ?? 4, w.z) : null; const c = Array.isArray(p) ? p : [p.x, p.y ?? 0, p.z]; return c.length === 2 ? V3(c[0], w.y ?? 5, c[1]) : V3(...c); }; let ok = null; try { ok = q(); } catch { /* unknown shape */ } if (!fn /* one whose place is asked for each time may not be there yet, or be away */ && (!ok || ![ok.x, ok.y, ok.z].every(Number.isFinite))) continue; const nm = l => str(w.name ?? w.title ?? w[l], l), tx = l => str(w.text ?? w.fact ?? w.desc ?? '', l); L.push({ id: String(w.id), r: w.r || w.radius || w.size || 9, at: q, name: () => { const v = nm(app.lang); return Array.isArray(v) ? v[0] : v || String(w.id); }, text: () => { const v = tx(app.lang); return typeof v === 'string' ? v : ''; }, live: () => o ? o.visible !== false : true }); } return L;
}
export class Photo {
  constructor(app, given) { this.app = app; this.list = wondersOf(app, given); this.list.push({ id: 'baleine', r: 9, at: () => app.ambient.whale?.visible ? app.ambient.whale.position.clone() : null, name: () => app.lang === 'fr' ? 'La baleine d’étoiles' : 'The star whale', text: () => '', live: () => !!app.ambient.whale?.visible, quick: true }); this.k = 0; this.cool = 3; this.v = V3(); this.want = null; }
  left() { const v = this.app.flight.prog.v.photo; return this.list.filter(w => !v[w.id]); }
  /** nearest wonder not photographed yet */
  near(p) { let b = null; for (const w of this.left()) { if (w.quick) continue; const q = w.at(); if (!q) continue; const d = q.distanceTo(p); if (!b || d < b.d) b = { w, d, p: q }; } return b; }
  update(dt) {
    const app = this.app, F = app.flight, P = app.player, C = app.camera, done = F.prog.v.photo; this.cool -= dt; let best = null, bs = 0; const free = app.whole /* nothing is missing any more: no picture of an empty sea */ && app.mode === 'fly' && !F.race.on && !F.cine.run && !F.cine.blend && this.cool <= 0 && F.guide.i < 0 && !F.green && !app.ui.$('#card');
    if (free) for (const w of this.list) { if (done[w.id] || (w.live && !w.live())) continue; const q = w.at(); if (!q) continue; const d = q.distanceTo(P.pos), max = w.r * 1.6 + 26; if (d > max * 1.35 || d * (app.mist || 0) > 0.7) continue; /* too far, or still behind the morning mist */ this.v.copy(q).project(C); if (this.v.z > 1 || Math.abs(this.v.x) > 0.62 || this.v.y > 0.8 || this.v.y < -0.75) continue; const s = 1 - d / (max * 1.6) + 0.3 * (1 - Math.abs(this.v.x)); if (s > bs) { bs = s; best = { w, d, max, x: this.v.x }; } }
    const hot = best && best.d < best.max && !P.boosting.toFixed(1).startsWith('1'); if (best && best.w !== this.cur) { this.cur = best.w; this.k = 0; } this.k = clamp(this.k + (hot ? dt / (best.w.quick ? 0.7 : 1.5) : -dt * 1.4)); P.calm = !!hot && !P.was && !P.auto; const V = this.k > 0.12; F.hud.frame(V ? this.k : null, best ? (hot ? F.t('photoHold') : F.t('photoSlow')) : F.t('photoHold')); if (!best && this.k <= 0) this.cur = null; if (this.k >= 1 && best) { this.want = best.w; this.k = 0; this.cool = 4; P.calm = false; F.hud.frame(null); }
  }
  /** called right after the picture is drawn: the screen itself becomes the print */
  shot() {
    const w = this.want; if (!w) return; this.want = null; const app = this.app, F = app.flight, cv = app.renderer.domElement; let img = null; try { const c = document.createElement('canvas'); c.width = 360; c.height = 270; const W = cv.width, H = cv.height, r = 4 / 3, sw = Math.min(W, H * r) * 0.86, sh = sw / r; this.v.copy(w.at() || app.player.pos).project(app.camera); const cx = clamp((this.v.x * 0.5 + 0.5) * W, sw / 2, W - sw / 2), cy = clamp((0.5 - this.v.y * 0.5) * H, sh / 2, H - sh / 2); c.getContext('2d').drawImage(cv, cx - sw / 2, cy - sh / 2, sw, sh, 0, 0, 360, 270); img = c.toDataURL('image/jpeg', 0.74); } catch { /* a sandbox may refuse to read the picture back */ }
    F.hud.flash(); app.audio.play('tick', { pitch: 12 }); setTimeout(() => app.audio.play('lock'), 70); const first = F.prog.photo(w.id, img); app.player.g.pilot?.emote('joy', 1.8); F.hud.note({ title: w.name(), text: w.text() && w.text().length < 190 ? w.text() : '', img, ms: 4600 }); if (first) F.prog.gain({ xp: 25, coins: 18 });
  }
}
void ISLES;
