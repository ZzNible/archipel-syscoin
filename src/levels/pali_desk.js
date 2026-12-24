// The counter of the garden gate: papers to compare, seals, bell, visitors. Shared by the chapter (slowly) and by the challenge (fast).
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, rng, glyphCanvas, logoTex, canvasTex, villager } from '../core/kit.js';
import { patch } from '../core/env.js';

const TAU = Math.PI * 2, W = 560, H = 680, once = f => { let v; return () => v ??= f(); };
/** size of a paper in metres */
export const PAPER = { w: 1.25, h: 1.25 * H / W };
const DISP = '"Syne Variable","Figtree Variable",sans-serif', BODY = '"Figtree Variable",Figtree,sans-serif', MONO = 'ui-monospace,Menlo,Consolas,"Liberation Mono",monospace';

// ---------- who may come: a face, a hat, an address (all invented) ----------
export const FRIENDS = {
  ferro: { name: 'Ferro', cloak: '#b4552d', a: '4B7E…09D2', bg: '#ffd2a3', skin: '#c98a5e', hair: '#4a2a22' },
  vega: { name: 'Vega', cloak: '#e2a63a', a: 'C16F…7A34', bg: '#bcd0ff', skin: '#e0a884', hair: '#ece6f2' },
  maren: { name: 'Maren', cloak: '#20707c', a: '92AD…E5B8', bg: '#a9e4e2', skin: '#a86c4a', hair: '#2b2238' },
  orso: { name: 'Orso', cloak: '#3f7a5c', a: '7F30…46C1', bg: '#cfe8b4', skin: '#d9a07a', hair: '#6b3f2a' },
  ida: { name: 'Ida', cloak: '#3f63c9', a: 'E85C…B21F', bg: '#c8d6ff', skin: '#f0c4a0', hair: '#c9632f' },
  noe: { name: 'Noé', cloak: '#8a55d6', a: '3D94…A07E', bg: '#e0ccff', skin: '#7a4c34', hair: '#2a1c2c' },
  zelie: { name: 'Zélie', cloak: '#17907a', a: 'A6B2…5F83', bg: '#b9f2e2', skin: '#f3c9a4', hair: '#8f3f6a' },
  nova: { name: 'Nova', cloak: '#3d57c4', a: '58E1…D94C', bg: '#b9d2ff', skin: '#e8b48c', hair: '#3a2a48' },
  obs: { name: '', a: '2E8A…F471', bg: '#ddd2ff', place: true },
  fox: { name: '???', a: 'F00D…6666', bg: '#d8cfe6', skin: '#fff', hair: '#5b3f8c' },
  bob: { name: 'Bob', a: 'B0B5…1337', bg: '#ffc9bd', skin: '#e0a884', hair: '#5a4a74' },
};
/** the networks and their real numbers */
export const NETS = { 57: ['NEVM', '#7a48e0'], 570: ['Rollux', '#0f8f95'], 5700: ['Tanenbaum', '#c26a10'], 57057: ['zkSYS test', '#1f9a6c'] };

const disc = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const oval = (x, cx, cy, rx, ry, c, a = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); x.fill(); };
const box = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
function star(x, cx, cy, r, c, n = 5, q = 0.45) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU - Math.PI / 2, k = i % 2 ? r * q : r; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.closePath(); x.fill(); }
/** five petals around a point: the emblem of the garden */
function flower(x, cx, cy, r, c, hole = null) { x.save(); x.translate(cx, cy); x.fillStyle = c; for (let i = 0; i < 5; i++) { x.save(); x.rotate(i / 5 * TAU); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.62, -r * 0.3, r * 0.6, -r * 0.98, r * 0.14, -r); x.lineTo(0, -r * 0.84); x.lineTo(-r * 0.14, -r); x.bezierCurveTo(-r * 0.6, -r * 0.98, -r * 0.62, -r * 0.3, 0, 0); x.fill(); x.restore(); } if (hole) disc(x, 0, 0, r * 0.26, hole); x.restore(); }

/** the portrait of somebody in a medallion of radius r: recognised by the shape of the hat and hair, not only by the colour */
export function portrait(x, id, cx, cy, r) {
  const F = FRIENDS[id]; x.save(); x.translate(cx, cy); x.scale(r / 100, r / 100); disc(x, 0, 0, 100, '#ffffff'); disc(x, 0, 0, 92, F.bg); x.beginPath(); x.arc(0, 0, 92, 0, TAU); x.clip();
  if (F.place) { box(x, -50, 10, 100, 70, 6, '#5b4a9a'); x.fillStyle = '#7d6cc4'; x.beginPath(); x.arc(0, 12, 54, Math.PI, 0); x.fill(); x.save(); x.rotate(-0.6); box(x, -10, -82, 22, 78, 6, '#e0a254'); box(x, -14, -90, 30, 16, 5, '#a8702c'); x.restore(); star(x, -52, -48, 13, '#fff'); star(x, 58, -30, 9, '#fff'); x.restore(); return; }
  const hair = F.hair, sk = F.skin, eyes = (y = 6) => { for (const s of [-1, 1]) { oval(x, s * 19, y, 6.5, 8.5, '#231634'); disc(x, s * 19 + 2, y - 3, 2.4, '#fff'); oval(x, s * 31, y + 17, 8, 5, '#ff7a6a55'); } x.strokeStyle = '#231634'; x.lineWidth = 4.5; x.lineCap = 'round'; x.beginPath(); x.arc(0, y + 12, 11, 0.35, Math.PI - 0.35); x.stroke(); };
  const body = c => { x.fillStyle = c; x.beginPath(); x.moveTo(-74, 110); x.quadraticCurveTo(-60, 44, 0, 44); x.quadraticCurveTo(60, 44, 74, 110); x.fill(); }, head = () => disc(x, 0, 4, 46, sk);
  if (id === 'ferro') { body('#c65f32'); head(); oval(x, 0, 38, 40, 26, hair); oval(x, 0, 22, 27, 13, sk); eyes(0); x.fillStyle = '#d9964e'; x.beginPath(); x.arc(0, -8, 55, Math.PI, 0); x.fill(); box(x, -62, -14, 124, 11, 5, '#a86f3a'); for (const s of [-1, 1]) { disc(x, s * 21, -32, 18, '#6b4335'); disc(x, s * 21, -32, 12, '#a8e2f2'); } }
  else if (id === 'vega') { body('#f0b83e'); for (const s of [-1, 1]) { oval(x, s * 48, 44, 12, 36, hair, s * 0.12); oval(x, s * 51, 74, 9, 7, '#e0604c'); } head(); eyes(10); oval(x, 0, -20, 84, 20, '#e8a820'); oval(x, 0, -24, 80, 16, '#f7c548'); x.fillStyle = '#f7c548'; x.beginPath(); x.ellipse(0, -28, 46, 44, 0, Math.PI, 0); x.fill(); box(x, -46, -36, 92, 9, 3, '#a8620f'); }
  else if (id === 'maren') { body('#1f7f8c'); oval(x, 40, -34, 25, 25, hair); disc(x, 0, -2, 53, hair); head(); eyes(10); x.fillStyle = '#e0452f'; x.beginPath(); x.moveTo(-52, -12); x.quadraticCurveTo(0, -46, 52, -12); x.lineTo(50, -32); x.quadraticCurveTo(0, -66, -50, -32); x.fill(); x.beginPath(); x.moveTo(-50, -20); x.lineTo(-86, -34); x.lineTo(-70, -6); x.fill(); for (let i = -2; i < 3; i++) disc(x, i * 19, -38 + i * i * 3, 4, '#fff'); x.strokeStyle = '#ffcf5a'; x.lineWidth = 5; x.beginPath(); x.arc(-46, 34, 9, 0, TAU); x.stroke(); }
  else if (id === 'orso') { disc(x, 0, -4, 68, '#2f6a4c'); body('#2f6a4c'); disc(x, 0, 2, 53, '#24513b'); head(); x.fillStyle = hair; x.beginPath(); x.moveTo(-47, 12); x.quadraticCurveTo(-44, 84, 0, 96); x.quadraticCurveTo(44, 84, 47, 12); x.quadraticCurveTo(26, 30, 0, 26); x.quadraticCurveTo(-26, 30, -47, 12); x.fill(); eyes(4); oval(x, 0, 24, 9, 6, '#b0603f'); }
  else if (id === 'ida') { body('#3f6ee0'); disc(x, 0, -60, 30, hair); disc(x, 0, -4, 53, hair); head(); x.fillStyle = hair; x.beginPath(); x.arc(0, 0, 50, Math.PI * 1.02, -0.02 * Math.PI); x.quadraticCurveTo(0, -30, -50, 0); x.fill(); x.strokeStyle = '#2f62ff'; x.lineWidth = 12; x.beginPath(); x.arc(0, 6, 54, Math.PI * 1.13, -Math.PI * 0.13); x.stroke(); eyes(12); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) disc(x, s * (26 + i * 9), 24 + i * 3, 2.4, '#b0562c'); }
  else if (id === 'noe') { body('#8a55d6'); for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI; disc(x, Math.cos(a) * 46, -2 + Math.sin(a) * 46, 22, hair); } disc(x, 0, -34, 34, hair); head(); eyes(8); x.strokeStyle = '#ffcf5a'; x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 20, 8, 17, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(-4, 6); x.lineTo(4, 6); x.stroke(); }
  else if (id === 'zelie') { body('#17907a'); disc(x, 0, -58, 27, hair); disc(x, 0, -4, 54, hair); for (const s of [-1, 1]) oval(x, s * 46, 22, 11, 26, hair); head(); x.fillStyle = hair; x.beginPath(); x.arc(0, -2, 48, Math.PI, 0); x.quadraticCurveTo(-6, -34, -48, -2); x.fill(); x.strokeStyle = '#6b4335'; x.lineWidth = 6; x.beginPath(); x.moveTo(-34, -80); x.lineTo(30, -40); x.stroke(); eyes(12); x.strokeStyle = '#ffcf5a'; x.lineWidth = 7; x.beginPath(); x.arc(20, 12, 19, 0, TAU); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(37, 20); x.lineTo(46, 62); x.stroke(); }
  else if (id === 'nova') { body('#3d6ae0'); x.fillStyle = '#8a5638'; x.beginPath(); x.arc(0, 0, 57, 0, TAU); x.fill(); for (const s of [-1, 1]) oval(x, s * 50, 24, 14, 28, '#6f4229'); disc(x, 0, 8, 43, sk); eyes(14); for (const s of [-1, 1]) { disc(x, s * 23, -32, 21, '#e6b565'); disc(x, s * 23, -32, 14, '#5fc0ff'); } box(x, -6, -38, 12, 10, 3, '#e6b565'); }
  else if (id === 'bob') { body('#7a3a4a'); disc(x, 0, -2, 52, hair); head(); eyes(10); box(x, -46, -52, 92, 34, 12, '#3a3358'); box(x, -62, -24, 124, 10, 5, '#3a3358'); x.strokeStyle = '#231634'; x.lineWidth = 6; x.beginPath(); x.moveTo(-16, 26); x.quadraticCurveTo(-8, 18, 0, 25); x.quadraticCurveTo(8, 18, 16, 26); x.stroke(); }
  else { body('#5b3f8c'); disc(x, 0, -4, 64, '#46307a'); x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 14, -36); x.lineTo(s * 48, -74); x.lineTo(s * 50, -10); x.fill(); } x.beginPath(); x.moveTo(-50, -20); x.quadraticCurveTo(0, -56, 50, -20); x.quadraticCurveTo(46, 32, 0, 62); x.quadraticCurveTo(-46, 32, -50, -20); x.fill(); x.fillStyle = '#e0452f'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 24, -40); x.lineTo(s * 43, -62); x.lineTo(s * 44, -26); x.fill(); x.beginPath(); x.moveTo(s * 50, 4); x.lineTo(s * 26, 14); x.lineTo(s * 42, 22); x.fill(); } x.strokeStyle = '#231634'; x.lineWidth = 6; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 10, 2); x.quadraticCurveTo(s * 22, -10, s * 34, -8); x.stroke(); } oval(x, 0, 46, 8, 6, '#231634'); }
  x.restore();
}

// ---------- the drawings of the lines ----------
/** a pile of coins that grows with the amount */
function coins(x, cx, cy, n) {
  const k = n < 10 ? [1] : n < 30 ? [2] : n < 70 ? [2, 3] : n < 150 ? [3, 4] : n < 500 ? [3, 5, 4] : [5, 7, 6], w = k.length === 3 ? 25 : k.length === 2 ? 32 : 44, step = k.length === 3 ? 44 : 60;
  disc(x, cx, cy, 70, '#ffffff'); disc(x, cx, cy, 64, '#d8e4ff'); x.save(); x.beginPath(); x.arc(cx, cy, 64, 0, TAU); x.clip();
  k.forEach((m, i) => { const px = cx + (i - (k.length - 1) / 2) * step * (k.length === 3 ? 0.92 : 0.98); for (let j = 0; j < m; j++) { const y = cy + 40 - j * 15; oval(x, px, y, w, w * 0.4, '#1238a8'); oval(x, px, y - 7, w, w * 0.4, '#3f74ff'); oval(x, px, y - 7, w * 0.62, w * 0.23, '#8fb4ff'); } }); x.restore();
}
/** a permission: a jar with its lid, or a jar that never ends */
function jar(x, cx, cy, inf) {
  disc(x, cx, cy, 70, '#fff'); disc(x, cx, cy, 64, '#ffe2ec'); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#a02c62'; x.lineWidth = 8;
  if (inf) { x.beginPath(); x.moveTo(cx - 30, cy + 44); x.lineTo(cx - 30, cy - 6); x.moveTo(cx + 30, cy + 44); x.lineTo(cx + 30, cy - 6); x.moveTo(cx - 30, cy + 44); x.lineTo(cx + 30, cy + 44); x.stroke(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 10 + i * 5; oval(x, cx + Math.cos(a) * r * 0.75, cy - 14 - i * 4 + Math.sin(a) * 6, 13, 7, i % 2 ? '#3f74ff' : '#2456d8'); } for (let i = 0; i < 6; i++) oval(x, cx - 14 + (i % 3) * 14, cy + 34 - (i > 2 ? 14 : 0), 13, 7, i % 2 ? '#3f74ff' : '#2456d8'); }
  else { for (let i = 0; i < 6; i++) oval(x, cx - 14 + (i % 3) * 14, cy + 34 - (i > 2 ? 14 : 0), 13, 7, i % 2 ? '#3f74ff' : '#2456d8'); x.beginPath(); x.roundRect(cx - 32, cy - 22, 64, 66, 12); x.stroke(); box(x, cx - 38, cy - 44, 76, 20, 6, '#a02c62'); x.setLineDash([9, 8]); x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 28, cy + 6); x.lineTo(cx + 28, cy + 6); x.stroke(); x.setLineDash([]); }
}
/** the emblem of a network: one shape each */
function net(x, cx, cy, id) {
  const c = NETS[id][1]; disc(x, cx, cy, 70, '#fff'); x.fillStyle = c; x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round';
  if (id === 57) { x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); } x.closePath(); x.fill(); x.lineWidth = 8; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32); } x.closePath(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 6 + TAU / 6; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32); } x.stroke(); }
  else if (id === 570) { box(x, cx - 54, cy - 54, 108, 108, 30, c); x.lineWidth = 11; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.1, r = 6 + i * 0.56; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke(); }
  else { if (id === 5700) disc(x, cx, cy, 62, c); else { x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); box(x, -46, -46, 92, 92, 14, c); x.restore(); } x.lineWidth = 8; x.beginPath(); x.moveTo(cx - 11, cy - 34); x.lineTo(cx - 11, cy - 8); x.lineTo(cx - 32, cy + 26); x.quadraticCurveTo(cx - 34, cy + 34, cx - 24, cy + 34); x.lineTo(cx + 24, cy + 34); x.quadraticCurveTo(cx + 34, cy + 34, cx + 32, cy + 26); x.lineTo(cx + 11, cy - 8); x.lineTo(cx + 11, cy - 34); x.moveTo(cx - 19, cy - 35); x.lineTo(cx + 19, cy - 35); x.moveTo(cx - 22, cy + 14); x.lineTo(cx + 22, cy + 14); x.stroke(); }
}
/** the drawing of a key, lying on its side */
function drawKey(x, cx, cy, s, c) { x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = x.fillStyle = c; x.lineWidth = 7; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; x.beginPath(); x.arc(-20 + Math.cos(a) * 10, Math.sin(a) * 10, 8, 0, TAU); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(-20, 0, 6, 0, TAU); x.fill(); x.fillStyle = c; x.fillRect(-4, -4, 48, 8); x.fillRect(26, 0, 7, 14); x.fillRect(37, 0, 7, 17); x.restore(); }

/** the few words written on the papers: every text of the chapter and of the challenge includes them */
export const WORDS = {
  fr: { c_agreed: 'Convenu', c_ask: 'Demande', c_none: 'Rien de convenu', c_phrase1: 'Donne ta phrase', c_phrase2: 'de récupération', c_upto: 'jusqu’à', c_nocap: 'sans aucun plafond', c_print: 'empreinte du paiement', c_window: 'du jour {a} au jour {b}', c_day: 'jour {n}', c_obs: 'Observatoire' },
  en: { c_agreed: 'Agreed', c_ask: 'Request', c_none: 'Nothing agreed', c_phrase1: 'Give me your', c_phrase2: 'recovery phrase', c_upto: 'up to', c_nocap: 'with no cap at all', c_print: 'payment fingerprint', c_window: 'day {a} to day {b}', c_day: 'day {n}', c_obs: 'Observatory' },
};
export const wordsOf = ctx => Object.fromEntries(Object.keys(WORDS.fr).map(k => [k.slice(2), ctx.t(k)]));

const ROW = i => 122 + i * 182, ROWH = 172, INK = '#2a1a4a';
function sheetOf(x, side, d, L) {
  const ag = side === 'agreed', stone = ag && d.kind === 'queue', dev = !ag && d.step === 2, R = rng(ag ? 5 : 9), hd = ag ? (stone ? '#5a5480' : '#a8336a') : dev ? '#8a5a12' : '#2c3178';
  // the paper itself (or the engraved stone, or the second screen)
  const bg = x.createLinearGradient(0, 0, W * 0.5, H); if (stone) { bg.addColorStop(0, '#c9c2da'); bg.addColorStop(1, '#a49bbd'); } else if (ag) { bg.addColorStop(0, '#fff6e2'); bg.addColorStop(1, '#f7dfcf'); } else { bg.addColorStop(0, '#fbfaff'); bg.addColorStop(1, '#e4e2f6'); } x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.lineCap = 'round'; for (let i = 0; i < 70; i++) { x.strokeStyle = stone ? (i % 2 ? '#8f86aa44' : '#e6e0f044') : ag ? '#c98a5a22' : '#7a78b81c'; x.lineWidth = 1 + R() * 2; const a = R() * W, b = R() * H, q = R() * TAU, l = 8 + R() * 26; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(q) * l, b + Math.sin(q) * l, a + Math.cos(q + 0.6) * l * 1.6, b + Math.sin(q + 0.6) * l * 1.6); x.stroke(); }
  if (dev) { x.strokeStyle = '#241a44'; x.lineWidth = 34; x.strokeRect(6, 6, W - 12, H - 12); x.strokeStyle = '#ffcf5a'; x.lineWidth = 5; x.beginPath(); x.roundRect(23, 23, W - 46, H - 46, 16); x.stroke(); } else { x.strokeStyle = hd + '66'; x.lineWidth = 4; x.beginPath(); x.roundRect(11, 11, W - 22, H - 22, 10); x.stroke(); }
  // heading
  box(x, 24, 24, W - 48, 82, 14, hd); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `800 47px ${DISP}`; const two = d.step && !ag; x.fillText(ag ? L.agreed : L.ask, 46, 67, two ? 300 : W - 150);
  if (ag) flower(x, W - 74, 66, 32, stone ? '#d8d2e6' : '#ffc4d6', hd); else if (two) { x.textAlign = 'right'; x.font = `800 44px ${BODY}`; x.fillText(`${d.step}/2`, W - 46, 68); drawKey(x, W - 168, 66, 0.92, d.step === 2 ? '#ffd76a' : '#ff9cc0'); } else flower(x, W - 74, 66, 32, '#8d94e0', hd);
  const row = (i, h = 1) => { x.globalAlpha = stone ? 0.35 : 0.62; box(x, 22, ROW(i), W - 44, ROWH * h + (h - 1) * 10, 16, stone ? '#efeaf6' : '#ffffff'); x.globalAlpha = 1; return ROW(i) + (ROWH * h + (h - 1) * 10) / 2; }, tx = 192, wide = W - tx - 34;
  if (d.kind === 'phrase') {
    const y = row(0, 3); if (ag) { x.textAlign = 'center'; x.globalAlpha = 0.45; flower(x, W / 2, y - 60, 92, '#c98a9c', '#fff6e2'); x.globalAlpha = 1; x.fillStyle = INK; x.font = `700 44px ${BODY}`; x.fillText(L.none, W / 2, y + 90, W - 80); return; }
    x.textAlign = 'center'; x.fillStyle = INK; x.font = `800 45px ${BODY}`; x.fillText(L.phrase1, W / 2, ROW(0) + 52, W - 80); x.fillText(L.phrase2, W / 2, ROW(0) + 106, W - 80); for (let i = 0; i < 12; i++) { const a = 44 + (i % 3) * 160, b = ROW(1) - 34 + Math.floor(i / 3) * 92; box(x, a, b, 148, 78, 14, '#ffffff'); x.strokeStyle = '#8d94c8'; x.setLineDash([10, 9]); x.lineWidth = 4; x.beginPath(); x.roundRect(a + 5, b + 5, 138, 68, 11); x.stroke(); x.setLineDash([]); x.fillStyle = '#6a6fa8'; x.font = `700 28px ${BODY}`; x.textAlign = 'left'; x.fillText(String(i + 1), a + 14, b + 24); x.fillStyle = '#b9bce0'; box(x, a + 46, b + 42, 84, 12, 6, '#c6c9e6'); x.textAlign = 'center'; } return;
  }
  if (d.kind === 'queue') {
    const y = row(0, 2), s = 262; x.save(); x.translate(W / 2 - s / 2, y - s / 2 - 8); if (stone) { x.save(); x.translate(3, 4); glyphCanvas(x, s, d.hash, { fg: '#f4f0fb', pad: 0.02 }); x.restore(); } glyphCanvas(x, s, d.hash, { fg: stone ? '#3d3560' : INK, pad: 0.02 }); x.restore(); x.textAlign = 'center'; x.fillStyle = INK; x.font = `700 34px ${BODY}`; x.fillText(L.print, W / 2, ROW(1) + 148, W - 80);
    const q = row(2), x0 = 62, px = (W - 124) / 11; x.lineWidth = 10; x.strokeStyle = '#8f8ab0'; x.beginPath(); x.moveTo(x0, q + 14); x.lineTo(x0 + px * 11, q + 14); x.stroke(); if (ag) { x.strokeStyle = '#1f9a6c'; x.lineWidth = 26; x.beginPath(); x.moveTo(x0 + px * 2 + 8, q + 14); x.lineTo(x0 + px * 9 - 8, q + 14); x.stroke(); } for (let i = 0; i <= 11; i++) { x.fillStyle = '#fff'; disc(x, x0 + px * i, q + 14, 4.5, i > 1 && i < 10 && ag ? '#d6ffe9' : '#fff'); }
    x.fillStyle = INK; x.font = `800 38px ${BODY}`; if (ag) { x.fillText(fillIn(L.window, { a: 2, b: 9 }), W / 2, q - 40, W - 90); x.font = `700 30px ${BODY}`; x.fillText('2', x0 + px * 2, q + 56); x.fillText('9', x0 + px * 9, q + 56); } else { const m = x0 + px * d.day; x.font = `800 42px ${BODY}`; x.fillText(fillIn(L.day, { n: Math.floor(d.day) }), Math.max(110, Math.min(W - 110, m)), q - 42, 200); x.fillStyle = '#d8336f'; x.beginPath(); x.moveTo(m - 20, q - 16); x.lineTo(m + 20, q - 16); x.lineTo(m, q + 8); x.fill(); disc(x, m, q + 14, 13, '#d8336f'); disc(x, m, q + 14, 6, '#fff'); } return;
  }
  const F = FRIENDS[d.who]; let y = row(0); portrait(x, d.who, 106, y, 74); x.textAlign = 'left'; x.fillStyle = INK; x.font = `800 50px ${BODY}`; x.fillText(F.name || L.obs, tx, y - 34, wide); x.font = `700 60px ${MONO}`; x.fillStyle = stone ? '#2a1a4a' : '#3b2c66'; x.fillText(d.addr || F.a, tx, y + 32, wide);
  y = row(1); if (d.kind === 'permit') jar(x, 106, y, d.inf); else coins(x, 106, y, d.n); x.fillStyle = INK; if (d.kind === 'permit') { if (d.inf) { x.strokeStyle = INK; x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, k = 1 / (1 + Math.sin(a) ** 2); x.lineTo(tx + 92 + Math.cos(a) * 82 * k, y - 8 + Math.sin(a) * Math.cos(a) * 92 * k); } x.closePath(); x.stroke(); x.font = `700 40px ${BODY}`; x.fillText('SYS', tx + 200, y - 6); x.font = `600 32px ${BODY}`; x.fillText(L.nocap, tx, y + 58, wide); } else { x.font = `600 34px ${BODY}`; x.fillText(L.upto, tx, y - 50, wide); amount(x, d.txt, tx, y + 20, wide, 96); } } else amount(x, d.txt, tx, y + 4, wide, 116);
  y = row(2); net(x, 106, y, d.net); x.fillStyle = INK; x.font = `800 84px ${BODY}`; x.fillText(String(d.net), tx, y - 20, wide); x.font = `700 38px ${BODY}`; x.fillStyle = NETS[d.net][1]; x.fillText(NETS[d.net][0], tx + 2, y + 48, wide);
}
const fillIn = (s, v) => s.replace(/\{(\w+)\}/g, (_, n) => v[n]);
function amount(x, txt, tx, y, wide, px) { x.font = `800 ${px}px ${BODY}`; const w = Math.min(wide - 96, x.measureText(txt).width); x.fillText(txt, tx, y, wide - 96); x.font = `700 42px ${BODY}`; x.fillText('SYS', tx + w + 14, y + px * 0.2); }

// ---------- the seals ----------
const sealTex = once(() => canvasTex(256, 256, x => { x.globalAlpha = 0.96; flower(x, 128, 132, 118, '#e0306f'); disc(x, 128, 132, 46, '#fff4f8'); drawKey(x, 124, 132, 1.05, '#e0306f'); const R = rng(3); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.35; disc(x, R() * 256, R() * 256, 1 + R() * 3, '#000'); } }));
const crossTex = once(() => canvasTex(256, 256, x => { x.strokeStyle = '#e8402f'; x.lineCap = 'round'; x.lineWidth = 20; x.beginPath(); x.arc(128, 128, 104, 0, TAU); x.stroke(); x.lineWidth = 30; x.beginPath(); x.moveTo(86, 86); x.lineTo(170, 170); x.moveTo(170, 86); x.lineTo(86, 170); x.stroke(); }));
const decal = (tex, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), patch(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }), { rim: 0 })); m.renderOrder = 3; m.visible = false; m.userData.noPick = true; return m; };

/** One paper with three lines. side: 'agreed' (pinned on a board) | 'ask' (a scroll). .draw(data) .flash(line, color) .seal(k) .cross(k) .wick(k) */
export class Sheet {
  constructor(side, words) {
    this.side = side; this.words = words; const c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = this.g = new THREE.Group(), { w, h } = PAPER, ge = new THREE.PlaneGeometry(w, h, 6, 8), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, v = p.getY(i) / h; p.setZ(i, side === 'ask' ? Math.sin((v + 0.5) * Math.PI) * -0.03 + u * u * 0.05 : 0.012 * Math.sin(v * 7)); }
    const m = this.mat = new THREE.MeshBasicMaterial({ map: this.tex, side: THREE.DoubleSide }); m.color.setScalar(0.8); this.face = new THREE.Mesh(ge, m); this.face.castShadow = true; g.add(this.face); const b = new Builder();
    if (side === 'agreed') { b.add(G.rbox(w + 0.16, h + 0.16, 0.06, 0.03, 1), '#7a4a55', xf(0, 0, -0.05), 'wood'); for (const s of [-1, 1]) b.add(G.box(0.05, h + 0.22, 0.09), '#5a3547', xf(s * (w / 2 + 0.07), 0, -0.045), 'wood'); for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(G.sph(0.028, 8, 6), '#e8b87a', xf(s * (w / 2 - 0.05), q * (h / 2 - 0.05), 0.03), 'brass'); for (const s of [-1, 1]) b.add(G.box(0.06, 0.62, 0.05), '#5a3547', xf(s * 0.34, -h / 2 - 0.2, -0.12, 0.25), 'wood'); }
    else { for (const q of [-1, 1]) { b.add(G.cyl(0.045, 0.045, w + 0.2, 10).rotateZ(Math.PI / 2), '#6b3f4c', xf((w + 0.2) / 2, q * (h / 2 + 0.01), 0.005), 'wood'); for (const s of [-1, 1]) b.add(G.sph(0.062, 9, 7), '#e8b87a', xf(s * (w / 2 + 0.11), q * (h / 2 + 0.01), 0.005), 'brass'); } }
    g.add(b.build()); this.seals = [decal(sealTex(), 0.62), decal(crossTex(), 0.7)]; this.seals[0].position.set(0.2, -0.38, 0.05); this.seals[0].rotation.z = -0.2; this.seals[1].position.set(0, 0, 0.055); g.add(...this.seals);
    this.lines = [0, 1, 2].map(i => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w * (W - 40) / W, h * (ROWH + 6) / H), patch(new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: 0, depthWrite: false }), { rim: 0 })); q.position.set(0, h * (0.5 - (ROW(i) + ROWH / 2) / H), 0.045); q.renderOrder = 2; q.visible = false; q.userData.noPick = true; g.add(q); return q; });
    if (side === 'ask') { this.fuse = new THREE.Group(); const bar = this.bar = mesh(new THREE.BoxGeometry(1, 0.05, 0.05).translate(0.5, 0, 0), glowMat(PAL.lock, 1.25), { cast: false, receive: false }); bar.position.set(-w / 2, h / 2 + 0.115, 0.02); this.ember = glow('#ff8a3a', 0.42, 0.95); this.ember.position.set(w / 2, h / 2 + 0.115, 0.05); const bed = mesh(new THREE.BoxGeometry(w, 0.075, 0.035), newMat('#3a2450', { rough: 0.6 }), { receive: false }); bed.position.set(0, h / 2 + 0.115, -0.005); this.notch = mesh(new THREE.BoxGeometry(0.02, 0.12, 0.07), newMat('#e8b87a', { rough: 0.4 }), { cast: false }); this.notch.position.set(0, h / 2 + 0.115, 0.01); this.fuse.add(bed, bar, this.ember, this.notch); g.add(this.fuse); this.fuse.visible = false; }
  }
  draw(d) { this.data = d; const x = this.x; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.setLineDash([]); sheetOf(x, this.side, d, this.words); x.restore(); this.tex.needsUpdate = true; for (const s of this.seals) { s.visible = false; s.material.opacity = 0; } for (const l of this.lines) l.visible = false; this.mat.color.setScalar(0.8); return this; }
  /** colours a line (0 who, 1 how much, 2 where) */
  flash(i, c = '#ff5a4a', k = 0.42) { for (const j of i == null ? [0, 1, 2] : [].concat(i)) { const l = this.lines[j]; l.visible = k > 0.01; l.material.color.set(c); l.material.opacity = k; } }
  seal(k, big = 1) { const s = this.seals[0]; s.visible = k > 0.01; s.material.opacity = Math.min(1, k); s.scale.setScalar(big); }
  cross(k, big = 1) { const s = this.seals[1]; s.visible = k > 0.01; s.material.opacity = Math.min(1, k); s.scale.setScalar(big); }
  tint(c) { this.mat.color.set(c).multiplyScalar(0.84); }
  /** what is left of the time, 1 to 0; `mark` shows until where the answer is worth the most */
  wick(k, mark = null) { if (k == null) { this.fuse.visible = false; return; } this.fuse.visible = true; const w = PAPER.w; this.bar.scale.x = Math.max(0.001, k * w); this.ember.position.x = -w / 2 + k * w; if (mark != null) { this.notch.position.x = -w / 2 + mark * w; if (k > mark) this.bar.material.color.copy(lum('#8dffba', 1.1)); else this.bar.material.color.copy(lum(k > 0.3 ? PAL.lock : '#ff7a4a', 1.25)); } }
  dispose() { this.tex.dispose(); this.mat.dispose(); }
}

// ---------- the counter ----------
/** heavy seal to press on a paper: 'yes' prints the blossom, 'no' the cross */
export function stampTool(kind) {
  const yes = kind === 'yes', g = new THREE.Group(), tool = new THREE.Group(), b = new Builder(), c = yes ? '#d2447f' : '#d8513c'; b.add(new THREE.LatheGeometry([[0, 0.62], [0.1, 0.6], [0.135, 0.5], [0.1, 0.38], [0.055, 0.28], [0.07, 0.16], [0.19, 0.1], [0.205, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#9a5a4a', xf(0, 0.02, 0), 'wood'); b.add(G.tor(0.075, 0.018, 6, 18).rotateX(Math.PI / 2), '#e8b87a', xf(0, 0.3, 0), 'brass'); b.add(G.cyl(0.215, 0.215, 0.055, 20), c, xf(0, 0.0, 0), 'cloth'); if (yes) for (let i = 0; i < 5; i++) b.add(G.sph(0.042, 7, 5), PAL.paliLight, xf(Math.cos(i / 5 * TAU) * 0.06, 0.645, Math.sin(i / 5 * TAU) * 0.06), 'plain'); else for (const r of [-1, 1]) b.add(G.box(0.17, 0.03, 0.04), '#ffd9d0', xf(0, 0.655, 0, 0, r * Math.PI / 4), 'plain'); tool.add(b.build());
  const pad = new Builder(); pad.add(G.cyl(0.34, 0.37, 0.09, 24), '#4b2f55', null, 'wood'); pad.add(G.cyl(0.28, 0.28, 0.105, 24), c, null, 'cloth'); g.add(pad.build(), tool); tool.position.y = 0.1; const h = glow(yes ? PAL.pali : PAL.bad, 1.5, 0); h.position.y = 0.4; g.add(h); g.tool = tool; g.lit = k => { h.material.opacity = 0.75 * k; tool.position.y = 0.1 + 0.16 * k; tool.rotation.z = (yes ? 1 : -1) * 0.22 * k; }; return g;
}
/** a seal jumps from the counter onto a paper and comes back. k < 0: the refusing one lands in the middle */
export async function slam(ctx, tool, sheet, k = 1) {
  const p0 = tool.home ||= tool.position.clone(), to = sheet.g.position.clone().add(new THREE.Vector3(k > 0 ? 0.2 : 0, k > 0 ? -0.36 : -0.05, 0.12)); tool.position.copy(p0); await ctx.tween(0.075, e => { tool.position.lerpVectors(p0, to, e); tool.rotation.x = e * 1.35; }, 'in');
  ctx.tween(0.26, e => { tool.position.lerpVectors(to, p0, e); tool.position.y += Math.sin(e * Math.PI) * 0.3; tool.rotation.x = 1.35 * (1 - e); }, 'out').catch(() => {});
}
/** brass bell under a small arch. .ring() then .tick(dt) */
export function bellTool() {
  const g = new THREE.Group(), b = new Builder(); for (const s of [-1, 1]) b.add(G.cyl(0.035, 0.045, 0.82, 8), '#7a3a4a', xf(s * 0.33, 0, 0), 'wood'); b.add(G.box(0.95, 0.06, 0.09), '#7a3a4a', xf(0, 0.84, 0), 'wood'); b.add(G.box(1.06, 0.045, 0.13), '#3e4a86', xf(0, 0.89, 0), 'wood'); b.add(G.rbox(0.86, 0.07, 0.36, 0.03, 1), '#5a3547', xf(0, 0.03, 0), 'wood'); g.add(b.build()); const sw = new THREE.Group(), q = new Builder(); q.add(new THREE.LatheGeometry([[0.0, 0], [0.07, -0.01], [0.13, -0.08], [0.15, -0.24], [0.2, -0.38], [0.215, -0.42], [0.18, -0.42], [0.12, -0.24], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#f0bf5c', null, 'brass'); q.add(G.tor(0.16, 0.014, 5, 20).rotateX(Math.PI / 2), '#b8782c', xf(0, -0.27, 0), 'brass'); q.add(G.sph(0.045, 8, 6), '#8a5a2a', xf(0, -0.42, 0), 'brass'); sw.add(q.build()); sw.position.y = 0.82; g.add(sw); const h = glow(PAL.lamp, 1.7, 0); h.position.y = 0.55; g.add(h);
  let a = 0, v = 0; g.ring = (k = 1) => { v += 13 * k; }; g.call = k => { h.material.opacity = k; }; g.tick = dt => { const q = Math.min(dt, 1 / 30); v += (-a * 95 - v * 2.3) * q; a += v * q; sw.rotation.z = Math.max(-0.95, Math.min(0.95, a)); }; g.sw = sw; return g;
}
/** the cat of the counter: a loaf with a tail that beats time. .tick(t) .wake(k) */
function cat() {
  const g = new THREE.Group(), b = new Builder(), f = '#f3e2cf', o = '#e8964a'; b.add(new THREE.SphereGeometry(0.34, 16, 12).scale(1.25, 0.74, 0.9), (x, y, z) => (Math.sin(x * 9 + 1) + Math.sin(z * 7) > 0.75 ? o : f), xf(0, 0.22, 0), 'hair'); b.add(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 0.88, 0.95), (x, y) => (x < -0.47 && y > 0.36 ? o : f), xf(-0.42, 0.33, 0.1), 'hair'); for (const s of [-1, 1]) b.add(G.cone(0.065, 0.13, 4), s > 0 ? f : o, xf(-0.42 + s * 0.11, 0.45, 0.08, 0, 0, -s * 0.2), 'hair'); for (const s of [-1, 1]) b.add(G.sph(0.06, 8, 6), f, xf(-0.36 + s * 0.09, 0.05, 0.29), 'hair'); b.add(G.sph(0.018, 6, 4), '#e07a7a', xf(-0.44, 0.31, 0.295), 'plain'); g.add(b.build());
  const eye = [-1, 1].map(s => { const e = mesh(G.sph(0.024, 8, 6), new THREE.MeshBasicMaterial({ color: '#2a1a3a' }), { cast: false, receive: false }); e.position.set(-0.44 + s * 0.075, 0.355, 0.27); g.add(e); return e; }), tail = new THREE.Group(), tb = new Builder(); tb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.18, 0.02, 0.12], [0.14, 0.03, 0.34], [-0.04, 0.05, 0.42]].map(p => new THREE.Vector3(...p))), 12, 0.05, 7), o, null, 'hair'); tail.add(tb.build()); tail.position.set(0.36, 0.08, 0.05); g.add(tail); let w = 0, want = 0; g.wake = k => { want = k; }; g.tick = (t, dt) => { w += (want - w) * Math.min(1, dt * 12); eye.forEach(e => e.scale.set(1, 0.12 + 0.88 * w, 1)); tail.rotation.y = Math.sin(t * (1.1 + w * 5)) * 0.18; g.scale.y = 1 + Math.sin(t * 1.7) * 0.018; }; return g;
}
/** wooden counter with its small things. P: phone held upright (narrower) */
export function counter(P) {
  const g = new THREE.Group(), b = new Builder(), w = P ? 3.4 : 7.2, z0 = -0.75, z1 = P ? 1.5 : 1.15, wood = ['#a8694f', '#b5775a', '#9c5f49']; const n = 5, dz = (z1 - z0) / n; for (let i = 0; i < n; i++) b.add(G.box(w, 0.1, dz - 0.012), wood[i % 3], xf(0, -0.05, z0 + dz * (i + 0.5)), 'wood'); b.add(G.box(w + 0.1, 0.16, 0.1), '#7a4a45', xf(0, -0.07, z0 - 0.02), 'wood'); for (const s of [-1, 1]) { b.add(G.box(0.12, 0.17, z1 - z0 + 0.1), '#7a4a45', xf(s * (w / 2 + 0.02), -0.07, (z0 + z1) / 2), 'wood'); b.add(G.slab(0.2, 1.36, 0.2), '#6b3f45', xf(s * (w / 2 - 0.2), -1.42, z0 + 0.2), 'wood'); } b.add(G.box(w - 0.3, 1.0, 0.06), '#8a5148', xf(0, -0.62, z0 + 0.12), 'wood'); for (let i = 0; i < 7; i++) b.add(G.box(0.05, 1.0, 0.03), '#6b3f45', xf(-w / 2 + 0.4 + i * (w - 0.8) / 6, -0.62, z0 + 0.075), 'wood');
  if (!P) { // tea, brushes, a pile of papers, an incense bowl
    const cup = (x, z) => { b.add(new THREE.LatheGeometry([[0, 0.01], [0.08, 0.01], [0.1, 0.06], [0.13, 0.17], [0.12, 0.17], [0.09, 0.07], [0, 0.05]].map(([a, c]) => new THREE.Vector2(a, c)), 16), '#4f7fa8', xf(x, 0, z), 'plain'); b.add(new THREE.CircleGeometry(0.115, 16).rotateX(-Math.PI / 2), '#8fae5a', xf(x, 0.145, z), 'plain'); b.add(G.cyl(0.19, 0.17, 0.02, 18), '#d9b27a', xf(x, 0, z), 'wood'); }; cup(-3.05, 0.35); b.add(G.cyl(0.12, 0.1, 0.24, 12), '#5a7a9c', xf(3.3, 0, 0.5), 'plain'); for (let i = 0; i < 4; i++) { b.add(G.cyl(0.014, 0.018, 0.5, 6), ['#8a5a44', '#c4596f', '#e0b07a', '#4b6a9c'][i], xf(3.3 + Math.cos(i * 1.7) * 0.05, 0.05, 0.5 + Math.sin(i * 1.7) * 0.05, Math.sin(i * 1.7) * 0.2, 0, -Math.cos(i * 1.7) * 0.2), 'wood'); b.add(G.cone(0.026, 0.1, 6), '#2a1a3a', xf(3.3 + Math.cos(i * 1.7) * 0.15, 0.54, 0.5 + Math.sin(i * 1.7) * 0.15), 'hair'); }
    for (let i = 0; i < 6; i++) b.add(G.box(0.62, 0.022, 0.46), i % 2 ? '#fff4df' : '#eadcf0', xf(-3.0 + Math.sin(i * 2.1) * 0.02, 0.012 + i * 0.023, -0.4, 0, Math.sin(i * 3.3) * 0.12), 'paper'); b.add(G.box(0.12, 0.03, 0.5), '#d2447f', xf(-3.0, 0.15, -0.4, 0, 0.1), 'cloth');
  }
  g.add(b.build()); if (!P) { const c = cat(); c.position.set(2.86, 0, -0.32); c.rotation.y = 0.25; c.scale.setScalar(0.86); g.add(c); g.cat = c; } g.top = 0; return g;
}
/** coin that flies from one hand to the other */
const coinGeo = once(() => { const b = new Builder(); b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20).rotateX(Math.PI / 2), PAL.sys, null, 'brass'); b.add(G.tor(0.185, 0.022, 6, 22), PAL.sysLight, null, 'brass'); return b.build().userData.lit.geometry; });
export function coin(size = 1) { const g = new THREE.Group(), m = mesh(coinGeo(), newMat('#ffffff', { rough: 0.25, metal: 0.2, emissive: PAL.sys, ei: 0.7 }), { receive: false }); m.material.vertexColors = true; g.add(m); const lm = new THREE.MeshBasicMaterial({ map: logoTex(), transparent: true, depthWrite: false }); patch(lm, { rim: 0 }); const f = mesh(new THREE.PlaneGeometry(0.24, 0.24), lm, { cast: false, receive: false }); f.position.z = 0.03; g.add(f, glow(PAL.sys, 0.9, 0.5)); g.scale.setScalar(size); return g; }

// ---------- the trickster ----------
const maskGeo = once(() => {
  const b = new Builder(), p = (g, c, m) => b.add(g, c, m, 'plain'), s = new THREE.SphereGeometry(0.36, 20, 14, 0, Math.PI, 0.28, Math.PI - 0.62), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = Math.max(0, z / 0.36), nose = Math.exp(-((x / 0.1) ** 2) - ((y + 0.07) / 0.1) ** 2) * 0.2; q.setXYZ(i, x * (1 - Math.max(0, -y) * 1.1), y, z * 0.95 + nose * k); } s.computeVertexNormals(); p(s, '#fff8f2'); for (const e of [-1, 1]) { p(new THREE.ConeGeometry(0.12, 0.3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.42), '#fff8f2', xf(e * 0.2, 0.4, 0.13, 0.08, 0, -e * 0.24)); p(new THREE.ConeGeometry(0.068, 0.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.42), '#e0452f', xf(e * 0.2, 0.385, 0.17, 0.08, 0, -e * 0.24)); for (const [y, l] of [[-0.05, 0.13], [-0.12, 0.1]]) p(new THREE.CapsuleGeometry(0.014, l, 2, 6).rotateZ(Math.PI / 2), '#e0452f', xf(e * 0.235, y, 0.27, 0, e * 0.85, e * -0.25)); p(new THREE.CapsuleGeometry(0.017, 0.12, 2, 6).rotateZ(Math.PI / 2), '#231634', xf(e * 0.125, 0.05, 0.335, 0, e * 0.35, e * 0.42)); } p(G.sph(0.034, 8, 6), '#231634', xf(0, -0.055, 0.545)); p(new THREE.CircleGeometry(0.05, 12), '#e0452f', xf(0, 0.2, 0.31, -0.6)); return b.build().userData.lit.geometry;
});
/** somebody who hides behind a fox mask. .drop() lets the mask fly away */
export function trickster(scale = 1) {
  const g = villager('#54408c', { hat: 'hood', lantern: false, scale, seed: 77 }), m = mesh(maskGeo(), newMat('#ffffff', { rough: 0.5 })); m.material.vertexColors = true; const h = g.joints.head; m.position.set(0, 1.225 - h.userData.p.y, 0.03 - h.userData.p.z); h.add(m); g.mask = m; g.trick = true; const p0 = m.position.clone(); g.reset = () => { m.position.copy(p0); m.rotation.set(0, 0, 0); m.visible = true; }; return g;
}
export { flower };
