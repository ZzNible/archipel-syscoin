// How long the game takes to be made, work by work, and the processor time of its main thread: the number that hardly depends on what else the machine is doing. For what a player sees, and when: tools/start.mjs
// node tools/boot.mjs [--q high,medium,low] [--times 2] [--page dist/index.html] [--add '&nr'] [--real] [--alone] [--over 12] [--profile] = the heaviest functions
//   a game made of works (core/works.js): time, longest piece and number of pieces of each, then every piece longer than --over ms by its name. An older one: the steps of its loading screen
//   everything is made at once, as in the tests. --real: in the order and in the small pieces of a real start, until the last work (?test=1&real=1). --alone: the other test browsers stand still for a moment, for exact pieces
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; import { alone } from './alone.mjs'; import { record } from './profile.mjs';
const A = process.argv.slice(2), has = n => A.includes('--' + n), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, nm = `boot-${process.pid}.html`, page = opt('page') || 'dist/' + nm, over = +opt('over', 12); if (!opt('page')) await build(nm); await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
for (const q of opt('q', 'high,medium,low').split(',')) for (let i = 0; i < +opt('times', 1); i++) {
  const go = has('alone') ? await alone() : () => {}, b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log('ERR', e.stack)); const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); const stop = has('profile') ? await record(cdp) : null;
    await p.goto('file://' + path.resolve(page) + `?test=1${has('real') ? '&real=1' : ''}&q=${q}&lang=fr${opt('add') || ''}`); await p.waitForFunction(real => window.__lastError || window.__game?.clock && !(real && __game.works?.list?.length), has('real'), { timeout: 90000 });
    const M = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])), r = await p.evaluate(() => { const g = window.__game, s = [...(g.steps || [])], w = g.world?.steps; if (w) s.splice(s.findIndex(x => x[0] === 56), 0, ...w); return { s, works: g.works?.log || null, clock: Math.round(g.clock || performance.now()), e: window.__lastError }; }); go(); let t = 0;
    console.log(`${q.padEnd(7)} ready at ${r.clock} ms | processor of the main thread ${Math.round(M.TaskDuration * 1000)} ms, memory ${Math.round(M.JSHeapUsedSize / 1048576)} MB${r.e ? ` | ERROR ${r.e}` : ''}`); if (r.s.length) console.log('  steps [ms]:', r.s.map(([k, v]) => { const d = v - t; t = v; return `${k} ${d}`; }).filter(x => !/ \d$/.test(x)).join(' · '));
    if (r.works) { const W = r.works, sum = k => W.reduce((a, w) => a + w[k], 0), long = W.filter(w => w[2] > over).sort((a, z) => z[2] - a[2]); console.log(`  ${W.length} works, ${sum(1)} ms in ${sum(3)} pieces [ms/longest/pieces]:`, W.map(w => `${w[0]} ${w[1]}/${w[2]}/${w[3]}`).join(' · ')); console.log(long.length ? `  longer than ${over} ms: ${long.map(w => `${w[0]} ${w[2]}${w[4] ? ` (${w[4]})` : ''}`).join(' · ')}` : `  no piece longer than ${over} ms`); }
    if (stop) console.log(await stop(+opt('n', 40)));
  } finally { go(); await b.close(); }
}
if (!opt('page')) fs.rmSync('dist/' + nm, { force: true }); process.exit(0);
