// What the lessons bring on their stage. One thing of each sort is made ahead, never shown, and kept: its shape is cut, its shader is known and stays known, so that a lesson begins and goes on without a stop.
//   needs(app, id)     a work (works.js): what the lesson of this island asks of the graphics card. 'express' = the first move of the short version, at the forge ; 'guard' = the two others, at the lighthouses ; 'plan' = the whole network, on its stand
// This is not the lesson: it makes its own things when it begins, out of the same moulds.
import { THREE, glow } from './core/kit.js';
import { patch } from './core/env.js';
import { Block, Pearl, Links, Thread, Print, Lanterns, Key, Hammer, Lock, Basin } from './core/stage.js';
import { Shade } from './core/stage_glass.js';
import { Aim, Dial, Finger } from './core/stage_pieces.js';
import { sample } from './core/stage_model.js';
import { Ctx } from './core/flow.js';
import { FX } from './core/fx.js';
import * as people from './core/people.js';
import { CAST } from './core/people_cast.js';
import { settling } from './core/ahead.js';
import { Node, foul } from './levels/fourches_parts.js';
import { Ring as Beads, Scope as Telescope, gift, Inside } from './levels/ancre_parts.js';
import { ring } from './express/mine.js';
import { Shaft } from './express/props.js';
import { Trace } from './express/cut.js';
import { warm as glass } from './express/shatter.js';
import { Balance, Bowl, Shell } from './levels/fourches_parts.js';
import { Crowd, Ray, Eyelet, Lead, Rain, Seal, wave } from './levels/phares_parts.js';
import { Chest, Machine, Copy, carving } from './levels/phares_props.js';
import { Coin, Account, Contract, Scope, Place, Layer, bolt } from './levels/jumeaux_parts.js';
import { Batch, Sheet as Account2, Curtain, Lily } from './levels/genesis_parts.js';
import { Anchor, Line, water, Clip, Gleam } from './levels/ancre_parts.js';
import { Case, stand, Padlock, Crystal, Ray as Beam, Door, Address, Gate, Stack, Sheet, Label, strung, Missing, Cryostat, Page, Porter, brush, inkstone, petals } from './levels/pali_parts.js';
import { Slot, Knot, Halo } from './levels/observatoire_parts.js';
import { Comet, Wishes } from './levels/observatoire_night.js';
import { amount, Crowd as Pour, Proof, Ticket, put } from './levels/genesis_parts.js';
import { anvil, Counter, Miner, Prize } from './levels/forge_parts.js';
import { computer, sign } from './plan/machine.js';
import { contract, plaque } from './plan/follow.js';
import { ember } from './plan/trade.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), never = () => new Promise(() => {});
/** a lesson where nothing ever happens, for the things that live with the time of a lesson */
const still = { on: () => () => {}, offs: [], wait: never, tween: never, add() {}, portrait: false, time: 0, lang: 'en', t: k => k }, S = { ctx: still, floor: 0, num: String, add: o => o, cast: o => o };
/** what a function adds to the stage by itself */
const by = f => { const g = new THREE.Group(); Promise.resolve(f(g)).catch(() => {}); return g; };
/** somebody of the story, with the lantern: the costume is sewn one piece at a time, the portrait is asked for */
const { person, sewn } = people, who = role => function* () { if (sewn) yield* sewn(role, { lantern: true }); return person(CAST[role].cloak, { role }); };

/** the signs over the places that can receive what is dragged, and its ghost */
const marks = () => by(g => { const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); /* a thing that has no light of its own has no ghost */ Ctx.prototype._marks.call({ ...still, offs: [], app: { scene: { add: q => g.add(q), remove() {} } } }, new THREE.Group().add(o), [{ obj: o }]); });
/** a wave and a beam of light that open and fade: the boat touches the water, something is won */
const flash = () => by(g => { const f = Object.assign(Object.create(FX.prototype), { scene: g, items: [] }); f.ring(V()); f.beam(V(), V(1, 0, 0)); });

/** each function makes one thing: one piece of work, or several when it leaves on the way */
const PARTS = {
  block: [() => new Block({ kind: 'clear' }).open(1).thread('x'), () => new Block().fade(0.5), () => new Shade(new Block())],
  pearl: [() => new Pearl(S), () => new Pearl(S, { ours: false }), () => glow('#fff', 1, 0.5)],
  chain: [() => new Links(), () => new Thread([[0, 0, 0], [1, 0, 0]])],
  print: [() => new Print()], key: [() => new Key()], hammer: [() => new Hammer(S)],
  hand: [() => new Aim(), () => new Finger(), marks], dial: [() => new Dial()], flash: [flash],
  lock: [() => new Lock().set(1).clip(1), () => new Lock().set(1).clip(1).fade(0.5)],
  lanterns: [() => new Lanterns([[0, 0, 0]], { light: 'mint' })], basin: [() => new Basin(), () => new Basin().fade(0.5)],
  ring: [() => by(g => ring(still, g, V(), 0.3, 1))], wave: [() => by(g => wave(still, g, V(), 0.3, 1))],
  shaft: [() => new Shaft(V(), V(1, 0, 0))], broken: [() => by(g => glass(still, g))], trace: [() => new Trace()], rain: [() => new Rain()],
  hook: [() => new Eyelet(), () => new Lead([[0, 0, 0], [1, 0, 0]])], ray: [() => new Ray(V(), V(1, 0, 0))], crowd: [() => new Crowd([[0, 0, 0, 0, 0]])], seal: [() => new Seal()], chest: [function* () { yield* carving('chest', 'lid', 'heap'); return new Chest({ text: '0' }); }], machine: [function* () { yield* carving('machine'); return new Machine(); }, () => new Copy()],
  scales: [() => new Balance(still), () => new Bowl(), () => new Shell(1)],
  account: [() => new Coin('1'), () => new Account(S, 1), () => new Contract(S, 1), () => new Scope().real(0.5), () => new Place(1, 0.3), () => new Layer(1, 1).go(1), () => bolt(new Block(), 1)],
  batch: [() => new Batch({ n: '1' }), () => new Account2(S), () => new Curtain(S), () => new Lily(S)],
  anchor: [() => new Anchor(), () => new Line(V(), V(1, 0, 0)), () => water(1), () => new Clip(), () => new Gleam()],
  door: [() => new Case(), stand, () => new Padlock(), () => new Crystal(), () => new Beam(1, 1), () => new Door(), () => new Address('1'), () => new Gate(S), () => new Stack(20), () => new Sheet(['1', '2']), () => new Label('1'), () => strung(1, 1), () => new Missing(new Key(), new Pearl(S)), () => new Cryostat(), () => new Page(), () => new Porter(), brush, inkstone, () => petals(1, 1, 3)],
  sky: [() => new Slot(1), () => new Knot(), () => new Halo()],
  tour: [() => computer(1, 1), () => sign('en', 0), () => plaque(contract(), 1, 1), () => new THREE.Mesh(new THREE.OctahedronGeometry(0.1), patch(new THREE.MeshStandardMaterial({ emissive: '#ffd3ee' }), { rim: 0.3 })) /* the proof */],
  ferro: [who('ferro')], vega: [who('vega')], orso: [who('orso')], noe: [who('noe')], ida: [who('ida')], zelie: [who('zelie')], maren: [who('maren')], hana: [who('hana')], astra: [who('astra')],
};
/** first what comes first. sea: the first flight */
const LISTS = {
  sea: 'flash',
  express: 'pearl block chain print hammer dial hand ring', guard: 'vega block pearl chain shaft lock wave broken lanterns rain hook trace hand',
  forge: 'ferro pearl key block chain hammer dial hand print', fourches: 'orso pearl block chain scales lanterns hand', phares: 'vega pearl block chain hammer lanterns crowd chest ray hook lock seal machine wave rain hand', jumeaux: 'ida noe pearl basin account block chain print hand',
  genesis: 'zelie pearl basin block chain batch hand', ancre: 'maren block chain hammer lanterns anchor hand', pali: 'hana block chain lanterns pearl key door print hand', observatoire: 'astra block pearl chain hammer key hook lock ray wave lanterns sky hand',
  plan: 'pearl key block chain lock lanterns print tour hand',
};
/** the lesson of the Forks: a node with its copy, the payment of a cheater, and two hammers that fall together */
PARTS.scales.push(() => new Node(still), () => foul(S)); LISTS.fourches += ' hammer lock';
/** the lesson of the Forge: the machines of the miners and their numbers, a coin of SYS, what stands at the edge of the plaza */
PARTS.miners = [() => new Miner(), () => new Counter('0000'), () => new Prize(), () => anvil(innerWidth < innerHeight)]; LISTS.forge += ' lanterns miners';
/** every lesson stands on the model of the whole network, and so does its plan */
PARTS.model = [sample]; for (const k in LISTS) if (!/sea|express|guard/.test(k)) LISTS[k] += ' model block pearl chain lanterns lock key';
/** the lesson of the Anchor: beads of glass, the telescope, a gift with its ribbon, the shadow of a thing that stands in a block */
PARTS.anchor.push(() => new Beads(), () => new Telescope(), () => gift(new Pearl(S, { ours: false })), () => new Inside(S, new THREE.Group(), () => null, { foot: [0, 0.3, '#2a1570'] }));
/** the lesson of zkSYS: payments that pour over a block, the light on the ground under a long one, a proof. With the Twins: an amount written on a pearl */
PARTS.pour = [() => new Pour({ ...S, where: () => V() }, new Block(), { n: 1 }), () => by(g => { const shades = []; put({ shades, add: o => g.add(o), cast: b => { shades.push(new Shade(b)); g.add(shades[0]); } }, new Block()); }), () => new Proof(S)]; PARTS.sum = [() => amount(new Pearl(S), '80')]; PARTS.paper = [() => new Ticket(S)]; PARTS.ember = [() => ember(S)]; LISTS.plan += ' ember'; LISTS.genesis += ' pour sum paper'; LISTS.jumeaux += ' pour sum'; LISTS.ancre += ' print';
/** the last night: the comet, its road on the sea, the paper lanterns that rise */
PARTS.night = [() => by(g => { const c = { ...still, offs: [], add: o => g.add(o), app: { sky: g, scene: g } }; new Comet(c); new Wishes(c, 1, () => [0, 0, 0, 1, 1]); })]; LISTS.observatoire += ' night';
/** the lesson of Pali: a payment that turns into many small ones, a request that fades away (a thing one sees through has a shader of its own) */
PARTS.crumbs = [() => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ emissive: '#7a3a00' }), 1); m.castShadow = true; return m; }, () => new Sheet(['1', '2']).fade(0.2)]; LISTS.pali += ' crumbs';
const kept = new THREE.Group(), done = new Map();
export function* needs(app, id) {
  app.spares = kept; // whoever changes the quality looks after them too
  for (const k of (LISTS[id] || '').split(' ')) for (const f of PARTS[k] || []) { let g = done.get(f); if (!g) { try { g = f(); if (g[Symbol.iterator]) g = yield* g; } catch (e) { console.error('spare', k, e); g = new THREE.Group(); } done.set(f, g); kept.add(g); yield; } }
  const G = new Set((LISTS[id] || '').split(' ').flatMap(k => PARTS[k] || []).map(f => done.get(f))); if (G.size) yield* settling(app, { traverse: f => { for (const g of G) g.traverse(f); } });
}
