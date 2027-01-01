// The first screen: a real picture of the game, its name and two doors, written in the page itself. It answers before the code of the game has arrived,
// and what has to be read at the beginning is read here, while the world is being built behind. Kept small: tools/build.mjs writes it in the page.
// The game finds it as window.__start:
//   lang, sound       the language chosen here; false or true once the sound has been cut or put back here
//   door              null, 'voyage', 'go' (a voyage that goes on), 'express', 'isle:pali', 'defi' or 'plan' (the plan of the network). The last three come from the address and need no touch
//   act               0 when the express goes on from the move where this tab left it, 1 when it starts
//   read, due         how many sentences have been read, and how many will have been once the one on the screen has
//   here(n)           the scene that goes on after n sentences can be shown: nothing more is read here after them. false when the reader is already further
//   on(fn)            fn(door) as soon as a door is known
//   told              a promise, kept when all that had to be read has been read
//   share(k)          how far the works of this door are, 0 to 1
//   leave({ still })  melts away and is removed; a promise. still: the title of the game is behind, with the same words at the same place
//   fail(kind)        'webgl', 'code' (the file did not come), 'crash' (it could not start) or 'lost' (the graphics card has been taken back): a kind message takes the place of the doors
//   run(fn)           starts the code of the game, once the first picture is on the screen
//   after(fn)         fn() once the first screen is no longer there
//   touched, leaving, gone   a finger or a key has been used, so that sound may start; the first screen melts away; it is no longer there
//   home              the address of the game itself, also when the page is the one of the express
//   face              the portrait of Nova, the one who speaks here: the game shows the same one until it has taken its own (core/ui_art.js)
import { WORDS, SAVE, XP, read, home, big, fit, noise, tongue } from './words.js';

/** written by tools/build.mjs from the files of the game. isles: [id, French name, English name]; dares: names of the challenges by id; tale, xp: what is said before the voyage and before the short version, ready to be shown; next: the arrow; snd: the two pictures of the sound, on and off; shots: the page comes with the pictures of the story; face: the portrait, when it is inside the page */
const G = GAME, D = document, H = D.documentElement, box = D.getElementById('boot'), one = q => box.querySelector(q), has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), media = q => matchMedia(q).matches, later = setTimeout, wait = ms => new Promise(ok => later(ok, ms));
const own = D.querySelector('meta[name=home]'), base = own ? new URL(own.content, location.href).href : location.href.split(/[?#]/)[0], at = n => new URL(`start/${n}.webp`, base).href; // from the address of now: the one in the bar changes later

// ---------- who comes, and by which address ----------
const ask = new URLSearchParams(location.search), tag = location.hash.slice(1), save = read('localStorage', SAVE), set = save.v2?.set || {}, left = G.isles.filter(i => !(+save.stars?.[i[0]] >= 1)), next = left[0] || G.isles[G.isles.length - 1], kept = +read('sessionStorage', XP).act;
const embed = ask.has('embed') && ask.get('embed') !== '0', dare = (/defi=([a-z]+)/i.exec(tag) || [])[1]?.toLowerCase(), there = dare && has(G.dares, dare) ? 'defi' : G.isles.some(i => i[0] === tag) ? 'isle:' + tag : tag === 'plan' ? tag : null, short = tag === 'express' || !!own && !there; // a link that has been cut on its way counts for nothing: the title of the game says it
const direct = there || (!embed ? null : short ? 'express' : 'isle:' + next[0]), act = (kept === 2 || kept === 3) && (!direct || direct === 'express') ? kept : 0;
const state = { begun: !!save.seenIntro || left.length < G.isles.length, all: !left.length, act, short, known: !!save.v2?.express?.n }, wish = ask.get('lang') || (has(WORDS, save.lang) ? save.lang : /^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en');
let lang = has(WORDS, wish) ? wish : 'fr', W, L; const calm = set.motion ?? media('(prefers-reduced-motion:reduce)');
H.dataset.motion = calm ? 'less' : 'full'; if (set.hand) H.dataset.hand = 'left'; if (set.text) H.style.setProperty('--us', [1, 1.14, 1.3][set.text] || 1); // the comfort chosen in the settings

// ---------- pictures ----------
const node = (kind, cls, html = '') => { const e = D.createElement(kind); e.className = cls; e.innerHTML = html; return e; }, upright = () => innerHeight > innerWidth, pics = one('.s-pics'), shots = {}; let shown = null, turn = 0, tall = upright();
/** a picture of the story in the framing of this screen, ready to be painted at once */
const shot = n => { const f = `${n}-${upright() ? 'tall' : 'wide'}`; return shots[f] ||= (async () => { const i = new Image(); i.alt = ''; i.fetchPriority = 'high'; i.decoding = 'sync'; i.src = at(f); try { await i.decode(); return i; } catch { delete shots[f]; return null; } })(); };
/** melts into picture n. A page that carries only the first one comes closer to the pearl instead, step k */
async function show(n, k) {
  shown = [n, k]; if (!G.shots) { one('.s-zoom').dataset.at = k; return; }
  const my = ++turn, i = await shot(n); if (!i || my !== turn || S.gone || pics.lastElementChild?.contains(i) /* turned, and turned back at once */) return; const old = [...pics.children].slice(0, -1), p = node('div', 's-pic'); p.append(i); pics.append(p); later(() => old.forEach(o => o.remove()), calm ? 60 : 950); /* the one before stays under it: a busy device paints a picture long after it is said to be ready */
}
{ const p = one('.s-pic'), i = p?.querySelector('img'), tiny = one('.s-tiny'), here = () => { p.classList.remove('soon'); later(() => tiny?.remove(), 700); }; if (i && !i.complete) { p.classList.add('soon'); i.onload = here; } else here(); }
addEventListener('resize', () => { if (!S.gone) fit(one('.hn')); if (upright() === tall) return; tall = !tall; if (shown && G.shots && !S.gone) show(...shown); });

// ---------- words ----------
const hello = one('#hello'), cap = one('.cap'), live = one('[role=status]'), say = t => { live.textContent = t; };
/** mode: 'doors', 'place' (a name and the thread), 'read' (the bubble), 'told' and 'wait' (the world is not ready yet), 'fail' */
let mode = direct ? 'place' : 'doors', kind = null, keys = false, loud = save.sound !== false;
const marks = () => { cap.innerHTML = noise(W, loud, G.snd) + tongue(W); }, keep = o => { try { localStorage.setItem(SAVE, JSON.stringify({ ...read('localStorage', SAVE), ...o })); } catch { /* private mode */ } };
const write = (html, cls = '') => one('.lk').replaceWith(node('div', 'lk ' + cls, html));
const place = () => { const d = S.door, isle = d === 'go' ? next : G.isles.find(i => 'isle:' + i[0] === d), line = d === 'plan' ? W.planW : d === 'go' || act ? W.again : W.wait; return [d === 'defi' ? W.dare : W.title, d === 'defi' ? G.dares[dare][L - 1] : d === 'plan' ? W.plan : d === 'go' && state.all ? W.sail : isle ? isle[L] : W.moves, slow && !alive ? W.slow : line]; };
/** what went wrong. The address is written in full, so that it can be opened in another browser */
const sorry = () => { const u = base + (location.hash || ''); return `${big(W.title, 'h1')}<p role="alert">${W[kind]}</p><button class="btn" data-retry>${W.retry}</button>${/^(webgl|crash)$/.test(kind) && /^https?:/.test(u) ? `<br><a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, '')}</a>` : ''}`; };
function draw() {
  W = WORDS[lang]; L = lang === 'fr' ? 1 : 2; H.lang = lang; D.title = own ? `${W.moves} · ${W.title}` : W.title; marks(); state.next = next[L];
  if (mode === 'doors') write(home(W, state, G.next)); if (mode === 'place') { const [a, b, c] = place(); write(`<p class="s-ov">${a}</p>${big(b)}<p>${c}</p>${thread()}`, 's-place'); pull(); say(`${b}. ${c}`); } if (mode === 'fail') write(sorry(), 's-place in'); if (mode === 'read') line(); if (mode === 'wait') patience(); fit(one('.hn'));
}

// ---------- the thread: how far the world is ----------
let share = 0, alive = 0, full = 0, slow = false; const born = performance.now(), thread = () => `<i class="s-thr" role="progressbar" aria-label="${W.far}" aria-valuemin="0" aria-valuemax="100"><b></b><u></u></i>`;
/** the code on its way is a third of it: nobody can say how far that is, so the pearl only goes slower and slower. The first picture is the last seventh: how long the graphics card needs for it cannot be said either, and the page has no time for anything else, so the pearl goes on by itself (.last in start.css) */
function pull() { const t = one('.s-thr'), last = !!full && !S.leaving, k = S.leaving ? 1 : alive ? 0.34 + 0.52 * share : 0.3 * (1 - Math.exp((born - performance.now()) / 9000)); if (!t) return; t.classList.toggle('last', last); if (last) t.style.setProperty('--d', `${Math.round(full - performance.now())}ms`); t.children[0].style.transform = `scaleX(${k.toFixed(3)})`; t.children[1].style.transform = `translateX(${(k * 100).toFixed(1)}%)`; t.setAttribute('aria-valuenow', Math.round(k * 100)); }

// ---------- reading ----------
let bubble = null, text = null, since = 0, over = null, heard;
const rise = (cls, html) => { close(); bubble = node('div', 's-say ' + cls, html); box.append(bubble); }, close = () => { const b = bubble; bubble = null; if (b) { b.classList.add('out'); later(() => b.remove(), calm ? 0 : 240); } };
function line() {
  if (!bubble) { rise('', `<div class="who"><span class="pt"><img src="${S.face}" alt=""></span><b>Nova</b></div><p></p><button class="go">${G.next}</button>`); bubble.setAttribute('role', 'group'); bubble.setAttribute('aria-label', 'Nova'); if (keys || media('(hover:hover)')) one('.s-say .go').focus({ preventScroll: true }); }
  const p = node('p', '', text[lang]); bubble.classList.remove('soon'); p.dataset.say = S.read; one('.s-say p').replaceWith(p); one('.s-say .go').setAttribute('aria-label', W.next); say('Nova. ' + p.textContent);
}
/** one sentence after the other, each over its own picture. A touch anywhere or a key goes on. stop: after that many the living scene takes over, and tells the rest itself */
let stop = 9;
async function recite(list) {
  hello.classList.add('out'); hello.inert = true; box.append(cap); mode = 'read';
  for (const [i, [t, n, k]] of list.entries()) { if (i && G.shots) { bubble?.classList.add('soon'); await Promise.race([shot(n), wait(600)]); if (kind) return; } /* the words come with their picture, which is nearly always there already */ text = t; show(n, k); if (list[i + 1] && G.shots) later(() => shot(list[i + 1][1]), 300); line(); since = performance.now(); await new Promise(ok => { over = ok; }); over = null; S.read = i + 1; if (S.read >= stop) break; }
  close(); mode = 'told'; heard(); later(() => { if (mode === 'told' && !bye) { mode = 'wait'; patience(); later(useful, 3400); } }, 350);
}
const go = () => { if (over && performance.now() - since > 260) over(); };
/** everything has been read and the world is not there yet: an honest word, and how far it is */
let tip = 'wait', told = 0;
function patience() { const t = W[slow && !alive ? 'slow' : tip], h = `<p>${t}</p>${thread()}`; if (bubble) bubble.innerHTML = h; else rise('wait', h); say(t); pull(); }
/** a little later something that will be of use, and for whoever waits long something else every seven seconds. The short version also turns the pictures of the story */
const TIPS = { express: [['tipG', 'twin', 0], ['tipX', 'pearl', 2], ['tipC', 'dome', 1]], voyage: [[media('(hover:hover)') ? 'tipK' : 'tipT'], ['tipM']] };
function useful() { if (mode !== 'wait' || bye) return; const T = TIPS[S.door], [t, n, k] = T[told++ % T.length]; tip = t; if (n && told > 1) show(n, k); patience(); if (!calm) later(useful, 7000); }

// ---------- doors ----------
const hooks = []; let bye = null, painted = false, tries = 0;
function open(id) {
  if (S.door || bye || kind) return; share = full = 0; /* what has been made so far was for another door */ S.door = id; S.chosen = performance.now(); const T = G.tale;
  if (id === 'voyage') recite(['dome', 'book', 'pearl'].map((n, i) => [{ fr: T.fr[i], en: T.en[i] }, n, i])); else if (id === 'express' && !act) recite(['pearl', 'page', 'twin'].slice(0, G.shots ? 3 : 1).map((n, i) => [G.xp[i], n, 2 - i])); /* without its picture, a block is better told by the living scene */ else { mode = 'place'; draw(); one('.lk').classList.add('in'); heard(); } hooks.forEach(f => f(id));
}
/** the first picture of a door is asked for as soon as a finger comes near it, and the one of the first door once the code of the game has arrived: the network has nothing else to do */
const peek = d => { if (G.shots && d?.dataset.door === 'voyage') shot('dome'); if (G.shots && d?.dataset.door === 'express' && !act) shot('pearl'); }, near = e => peek(e.target.closest?.('[data-door]')); for (const n of ['pointerover', 'pointerdown', 'focusin']) box.addEventListener(n, near);
box.addEventListener('click', e => {
  const t = e.target, d = t.closest('[data-door]'); if (t.closest('[data-retry]')) return location.reload(); if (d) return open(d.dataset.door); const x = t.closest('[data-x]')?.dataset.x; if (!x) return go();
  if (x === 'lang') { lang = S.lang = lang === 'fr' ? 'en' : 'fr'; keep({ lang }); draw(); } else { loud = S.sound = !loud; keep({ sound: loud }); marks(); } one(`[data-x=${x}]`).focus({ preventScroll: true });
});
addEventListener('pointerdown', () => { S.touched = true; }, true);
addEventListener('keydown', e => { S.touched = true; if (bye) return; keys = true; e.stopImmediatePropagation(); /* the game behind does not hear what is meant for this screen */ if (!over || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(Tab|Shift|Escape|F\d+|Control|Alt|Meta)$/.test(e.key) || e.target.closest?.('.cap')) return; e.preventDefault(); go(); }, true);

const ui = D.getElementById('ui'), last = [];
const S = window.__start = {
  lang, door: direct, act: act ? 0 : 1, read: 0, touched: false, leaving: false, gone: false, home: base, face: G.face || at('nova'), told: new Promise(ok => { heard = ok; }),
  get due() { return S.read + (mode === 'read' ? 1 : 0); },
  here(n) { if (S.due > n) return false; stop = n; return true; },
  on(f) { hooks.push(f); if (S.door) f(S.door); },
  after(f) { if (S.gone) f(); else last.push(f); },
  share(k) { alive = 1; share = Math.max(share, Math.min(1, k)); if (share === 1) full ||= performance.now(); pull(); },
  leave({ still = !!D.getElementById('title') } = {}) {
    return bye ||= (async () => { S.leaving = true; pull(); ui.inert = false; if (keys || media('(hover:hover)')) ui.querySelector('#card :is([data-af],.nx,.foot .btn),#chap .btn,#dlg .go')?.focus({ preventScroll: true }); /* what the game has opened behind could not take it */ box.classList.toggle('still', still); box.classList.add('bye'); const x = D.activeElement?.closest?.('#boot [data-x]')?.dataset.x; await wait(calm ? 60 : 930); box.remove(); S.gone = true; last.splice(0).forEach(f => f()); if (x) D.querySelector(`#title [data-x=${x}]`)?.focus({ preventScroll: true }); })();
  },
  fail(k) { if (bye || kind) return; kind = has(W, k) ? k : 'code'; over = null; close(); if (k === 'lost') heard(); /* the game comes by itself if the card is given back */ mode = 'fail'; hello.classList.remove('out'); hello.inert = false; hello.append(cap); draw(); },
  run(f) { alive = 1; if (mode === 'doors') peek(one('[data-door]')); if (slow && mode === 'wait') patience(); if (slow && mode === 'place') draw(); /* the slow connection is behind us */ const start = () => { try { f(); } catch (e) { S.fail('crash'); throw e; } }; if (painted || S.gone || D.hidden) start(); else requestAnimationFrame(() => later(start, 0)); },
  /** the file of the game did not come: it is asked for again. A page kept by the browser may want a file that has been replaced since: the fresh page knows the new one */
  async miss(el) {
    if (++tries > 2) return S.fail('code'); await wait(1200 * tries); let t = ''; try { t = await (await fetch(location.href.split('#')[0], { cache: 'reload' })).text(); } catch { /* no network */ }
    const file = (/game\.\w+\.js/.exec(t) || [])[0]; try { if (file && !el.src.endsWith(file) && !sessionStorage.getItem('archipel-new')) { sessionStorage.setItem('archipel-new', 1); return location.reload(); } } catch { /* sandbox */ }
    const n = D.createElement('script'); n.onerror = () => S.miss(n); n.src = el.src; D.head.append(n);
  },
};

W = WORDS[lang];
if (ask.has('test') && !ask.has('real')) { S.door ||= short ? 'express' : null; box.remove(); S.gone = S.leaving = true; bye = S.told; heard(); } // a robot that checks the rules goes straight to them
else {
  ui.inert = true; /* nobody finds the game behind this screen with a key or a screen reader */ if (direct) heard(); draw(); requestAnimationFrame(() => later(() => { painted = true; }, 0)); if (!window.WebGL2RenderingContext) S.fail('webgl');
  addEventListener('error', e => { if (!alive && (/game\.\w+\.js/.test(e.filename) || !G.shots && e.filename === location.href.split('#')[0])) S.fail('crash'); }); // a browser too old to read the game
  if (window.__miss) S.miss(window.__miss); // refused before this line was read
  const beat = setInterval(() => { if (S.gone || alive) return clearInterval(beat); pull(); if (!slow && performance.now() - born > 14000) { slow = true; if (mode === 'wait' || mode === 'place') draw(); } }, 700);
}
