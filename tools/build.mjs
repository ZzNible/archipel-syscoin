// Bundles the game into ONE self-contained HTML file (code, fonts and styles inlined).
import * as esbuild from 'esbuild';
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname, watch = process.argv.includes('--watch');
const b64 = p => fs.readFileSync(root + 'node_modules/@fontsource-variable/' + p).toString('base64');
const face = (fam, file, w, range = '') => `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format('woff2');${range}}`;
// Syne draws small old-style figures (80 reads like 8o): figures come from Figtree instead
const fonts = () => face('Syne Variable', 'syne/files/syne-latin-wght-normal.woff2', '400 800', 'unicode-range:U+0-2F,U+3A-FFFF') + face('Figtree Variable', 'figtree/files/figtree-latin-wght-normal.woff2', '300 900');
export async function build(outName = 'index.html') {
  const r = await esbuild.build({ entryPoints: [root + 'src/main.js'], bundle: true, format: 'iife', target: 'es2021', write: false, minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', loader: { '.css': 'text' }, alias: { postprocessing: root + 'tools/stub-postprocessing.js' } });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync(root + 'src/index.html', 'utf8').replace('/*FONTS*/', () => fonts()).replace('/*CSS*/', () => fs.readFileSync(root + 'src/style.css', 'utf8')).replace('/*JS*/', () => js);
  fs.mkdirSync(root + 'dist', { recursive: true }); fs.writeFileSync(root + 'dist/' + outName, html);
  console.log('built dist/' + outName, (html.length / 1024).toFixed(0) + ' KB'); return html;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { await build(); if (watch) fs.watch(root + 'src', { recursive: true }, () => build().catch(e => console.error(e.message))); }
