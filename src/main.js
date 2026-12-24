import * as THREE from 'three';
import { Env, uniforms } from './core/env.js';
import { makeSky } from './core/sky.js';
import { Sea } from './core/sea.js';
import { Post } from './core/post.js';
import { FX } from './core/fx.js';
import { AudioKit } from './core/audio.js';
import { Player } from './core/player.js';
import { Input } from './core/input.js';
import { Interface } from './core/ui.js';
import { Rig, Ctx, ABORT } from './core/flow.js';
import { glow, PAL } from './core/kit.js';
import { buildWorld, LightChain, ORDER } from './world.js';
import { LEVELS } from './levels/index.js';
import { UI } from './content/ui.js';
import { clamp } from './core/noise.js';
import { Ambient } from './core/ambient.js';
import * as CX from './content/codex.js';

const KEY = 'archipel-syscoin-v1';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } } };
const Q = { high: { pr: 2, refl: 0.5, post: true, shadow: true, veg: 1, sh: 2048 }, medium: { pr: 1.35, refl: 0.35, post: true, shadow: true, veg: 0.6, sh: 1024 }, low: { pr: 1, refl: 0, post: false, shadow: false, veg: 0.35, sh: 512 } };

class App {
  constructor() {
    const s = store.get(), url = new URLSearchParams(location.search); this.test = url.has('test'); this.touch = matchMedia('(pointer:coarse)').matches; this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.progress = { stars: s.stars || {}, seenIntro: s.seenIntro || false, shards: s.shards || [] }; this.lang = url.get('lang') || s.lang || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); if (!UI[this.lang]) this.lang = 'fr'; document.documentElement.lang = this.lang; document.title = UI[this.lang].title;
    this.manual = !!s.manual; this.quality = url.get('q') || s.quality || (this.touch || innerWidth < 800 ? 'medium' : 'high'); if (!Q[this.quality]) this.quality = 'high'; this.levels = LEVELS; this.order = ORDER; this.mode = 'title'; this.time = 0;
  }
  async init() {
    const boot = document.getElementById('boot'), bar = boot.querySelector('b'); document.getElementById('boot-t').textContent = UI[this.lang].loading; const step = async k => { bar.style.width = k + '%'; await new Promise(r => setTimeout(r, 16)); };
    const q = Q[this.quality]; let r; try { r = new THREE.WebGLRenderer({ antialias: !q.post, powerPreference: 'high-performance' }); } catch { document.querySelector('.boot-in').innerHTML = `<p style="max-width:34ch">${UI[this.lang].nowebgl}</p>`; return; }
    this.renderer = r; document.getElementById('view').append(r.domElement); r.shadowMap.enabled = true; /* the key light decides, so that a better quality chosen later brings the shadows back */ r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; await step(25);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 2400); this.env = new Env(this.scene); this.env.key.shadow.mapSize.set(q.sh, q.sh); this.env.key.castShadow = q.shadow; this.sky = makeSky(); this.scene.add(this.sky); await step(40);
    this.world = buildWorld(this.scene, { veg: q.veg }); await step(62); this.sea = new Sea(r, this.env, this.world.depthTex, this.world.extent); this.sea.enabled = q.refl > 0; this.sea.scale = q.refl || 0.3; this.scene.add(this.sea.mesh);
    this.fx = new FX(this.scene); this.audio = new AudioKit(); this.audio.on = store.get().sound !== false; this.chain = new LightChain(this.scene); this.post = new Post(r, this.scene, this.camera); this.post.on = q.post; this.rig = new Rig(this); this.ui = new Interface(this); this.input = new Input(r.domElement, this); this.player = new Player(this.scene, this.fx); this.shardList = CX['SHARDS'] || []; this.ambient = new Ambient(this); this.ambient.setShards(this.shardList, this.progress.shards);
    this.marks = {}; for (const k of ORDER) { const I = this.world.isles[k], L = LEVELS[k]; try { const lm = L.landmark?.(I, this) || {}; I.landmark = lm; if (lm.group) I.stage.add(lm.group); lm.setLit?.(this.progress.stars[k] ? 1 : 0); } catch (e) { console.error('landmark', k, e); I.landmark = {}; } }
    this.beacon = new THREE.Group(); const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.4, 120, 16, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms, vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY=uv.y; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.0); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float uTime; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float a=pow(max(1.0-vY,0.0),1.6)*pow(abs(dot(vN,vV)),1.5)*(0.75+0.25*sin(uTime*2.0-vY*20.0)); gl_FragColor=vec4(vec3(1.0,0.72,0.36)*1.3,a*0.5); }' })); bm.position.y = 60; bm.userData.noPick = true; this.beacon.add(bm); this.scene.add(this.beacon); this.noMirror = [this.fx.pts, this.beacon, this.ambient.sg]; this.world.group.traverse(o => { if (o.userData.veg === 'tuft') this.noMirror.push(o); }); /* too small to be seen in the water */ await step(80);
    addEventListener('resize', () => this.resize()); this.resize(); addEventListener('visibilitychange', () => { if (document.hidden) this.audio.sleep(); else { this.audio.wake(); this.clock = performance.now(); this._ad = null; } }); for (const n of ['pointerdown', 'click', 'keydown']) addEventListener(n, () => { if (this.audio.ctx || this.mode !== 'title') this.audio.start(); }, true); // browsers only allow sound after a gesture
    this.env.target = this.nightFor(); this.env.apply(this.env.target); this.relink(true); this.player.setFlags(ORDER.map(k => this.progress.stars[k])); this.refreshMarks(); this.ui.refresh(); this.ui.title(); try { await document.fonts.ready; } catch { /* old browser */ } r.compile(this.scene, this.camera); await step(100);
    this.clock = performance.now(); r.setAnimationLoop(() => this.loop()); setTimeout(() => boot.classList.add('off'), 120); setTimeout(() => boot.remove(), 1500);
    // when the page is replaced by a newer version while someone plays, the voyage resumes where it was
    const hot = window.claude?.hot, resume = d => { try { this.resume(d || {}); } catch (e) { console.error(e); } }; hot?.snapshot?.(() => this.snapshot()); if (hot?.ready) hot.ready(resume); else resume(hot?.data);
    addEventListener('hashchange', () => { const k = location.hash.slice(1); if (LEVELS[k] && this.level?.id !== k) { this.ui.hideTitle(); this.goTo(k, true); } });
  }
  snapshot() { const p = this.player.pos; return { ...this.progress, lang: this.lang, quality: this.quality, sound: this.audio.on, mode: this.mode, level: this.level?.id || null, at: [p.x, p.y, p.z, this.player.yaw] }; }
  resume(d) {
    if (d.stars) { for (const k of ORDER) if (d.stars[k]) this.progress.stars[k] = Math.max(d.stars[k], this.progress.stars[k] || 0); this.progress.shards = [...new Set([...this.progress.shards, ...(d.shards || [])])]; this.progress.seenIntro ||= !!d.seenIntro; if (UI[d.lang] && d.lang !== this.lang) this.setLang(d.lang); this.audio.on = d.sound !== false; this.save(); this.syncWorld(); }
    const h = location.hash.slice(1), k = LEVELS[h] ? h : LEVELS[d.level] && d.mode === 'level' ? d.level : null; if (k) { this.ui.hideTitle(); this.goTo(k, true); }
    else if (d.mode === 'fly' && Array.isArray(d.at)) { this.ui.hideTitle(); this.player.place(new THREE.Vector3(d.at[0], d.at[1], d.at[2]), d.at[3]); this.fly(); }
  }
  /** lights, links, pennants and shards follow the saved progress */
  syncWorld() { for (const k of ORDER) this.world.isles[k].landmark.setLit?.(this.progress.stars[k] ? 1 : 0); this.chain.clear(); this.relink(true); this.player.setFlags(ORDER.map(k => this.progress.stars[k])); this.ambient.setShards(this.shardList, this.progress.shards); this.env.target = this.nightFor(); this.refreshMarks(); }
  resize() { const w = innerWidth, h = innerHeight, q = Q[this.quality], pr = Math.min(devicePixelRatio || 1, q.pr) * (this.squeeze || 1); this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.post.resize(w, h, pr); this.sea.resize(w * pr, h * pr); this.fx.mat.uniforms.uS.value = h * pr * 0.95; this.sky.userData.stars.material.uniforms.uPR.value = pr; this.ui.measure(); this.rig.refit(); }
  setQuality(k, manual = false) { this.quality = k; if (manual) this.manual = true; this.squeeze = 1; this._ad = null; const q = Q[k], sh = this.env.key.shadow; this.post.on = q.post; this.sea.enabled = q.refl > 0; this.sea.scale = q.refl || 0.3; this.env.key.castShadow = q.shadow; if (sh.mapSize.x !== q.sh) { if (sh.map) { sh.map.depthTexture?.dispose(); sh.map.dispose(); sh.map = null; } sh.mapSize.set(q.sh, q.sh); } this.save(); this.resize(); }
  save() { store.set({ ...this.progress, lang: this.lang, quality: this.manual ? this.quality : undefined, manual: this.manual || undefined, sound: this.audio?.on }); }
  setLang(l) { this.lang = l; document.documentElement.lang = l; document.title = UI[l].title; this.save(); this.refreshMarks(); this.ui.refresh(); this.ui.sideRefresh?.(); this.ui.shed(); if (this.mode === 'level') this.restartHint(); else if (this.mode === 'fly') this.flyUI(true); else if (this.mode === 'cut') this._line?.(); if (this.ui.$('#title')) this.ui.title(); }
  /** changing the language inside a level restarts it: every line is then in the right language */
  restartHint() { const k = this.level.id; this.endLevel(false); this.startLevel(k); }
  toggleSound() { this.audio.start(); this.audio.setOn(!this.audio.on); if (this.audio.on) this.audio.play('good'); this.save(); this.ui.refresh(); }
  resetProgress() { if (this.mode === 'level') this.endLevel(false); this.ui.hush(); this.ui.shed(); this.ui.actions(null); this.ui.side(null); this.ui.$('#flyhelp').hidden = true; this.player.autopilot(null); this.progress = { stars: {}, seenIntro: false, shards: [] }; this.save(); this.dropHash(); this.syncWorld(); this.begin(); }
  /** a sandboxed frame refuses to change the address: never let that stop the game */
  dropHash() { if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandbox */ } }
  // ---------- progression ----------
  nextKey() { return ORDER.find(k => !this.progress.stars[k]) || 'observatoire'; }
  allDone() { return ORDER.every(k => this.progress.stars[k]); }
  doneCount() { return ORDER.filter(k => this.progress.stars[k]).length; }
  nightFor(k) { const i = k ? ORDER.indexOf(k) : Math.min(this.doneCount(), 7); return clamp(i / 7); }
  relink(instant) { for (let i = 0; i < ORDER.length - 1; i++) { const a = ORDER[i], b = ORDER[i + 1]; if (this.progress.stars[a] && !this.chain.links.some(l => l.a === a)) { const L = this.chain.link(this.world.isles[a].pos, this.world.isles[b].pos, instant); L.a = a; } } }
  refreshMarks() { const all = this.allDone(), nx = this.nextKey(); this.ui.setMarks(ORDER.map(k => ({ key: k, pos: this.world.isles[k].pos.clone().add(new THREE.Vector3(0, k === 'observatoire' ? 26 : 17, 0)), name: LEVELS[k].text[this.lang]._name, cls: k === nx && !all ? 'next' : this.progress.stars[k] ? 'ok' : '', on: () => this.goTo(k) }))); this.beacon.position.copy(this.world.isles[nx].pos); }
  async begin() { const last = [...ORDER].reverse().find(k => this.progress.stars[k]); if (last) { const I = this.world.isles[last], nx = this.world.isles[this.nextKey()].pos, f = I.spec.face * Math.PI / 180, p = I.pos.clone().add(new THREE.Vector3(Math.cos(f), 0, Math.sin(f)).multiplyScalar(I.spec.r)); p.y = Math.max(13, I.pos.y + 6); this.player.place(p, Math.atan2(nx.x - p.x, nx.z - p.z)); } else this.player.place(new THREE.Vector3(108, 14, 176), 2.72); this.audio.start(); this.audio.play('dock'); this.ui.hideTitle(); if (!this.progress.seenIntro) { await this.intro(); } this.fly(); }
  async intro() {
    const T = { fr: ['Bonsoir. Je suis **Nova**, l’agent de deux laboratoires. Cette nuit, une comète passe, et ils veulent réserver une heure au grand télescope, là-haut, sur l’île centrale.', 'Le prix : **80 SYS**. Avant d’ouvrir la coupole, l’observatoire exige un paiement que personne ne pourra jamais annuler.', 'Mais la chaîne de l’archipel s’est éteinte. Rallumons-la ensemble : chaque île abrite un rouage de **Syscoin**. Prends la barre de la **Luciole**, ton bateau volant.'], en: ['Good evening. I am **Nova**, an agent working for two laboratories. A comet is passing tonight, and they want to book one hour on the great telescope, up there on the central island.', 'The price: **80 SYS**. Before it opens the dome, the observatory wants a payment that nobody can ever undo.', 'But the archipelago’s chain has gone dark. Let’s relight it together: each island holds one working part of **Syscoin**. Take the helm of the **Firefly**, your flying boat.'] };
    this.mode = 'cut'; document.body.dataset.mode = 'cut'; for (let i = 0; i < 3; i++) await new Promise(r => { this.gaze = i < 2 ? 'observatoire' : this.nextKey(); this._line = () => this.ui.say(T[this.lang][i], { name: 'Nova', color: '#1f5eff' }, r); this._line(); }); this._line = null; this.progress.seenIntro = true; this.save();
  }
  fly() { this.mode = 'fly'; document.body.dataset.mode = 'fly'; this.audio.setMood(2); this.level = null; this.ctx = null; this.input.items = []; this.player.first = true; this.camera.clearViewOffset(); this.env.setShadowSpan(120); this.env.target = this.nightFor(); this.refreshMarks(); this.ui.refresh(); const L = this.ui.L, h = this.ui.$('#flyhelp'); h.hidden = false; const left = this.ambient.shards.length; this._help = this.allDone() && left ? () => this.ui.L.leftShards.replace('{n}', left) : () => this.touch ? this.ui.L.flyTouch : this.ui.L.flyKeys; h.textContent = this._help(); this._ht = 0; this._steered = false; this.flyUI(); }
  /** keep: only the words change (another language), the path of rings stays */
  /** the flight help stays until the player has steered (or lets the autopilot do it) */
  helpFade(dt, inp) { if (this._ht == null) return; const h = this.ui.$('#flyhelp'); this._ht += dt; if (inp.x || inp.y || this.player.auto) this._steered = true; const end = this._ht > (this._steered ? 7 : 40); if (end) { this._ht = null; h.hidden = true; } }
  flyUI(keep) { const L = this.ui.L, nx = this.nextKey(), h = this.ui.$('#flyhelp'); if (!h.hidden && this._help) h.textContent = this._help(); this.ui.side([{ id: 'auto', label: '', on: () => { if (this.allDone() && !this.player.auto) this.ui.share(); else this.goTo(this.player.auto?.key || nx); } }]); this._chip = null; this.autoChip(); this.landed = null; this.ui.actions(null); if (keep) return; if (this.allDone()) this.ambient.clearPath(); else this.ambient.path(this.player.pos, this.player.yaw, this.world.isles[nx].pos); }
  /** the chip offers the autopilot, then says where it is heading */
  autoChip() { const a = this.player.auto, k = a?.key || this.nextKey(), s = (a ? '1' : '0') + k; if (s === this._chip) return; const b = this.ui.$('[data-side=auto]'); if (!b) return; this._chip = s; b.classList.toggle('on', !!a); b.textContent = !a && this.allDone() ? this.ui.L.result : `${a ? this.ui.L.heading : this.ui.L.autopilot}${this.ui.colon}${LEVELS[k].text[this.lang]._name}`; }
  /** autopilot (or direct jump) to an island, then land */
  goTo(k, instant) { this.audio.start(); this.ui.hideTitle(); if (this.mode === 'level') this.endLevel(false); this.ui.hush(); this.progress.seenIntro = true; const I = this.world.isles[k]; if (instant || this.mode === 'title' || this.mode === 'cut') { this.startLevel(k); return; } if (this.mode !== 'fly') this.fly(); this.landed = null; this.ui.actions(null); this.player.autopilot(I.pos, () => this.startLevel(k)); this.player.auto.key = k; this.audio.play('tap'); this.autoChip(); }
  // ---------- levels ----------
  async startLevel(k) {
    const L = LEVELS[k], I = this.world.isles[k]; this.ui.shed(); this.ui.setMarks([]); this.ui.$('#flyhelp').hidden = true; this.ui.actions(null); this.player.autopilot(null); this.mode = 'level'; document.body.dataset.mode = 'level'; this.audio.setMood(0); this.level = L; const c = this.ctx = new Ctx(this, I, L); this.env.target = this.nightFor(k); this.env.setShadowSpan(L.shadow || 46); this.audio.play('dock'); this.audio.wind(0); this.ui.refresh(); this.ui.chapter(ORDER.indexOf(k) + 1, L.text[this.lang]);
    I.stage.updateWorldMatrix(true, false); const far = this.camera.position.distanceTo(I.pos) > 75; if (far) { this.camera.position.copy(I.stage.localToWorld(new THREE.Vector3(-20, 17, 46))); this.camera.lookAt(I.stage.localToWorld(new THREE.Vector3(0, 4, 0))); this.player.pos.copy(I.stage.localToWorld(new THREE.Vector3(26, 12, 40))); this.ui.blink(); } this.rig.pos.copy(I.stage.worldToLocal(this.camera.position.clone())); const f = new THREE.Vector3(); this.camera.getWorldDirection(f); this.rig.look.copy(I.stage.worldToLocal(this.camera.position.clone().addScaledVector(f, 20))); this.rig.fitK = 1; this.rig.framed = null; this.rig.fov = this.camera.fov / this.rig.fit().lens; { const { back } = this.rig.fit(); this.rig.pos.sub(this.rig.look).multiplyScalar(1 / back).add(this.rig.look); }
    // the skiff moors beside the plaza
    const d = L.dock || [I.spec.plaza * 0.82, 1.2, I.spec.plaza * 0.72], dw = I.stage.localToWorld(new THREE.Vector3(...d)); const from = this.player.pos.clone(), y0 = this.player.yaw; let t = 0; const off = c.on(dt => { t = Math.min(1, t + dt / 2.4); const e = t * t * (3 - 2 * t); this.player.pos.lerpVectors(from, dw, e); this.player.pos.y += Math.sin(Math.PI * e) * 3; this.player.g.rotation.set(0, y0 + (I.stage.rotation.y + 0.6 - y0) * e, 0); if (t >= 1 && L.hideSkiff) this.player.g.visible = false; if (t >= 1) off(); });
    c.on((dt, tt) => this.player.g.animate(tt, 0.05)); this.ui.side([{ id: 'hint', label: this.ui.L.hint, on: () => this.useHint() }, { id: 'quit', label: this.ui.L.quit, on: () => { this.endLevel(false); this.leave(I); } }]);
    try { const r = await L.play(c); const stars = c.mistakes <= 1 ? 3 : c.mistakes <= 4 ? 2 : 1; await this.outro(c, L, stars, r); }
    catch (e) { if (e !== ABORT) { console.error(e); window.__lastError = String(e?.stack || e); if (!c.dead) { this.endLevel(false); this.leave(I); } } }
  }
  async outro(c, L, stars, r = {}) {
    const k = L.id, T = L.text[this.lang], I = this.world.isles[k]; c.hush(); c.objective(null); this.ui.side(null); this.audio.play('star'); I.landmark.setLit?.(1); this.fx.burst(I.stage.localToWorld(new THREE.Vector3(0, 5, 0)), PAL.lamp, 90, { speed: 11, life: 1.8, grav: -2 });
    if (!r.noRecap) await c._p(ok => this.ui.recap({ title: T._done, points: T._points, where: L.where.map(([s, key]) => [s, T[key]]), stars }, ok));
    this.progress.stars[k] = Math.max(stars, this.progress.stars[k] || 0); this.save(); this.player.setFlags(ORDER.map(q => this.progress.stars[q])); this.endLevel(true); this.leave(I); this.ambient.party(I.pos, k === 'observatoire' ? 16 : 9); if (k === 'observatoire') { this.admire = 9; setTimeout(() => { if (this.mode === 'fly' && !this.ui.$('#card')) this.ui.share(); }, this.test ? 0 : 5200); } /* the fireworks first */ setTimeout(() => this.relink(false), 700); if (location.hash.slice(1) === k) this.dropHash();
  }
  endLevel() { this.ui.shed(); const c = this.ctx; this.ctx = null; c?.abort(); this.rig.space = null; this.rig.follow = null; this.rig.framed = null; this.rig.fitK = 1; this.rig.busy = false; this.camera.clearViewOffset(); this.player.g.visible = true; this.ui.side(null); }
  leave(I) { this.ui.blink(); const out = new THREE.Vector3(I.spec.p[0], 0, I.spec.p[1]), c = out.length() < 1 ? new THREE.Vector3(Math.cos(0.9), 0, Math.sin(0.9)) : out.clone().normalize(); const f = I.spec.face * Math.PI / 180, dir = new THREE.Vector3(Math.cos(f), 0, Math.sin(f)); const p = I.pos.clone().addScaledVector(dir, I.spec.r * 1.0); p.y = Math.max(13, I.pos.y + 6); void c; const nx = this.world.isles[this.nextKey()].pos; this.player.place(p, Math.atan2(nx.x - p.x, nx.z - p.z)); this.fly(); }
  // ---------- hints ----------
  hintPoint(h) { const v = new THREE.Vector3(), o = h.tap?.obj || h.drag?.obj || h.hold?.obj; if (h.dom) { const e = document.querySelector(h.dom); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } if (o) { o.getWorldPosition(v); const c = (h.tap || h.drag || h.hold).center; if (c) v.add(c); } else if (h.point) { v.set(...h.point); this.ctx.stage.localToWorld(v); } else return null; v.project(this.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; }
  getHint() { let h = this.ctx?.hint; if (typeof h === 'function') h = h(); return h || null; }
  useHint() {
    const h = this.getHint(), now = performance.now(); if (!h || h.wait) { if (this.ui.dlg && !this.ui.$('#dlg')?.classList.contains('wait')) this.ui.toast(this.lang === 'fr' ? 'Lis la bulle, puis touche **Suite**.' : 'Read the bubble, then press **Next**.'); else this.ui.toast(this.lang === 'fr' ? 'Observe un instant.' : 'Watch for a moment.'); return; }
    if (h.text) this.ui.toast(this.ctx.t(h.text)); const p = this.hintPoint(h); if (p) this.ui.focusAt(p.x, p.y); const same = this._h && now - this._h < 9000; this._h = now; const b = this.ui.$('[data-side=hint]'); if (!same) { if (b) { b.textContent = this.ui.L.hintDo; clearTimeout(this._hb); this._hb = setTimeout(() => { if (b.isConnected) b.textContent = this.ui.L.hint; }, 9000); } return; }
    this._h = 0; if (b) b.textContent = this.ui.L.hint; this.ui.focusAt(null); this.doHint(h);
  }
  /** performs the hinted action: accessibility and "never stuck" guarantee */
  doHint(h) { if (h.do) return h.do(); if (h.dom) return document.querySelector(h.dom)?.click(); if (h.tap) return h.tap.onTap?.(this.input); if (h.drag) { const d = h.drag, o = d.obj, T = h.to; const a = o.position.clone(), b = o.parent.worldToLocal(T.obj.getWorldPosition(new THREE.Vector3())); d.enabled = false; d.onDown?.(this.input); d.dragging = false; this.ctx.tween(0.6, k => o.position.lerpVectors(a, b, k)).then(() => { d.enabled = true; if (!d.finish(T)) { /* refused: it flies back */ } }, () => {}); return; } if (h.hold) { h.hold.onDown?.(this.input); setTimeout(() => h.hold.onUp?.(this.input), h.ms || 900); } }
  // ---------- input & loop ----------
  onKey(key, e) {
    if (key === 'Escape') { if (this.ui.pop) return this.ui.popover(null); const c = this.ui.$('#card [data-close]'); if (c) c.click(); return; }
    if (e.target.tagName === 'BUTTON') return; if (key === 'Enter' || (key === ' ' && this.mode !== 'fly')) { const d = this.ui.$('#dlg'); if (d && !d.classList.contains('wait')) { d.click(); return; } if (this.landed) this.startLevel(this.landed); }
    if (key.toLowerCase() === 'h' && this.mode === 'level') this.useHint();
  }
  loop() {
    const now = performance.now(), raw = (now - this.clock) / 1000; this.clock = now; const n = this.fast || 1; for (let i = 0; i < n; i++) this.step(this.fast ? 0.05 : Math.min(raw, this.test ? 0.12 : 0.05), raw, i === n - 1); }
  step(dt, raw, last) {
    this.time += dt; this.frameNo = (this.frameNo || 0) + 1; this.adapt(raw);
    const t = this.time, P = this.player; let focus = P.pos;
    for (const k of ORDER) this.world.isles[k].landmark.update?.(dt, t, this.level?.id === k);
    if (this.mode === 'title') { const a = -0.72 + Math.sin(t * 0.045) * 0.16, port = innerHeight > innerWidth; this.camera.position.set(Math.cos(0.95 + a * 0.2) * 196, 17 + Math.sin(t * 0.1) * 1.5, Math.sin(0.95 + a * 0.2) * 196); this.camera.lookAt(port ? 0 : -34, port ? 20 : 21, port ? 0 : 46); this.camera.fov = port ? 62 : 44; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(); P.pos.set(port ? Math.sin(t * 0.2) * 1.2 : innerWidth / innerHeight * 7 + Math.sin(t * 0.17) * 0.7, (port ? (innerHeight / innerWidth > 1.95 ? 4.6 : 7.4) : -1.1) + Math.sin(t * 0.7) * 0.3, port ? -26 : -23).applyMatrix4(this.camera.matrixWorld); P.g.rotation.set(0.05, Math.atan2(-this.camera.position.x, -this.camera.position.z) - 0.62 + Math.sin(t * 0.21) * 0.1, Math.sin(t * 0.5) * 0.08); P.g.animate(t, 0.35); focus = new THREE.Vector3(60, 0, 80); }
    else if (this.mode === 'cut') { P.hover(dt, t, this.world.isles[this.gaze || 'observatoire'].pos); const w = innerWidth, h = innerHeight; P.camera(this.camera, dt, h > w); this._cs = clamp(this.ui.viewShift(), (this._cs || 0) - dt * 0.4, (this._cs || 0) + dt * 0.4); this.camera.setViewOffset(w, h, 0, this._cs * h, w, h); }
    else if (this.mode === 'fly') { const inp = this.input.steer(); this.helpFade(dt, inp); this.admire = inp.x || inp.y ? 0 : Math.max(0, (this.admire || 0) - dt); if (this.admire > 0 || this.ui.$('#card')) P.hover(dt, t, this.admire > 0 ? this.world.isles.observatoire.pos : null); else P.update(dt, t, inp); /* an open book never lets the boat fly away */ P.camera(this.camera, dt, innerHeight > innerWidth); if (this.mode === 'fly') { this.audio.wind(P.speed / 44); this.checkLanding(); this.autoChip(); } /* the autopilot may just have landed */ }
    else if (this.mode === 'level') { if (!this.ui.$('#card[data-pause]')) this.ctx?.tick(dt); this.rig.apply(dt, t); if (this.level) focus = this.world.isles[this.level.id].pos; if (this.focusOverride) focus = this.focusOverride; }
    this.beacon.visible = (this.mode === 'fly' || this.mode === 'title' || this.mode === 'cut') && !this.allDone(); this.chain.update(dt, t); this.ambient.update(dt, t); this.fx.update(dt); this.env.update(dt, focus); this.sky.position.copy(this.camera.position); this.camera.updateMatrixWorld();
    this.ui.update(this.camera);
    if (this.noRender) this.scene.updateMatrixWorld(); else if (last) { this.sea.reflect(this.scene, this.camera, this.noMirror); this.post.render(dt); }
  }
  collect(S) { this.progress.shards.push(S.id); this.save(); this.audio.play('star'); this.ui.shard(S, this.progress.shards.length, this.shardList.length); }
  checkLanding() { let near = null; for (const k of ORDER) { const p = this.world.isles[k].pos, d = Math.hypot(p.x - this.player.pos.x, p.z - this.player.pos.z); if (d < 40 && (!near || d < near.d)) near = { k, d }; } const k = near?.k || null; if (k !== this.landed && !this.player.auto) { this.landed = k; if (k) this.ui.actions([{ label: `${this.ui.L.land}${this.ui.colon}${LEVELS[k].text[this.lang]._name}`, id: 'land', on: () => this.startLevel(k) }]); else this.ui.actions(null); } }
  /** drops the rendering quality when the device cannot keep up */
  adapt(raw) {
    if (this.test || document.hidden || !(raw > 0)) return; const A = this._ad ||= { n: 0, s: 0, skip: 1.6 }, d = Math.min(raw, 0.6); if (A.skip > 0) { A.skip -= d; return; } // the first moments compile shaders
    A.n++; A.s += d; if (A.s < 2.6 || A.n < 5) return; const ms = A.s / A.n * 1000; A.n = A.s = 0; if (ms <= 40) return; // 30 images a second is what a phone in battery saver gives: fine as it is
    if (this.quality !== 'low') { if (!this.manual) this.setQuality(this.quality === 'high' && ms < 90 ? 'medium' : 'low'); } else if ((this.squeeze || 1) > 0.62) { this.squeeze = (this.squeeze || 1) * 0.8; this.resize(); this._ad = null; } // only ever goes down: no back and forth
  }
}
addEventListener('unhandledrejection', e => { if (e.reason === ABORT) e.preventDefault(); }); // leaving an island cancels its running animations
const app = new App(); window.__game = app; app.init().catch(e => { console.error(e); window.__lastError = String(e?.stack || e); const b = document.querySelector('.boot-in'); if (b) b.innerHTML = `<p style="max-width:34ch">${UI[app.lang].crash}</p>`; });
