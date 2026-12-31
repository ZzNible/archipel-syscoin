// Bundles the game. Two shapes of the same page, both made from src/index.html:
//   build(name)  ONE self-contained file in dist/: code, font, styles and the picture of the first screen are inside
//   site(o)      what is sent over the network: a light page with the first screen only, and the code of the game in a file of its own (tools/pages.mjs writes them)
import * as esbuild from 'esbuild';
import crypto from 'node:crypto'; import fs from 'node:fs';
import { WORDS, home, noise, tongue } from '../src/start/words.js';
import { workerText } from './worker_text.mjs';
const root = new URL('..', import.meta.url).pathname, watch = process.argv.includes('--watch'), FONT = 'assets/fonts/google-sans-flex-rounded.woff2';
const text = f => fs.readFileSync(root + f, 'utf8'), data = (f, type) => `data:${type};base64,${fs.readFileSync(root + f).toString('base64')}`, webp = n => data(`assets/start/${n}.webp`, 'image/webp'), safe = js => js.replace(/<\/script/gi, '<\\/script');
/** the first two files dress the first screen, the others the game */
const EARLY = ['base', 'start'], GAME = ['lesson', 'menus', 'plan', 'play'], css = list => list.map(n => text(`src/css/${n}.css`)).join('\n'), slim = async s => (await esbuild.transform(s, { loader: 'css', minify: true, target: 'es2021' })).code.trim();
const face = src => `@font-face{font-family:'Google Sans Flex Rounded';font-weight:300 900;font-display:swap;src:url(${src}) format('woff2')}`;

/** what the first screen says and draws as the game does, taken from the files of the game, so that there is only one place to change it */
async function shared() {
  const load = async f => import('data:text/javascript;base64,' + Buffer.from((await esbuild.transform(text(f), { loader: 'js' })).code).toString('base64')), two = (f, k) => { const l = [...text(f).matchAll(new RegExp(`\\b${k}: '([^']+)'`, 'g'))].map(m => m[1]); if (l.length !== 2) throw new Error(`${f}: ${k} is expected once in French and once in English`); return l; };
  const order = /export const ORDER = (\[[^\]]+\])/.exec(text('src/world.js'))[1].match(/\w+/g), { TALE } = await load('src/content/voyage.js'), { text: xp } = await load('src/express/text.js'), { rich } = await load('src/core/ui_text.js'), art = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${new RegExp(`\\b${k}: '([^']+)'`).exec(text('src/core/ui_art.js'))[1]}</svg>`;
  return { isles: order.map(k => [k, ...two(`src/levels/${k}_text.js`, '_name')]), dares: Object.fromEntries(order.map(k => [k, two(`src/defis/${k}.js`, '_title')])), tale: { fr: TALE.fr.map(rich), en: TALE.en.map(rich) }, xp: ['a1', 'a2', 'a2b'].map(k => ({ fr: rich(xp.fr[k]), en: rich(xp.en[k]) })), next: art('next'), snd: [art('snd'), art('mute')] };
}
/** the first screen as it stands in the page: in French, with the voyage first. Its script (src/start/start.js) follows it at once, and knows who comes. pic(name): address of a picture */
async function first({ shots, pic }) {
  const G = { ...await shared(), shots, ...(shots ? {} : { face: pic('nova') }) }, W = WORDS.fr, r = await esbuild.build({ entryPoints: [root + 'src/start/start.js'], bundle: true, format: 'iife', target: 'es2019', minify: true, charset: 'utf8', write: false, define: { GAME: JSON.stringify(G) } });
  return `<div id="boot"><div class="s-tiny"></div><div class="s-pics" aria-hidden="true"><div class="s-pic"><picture class="s-zoom"><source media="(orientation:landscape)" srcset="${pic('poster-wide')}"><img src="${pic('poster-tall')}" alt="" fetchpriority="high"></picture></div></div><div class="hero" id="hello"><div class="lk">${home(W, {}, G.next)}</div><div class="cap">${noise(W, true, G.snd)}${tongue(W)}</div></div><p class="sr" role="status"></p></div>\n<script>${safe(r.outputFiles[0].text.trim())}</script>`;
}
/** the code of the game. It starts once the first screen has been painted; without a first screen, at once */
async function code(o = {}) { const r = await esbuild.build({ entryPoints: [root + 'src/main.js'], bundle: true, format: 'iife', target: 'es2021', write: false, minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', loader: { '.css': 'text' }, plugins: [workerText(root)], preserveSymlinks: true, ...o }); return r.outputFiles[0].text; }
const begin = (js, before = '') => `(f=>window.__start?__start.run(f):f())(()=>{${before}${js}});`;
/** a function, so that nothing in the text is read as a pattern */
const fill = (o, html = text('src/index.html')) => Object.entries(o).reduce((h, [k, v]) => { if (!h.includes(k)) throw new Error(`src/index.html has lost ${k}`); return h.replace(k, () => v); }, html.replace(/<!-- written by[^>]*-->\n/, ''));

export async function build(outName = 'index.html') {
  const [js, start] = await Promise.all([code(), first({ shots: false, pic: webp })]);
  const html = fill({ '<!--HEAD-->': '', '/*CSS*/': `${face(data(FONT, 'font/woff2'))}\n${css([...EARLY, ...GAME])}`, '<!--START-->': start, '<!--GAME-->': `<script>${safe(begin(js))}</script>` });
  fs.mkdirSync(root + 'dist', { recursive: true }); fs.writeFileSync(root + 'dist/' + outName, html);
  console.log('built dist/' + outName, (html.length / 1024).toFixed(0) + ' KB'); return html;
}
/** the letters that the device already has, stretched to the measures of ours (Roboto, then Arial; regular, then bold): the words are there at once, and when the font arrives no line moves */
const near = [['xr', [['Roboto', 'Roboto Regular', 'Roboto-Regular'], 103.5, 93.3, 27.6], [['Roboto Bold', 'Roboto-Bold'], 106.6, 90.6, 26.8]], ['xa', [['Arial', 'ArialMT', 'Liberation Sans'], 103, 93.8, 27.8], [['Arial Bold', 'Arial-BoldMT', 'Liberation Sans Bold'], 99.4, 97.2, 28.8]]];
const NEAR = near.map(([f, ...two]) => two.map(([names, size, up, down], i) => `@font-face{font-family:${f};font-weight:${i ? '600 900' : '300 599'};src:${names.map(n => `local('${n}')`)};size-adjust:${size}%;ascent-override:${up}%;descent-override:${down}%;line-gap-override:0%}`).join('')).join('') + `html:root{--font:'Google Sans Flex Rounded',${near.map(n => n[0])},system-ui,sans-serif}`;
/** the site: { page(up, head): the light page, up: the way back to the root ('' or '../'); files: { name: content } } */
export async function site() {
  const style = await slim(css(GAME)), js = begin(await code({ minifyIdentifiers: true }), `{const s=document.createElement("style");s.textContent=${JSON.stringify(style)};document.head.append(s)}`), name = `game.${crypto.createHash('sha256').update(js).digest('hex').slice(0, 10)}.js`, early = await slim(css(EARLY));
  const page = async (up, head = '') => {
    const start = await first({ shots: true, pic: n => `${up}start/${n}.webp` }), font = `${up}start/font.woff2`, tiny = `#boot{--tiny:url(${webp('tiny-wide')})}@media(orientation:portrait){#boot{--tiny:url(${webp('tiny-tall')})}}`;
    return fill({ '<!--HEAD-->': `${head}<link rel="preload" as="font" type="font/woff2" href="${font}" crossorigin>\n<link rel="preload" as="script" href="${up}${name}" fetchpriority="low">\n<script defer src="${up}${name}" onerror="window.__start?__start.miss(this):__miss=this"></script>\n`, '/*CSS*/': `${face(font)}${NEAR}${early}${tiny}`, '<!--START-->': start, '<!--GAME-->\n': '' });
  };
  const files = { [name]: js, 'start/font.woff2': fs.readFileSync(root + FONT) }; for (const f of fs.readdirSync(root + 'assets/start')) if (f.endsWith('.webp') && !f.startsWith('tiny')) files['start/' + f] = fs.readFileSync(root + 'assets/start/' + f);
  return { page, files };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { await build(); if (watch) fs.watch(root + 'src', { recursive: true }, () => build().catch(e => console.error(e.message))); }
