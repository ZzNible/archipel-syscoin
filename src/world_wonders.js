// The wonders: small spectacles hidden between the islands, and the lines of rings that lead to them.
// They teach nothing about the network, they are only there to be found.
import * as THREE from 'three';
import { lerp } from './core/noise.js';
import { ISLET_POS, ISLES, pol, toWorld, SHAPES, CRATER } from './world_shape.js';
import { groundMesh, vaultGeo } from './world_terrain.js';
import { Site, CABLE } from './world_build.js';
import { V, P, here, setIn, rockMesh, open } from './wonders_kit.js';
import { buildingBeasts, carp } from './wonders_beasts.js';
import { islets, buildingLands, fall } from './wonders_lands.js';

const st3 = (k, x, y, z) => { const [X, Z] = toWorld(k, x, z); return V(X, y, Z); };
/** a wonder: `pos()` gives its place now, or null when it is away; `radius` in metres; `name` and `text` in both languages; `isle` when it belongs to one */
const wonder = (id, isle, radius, pos, fr, en) => ({ id, isle, radius, r: radius, pos: typeof pos === 'function' ? pos : () => pos.clone(), live: () => typeof pos !== 'function' || !!pos(), name: { fr: fr[0], en: en[0] }, text: { fr: fr[1].replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0'), en: en[1] } });
export const WONDERS = [
  wonder('tortue', null, 17, V(P.turtle[0], 7, P.turtle[1]), ['La tortue endormie', 'Une forêt a poussé sur son dos. Approche sans bruit : elle ouvre un œil.'], ['The sleeping turtle', 'A forest has grown on her back. Come quietly: she opens one eye.']),
  wonder('temple', null, 13, V(ISLET_POS.temple[0], 4, ISLET_POS.temple[1]), ['Le temple englouti', 'À marée basse, les colonnes se souviennent des danses.'], ['The sunken temple', 'At low tide, the columns remember the dances.']),
  wonder('bouteille', null, 4, () => here.bottle || V(P.bottle[0], 1.5, P.bottle[1]), ['La bouteille à la mer', 'Une seule ligne dedans : « Je vais bien, et toi ? »'], ['The message in a bottle', 'Only one line inside: “I’m doing fine, and you?”']),
  wonder('chat', 'phares', 4, () => here.cat || null, ['Le chat du petit phare', 'Il compte les bateaux le soir et ne se trompe jamais.'], ['The cat of the small lighthouse', 'It counts the boats in the evening and never gets it wrong.']),
  wonder('pierres', null, 8, V(ISLET_POS.cairn[0], 7.5, ISLET_POS.cairn[1]), ['Les pierres qui chantent', 'Neuf pierres en cercle. Elles s’éclairent quand quelqu’un passe.'], ['The singing stones', 'Nine stones in a ring. They light up when someone passes.']),
  wonder('vaisseau', null, 15, () => here.ghost || null, ['Le vaisseau de brume', 'Il fait le tour de l’archipel depuis toujours. Son équipage salue poliment.'], ['The ship of mist', 'It has been sailing around the archipelago forever. The crew greets you politely.']),
  wonder('arcenciel', 'genesis', 9, () => here.rainbow || null, ['La chute aux sept couleurs', 'Passe derrière le rideau d’eau : l’arc-en-ciel a deux côtés.'], ['The seven-color waterfall', 'Fly behind the curtain of water: the rainbow has two sides.']),
  wonder('glace', null, 9, V(ISLET_POS.winter[0] + 1, 5, ISLET_POS.winter[1] - 3), ['La grotte de glace', 'Un petit hiver s’est perdu ici et il a décidé de rester.'], ['The ice cave', 'A small winter got lost here and decided to stay.']),
  wonder('ilot', null, 10, V(P.islet[0], 50, P.islet[1]), ['L’îlot qui flotte', 'Personne ne sait ce qui le tient. Sa cascade n’atteint jamais la mer.'], ['The floating islet', 'Nobody knows what holds it up. Its waterfall never reaches the sea.']),
  wonder('cratere', 'forge', 10, st3('forge', CRATER[0], CRATER[2] + 3, CRATER[1]), ['Le cœur du volcan', 'Survole-le vite : l’air chaud te soulève.'], ['The heart of the volcano', 'Fly over it quickly: the hot air lifts you.']),
  wonder('orgues', 'forge', 9, st3('forge', 43, 4, -11.5), ['Les orgues de pierre', 'La lave a refroidi en colonnes. Les vagues jouent dessus.'], ['The stone organ', 'The lava cooled into columns. The waves play on them.']),
  wonder('porte', null, 14, V(P.gate[0], 16, P.gate[1]), ['La porte du large', 'La plus grande arche de l’archipel. On passe dessous en faisant un vœu.'], ['The gate to the open sea', 'The tallest arch in the archipelago. People fly under it and make a wish.']),
  wonder('canyon', 'fourches', 9, st3('fourches', -25, 9, -31.7), ['Le canyon des murmures', 'Un pont de corde, des lanternes, et l’écho qui répond en retard.'], ['The canyon of whispers', 'A rope bridge, lanterns, and an echo that answers late.']),
  wonder('hirondelles', 'observatoire', 9, st3('observatoire', -4, 6, -56.5), ['Le tunnel des hirondelles', 'Il traverse la montagne de part en part. Les cristaux éclairent le chemin.'], ['The swallows’ tunnel', 'It goes right through the mountain. Crystals light the way.']),
  wonder('epave', 'phares', 8, st3('phares', 47, 3.5, -12.5), ['Le jardin de l’épave', 'Le bateau a manqué le chenal. Les arbres, eux, sont arrivés.'], ['The shipwreck garden', 'The ship missed the channel. The trees arrived just fine.']),
  wonder('carpe', 'pali', 6, () => here.koi || null, ['La très vieille carpe', 'Elle fait le tour de son étang et saute quand elle est contente.'], ['The very old carp', 'She circles her pond and leaps when she is happy.']),
  wonder('ermite', null, 7, V(ISLET_POS.needle[0], 19.5, ISLET_POS.needle[1]), ['L’aiguille de l’ermite', 'Une maison blanche, un pin, une échelle de corde. Pas de sonnette.'], ['The hermit’s needle', 'A white house, a pine tree, a rope ladder. No doorbell.']),
  wonder('meduses', null, 15, V(P.jelly[0], 6, P.jelly[1]), ['Les méduses du soir', 'Elles sortent de l’eau pour goûter le vent.'], ['The evening jellyfish', 'They leave the water to taste the wind.']),
  wonder('ballon', null, 7, () => here.balloon || null, ['Le ballon amarré', 'Une amarre, un panier, et une très bonne vue.'], ['The tethered balloon', 'One rope, one basket, and a very good view.']),
  wonder('nuage', null, 11, V(P.cloud[0], 66, P.cloud[1]), ['Le nuage aux moutons', 'Ils sont montés un par un. Aucun ne veut redescendre.'], ['The cloud of sheep', 'They climbed up one by one. None of them wants to come down.']),
  wonder('hamac', null, 6, V(ISLET_POS.tiny[0], 3, ISLET_POS.tiny[1]), ['L’île d’une seule personne', 'Un hamac, deux pins, un crabe qui joue du tambour.'], ['The island for one', 'A hammock, two pine trees, a crab who plays the drum.']),
  wonder('cheminees', null, 11, V(P.pipes[0], 11, P.pipes[1]), ['Les cheminées du vent', 'Des colonnes creuses. Le vent y monte en sifflant et emporte des graines.'], ['The wind chimneys', 'Hollow columns. The wind climbs them whistling and carries seeds away.']),
  wonder('chene', 'jumeaux', 8, st3('jumeaux', 28, 17, -25), ['Le chêne aux vœux', 'Chaque lanterne est un vœu. On en ajoute une, on n’en retire jamais.'], ['The wishing oak', 'Each lantern is a wish. People add one, never take one away.']),
  wonder('torii', 'pali', 7, st3('pali', -43, 4.5, 27), ['La porte de l’eau', 'À marée haute, elle flotte. À marée basse aussi, dit-on.'], ['The water gate', 'At high tide it floats. At low tide too, they say.']),
];
/** columns of rising air, for whoever flies: x, z, radius, top */
export const UPDRAFTS = [...[[0, 0, 4.5, 34], [8, 3, 3.5, 27], [-6, 6, 3.5, 24]].map(([x, z, r, top]) => ({ x: P.pipes[0] + x, z: P.pipes[1] + z, r, top })), (() => { const [x, z] = toWorld('forge', CRATER[0], CRATER[1]); return { x, z, r: 8, top: 54 }; })()];
/** places for the shards of knowledge, two per island: [x, height above the sea, z] in stage coordinates */
export const SPOTS = {
  forge: [[49, 9, -54], [-36, 11, 6]], phares: [[36, 6.5, -31], [-50, 8, 16]], ancre: [[49.5, 12, -17.8], [-9, 33, -31]], fourches: [[-26, 7, -31.5], [24, 6.5, -30]],
  jumeaux: [[-25, 27, -27], [22, 15, -36]], genesis: [[50.5, 7.5, -4], [-33, 16, -10]], pali: [[-27.5, 6.5, -38.5], [28, 11, 3]], observatoire: [[-30, 6, -54], [72, 9, 30]],
};

// ---------- courses ----------
const RACE = { // [x, y, z] on the stage of the island
  forge: [[10, 14, 60], [34, 9, 50], [53, 8, 31], [60, 8, 8], [66, 11, -13], [63, 10, -36], [49, 8, -53.5], [26, 12, -68], [-8, 20, -68], [-34, 30, -60], [-44, 40, -38], [-26, 45, -28], [2, 44, -30], [30, 36, -26], [52, 24, -10], [60, 14, 10], [50, 9, 36], [26, 8, 58], [0, 6, 66], [-28, 7, 56], [-46, 12, 34], [-52, 16, 6], [-54, 16, -20], [-42, 12, -68], [-10, 9, -80], [26, 8, -74]],
  phares: [[4, 13, 62], [-18, 9, 50], [-36, 7, 44], [-52, 7, 38], [-66, 7, 18], [-69, 10, -6], [-52, 13, -25], [-26, 14, -41], [2, 12, -50], [22, 8, -46], [36, 7, -31], [50, 13, -13], [62, 9, 6], [60, 7, 28], [40, 8, 46], [16, 8, 58], [-8, 7, 60], [-30, 8, 56], [-54, 9, 50], [-74, 8, 26], [-80, 12, -8], [-66, 16, -38], [-34, 18, -56], [4, 20, -62], [40, 17, -54], [64, 12, -28], [74, 9, 6], [60, 8, 40], [30, 9, 62]],
  ancre: [[6, 14, 60], [34, 10, 46], [52, 9, 24], [58, 11, 4], [49.5, 12, -17.8], [42, 12, -38], [28, 13, -56], [4, 20, -58], [-22, 30, -48], [-34, 27.5, -26], [-44, 24, -4], [-52, 15, 18], [-50, 8, 42], [-28, 6, 58], [2, 6, 62], [30, 7, 54], [52, 9, 34], [66, 14, 6], [68, 20, -28], [54, 30, -58], [22, 33, -56], [-10, 35, -44], [-36, 27.5, -26], [-52, 21, -4], [-58, 10, 26], [-32, 8, 56]],
  fourches: [[10, 12, 62], [40, 10, 46], [58, 9, 18], [60, 8, -8], [47, 6.4, -17.5], [30, 6.4, -27.8], [14, 6.4, -31.8], [-4, 6.4, -33.4], [-20, 6.4, -33], [-35, 6.4, -26.5], [-50, 7, -14], [-61, 9, 8], [-54, 11, 34], [-32, 9, 54], [-4, 7, 64], [28, 7, 62], [54, 9, 42], [68, 13, 14], [62, 22, -22], [38, 34, -46], [4, 38, -54], [-32, 32, -50], [-60, 20, -32], [-70, 11, 2], [-50, 8, 44]],
  jumeaux: [[8, 13, 62], [34, 10, 52], [54, 8, 34], [60, 8, 10], [52, 12, -12], [38, 18, -36], [16, 17, -46], [-6, 15, -48], [-24, 19, -43], [-40, 22, -28], [-46, 16, -8], [-50, 9, 14], [-42, 8, 34], [-20, 7, 54], [8, 6, 64], [36, 7, 58], [60, 7, 32], [66, 10, 2], [52, 18, -36], [20, 24, -56], [-18, 26, -48], [-46, 22, -30], [-60, 12, 0], [-54, 7, 34], [-26, 8, 58]],
  genesis: [[8, 12, 62], [36, 9, 52], [56, 8, 36], [55, 8, 16], [50.5, 7.5, -4.5], [46, 8, -26], [31, 9, -48], [14, 13, -58], [-10, 22, -52], [-32, 26, -34], [-46, 19, -10], [-54, 10, 12], [-48, 7, 36], [-26, 6, 54], [6, 7, 64], [38, 7.5, 58], [62, 9, 32], [68, 14, -4], [60, 20, -34], [32, 24, -56], [-6, 28, -54], [-40, 26, -30], [-60, 14, 0], [-54, 8, 38], [-26, 9, 60]],
  pali: [[4, 12, 58], [-24, 8, 44], [-43, 5.6, 27], [-60, 7, 10], [-58, 9, -14], [-45, 8, -28], [-27.5, 6.6, -38.5], [-8, 10, -51], [16, 17, -50], [40, 21, -38], [50, 15, -14], [48, 11, 8], [42, 10, 28], [22, 8, 50], [-8, 6, 60], [-38, 7, 52], [-64, 8, 28], [-68, 14, -10], [-48, 20, -46], [-4, 27, -58], [36, 28, -48], [60, 17, -12], [58, 9, 26], [32, 9, 52]],
  observatoire: [[12, 15, 92], [44, 13, 82], [76, 11, 66], [98, 11, 38], [100, 11, 6], [88, 8.5, -16], [66, 6.5, -32], [46, 6, -46], [22, 6, -55], [-4, 6, -56.5], [-30, 6, -54], [-52, 6, -45], [-72, 7, -30], [-90, 9, -10], [-86, 9, 14], [-72.5, 6.8, 35], [-58, 11, 54], [-36, 17, 66], [-12, 22, 64], [18, 26, 58], [44, 30, 42], [54, 34, 14], [48, 44, -16], [18, 54, -36], [-16, 55, -34], [-46, 44, -14], [-56, 30, 14], [-48, 22, 46], [-12, 18, 82], [30, 13, 92]],
};
/** the great tour: the story from the first island to the last, through its canyons, its reefs and its arch */
const TOUR = () => { const w = (d, r, y) => { const p = pol(d, r); return [p[0], y, p[1]]; }, S = (k, ...L) => L.map(q => { const v = st3(k, ...q); return [v.x, v.y, v.z]; }); return [w(52, 146, 14), w(44, 186, 10), w(35, 226, 8), ...S('forge', [66, 9.5, -35], [49, 8, -53.5], [31, 9, -72]), w(4, 222, 9), w(-7, 204, 8),
  ...S('fourches', [60, 7.5, -8], [47, 6.4, -17.5], [14, 6.4, -31.8], [-20, 6.4, -33], [-50, 7, -14]), ...S('phares', [24, 8.5, -60], [36, 7, -31], [50, 10, -11], [61, 9, 9], [58, 8, 32]), w(-102, 132, 9), w(-106, 166, 10), w(-111, 206, 10),
  w(-122, 226, 9), w(-134, 232, 10), w(-147, 246, 12), [P.gate[0], 12, P.gate[1]], w(-162, 206, 10), ...S('genesis', [53, 8, 16], [50.5, 7.5, -4.5], [45, 8, -28], [31, 9, -48], [14, 13, -58]), w(149, 197, 12), ...S('ancre', [53, 11, 3], [49.5, 12, -17.8], [27, 13, -56]), w(119, 238, 12), w(105, 233, 9), w(93, 234, 8),
  ...S('pali', [-27.5, 6.6, -38.5]), w(71, 211, 8), ...S('pali', [-43, 5.6, 27]), w(66, 138, 9), ...S('observatoire', [-86, 9, -14], [-72, 7, -30], [-52, 6, -45], [-30, 6, -54], [-4, 6, -56.5], [22, 6, -55], [46, 6, -46], [88, 8.5, -16], [102, 11, 8]), w(-124, 112, 11), w(-98, 112, 12), w(-70, 114, 13)]; };
const course = L => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; return { x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10, z: Math.round(p[2] * 10) / 10, yaw: Math.round(Math.atan2(b[0] - a[0], b[2] - a[2]) * 1000) / 1000, radius: 5.4, fixed: true }; });
/** rings of the races, in order: one course for each island, and `tour` for the whole archipelago */
export const COURSE_GATES = { ...Object.fromEntries(Object.keys(RACE).map(k => [k, course(RACE[k].map(q => { const v = st3(k, ...q); return [v.x, v.y, v.z]; }))])), tour: course(TOUR()) };

/** the wonders that live on an island: they come with it */
export const guests = (k, W, level) => { if (k === 'pali') carp(W, level); else if (k === 'genesis') fall(W); else if (k === 'phares') { const s = W.isles.phares.site, c = s.wonder.cat; here.cat = s.world(c[0], c[1], c[2]); } };
/** the ground of an islet */
const raising = function* (W, level, k) { const g = setIn(W, k, ISLET_POS[k][0], 0, ISLET_POS[k][1]), ground = groundMesh(k, { detail: level ? 1 : 0 }, yield* W.numbers(k)); g.add(ground); W.far.pair(ground, ground.userData.lod[1]); const v = vaultGeo(k, W.vaults[k]); if (v) rockMesh(g, v, k, W, 'vault'); W.lods.push({ x: g.position.x, z: g.position.z, r: 18, set: d => { const q = ground.userData.lod[d < [10, 50, 90][W.now] ? 0 : 1]; if (ground.geometry !== q) ground.geometry = q; } }); return new Site(k, g, W, level); };
/** one islet alone, with what stands on it: the first flight passes over the smallest one */
export function* buildingIslet(W, level, k) { open(W); yield* islets(W, level, { [k]: yield* raising(W, level, k) }); }
/** those of the open sea and of the islets: they lean on no island. there: the islets that stand already */
export function* buildingWonders(W, level, there = new Set()) { open(W); const lands = {}; for (const k in ISLET_POS) if (!there.has(k)) lands[k] = yield* raising(W, level, k);
  yield* islets(W, level, lands); yield* buildingLands(W, level); yield* buildingBeasts(W, level);
  // the rope of the balloon
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(26 * 3), 3)); const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: CABLE })); m.frustumCulled = false; W.group.add(m); const an = V(ISLET_POS.tiny[0] + 4.2, 0.9, ISLET_POS.tiny[1] - 1); W.ups.push(() => { const b = W.balloon?.at; if (!b) return; here.balloon = V(b[0], b[1] + 5, b[2]); const p = g.attributes.position; for (let i = 0; i < 26; i++) { const k = i / 25; p.setXYZ(i, lerp(an.x, b[0], k), lerp(an.y, b[1], k) - Math.sin(Math.PI * k) * 2.2, lerp(an.z, b[2], k)); } p.needsUpdate = true; }); }
}
export { P as PLACES, SHAPES, ISLES };
