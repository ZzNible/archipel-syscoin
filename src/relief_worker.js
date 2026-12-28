// The other thread of the reliefs (see world_quarry.js). It says first how high the ground is everywhere, then it makes the grounds, the one that is wanted most before the others, and the bed of the sea when it is asked for. The noise that all materials share is made here too.
import { FINE, gridOf, grounding, vaulting, pack, unpack } from './world_relief.js';
import { bedding } from './world_bed.js';
import { drain } from './core/works.js';
import { noiseTile } from './core/noise.js';
let list = [], going = false;
const buffers = o => o ? Object.values(o).filter(v => ArrayBuffer.isView(v)).map(v => v.buffer) : [];
const done = ({ k, step, bed, without, grain }) => { if (grain) { const T = noiseTile(); return void postMessage({ grain: T }, [T.buffer]); } if (bed) { const B = drain(bedding(bed, without)); return void postMessage({ bed: B }, buffers(B)); } if (!step) return void postMessage({ k, G: pack(gridOf(k)) }); const R = drain(grounding(k, step)), V = drain(vaulting(k)); postMessage({ k, R, V, bare: gridOf(k).bare }, [...new Set([...buffers(R), ...buffers(V)])]); };
/** between two lands, a new order may come in */
const go = () => { if (going || !list.length) return; going = true; setTimeout(() => { going = false; const j = list.shift(); if (j) done(j); go(); }, 0); };
onmessage = ({ data }) => { if (data.G) return void unpack(data.G); if (data.bed) { const i = list.findIndex(j => !j.bed); list.splice(i < 0 ? list.length : i, 0, { bed: data.bed, without: data.without }); /* before the lands, behind a bed that was asked for earlier: the answers go back in this order */ } if (data.jobs) { FINE.level = data.level; list = data.jobs; } if (data.first) { const f = list.filter(j => j.k === data.first); list = [...f, ...list.filter(j => !f.includes(j))]; } go(); };
postMessage({ here: true });
