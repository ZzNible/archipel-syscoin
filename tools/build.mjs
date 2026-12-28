// Bundles the game into ONE self-contained HTML file (code, fonts and styles inlined).
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import { workerText } from './worker_text.mjs';
const root = new URL('..', import.meta.url).pathname, watch = process.argv.includes('--watch');
const font = () => `@font-face{font-family:'Google Sans Flex Rounded';font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(root + 'assets/fonts/google-sans-flex-rounded.woff2').toString('base64')}) format('woff2')}`;
const CSS = ['base', 'lesson', 'menus', 'play'], css = () => CSS.map(n => root + `src/css/${n}.css`).filter(p => fs.existsSync(p)).map(p => fs.readFileSync(p, 'utf8')).join('\n');
export async function build(outName = 'index.html') {
  const r = await esbuild.build({ entryPoints: [root + 'src/main.js'], bundle: true, format: 'iife', target: 'es2021', write: false, minifySyntax: true, minifyWhitespace: true, legalComments: 'inline', loader: { '.css': 'text' }, plugins: [workerText(root)] });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync(root + 'src/index.html', 'utf8').replace('/*FONTS*/', () => font()).replace('/*CSS*/', () => (fs.existsSync(root + 'src/style.css') ? fs.readFileSync(root + 'src/style.css', 'utf8') : '') + css()).replace('/*JS*/', () => js);
  fs.mkdirSync(root + 'dist', { recursive: true }); fs.writeFileSync(root + 'dist/' + outName, html);
  console.log('built dist/' + outName, (html.length / 1024).toFixed(0) + ' KB'); return html;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { await build(); if (watch) fs.watch(root + 'src', { recursive: true }, () => build().catch(e => console.error(e.message))); }
