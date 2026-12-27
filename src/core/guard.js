// What may happen to a page while somebody plays: the graphics card takes its context back, the tab is left, another tab of the game saves, shaders are missing. Nothing here belongs to the game itself.
import { bake } from './render_bake.js';
import { bakeMatter } from './matter.js';
import { current } from './quality.js';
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
/** prepares the shaders of everything in the scene, for the picture they will really be drawn into: the lens works on a picture of its own, which needs other shaders than the screen */
export function warm(app) {
  const r = app.renderer, P = app.post, q = current(); if (app.noRender || app.lost || r.getContext().isContextLost()) return;
  const old = r.getRenderTarget(), lens = P.on && q.post; if (lens && (!P.all || P.q !== q)) P.build(q); app.lamps?.level(); if (lens) r.setRenderTarget(P.rt); try { r.compile(app.scene, app.camera); r.compile(spare || pair(), app.camera, app.scene); } finally { r.setRenderTarget(old); }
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
