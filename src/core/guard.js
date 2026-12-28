// What may happen to a page while somebody plays: the graphics card takes its context back, the tab is left, another tab of the game saves, shaders are missing. Nothing here belongs to the game itself.
import { repaint } from './paint.js';
import { settle, stop } from './ahead.js';
import { KEY } from './save.js';
export { ask, calling, change, lenses, settle, settling, warm } from './ahead.js';

/** words that only this file shows */
export const WORDS = {
  fr: { lost: 'L’image revient dans un instant', lostText: 'L’appareil a repris la carte graphique pour autre chose. Ta partie t’attend, rien n’est perdu.', reload: 'Recharger la page', langLive: 'La partie recommencera. Touche encore pour changer de langue.', pad: '**A** fait le geste, les flèches choisissent. **Y** montre quoi faire.' },
  en: { lost: 'The picture will be back in a moment', lostText: 'Your device has taken the graphics card back for something else. Your game is waiting, nothing is lost.', reload: 'Reload the page', langLive: 'The game will start again. Tap once more to change the language.', pad: '**A** does the move, the arrows choose. **Y** shows what to do.' },
};

/** a challenge is being played, or counts down */
const playing = app => !!app.ctx?.defi && (app.ctx.live || !!app.ui.$('#count')) && !app.ui.$('#card');

/** The graphics context goes away, then comes back empty. Called as soon as there is one: nothing else has to be there yet. app.losses counts how often it has happened, so that a first picture that was being prepared is prepared again (see arrive in main.js) */
export function watch(app) {
  const r = app.renderer, dom = r.domElement; let veil = null; app.losses = 0;
  const cover = () => { if (veil || !app.ui) return; const L = WORDS[app.lang] || WORDS.fr; veil = document.createElement('div'); veil.className = 'card mid quiet'; veil.id = 'lost'; veil.innerHTML = `<div class="sheet" role="alertdialog" aria-label="${L.lost}"><h2>${L.lost}</h2><p>${L.lostText}</p><div class="foot"><button class="btn line">${L.reload}</button></div></div>`; veil.querySelector('button').onclick = () => location.reload(); app.ui.el.append(veil); };
  dom.addEventListener('webglcontextlost', () => {
    app.lost = true; app.losses++; if (app.clock) { app.save(); cover(); } const S = app.first, look = n => setTimeout(() => { if (!app.lost || S.gone) return; if (n) look(document.hidden ? n : n - 1); else S.fail('lost'); }, 1000); if (S && !S.gone) look(5); // the first screen still stands in front of everything: it says so itself, after six seconds that somebody has really seen
  });
  dom.addEventListener('webglcontextrestored', () => setTimeout(() => {
    if (r.getContext().isContextLost()) return; // gone again
    const P = app.post; if (P) P.all = P.mats = P.old = null; if (app.sea) app.sea.ripples = null; /* what they held on the card is already gone */
    if (!app.clock) { try { repaint(r); } catch (e) { console.error(e); } if (app.env) app.env._farAge = 99; app.lost = false; return; } // nobody has seen a picture yet: whoever prepares the first one goes on
    stop(); app.waiting = false; app.unready = null; // a change of level that was still waiting: everything is made again below
    // the veil stays until the card knows everything again, never more than some seconds
    const back = () => { if (r.getContext().isContextLost()) return; app.lost = app.waiting = false; if (app.turned) app.resize(); app.clock = performance.now(); app._ad = null; veil?.remove(); veil = null; if (playing(app)) app.ui.pause(); };
    try { repaint(r); app.env._farAge = 99; app.resize(); app.lost = false; app.waiting = true; Promise.race([settle(app), new Promise(ok => setTimeout(ok, 9000))]).catch(e => console.error(e)).then(back); } catch (e) { console.error(e); back(); }
  }, 40));
}

export function guard(app, store) {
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
