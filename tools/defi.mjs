// Robot for the challenges: plays by following g.hint, with a chosen skill (reaction time, precision, wrong choices).
// node tools/defi.mjs <id> [--skill 0.35,0.65,0.9] [--seeds 1,2,3] [--size 1280x720] [--mobile] [--lang fr|en] [--shots 8 (pictures along the first game)] [--tag x] [--q high] [--log]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, has = n => A.includes('--' + n);
const id = A[0], mobile = has('mobile'), [W, H] = (opt('size') || (mobile ? '390x844' : '1280x720')).split('x').map(Number), lang = opt('lang', 'fr'), tag = opt('tag', process.pid), skills = opt('skill', '0.35,0.65,0.9').split(',').map(Number), seeds = opt('seeds', '1').split(',').map(Number), shots = +opt('shots', 0), dir = opt('out', `shots/defi-${id}${mobile ? '-m' : ''}`);
const out = `defi-${tag}.html`; await build(out); let fail = 0, n = 0; if (shots) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const BOT = (skill, seed) => { // runs inside the page
  const A = window.__game, g = A.ctx, inp = A.input, dom = inp.dom; let a = seed * 7919 + 13; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, N = () => (R() + R() + R() + R() - 2) * 0.9;
  let cur = null, due = 0, noise = 0, bad = false, seen = 0, cool = 0, aim = null; const ev = (type, x, y) => dom.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 7, isPrimary: true, pointerType: 'mouse', bubbles: true, button: 0 }));
  const act = h => { if (h.do) return h.do(); if (h.key) { const k = h.key; if (g._gesture && /^(tap|left|right|up|down)$/.test(k)) return g._gesture(k); return A.onKey(k, { target: document.body }); } if (h.hold) { h.hold.onDown?.(inp); setTimeout(() => h.hold.onUp?.(inp), h.ms || 500); return; } if (h.tap) { if (h.tap.enabled !== false) h.tap.onTap?.(inp); return; } if (h.drag) return A.doHint(h); if (h.dom) return document.querySelector(h.dom)?.click(); };
  window.__bot = { acts: 0, bad: 0, waits: 0 };
  g.on(dt => {
    if (!g.live) return; cool -= dt; let h = A.getHint(); if (!h || h.wait) { cur = null; window.__bot.waits += dt; return; }
    if (h.aim) { const p = A.hintPoint({ point: typeof h.aim === 'function' ? h.aim() : h.aim }); if (!p) return; if (!aim) { aim = { x: innerWidth / 2, y: innerHeight / 2 }; ev('pointerdown', aim.x, aim.y); } const dx = p.x - aim.x, dy = p.y - aim.y, d = Math.hypot(dx, dy), v = (350 + 1500 * skill) * dt, k = d > v ? v / d : 1; aim.x += dx * k + N() * (1 - skill) * 14; aim.y += dy * k + N() * (1 - skill) * 14; ev('pointermove', aim.x, aim.y); if (!h.tap && !h.key && !h.do) return; } else if (aim) { ev('pointerup', aim.x, aim.y); aim = null; }
    if (cool > 0) return; const id = h.id ?? h.tap ?? h.drag ?? h.hold ?? h.key ?? h.dom ?? h.do;
    if (id !== cur) { cur = id; seen = g.time; bad = !!h.bad && R() < (1 - skill) * 0.32; noise = N() * (1 - skill) * 0.2 + (1 - skill) * 0.03; due = 1e9; }
    const react = seen + 0.16 + (1 - skill) * 0.5; if (h.in != null) { if (h.in > 0 || due === 1e9) due = Math.max(g.time + h.in + noise, react); } else due = react;
    if (g.time >= due) { window.__bot.acts++; if (bad) { window.__bot.bad++; act(h.bad); } else act(h); cur = null; cool = 0.1 + (1 - skill) * 0.12; }
  });
};
for (const skill of skills) for (const seed of seeds) {
  const cx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 }), p = await cx.newPage(), errs = []; p.on('console', m => { if (m.type() === 'error' && !/GPU stall|swiftshader|GroupMarker/i.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e.stack || e)));
  try {
    await p.goto('file://' + path.resolve('dist/' + out) + `?test=1&q=${opt('q', 'high')}&lang=${lang}#defi=${id}.${seed}`); await p.waitForFunction('window.__game?.ctx?.defi||window.__lastError', null, { timeout: 90000 }); await p.evaluate('__game.noRender=true;__game.fast=3');
    await p.waitForSelector('#card .foot .btn', { timeout: 60000 }); if (shots && !n) { await snap(p, 'rule'); } await p.click('#card .foot .btn'); await p.evaluate(`(${BOT})(${skill},${seed})`); const t0 = Date.now(), total = await p.evaluate('__game.ctx.total'); let taken = 0;
    while (Date.now() - t0 < 200000) { const s = await p.evaluate(() => ({ err: window.__lastError, live: __game.ctx?.live, over: __game.ctx?.over, k: __game.ctx?.k, card: !!document.querySelector('#card .foot .btn') })); if (s.err) { errs.push(s.err); break; } if (s.over && s.card) break; if (shots && !n && s.live && s.k >= (taken + 0.5) / shots && taken < shots) { taken++; await snap(p, 'p' + String(taken).padStart(2, '0')); } await p.waitForTimeout(shots && !n ? 20 : 120); }
    const r = await p.evaluate(() => { const g = __game.ctx; return g && { points: g.points, hits: g.hits, perfects: g.perfects, misses: g.misses, top: g.top, time: +g.elapsed.toFixed(1), medals: g.defi.medals, bot: window.__bot, over: g.over }; }); if (!r?.over) errs.push('NOT FINISHED'); if (shots && !n) { await p.waitForTimeout(400); await snap(p, 'result'); } n++;
    const rank = r ? r.medals.filter(m => r.points >= m).length : -1; console.log(`${id} ${W}x${H} ${lang} skill ${skill} seed ${seed}: ${errs.length ? 'FAIL' : 'OK'} · ${r?.points} points · ${['no medal', 'bronze', 'silver', 'gold'][rank] || '?'} · hits ${r?.hits} (${r?.perfects} perfect) · misses ${r?.misses} · best combo ${r?.top} · played ${r?.time}/${total} s · bot ${JSON.stringify(r?.bot)}`);
  } catch (e) { errs.push(String(e).slice(0, 300)); console.log(`${id} skill ${skill}: FAIL`); } if (errs.length) { fail++; console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 2500)); } await cx.close();
}
async function snap(p, name) { await p.evaluate('new Promise(r=>{const f=__game.fast;__game.fast=0;__game.noRender=false;requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{r()})))})'); await p.screenshot({ path: `${dir}/${name}.png` }); await p.evaluate('__game.noRender=true;__game.fast=3'); }
await b.close(); fs.rmSync('dist/' + out, { force: true }); process.exit(fail ? 1 : 0);
