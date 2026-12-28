// The voyage as a newcomer lives it: first screen, the sentences read there, the living picture, helm, flight, landing, chapter, recap, take-off, next island, then a second visit.
// It only uses the mouse and the keys. The game runs faster than real time, without drawing (except for the photographs).
// node tools/voyage.mjs [--isles 2] [--size 1280x720 | --mobile] [--lang fr|en] [--shots] [--fast 4] [--max 240]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, has = n => A.includes('--' + n);
const mobile = has('mobile'), [W, H] = (opt('size') || (mobile ? '390x844' : '1280x720')).split('x').map(Number), lang = opt('lang', 'fr'), isles = +opt('isles', 2), max = +opt('max', 240), fast = +opt('fast', 4);
const out = `voyage-${process.pid}.html`, dir = `shots/voyage-${W}x${H}`; await build(out); if (has('shots')) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] }), cx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 }), p = await cx.newPage(), errs = [], log = [];
p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/GPU stall|swiftshader|GroupMarker/i.test(t)) errs.push(t); }); p.on('pageerror', e => errs.push(String(e.stack || e)));
const t0 = Date.now(), M = p.mouse, js = f => p.evaluate(f), wait = ms => p.waitForTimeout(ms), clock = () => js('window.__game?.time||0'); let mark = 0, n = 0, helped = 0;
class Halt extends Error {}
/** one stage of the voyage is over: how long it took, for the player and for this robot */
const done = async what => { const g = await clock(); if (g < mark) mark = 0; /* the page was opened again */ log.push(`${what.padEnd(34)} ${(g - mark).toFixed(0).padStart(4)} s of game   ${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s here`); mark = g; if (has('shots')) { n++; await js('__game.noRender=false;__game.fast=1;new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))'); await p.screenshot({ path: `${dir}/${String(n).padStart(2, '0')}-${what.replace(/[^a-z0-9]+/gi, '-')}.png` }); await js(`__game.noRender=true;__game.fast=${fast}`); } };
const until = async (f, what, s = 40) => { const end = Date.now() + s * 1000; for (;;) { const r = await js(f); if (r) return r; if (errs.length || await js('window.__lastError||""')) throw new Halt('stopped while waiting for: ' + what); if (Date.now() > end || Date.now() - t0 > max * 1000) throw new Halt('never came: ' + what); await wait(70); } };
/** a real click, only where a real finger could press: on screen and not covered by something else */
const press = async sel => { const r = await until(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return 0;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y);return r.width&&x>0&&y>0&&x<innerWidth&&y<innerHeight&&(e===o||e.contains(o))?{x,y}:0})()`, 'a free button ' + sel, 15); await M.move(r.x, r.y); await M.down(); await M.up(); };
const boot = async door => { await p.goto('file://' + path.resolve('dist/' + out) + `?q=low&lang=${lang}`); await until(`document.querySelector('#boot [data-door=${door}]')`, 'the first screen'); };
/** touches a door, reads what is said over the picture, and waits for the living one */
const enter = async door => {
  await press(`#boot [data-door=${door}]`); for (const end = Date.now() + 100000; !await js('window.__start.gone');) { if (errs.length || await js('window.__lastError||""') || Date.now() > end) throw new Halt('the living picture never comes'); if (await js("!!document.querySelector('.s-say:not(.out) .go')")) await p.keyboard.press('Space'); await wait(320); }
  await js(`__game.noRender=true;__game.fast=${fast}`);
};
/** plays a chapter with the hint of the moment, as tools/playtest.mjs does */
const play = async () => {
  let still = 0, last = ''; for (;;) {
    if (Date.now() - t0 > max * 1000) throw new Halt('out of time in ' + await js('__game.level?.id'));
    const s = await js(() => { const g = window.__game, u = g.ui, q = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40) }; }; if (window.__lastError) return { err: window.__lastError }; if (g.mode !== 'level') return { act: 'out' }; const ar = q('#chap .btn'); if (ar) return { act: 'click', sig: 'arrival', ...box(ar) }; const card = q('#card'), dlg = q('#dlg'), sig = [q('#obj')?.textContent, dlg?.querySelector('p')?.textContent, card?.querySelector('h2')?.textContent].join('|');
      if (card) { if (card.querySelector('.stars')) return { act: 'recap' }; const f = card.querySelector('.foot .btn'); if (f) return { act: 'click', sig, ...box(f) }; const a = card.querySelectorAll('.quiz button')[u.quizOk]; return a ? { act: 'click', sig, ...box(a) } : { act: 'wait', sig }; }
      if (dlg && !dlg.classList.contains('wait')) return { act: 'click', sig, dlg: 1, ...box(dlg.querySelector('.go') || dlg) }; const h = g.getHint(); if (!h || h.wait || h.tap && !h.tap.enabled || h.drag && !h.drag.enabled) return { act: 'wait', sig }; const pt = g.hintPoint(h); if (!pt) return { act: 'wait', sig }; const act = h.drag ? 'drag' : h.hold ? 'hold' : h.move ? 'move' : 'click'; return { act, sig, ...pt, to: h.drag ? g.hintPoint({ tap: h.to }) : null, ms: h.ms }; });
    if (s.err) throw new Halt(s.err); if (s.act === 'recap') return; if (s.act === 'out') throw new Halt('the chapter closed by itself'); still = s.sig === last ? still + 1 : 0; last = s.sig; if (still > 70 && still % 30 === 0) { helped++; await p.evaluate('__game.getHint()?.do?.()'); } /* a gesture that asks for good timing, on a machine too slow for it: the help button does it */ if (still > 280) throw new Halt('stuck at ' + s.sig);
    if (s.act === 'wait' || s.x < 0 || s.y < 0 || s.x > W || s.y > H) { await wait(80); continue; } if (s.dlg && still % 2) { await p.keyboard.press('Space'); await wait(40); continue; }
    await M.move(s.x, s.y); if (s.act !== 'move') { await M.down(); if (s.act === 'hold') await wait(s.ms || 700); if (s.act === 'drag') for (let i = 1; i <= 6; i++) { await M.move(s.x + (s.to.x - s.x) * i / 6, s.y + (s.to.y - s.y) * i / 6); await wait(16); } await M.up(); } await wait(s.dlg ? 40 : 100);
  } };
let ok = false; try {
  await boot('voyage'); await done('two doors'); await enter('voyage'); await done('three sentences, living picture');
  for (let i = 0; await js("__game.mode!=='fly'"); i++) { if (i > 110) throw new Halt('the introduction does not end'); if (i % 2) await p.keyboard.press('Space'); else if (await js("!!document.querySelector('#dlg .go')")) await press('#dlg .go'); await wait(90); } await done('introduction');
  for (let i = 0; i < isles; i++) {
    const k = await js('__game.nextKey()'); // the helm answers, then the autopilot does the rest. Every second island nobody touches anything: the boat goes there by itself
    if (i % 2) await until('__game.player.auto||__game.mode==="level"', 'the boat that leaves by itself for ' + k, 20); else if (!mobile) { const y0 = await js('__game.player.yaw'); await p.keyboard.down('ArrowLeft'); await wait(350); await p.keyboard.up('ArrowLeft'); if (Math.abs(await js('__game.player.yaw') - y0) < 0.02) errs.push('the helm does not answer to the arrow keys'); }
    if (await js("__game.mode==='fly'&&!__game.player.auto")) await press('[data-side=auto]'); await until(`__game.mode==='level'&&__game.level.id==='${k}'`, 'the landing on ' + k, 60); await done('flight and landing: ' + k);
    await play(); await until("!document.querySelector('#card .foot.soon')", 'the recap'); await wait(500); await done('chapter: ' + k); if (!await js(`__game.progress.stars['${k}']`)) errs.push('no lantern was kept for ' + k); if (i % 2 && !mobile) await p.keyboard.press('Enter'); else await press('#card .foot .btn');
    await until("__game.mode==='fly'&&!document.querySelector('#card')", 'the take-off from ' + k); await wait(300); await done('recap and take-off: ' + k);
  }
  const nx = await js('__game.nextKey()'); await boot('go'); const t = await js("document.querySelector('#boot [data-door=go]').textContent"), name = await js(`__game.levels['${nx}'].text['${lang}']._name`); if (!(await js('__game.allDone()')) && !t.includes(name)) errs.push(`second visit: the big button says "${t}", not ${name}`); await done('second visit, ready to go on'); await enter('go'); await until("__game.mode==='fly'", 'back at the helm'); await done('back at the helm'); ok = true;
} catch (e) { errs.push(e instanceof Halt ? e.message : String(e.stack || e)); if (has('shots')) await done('stopped here').catch(() => {}); }
const last = await js('window.__lastError||""').catch(() => ''); if (last) errs.push(last);
console.log(`\n=== voyage ${W}x${H} ${lang}, ${isles} islands: ${ok && !errs.length ? 'OK' : 'FAIL'} · ${((Date.now() - t0) / 1000).toFixed(0)} s${helped ? ` · help used ${helped} times` : ''}\n${log.join('\n')}`); if (errs.length) console.log('ERRORS', [...new Set(errs)].slice(0, 6).join('\n').slice(0, 3000));
await b.close(); fs.rmSync('dist/' + out, { force: true }); process.exit(ok && !errs.length ? 0 : 1);
