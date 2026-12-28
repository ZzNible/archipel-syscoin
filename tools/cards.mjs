// Makes the pictures shown with a shared link: assets/card.jpg (the game) and assets/express.jpg (its two-minute version).
// node tools/cards.mjs [card|express] [--out file.jpg] [--at seconds] [--js "code run in the page before the picture"]
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, which = ['card', 'express'].filter(k => A[0] === k || !['card', 'express'].includes(A[0])), nm = `cards-${process.pid}.html`; await build(nm);
const small = 'Projet communautaire, non officiel · Unofficial community project · FR / EN';
const say = { card: ['Archipel Syscoin', 'Un jeu pour comprendre Syscoin', 'A game to understand Syscoin'], express: ['Un paiement, trois gestes', 'Comprendre Syscoin en deux minutes', 'One payment, three moves: Syscoin in two minutes'] };
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
for (const k of which) {
  const p = await (await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.goto('file://' + path.resolve('dist/' + nm) + `?test=1&q=high&lang=fr${k === 'express' ? '#express' : ''}`); await p.waitForFunction('window.__game?.clock||window.__lastError', null, { timeout: 90000 });
  if (k === 'express') await p.evaluate(() => Object.defineProperty(__game.ui, 'clearing', { configurable: true, get: () => [0.52, 0.99, 0.02, 0.98, 0.9] })); /* the scene moves beside the words */
  await p.evaluate(t => new Promise(r => { const g = __game, t0 = g.time; g.noRender = true; const f = () => { const d = g.ui.dlg; if (d?.done) g.ui.$('#dlg')?.click(); if (g.time - t0 >= t) r(); else requestAnimationFrame(f); }; f(); }), +opt('at', k === 'card' ? 3 : 9));
  await p.evaluate(([h, fr, en, small, js]) => {
    const g = __game, busy = /,/.test(h); /* the oven stands behind these words: a denser veil under them */ if (js) (0, eval)(js); const s = document.createElement('style'), d = document.createElement('div'); d.id = 'lk'; d.innerHTML = `<b>${h.replace(', ', ',<br>').replace('Archipel ', 'Archipel<br>')}</b><p>${fr}</p><p>${en}</p><small>${small}</small>`;
    s.textContent = `#ui>*{visibility:hidden!important}.tag{opacity:0!important}#lk{position:fixed;inset:0;z-index:999;display:grid;align-content:end;padding:0 0 46px 64px;color:#0f1c3f;font-family:var(--font);background:${busy ? 'radial-gradient(57% 74% at 23% 62%,#f8fafdd6 0,#f8fafdc4 52%,#f8fafd00 100%),' : ''}radial-gradient(118% 140% at 0% 100%,#f8fafdf7 0,#f8fafde0 30%,#f8fafd75 48%,#f8fafd00 66%)}#lk b{font-size:104px;line-height:.98;letter-spacing:-.045em;font-weight:700;margin-left:-5px}#lk p{font-size:30px;line-height:1.3;font-weight:500;letter-spacing:-.01em;margin:0;color:#33415f}#lk p:nth-of-type(1){margin-top:26px;color:#0f1c3f;font-weight:600}#lk small{font-size:19px;margin-top:20px;color:#5a6884}`; document.head.append(s); document.body.append(d); g.noRender = false;
  }, [...say[k], small, opt('js', '')]);
  await p.evaluate(() => new Promise(r => { let n = 0; const f = () => ++n > 3 ? r() : requestAnimationFrame(f); f(); })); const out = opt('out', `assets/${k}.jpg`); await p.screenshot({ path: out, type: 'jpeg', quality: 88, scale: 'css', timeout: 240000 }); console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB', await p.evaluate('window.__lastError||""')); await p.close();
}
await b.close(); fs.rmSync('dist/' + nm, { force: true });
