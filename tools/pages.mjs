// Builds the public site in site/: the game, its preview card for shared links, and the licenses.
// node tools/pages.mjs   (the public address comes from "homepage" in package.json)
import fs from 'node:fs'; import { build } from './build.mjs';
const root = new URL('..', import.meta.url).pathname, pkg = JSON.parse(fs.readFileSync(root + 'package.json', 'utf8')), url = pkg.homepage.replace(/\/?$/, '/'), version = pkg.version + (process.env.GITHUB_SHA ? '+' + process.env.GITHUB_SHA.slice(0, 7) : ''); // tells which commit is online
const title = 'Archipel Syscoin', desc = 'Un jeu 3D communautaire, non officiel, pour comprendre Syscoin. An unofficial community 3D game about how Syscoin works. FR / EN, huit étapes de cinq minutes, eight five-minute chapters.';
const meta = { 'og:type': 'website', 'og:url': url, 'og:title': title, 'og:description': desc, 'og:image': url + 'card.jpg', 'og:image:width': '1200', 'og:image:height': '630' };
const tags = `<meta name="version" content="${version}">\n<link rel="canonical" href="${url}">\n` + Object.entries(meta).map(([k, v]) => `<meta property="${k}" content="${v}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n';
const html = (await build()).replace(/<meta name="claude:search"[^>]*>\n/, '').replace('<meta name="theme-color"', () => tags + '<meta name="theme-color"');
fs.rmSync(root + 'site', { recursive: true, force: true }); fs.mkdirSync(root + 'site'); fs.writeFileSync(root + 'site/index.html', html); fs.writeFileSync(root + 'site/.nojekyll', '');
fs.copyFileSync(root + 'assets/card.jpg', root + 'site/card.jpg'); fs.copyFileSync(root + 'THIRD_PARTY.md', root + 'site/THIRD_PARTY.md'); console.log('site/ ready for', url);
