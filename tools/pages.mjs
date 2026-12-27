// Builds the public site in site/: the game, the page that opens its two-minute version, their preview cards for shared links, and the licenses.
// node tools/pages.mjs   (the public address comes from "homepage" in package.json)
import fs from 'node:fs'; import { build } from './build.mjs';
const root = new URL('..', import.meta.url).pathname, pkg = JSON.parse(fs.readFileSync(root + 'package.json', 'utf8')), url = pkg.homepage.replace(/\/?$/, '/'), version = pkg.version + (process.env.GITHUB_SHA ? '+' + process.env.GITHUB_SHA.slice(0, 7) : ''); // tells which commit is online
const title = 'Archipel Syscoin', desc = 'Un jeu 3D communautaire, non officiel : suis un paiement Syscoin jusqu’à ce que plus personne ne puisse l’effacer. An unofficial community 3D game: follow a Syscoin payment until nobody can erase it. FR / EN.';
const meta = { 'og:type': 'website', 'og:url': url, 'og:title': title, 'og:description': desc, 'og:image': url + 'card.jpg', 'og:image:width': '1200', 'og:image:height': '630' };
const card = m => `<link rel="canonical" href="${m['og:url']}">\n` + Object.entries(m).map(([k, v]) => `<meta property="${k}" content="${v}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n';
const tags = `<meta name="version" content="${version}">\n<meta name="express" content="express/">\n` + card(meta); // the game shares the address of the short version when somebody has just played it
const html = (await build()).replace(/<meta name="claude:search"[^>]*>\n/, '').replace('<meta name="theme-color"', () => tags + '<meta name="theme-color"');
fs.rmSync(root + 'site', { recursive: true, force: true }); fs.mkdirSync(root + 'site'); fs.writeFileSync(root + 'site/index.html', html); fs.writeFileSync(root + 'site/.nojekyll', '');
// the short version: an address of its own, so that its link shows its own picture, then the game opens at the right place
const xt = 'Un paiement, trois gestes', xe = 'One payment, three moves', xd = 'Suis un paiement Syscoin jusqu’à ce que plus personne ne puisse l’effacer : deux minutes, dans le navigateur. Follow a Syscoin payment until nobody can erase it: two minutes, in the browser. FR / EN, non officiel, unofficial.', xm = { ...meta, 'og:url': url + 'express/', 'og:site_name': title, 'og:title': `${xt} · ${xe}`, 'og:description': xd, 'og:image': url + 'express/card.jpg' };
fs.mkdirSync(root + 'site/express'); fs.copyFileSync(root + 'assets/express.jpg', root + 'site/express/card.jpg');
fs.writeFileSync(root + 'site/express/index.html', `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${xt} · ${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${xd}">
${card(xm)}<meta name="theme-color" content="#eaf2fb">
<script>location.replace('../' + location.search + '#express');</script>
</head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(#cfe3f7,#f7efe4);font:600 18px/1.4 system-ui,sans-serif"><a href="../#express" style="color:#0f1c3f">${xt} · ${xe}</a></body>
</html>
`);
fs.copyFileSync(root + 'assets/card.jpg', root + 'site/card.jpg'); fs.copyFileSync(root + 'THIRD_PARTY.md', root + 'site/THIRD_PARTY.md'); console.log('site/ ready for', url);
