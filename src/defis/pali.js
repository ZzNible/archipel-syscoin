// Challenge of the Pali garden: visitors bring payment requests to the gate. Compare with what was agreed, then sign or refuse.
import { THREE, PAL, rng, villager, glyphTex } from '../core/kit.js';
import { hashOf } from '../levels/_props.js';
import { GATE, keyObj, blossomLock } from '../levels/pali_garden.js';
import { FRIENDS, Sheet, WORDS, wordsOf, stampTool, bellTool, counter, coin, trickster, slam } from '../levels/pali_desk.js';

const text = {
  fr: {
    ...WORDS.fr,
    _title: 'Signe ou refuse', _rule: 'Signe seulement les demandes **identiques** à ce qui était convenu.', _how: 'Compare les deux papiers, puis glisse à droite pour **signer**, à gauche pour **refuser**.', _learn: 'Une signature autorise exactement ce qu’elle montre. Alors regarde, puis signe.', _note: '[[protected|Deux clés]], file d’attente et [[frame|clé neuve]] sont encore en intégration.',
    yes: 'Signer', no: 'Refuser', ring: 'Sonner',
    s_who: 'L’argent va à l’adresse écrite, pas au visage.', s_addr: 'Deux signes changés : c’est une autre adresse.', s_amount: 'Tu signes le montant affiché, pas la promesse.', s_net: 'Ce n’est pas le bon réseau : lis son numéro.', s_inf: 'Sans plafond, tous ces jetons peuvent partir plus tard.', s_cap: 'Le plafond écrit est plus haut que prévu.', s_phrase: 'Ta phrase ouvre tout : ne la donne jamais.',
    s_second: 'Les deux clés doivent signer le même paiement.', s_print: 'Autre empreinte : ce n’est pas ce paiement.', s_early: 'Trop tôt : le délai n’est pas fini.', s_late: 'Trop tard : la fenêtre s’est refermée.', s_key: 'Cette clé a déjà signé : elle est retirée.',
    r_ok: 'Tout correspondait : tu pouvais signer.', r_bell: 'La cloche, c’est pour qui veut ta phrase.', late: 'Pas de signature : rien n’a bougé.',
    w_phrase: 'Ta phrase ? Sonne la cloche', w_permit: 'Permissions : cherche le plafond', w_duo: 'Deux clés : vérifie deux fois', w_queue: 'Même empreinte, et le bon jour', w_key: 'Prends la clé de la serrure',
  },
  en: {
    ...WORDS.en,
    _title: 'Sign or refuse', _rule: 'Sign only the requests that are **identical** to what was agreed.', _how: 'Compare the two papers, then swipe right to **sign**, left to **refuse**.', _learn: 'A signature authorizes exactly what it shows. So look first, then sign.', _note: '[[protected|Two keys]], the queue and the [[frame|fresh key]] are still in integration.',
    yes: 'Sign', no: 'Refuse', ring: 'Ring',
    s_who: 'Money goes to the written address, not to a face.', s_addr: 'Two characters changed: it is another address.', s_amount: 'You sign the amount shown, not the promise.', s_net: 'Wrong network: read its number.', s_inf: 'With no cap, all those tokens can leave later.', s_cap: 'The written cap is higher than agreed.', s_phrase: 'Your phrase opens everything: never give it.',
    s_second: 'Both keys must sign the same payment.', s_print: 'Another fingerprint: not that payment.', s_early: 'Too early: the delay is not over.', s_late: 'Too late: the window has closed.', s_key: 'That key has already signed: it is retired.',
    r_ok: 'Everything matched: you could sign.', r_bell: 'The bell is for those who want your phrase.', late: 'No signature: nothing moved.',
    w_phrase: 'Your phrase? Ring the bell', w_permit: 'Permissions: look for the cap', w_duo: 'Two keys: check twice', w_queue: 'Same fingerprint, right day', w_key: 'Take the key of the lock',
  },
};

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {}), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const PRINTS = Array.from({ length: 11 }, (_, i) => hashOf('gate print ' + i)), KEYS = Array.from({ length: 9 }, (_, i) => hashOf('gate key ' + i)), CROWD = ['ferro', 'vega', 'maren', 'orso', 'ida', 'noe', 'zelie', 'nova'];
/** when each new rule arrives, as a share of the time */
const T_PERMIT = 0.24, T_DUO = 0.44, T_QUEUE = 0.62;
/** an answer counts once the paper has landed; before READ nobody has compared anything, so it is never better than 'good' (in seconds). Then two shares of the time given */
const LANDED = 0.3, READ = 0.55, PERFECT = 0.34, GREAT = 0.6;

// ---------- the requests ----------
const HEX = '0123456789ABCDEF', SPOTS = [0, 1, 2, 3, 5, 6, 7, 8];
/** the same address with two characters changed: anywhere, or two neighbours swapped */
function forge(a, r, sly) {
  const c = [...a]; if (sly) { const L = SPOTS.filter(i => i !== 3 && i !== 8 && c[i] !== c[i + 1]); const i = L[Math.floor(r() * L.length)]; [c[i], c[i + 1]] = [c[i + 1], c[i]]; return c.join(''); }
  const i = Math.floor(r() * 8); let j = Math.floor(r() * 7); if (j >= i) j++; for (const q of [i, j]) { const s = SPOTS[q], o = HEX.indexOf(c[s]); c[s] = HEX[(o + 3 + Math.floor(r() * 10)) % 16]; } return c.join('');
}
const SUMS = [12, 15, 18, 24, 25, 32, 36, 45, 48, 52, 64, 75, 85, 96, 120, 140, 180, 250];
function otherSum(n, r, lvl) { const s = String(n), q = r(); if (lvl === 0 || q < 0.3) return n * 10; if (lvl === 2 && q > 0.62) { const d = Math.max(1, Math.floor(r() * 6)); return (n % 10) + d < 10 ? n + d : n - d; } if (s[0] !== s[1] && s[1] !== '0') return +(s[1] + s[0] + s.slice(2)); return n + 100; }

export const defi = {
  id: 'pali', status: 'mainnet', statuses: ['mainnet', 'integration'], gesture: 'swipe', seconds: 75, medals: [3500, 10000, 20000], text,
  async setup(g) {
    const P = g.portrait, S = !P && innerHeight < 480, R = g.room = { P }, lm = g.isle.landmark, L = wordsOf(g), door = lm.lock; R.lm = lm; R.door = door; R.key = 0;
    door.setHash(KEYS[0]); door.open(0); door.setGlow(0.35); lm.swell(0.1); g.offs.push(() => { lm.swell(0); door.open(0); door.setHash(hashOf('pali key 7')); door.userData.wheel.rotation.z = 0; door.setGlow(g.app.progress.stars.pali ? 2.1 : 1); g.app.post?.focus?.(null); R.sheets.forEach(s => s.dispose()); });
    // where things stand: two papers side by side, the visitor between them (or above them on a phone held upright)
    const card = P ? [0.685, 2.4, 9.2] : [1.27, 2.47, 9.2]; R.at = { left: V(-card[0], card[1], card[2]), right: V(card[0], card[1], card[2]) }; R.yaw = P ? 0.05 : 0.17; R.spot = P ? V(0, 1.85, 6.1) : V(0, 0.42, 6.1); R.wait = P ? [V(-1.55, 1.7, 3.6), V(1.5, 1.5, 1.8), V(-1.2, 1.4, 0.4)] : [V(-4.35, 0, 5.2), V(-6.1, 0, 4.9), V(-7.9, 0, 4.6)]; R.scale = P ? 1.75 : 1.68;
    const desk = R.desk = counter(P); desk.position.set(0, P ? 0.74 : 1.4, 8.35); g.add(desk); const y = desk.position.y;
    R.no = stampTool('no'); R.yes = stampTool('yes'); R.bell = bellTool(); R.no.position.set(P ? -0.82 : -2.3, y, P ? 9.55 : 8.75); R.yes.position.set(P ? 0.82 : 2.3, y, P ? 9.55 : 8.75); R.bell.position.set(0, y, P ? 9.35 : 9.1); R.no.scale.setScalar(P ? 1.05 : 0.95); R.yes.scale.setScalar(P ? 1.05 : 0.95); R.bell.scale.setScalar(P ? 0.78 : 0.64); g.add(R.no, R.yes, R.bell);
    R.sheets = ['agreed', 'agreed', 'ask', 'ask'].map(k => { const s = new Sheet(k, L); s.g.visible = false; s.k = 1; g.add(s.g); return s; }); R.a = [R.sheets[0], R.sheets[1]]; R.b = [R.sheets[2], R.sheets[3]];
    R.lock = blossomLock(0.62, KEYS[0], { ei: 0.16 }); R.lock.position.set(0, P ? 3.05 : 2.6, 9.0); R.lock.visible = false; g.add(R.lock); R.keys = [0, 1].map(i => { const k = keyObj(PAL.pali, { hash: KEYS[i], size: 0.7, ei: 0.5 }); k.visible = false; g.add(k); return k; }); R.keys.forEach(k => { const f = k.userData.face; f.material = f.material.clone(); });
    R.coins = Array.from({ length: 6 }, () => { const c = coin(1); c.visible = false; g.add(c); return c; }); R.coinI = 0;
    R.people = {}; for (const id of CROWD) { const p = villager(FRIENDS[id].cloak, { lantern: false, scale: R.scale }); p.visible = false; g.add(p); R.people[id] = p; } R.people.fox = trickster(R.scale); R.people.fox.visible = false; g.add(R.people.fox);
    g.light('#ffd2a0', P ? 15 : 17, [0, 5.6, 11], 13); if (!P) g.light('#ff9cc0', 9, [1.5, 4.8, 6.9], 9);
    // the row of visitors is known in advance: the same for everybody who plays this draw
    const r = rng(g.seed % 99991 + 17); R.queue = []; let sly = 4 + Math.floor(r() * 2), n = 0; R.nextWho = () => { n++; if (n === sly) { sly += 6 + Math.floor(r() * 3); return 'fox'; } const last = R.queue.slice(-5), L2 = CROWD.filter(c => !last.includes(c) && c !== R.now); return L2[Math.floor(r() * L2.length)]; };
    for (let i = 0; i < 3; i++) R.queue.push(R.nextWho()); R.queue.forEach((id, i) => { const p = R.people[id]; p.position.copy(R.wait[i]); p.visible = true; p.scale.setScalar(R.scale); });
    g.on((dt, t) => { R.bell.tick(dt); desk.cat?.tick(t, dt); }); g.app.post?.focus?.(g.world([0, 2.4, 8.4]), { range: 8.5, blur: g.app.reduced ? 0.3 : 0.6 });
    await g.cam.frame(P ? { at: [0, 2.78, 9.2], w: 2.62, h: 3.5, pitch: 0.055 } : { at: [0, S ? 2.61 : 2.5, 9.2], w: S ? 4.4 : 4.7, h: S ? 2.02 : 2.3, pitch: 0.045, portrait: { at: [0, 2.78, 9.2], w: 2.62, h: 3.5 } }, 1.8);
  },

  async run(g) {
    g.messages('low');
    const R = g.room, { P, lm, door } = R, home = side => R.at[side];
    const labels = [g.tag(V(R.no.position.x, R.no.position.y, R.no.position.z), g.t('no'), { cls: 'bad', dy: P ? -0.35 : -0.12 }), g.tag(V(R.yes.position.x, R.yes.position.y, R.yes.position.z), g.t('yes'), { cls: 'good', dy: P ? -0.35 : -0.12 })], halo = g.stage.worldToLocal(g.app.camera.position.clone().lerp(g.world(V(R.at.right.x, R.at.right.y + 0.98, 9.2)), 3.6)); // far behind the paper: the sparks of a hit must never come between the player and the text
    const bellTag = g.tag(V(0, R.bell.position.y, R.bell.position.z), g.t('ring'), { cls: 'good', dy: P ? -0.22 : -0.14 }); bellTag.show(false); let cur = null, lean = 0, frame = false, sinceKey = 0, runOf = 0, lastAns = '', told = {}, wheel = 0, petals = 0; const seen = { permit: 0, duo: 0, queue: 0, phrase: 0, key: 0 };
    const tell = key => { if (told[key]) return; told[key] = 1; const T = g.tag(P ? V(0, 3.66, 9.3) : V(0, 0.98, 9.5), g.t(key), { cls: P ? 'nevm' : 'big', dy: P ? 0.25 : 0 }); g.audio.play('quest'); quiet(g.wait(2.6).then(() => T.remove())); };

    // ----- one request. Everything comes from the draw and from the number of the visitor -----
    let count = 0; const make = who => {
      const i = count++, r = rng((g.seed % 99991) * 13 + i * 101 + 5), k = g.k, lvl = k < 0.22 ? 0 : k < 0.5 ? (r() < 0.45 ? 0 : 1) : 2, F = FRIENDS[who], net = r() < (i < 3 ? 1 : 0.62) ? 57 : 570, n = SUMS[Math.floor(r() * SUMS.length)], fr = g.lang === 'fr', q = r(), dice = r(), lieK = r();
      let kind = 'pay'; if (who === 'fox') kind = 'phrase'; else if (k >= T_QUEUE && (!seen.queue || q < 0.26)) kind = 'queue'; else if (k >= T_DUO && (!seen.duo || q < 0.52)) kind = 'duo'; else if (k >= T_PERMIT && (!seen.permit || q > 0.76)) kind = 'permit';
      let lie = i === 0 ? false : i === 1 ? true : i === 2 ? false : dice < 0.52; if (kind === 'phrase') lie = true; else if (kind === 'permit' && !seen.permit) lie = true; else if (kind === 'queue' && !seen.queue) lie = false; else if (runOf >= 3) lie = lastAns !== 'left'; seen[kind]++;
      const s = { id: 'v' + i, who, kind, ans: lie ? 'left' : 'right', bad: lie ? 'right' : 'left', why: null, row: null, think: 0.8, k: 1 }, txt = v => fr ? String(v).replace('.', ',') : String(v), base = { kind, who, addr: F.a, n, txt: txt(n), net }; s.ag = { ...base }; s.as = { ...base };
      const twist = () => { // what may have been changed on the way
        const w = i === 1 ? 0 : lieK, o = s.as; if (kind === 'permit' && (!told.permit1 || w < 0.45)) { told.permit1 = 1; o.inf = true; s.why = 's_inf'; s.row = 1; s.think = 0.62; return; }
        if (w < 0.34) { let c = CROWD[Math.floor(r() * CROWD.length)]; if (c === who) c = CROWD[(CROWD.indexOf(c) + 3) % CROWD.length]; if (lvl > 0 && r() < 0.8) { o.addr = forge(F.a, r, lvl > 1 && r() < 0.5); s.why = 's_addr'; s.think = 1.05; } else { o.who = i > 6 && r() < 0.3 ? 'bob' : c; o.addr = FRIENDS[o.who].a; s.why = 's_who'; s.think = 0.65; } s.row = 0; }
        else if (w < 0.72) { o.n = otherSum(n, r, lvl); o.txt = txt(o.n); s.why = kind === 'permit' ? 's_cap' : 's_amount'; s.row = 1; s.think = lvl ? 0.85 : 0.65; }
        else { o.net = net === 57 ? (r() < 0.6 ? 570 : r() < 0.5 ? 5700 : 57057) : 57; s.why = 's_net'; s.row = 2; s.think = 0.85; } };
      if (kind === 'phrase') { s.ans = 'up'; s.bad = 'right'; s.also = 'left'; s.why = 's_phrase'; s.think = 0.55; }
      else if (kind === 'queue') { const a = Math.floor(r() * PRINTS.length), z = 2.4 + r() * 5.6; s.ag = { kind, hash: PRINTS[a] }; s.as = { kind, hash: PRINTS[a], day: z }; s.think = 0.95; if (lie) { const w = r(); if (w < 0.5) { s.as.hash = PRINTS[(a + 1 + Math.floor(r() * 9)) % PRINTS.length]; s.why = 's_print'; s.row = [0, 1]; } else if (w < 0.75) { s.as.day = 0.3 + r() * 1.1; s.why = 's_early'; s.row = 2; } else { s.as.day = 10.1 + r() * 0.7; s.why = 's_late'; s.row = 2; } } }
      else if (kind === 'duo') { s.as.step = 1; const late = seen.duo > 1 && lie && r() < 0.7, two = { ...s, id: s.id + 'b', as: { ...s.as, step: 2 }, think: 0.72 }; if (late) { s.ans = 'right'; s.bad = 'left'; two.ans = 'left'; two.bad = 'right'; const keep = s.as; s.as = two.as; twist(); two.as = s.as; two.row = s.row; two.why = 's_second'; two.think = s.think - 0.08; s.as = keep; s.row = s.why = null; s.think = 0.85; } else if (lie) twist(); if (!lie || late) s.two = two; }
      else if (lie) twist();
      const ans = s.two ? s.two.ans : s.ans === 'up' ? 'left' : s.ans; if (ans === lastAns) runOf++; else { lastAns = ans; runOf = 1; } if (i < 2) s.slow = 1; return s;
    };

    // ----- the papers come and go -----
    const place = (o, side) => { o.g.position.copy(home(side)); o.g.rotation.set(0, side === 'left' ? R.yaw : -R.yaw, 0); o.g.scale.setScalar(1); }, flipIn = o => { o.g.visible = true; place(o, 'left'); quiet(g.tween(0.2, k => { o.g.rotation.y = R.yaw - (1 - k) * 1.5; o.g.scale.setScalar(0.86 + 0.14 * k); }, 'back')); }, flipOut = o => quiet(g.tween(0.1, k => { o.g.rotation.y = R.yaw + k * 1.5; }, 'lin').then(() => { if (cur?.a !== o) o.g.visible = false; }));
    const comeIn = o => { place(o, 'right'); o.g.visible = true; const to = home('right'), from = V(R.spot.x + 0.35, R.spot.y + 1.5, R.spot.z + 0.8); o.fly = true; quiet(g.tween(0.24, (e, k) => { o.g.position.lerpVectors(from, to, e); o.g.position.y += Math.sin(k * Math.PI) * 0.25; o.g.scale.setScalar(0.25 + 0.75 * e); o.g.rotation.set((1 - e) * -0.5, -R.yaw, (1 - e) * 0.4); }, 'back').then(() => { o.fly = false; })); };
    const turnOver = o => { o.fly = true; g.audio.play('page'); quiet(g.tween(0.26, k => { o.g.rotation.y = -R.yaw + (1 - k) * -Math.PI; o.g.position.y = home('right').y + Math.sin(k * Math.PI) * 0.16; }, 'out').then(() => { o.fly = false; })); };
    const throwOff = (o, dir) => { o.fly = true; const p = o.g.position.clone(), z = o.g.rotation.z, far = P ? 2.2 : 3.6; o.wick(null); quiet(g.tween(0.34, (e, k) => { o.g.position.set(p.x + dir * far * e, p.y + Math.sin(k * 2.2) * 0.45 - e * (dir > 0 ? 0.1 : 0.9), p.z - e * (dir > 0 ? 2.6 : 0.4)); o.g.rotation.z = z - dir * e * (dir > 0 ? 0.35 : 1.5); o.g.scale.setScalar(1 - e * (dir > 0 ? 0.72 : 0.5)); }, 'in').then(() => { o.g.visible = false; o.fly = false; })); };
    let ai = 0, bi = 0, ready = null; const prep = () => { if (ready) return ready; const s = make(R.queue[0]); s.a = R.a[ai ^= 1]; s.b = R.b[bi ^= 1]; ready = s; s.stage = 0; return s; }, ink = () => { const s = prep(); while (s.stage < 2) draw(s); return s; }, draw = s => { if (s.stage === 0) s.a.draw(s.ag); else if (s.stage === 1) s.b.draw(s.as); s.stage++; };

    // ----- people -----
    const enter = () => { const id = R.queue.shift(), p = R.people[id]; R.now = id; R.queue.push(R.nextWho()); quiet(g.move(p, R.spot, 0.3, { hop: 0.75, ease: 'out' })); p.look('camera'); p.rotation.y = 0; R.queue.forEach((q, i) => { const o = R.people[q]; if (!o.visible) { o.position.copy(R.wait[2]).add(V(P ? -1 : -1.8, 0, 0)); o.reset?.(); o.rotation.set(0, 0, 0); o.scale.setScalar(R.scale); o.visible = true; } quiet(g.move(o, R.wait[i], 0.34 + i * 0.06, { hop: 0.35 })); }); return p; };
    const leave = (p, how) => { const a = p.position.clone(); p.look(null); const to = how === 'yes' ? V(P ? 2.6 : 5.6, a.y - 0.2, 5) : how === 'fox' ? V(P ? 1.8 : 3.5, 5.5, -3) : V(a.x + (P ? -0.5 : -0.9), a.y - 2.9, 5.2); if (how !== 'fox') p.emote(how === 'yes' ? 'joy' : 'surprise'); quiet(g.tween(how === 'fox' ? 0.7 : 0.42, (e, k) => { p.position.lerpVectors(a, to, e); if (how === 'yes') p.position.y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.5; if (how === 'fox') { p.position.y += Math.sin(k * Math.PI) * 1.2; p.rotation.z = -e * 7; p.scale.setScalar(R.scale * (1 - e * 0.85)); } }, how === 'yes' ? 'lin' : 'in').then(() => { p.visible = false; p.rotation.set(0, 0, 0); p.scale.setScalar(R.scale); })); };
    const pay = (n, to, bad) => { for (let i = 0; i < n; i++) { const c = R.coins[R.coinI++ % R.coins.length], a = V(GATE[0], GATE[1], GATE[2] + 1); quiet(g.wait(i * 0.06).then(() => { c.visible = true; return g.tween(0.42, (e, k) => { c.position.lerpVectors(a, to, e); c.position.y += Math.sin(k * Math.PI) * 1.8; c.rotation.y = e * 9; c.scale.setScalar(2.4 - 1.3 * e); }, 'in'); }).then(() => { c.visible = false; g.burst(c, bad ? PAL.bad : PAL.sysLight, 8, { speed: 2, size: 0.22, life: 0.5 }); })); } };

    // ----- the answer of the player -----
    const answer = d => { if (!cur || cur.over || cur.t < LANDED || d === 'tap' || d === 'down') return; if (cur.kind === 'key' && d === 'up') return; if (cur.lit && d !== cur.ans) { /* first visitors: the paper resists once */ cur.lit = 0; } cur.over = true; cur.done(d); };
    g.gesture(answer, { swipe: true }); for (const [o, d] of [[R.no, 'left'], [R.yes, 'right'], [R.bell, 'up']]) g.pick(o, () => answer(d), { hover: false, tol: 40, center: V(0, 0.35, 0) }); R.keys.forEach((k, i) => g.pick(k, () => { if (cur?.kind === 'key') answer(i ? 'right' : 'left'); }, { hover: false, tol: 60 }));
    g.on((dt, t) => {
      wheel = damp(wheel, R.key * TAU * 0.4, 9, dt); door.userData.wheel.rotation.z = -wheel; petals = damp(petals, 0, 7, dt); door.open(petals); lm.swell(Math.min(0.5, 0.1 + g.combo / 50)); door.setGlow(0.35 + Math.min(0.4, g.combo / 40) + petals * 0.7);
      const ptr = g.pointer, held = ptr.down && !g.app.input.active && g.live && !g.paused, dx = held ? (ptr.x - ptr.sx) / Math.min(70, innerWidth * 0.12) : 0; lean = damp(lean, Math.max(-1.1, Math.min(1.1, dx)), held ? 34 : 14, dt);
      if (!cur || !g.live || g.paused) { if (!g.live) g.hint = { wait: true }; return; } cur.t += dt; if (!cur.over && ready && ready.stage < 2 && cur.t > 0.3) draw(ready); if (!cur.over && !ready && cur.t > 0.26 && cur.kind !== 'key') prep();
      if (cur.over) { bellTag.show(false); g.hint = { wait: true }; R.yes.lit(0); R.no.lit(0); return; } let show = lean; if (cur.slow && cur.t > 1.5) { const q = ((cur.t - 1.5) % 1.7) / 1.7; show += (cur.ans === 'right' ? 1 : -1) * Math.sin(Math.min(1, q * 1.8) * Math.PI) * 0.55; if (cur.row != null) { const f = 0.22 + 0.2 * Math.sin(t * 8); cur.a.flash(cur.row, '#ff8a3a', f); cur.b.flash(cur.row, '#ff8a3a', f); } }
      if (cur.b) { if (!cur.b.fly) { const h = home('right'); cur.b.g.position.set(h.x + show * 0.42, h.y + Math.sin(t * 1.7) * 0.012 - Math.abs(show) * 0.05, h.z + Math.abs(show) * 0.1); cur.b.g.rotation.z = -show * 0.2; } cur.b.seal(Math.max(0, show) * 0.75, 1.5 - 0.4 * Math.max(0, show)); cur.b.cross(Math.max(0, -show) * 0.75, 1.4 - 0.4 * Math.max(0, -show)); const left = 1 - cur.t / cur.limit; cur.b.wick(Math.max(0, left), 1 - PERFECT); }
      R.yes.lit(Math.max(0, show)); R.no.lit(Math.max(0, -show)); R.bell.call(cur.kind === 'phrase' ? 0.55 + 0.35 * Math.sin(t * 9) : 0); bellTag.show(cur.kind === 'phrase');
      if (cur.t >= cur.limit) { cur.over = true; cur.done('late'); return; } g.hint = { key: cur.ans, id: cur.id, in: Math.max(0, cur.think - cur.t), bad: { key: cur.bad } };
    });
    const play = s => { s.t = 0; s.over = false; cur = s; return g._p(ok => { s.done = ok; }); }, grade = (s, d) => { const f = s.t / s.limit; if (s.t < (d === 'up' ? 0.4 : READ)) return 'good'; return f < PERFECT ? 'perfect' : f < GREAT ? 'great' : 'good'; }, over = g.until(() => !g.live).then(() => 'end');
    const limit = s => (s.slow ? 9 : g.ramp(5.4, 2.9)) * ({ queue: 1.15, key: 0.85, phrase: 0.9 }[s.kind] || 1);
    const shown = async (s, d) => { // the wrong choice is played out: what was signed is what happens
      const p = R.people[s.who], o = s.b; if (d === 'right') { await slam(g, R.yes, o); o.seal(1); g.audio.play('lock'); g.cam.shake(0.3); s.a.flash(s.row, '#ff5a4a'); o.flash(s.row, '#ff5a4a', 0.5); o.tint('#ffc4ba'); R.desk.cat?.wake(1); pay(s.kind === 'phrase' || s.as.inf ? 5 : 2, V(P ? 2.4 : 5, 4.2, 6), true); if (s.kind === 'phrase') p.emote('joy'); } else { await slam(g, R.no, o, -1); o.cross(1); s.a.flash(null, '#3fe08c', 0.3); o.flash(null, '#3fe08c', 0.3); p.emote('worry'); }
      await g.wait(1.05); s.a.flash(null, '#fff', 0); throwOff(o, d === 'right' ? 1 : -1); R.desk.cat?.wake(0); leave(p, s.kind === 'phrase' ? 'no' : d === 'right' ? 'no' : 'no');
    };

    // ----- the fresh key and the burnt one -----
    const keyRound = async () => {
      const i = count++, r = rng((g.seed % 99991) * 13 + i * 101 + 5), side = r() < 0.5 ? 0 : 1, now = KEYS[R.key % KEYS.length], old = KEYS[(R.key + KEYS.length - 1 - (seen.key > 1 && r() < 0.5 ? 1 : 0)) % KEYS.length], s = { id: 'k' + i, kind: 'key', ans: side ? 'right' : 'left', bad: side ? 'left' : 'right', think: 0.85, slow: 0 }; seen.key++; g.fresh(); tell('w_key'); s.limit = limit(s) * (seen.key < 2 ? 1.5 : 1);
      R.lock.setHash(now); R.lock.open(0); R.lock.setGlow(0.5); labels.forEach(q => q.show(false)); quiet(g.pop(R.lock, 0.62, 0.22)); R.keys.forEach((k, j) => { k.userData.face.material.map = glyphTex(j === side ? now : old); k.fade(j === side || seen.key > 1 ? 1 : 0.35); k.position.copy(home(j ? 'right' : 'left')).add(V(0, -0.2, 0)); k.rotation.set(0, 0, 0); quiet(g.pop(k, P ? 0.62 : 0.78, 0.22 + j * 0.04)); }); g.audio.play('whoosh');
      const d = await Promise.race([play(s), over]); if (d === 'end') return; const j = d === 'left' ? 0 : 1, k = R.keys[j], a = k.position.clone(), to = R.lock.position.clone().add(V(0, 0, 0.35)); if (d === 'late') { g.miss('late', { at: R.lock, cost: 1 }); await g.wait(0.7); } else {
        await g.tween(0.12, e => { k.position.lerpVectors(a, to, e); }, 'in'); if (d === s.ans) { g.audio.play('lock'); g.hit(grade(s, d), { at: halo, base: 60 }); petals = 0.8; quiet(g.tween(0.22, e => { k.rotation.z = -e * 1.5; R.lock.open(e * 0.9); }, 'out')); await g.wait(0.16); } else { g.miss('s_key', { at: k, cost: 2 }); g.burst(k, ['#6a5a78', '#3a3048'], 22, { speed: 2, add: 0, kind: 4, size: 0.4 }); k.fade(0.1); await g.tween(0.34, e => { k.position.lerpVectors(to, a, e); k.position.y -= e * e * 1.2; k.rotation.z = e * 2.4; }, 'out'); await g.wait(0.8); } }
      labels.forEach(q => q.show(true)); quiet(g.vanish(R.lock, 0.14)); R.keys.forEach(q => quiet(g.vanish(q, 0.14))); cur = null;
    };

    // ----- the game -----
    while (g.live) {
      const s = ink(); ready = null; const p = enter(); g.fresh(); s.limit = limit(s); if (s.kind === 'phrase') tell('w_phrase'); if (s.kind === 'permit') tell('w_permit'); if (s.kind === 'duo') { tell('w_duo'); } if (s.kind === 'queue') tell('w_queue'); if ((s.kind === 'duo' || s.kind === 'queue') && !frame) { frame = true; g.status('integration'); petals = 0.9; R.key++; door.setHash(KEYS[R.key % KEYS.length]); g.burst(V(GATE[0], GATE[1], GATE[2] + 1), PAL.paliLight, 70, { speed: 9, grav: -1.5, life: 1.6, size: 0.5 }); }
      flipIn(s.a); R.desk.cat?.jump(); comeIn(s.b); g.audio.play('page'); let step = s, d; s.id0 = s.id;
      for (;;) {
        d = await Promise.race([play(step), over]); if (d === 'end') return; const o = step.b, ok = d === step.ans || d === step.also;
        if (d === 'late') { o.wick(null); if (step.ans === 'right') g.miss('late', { at: o.g, cost: 1 }); else g.audio.play('drop'); throwOff(o, -1); leave(p, 'no'); if (step.ans === 'right') await g.wait(0.8); break; }
        if (!ok) { if (d === 'up') { R.bell.ring(0.5); g.miss('r_bell', { at: R.bell, cost: 2 }); p.emote('surprise'); await g.wait(1); throwOff(o, -1); leave(p, 'no'); break; } g.miss(d === 'right' ? step.why : 'r_ok', { at: o.g, cost: d === 'right' ? 3 : 2 }); await shown(step, d); break; }
        const q = grade(step, d);
        if (d === 'right') {
          g.hit(q, { at: halo, base: 60 }); await slam(g, R.yes, o); o.seal(1, 1); g.audio.play('hammer'); g.cam.shake(0.09); g.burst(V(o.g.position.x, o.g.position.y, 8.95), PAL.paliLight, 16, { speed: 2.6, kind: 3, add: 0, k: 1, size: 0.18, life: 0.6, grav: -2, spin: 5 });
          if (step.two) { await g.wait(0.1); const two = step.two; two.a = s.a; two.b = o; two.who = s.who; two.limit = limit(two) * 0.95; two.two = null; o.draw(two.as); turnOver(o); step = two; continue; }
          if (frame) { R.key++; sinceKey++; petals = 0.75; door.setHash(KEYS[R.key % KEYS.length]); } pay(1, V(p.position.x, p.position.y + 1.8, p.position.z)); throwOff(o, 1); quiet(g.wait(0.1).then(() => leave(p, 'yes'))); break;
        }
        if (d === 'up') { g.hit(q, { at: halo, base: 90 }); R.bell.ring(); g.audio.play('ring', { pitch: 7 }); R.bell.call(0); p.mask && quiet(g.tween(0.5, e => { p.mask.position.y += 0.02; p.mask.position.z += 0.03; p.mask.rotation.x = -e * 5; }, 'out')); g.burst(V(0, R.spot.y + 1.9, R.spot.z), ['#cbbfe0', '#fff', '#8f7fb0'], 26, { speed: 4, kind: 4, add: 0, k: 1, size: 0.6, life: 0.8, grav: 0 }); throwOff(o, -1); leave(p, 'fox'); break; }
        g.hit(q, { at: halo, base: 60 }); await slam(g, R.no, o, -1); o.cross(1); g.audio.play('drop'); if (step.row != null) { o.flash(step.row, '#ff5a4a', 0.5); s.a.flash(step.row, '#ff8a3a', 0.3); } await g.wait(0.06); g.burst(V(o.g.position.x, o.g.position.y, 8.95), ['#fff6e6', '#dcd9f2'], 14, { speed: 3, kind: 7, add: 0, k: 1, size: 0.15, life: 0.55, spin: 7 }); throwOff(o, -1); leave(p, 'no'); break;
      }
      cur = null; await g.wait(0.07); flipOut(s.a); if (!g.live) return; if (frame && g.k >= T_QUEUE && sinceKey >= 3) { sinceKey = 0; await keyRound(); }
    }
  },

  async end(g) { const R = g.room; R.sheets.forEach(s => { s.g.visible = false; }); R.lock.visible = false; R.keys.forEach(k => { k.visible = false; }); g.app.post?.focus?.(null); for (const id of R.queue) R.people[id].emote('wave'); R.lm.swell(1); R.door.setGlow(2); g.burst(V(0, 12, -6), PAL.pali, 90, { speed: 11, grav: -1, life: 2.4, size: 0.42 }); quiet(g.cam.frame({ at: [0, 7.4, -7], w: 24, h: 15.5, yaw: 0.05, pitch: 0.02, portrait: { at: [0, 8.4, -7], w: 14, h: 19 } }, 2.2)); await g.wait(1.3); },
};
