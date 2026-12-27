// The logbook (regattas, mail, pictures, knowledge, controls) and the boatyard, where the boat turns slowly while you dress it.
import { THREE, PAL } from './core/kit.js';
import { esc, rich } from './core/ui_text.js';
import { icon } from './core/ui_art.js';
import { UI } from './content/ui.js';
import { ORDER } from './world.js';
import { MAIL } from './flight_text.js';
import { RANKS, YARD } from './flight_progress.js';
import { HULLS, LAMPS, TRAILS, FLAGS, SAILS } from './flight_skiff.js';
import { clamp, damp } from './core/noise.js';

const css = c => typeof c === 'string' ? c : '#' + new THREE.Color(c).getHexString();
/** small drawings of the companions */
const PALART = {
  aucun: x => { x.strokeStyle = '#93a3bb'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.arc(29, 25, 11, 0, 7); x.moveTo(21, 33); x.lineTo(37, 17); x.stroke(); },
  mouette: x => { x.strokeStyle = '#41506a'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, 24); x.quadraticCurveTo(19, 10, 29, 26); x.quadraticCurveTo(39, 10, 50, 24); x.stroke(); },
  poisson: x => { x.fillStyle = '#ffb99a'; x.beginPath(); x.moveTo(37, 25); x.quadraticCurveTo(46, 21, 51, 14); x.quadraticCurveTo(48, 25, 51, 36); x.quadraticCurveTo(46, 29, 37, 25); x.fill(); x.fillStyle = '#ff8468'; x.beginPath(); x.ellipse(25, 25, 16, 9.5, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 23, 1.8, 0, 7); x.fill(); },
  grue: x => { x.fillStyle = '#f6f9ff'; x.strokeStyle = '#7f9fe6'; x.lineWidth = 1.3; x.lineJoin = 'round'; for (const p of [[29, 34, 8, 12, 24, 24], [29, 34, 50, 10, 34, 24], [29, 34, 14, 40, 8, 30], [29, 34, 46, 38, 54, 28]]) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.lineTo(p[4], p[5]); x.closePath(); x.fill(); x.stroke(); } },
  nuage: x => { x.fillStyle = '#a5c4f5'; for (const [a, b, r] of [[20, 29, 9], [30, 23, 12], [41, 29, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.fillRect(19, 29, 23, 9); },
  renard: x => { x.fillStyle = '#ef8a45'; x.beginPath(); x.moveTo(12, 12); x.lineTo(29, 40); x.lineTo(46, 12); x.lineTo(38, 18); x.lineTo(20, 18); x.fill(); x.fillStyle = '#fff2dc'; x.beginPath(); x.moveTo(20, 26); x.lineTo(29, 40); x.lineTo(38, 26); x.fill(); },
};
const SWATCH = {
  sail: id => x => { x.save(); x.scale(58 / 512, 50 / 512); x.beginPath(); x.rect(0, 0, 512, 512); x.clip(); SAILS[id](x, 512); x.restore(); },
  hull: id => x => { const [w, b, p] = HULLS[id]; x.fillStyle = css(p); x.fillRect(0, 0, 58, 22); x.fillStyle = css(b); x.fillRect(0, 20, 58, 5); x.fillStyle = css(w); x.fillRect(0, 25, 58, 25); },
  lamp: id => x => { x.fillStyle = '#16264a'; x.fillRect(0, 0, 58, 50); const c = LAMPS[id] === 'aurora' ? ['#7dffd0', '#b48bff'] : [css(LAMPS[id]), css(LAMPS[id])], g = x.createRadialGradient(29, 25, 2, 29, 25, 24); g.addColorStop(0, '#fff'); g.addColorStop(0.35, c[0]); g.addColorStop(0.7, c[1] + '88'); g.addColorStop(1, c[1] + '00'); x.fillStyle = g; x.fillRect(0, 0, 58, 50); },
  trail: id => x => { x.fillStyle = '#5f8bd0'; x.fillRect(0, 0, 58, 50); const C = TRAILS[id].c; for (let i = 0; i < 9; i++) { x.fillStyle = css(C[i % C.length]); x.beginPath(); const r = 1.5 + i * 0.62; x.arc(6 + i * 5.7, 36 - i * 3 + Math.sin(i * 2) * 4, r, 0, 7); x.fill(); } },
  flag: id => x => { const C = FLAGS[id]; x.strokeStyle = '#93a3bb'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 10); x.quadraticCurveTo(29, 20, 58, 10); x.stroke(); for (let i = 0; i < 5; i++) { x.fillStyle = css(C[i]); x.beginPath(); x.moveTo(3 + i * 11, 13); x.lineTo(13 + i * 11, 13); x.lineTo(8 + i * 11, 32); x.fill(); } },
  pal: id => PALART[id],
};

const TABS = ['race', 'mail', 'photo', 'know', 'keys'];

export class Panel {
  constructor(app) { this.app = app; this.yard = null; }
  get F() { return this.app.flight; }
  t(k, v) { return this.F.t(k, v); }
  coins() { const n = this.F.prog.v.coins; return `${n} ${this.t(n === 1 ? 'coin1' : 'coins')}`; }
  // ---------- logbook ----------
  /** the rank on one thin line, how far the next one is, and what there is to spend */
  head() { const p = this.F.prog, r = p.rank, last = r >= RANKS.length - 1; return `<div class="rank"><p><b>${esc(this.t('ranks')[r])}</b><span>${this.coins()}</span></p><i><s style="width:${last ? 100 : Math.round(p.part * 100)}%"></s></i><small>${last ? this.t('rankTop') : this.t('rankNext', { x: RANKS[r + 1] - p.v.xp, n: this.t('ranks')[r + 1] })}</small></div>`; }
  /** what a tab shows. A row that can be pressed flies there, or starts the race */
  tab(k) {
    const A = this.app, U = A.ui, F = this.F, v = F.prog.v, go = icon('chev', 'to'), p = s => `<p class="sub">${s}</p>`;
    if (k === 'race') return `<div class="lns duo">${F.race.ids.map(id => { const C = F.race.course(id), r = v.race[id]; return `<button class="ln" data-race="${id}">${U.ring(r?.m || 0)}<span><b>${esc(F.race.name(id))}</b><small>${this.t('timeOf', { a: U.time(C.gold), b: U.time(C.silver) })}</small></span>${r ? `<em>${U.time(r.t)}</em>` : go}</button>`; }).join('')}</div>`;
    if (k === 'mail') { const got = MAIL.filter(o => v.mail[o.id]), left = MAIL.filter(o => !v.mail[o.id]), way = o => `${esc(F.isle(o.from))} ${icon('next', 'aw')} ${esc(F.isle(o.to))}`; return `${p(this.t(F.mail.open ? 'mailHelp' : 'mailLock'))}${got.length ? `<div class="fl-facts">${got.map(o => { const [i, f] = o[A.lang]; return `<article><small>${way(o)}</small><h3>${rich(i[0].toUpperCase() + i.slice(1))}</h3><p>${rich(f)}</p><span class="st ${o.st}">${UI[A.lang]['st_' + o.st]}</span></article>`; }).join('')}</div>` : ''}${F.mail.open ? `<div class="lns duo">${left.map(o => `<button class="ln" data-buoy="${o.from}">${icon('ticket')}<span><b>${way(o)}</b><small>${this.t('goThere')}</small></span>${go}</button>`).join('')}</div>` : ''}`; }
    if (k === 'photo') { const pics = F.prog.pics; return `${p(this.t('photoHelp'))}<div class="phs">${F.photo.list.map((w, i) => { const d = v.photo[w.id], im = d && pics[w.id], pic = im ? `<img alt="" src="${im}">` : `<i>${icon('cam')}</i>`, nm = `<b>${esc(w.name())}</b>`; return d ? `<div>${pic}${nm}${w.text() ? `<small>${rich(w.text())}</small>` : ''}</div>` : w.quick ? `<div class="no">${pic}${nm}<small>${this.t('photoLeft')}</small></div>` : `<button class="no" data-see="${i}">${pic}${nm}<small>${this.t('goThere')}</small></button>`; }).join('')}</div>`; }
    if (k === 'know') { const L = A.shardList.filter(s => A.progress.shards.includes(s.id)), left = A.shardList.length - L.length; return `${p(`${this.t('knowHelp')}${left ? ` ${this.t('knowLeft', { n: left })}.` : ''}`)}<div class="fl-facts">${L.map(s => `<article><small>${esc(F.isle(s.at))}</small><p>${rich(s[A.lang] || s.fr)}</p></article>`).join('')}</div>`; }
    const list = q => `<dl class="keys">${this.t(q).split(/\.\s+/).map(s => { const [a, ...b] = s.replace(/\.$/, '').split(/\s?: /); return b.length ? `<div><dt>${esc(a)}</dt><dd>${esc(b.join(': '))}</dd></div>` : `<div class="hd"><dt>${esc(a)}</dt></div>`; }).join('')}</dl>`; return `<div class="ctl">${list(A.touch ? 'ctlTouch' : 'ctlKeys')}${list('ctlPad')}</div><div class="lns"><button class="ln" data-tuto>${icon('helm')}<span><b>${this.t('replayTuto')}</b></span>${go}</button><button class="ln" data-all>${icon('gear')}<span><b>${U.L.allSettings}</b></span>${go}</button></div>`;
  }
  log(tab = this.tabOn || 'race') {
    this.tabOn = tab; const A = this.app, F = this.F, v = F.prog.v, n = { race: `${Object.keys(v.race).length} / ${F.race.ids.length}`, mail: `${Object.keys(v.mail).length} / ${MAIL.length}`, photo: `${F.photo.list.filter(w => v.photo[w.id]).length} / ${F.photo.list.length}`, know: `${A.progress.shards.length} / ${A.shardList.length}` };
    const c = A.ui.card(`<h2>${this.t('log')}</h2>${this.head()}<div class="fams" role="tablist">${TABS.map(k => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${this.t(k === 'keys' ? 'controls' : 'tab_' + k)}${n[k] ? `<small>${n[k]}</small>` : ''}</button>`).join('')}</div><div class="scr">${this.tab(tab)}</div><div class="foot"><button class="btn ghost" data-yard>${icon('sail')}${this.t('openYard')}</button></div>`, { wide: true, pause: true, cls: 'mn logb' });
    c.addEventListener('click', e => { const q = s => e.target.closest(`[data-${s}]`), d = q('tab') || q('race') || q('buoy') || q('see') || q('all') || q('tuto') || q('yard'); if (!d) return; const D = d.dataset; if (D.tab) { this.log(D.tab); if (!A.touch) A.ui.$(`#card [data-tab="${D.tab}"]`)?.focus({ preventScroll: true }); return; } if ('all' in D) return A.ui.settings(() => this.log('keys')); A.ui.closeCard(); if (D.race) A.startMode('regatta', { id: D.race }); else if ('yard' in D) this.openYard(); else if ('tuto' in D) { if (A.mode === 'fly') F.guide.replay(); } else F.goPoint(D.buoy ? { at: F.mail.at[D.buoy], alt: 6.5, near: 6 } : { at: F.photo.list[+D.see].at(), alt: 3, near: F.photo.list[+D.see].r + 20 }); }); return c;
  }
  // ---------- boatyard ----------
  openYard() {
    const A = this.app, F = this.F; if (this.yard) return; A.stopMode(); if (A.mode !== 'fly') return; F.cine.stop(); A.player.autopilot(null); A.ui.actions(null); A.landed = null; A.ui.setMarks([]); A.ui.side(null); F.hud.show(false); F.guide.help(null); F.hud.shed(); F.hud.timer(null); F.cine.from(1.4); A.audio.play('page'); const el = document.createElement('div'); el.className = 'fl-yard'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', this.t('yard')); F.hud.el.append(el); this.yard = { el, cat: 'sail', a: 0.7, sel: { ...F.prog.looks }, t: 0 }; document.body.classList.add('fl-yarding'); el.addEventListener('click', e => this.tapYard(e)); this.drawYard();
  }
  closeYard() { const y = this.yard; if (!y) return; this.yard = null; y.el.remove(); document.body.classList.remove('fl-yarding'); const A = this.app; this.F.dress(); this.F.cine.from(1.4); A.player.first = true; A.flyUI(true); A.refreshMarks(); this.F.guide.dirty(); }
  tapYard(e) { const y = this.yard, p = this.F.prog, d = e.target.closest('[data-cat],[data-it],[data-buy],[data-out]'); if (!d) return; const D = d.dataset; this.app.audio.play('tap'); if ('out' in D) return this.closeYard(); if (D.cat) { y.cat = D.cat; y.a0 = null; } else if (D.it) { y.sel = { ...p.looks, [y.cat]: D.it }; if (p.owns(y.cat, D.it)) { p.wear(y.cat, D.it); this.app.audio.play('drop'); this.app.player.g.pilot?.emote('nod', 0.9); } this.app.player.dress(y.sel); } else if ('buy' in D) { if (p.buy(y.cat, y.sel[y.cat])) { this.F.sfx('medal', 'star'); this.app.player.g.pilot?.emote('joy', 2); this.app.fx.confetti(this.app.player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 60); this.app.ui.toast(this.t('bought'), 'good'); } } this.drawYard(); }
  /** one kind of thing at a time; what is missing to get it is said in words, never with a dead button */
  drawYard() {
    const y = this.yard, p = this.F.prog, id = y.sel[y.cat], it = YARD[y.cat].find(i => i[0] === id), own = p.owns(y.cat, id), keep = y.el.querySelector('.its')?.scrollTop || 0, at = y.el.contains(document.activeElement) ? { ...document.activeElement.dataset } : null, can = !own && p.rank >= it[2] && p.v.coins >= it[1], why = own ? '' : p.rank < it[2] ? this.t('needRank', { n: this.t('ranks')[it[2]] }) : can ? '' : this.t('short', { n: it[1] - p.v.coins }), out = `<button class="btn ${can ? 'line' : ''}" data-out>${this.t('yardOut')}</button>`;
    y.el.innerHTML = `<h2>${this.t('yard')}</h2><p class="sub">${this.t('yardIntro')}</p><div class="fams">${Object.keys(YARD).map(k => `<button data-cat="${k}" class="${k === y.cat ? 'on' : ''}" aria-pressed="${k === y.cat}">${this.t('c_' + k)}</button>`).join('')}</div><div class="its">${YARD[y.cat].map(([k, c, r]) => { const o = p.owns(y.cat, k), l = !o && p.rank < r; return `<button data-it="${k}" class="${l ? 'lock' : ''}" aria-pressed="${k === id}"><canvas width="116" height="100" data-sw="${k}"></canvas><b>${esc(this.t('i_' + k))}</b><small>${o ? (p.looks[y.cat] === k ? this.t('worn') : '') : l ? esc(this.t('ranks')[r]) : `${c} ${this.t('coins')}`}</small></button>`; }).join('')}</div><div class="foot"><p><b>${this.coins()}</b>${why ? `<small>${why}</small>` : ''}</p>${can ? `<button class="btn" data-buy>${this.t('buy', { n: it[1] })}</button>` : ''}${out}</div>`;
    y.el.querySelectorAll('[data-sw]').forEach(c => { const x = c.getContext('2d'); x.scale(2, 2); try { SWATCH[y.cat](c.dataset.sw)(x); } catch (e) { console.warn('swatch', e); } }); y.el.querySelector('.its').scrollTop = keep; if (at) y.el.querySelector(at.cat ? `[data-cat="${at.cat}"]` : at.it ? `[data-it="${at.it}"]` : '[data-out]')?.focus({ preventScroll: true }); this.app.ui.fade(y.el.querySelector('.fams'));
  }
  /** the boat turns in the evening light; the camera shows the part that is being chosen */
  yardCam(dt, t) {
    const y = this.yard, A = this.app, P = A.player, cam = A.camera, port = innerHeight > innerWidth, w = innerWidth, h = innerHeight, V = { sail: [2.5, 9.6, 2.2, 1.6], hull: [1.0, 8.6, 0.6, 0.1], lamp: [0.75, 7.2, 1.7, 0.9], trail: [3.0, 11, 2.6, 0.4], flag: [3.35, 8.6, 3.0, 1.5], pal: [2.3, 11, 2.0, 1.2] }[y.cat]; y.t += dt; const k = A.reduced ? 0 : Math.sin(y.t * 0.35) * 0.5; y.az = damp(y.az ?? V[0], V[0] + k, 2.4, dt); y.d = damp(y.d ?? 14, V[1], 2.4, dt); y.h = damp(y.h ?? 3, V[2], 2.4, dt); y.ly = damp(y.ly ?? 1, V[3], 2.4, dt); const a = P.yaw + y.az, D = y.d * (port ? 1.75 : h < 480 ? 1.12 : 1.15);
    cam.position.set(P.pos.x + Math.sin(a) * D, Math.max(P.pos.y + y.h, 1.5), P.pos.z + Math.cos(a) * D); cam.up.set(0, 1, 0); cam.lookAt(P.pos.x, P.pos.y + y.ly, P.pos.z); cam.fov = 44; cam.setViewOffset(w, h, port ? 0 : w * 0.17, port ? h * 0.25 : 0, w, h); cam.updateProjectionMatrix(); this.F.cine.blend && this.softYard(dt); P.trails(dt, y.cat === 'trail' ? 22 : 0); void clamp; void PAL; void ORDER;
  }
  softYard(dt) { const B = this.F.cine.blend, c = this.app.camera; B.t += dt / B.dur; if (B.t >= 1) { this.F.cine.blend = null; return; } const k = B.t * B.t * (3 - 2 * B.t), w = innerWidth, h = innerHeight, v = c.view, ox = v?.offsetX || 0, oy = v?.offsetY || 0; c.position.lerpVectors(B.p, c.position.clone(), k); c.quaternion.slerpQuaternions(B.q, c.quaternion.clone(), k); c.fov = B.f + (c.fov - B.f) * k; c.setViewOffset(w, h, B.ox * w * (1 - k) + ox * k, B.oy * h * (1 - k) + oy * k, w, h); c.updateProjectionMatrix(); }
}
