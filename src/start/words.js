// The words of the first screen, in both languages, and its two doors. The title of the game (core/ui_menu.js) draws its own doors from here: when it takes over, nothing changes under the finger.
export const WORDS = {
  fr: {
    title: 'Archipel Syscoin', pitch: 'Un jeu pour comprendre Syscoin : suis un paiement de 80 SYS jusqu’à ce que plus personne ne puisse l’effacer.', note: 'Projet communautaire, non officiel', other: 'EN', lang: 'Switch to English', doors: 'Deux façons de jouer',
    voyage: 'Le grand voyage', voyageD: '8 îles, environ 5 min chacune', go: 'Continuer', sail: 'Reprendre le large', sailD: 'Tes 8 îles sont terminées',
    express: 'Version express', expressD: '2 minutes, trois gestes', back: 'Reprendre la version express', back2: 'Geste 2 sur 3 : verrouiller', back3: 'Geste 3 sur 3 : défendre', moves: 'Un paiement, trois gestes', minis: 'Juste une minute ?', mini: ['Imite-moi', 'Une seule touche'],
    again: 'On reprend là où tu en étais.', dare: 'Un défi t’attend', plan: 'Le plan du réseau', planW: 'Syscoin est un réseau pour payer sans banque. Sa machine arrive, pièce par pièce.', wait: 'Encore un instant : les\u00a0îles sortent de la brume.', tipX: 'Trois gestes t’attendent : miner, verrouiller, défendre. Le grand voyage reste ouvert à tout moment.', tipG: 'Ton premier geste arrive : frappe quand l’aiguille passe dans la cible.', tipC: 'Ces 80\u00a0SYS paient une heure au télescope d’Astra. Cette nuit, une comète passe.', tipM: 'La carte, en haut de l’écran, te montre les huit îles.', tipT: 'La barque connaît le chemin. Pour piloter toi-même, fais glisser ton pouce.', tipK: 'La barque connaît le chemin. Pour piloter toi-même, sers-toi des flèches du clavier.', slow: 'La connexion est lente. Le jeu arrive, garde cette page ouverte.', next: 'Continuer', far: 'Avancement',
    sound: 'Son', soundOff: 'Son coupé', webgl: 'Ton navigateur n’arrive pas à ouvrir la 3D (WebGL\u00a02). Essaie avec une version récente de Chrome, Edge, Firefox ou Safari.', code: 'Le jeu n’est pas arrivé jusqu’ici. Vérifie ta connexion, puis réessaie : ta progression est gardée.', crash: 'Le jeu n’a pas réussi à démarrer. Réessaie, ou ouvre cette page avec un autre navigateur : ta progression est gardée.', lost: 'L’appareil a repris la carte graphique pour autre chose. Réessaie : ta progression est gardée.', retry: 'Réessayer',
  },
  en: {
    title: 'Syscoin Archipelago', pitch: 'A game to understand Syscoin: follow one payment of 80 SYS until nobody can erase it.', note: 'Unofficial community project', other: 'FR', lang: 'Passer en français', doors: 'Two ways to play',
    voyage: 'The full voyage', voyageD: '8 islands, about 5 min each', go: 'Continue', sail: 'Back to the sea', sailD: 'All 8 of your islands are done',
    express: 'Express version', expressD: '2 minutes, three moves', back: 'Resume the express version', back2: 'Move 2 of 3: lock', back3: 'Move 3 of 3: defend', moves: 'One payment, three moves', minis: 'Just a minute?', mini: ['Copy Me', 'One Touch'],
    again: 'Picking up where you left off.', dare: 'A challenge is waiting for you', plan: 'The network plan', planW: 'Syscoin is a network for paying without a bank. Its machine is on its way, part by part.', wait: 'Just a moment: the islands are rising from the mist.', tipX: 'Three moves await you: mine, lock, defend. You can switch to the full voyage at any time.', tipG: 'Your first move is coming: strike when the needle enters the target.', tipC: 'Those 80\u00a0SYS pay for one hour at Astra’s telescope. Tonight, a comet goes by.', tipM: 'The map, at the top of the screen, shows you all eight islands.', tipT: 'The boat knows the way. To fly it yourself, slide your thumb.', tipK: 'The boat knows the way. To fly it yourself, use the arrow keys.', slow: 'The connection is slow. The game is on its way, keep this page open.', next: 'Continue', far: 'Progress',
    sound: 'Sound', soundOff: 'Sound off', webgl: 'Your browser couldn’t open 3D graphics (WebGL\u00a02). Try a recent Chrome, Edge, Firefox or Safari.', code: 'The game didn’t make it here. Check your connection, then try again: your progress is kept.', crash: 'The game couldn’t start. Try again, or open this page in another browser: your progress is kept.', lost: 'Your device has taken the graphics card back for something else. Try again: your progress is kept.', retry: 'Try again',
  },
};

for (const W of Object.values(WORDS)) for (const k in W) if (typeof W[k] === 'string') W[k] = W[k].replace(/ ([:;?!])/g, '\u00a0$1').replace(/(\d) (?=SYS|min)/g, '$1\u00a0'); // a sign or a unit never starts a line

/** what is written in the drawer of the browser (core/save.js) and in this tab (express/run.js), read without ever failing */
export const SAVE = 'archipel-syscoin-v1', XP = 'archipel-express';
export const read = (box, k) => { try { const v = JSON.parse(globalThis[box].getItem(k)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };

/**
 * The two doors, the first one first. s: { next: name of the next island, begun: the voyage has started, all: every island is lit, act: the move (2 or 3) where the express was left in this tab, short: this address is the one of the express, known: the express has been finished before }
 * id: 'voyage' (from its beginning), 'go' (a voyage that goes on) or 'express'
 */
export function doors(W, s) {
  const long = s.all ? { id: 'go', name: W.sail, sub: W.sailD } : s.begun ? { id: 'go', name: W.go, sub: s.next } : { id: 'voyage', name: W.voyage, sub: W.voyageD };
  const brief = s.act ? { id: 'express', name: W.back, sub: W['back' + s.act] } : { id: 'express', name: W.express, sub: W.expressD };
  return s.act || s.short && !s.begun && !s.known ? [brief, long] : [long, brief];
}

// ---------- the same marks for the page, for the first screen and for the title of the game ----------
/** a name in large letters, on two lines as even as possible (one, for a short name or on a screen held sideways). Their size comes from the longest line, n letters, and from the whole name, m letters */
export const big = (t, tag = 'p') => { let a = t, two = ''; if (t.length > 12) for (let i = t.indexOf(' '); i > 0; i = t.indexOf(' ', i + 1)) if (Math.max(i, t.length - i - 1) < Math.max(a.length, two.length)) [a, two] = [t.slice(0, i), t.slice(i + 1)]; return `<${tag} class="hn" style="--n:${Math.max(a.length, two.length, 5)};--m:${t.length}"><span>${a}</span>${two ? ` <span>${two}</span>` : ''}</${tag}>`; };
/** the small games, for somebody who only wants to play: a line under the doors, when the page knows their addresses (<meta name="jeux" content="address address">; globalThis.MINI while the page is being built) */
const mini = W => { const a = (globalThis.MINI || globalThis.document?.querySelector('meta[name=jeux]')?.content)?.split(' '); return a ? `<nav class="mini"><span>${W.minis}</span>${a.map((h, i) => `<a href="${h}?lang=${W.other === 'EN' ? 'fr' : 'en'}">${W.mini[i]}</a>`).join('')}</nav>` : ''; };
/** the name of the game, one sentence, two doors. next: the arrow. data-x is what the title of the game listens to */
export const home = (W, s, next) => `${big(W.title, 'h1')}<p>${W.pitch}</p><div class="start" role="group" aria-label="${W.doors}">${doors(W, s).map((d, i) => `<button class="btn door${i ? ' alt' : ''}${d.name.length > 20 ? ' wordy' : ''}" data-x="${d.id === 'express' ? d.id : 'go'}" data-door="${d.id}"><span><b>${d.name}</b><small>${d.sub}</small></span>${next}</button>`).join('')}</div>${mini(W)}<small class="ft">${W.note}</small>`;
/** letters larger than expected (some browsers enlarge them all), or a very small window: the name of the game never leaves the screen, and does not go under the buttons of the corner */
export const fit = h => {
  if (!h) return; h.style.scale = ''; const g = document.createRange(); g.selectNodeContents(h); const a = g.getBoundingClientRect(), b = h.closest('#hello,#title')?.querySelector('.cap')?.getBoundingClientRect(), left = h.getBoundingClientRect().left, near = b && b.width && b.bottom > a.top && b.top < a.bottom && b.left > left;
  const k = Math.max(0.55, (Math.min(left + h.clientWidth, near ? b.left - 10 : 1e5) - left) / Math.max(1, a.right - left)); if (k < 0.99) { h.style.transformOrigin = '0 100%'; h.style.scale = k.toFixed(3); }
};
/** the sound, which can be cut before anything has been heard. two: its pictures, on and off */
export const noise = (W, on, two) => { const t = on ? W.sound : W.soundOff; return `<button data-x="sound" aria-label="${t}" data-tip="${t}">${two[on ? 0 : 1]}</button>`; };
/** the button that changes the language: always at the far end, on the first screen as in the title */
export const tongue = W => `<button data-x="lang" lang="${W.other.toLowerCase()}" aria-label="${W.lang}" data-tip="${W.lang}"><span aria-hidden="true">${W.other}</span></button>`;
