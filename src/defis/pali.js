// Challenge of the Pali garden: on one side what was agreed, on the other what somebody asks us to sign. The same thing: sign. Anything else: refuse.
// It is played on a writing table seen from above. Three kinds of objects: the sheets, the padlocks that change, and the seal with our golden pearl. The line to sign on grows shorter: that is the time left.
// Everything lies in the bed: its x goes to the right of the screen, its y up the screen, its z out of the wood.
import { THREE, rng } from '../core/kit.js';
import { stage } from '../core/stage.js';
import { crew } from '../levels/set_pali.js';
import { Padlock } from '../levels/pali_parts.js';
import { unseen } from './unseen.js';
import { desk, dish, Leaf, Seal, Stroke } from './pali_desk.js';

const text = {
  fr: {
    _title: 'Signe ou refuse', _rule: 'Signe seulement les demandes **identiques** à ce qui était convenu.', _how: 'Compare, puis glisse à droite pour **signer**, à gauche pour **refuser**.', _learn: 'Une signature autorise exactement ce qui est écrit. Alors lis, puis signe.', _note: 'La serrure qui change à chaque paiement, celle du [[frame|compte Frame]], est encore en intégration.',
    yes: 'Signer', no: 'Refuser', agreed: 'Convenu', asked: 'Demandé',
    sum: '{n} SYS', to: 'pour {who}', max: 'Limite : {n} SYS', nomax: 'Sans limite', bot: 'pour l’assistant', key: 'Ta clé privée', why: 'pour vérifier',
    s_who: 'Ce n’est pas le bon nom : lis-le en entier.', s_addr: 'Deux signes changés : c’est une autre adresse.', s_sum: 'Tu signes le montant écrit, pas la promesse.', s_nomax: 'Sans limite, tout peut partir plus tard.', s_max: 'Ce n’est pas la limite convenue : lis le nombre.', s_key: 'Ta clé privée ne se donne jamais.', s_lock: 'Ce n’est pas la même serrure.',
    r_ok: 'Tout était identique : tu pouvais signer.', late: 'Pas de signature : rien n’a bougé.', w_max: 'Une limite : compare le nombre', w_addr: 'Une adresse : compare chaque signe', w_lock: 'Des serrures : compare les dessins', w_key: 'On demande ta clé privée ?',
  },
  en: {
    _title: 'Sign or refuse', _rule: 'Sign only the requests that are **identical** to what was agreed.', _how: 'Compare, then swipe right to **sign**, left to **refuse**.', _learn: 'A signature authorizes exactly what is written. So read first, then sign.', _note: 'The padlock that changes after each payment, the one of the [[frame|Frame account]], is still in integration.',
    yes: 'Sign', no: 'Refuse', agreed: 'Agreed', asked: 'Asked',
    sum: '{n} SYS', to: 'for {who}', max: 'Limit: {n} SYS', nomax: 'No limit', bot: 'for the assistant', key: 'Your private key', why: 'to check it',
    s_who: 'That is not the right name: read all of it.', s_addr: 'Two characters changed: it is another address.', s_sum: 'You sign the amount written, not the promise.', s_nomax: 'With no limit, everything can leave later.', s_max: 'That is not the agreed limit: read the number.', s_key: 'You never give your private key.', s_lock: 'That is not the same padlock.',
    r_ok: 'Everything was identical: you could sign.', late: 'No signature: nothing moved.', w_max: 'A limit: compare the number', w_addr: 'An address: compare every character', w_lock: 'Padlocks: compare the drawings', w_key: 'They want your private key?',
  },
};

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {}), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** when each new kind of request arrives, as a share of the time */
const T_MAX = 0.20, T_ADDR = 0.40, T_LOCK = 0.62;
/** an answer counts once the sheet has landed; before READ nobody has compared anything, so it is never better than 'good' (in seconds). Then two shares of the time given */
const LANDED = 0.28, READ = 0.55, PERFECT = 0.36, GREAT = 0.62, BASE = 60;
/** people, and the name that looks like theirs */
const NAMES = [['Nova', 'Nora'], ['Orso', 'Orsa'], ['Maren', 'Karen'], ['Vega', 'Vera'], ['Zélie', 'Amélie'], ['Ida', 'Ada'], ['Noé', 'Zoé'], ['Ferro', 'Ferry']], SUMS = [12, 15, 18, 24, 25, 32, 36, 45, 48, 52, 64, 75, 85, 96, 120, 140, 180, 250], HEX = '0123456789ABCDEF';

/** the same address with two characters changed: anywhere, or two neighbours swapped */
function forged(a, r, sly) {
  const c = [...a], at = [2, 3, 4, 5, 7, 8, 9, 10]; if (sly) { const L = at.filter(i => i !== 5 && i !== 10 && c[i] !== c[i + 1]); if (L.length) { const i = L[Math.floor(r() * L.length)]; [c[i], c[i + 1]] = [c[i + 1], c[i]]; return c.join(''); } }
  const i = Math.floor(r() * 8); let j = Math.floor(r() * 7); if (j >= i) j++; for (const q of [i, j]) { const o = HEX.indexOf(c[at[q]]); c[at[q]] = HEX[(o + 3 + Math.floor(r() * 10)) % 16]; } return c.join('');
}
const address = r => { const h = () => HEX[Math.floor(r() * 16)]; return `0x${h()}${h()}${h()}${h()}…${h()}${h()}${h()}${h()}`; };
function otherSum(n, r, lvl) { const s = String(n), q = r(); if (lvl === 0 || q < 0.3) return n * 10; if (lvl === 2 && q > 0.62) { const d = Math.max(1, Math.floor(r() * 6)); return (n % 10) + d < 10 ? n + d : n - d; } if (s[0] !== s[1] && s[1] !== '0') return +(s[1] + s[0] + s.slice(2)); return n + 100; }

/** every request comes from the draw and from its number: the same row for everybody who plays this draw */
function draw(g) {
  const seen = { pay: 0, max: 0, addr: 0, lock: 0, key: 0 }, r0 = rng(g.seed % 99991 + 17); let count = 0, sly = 4 + Math.floor(r0() * 2), run = 0, last = null, seed = 3 + Math.floor(r0() * 40);
  return () => {
    const i = count++, r = rng((g.seed % 99991) * 13 + i * 101 + 5), k = g.k, lvl = k < 0.22 ? 0 : k < 0.5 ? (r() < 0.45 ? 0 : 1) : 2, q = r(), dice = r(), w = r(), n = SUMS[Math.floor(r() * SUMS.length)], [who, twin] = NAMES[Math.floor(r() * NAMES.length)], T = (key, vars) => g.t(key, vars), num = v => g.num(v);
    let kind = 'pay'; if (i === sly) { kind = 'key'; sly += 6 + Math.floor(r() * 3); } else if (k >= T_LOCK && (!seen.lock || q < 0.34)) kind = 'lock'; else if (k >= T_ADDR && (!seen.addr || q < 0.62)) kind = 'addr'; else if (k >= T_MAX && (!seen.max || q > 0.74)) kind = 'max';
    let lie = i === 0 ? false : i === 1 ? true : i === 2 ? false : dice < 0.52; if (kind === 'key' || kind === 'max' && !seen.max) lie = true; else if (kind === 'lock' && !seen.lock) lie = false; else if (run >= 3) lie = !last; if (lie === last) run++; else { last = lie; run = 1; }
    const s = { id: 'v' + i, kind, first: !seen[kind]++, ans: lie ? 'left' : 'right', bad: lie ? 'right' : 'left', why: null, row: null, think: 0.8, slow: i < 2 };
    if (kind === 'lock') { seed = seed % 90 + 1 + Math.floor(r() * 5); s.a = seed; s.b = lie ? (seed + 7 + Math.floor(r() * 60)) % 97 : seed; s.think = 0.85; if (lie) s.why = 's_lock'; return s; }
    const sum = T(kind === 'max' ? 'max' : 'sum', { n: num(kind === 'max' ? n * 10 : n) }), to = kind === 'max' ? T('bot') : T('to', { who }), a = address(r); s.a = kind === 'addr' ? [sum, to, a] : [sum, to]; s.b = [...s.a]; if (!lie) return s;
    if (kind === 'key') { s.b = [T('key'), T('why')]; s.why = 's_key'; s.row = 0; s.think = 0.55; }
    else if (kind === 'max') { const open = s.first || w < 0.45; s.b[0] = open ? T('nomax') : T('max', { n: num(otherSum(n, r, lvl) * 10) }); s.why = open ? 's_nomax' : 's_max'; s.row = 0; s.think = open ? 0.62 : 0.8; }
    else if (kind === 'addr' && (s.first || w < 0.62)) { s.b[2] = forged(a, r, lvl > 1 && r() < 0.5); s.why = 's_addr'; s.row = 2; s.think = 1.05; }
    else if (i > 1 && w < (kind === 'addr' ? 0.8 : 0.5)) { let o = NAMES[Math.floor(r() * NAMES.length)][0]; if (o === who) o = 'Bob'; s.b[1] = T('to', { who: lvl ? twin : o }); s.why = 's_who'; s.row = 1; s.think = 0.8; }
    else { s.b[0] = T('sum', { n: num(otherSum(n, r, lvl)) }); s.why = 's_sum'; s.row = 0; s.think = lvl ? 0.85 : 0.65; } return s;
  };
}

/** a sheet, or a padlock: what comes, is compared, and leaves. `mark` underlines a row in red. A padlock that asks for a signature brings a slip of paper with it: under it on a phone, beside it on a wide screen */
class Card extends THREE.Group {
  constructor(size, mine, port) { super(); this.at = port ? { x: 0, y: -1.02, w: 1.90 } : { x: 1.42, y: -0.12, w: 1.50 }; this.k = size; this.mine = mine; this.sheet = new Leaf({ tint: mine ? '#cfdcf2' : '#fbf6ea', K: 300, rule: false, spot: 0 }); this.lock = new Padlock({ kind: 'print', seen: 1 }); this.lock.position.set(0, mine ? -0.06 : 0.10, 0.29); this.add(this.sheet, this.lock); if (!mine) { this.slip = new Leaf({ w: this.at.w, h: 0.62, tint: '#fbf6ea', K: 60, rule: false, spot: 0 }); this.slip.position.set(this.at.x, this.at.y, 0); this.slip.print.position.set(this.at.w / 2 - 0.33, 0, 0.05); this.add(this.slip); } this.visible = false; }
  set(v) { this.isLock = typeof v === 'number'; this.sheet.visible = !this.isLock; this.lock.visible = this.isLock; if (this.slip) { this.slip.visible = this.isLock; this.slip.print.k(0); } if (this.isLock) { this.lock.draw(v).show(1); this.lock.turn.rotation.y = 0; } else { const three = v.length > 2, S = this.sheet; S.type = three ? 0.255 : 0.30; S.lead = three ? 0.325 : 0.375; S.write(v); S.bad(0, 0); S.ok(0); S.tear(0); S.fade(0); S.print.k(0); } this.rotation.set(0, 0, 0); this.scale.setScalar(this.k); return this; }
  mark(i, k = 1) { if (!this.isLock && i != null) this.sheet.bad(i, k); } glad(k) { if (this.isLock) this.lock.warm(k); else this.sheet.ok(k * 0.6); }
  /** the print of the seal is there */
  signed() { (this.isLock ? this.slip : this.sheet).print.k(0.93); }
  /** where the seal comes down */
  get spot() { return (this.isLock ? V(this.at.x + this.at.w / 2 - 0.33, this.at.y, 0.04) : this.sheet.spot().setZ(0.04)).multiplyScalar(this.k).applyQuaternion(this.quaternion).add(this.position); }
  dispose() { this.sheet.dispose(); this.lock.dispose(); this.slip?.dispose(); }
}

export const defi = {
  id: 'pali', status: 'mainnet', statuses: ['mainnet', 'integration'], gesture: 'swipe', seconds: 75, medals: [4000, 10000, 15500], text,
  async setup(g) {
    const S = g.S = stage(g), port = g.portrait, flat = !port && innerHeight < 480, cy = 2.9, TOP = 0.86, P = S.board({ at: [0, cy, 0], tall: 100, wide: 84 }), R = g.room = { P, port }; S.calm(); S.floor = TOP; unseen(g, { children: g.isle.landmark.group.children.slice(1) }); /* all but the raked gravel */ { const c = g.cam.rig, v = c.sway; c.sway = 0.2; g.offs.push(() => { c.sway = v; }); } /* seen from above, the breath of the camera turns what one reads */ g.env.target = 0.36; crew(g, { hana: [-11.5, 0, -1.5, 0.9] });
    const bed = R.bed = S.add(new THREE.Group()); bed.rotation.x = -Math.PI / 2; bed.position.set(0, TOP, cy); bed.updateMatrix(); /** from the bed to the stage */ R.out = p => p.clone().applyMatrix4(bed.matrix); const T = S.add(port ? desk({ y: TOP, z: 0.95, w: 4.75, d: 7.7, tools: [[-0.95, 2.95, 1.45, 0.72]], petals: [[1.55, 2.3], [1.2, 3.1], [1.75, -3.3], [-1.6, -3.35], [0.75, 3.45]] }) : desk({ y: TOP, z: 0.35, w: 13.9, d: 6.7, tools: [[-3.4, 2.3, 1.45, 0.9]], petals: [[-5.7, 1.6], [-6.1, 2.4], [6.0, -2.4], [5.6, 2.6], [0.2, 2.7], [-0.1, -2.6]] })); g.offs.push(() => T.dispose()); g.messages('low'); /* below the sheets, never behind them */
    const w = P.m(port ? 318 : flat ? 470 : 430), k = R.k = w / 3.12; R.left = P([50, 17], flat ? [27, 36] : [29, 38]); R.right = P([50, 65], flat ? [73, 36] : [71, 38]); R.far = P.m(port ? 420 : 620); R.pr = P.m(port ? 15 : flat ? 20 : 19); const y = P([50, 104], flat ? [50, 78] : [50, 82]).y, dx = P.m(port ? 92 : 118); R.no = V(R.right.x - dx, y, 0.1); R.yes = V(R.right.x + dx, y, 0.1);
    R.a = [0, 1].map(() => new Card(k, true, port)); R.b = [0, 1].map(() => new Card(k, false, port)); R.right.z = 0.006; const D = dish(R.pr); R.seal = new Seal(S, R.pr); R.home = V(R.right.x, y, 0); D.position.copy(R.home); R.rest = R.home.clone().setZ(0.095 * R.seal.s); R.seal.position.copy(R.rest); R.seal.rotation.z = 0.12; bed.add(...R.a, ...R.b, D, R.seal); g.offs.push(() => { [...R.a, ...R.b].forEach(c => c.dispose()); R.seal.dispose(); R.line.dispose(); });
    R.line = new Stroke(); bed.add(R.line); R.line.visible = false; R.next = draw(g); const xy = g._xy; g._xy = at => { const p = xy.call(g, at), m = Math.min(130, innerWidth * 0.31); p.x = clamp(p.x, m, innerWidth - m); return p; };
    const hw = (port ? 350 : 1180) / 2 / (port ? 100 : 84), hh = (port ? 480 : 430) / 2 / (port ? 100 : 84); await S.frame([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => R.out(V(x * hw, cy + y * hh, 0))), { big: 9, pitch: port ? 1.42 : 1.36, dur: 1.6, area: port ? { y0: 0.125, y1: 0.80 } : flat ? { y0: 0.235, y1: 0.9 } : { y0: 0.13, y1: 0.86 } });
  },

  async run(g) {
    const R = g.room, P = R.P, k = R.k, half = 0.70 * k, pin = (p, key, side, cls) => { const o = new THREE.Object3D(); R.bed.add(o); o.position.copy(p); const T = g.tag(o, g.t(key), { cls, line: false, ...(side ? { side, r: half } : {}) }); return { o, T }; };
    pin(R.left, 'agreed', 'up', ''); pin(R.right, 'asked', 'up', ''); const no = pin(R.no, 'no', null, 'big bad'), yes = pin(R.yes, 'yes', null, 'big good'); let cur = null, lean = 0, frame = false, ai = 0, bi = 0; const told = {};
    const answer = d => { if (!cur || cur.over || cur.t < LANDED || (d !== 'left' && d !== 'right')) return; cur.over = true; cur.done(d); };
    g.gesture(answer, { swipe: true }); for (const [q, d] of [[no, 'left'], [yes, 'right']]) g.pick(q.o, () => answer(d), { hover: false, tol: 44 });
    const seal = R.seal, hop = (a, b, q, h) => { seal.position.lerpVectors(a, b, q); seal.position.z += Math.sin(q * Math.PI) * h; }, home = () => { const a = seal.position.clone(); quiet(g.tween(0.24, q => { if (!seal.busy) hop(a, R.rest, q, 0.5); }, 'io')); };
    g.on((dt, t) => {
      const ptr = g.pointer, held = ptr.down && !g.app.input.active && g.live && !g.paused, dx = held ? (ptr.x - ptr.sx) / Math.min(70, innerWidth * 0.12) : 0; lean = damp(lean, clamp(dx, -1.1, 1.1), held ? 34 : 14, dt);
      if (!cur || !g.live || g.paused || cur.over) { R.line.visible = false; g.hint = { wait: true }; return; } cur.t += dt; let show = lean;
      if (cur.slow && cur.t > 1.5) { const q = ((cur.t - 1.5) % 1.7) / 1.7; show += (cur.ans === 'right' ? 1 : -1) * Math.sin(Math.min(1, q * 1.8) * Math.PI) * 0.55; if (cur.row != null) { cur.A.mark(cur.row); cur.B.mark(cur.row); } } // the first two: the sheet itself shows the way
      const B = cur.B, h = R.right; if (cur.t > LANDED) { B.position.set(h.x + show * P.m(34), h.y + Math.sin(t * 1.7) * 0.004, h.z + Math.abs(show) * 0.05); B.rotation.z = -show * 0.09; } const left = clamp(1 - cur.t / cur.limit), L = R.line, wide = (B.isLock ? B.at.w / 2 : 2.05) * k; L.visible = left > 0.01 && cur.t > LANDED; L.size(wide, 0.075 * k).k(left); L.rotation.z = B.rotation.z; L.position.set((B.isLock ? B.at.x - B.at.w / 2 + 0.20 : -1.56 + 0.24) * k, (B.isLock ? B.at.y : -0.51) * k, 0.055 * k).applyQuaternion(B.quaternion).add(B.position); L.color(left < 0.3 ? '#c4182c' : '#1d50cf');
      if (cur.t >= cur.limit) { cur.over = true; cur.done('late'); return; } g.hint = { key: cur.ans, id: cur.id, in: Math.max(0, cur.think - cur.t), bad: { key: cur.bad } };
    });
    const over = g.until(() => !g.live).then(() => 'end'), grade = s => { const f = s.t / s.limit; return s.t < READ ? 'good' : f < PERFECT ? 'perfect' : f < GREAT ? 'great' : 'good'; }, limit = s => (s.slow ? 9 : s.first ? g.ramp(5.4, 2.9) * 1.5 : g.ramp(5.4, 2.9)) * ({ addr: 1.15, key: 0.9 }[s.kind] || 1) * (g.helping ? 1.4 : 1);
    /** they come from the side, and leave where the answer sends them */
    const come = (c, home, from, dur) => { const a = home.clone().add(from).setZ(home.z + 0.16); c.visible = true; quiet(g.tween(dur, q => { if (cur?.B === c && cur.over) return; c.position.lerpVectors(a, home, q); c.rotation.z = -0.10 * (1 - q); }, 'out')); };
    /* on a wide screen what is refused leaves under the other sheet, never over it */ const off = (c, dir, dur = 0.3) => { const p = c.position.clone(), z = c.rotation.z, torn = dir < 0 && !c.isLock && !c.mine; quiet(g.tween(dur, q => { c.position.set(p.x + dir * R.far * q, p.y - (dir < 0 ? (R.port ? 0.7 : 2.9) * q : -0.15 * q), p.z + 0.12 * q); c.rotation.z = z - dir * 0.16 * q; c.scale.setScalar(k * (1 - 0.25 * q)); if (torn) c.sheet.tear(Math.max(0.001, Math.min(1, q * 1.9))); }, 'in').then(() => { c.visible = false; })); };
    /** the seal leaves its dish, comes down on the paper, and goes home. What it says stays */
    const sign = async c => { const a = seal.position.clone(); seal.busy = c; await g.tween(0.12, q => hop(a, c.spot, q, 0.22), 'in'); c.signed(); seal.busy = null; quiet(g.wait(0.05).then(home)); };

    while (g.live) {
      const s = R.next(); g.fresh(); s.limit = limit(s); s.t = 0; s.over = false; s.A = R.a[ai ^= 1].set(s.a); s.B = R.b[bi ^= 1].set(s.b); if (s.kind === 'lock' && !frame) { frame = true; g.status('integration'); }
      if (s.first && s.kind !== 'pay' && !told[s.kind]) { told[s.kind] = 1; g.toast('w_' + s.kind); g.sfx('quest'); } const far = R.port ? V(0, 0, 0) : V(0, 0, 0); come(s.A, R.left, far.clone().set(-R.far, 0, 0), 0.22); come(s.B, R.right, far.clone().set(R.far, 0, 0), 0.26); g.sfx('page'); cur = s; const d = await Promise.race([g._p(ok => { s.done = ok; }), over]); if (d === 'end') return;
      const { A, B } = s, at = R.out(B.position.clone().add(V(0, half * 0.4, 0.2))).toArray(), by = R.out(R.right.clone().add(V(1.16 * k, half * 1.06, 0.2))).toArray(); // the points sit on the free corner: the next sheet is read at once
      if (d === 'late') { if (s.ans === 'right') { g.miss('late', { at, by, cost: 1 }); await g.wait(0.5); } else g.sfx('drop'); off(B, -1); }
      else if (d === s.ans) {
        g.hit(grade(s), { at, by, base: s.kind === 'key' ? 90 : BASE, ring: 0 }); if (s.row != null) B.mark(s.row); if (d === 'right') { await sign(B); B.glad(1); g.sfx('lock'); await g.wait(0.09); off(B, 1); } else { g.sfx('whoosh', { d: 0.25 }); await g.wait(0.07); off(B, -1); }
      } else { // the wrong answer is played out, slowly enough to be read
        g.miss(d === 'right' ? s.why : 'r_ok', { at, by, cost: d === 'right' ? 3 : 2 }); A.mark(s.row); B.mark(s.row); if (d === 'right') { await sign(B); await g.wait(1.05); off(B, 1, 0.4); } else { A.glad(0.6); B.glad(0.6); await g.wait(1.05); A.glad(0); off(B, -1, 0.4); }
      }
      cur = null; await g.wait(0.08); off(A, -1, 0.2); await g.wait(0.05);
    }
  },

  async end(g) { const R = g.room; R.line.visible = false; g.sfx('star'); const L = [...R.a, ...R.b].filter(c => c.visible); g.tween(0.35, k => { for (const c of L) { c.scale.setScalar(R.k * (1 - k)); if (k >= 1) c.visible = false; } }, 'in').catch(() => {}); R.seal.busy = null; const s0 = R.seal.position.clone(), s1 = R.P([50, 45]).setZ(0.3); quiet(g.tween(0.9, k => { R.seal.position.lerpVectors(s0, s1, k); R.seal.position.z += Math.sin(k * Math.PI) * 0.6; R.seal.scale.setScalar(1 + 0.8 * k); R.seal.pearl.sign(k); }, 'io')); g.act('hana', 'joy', 'camera'); g.isle.landmark.setLit?.(1); await g.wait(1.3); quiet(g.tween(0.3, k => R.seal.scale.setScalar(Math.max(0.001, 1.8 * (1 - k))), 'in').then(() => { R.seal.visible = false; })); await g.wait(0.6); },
};
