// Robot player. It only uses what a player has: clicks, drags, the dialogue and the hint of the moment.
// node tools/playtest.mjs <level|express|all> [--size 1280x720] [--mobile] [--lang fr|en] [--shots] [--from n --to n (only these steps are photographed)] [--out shots/x] [--max 400] [--render] [--script file.mjs]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, has = n => A.includes('--' + n);
const mobile = has('mobile'), [W, H] = (opt('size') || (mobile ? '390x844' : '1280x720')).split('x').map(Number), lang = opt('lang', 'fr'), shots = has('shots'), max = +opt('max', 420), tag = opt('tag', process.pid);
const only = A[0] && !A[0].startsWith('--') ? A[0].split(',') : ['all']; const list = only[0] === 'all' ? ['express', 'forge', 'phares', 'ancre', 'fourches', 'jumeaux', 'genesis', 'pali', 'observatoire'] : only;
const from = +opt('from', 0), to = +opt('to', 999); let k = 0; const outName = `test-${tag}.html`; await build(outName); let fail = 0;
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of list) {
  const dir = opt('out', `shots/${id}${mobile ? '-m' : ''}`); if (shots) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
  const cx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 }), p = await cx.newPage(), errs = [], warns = [];
  p.on('console', m => { const t = m.text(); if (/GPU stall|swiftshader|GroupMarker/i.test(t)) return; if (m.type() === 'error') errs.push(t); else if (m.type() === 'warning') warns.push(t); }); p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.goto('file://' + path.resolve('dist/' + outName) + `?test=1&q=${opt('q', 'high')}&lang=${lang}${shots || has('render') ? '' : '&nr'}#${id}`); await p.waitForFunction('window.__game?.mode==="level"||window.__lastError', null, { timeout: 90000 });
  await p.evaluate('__game.noRender=true;__game.fast=' + (shots && !from ? 1 : 3) + (id === 'express' && !shots ? ';__game.fastDt=1/60;__game.fast=8' : '')); // the short version is played at the exact pace of a phone
  k = 0; const t0 = Date.now(); let still = 0, done = false, lastSig = '', lastAct = '', log = [], stars = 0;
  const snap = async name => { if (!shots) return; k++; if ((k < from || k > to) && !/stuck|offscreen|end/.test(name)) return; await p.evaluate('new Promise(r=>{const g=__game,t=g.time+1.9;g.fast=2;const f=()=>g.time>=t?(g.fast=1,r()):requestAnimationFrame(f);f()})'); await p.evaluate('new Promise(r=>{__game.noRender=false;requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))})'); await p.screenshot({ path: `${dir}/${String(k).padStart(2, '0')}-${name}.png` }); await p.evaluate('__game.noRender=true'); };
  while ((Date.now() - t0) / 1000 < max) {
    const s = await p.evaluate(() => { const g = window.__game, u = g.ui, q = s => document.querySelector(s); const err = window.__lastError; if (g.express.on && g.mode === 'cut') return { mode: 'level', err, act: 'wait', obj: 'on the way' }; if (g.mode !== 'level') return { mode: g.mode, err, stars: g.progress.stars, end: q('#card.xe')?.textContent }; const card = q('#card'), dlg = q('#dlg'); const box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40) }; };
      const base = { mode: 'level', err, obj: q('#obj')?.hidden ? '' : q('#obj')?.textContent, dlg: dlg?.querySelector('p')?.textContent, mist: g.ctx?.mistakes, time: g.ctx?.time };
      if (card) { const b = card.querySelector('.foot .btn'); if (b) return { ...base, act: 'click', what: card.querySelector('.stars') ? 'recap' : 'quiz-next', ...box(b) }; const a = card.querySelectorAll('.quiz button')[u.quizOk]; if (a) return { ...base, act: 'click', what: 'quiz', q: card.querySelector('h2').textContent, ...box(a) }; }
      if (dlg && !dlg.classList.contains('wait')) return { ...base, act: 'click', what: 'dlg', ...box(dlg.querySelector('.go') || dlg) };
      const h = g.getHint(); if (!h) return { ...base, act: 'none' }; if (h.wait) return { ...base, act: 'wait' }; const pt = g.hintPoint(h); if (!pt) return { ...base, act: 'none', bad: 'no point' };
      if (h.tap && !h.tap.enabled || h.drag && !h.drag.enabled) return { ...base, act: 'wait' };
      const kind = h.drag ? 'drag' : h.hold ? 'hold' : h.move ? 'move' : h.slice ? 'slice' : 'click'; return { ...base, act: kind, what: h.dom || kind, ...pt, to: h.drag ? g.hintPoint({ tap: h.to }) : h.slice ? g.hintPoint({ point: h.to }) : null, ms: h.ms }; });
    if (s.err) { errs.push(s.err); break; } if (s.mode !== 'level') { done = id === 'express' ? !!s.end : s.mode === 'fly'; if (s.end) log.push(s.end.replace(/\s+/g, ' ')); stars = s.stars?.[id] || 0; break; }
    const sig = [s.act, s.what, s.obj, s.dlg, s.q].join('|'); if (sig !== lastSig) { log.push(`${s.time?.toFixed(1)}s ${s.act}${s.what ? ':' + s.what : ''} | ${s.obj || ''} | ${(s.dlg || s.q || '').slice(0, 150)}`); if (shots && s.act !== 'wait' && lastAct !== 'wait') await snap(s.what?.replace(/\W+/g, '') || s.act); /* a picture takes two seconds: never between a wait and the touch that must fall right */ lastAct = s.act; lastSig = sig; still = 0; } else still++;
    if (still > (s.act === 'wait' || s.act === 'none' ? 260 : 60)) { errs.push('STUCK at ' + sig); await snap('stuck'); break; }
    if (s.act === 'none' || s.act === 'wait') { await p.waitForTimeout(90); continue; }
    if (s.x < 0 || s.y < 0 || s.x > W || s.y > H) { await p.waitForTimeout(150); if (still > 25) { errs.push(`OFFSCREEN ${s.x | 0},${s.y | 0} ${sig}`); await snap('offscreen'); break; } continue; }
    const M = p.mouse; if (s.act === 'click') { await M.move(s.x, s.y); await M.down(); await M.up(); } else if (s.act === 'hold') { await M.move(s.x, s.y); await M.down(); await p.waitForFunction(t => !window.__game.ctx || window.__game.ctx.time >= t, s.time + (s.ms || 700) / 1000, { timeout: 15000 }).catch(() => {}); await M.up(); } else if (s.act === 'move') await M.move(s.x, s.y); else if (s.act === 'slice') { await M.move(s.x, s.y); await M.down(); await M.move(s.to.x, s.to.y, { steps: 4 }); await M.up(); } else if (s.act === 'drag') { await M.move(s.x, s.y); await M.down(); for (let i = 1; i <= 6; i++) { await M.move(s.x + (s.to.x - s.x) * i / 6, s.y + (s.to.y - s.y) * i / 6); await p.waitForTimeout(16); } await M.up(); }
    await p.waitForTimeout(s.what === 'dlg' ? 40 : 110);
  }
  if (!done && !errs.length) errs.push('TIMEOUT after ' + max + ' s'); if (shots) await snap('end'); const gt = log.at(-1)?.split('s ')[0];
  console.log(`\n=== ${id} ${W}x${H} ${lang}: ${errs.length ? 'FAIL' : 'OK'} · ${stars} lanterns · game time ${gt}s · ${((Date.now() - t0) / 1000).toFixed(0)}s real`); if (has('log') || errs.length) console.log(log.join('\n')); if (errs.length) { fail++; console.log('ERRORS', [...new Set(errs)].slice(0, 6).join('\n').slice(0, 3000)); } if (warns.length) console.log('WARN', [...new Set(warns)].slice(0, 5).join('\n').slice(0, 1200)); await cx.close();
}
await b.close(); fs.rmSync('dist/' + outName, { force: true }); process.exit(fail ? 1 : 0);
