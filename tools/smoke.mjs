// Opens the site exactly as it will be served (site/, made by tools/pages.mjs) and makes sure that nothing is broken: the title is drawn, and every island and every challenge starts and is drawn, without an error and without calling another address.
// node tools/smoke.mjs [title,forge,defi=forge,...]   Exit code 1 if anything fails.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const root = new URL('..', import.meta.url).pathname, site = (process.env.SITE_DIR || root + 'site').replace(/\/?$/, '/'), base = new URL(JSON.parse(fs.readFileSync(root + 'package.json', 'utf8')).homepage).pathname.replace(/\/?$/, '/'), W = 480, H = 270;
const isles = ['forge', 'phares', 'ancre', 'fourches', 'jumeaux', 'genesis', 'pali', 'observatoire'], list = process.argv[2]?.split(',') || ['title', 'express', ...isles, ...isles.map(k => 'defi=' + k)];
const type = { html: 'text/html; charset=utf-8', jpg: 'image/jpeg', md: 'text/markdown; charset=utf-8' };
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(base, '').replace(/^$|(?<=\/)$/, 'index.html'); if (!q.url.startsWith(base) || !/^(express\/)?[\w.-]+$/.test(f) || !fs.existsSync(site + f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[f.split('.').pop()] || 'text/plain'); r.end(fs.readFileSync(site + f)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const home = `http://127.0.0.1:${server.address().port}`;
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
/** How much the picture varies: near 0 when the screen is one flat color. */
const spread = async (p, png) => p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 27; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data, L = []; for (let k = 0; k < d.length; k += 4) L.push(d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1); const m = L.reduce((a, v) => a + v, 0) / L.length; return Math.sqrt(L.reduce((a, v) => a + (v - m) ** 2, 0) / L.length); }, 'data:image/png;base64,' + png.toString('base64'));
async function open(id, n) {
  const errs = [], lang = n % 2 ? 'en' : 'fr', cx = await b.newContext({ viewport: { width: W, height: H } }), p = await cx.newPage(), t0 = Date.now(); let v = 0, stop; const broken = new Promise((_, no) => { stop = no; }); broken.catch(() => {});
  p.on('console', m => { if (m.type() === 'error' && !/GPU stall|swiftshader|GroupMarker|favicon/i.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => { errs.push(String(e.stack || e)); stop(new Error('stopped at the first error')); }); p.on('request', r => { const u = r.url(); if (!u.startsWith(home) && !/^(data|blob):/.test(u)) errs.push('calls another address: ' + u); });
  try {
    await p.goto(id === 'express' ? `${home}${base}express/?q=low&lang=${lang}&test=1` : `${home}${base}?q=low&lang=${lang}` + (id === 'title' ? '' : '&test=1#' + id), { timeout: 60000 }); // the short version is opened by its own page, the one that is shared
    const ready = id === 'title' ? "window.__game?.clock&&document.querySelector('#title')" : id === 'express' ? 'window.__game?.ctx?.xp' : id.startsWith('defi=') ? 'window.__game?.ctx?.defi' : "window.__game?.mode==='level'"; await Promise.race([broken, p.waitForFunction(`window.__lastError||(${ready})`, null, { timeout: 90000 })]);
    const t = await p.evaluate('__game.time'); await Promise.race([broken, p.waitForFunction(t => window.__lastError || window.__game.time > t + 1.2, t, { timeout: 90000 })]); // a few moments of play, really drawn
    await p.evaluate("document.head.insertAdjacentHTML('beforeend','<style>html,body,#view{background:#000!important}body>:not(#view){display:none!important}</style>')"); v = await spread(p, await p.screenshot({ timeout: 60000 })); if (v < 6) errs.push(`the picture is almost one flat color (${v.toFixed(1)})`);
    const e = await p.evaluate('window.__lastError'); if (e) errs.push(e);
  } catch (e) { errs.push(String(e.message || e)); }
  await cx.close().catch(() => {}); console.log(`${errs.length ? 'FAIL' : 'ok  '} ${id.padEnd(18)} ${lang}  picture ${v.toFixed(0).padStart(3)}  ${((Date.now() - t0) / 1000).toFixed(0)}s`); for (const e of [...new Set(errs)].slice(0, 5)) console.log('     ' + e.slice(0, 1200)); return errs.length;
}
let fail = 0, k = 0; await Promise.all([0, 1].map(async () => { while (k < list.length) { const i = k++; if (await open(list[i], i) && await open(list[i], i)) fail++; } })); // a second try, so that one slow start does not stop a publication
await b.close(); server.close(); console.log(fail ? `${fail} of ${list.length} FAILED` : `all ${list.length} fine`); process.exit(fail ? 1 : 0);
