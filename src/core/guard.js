// What may happen to a page while somebody plays: the graphics card takes its context back, the tab is left, another tab of the game saves, shaders are missing. Nothing here belongs to the game itself.
import { bake } from './render_bake.js';
import { bakeMatter } from './matter.js';
import { current, rewrite } from './quality.js';
import { followNow } from './surface.js';
import { KEY } from './save.js';
import { THREE } from './kit.js';
import { Block, Lock } from './stage.js';

/** words that only this file shows */
export const WORDS = {
  fr: { lost: 'L’image revient dans un instant', lostText: 'L’appareil a repris la carte graphique pour autre chose. Ta partie t’attend, rien n’est perdu.', reload: 'Recharger la page', langLive: 'La partie recommencera. Touche encore pour changer de langue.', pad: '**A** fait le geste, les flèches choisissent. **Y** montre quoi faire.' },
  en: { lost: 'The picture will be back in a moment', lostText: 'Your device has taken the graphics card back for something else. Your game is waiting, nothing is lost.', reload: 'Reload the page', langLive: 'The game will start again. Tap once more to change the language.', pad: '**A** does the move, the arrows choose. **Y** shows what to do.' },
};

/** a piece of glass or a lock that fades is drawn by a second copy of its shader: these are never seen, they only keep both copies ready */
let spare = null; const pair = () => { const g = spare = new THREE.Group(), b = new Block(), l = new Lock(); g.add(new Block(), b.fade(0.5), l.set(1).clip(1).fade(0.5)); return g; };
/** ask(renderer) with the picture where things will really be drawn: the lens works on a picture of its own, which needs other shaders than the screen. Returns the materials that were asked for */
const aimed = (app, ask) => { const r = app.renderer, P = app.post, q = current(), old = r.getRenderTarget(), lens = P.on && q.post; if (lens && (!P.all || P.q !== q)) P.build(q); app.lamps?.level(); if (lens) r.setRenderTarget(P.rt); try { return [...ask(r) || [], ...lens ? P.ask() : []]; } finally { r.setRenderTarget(old); } };
/** prepares the shaders of everything in the scene */
export function warm(app) { if (app.noRender || app.lost || app.renderer.getContext().isContextLost()) return; aimed(app, r => { r.compile(app.scene, app.camera); r.compile(spare || pair(), app.camera, app.scene); }); }
/** when the shaders of these materials are made. The renderer has the same in compileAsync(), but stumbles over a material that is thrown away in the meantime: a shader that is gone (the player leaves the lesson) is never ready, and nobody needs it */
const made = (r, L) => new Promise(ok => { const P = L.map(m => r.properties.get(m).currentProgram).filter(Boolean), look = () => P.every(p => !p.program || p.isReady()) ? ok() : setTimeout(look, 15); setTimeout(look, 15); });
/** asks for the shaders of something that will be shown soon. A promise, kept when they are there */
export const ask = (app, root) => app.lost || app.renderer.getContext().isContextLost() ? Promise.resolve() : Promise.race([made(app.renderer, aimed(app, r => r.compile(root, app.camera, app.scene))), new Promise(ok => setTimeout(ok, 8000))]);
/** the first picture of a place: its shaders are asked for, then it is drawn. Kept when it can be seen without a jerk */
export const settle = app => new Promise(ok => { if (app.noRender) return ok(); change(app, () => { app.resize(); app.pictures(2).then(ok); }); });
/** when the graphics card has done all that was asked so far, without stopping the page */
const drained = g => new Promise(ok => { const s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), look = () => { if (s && !g.isContextLost() && g.clientWaitSync(s, 0, 0) === g.TIMEOUT_EXPIRED) return setTimeout(look, 15); g.deleteSync(s); ok(); }; g.flush(); setTimeout(look, 15); });
/**
 * Another level of quality, maybe in the middle of a lesson: nearly every shader changes. The next picture is worked out for the new level but not drawn: the shaders of what it shows are asked for all at once, so that the device makes several at a time while the page still answers;
 * the last picture stays until they are there (never more than some seconds), then the game goes on where it was. done(): what changes the size of the picture, which would wipe it out
 */
let turn = 0; export function change(app, done) {
  const me = ++turn, r = app.renderer, end = () => { if (me !== turn) return; app.waiting = false; if (app.clock) app.clock = performance.now(); done(); }; app.unready = null; followNow(); rewrite(); if (!app.clock || app.noRender || app.lost || r.getContext().isContextLost()) return end();
  app.unready = () => { app.unready = null; app.waiting = true; let L; try { L = aimed(app, () => r.compile({ traverse: f => app.scene.traverseVisible(f), traverseVisible() { /* its lights are those of the scene */ } }, app.camera, app.scene)); } catch (e) { console.error(e); return end(); } Promise.race([Promise.all([made(r, L), drained(r.getContext())]), new Promise(ok => setTimeout(ok, 6000))]).then(end, end); };
}

/** a challenge is being played, or counts down */
const playing = app => !!app.ctx?.defi && (app.ctx.live || !!app.ui.$('#count')) && !app.ui.$('#card');

export function guard(app, store) {
  // ---------- the graphics context goes away, then comes back empty ----------
  const r = app.renderer, dom = r.domElement; let veil = null;
  const cover = () => { if (veil) return; const L = WORDS[app.lang] || WORDS.fr; veil = document.createElement('div'); veil.className = 'card mid quiet'; veil.id = 'lost'; veil.innerHTML = `<div class="sheet" role="alertdialog" aria-label="${L.lost}"><h2>${L.lost}</h2><p>${L.lostText}</p><div class="foot"><button class="btn line">${L.reload}</button></div></div>`; veil.querySelector('button').onclick = () => location.reload(); app.ui.el.append(veil); };
  dom.addEventListener('webglcontextlost', () => { app.lost = true; app.save(); cover(); });
  dom.addEventListener('webglcontextrestored', () => setTimeout(() => {
    if (r.getContext().isContextLost()) return; // gone again
    turn++; app.waiting = false; app.unready = null; // a change of level that was still waiting: everything is made again below
    const P = app.post; P.all = P.mats = P.old = app.sea.ripples = null; /* what they held on the card is already gone */
    try { bake(r, true); bakeMatter(r, true); app.env._farAge = 99; app.resize(); app.lost = false; warm(app); } catch (e) { console.error(e); }
    app.lost = false; app.clock = performance.now(); app._ad = null; veil?.remove(); veil = null; if (playing(app)) app.ui.pause();
  }, 40));
  // ---------- the player leaves the page in the middle of a challenge: the clock waits for the return ----------
  addEventListener('visibilitychange', () => { if (document.hidden && playing(app)) app.ui.pause(); });
  // ---------- another tab of the game has saved ----------
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) app.news(store.take(app.progress)); });
}

/** what another tab has won shows in this one. kind: see store.take */
export function news(app, kind, store) {
  if (!kind || !app.flight || !app.ui) return;
  if (kind === 'reset') { app.progress = store.get(); app.flight.prog.load(); app.ui.keepSettings(); app.flight.apply(); app.flight.dress(); }
  const P = app.progress, home = app.ui.$('#title:not(.off)'); app.ui.applySettings(); app.flight.apply(); if (kind === 'some') return;
  for (const k of app.order) app.world.isles[k].landmark.setLit?.(P.stars[k] ? 1 : 0); if (kind === 'reset') app.chain.clear(); app.relink(true); app.player.setFlags(app.order.map(k => P.stars[k])); app.ambient.setShards(app.shardList, P.shards);
  if (app.mode !== 'level') app.refreshMarks(); app.ui.refresh(); if (home) app.ui.title();
}
