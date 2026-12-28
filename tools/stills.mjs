// Makes the still pictures of the first screen from the real game, in high quality: assets/start/<name>-wide.webp (1600x900) and <name>-tall.webp (900x1600).
//   node tools/build.mjs && node tools/stills.mjs [poster,tiny,dome,book,pearl,page,twin,nova] [--only wide|tall] [--ss 2] [--keep dir]
//   poster             the boat with the golden pearl at its bow, the islands behind, calm water where the words are
//   tiny               the poster again, a few hundred bytes: its colours are in the page itself, blurred, until the real one is there
//   dome, book, pearl  the three scenes of the story (src/flight_story.js), framed as the game frames them when they begin: the last one melts into the living one
//   page, twin         two moments of the short version (src/express/mine.js): our block over the chain of Syscoin, then the chain of Bitcoin beside it. The living scene goes on from the same picture
//   nova               the small portrait of the one who speaks
// ss: how many times larger they are painted before they are reduced; keep: also writes the large pictures there, as PNG.
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { slot } from './slot.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), OUT = root + 'assets/start/';
const SIZE = { wide: [1600, 900], tall: [900, 1600] };
/** a lesson leaves room for its words, which are as large on every screen: its pictures are framed for a screen of the usual size, and painted finer */
const VIEW = { wide: [1280, 720], tall: [450, 800] }, LESSON = ['page', 'twin'];
/** heaviest file, in bytes */
const MOST = { 'poster-wide': 90e3, 'poster-tall': 70e3, 'page-wide': 90e3, 'twin-wide': 90e3 }, REST = 60e3;

/** runs in the page: the game stands still, and moves only when a picture asks for it */
export const kit = () => {
  const g = window.__game, C = g.camera, V3 = (x = 0, y = 0, z = 0) => g.player.pos.clone().set(x, y, z), S = window.__still = { g, V3, tall: innerHeight > innerWidth, cam: null, sharp: null, focus: null, after: null, sun: null };
  g.renderer.setAnimationLoop(null); g.adapt = () => {}; g.reduced = false; for (const id of ['ui', 'tags']) document.getElementById(id).style.visibility = 'hidden';
  { const old = g.env.update.bind(g.env); g.env.update = (dt, focus) => { S.after?.(); S.cam?.(); if (S.sharp) { g.post.focus(V3(...S.sharp.at), S.sharp); g.post.f.blur = S.sharp.blur; g.post.f.r = S.sharp.range; } return old(dt, S.focus ? V3(...S.focus) : focus); }; }
  /** the hour of the light: 0 morning, 0.26 deep sunset, 1 night of the comet */
  S.hour = h => { const e = g.env; g.nightFor = g.titleLight = () => h; e.target = e.t = h; e.apply(h); e._farAge = 99; };
  /** sec seconds of the life of the game; the last `paint` pictures are really drawn, so that light, shadows and mirror are settled */
  S.run = async (sec, paint = 0) => { const n = Math.max(1, Math.round(sec * 30)); for (let i = 0; i < n; i++) { g.noRender = i < n - paint; g.step(1 / 30, 1 / 30, true); if (window.__lastError) throw new Error(window.__lastError); if (i % 6 === 0) await new Promise(r => setTimeout(r, 0)); } };
  /** the eye stands at p and looks along yaw, the horizon level, through a lens of f degrees; then the frame slides (the view does not turn) until the point `at` is seen at sx, sy (0 to 1) of the picture */
  S.look = ({ p, yaw, f, at, sx = 0.5, sy = 0.5 }) => { const w = innerWidth, h = innerHeight; C.clearViewOffset(); C.position.set(...p); C.up.set(0, 1, 0); C.lookAt(V3(Math.sin(yaw), 0, Math.cos(yaw)).add(C.position)); C.fov = f; C.updateProjectionMatrix(); C.updateMatrixWorld(); const v = V3(...at).project(C); C.setViewOffset(w, h, (v.x * 0.5 + 0.5 - sx) * w, (0.5 - v.y * 0.5 - sy) * h, w, h); C.updateMatrixWorld(); };
  /** where a point of the world falls in the picture, 0 to 1 */
  S.see = q => { const v = V3(...q).project(C); return [+(v.x * 0.5 + 0.5).toFixed(3), +(0.5 - v.y * 0.5).toFixed(3)]; };
  /** the picture, reduced to w x h by halves, on a canvas */
  S.shot = async (w, h) => { g.noRender = false; g.step(1e-3, 1e-3, true); let s = await createImageBitmap(g.renderer.domElement), W = s.width, H = s.height; do { W = Math.max(w, Math.ceil(W / 2)); H = Math.max(h, Math.ceil(H / 2)); const n = document.createElement('canvas'); n.width = W; n.height = H; const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); s = n; } while (W > w || H > h); return s; };
  S.file = (c, type, q) => new Promise(ok => c.toBlob(async b => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let j = 0; j < u.length; j += 32768) s += String.fromCharCode.apply(0, u.subarray(j, j + 32768)); ok(btoa(s)); }, type, q));
};

/** the staging of each picture, also in the page */
const story = i => `async () => { const S = window.__still, { g } = S, T = g.story, port = g.spawn(); g.ui.hideTitle(); S.hour(0.26); T.scene(0, port); if (${i}) T.scene(${i}, port); const st = g.player.g.pay.state; if (${i} === 2) st.up = 1; await S.run(3.6); g.camera.clearViewOffset(); T.t = 0; await S.run(0.16, 5); S.after = () => { T.t = 0; }; }`;
/** the short version, stopped where it goes on after n sentences: time passes, but whoever waits for it waits for ever */
const lesson = n => `async () => { const S = window.__still, { g } = S; g.ui.hideTitle(); g.express.start(1); const C = Object.getPrototypeOf(g.ctx); C.wait = () => new Promise(() => {}); g.express.from(${n}); g.scene.traverse(o => { if (o.hope) { o.hope.visible = false; o.hope.k = () => {}; } }); /* the dotted threads come with the living scene */ S.hour(g.env.target); await S.run(4, 5); }`;
export const SCENES = {
  poster: String(async () => {
    const S = window.__still, { g, V3, tall } = S, P = g.player, pay = P.g.pay, st = pay.state, [pearl, , , halo] = pay.children, k = P.g.scale.x, nacre = pearl.material;
    // the eye stands D metres from the lighthouses, looks along v and is y metres high; the pearl is d metres away in the direction v + to, `up` metres above the eye, and is seen at sx, sy; the boat is turned by a degrees; the hour and the side of the sun
    const K = S.K = { isle: 'phares', y: 7, f: 50, sun: -0.15, hour: 0.3, blur: 0.05, big: 1.75, ...(tall ? { D: 104, v: 1.75, to: -0.06, d: 8.3, up: 1.85, sx: 0.43, sy: 0.118, a: 28, wing: 0.28 } : { D: 93, v: 1.6, to: -0.29, d: 4.45, up: 1, sx: 0.735, sy: 0.40, a: 21, wing: 0.23 }) };
    S.set = () => { g.env.sunAz = K.sun; S.hour(K.hour); const I = g.world.isles[K.isle].pos, to = K.v + K.to, e = S.eye = [I.x - Math.sin(K.v) * K.D, K.y, I.z - Math.cos(K.v) * K.D], q = S.pearl = [e[0] + Math.sin(to) * K.d, K.y + K.up, e[2] + Math.cos(to) * K.d], yaw = to + Math.PI - K.a * Math.PI / 180, z = pay.position.z * k, p = [q[0] - Math.sin(yaw) * z, q[1] - (0.792 + pay.position.y) * k, q[2] - Math.cos(yaw) * z]; S.boat = { yaw, p }; S.focus = p; S.sharp = { at: q, range: 3, blur: K.blur }; P.place(V3(...p), yaw); }; S.set();
    for (const o of [...g.world.group.children]) if (/^(birds|swallows|pools)$/.test(o.name)) o.removeFromParent(); // a gull is a speck beside the words, a pond a white stroke on the far shore
    // the boat rests on the air, held there by hand instead of running along the loop of the title
    g.flight.cine.title = (dt, t) => { const B = S.boat; P.bank = P.pitch = P.roll = P.boosting = P.climbing = 0; P.yaw = B.yaw; P.pos.set(...B.p); P.speed = 9; P.heading(); P.g.rotation.set(0, P.yaw, 0); P.show(dt, t); return P.pos; };
    // a pearl seen from near: a wide satin sheen around its small window of light, a warm edge, and a thin golden breath behind it
    nacre.fragmentShader = nacre.fragmentShader.replace('if (uSign > 0.0) c = signed_', '{ float s_ = max(dot(reflect(v, n), uKeyDir), 0.0), r_ = 1.0 - clamp(-dot(v, n), 0.0, 1.0); c += vec3(1.0, 0.94, 0.80)*(pow(s_, 11.0)*0.38 + pow(s_, 45.0)*0.40) + vec3(1.0, 0.74, 0.40)*r_*r_*r_*0.30; } if (uSign > 0.0) c = signed_'); nacre.needsUpdate = true;
    const aura = halo.clone(); aura.material = halo.material.clone(); aura.material.blending = 1; aura.material.color.set('#ffb62e'); aura.renderOrder = -1; pay.add(aura);
    S.after = () => { st.rise = st.up = 1; pearl.position.y = 0.792; pearl.scale.setScalar(K.big); halo.position.y = aura.position.y = 0.80; halo.scale.setScalar(1.5 * K.big); halo.material.opacity = 0.3; aura.scale.setScalar(1.09 * K.big); aura.material.opacity = 0.85; nacre.uniforms.uG.value = 1.62; nacre.uniforms.uGlow.value = 0.06; for (const f of P.g.tips) f.p.rotation.set(0.30, 0, f.s * K.wing); };
    S.cam = () => S.look({ p: S.eye, yaw: K.v, f: K.f, at: S.pearl, sx: K.sx, sy: K.sy }); await S.run(2.5); await S.run(0.16, 5);
  }),
  dome: story(0), book: story(1), pearl: story(2), page: lesson(2), twin: lesson(3),
};
/** the bust of the one who speaks, on the ground of the bubbles */
const FACE = String(async n => {
  const S = window.__still, { g } = S, d = document.createElement('div'); document.getElementById('ui').style.visibility = ''; document.body.append(d); g.ui.say('…', { name: 'Nova', color: '#1f5eff' }); g.renderer.setAnimationLoop(() => g.loop());
  let L = null; for (let i = 0; i < 600 && !L; i++) { await new Promise(r => setTimeout(r, 100)); L = document.querySelector('#dlg [data-pics]')?.dataset.pics.split(' '); } if (!L) throw new Error('no portrait');
  const c = document.createElement('canvas'), x = c.getContext('2d'), a = 160 * Math.PI / 180, r = n / 2 * (Math.abs(Math.sin(a)) + Math.abs(Math.cos(a))), l = x.createLinearGradient(n / 2 - Math.sin(a) * r, n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, n / 2 - Math.cos(a) * r); c.width = c.height = n; l.addColorStop(0, '#dbebff'); l.addColorStop(1, '#8dbcff'); x.fillStyle = l; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = 'high';
  for (const u of L.slice(0, 2)) { const im = new Image(); im.src = u; await im.decode(); x.drawImage(im, 0, 0, n, n); } return S.file(c, 'image/webp', 0.82);
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, only = opt('only', ''), ss = +opt('ss', 2), keep = opt('keep', ''), page = opt('page', root + 'dist/index.html'), want = (args[0] || 'poster,tiny,dome,book,pearl,page,twin,nova').split(',');
  const pw = createRequire('/opt/')('playwright'); await slot(); fs.mkdirSync(OUT, { recursive: true }); if (keep) fs.mkdirSync(keep, { recursive: true });
  for (const name of want) for (const form of name === 'nova' ? ['wide'] : ['wide', 'tall']) {
    if (only && only !== form && name !== 'nova') continue; const t0 = Date.now(), [w, h] = SIZE[form], [vw, vh] = (LESSON.includes(name) ? VIEW : SIZE)[form], b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
    try {
      const p = await (await b.newContext({ viewport: { width: vw, height: vh } })).newPage(); p.on('pageerror', e => console.error(e.stack)); p.setDefaultTimeout(240000);
      if (name === 'tiny') {
        const d = Buffer.from(await p.evaluate(async ([src, w, h]) => { const i = new Image(); i.src = src; await i.decode(); let s = i, W = i.width, H = i.height; do { W = Math.max(w, W >> 1); H = Math.max(h, H >> 1); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); s = c; } while (W > w || H > h); return s.toDataURL('image/webp', 0.55).split(',')[1]; }, [`data:image/webp;base64,${fs.readFileSync(`${OUT}poster-${form}.webp`).toString('base64')}`, w / 50, h / 50]), 'base64');
        fs.writeFileSync(`${OUT}tiny-${form}.webp`, d); console.log(`tiny-${form}.webp ${d.length} bytes`); continue;
      } await p.addInitScript(() => { let s = 20261228; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }); // the same picture every time
      await p.goto(pathToFileURL(page).href + '?test=1&q=high&lang=fr'); await p.waitForFunction('window.__game?.clock||window.__lastError'); await p.evaluate(`(${kit})()`);
      if (name === 'nova') { const d = Buffer.from(await p.evaluate(`(${FACE})(112)`), 'base64'); fs.writeFileSync(OUT + 'nova.webp', d); console.log(`nova.webp ${(d.length / 1024).toFixed(1)} kB`); continue; }
      await p.evaluate(ss => { const g = window.__still.g; g.ratio = () => ss; g.resize(); }, ss * w / vw); await p.evaluate(`(${SCENES[name]})()`); await p.evaluate(async ([w, h]) => { window.__still.c = await window.__still.shot(w, h); }, [w, h]);
      if (keep) fs.writeFileSync(path.join(keep, `${name}-${form}.png`), Buffer.from(await p.evaluate(() => window.__still.file(window.__still.c, 'image/png')), 'base64'));
      // the best quality whose file is light enough
      const most = MOST[`${name}-${form}`] || REST; let lo = 0.3, hi = 0.95, best = null; for (let i = 0; i < 8; i++) { const q = (lo + hi) / 2, d = Buffer.from(await p.evaluate(q => window.__still.file(window.__still.c, 'image/webp', q), q), 'base64'); if (d.length <= most) { best = [d, q]; lo = q; } else hi = q; } if (!best) throw new Error(`${name}-${form} is too heavy`);
      fs.writeFileSync(`${OUT}${name}-${form}.webp`, best[0]); console.log(`${name}-${form}.webp ${(best[0].length / 1024).toFixed(1)} kB, quality ${best[1].toFixed(2)}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    } finally { await b.close(); }
  }
  process.exit(0);
}
