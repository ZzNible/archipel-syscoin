import * as stageKit from './core/stage.js';
import { Q } from './core/quality.js';
import * as THREE from 'three';
import { Env } from './core/env.js';
import { makeSky } from './core/sky.js';
import { Sea } from './core/sea.js';
import { Post } from './core/post.js';
import { FX } from './core/fx.js';
import { AudioKit } from './core/audio.js';
import { Player } from './core/player.js';
import { Input } from './core/input.js';
import { Interface } from './core/ui.js';
import { Rig, Ctx, ABORT } from './core/flow.js';
import { PAL } from './core/kit.js';
import { frameWorld, landsOf, levelOf, ORDER } from './world.js';
import { ISLET_POS } from './world_shape.js';
import { CARD, FREE, Works } from './core/works.js';
import { Quarry } from './world_quarry.js';
import { LightChain, Ray } from './flight_thread.js';
import { LEVELS } from './levels/index.js';
import { UI } from './content/ui.js';
import { clamp } from './core/noise.js';
import { Ambient } from './core/ambient.js';
import * as CX from './content/codex.js';
import { Flight } from './flight.js';
import { Story } from './flight_story.js';
import { DEFIS } from './defis/index.js';
import { Arena, runDefi, linkOf, dailyDefi, defiModes } from './arcade.js';
import { Store } from './core/save.js';
import { calling, change, guard, lenses, news, settle, settling, warm, watch, WORDS } from './core/guard.js';
import { Lamps } from './core/lamps.js';
import { peek } from './core/easel.js';
import { painting } from './core/paint.js';
import { needs as props } from './spares.js';
import { YARD } from './flight_progress.js';
import { Express } from './express/run.js';
import { Tour, PLACE } from './plan/run.js';
import { goHome, short } from './start/where.js';

/** the wonders of the open sea and the drawn courses, when the world has them */
const extra = globalThis.__wonders || 'wonders', WONDERS = (async () => { try { return await import(`./world_${extra}.js`); } catch { return null; } })();

/** the squares of matter that the boat is made of (core/matter.js): the first picture shows no others */
const BOAT = ['oak', 'weave', 'metal', 'plaster'];
/** the letters of the game are there, or do not come: nobody waits long for them */
const letters = () => Promise.race([document.fonts?.ready, new Promise(ok => setTimeout(ok, 2500))]).catch(() => {});
/** after so many failed images in a row, an island gives the helm back */
const PATIENCE = 30;
/** the light tells the three acts: a first day that sinks as far as the lighthouses, a new morning after them, and for the observatory the night of the comet */
const HOUR = { forge: 0, fourches: 0.2, phares: 0.55, jumeaux: 0.05, genesis: 0.22, ancre: 0.44, pali: 0.72, observatoire: 1 };
const store = new Store({ isles: ORDER, langs: Object.keys(UI), levels: Object.keys(Q), looks: Object.fromEntries(Object.entries(YARD).map(([k, l]) => [k, l.map(i => i[0])])) });

/** the page without its first screen: the address alone says where to go */
const bare = app => { const s = app.straight(location.hash); return { door: s?.express ? 'express' : s?.plan ? 'plan' : s?.defi ? 'defi' : s?.isle ? 'isle:' + s.isle : null, act: 0, read: 0, due: 0, here: () => true, touched: false, told: Promise.resolve(), on(f) { if (this.door) f(this.door); }, share() {}, fail() {}, async leave() { document.getElementById('boot')?.remove(); } }; };

class App {
  constructor() {
    const s = store.open(), url = new URLSearchParams(location.search); this.test = url.has('test'); /** robots wait for the whole world; ?real=1 starts the game for them as it does for a player */ this.robot = this.test && !url.has('real'); this.touch = matchMedia('(pointer:coarse)').matches; this.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.progress = { stars: s.stars, seenIntro: s.seenIntro, shards: s.shards, v2: s.v2, born: s.born }; this.lang = window.__start?.lang /* chosen on the first screen */ || url.get('lang') || s.lang || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); if (!Object.hasOwn(UI, this.lang)) this.lang = 'fr'; document.documentElement.lang = this.lang; document.title = UI[this.lang].title;
    this.manual = !!s.manual; this.measured = s.sharp !== undefined; this.sharp = s.sharp ?? (this.touch && (navigator.deviceMemory ? navigator.deviceMemory >= 8 && navigator.hardwareConcurrency >= 8 : devicePixelRatio >= 3) ? 0.5 : 0); /* a guess for strong phones, so that the first picture is already fine: adapt() measures, and has the last word */ this.quality = url.get('q') || s.quality || (this.touch || innerWidth < 800 ? 'medium' : 'high'); if (!Object.hasOwn(Q, this.quality)) this.quality = 'high'; this.levels = LEVELS; this.order = ORDER; this.mode = 'title'; this.time = 0;
    /** extra games: { id: { start(app, opts), update(dt, t, helm), stop(), own } }. own: the game has the whole screen and its own camera (app.mode is then 'play') */ this.modes = {}; this.game = null; this.defis = DEFIS; /** opened inside another page: ?embed=1 */ this.embed = url.has('embed') && url.get('embed') !== '0'; if (this.embed) document.documentElement.classList.add('embed'); /** robots that only check the rules draw nothing */ this.noRender = this.blind = this.test && url.has('nr');
  }
  /**
   * The start. Everything that has to be made is a work (core/works.js), played in small pieces behind the first screen (window.__start, see start/start.js), which is there before this code and asks where to go.
   * The first living picture comes as soon as the place one goes to stands. The rest is made while one plays, behind a morning mist that goes back as the islands come (see haze).
   */
  async init() {
    const S = this.first = window.__start || bare(this), W = this.works = new Works({ now: this.robot }), level = levelOf(Q[this.quality]), door = S.door; this.calls = 0; if (!this.robot) W.look = peek;
    this.quarry = this.robot ? null : new Quarry(level, landsOf(level, [...this.near(door), ...door && door !== 'voyage' ? [] : ['tiny']])); /* the other threads begin while the graphics card is being asked for */ if (!this.card()) { this.quarry?.close(); return void S.fail('webgl'); }
    W.add('frame', () => this.frame(), 12); W.add('paint', () => painting(this.renderer, { night: false, keys: BOAT, leaves: false }), 3, ['frame']); W.add('matter', () => this.inTurn(painting(this.renderer, { night: false, few: !!this.clock || /^(voyage|go)$/.test(this.door) })), 3, ['paint']); W.add('dusk', () => this.inTurn(painting(this.renderer, { night: true, keys: [], leaves: false, few: !!this.clock })), 1, ['paint']); W.add('grain', () => this.world.grain(), 1, ['frame']); W.add('heights', () => this.world.heights(), 4, ['grain']); W.add('ways', () => this.ways(), 4, ['heights']);
    for (const k of ORDER) { W.add('relief:' + k, () => this.world.relief(k), 2, ['grain']); W.add('isle:' + k, () => this.isle(k), 6, ['relief:' + k, 'ways']); }
    if (!this.robot) W.add('cove', () => this.cove(), 4, ['ways']); W.add('open', () => this.open(), 6, this.robot ? ['ways'] : ['cove']); W.add('bed', () => this.world.seabed(), 2, ['heights']); W.add('life', () => this.life(), 2, ['ways']); W.add('far', () => this.far(), 1, ['grain']); W.add('whole', () => this.complete(), 3, [...W.all.keys()]);
    if (this.robot) { const k = new URLSearchParams(location.search).get('props'); if (k) W.add('props:' + k, () => this.known(k), 1, ['whole']); await W.empty(); return this.live(); } W.add('light', () => settling(this, this.scene, true), 5, ['frame']); W.add('wings', () => this.inTurn(this.wings()), 2, ['light', 'ways']);
    for (const k of ['sea', 'express', 'guard', ...ORDER, 'plan']) W.add('props:' + k, () => this.inTurn(props(this, k)), 1, ['light', 'ways']); /* what a lesson brings on its stage */
    this.toward(door || (this.progress.seenIntro ? 'go' : 'voyage')); S.on(d => this.toward(d)); return this.arrive(await Promise.race([new Promise(ok => S.on(ok)), W.empty().then(() => null)]));
  }
  /** the islands that the first living picture needs, for each door of the first screen: 'voyage', 'go' (a voyage that goes on), 'express', 'isle:pali', 'defi', 'plan' (the plan of the network) */
  near(door) { const [w, k] = String(door || '').split(':'), last = [...ORDER].reverse().find(q => this.progress.stars[q]); return w === 'plan' ? [PLACE] : w === 'express' ? [this.first.act ? 'forge' : 'phares'] : /* a short version that goes on is at its second or third move */ w === 'isle' && Object.hasOwn(LEVELS, k) ? [k] : w === 'defi' ? [linkOf(location.hash.slice(1), DEFIS)?.id || 'forge'] : [...new Set([this.nextKey(), last || 'forge'])]; }
  /** everything that this picture needs, and nothing else: at sea the boat, the waves and the horizon; in a lesson its island too. The last chapter looks at the whole archipelago */
  needs(door) { const sea = /^(voyage|go)$/.test(door); return door === 'isle:observatoire' ? ['whole'] : ['frame', 'paint', 'light', 'heights', 'ways', ...(sea ? [] : ['matter', ...this.near(door).map(k => 'isle:' + k)]), 'far', 'bed', ...(/^(voyage|express)$/.test(door) ? [] : ['dusk'])]; }
  /** where one will probably go, then where one goes: what this place needs is made before everything else, then what one sees around it. Somebody who reads finds all of it there; for somebody in a hurry it comes out of the mist */
  toward(door) { const N = this.needs(door), W = this.works, S = this.first, L = this.near(door); W.closed = !!S.door; this.door = door; W.only(...N); for (const k of [...L].reverse()) this.quarry?.first(k); W.first(...N, ...(door === 'express' ? [S.act ? 'props:express' : 'props:guard'] : []) /* the first gesture comes soon */, 'wings', 'matter', ...(door === 'express' ? ['isle:phares'] : []), ...(door === 'plan' ? ['props:plan'] : []), ...door === 'voyage' ? ['cove'] : [], ...L.map(k => 'isle:' + k), 'cove', 'open', 'life'); W.tell = () => S.share(W.share(...N)); W.tell(); }
  /** the living picture takes the place of the first screen as soon as it is ready and all that had to be read has been read. door: null when nobody has chosen and nothing is missing any more: the title */
  async arrive(door) {
    const S = this.first, W = this.works, say = () => { if (S.lang && S.lang !== this.lang) this.setLang(S.lang); if (S.sound !== undefined && S.sound !== this.audio.on) { this.audio.setOn(S.sound); this.save(); } }; let then, n, dark; const ready = async () => { do { dark = this.lost; n = this.losses; await settle(this, null, true); while (this.lost) await new Promise(ok => setTimeout(ok, 120)); } while (dark || n !== this.losses); }; /* once more when the graphics card has gone away meanwhile, or was away already */
    const set = async d => { if (d) await W.need(...this.needs(d)); say(); this.resize(); this.waiting = true; then = this.enter(d); this.env.now(); await ready(); if (this.express.on && !S.here(this.express.read)) { this.express.from(3); await ready(); } /* read faster than the world came: everything is told on the first screen, and the scene goes on after that */ if (S.chosen) S.took ??= performance.now() - S.chosen; /* how long the world was awaited, whatever the time one reads: for the letter of somebody who finds it slow */ W.closed = false; W.single = true; W.stir?.(); /* somebody still reads: the rest may begin behind */ if (d && !this.told) { await S.told; if (n !== this.losses) await ready(); } if (this.express.on && S.due < this.express.read) { this.express.from(S.due); await ready(); } /* the reading was cut short, the card had gone for too long: the scene tells the rest */ W.hold(); /* until the living picture is there it has the device for itself */ say(); this.waiting = false; if (this.turned) this.resize(); this.mist = d === 'voyage' ? 0 : undefined; /* what has been made meanwhile needs none. The voyage starts on the clear sea that one has just looked at: its mist rises while the boat turns */ this.run(); await this.pictures(2); say(); /* touched in the last instant */ W.free(); };
    S.told.then(() => { this.told = true; }); await W.need('frame', 'ways'); await letters(); this.listen(); await set(door); while (!door && S.door) await set(door = S.door); // touched at the last moment
    this.pace(); const gone = S.leave({ still: !door }); if (this.mode === 'level') this.hold(); if (door === 'voyage') await gone; then?.(); await gone; this.renewed();
  }
  /** the scene behind a door is set, and time does not pass there before it is seen. Returns what begins then */
  enter(door) {
    const S = this.first, F = this.flight, w = String(door || '').split(':')[0], d = linkOf(location.hash.slice(1), DEFIS); if (S.touched) this.audio.start();
    if (w === 'express') return void this.express.start(S.act, { read: S.due }); /* it goes on from what has been read on the first screen */ if (w === 'defi' && d) return void this.startDefi(d.id, d); if (w === 'isle') return void this.goTo(door.slice(5), true); if (w === 'plan') return void this.tour.start();
    if (w !== 'voyage' && w !== 'go') { this.ui.title(); if (d === false) this.badLink(); return; } const { p, yaw } = this.spawn(); this.dropHash(); this.ui.hideTitle(); if (w === 'voyage') { this.story.pearl({ p, yaw }); return async () => { await this.story.away(); if (this.mode === 'cut') this.depart(); }; }
    F.cine.end(); this.player.place(p, yaw); this.fly(); this.player.first = true; return () => this.sail();
  }
  /** pictures are drawn from now on */
  run() { this.clock = performance.now(); if (this.rolling) return; this.rolling = true; store.fine(); this.renderer.setAnimationLoop(() => this.loop()); }
  /** once n more pictures have been drawn */
  pictures(n) { return new Promise(ok => { (this.drawn ||= []).push({ n, ok }); }); }
  /** the works that are left go on after each picture, one slice at a time */
  pace() { const W = this.works, rest = W.rest; W.only(); if (this.express.on) { this.calls++; W.need(this.express.act > 1 ? 'props:guard' : 'props:express').then(() => { this.calls--; }); } W.rest = () => this.waiting ? rest() : new Promise(ok => { this.after = ok; }); W.tell = () => this.sort(); this.sort(); }
  /** how long they may take after this picture, in milliseconds. In a lesson they wait for the moments when one reads; a challenge has the device for itself */
  spare() { const c = this.ctx; return c?.defi || this.mode === 'play' ? 0 : this.calls ? 14 : this.mode === 'level' ? this.ui.dlg || this.ui.$('#card') || this.ui.$('#chap') || c?.tour && !this.tour.job ? 8 : 0 : 5; }
  /** an island is in front of the camera, or just beside the picture */
  ahead(k) { const c = this.camera, I = this.world.isles[k], v = c.getWorldDirection(this.eye ||= new THREE.Vector3()), x = I.pos.x - c.position.x, z = I.pos.z - c.position.z, a = Math.abs(Math.atan2(v.x * z - v.z * x, v.x * x + v.z * z)); return a < Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) + Math.atan2(I.spec.r, Math.hypot(x, z)) + 0.3; }
  /** the islands come in the order in which the boat will meet them: those that one sees, then the others */
  sort() { const W = this.works, to = this.goal(), p = this.player.pos, far = k => k === to ? 0 : Math.hypot(this.world.isles[k].pos.x - p.x, this.world.isles[k].pos.z - p.z) + (this.ahead(k) ? 0 : 400); if (W.idle) return; const L = ORDER.filter(k => !W.has('isle:' + k)).sort((a, b) => far(a) - far(b)); const X = this.express.on, next = 'props:' + this.nextKey(), A = L.map(k => 'isle:' + k); W.first(...this.wish ? ['matter', this.wish.id] : [], ...X ? [this.express.act > 1 ? 'props:guard' : 'props:express'] : [] /* the gesture is near */, 'wings', 'matter', ...X ? ['isle:phares', 'props:guard'] : [], ...!X && Math.hypot(ISLET_POS.tiny[0] - p.x, ISLET_POS.tiny[1] - p.z) < 120 ? ['cove'] : [], ...L[0] === to ? A.slice(0, 1) : [], 'open', ...X ? [] : ['props:sea', next], ...A, 'dusk'); }
  /** can one land there? The last chapter looks at the whole archipelago, its challenge does not */
  ready(k, defi) { return this.world.isles[k].there && this.works.has('matter') && (k !== 'observatoire' || !!this.whole || !!defi); }
  /** a place that is still behind the mist when one wants to go there: it is made before everything else, and the boat waits for it (see halt). k: an island, or null for the whole archipelago. way: the autopilot was on its way there, a hand at the helm is enough to give up */
  async awaits(k, then, defi, way) {
    this.unwish(); const W = this.works, P = this.player.pos, I = this.world.isles[k || 'observatoire'], id = !k || k === 'observatoire' && !defi ? 'whole' : 'isle:' + k, firm = !way && (!k || !!defi || Math.hypot(I.pos.x - P.x, I.pos.z - P.z) > I.spec.r + 60) /* chosen on a card */, me = this.wish = { id, firm, at: I.pos, hush: this.ui.toast(this.ui.L.haze, 'low', 6e4) };
    this.calls++; if (k) this.quarry?.first(k); W.only('matter', id); await W.need('matter', id); this.calls--; if (!this.wish || this.wish === me) W.only(); while (this.wish === me && this.ui.$('#card')) await this.pictures(2); if (this.wish !== me) return; this.unwish(); if (k ? this.ready(k, defi) : this.whole) return void then();
    this.player.autopilot(null); if (this.mode !== 'fly' && this.mode !== 'level') this.fly(true); this.ui.toast(this.ui.L.tangled); /* this place could not be made (a device without memory): one goes somewhere else */
  }
  /** one goes somewhere else: nobody waits any more */
  unwish() { this.wish?.hush(); this.wish = null; }
  /** what the boat looks at while it waits in the air, or null. The autopilot stops in front of an island that is still being made, and goes on when it is there. act: a hand is at the helm. One that comes there meanwhile does not want to wait */
  halt(act) {
    const P = this.player, w = this.wish; if (w) { w.free ||= !act; if (!act || w.firm || !w.free) return w.at; this.unwish(); P.autopilot(null); return null; }
    const k = P.auto?.key, I = k && this.world.isles[k]; if (!I || act || this.ready(k) || Math.hypot(I.pos.x - P.pos.x, I.pos.z - P.pos.z) > I.spec.r + 36 + P.speed * 0.55 /* the way it needs to stop */) return null; this.awaits(k, () => {}, false, true); return I.pos;
  }
  /** the morning mist stands in front of the nearest place that is still being made, and goes back when it is there. A lesson needs none: the far things melt by themselves */
  haze(dt) {
    if (this.bright || this.robot) return; let d = 1e4; if (!this.whole && this.mode !== 'level') { const c = this.camera.position; if (!this.works.has('matter', 'open')) d = 62; for (const k of ORDER) { const I = this.world.isles[k]; if (!I.there && this.ahead(k)) d = Math.min(d, Math.hypot(c.x - I.pos.x, c.z - I.pos.z) - I.spec.r); } d = Math.max(d, 46); }
    const to = d < 1e4 && this.story.shot !== 2 /* the pearl is shown over a clear sea, where nothing is missing */ ? 1 / d : 0; this.mist = this.mist === undefined ? to : this.mist + (to - this.mist) * (1 - Math.exp(-dt * (to > this.mist ? 2.5 : 0.8))); if (this.whole && this.mist < 3e-4) { this.bright = true; this.mist = 0; } this.env.mist(this.mist && 1 / this.mist);
  }
  /** what has just been made goes to the graphics card a little at a time, and is drawn once where nobody sees it: when it is shown at last, that picture is like any other. A robot has it all with its first picture */
  *send(root) { if (!this.robot) yield* this.inTurn(settling(this, root)); }
  /** a part of a work that is made with the graphics card: it waits for its turn (see only() in core/works.js) */
  *inTurn(g) { yield CARD; const v = yield* g; yield FREE; return v; }
  /** the graphics card. false: this browser has none to give */
  card() {
    const q = Q[this.quality]; let r; try { r = new THREE.WebGLRenderer({ antialias: !q.post, powerPreference: 'high-performance' }); } catch { return false; }
    this.renderer = r; watch(this); r.debug.checkShaderErrors = this.test; /* three questions to the card for each shader, and the page waits for the answers */ document.getElementById('view').append(r.domElement); r.shadowMap.enabled = true; /* the key light decides, so that a better quality chosen later brings the shadows back */ r.shadowMap.type = THREE.PCFShadowMap; r.capabilities.getMaxAnisotropy(); /* a question that is answered at once now, while the card has nothing to do */ r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; return true;
  }
  /** what every picture needs: the light, the sky, the sea, the sound, the screens, the boat, and eight empty places */
  *frame() {
    const r = this.renderer, q = Q[this.quality];
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 2400); this.env = new Env(this.scene); this.env.key.shadow.mapSize.set(q.sh, q.sh); this.env.key.castShadow = q.shadow; this.sky = makeSky(); this.scene.add(this.sky); yield 'places';
    this.world = frameWorld(this.scene, { veg: q.veg }, this.quarry); this.world.whenGrown = () => this.grown(); yield 'sea'; this.sea = new Sea(r, this.env); this.sea.before = c => this.world.forest.face(c, this.env); this.world.whenDeep = bed => this.sea.land(bed); this.sea.enabled = q.refl > 0; this.sea.scale = q.refl || 0.3; this.scene.add(this.sea.mesh); yield 'sound';
    this.fx = new FX(this.scene); this.audio = new AudioKit(); this.audio.on = store.get().sound !== false; yield 'lens'; this.post = new Post(r, this.scene, this.camera); this.post.on = q.post; this.rig = new Rig(this); yield 'screens'; this.ui = new Interface(this); this.express = new Express(this); this.tour = new Tour(this); this.input = new Input(r.domElement, this); yield 'boat';
    this.player = yield* Player.make(this.scene, this.fx); yield 'ambient'; this.ambient = new Ambient(this); this.lamps = new Lamps(this.scene); this.grown();
  }
  /** what has to know how high the ground is: the road of light, the flight and its games, the story */
  *ways() {
    this.chain = new LightChain(this.scene); yield 'drops'; this.shardList = CX['SHARDS'] || []; this.ambient.setShards(this.shardList, this.progress.shards); this.ray = new Ray(this.scene); yield 'story'; this.story = new Story(this); const W = yield WONDERS; yield 'flight'; yield* new Flight(this).rigging(W); this.modes.regatta = this.flight.race; Object.assign(this.modes, defiModes(this)); yield 'end';
    this.ui.applySettings(); /* the flight follows the settings from now on */ this.env.target = this.titleLight(); this.env.apply(this.env.target); this.relink(true); this.player.setFlags(ORDER.map(k => this.progress.stars[k]), true); this.refreshMarks(); this.ui.refresh(); guard(this, store); if (!this.robot) yield* calling(this, this.door === 'voyage' ? this.sky : this.scene); /* a new voyage begins close to the pearl: nothing else of all this shows there */
  }
  /** ?props=forge: a robot looks for what is not ready in this lesson. It has what a player has by then: the whole world is known to the card, and the spare things of the lesson are made */
  *known(k) { yield* this.wings(); yield* settling(this, this.world.group); yield* props(this, k); }
  /** what is there but does not show yet: the passes of the lens that the first picture has not used, the spray, the pages of the story */
  *wings() { yield* lenses(this); for (const o of [...this.scene.children]) if (o !== this.world.group) yield* settling(this, o); }
  *far() { const m = yield* this.world.distance(); m.visible = false; yield* this.send(m); m.visible = true; }
  /** what stands in the open sea, and before it the small islet that the first flight passes over */
  *open() { this.world.sea.visible = this.robot; yield* this.world.open(); yield* this.landing(this.world.sea); }
  *cove() { yield* this.world.cove(); yield* this.landing(this.world.skerry); }
  /** a place of the open sea is ready: the sea learns where its shores are, and both show at once */
  *landing(g) { if (!this.robot) { yield* this.send(g); yield* this.send(this.world.forest.group); (yield* this.world.seabed(true))(); } g.visible = true; }
  /** the birds, the fish, the lamps: nobody misses them in the first picture, and all of them would be drawn there */
  *life() { yield* this.inTurn(this.world.life()); yield* this.send(this.world.group); }
  /** an island with everything that stands on it; nobody sees it before it is ready. Its monument comes with its lamp: lit when the chapter has been played */
  *isle(k) {
    const I = this.world.isles[k], L = LEVELS[k]; I.group.visible = this.robot; yield* this.world.furnish(k); yield 'monument'; try { const made = L.landmark?.(I, this), lm = (typeof made?.next === 'function' ? yield* made : made) || {}; I.landmark = lm; if (lm.group) { I.stage.add(lm.group); this.world.far.watch(lm.group, { x: I.pos.x, z: I.pos.z, r: 16 }); } lm.setLit?.(this.progress.stars[k] ? 1 : 0); } catch (e) { console.error('landmark', k, e); I.landmark = {}; }
    yield* this.send(I.group); yield* this.send(this.world.forest.group); I.group.visible = I.there = true; if (!this.robot) this.grown();
  }
  /** something new stands: what is too small to be seen in the water is looked for again */
  grown() { const L = this.noMirror ||= []; L.length = 0; L.push(this.fx.pts); if (this.ambient) L.push(this.ambient.sg); this.world.group.traverse(o => { if (o.userData.veg === 'tuft') L.push(o); }); this.player?.solids?.more?.(); }
  /** nothing is missing any more: the shores and the life of all that stands, then the mist goes away */
  *complete() { yield* this.ambient.growing(); if (!this.robot) { yield* this.world.seabed(); yield* this.world.life(); yield* this.send(this.world.group); } this.grown(); this.quarry?.close(); this.whole = true; }
  /** the size of the page, its visibility, the first gestures, the address */
  listen() {
    addEventListener('resize', () => this.resize()); this.resize(); addEventListener('visibilitychange', () => { if (document.hidden) this.audio.sleep(); else { this.audio.wake(); if (this.clock) this.clock = performance.now(); /* not before the first picture: a clock means that pictures are drawn */ this._ad = null; } }); for (const n of ['pointerdown', 'click', 'keydown']) addEventListener(n, () => { if (this.audio.ctx || this.mode !== 'title') this.audio.start(); }, true); // browsers only allow sound after a gesture
    addEventListener('popstate', e => this.backed(e)); addEventListener('hashchange', () => { if (performance.now() - (this.back ?? -1e4) < 500) return void this.dropHash(); /* the way back, not a new address */ const k = location.hash.slice(1), d = linkOf(k, DEFIS); if (k === 'express') { if (!this.express.on) this.express.start(); } else if (k === 'plan') { if (!this.ctx?.tour) this.tour.start(); } else if (d) { this.ui.closeCard(true); this.startDefi(d.id, d); } else if (d === false) this.badLink(); else if (Object.hasOwn(LEVELS, k) && (this.level?.id !== k || this.ctx?.defi || this.ctx?.xp)) { this.ui.closeCard(true); this.ui.hideTitle(); this.goTo(k, true); } });
  }
  /** a robot has the whole world at once, and no first screen */
  async live() {
    this.listen(); if (!this.straight(location.hash)) this.ui.title(); await letters(); this.env.update(0, this.player.pos); this.resize(); await settle(this); this.run(); this.first.leave();
    this.renewed();
  }
  /** when the page is replaced by a newer version while someone plays, the voyage resumes where it was */
  renewed() { const hot = window.claude?.hot, resume = d => { try { if (d?.stars && !this.express.on || this.robot) this.resume(d || {}); } catch (e) { console.error(e); } }; hot?.snapshot?.(() => this.snapshot()); if (hot?.ready) hot.ready(resume); else resume(hot?.data); }
  /** an address that leads straight to an island, a challenge, the two-minute version or the plan of the network: { isle }, { defi }, { express } or { plan }. A game opened inside another page never shows the title */
  straight(hash) { const h = String(hash || '').slice(1) || (short() ? 'express' : ''), d = linkOf(h, DEFIS); return h === 'express' ? { express: true } : h === 'plan' ? { plan: true } : d ? { defi: d } : Object.hasOwn(LEVELS, h) ? { isle: h } : this.embed ? { isle: this.nextKey() } : null; }
  /** somebody was invited to a challenge, but the link was cut on its way: the field for the codes says so */
  badLink() { const c = this.ui.challenges(), f = c?.querySelector('.code'), i = f?.querySelector('input'); if (!i) return; i.value = location.hash.replace(/^.*?defi=/i, '').slice(0, 60); f.requestSubmit?.(); }
  /** shaders made ready before they are needed, see core/guard.js */
  warm() { warm(this); }
  /** another tab of the game has saved something */
  news(kind) { news(this, kind, store); }
  snapshot() { const p = this.player.pos; return { ...this.progress, lang: this.lang, quality: this.quality, sound: this.audio.on, mode: this.express.on || this.ctx?.tour ? 'title' : this.mode, level: this.level?.id || null, at: [p.x, p.y, p.z, this.player.yaw] }; }
  resume(d) {
    if (d.stars) { for (const k of ORDER) if (d.stars[k]) this.progress.stars[k] = Math.max(d.stars[k], this.progress.stars[k] || 0); this.progress.shards = [...new Set([...this.progress.shards, ...(d.shards || [])])]; this.progress.seenIntro ||= !!d.seenIntro; this.flight.prog.merge(d.v2); this.flight.apply(); this.flight.dress(); if (UI[d.lang] && d.lang !== this.lang) this.setLang(d.lang); this.audio.on = d.sound !== false; this.save(); this.syncWorld(); }
    const q = this.straight(location.hash); if (q?.express) return void this.express.start(); if (q?.plan) return void this.tour.start(); if (q?.defi) return void this.startDefi(q.defi.id, q.defi); const k = q ? q.isle : LEVELS[d.level] && d.mode === 'level' ? d.level : null; if (k) { this.ui.hideTitle(); this.goTo(k, true); }
    else if (d.mode === 'fly' && Array.isArray(d.at)) { this.ui.hideTitle(); this.player.place(new THREE.Vector3(d.at[0], d.at[1], d.at[2]), d.at[3]); this.fly(); }
    else if (!q && linkOf(location.hash, DEFIS) === false) this.badLink();
  }
  /** lights, links, pennants and shards follow the saved progress */
  syncWorld() { for (const k of ORDER) this.world.isles[k].landmark.setLit?.(this.progress.stars[k] ? 1 : 0); this.chain.clear(); this.relink(true); this.player.setFlags(ORDER.map(k => this.progress.stars[k]), true); this.ambient.setShards(this.shardList, this.progress.shards); this.env.target = this.nightFor(); this.refreshMarks(); }
  /** the pixel ratio of the moment: that of the level, and more when the device has room (sharp: 0..1, see adapt) */
  ratio(w, h) { const q = Q[this.quality], f = this.test ? 0 : this.sharp || 0, d = devicePixelRatio || 1, low = Math.min(d, q.pr); return Math.max(low, Math.min(d * (1 + f * (q.over - 1)), q.pr + f * (q.prMax - q.pr), Math.sqrt(q.mpx * 1e6 / (w * h)))) * (this.squeeze || 1); }
  resize() { if (this.waiting || this.unready) return void (this.turned = true); /* the picture waits for its shaders, see change() in core/guard.js: whoever ends the wait does it then */ this.turned = false; const w = innerWidth, h = innerHeight, pr = this.ratio(w, h); this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.post.resize(w, h, pr); this.sea.resize(w * pr, h * pr); this.fx.mat.uniforms.uS.value = h * pr * 0.95; if (this.sky.userData.stars?.material.uniforms?.uPR) this.sky.userData.stars.material.uniforms.uPR.value = pr; this.ui.measure(); this.rig.refit(); }
  setQuality(k, manual = false) { const other = k !== this.quality; if (other) { this.sharp = 0; this.sharpTop = 1; } this.quality = k; if (manual) this.manual = true; this.squeeze = 1; this._ad = null; const q = Q[k], sh = this.env.key.shadow; this.post.on = q.post; this.sea.enabled = q.refl > 0; this.sea.scale = q.refl || 0.3; this.env.key.castShadow = q.shadow; if (sh.mapSize.x !== q.sh) { if (sh.map) { sh.map.depthTexture?.dispose(); sh.map.dispose(); sh.map = null; } sh.mapSize.set(q.sh, q.sh); } this.flight?.density(); this.save(); if (other) change(this, () => this.resize()); else this.resize(); }
  save() { const r = store.put(this.progress, { lang: this.lang, quality: this.manual ? this.quality : undefined, manual: this.manual || undefined, sharp: this.dropped || !this.measured ? undefined : this.sharp /* what a lighter level can afford says nothing about the next start */, sound: this.audio?.on }); if (r) this.news(r); }
  setLang(l) { this.lang = l; document.documentElement.lang = l; document.title = UI[l].title; this.save(); this.refreshMarks(); this.ui.refresh(); this.ui.sideRefresh?.(); this.ui.shed(); this.flight?.words(); if (this.mode === 'level') this.restartHint(); else if (this.mode === 'fly') this.flyUI(); else if (this.mode === 'cut') this._line?.(); if (this.ui.$('#title')) this.ui.title(); }
  /** changing the language inside a level restarts it: every line is then in the right language */
  restartHint() { const k = this.level.id, c = this.ctx; this.endLevel(false); if (c?.xp) this.express.enter(); else if (c?.tour) this.tour.enter(); else if (c?.defi) this.startDefi(k, { seed: c.seed, rival: c.rival, daily: c.daily, given: c.given }); else this.startLevel(k); }
  toggleSound() { this.audio.start(); this.audio.setOn(!this.audio.on); if (this.audio.on) this.audio.play('good'); this.save(); this.ui.refresh(); }
  resetProgress() { this.express.off(); if (this.mode === 'level') this.endLevel(false); this.ui.hush(); this.ui.shed(); this.ui.actions(null); this.ui.side(null); this.ui.$('#flyhelp').hidden = true; this.stopMode(true); this.flight.panel.closeYard(); this.flight.leave(); this.player.autopilot(null); this.progress = { stars: {}, seenIntro: false, shards: [], born: Date.now() }; this.flight.prog.wipe(); this.flight.apply(); this.flight.dress(); this.save(); this.dropHash(); this.syncWorld(); this.begin(); }
  /** a sandboxed frame refuses to change the address: never let that stop the game */
  dropHash() { goHome(); if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandbox */ } }
  // ---------- the back button of the browser or of the phone ----------
  /** an island adds one step to the history: going back opens the pause card instead of throwing a chapter away. Inside somebody's page, the back button stays theirs */
  hold() { if (this.held || this.embed || this.first?.leaving === false) return; /* while the first screen is there, going back leaves the page */ try { history.replaceState({ under: 1 }, ''); history.pushState({ isle: 1 }, ''); this.held = true; } catch { /* sandbox */ } }
  backed(e) {
    if (!this.held || !e.state?.under) return; /* a new address was typed */ this.held = false; this.back = performance.now(); const c = this.ui.$('#card'), x = c?.querySelector('[data-close]'); if (x) return x.click(); if (c) return void (this.mode === 'level' && this.hold()); // a question waits for its answer
    if (this.flight.panel.yard) this.flight.panel.closeYard(); else if (this.ctx?.tour) this.tour.quit(); /* nothing is lost there */ else if (['level', 'fly', 'play'].includes(this.mode)) this.ui.pause();
  }
  // ---------- progression ----------
  nextKey() { return ORDER.find(k => !this.progress.stars[k]) || 'observatoire'; }
  allDone() { return ORDER.every(k => this.progress.stars[k]); }
  doneCount() { return ORDER.filter(k => this.progress.stars[k]).length; }
  /** the title shows the best light of the voyage: a deep sunset, then the night that was earned */
  titleLight() { return Math.max(0.26, this.nightFor()); }
  /** the light of a chapter, or the one of the next island when none is named; when everything is lit, the night of the comet stays */
  nightFor(k) { return HOUR[k || this.nextKey()]; }
  relink(instant) { this.chain.show(ORDER.map(k => !!this.progress.stars[k]), instant); }
  /** the one place to go to: the island that waits for the parcel on board, else the next chapter, else nowhere */
  goal() { return this.flight?.mail.load?.to || (this.allDone() ? null : this.nextKey()); }
  /** one name on the horizon, the place to go to. The other islands say theirs when the boat comes near */
  refreshMarks() { const to = this.goal(), L = this.hail && this.hail !== to && !this.flight?.green ? [to, this.hail] : [to]; this.ui.setMarks(this.game ? [] : L.filter(Boolean).map(k => ({ key: k, pos: this.world.isles[k].pos.clone().add(new THREE.Vector3(0, k === 'observatoire' ? 26 : 17, 0)), name: LEVELS[k].text[this.lang]._name, cls: k === to ? 'next' : this.progress.stars[k] ? 'ok' : '', on: () => this.goTo(k) }))); this.to = to; }
  /** which island is near enough to say its name */
  hailing() { const p = this.player.pos; let b = null, m = 1e9; for (const k of ORDER) { const I = this.world.isles[k], d = Math.hypot(I.pos.x - p.x, I.pos.z - p.z) - I.spec.r; if (d < (k === this.hail ? 66 : 54) && d < m) { m = d; b = k; } } if (b === this.hail && this.to === this.goal()) return; this.hail = b; this.refreshMarks(); }
  /** where the voyage starts again: in front of the last island relit */
  spawn() { const last = [...ORDER].reverse().find(k => this.progress.stars[k]); if (!last) return { p: new THREE.Vector3(108, 14, 176), yaw: 2.72 }; return this.offshore(this.world.isles[last]); }
  /** a safe place in the air in front of an island, looking at the next one */
  offshore(I) { const nx = this.world.isles[this.nextKey()].pos, f = I.spec.face * Math.PI / 180, p = I.pos.clone().add(new THREE.Vector3(Math.cos(f), 0, Math.sin(f)).multiplyScalar(I.spec.r)); p.y = Math.max(13, I.pos.y + 6); return { p, yaw: Math.atan2(nx.x - p.x, nx.z - p.z) }; }
  async begin() {
    this.unwish(); const { p, yaw } = this.spawn(), F = this.flight, soft = this.mode === 'title' && !this.reduced && !this.test; this.dropHash(); this.audio.start(); this.audio.play('dock'); this.ui.hideTitle(); if (!this.progress.seenIntro) return this.intro(p, yaw); if (soft) { F.cine.sh = null; F.cine.swing(); this.fly(true); this.player.first = true; this.player.home = null; return this.sail(undefined, 30); /* the boat goes on from where it is, the camera takes its place behind it */ } if (this.mode === 'title') F.cine.end(); this.fly(true); this.player.first = true; if (await F.cine.dash(p, yaw)) this.sail();
  }
  /** three sentences, three pictures (flight_story.js), then the boat leaves for the first island */
  async intro(p, yaw) { await this.story.tell({ p, yaw }); if (this.mode === 'cut') this.depart(); }
  /** the story has been told: the boat leaves */
  depart() { this.progress.seenIntro = true; this.save(); this.player.first = true; this.fly(true); this.sail(); }
  /** the player takes the helm. soft: the camera is already behind the boat */
  fly(soft) { this.express.off(); this.mode = 'fly'; document.body.dataset.mode = 'fly'; this.audio.setMood(2); this.level = null; this.ctx = null; this.input.items = []; if (!soft) { this.player.first = true; if (!this.flight.cine.blend) this.camera.clearViewOffset(); } this.env.setShadowSpan(120); this.env.target = this.nightFor(); this.refreshMarks(); this.ui.refresh(); this.flight.begin(); this.flyUI(); if (this.allDone() && this.ambient.shards.length && !(this.admire > 0)) this.ui.toast(this.ui.L.leftShards.replace('{n}', this.ambient.shards.length)); }
  flyUI() { const nx = this.nextKey(); this.ui.side([{ id: 'auto', label: '', on: () => { if (this.allDone() && !this.player.auto) this.ui.share(); else this.goTo(this.player.auto?.key || nx); } }, ...(this.flight.green ? [] : [{ id: 'log', label: this.flight.t('log'), on: () => { this.audio.play('page'); this.flight.panel.log(); } }])]); this._chip = null; this.autoChip(); this.landed = null; this.ui.actions(null); }
  /** the chip offers the autopilot, then says where it is heading */
  autoChip() { const a = this.player.auto?.key ? this.player.auto : null, k = a?.key || this.nextKey(), s = (a ? '1' : '0') + k; if (s === this._chip) return; const b = this.ui.$('[data-side=auto]'); if (!b) return; this._chip = s; b.classList.toggle('on', !!a); b.textContent = !a && this.allDone() ? this.ui.L.result : `${a ? this.ui.L.heading : this.ui.L.autopilot}${this.ui.colon}${this.ui.the(k)}`; }
  /**
   * The voyage goes on by itself: the boat leaves for the next island, calmly. A thumb on the helm is enough to take it. When a new act begins, its name is written in the sky
   * and the boat takes the time that the reading asks for. left: seconds still needed to read what is already there; top: the highest speed
   */
  sail(left, top = 22) {
    if (this.mode !== 'fly' || this.game || this.allDone() || this.flight.mail.load) return; left ??= this.story.act(this.nextKey()); const k = this.nextKey(), I = this.world.isles[k], P = this.player, d = Math.hypot(I.pos.x - P.pos.x, I.pos.z - P.pos.z) - 15; this.landed = null; this.ui.actions(null); P.autopilot(I.pos, () => this.startLevel(k), { speed: clamp(d / Math.max(left, 5.5), 11, top) }); P.auto.key = k; this.autoChip();
  }
  /** autopilot (or direct jump) to an island, then land */
  goTo(k, instant) {
    this.unwish(); this.audio.start(); this.ui.hideTitle(); this.story.hush(); this.stopMode(true); this.flight.panel.closeYard(); const F = this.flight, was = this.mode; if (was === 'level') { F.cine.from(1.8); this.endLevel(false); } this.ui.hush(); this.progress.seenIntro = true; const I = this.world.isles[k]; if (instant || this.reduced && (was === 'title' || was === 'cut')) { F.cine.end(); this.startLevel(k); return; }
    if (was === 'title' || was === 'cut') { F.cine.sh = null; F.cine.swing(2.2); this.fly(true); this.player.first = true; const { p } = this.offshore(I); p.addScaledVector(p.clone().sub(I.pos).setY(0).normalize(), 14); F.cine.dash(p, Math.atan2(I.pos.x - p.x, I.pos.z - p.z), { look: I.pos }).then(ok => { if (ok && this.mode === 'fly') this.startLevel(k); }); return; }
    if (this.mode !== 'fly') this.fly(); F.cine.stop(); this.landed = null; this.ui.actions(null); this.player.autopilot(I.pos, () => this.startLevel(k)); this.player.auto.key = k; this.audio.play('tap'); this.autoChip();
  }
  // ---------- other games ----------
  startMode(id, opts = {}) {
    const m = this.modes[id]; if (!m) return false; this.unwish(); this.audio.start(); this.ui.hideTitle(); this.stopMode(true); this.flight.panel.closeYard(); if (this.mode === 'level') this.endLevel(false); if (this.mode !== 'fly') this.fly(); this.landed = null; this.player.autopilot(null); this.ui.actions(null); if (!this.whole) return this.awaits(null, () => this.startMode(id, opts)), true; /* it goes everywhere */ this.ui.setMarks([]); this.flight.guide.help(null); this.game = { id, m }; if (m.own) { this.flight.leave(); this.flight.cine.end(); this.ui.side(null); this.audio.wind(0); this.mode = 'play'; document.body.dataset.mode = 'play'; } m.start(this, opts); return true;
  }
  /** ends the current game and gives the boat back; quiet: something else starts at once */
  stopMode(quiet) { const g = this.game; if (!g) return; this.game = null; g.m.stop(); if (g.m.own) { this.camera.clearViewOffset(); this.fly(); } else if (!quiet && this.mode === 'fly') { this.refreshMarks(); this.flyUI(); } }
  // ---------- challenges ----------
  /** a replayable game of skill on an island. opts: { seed, rival (score to beat), daily } */
  startDefi(id, opts = {}) {
    const D = DEFIS[id]; if (!D) return false; this.audio.start(); this.ui.hideTitle(); this.ui.hush(); this.stopMode(true); this.flight.panel.closeYard(); this.flight.cine.end(); if (this.mode === 'level') this.endLevel(false); this.startLevel(id, { defi: D, opts }); return true;
  }
  /** the challenge of the day: the same draw for everybody */
  startDaily() { const d = dailyDefi(ORDER.filter(k => DEFIS[k])); return this.startDefi(d.id, d); }
  /** what a card has offered: 'go:isle:pali', 'go:defi:forge', 'go:race:tour' or 'go:daily' */
  follow(s) { const [, k, id] = s.split(':'); if (k === 'daily') this.startDaily(); else if (k === 'defi') this.startDefi(id); else if (k === 'race') this.startMode('regatta', { id }); else this.goTo(id); }
  /** the page that holds the game in a frame learns that something is finished, and nothing else */
  tell(id, { stars = null, medal = null, points = null, time = null } = {}) { if (this.embed && window.parent !== window) try { window.parent.postMessage({ source: 'archipel-syscoin', type: 'done', id, stars, medal, points, time }, '*'); } catch { /* the page has gone */ } }
  /** in a frame there is no sea to go back to: the boat sails behind a small card */
  harbor(id) { this.moor(); if (id === 'express') this.ui.xpHarbor(); else this.ui.harbor(id); }
  /** somebody who came for one challenge has not met the archipelago yet: here is its front door */
  home() { this.moor(); this.ui.show('top', false); this.ui.title(); }
  moor() { this.unwish(); this.express.off(true); this.mode = 'title'; document.body.dataset.mode = 'title'; this.level = null; this.ctx = null; this.input.items = []; this.flight.cine.end(); this.env.setShadowSpan(120); this.env.target = this.titleLight(); this.ui.setMarks([]); this.ui.actions(null); this.ui.side(null); this.ui.refresh(); }
  pause() { if (['fly', 'play', 'level', 'cut'].includes(this.mode) && (this.mode !== 'cut' || !this.express.on || this.express.shot)) this.ui.pause(); }
  // ---------- levels ----------
  async startLevel(k, o = {}) {
    if (!this.ready(k, o.defi)) { if (this.mode === 'level') { this.level = null; this.mode = 'cut'; document.body.dataset.mode = 'cut'; this.gaze = k; this.ui.blink(); /* out of a lesson that is over: behind the boat, which looks at the next place */ } return this.awaits(k, () => this.startLevel(k, o), o.defi); } this.unwish(); const { defi = null, opts, xp = null, tour = null } = o, guest = xp || tour; /* the short version and the plan of the network borrow an island */
    const L = defi ? { ...LEVELS[k], defi, text: { fr: { ...LEVELS[k].text.fr, ...defi.text.fr }, en: { ...LEVELS[k].text.en, ...defi.text.en } } } : guest ? guest.level(k) : LEVELS[k], I = this.world.isles[k], F = this.flight; if (!xp) this.express.off(!!defi); F.cine.end(); F.leave(); if (!defi && !guest && !F.prog.v.lands) { F.prog.v.lands = 1; F.prog.save(); } this.post.look?.(k); this.ui.shed(); this.ui.setMarks([]); this.ui.actions(null); this.player.autopilot(null); this.hold(); this.rest(k !== 'observatoire' || !!defi); this.mode = 'level'; document.body.dataset.mode = 'level'; this.audio.setMood(0); this.level = L; const c = this.ctx = defi ? new Arena(this, I, L, defi, opts) : new Ctx(this, I, L); c.xp = xp; c.tour = tour; document.body.classList.toggle('defi', !!defi); document.body.classList.toggle('xp', !!xp); document.body.classList.toggle('plan', !!tour); this.env.target = L.hour ?? this.nightFor(k); this.env.setShadowSpan(L.shadow || 26); if (!this.waiting || this.first?.gone) this.audio.play('dock'); /* nobody lands while the first screen is still there */ this.audio.wind(0); this.ui.refresh(); /* the question of the island waits for the player (a test does not) */ const ashore = !defi && !guest && this.ui.chapter(ORDER.indexOf(k) + 1, L.text[this.lang], { wait: !this.test });
    I.stage.updateWorldMatrix(true, false); const far = this.camera.position.distanceTo(I.pos) > 75; if (far) { this.camera.position.copy(I.stage.localToWorld(new THREE.Vector3(-20, 17, 46))); this.camera.lookAt(I.stage.localToWorld(new THREE.Vector3(0, 4, 0))); this.player.pos.copy(I.stage.localToWorld(new THREE.Vector3(26, 12, 40))); this.player.yaw = I.stage.rotation.y + 2.6; this.player.rib.forEach(r => r.clear()); this.ui.blink(); } this.rig.pos.copy(I.stage.worldToLocal(this.camera.position.clone())); const f = new THREE.Vector3(); this.camera.getWorldDirection(f); this.rig.look.copy(I.stage.worldToLocal(this.camera.position.clone().addScaledVector(f, 20))); this.rig.fitK = 1; this.rig.framed = null; this.rig.fov = this.camera.fov / this.rig.fit().lens; { const { back } = this.rig.fit(); this.rig.pos.sub(this.rig.look).multiplyScalar(1 / back).add(this.rig.look); }
    // the skiff comes alongside, beside the plaza
    const land = F.cine.land(I, this.quay(k), I.stage.rotation.y + 0.6, () => { if (L.hideSkiff) this.player.g.visible = false; }); c.on(dt => land(dt, this.time)); const show = !this.test && !this.reduced; this.ui.side([...(defi || guest ? [] : [{ id: 'hint', label: this.ui.L.hint, on: () => this.useHint() }]), { id: 'quit', label: xp ? this.ui.X.quit : tour ? this.ui.P.leave : defi ? this.ui.L.quitDefi : this.ui.L.quit, on: () => this.ui.pause() }]);
    try { if (defi) { const r = await runDefi(this, c); if (c.dead) return; this.endLevel(false); if (r === 'again') this.startDefi(k, { seed: c.given ? c.seed : undefined, rival: c.rival, daily: c.daily }); else if (r === 'isle') this.startLevel(k); else if (r?.startsWith?.('go:')) { if (r === 'go:isle:' + k) this.startLevel(k); else this.follow(r); } else if (r === 'list') { this.leave(I); this.ui.challenges(); } else this.leave(I); return; } if (guest) return await guest.play(c); if (!this.test) await F.cine.dock(c, I, show ? land.dur : 0.01); if (ashore && !this.test) { this.warm(); await c._p(ok => ashore.then(ok)); } const r = await L.play(c); const stars = c.mistakes <= 1 ? 3 : c.mistakes <= 4 ? 2 : 1; await this.outro(c, L, stars, r); }
    catch (e) { if (e !== ABORT) { console.error(e); window.__lastError = String(e?.stack || e); if (!c.dead) { this.endLevel(false); this.leave(I); } } }
  }
  /** the way out of an island, once the player has said yes on the pause card */
  quitLevel() { if (this.ctx?.tour) return this.tour.quit(); const I = this.level ? this.world.isles[this.level.id] : this.express.shot && this.world.isles.phares; if (!I) return; this.endLevel(false); this.leave(I); }
  /** the chain of light between the islands belongs to the voyage: it leaves the chapters and the challenges alone */
  rest(v) { const c = this.chain; if (!c.rest) c.g.visible = !v; /* else the chain follows the game mode by itself */ }
  /** where the skiff is moored on an island */
  quay(k) { const I = this.world.isles[k]; I.stage.updateWorldMatrix(true, false); const own = LEVELS[k].dock, w = I.stage.localToWorld(new THREE.Vector3(...(own || [I.spec.plaza * 0.82, 1.2, I.spec.plaza * 0.72]))); return own ? w : this.flight.cine.moor(I, w); }
  async outro(c, L, stars, r = {}) {
    const k = L.id, T = L.text[this.lang], I = this.world.isles[k]; c.hush(); c.celebrate?.(); c.objective(null); this.ui.side(null); this.audio.play('star'); I.landmark.setLit?.(1); this.fx.burst(I.stage.localToWorld(new THREE.Vector3(0, 5, 0)), PAL.lamp, 90, { speed: 11, life: 1.8, grav: -2 });
    const first = !this.progress.stars[k]; this.progress.stars[k] = Math.max(stars, this.progress.stars[k] || 0); this.save(); this.tell(k, { stars }); /* kept even if the page is closed on the last card */
    const act = r.noRecap ? null : await c._p(ok => this.ui.recap({ title: T._answer || T._done, path: r?.path ?? L.path, points: T._points, next: !this.embed && T._plan /* the plan is offered right under this sentence */ || T._next, short: k === 'observatoire' && !this.embed, where: L.where.map(([s, key]) => [s, T[key]]), stars }, ok));
    this.player.setFlags(ORDER.map(q => this.progress.stars[q])); this.endLevel(true); if (this.embed) { this.relink(true); return act === 'defi' ? void this.startDefi(k) : this.harbor(k); } if (act === 'defi' || act === 'plan') { this.flight.relit(first, stars); this.owed = k === 'observatoire'; this.relink(true); if (location.hash.slice(1) === k) this.dropHash(); return void (act === 'plan' ? this.tour.start() : this.startDefi(k)); } if (k === 'observatoire') this.admire = 11; this.leave(I, first && !this.allDone()); this.flight.relit(first, stars); this.ambient.party(I.pos, k === 'observatoire' ? 16 : 9); if (k === 'observatoire') this.finale(); setTimeout(() => this.relink(false), 700); if (location.hash.slice(1) === k) this.dropHash();
  }
  /** the end of the voyage: fireworks first, then the postcard */
  finale() { this.owed = false; this.admire = 11; this.story.end(); setTimeout(() => { if (this.mode === 'fly' && !this.ui.$('#card')) this.ui.share(); }, this.test ? 0 : 7200); }
  endLevel() { this.rest(false); this.ui.shed(); const c = this.ctx; this.ctx = null; c?.abort(); document.body.classList.remove('defi', 'xp', 'plan'); for (const f of ['timer', 'score']) this.ui[f]?.(null); this.rig.space = null; this.rig.follow = null; this.rig.framed = null; this.rig.fitK = 1; this.rig.busy = false; this.flight.cine.keep(); this.camera.clearViewOffset(); this.player.g.visible = true; this.ui.side(null); }
  /** take-off: the camera follows from the plaza, the boat turns to the next island. on: the story goes on, so the boat goes there by itself */
  leave(I, on) { const x = this.express.on; this.express.off(true); if (this.embed) return this.harbor(x ? 'express' : I.key); if (x || location.hash) this.dropHash(); /* a page that is reloaded does not go back to what one has just left */ if (!this.progress.seenIntro && !this.doneCount()) return this.home(); if (this.owed) this.finale(); const { p, yaw } = this.offshore(I); const T = on ? this.story.act(this.nextKey()) : 0, t0 = this.time; this.flight.cine.takeoff(I, this.quay(I.key), I.stage.rotation.y + 0.6, p, yaw, () => { if (on) this.sail(T - (this.time - t0)); }); this.player.first = true; this.fly(true); }
  // ---------- hints ----------
  hintPoint(h) { const v = new THREE.Vector3(), o = h.tap?.obj || h.drag?.obj || h.hold?.obj; if (h.dom) { const e = document.querySelector(h.dom); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } if (o) { o.getWorldPosition(v); const c = (h.tap || h.drag || h.hold).center; if (c) v.add(c); } else if (h.point) { v.set(...h.point); this.ctx.stage.localToWorld(v); } else return null; v.project(this.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; }
  getHint() { let h = this.ctx?.hint; if (typeof h === 'function') h = h(); return h || null; }
  useHint() {
    const h = this.getHint(), now = performance.now(); if (!h || h.wait && !h.do) { if (this.ui.dlg && !this.ui.$('#dlg')?.classList.contains('wait')) this.ui.toast(this.lang === 'fr' ? 'Lis la bulle, puis touche la **flèche bleue**.' : 'Read the bubble, then press the **blue arrow**.'); else this.ui.toast(this.lang === 'fr' ? 'Observe un instant.' : 'Watch for a moment.'); return; }
    if (h.text) this.ui.toast(this.ctx.t(h.text)); const p = this.hintPoint(h); if (p) this.ui.focusAt(p.x, p.y); const same = this._h && now - this._h < 9000; this._h = now; const b = this.ui.$('[data-side=hint]'); if (!same) { if (b) { b.textContent = this.ui.L.hintDo; clearTimeout(this._hb); this._hb = setTimeout(() => { if (b.isConnected) b.textContent = this.ui.L.hint; }, 9000); } return; }
    this._h = 0; if (b) b.textContent = this.ui.L.hint; this.ui.focusAt(null); this.doHint(h);
  }
  /** performs the hinted action: accessibility and "never stuck" guarantee */
  doHint(h) { if (h.do) return h.do(); if (h.dom) return document.querySelector(h.dom)?.click(); if (h.tap) return h.tap.onTap?.(this.input); if (h.drag) { const d = h.drag, o = d.obj, T = h.to; const a = o.position.clone(), b = o.parent.worldToLocal(T.obj.getWorldPosition(new THREE.Vector3())); d.enabled = false; d.onDown?.(this.input); d.dragging = false; this.ctx.tween(0.6, k => o.position.lerpVectors(a, b, k)).then(() => { d.enabled = true; if (!d.finish(T)) { /* refused: it flies back */ } }, () => {}); return; } if (h.hold) { h.hold.onDown?.(this.input); setTimeout(() => h.hold.onUp?.(this.input), h.ms || 900); } }
  // ---------- input & loop ----------
  onKey(key, e) {
    if (key === 'Escape') { if (this.ui.popEl) return this.ui.popover(null); const c = this.ui.$('#card :is([data-close],[data-back],[data-esc])'); if (c) return c.click(); if (this.flight.panel.yard) return this.flight.panel.closeYard(); if (!this.ui.$('#card')) this.pause(); return; }
    if (e.target.tagName === 'BUTTON') return; if (this.ctx?.onKey?.(key)) return; if (key === 'Enter' || (key === ' ' && this.mode !== 'fly')) { const q = !this.ui.$('#card') && this.ui.$('#chap .btn'); if (q) return q.click(); const d = this.ui.$('#dlg'); if (d && !d.classList.contains('wait')) { d.click(); return; } if (this.landed && key === 'Enter' && this.mode === 'fly') return this.startLevel(this.landed); }
    const c = key.toLowerCase(), open = !!this.ui.$('#card') || this.flight.panel.yard; if (c === 'h' && this.mode === 'level' && !this.ctx?.defi && !this.ctx?.xp) this.useHint(); if (this.mode !== 'fly' || open) return; if (c === 'e' && this.landed) this.startLevel(this.landed); else if (c === 'f' && this.landed && this.progress.stars[this.landed] && DEFIS[this.landed]) this.startDefi(this.landed); else if (c === 'j' || c === 'l') this.flight.panel.log(); else if (c === 'p') this.pause(); else if (c === 'r' && this.game?.id === 'regatta') { const id = this.flight.race.id; this.startMode('regatta', { id }); }
  }
  /** buttons of a gamepad, outside steering */
  onPad(b) {
    const card = this.ui.$('#card'), box = card || this.flight.panel.yard?.el, list = box ? [...box.querySelectorAll('button:not([disabled])')] : [], at = list.indexOf(document.activeElement); if (box) { if (b === 'a') (list[at] || list.find(e => e.classList.contains('btn')) || list[0])?.click(); else if (b === 'b' || b === 'start') this.onKey('Escape', { target: document.body }); else if (b === 'right' || b === 'down') list[(at + 1) % list.length]?.focus(); else if (b === 'left' || b === 'up') list[(at + list.length - 1) % list.length]?.focus(); return; }
    const ask = this.ui.$('#chap .btn'); if (ask) { if (b === 'a') ask.click(); else if (b === 'b' || b === 'start') this.pause(); return; }
    const k = { a: ' ', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[b]; if (k && this.ctx?.onKey?.(k)) return; if (b === 'a') { const d = this.ui.$('#dlg'), t = this.ui.$('#title .btn'); if (t) t.click(); else if (d && !d.classList.contains('wait')) d.click(); else if (this.mode === 'level') { const x = this.ui.$('#acts .btn'); if (x) x.click(); else if (this.ctx && !this.ctx.defi && !this.ctx.xp && !d && !this._padSaid) { this._padSaid = true; this.ui.toast(WORDS[this.lang].pad); } } } else if (b === 'y' && this.landed && this.mode === 'fly') this.startLevel(this.landed); else if (b === 'y' && this.mode === 'level' && this.ctx && !this.ctx.defi && !this.ctx.xp) this.useHint(); else if (b === 'start') this.pause(); else if (b === 'back' && this.mode === 'fly') this.flight.panel.log();
  }
  loop() {
    const now = performance.now(), raw = (now - this.clock) / 1000; this.clock = now; if (this.lost || this.waiting) return; const n = this.fast || 1; for (let i = 0; i < n; i++) this.safe('image', () => this.step(this.fast ? this.fastDt || 0.05 : Math.min(raw, this.test ? 0.12 : 0.05), raw, i === n - 1));
    if (this.drawn && !this.waiting) this.drawn = this.drawn.filter(w => w.n-- > 0 || void w.ok()); if (this.after) { const ms = this.spare(), go = this.after; if (ms) { this.works.slice = Math.max(ms, Math.min(40, raw * 150)); /* a slow device shows few pictures: more fits between two of them */ this.after = null; go(); } }
  }
  /** runs one part of the image on its own: whatever goes wrong there, the picture and the menus go on. Returns how many times in a row it has failed */
  safe(part, run) {
    const B = this.bad ||= { n: {}, said: new Set() }; try { run(); return B.n[part] = 0; } catch (e) { const s = String(e?.stack || e); if (!B.said.has(s) && B.said.size < 20) { B.said.add(s); console.error(part, e); window.__lastError = s; } return B.n[part] = (B.n[part] || 0) + 1; }
  }
  /** the game of an island. One that keeps failing gives the helm back, with a kind word, rather than a frozen picture */
  tick(dt) { if (this.safe('island', () => this.ctx?.tick(dt)) < PATIENCE || !this.level) return; this.bad.n.island = 0; const I = this.world.isles[this.level.id]; this.safe('leave', () => this.endLevel(false)); this.leave(I); this.ui.toast(this.ui.L.tangled); }
  step(dt, raw, last) {
    this.time += dt; this.frameNo = (this.frameNo || 0) + 1; this.adapt(raw);
    if (this.fast && !last && this.ctx?.defi && !this.ui.$('#card[data-pause]')) { this.tick(dt); this.rig.apply(dt, this.time); this.scene.updateMatrixWorld(); this.camera.updateMatrixWorld(); this.ui.update(this.camera); return; } // tests play faster than real time: only the challenge itself runs at each step
    const t = this.time, P = this.player; let focus = P.pos;
    for (const k of ORDER) this.safe('landmark ' + k, () => this.world.isles[k].landmark.update?.(dt, t, this.level?.id === k));
    const F = this.flight; this.input.poll();
    if (this.mode === 'title') { focus = F.cine.title(dt, t); this.post.focus?.(P.pos, { range: 70, blur: 0.28 }); }
    else if (this.mode === 'cut') { if (this.express.shot && this.ui.$('#card[data-pause]')) dt = 0; if (!F.cine.step(dt, t)) P.hover(dt, t, this.world.isles[this.gaze || 'observatoire'].pos); const w = innerWidth, h = innerHeight; this.express.view(dt) || P.camera(this.camera, dt, h > w); this.story.view(this.camera, dt); if (F.cine.blend) F.cine.mix(dt); else { this._cs = clamp(this.ui.viewShift(), (this._cs || 0) - dt * 0.4, (this._cs || 0) + dt * 0.4); this.camera.setViewOffset(w, h, 0, this._cs * h, w, h); } }
    else if (this.mode === 'fly') { F.step(dt, t); if (this.mode === 'fly' && !this.game && !F.panel.yard) { if (!F.cine.run) this.checkLanding(); this.autoChip(); this.hailing(); } }
    else if (this.mode === 'play') { if (!this.ui.$('#card')) this.game?.m.update(dt, t, this.input.steer(dt)); }
    else if (this.mode === 'level') { if (!this.ui.$('#card[data-pause]')) this.tick(dt); this.rig.apply(dt, t); if (this.level) focus = this.world.isles[this.level.id].pos; if (this.focusOverride) focus = this.focusOverride; }
    { const box = F.mail.target, on = (this.mode === 'fly' || this.mode === 'cut' && this.gaze === this.nextKey()) && !this.game && !F.panel.yard && !(this.admire > 0), to = on && (box || this.goal() && this.world.isles[this.goal()].pos); this.ray.aim(to || null); this.ray.update(dt, P.pos); }
    this.safe('story', () => this.story.update(dt)); this.safe('flight', () => F.update(dt, t)); this.safe('chain', () => this.chain.update(dt, t)); this.safe('ambient', () => this.ambient.update(dt, t)); this.fx.update(dt); this.haze(dt); this.env.update(dt, focus); this.sky.position.copy(this.camera.position); this.camera.updateMatrixWorld();
    this.safe('labels', () => this.ui.update(this.camera));
    if (this.noRender) this.scene.updateMatrixWorld(); else if (this.unready) this.unready(); else if (last) { const c = this.ctx, st = c && c.stage !== c.isle.stage ? c.stage : null, on = st?.visible; /* a lesson stands far above the water: nobody sees it there. Only what is its own: the monument of the island stays in the sea */ if (on) st.visible = false; this.lamps?.level(); /* its lamps are hidden too: others take their place, or the whole world would ask for new shaders */ try { this.sea.reflect(this.scene, this.camera, this.noMirror, this.world.far); } finally { if (on) st.visible = true; } this.lamps?.level(); this.post.render(dt); F.photo.shot(); }
  }
  collect(S) { this.progress.shards.push(S.id); this.save(); this.audio.play('star'); this.flight.shard(S); this.flight.prog.gain({ xp: 20, coins: 12 }); this.player.g.pilot?.emote('joy', 1.4); }
  checkLanding() { let near = null; for (const k of ORDER) { if (!this.world.isles[k].there) continue; /* nothing to land on yet: it is still behind the mist */ const p = this.world.isles[k].pos, d = Math.hypot(p.x - this.player.pos.x, p.z - this.player.pos.z); if (d < 40 && (!near || d < near.d)) near = { k, d }; } const k = near?.k || null; if (k !== this.landed && !this.player.auto) { this.landed = k; if (k) this.ui.actions([{ label: `${this.ui.L.land}${this.ui.colon}${this.ui.the(k)}`, id: 'land', kind: this.progress.stars[k] && DEFIS[k] ? 'ghost' : '', on: () => this.startLevel(k) }, ...(this.progress.stars[k] && DEFIS[k] ? [{ label: `${this.ui.L.defiHere}${this.ui.colon}${this.ui.defiText(k)._title}`, id: 'defi', on: () => this.startDefi(k) }] : [])]); else this.ui.actions(null); } }
  /** follows the device: a sharper picture, one step at a time, while it keeps its 60 images a second; one step back for good as soon as it does not; a lighter level when it cannot keep up at all */
  adapt(raw) {
    if (this.test || document.hidden || !(raw > 0)) return; const A = this._ad ||= { L: [], s: 0, skip: 1.6 }, d = Math.max(0.004, Math.min(raw, 0.6) - this.works.took - (this.works.took > 0 ? 1 / 60 : 0)); this.works.took = 0; /* what the last works have taken is not the picture's fault, nor the refresh of the screen that was missed because of them */ if (A.skip > 0) { A.skip -= d; return; } // the first moments compile shaders
    A.L.push(d); A.s += d; if (A.s < 2.6 || A.L.length < 5) return; const f = this.sharp || 0, step = v => { this.sharp = clamp(v); this.measured = true; this.resize(); this._ad = { L: [], s: 0, skip: 0.8 }; this.save(); };
    // a picture far longer than the others is one where the game prepares something, a shader, a form, a face: up to one in five, they say nothing about the device
    const L = A.L.sort((a, b) => a - b), mid = L[L.length >> 1]; let m = L.length; while (m > L.length * 0.8 && L[m - 1] > mid * 2.5) m--; const ms = L.slice(0, m).reduce((s, v) => s + v, 0) / m * 1000; A.L = []; A.s = 0;
    if (ms > 20 && f > 0) { const back = ms > 34 ? 0 : Math.max(0, f - 0.25); if (this.whole && this.time > 9) this.sharpTop = back; /* as long as the world is being made, nothing is said for good about the device */ return step(back); }
    if (ms < 17.8 && this.whole && f < (this.sharpTop ?? 1) && (this.squeeze || 1) === 1 && !this.flight?.race?.on && !this.level?.defi) return step(f + 0.25);
    if (ms <= 40) return; // 30 images a second is what a phone in battery saver gives: fine as it is
    if (this.quality !== 'low') { this.dropped = true; if (!this.manual) this.setQuality(this.quality === 'high' && ms < 90 ? 'medium' : 'low'); } else if ((this.squeeze || 1) > 0.62) { this.squeeze = (this.squeeze || 1) * 0.8; this.resize(); this._ad = null; } // the level itself only ever goes down: no back and forth
  }
}
addEventListener('unhandledrejection', e => { if (e.reason === ABORT) e.preventDefault(); }); // leaving an island cancels its running animations
const app = new App(); window.__game = app; if (/[?&]test/.test(location.search)) window.__stage = { ...stageKit, LEVELS, THREE }; app.init().catch(e => { console.error(e); window.__lastError = String(e?.stack || e); if (store.rescue()) return location.reload(); window.__start?.fail('crash'); });
