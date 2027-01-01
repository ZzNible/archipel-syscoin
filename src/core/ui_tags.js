// Names glued to the scene: small clear pills. Two of them never touch, none covers the instruction, the caption or a button, and only a few are visible at once.
// Each one has a home beside its object. When the home is taken, it looks for the nearest free place around the object, and a hairline says whose name it is. Mixed into Interface.
import * as THREE from 'three';
import { rich } from './ui_text.js';

/** room kept around a label, distance to the edges of the screen, and how far from the object the hairline stops (share of the way to the label) */
const GAP = 9, EDGE = 10, REACH = 0.56, SIDE = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** what is placed first and stays when there are too many: a verdict, then a title, then a name, then a number */
const RANK = { bad: 3, good: 3, big: 2 }, rank = cls => { const c = String(cls).split(' '); return c.includes('ghost') ? -1 : Math.max(c.includes('num') ? 0 : 1, ...c.map(k => RANK[k] || 0)); };
/** what a label never covers */
const WALLS = '.ic,.chip,#obj .pill,#obj .pips,#stat,#tower,.meter,#dlg,#acts .btn,#toast>div,#timer,#score,#count,#pop,#tour>div', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = new THREE.Vector3(), up = new THREE.Vector3();
/** is this point under the box, or almost? */
const holds = (B, x, y) => x > B.l - 7 && x < B.r + 7 && y > B.t - 7 && y < B.b + 7;
/** does the way from the middle of box B to the point x, y pass through box q? */
const crosses = (B, q, x, y) => { const cx = (B.l + B.r) / 2, cy = (B.t + B.b) / 2; for (let i = 1; i < 12; i++) { const k = i / 12, px = cx + (x - cx) * k, py = cy + (y - cy) * k; if (px > q.l && px < q.r && py > q.t && py < q.b) return true; } return false; };

export const Tags = {
  /**
   * obj: the object it follows, or pos in the space `space`. dy: height of its home above the object (world units), dx: shift in pixels.
   * o: { side: 'left' | 'right' | 'up' | 'down' (home beside the object instead of above), prio (number, the highest stay when there are too many), line: false (never a hairline) or true (always),
   *      r (radius of the object in metres: with `side`, the label stands just outside it) }
   * Returns a handle that belongs to the chapter: e, obj, pos, space, dx, dy, on, set(text), cls(classes), show(yes), remove(). What is known about its place on the screen is kept apart, in this.tags.
   */
  tag(obj, pos, space, text, cls = '', dx = 0, dy = 0, o = {}) {
    const e = document.createElement('div'), s = document.createElement('span'), i = document.createElement('i'), side = SIDE[o.side]; e.className = `tag ${cls}`; e.style.display = 'none'; s.innerHTML = rich(text); e.append(i, s); this.tagsEl.append(e);
    const T = { e, i, side, r: o.r || 0, line: o.line, txt: text, stale: true, rank: o.prio ?? rank(cls), n: this._tn = (this._tn || 0) + 1, w: 0, h: 0, /** place held now, as a shift from its home */ at: null, ox: 0, oy: 0, lit: false, free: 0, held: 0 };
    const H = T.H = {
      e, obj, pos, space, dx, dy, on: true, set: t => { if (t === T.txt) return; T.txt = t; s.innerHTML = rich(t); T.stale = true; }, show: v => { H.on = v; },
      cls: c => { const n = `tag ${c}${T.lit ? ' on' : ''}`; if (e.className !== n) { e.className = n; T.rank = o.prio ?? rank(c); T.stale = true; } }, remove: () => { if (!this.tags.delete(T)) return; if (this.calm || !T.lit) return e.remove(); e.classList.remove('on'); setTimeout(() => e.remove(), 200); },
    };
    T.remove = H.remove; this.tags.add(T); return H;
  },
  /** the boxes that belong to the rest of the interface, measured a few times a second */
  walls() { const bare = this.el.classList.contains('cine'), R = this._walls = []; for (const e of this.el.querySelectorAll(bare ? '#dlg' : WALLS)) { const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) R.push({ l: r.left, r: r.right, t: r.top, b: r.bottom }); } return R; },
  /** the labels of this frame: where each object is, then the most important labels first, each in the nearest free place */
  layTags(cam) {
    const w = innerWidth, h = innerHeight, now = performance.now(), dt = Math.min(0.1, (now - (this._tt || now)) / 1000), L = []; this._tt = now; if (!this.tags.size) return; if (!this._walls || this.frame % 8 === 0) this.walls();
    for (const T of this.tags) {
      const H = T.H; let ok = H.on; if (ok && H.obj) for (let o = H.obj; o; o = o.parent) if (!o.visible) { ok = false; break; }
      if (ok) {
        if (H.obj) H.obj.getWorldPosition(at); else at.copy(H.pos).applyMatrix4(H.space.matrixWorld); up.copy(at); at.y += H.dy * REACH; up.y += H.dy; at.project(cam); up.project(cam);
        if (at.z > 1 || Math.abs(at.x) > 1.1 || Math.abs(at.y) > 1.1) ok = false; else { T.ax = (at.x * 0.5 + 0.5) * w; T.ay = (0.5 - at.y * 0.5) * h; T.hx = (up.x * 0.5 + 0.5) * w; T.hy = (0.5 - up.y * 0.5) * h; /* an object hidden behind a panel has no name to show */ if (this._walls.some(q => T.ax > q.l && T.ax < q.r && T.ay > q.t && T.ay < q.b)) ok = false; }
      }
      T.vis = ok; if (!ok) { this.fadeTag(T, false, now); continue; }
      if (T.stale) { T.stale = false; if (T.e.style.display) T.e.style.display = ''; T.w = T.e.offsetWidth; T.h = T.e.offsetHeight; }
      if (T.side) { const [sx, sy] = T.side, far = T.r ? this.pxTag(cam, H, T.r) + 12 : 24; T.hx = T.ax + sx * (T.w / 2 + far); T.hy = T.ay + sy * (T.h / 2 + far); } T.hx += H.dx; L.push(T);
    }
    L.sort((a, b) => b.rank - a.rank || b.n - a.n); const put = [...this._walls], most = this.most || (this.app.ctx?.defi ? 8 : 3); let n = 0;
    for (const T of L) { const ok = n < most && this.findTag(T, put, w, h, now); if (ok) n++; this.fadeTag(T, ok, now); if (ok) this.drawTag(T, w, h, now, dt); }
  },
  /** how many pixels a length (metres) takes at the place of this object */
  pxTag(cam, H, r) { if (H.obj) H.obj.getWorldPosition(up); else up.copy(H.pos).applyMatrix4(H.space.matrixWorld); up.applyMatrix4(cam.matrixWorldInverse); return r * cam.projectionMatrix.elements[5] * innerHeight / 2 / Math.max(0.1, -up.z); },
  /** is this place free? Returns its box, kept inside the screen */
  boxTag(T, ox, oy, put, pad, w, h) {
    const x = clamp(T.hx + ox, EDGE + T.w / 2, w - EDGE - T.w / 2), y = clamp(T.hy + oy, EDGE + T.h / 2, h - EDGE - T.h / 2), B = { l: x - T.w / 2, r: x + T.w / 2, t: y - T.h / 2, b: y + T.h / 2 }; for (const q of put) if (B.l < q.r + pad && B.r > q.l - pad && B.t < q.b + pad && B.b > q.t - pad) return null; return B;
  },
  /** keeps the place it holds as long as it is free; goes home when home has been free for a while; else takes the nearest free place. false: there is none */
  findTag(T, put, w, h, now) {
    const take = (p, B) => { if (!T.at || T.at[0] !== p[0] || T.at[1] !== p[1]) { T.at = p; T.free = now; } put.push(B); return true; }, home = this.boxTag(T, 0, 0, put, T.at && !T.at[0] && !T.at[1] ? 1 : GAP, w, h);
    if (home && (!T.at || !T.at[0] && !T.at[1])) return take([0, 0], home); if (!home) T.free = now; if (home && now - T.free > 700) return take([0, 0], home);
    if (T.at) { const B = this.boxTag(T, T.at[0], T.at[1], put, 1, w, h); if (B) { put.push(B); return true; } } if (home) return take([0, 0], home);
    // around the object: farther on the same side, beside it, on the other side
    const v = T.hy > T.ay + 2 ? 1 : -1, st = T.h + GAP, gx = T.w / 2 + 26, cx = T.ax - T.hx, cy = T.ay - T.hy, C = [[0, v * st], [0, v * 2 * st], [cx + gx, cy], [cx - gx, cy], [cx + gx, cy + v * st], [cx - gx, cy + v * st], [cx + gx, cy - v * st], [cx - gx, cy - v * st], [0, 2 * cy - (Math.abs(cy) < 12 ? v * st : 0)], [cx + gx * 0.7, v * st], [cx - gx * 0.7, v * st], [0, 2 * cy - v * st], [cx + gx, cy + 2 * v * st], [cx - gx, cy + 2 * v * st], [0, v * 3 * st]];
    // the nearest free place wins, never on the object itself; a hairline that would pass behind another label costs as much as a long way
    let best = null, low = 1e9; for (const p of C) { const far = Math.hypot(p[0], p[1]); if (far >= low) continue; const B = this.boxTag(T, p[0], p[1], put, GAP, w, h); if (!B || holds(B, T.ax, T.ay)) continue; let cost = far + (put.some(q => crosses(B, q, T.ax, T.ay)) ? 90 : 0); for (const o of this.tags) if (o.vis && o !== T && holds(B, o.ax, o.ay)) cost += 60; /* nor on the object of a neighbour */ if (cost < low) { low = cost; best = [p, B]; } } return best ? take(...best) : false;
  },
  /** a label comes and goes softly, and never blinks when two of them argue for a place */
  fadeTag(T, v, now) {
    if (v !== T.want) { T.want = v; T.since = now; } if (v === T.lit) return; if (!this.calm && now - T.since < (v ? 50 : 140)) return; T.lit = v; T.e.classList.toggle('on', v); if (v) T.jump = true; else T.at = null;
  },
  /** puts the pill in its place, and draws the hairline from its edge to the object */
  drawTag(T, w, h, now, dt) {
    const [tx, ty] = T.at, far = Math.hypot(tx - T.ox, ty - T.oy);
    // a long way is not travelled across the picture: the label goes out here and comes back there
    if (T.jump || this.calm) { T.ox = tx; T.oy = ty; T.jump = false; } else if (T.held) { if (now > T.held) { T.held = 0; T.ox = tx; T.oy = ty; T.e.classList.remove('hop'); } } else if (far > 34) { T.held = now + 130; T.e.classList.add('hop'); } else { const k = 1 - Math.exp(-dt * 14); T.ox += (tx - T.ox) * k; T.oy += (ty - T.oy) * k; }
    const x = clamp(T.hx + T.ox, EDGE + T.w / 2, w - EDGE - T.w / 2), y = clamp(T.hy + T.oy, EDGE + T.h / 2, h - EDGE - T.h / 2), s = `translate(${(x - T.w / 2).toFixed(1)}px,${(y - T.h / 2).toFixed(1)}px)`; if (s !== T.s) T.e.style.transform = T.s = s;
    const gx = T.ax - x, gy = T.ay - y, hw = T.w / 2, hh = T.h / 2, flat = Math.abs(gx) - hw > Math.abs(gy) - hh, sx = flat ? Math.sign(gx) * hw : clamp(gx, 12 - hw, hw - 12), sy = flat ? clamp(gy, 9 - hh, hh - 9) : Math.sign(gy) * hh, lx = gx - sx, ly = gy - sy, len = Math.hypot(lx, ly), out = Math.abs(gx) > hw || Math.abs(gy) > hh, on = T.line ?? (out && len > 9);
    const q = on && len > 1 ? `width:${len.toFixed(0)}px;transform:translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) rotate(${Math.atan2(ly, lx).toFixed(3)}rad)` : 'display:none'; if (q !== T.q) T.i.style.cssText = T.q = q;
  },
};
