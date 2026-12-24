// Runs inside the game: a model of a person, not of a robot. It takes time to read, misses a little, forgets, learns from one game to the next.
// P = { rt: reaction, sd: spread of the timing, bias, lapse: inattention, know: what has been understood (0..1), exp: games already played, touch }. One section per challenge: keep it in step with the rules of src/defis/<id>.js.
window.HUMAN = function (P, seed) {
  const A = window.__game, g = A.ctx, inp = A.input, id = g.defi.id; let a = (seed * 7919 + 13) % 2147483647 || 5; const R = () => { a = (a * 48271) % 2147483647; return a / 2147483647; }, N = () => { let u = 0; while (!u) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * R()); }, LN = s => Math.exp(N() * s);
  const st = window.__st = { miss: {}, acts: 0, idle: 0 }, miss0 = g.miss.bind(g); g.miss = (k, o) => { st.miss[k] = (st.miss[k] || 0) + 1; return miss0(k, o); };
  const Q = []; const at = (t, fn) => { Q.push({ t, fn }); }, now = () => g.time; const lapse = () => (R() < P.lapse ? 0.5 + R() * 0.9 : 0), react = (x = 1) => P.rt * x * LN(0.18) + lapse(), tim = (m = 1) => P.bias + N() * P.sd * m; const K = P.know, novel = {}; const nov = (k, s) => { novel[k] = (novel[k] || 0) + 1; return P.exp < 1 && novel[k] === 1 ? s : P.exp < 2 && novel[k] === 1 ? s * 0.4 : 0; };
  const key = d => { st.acts++; if (g._gesture) g._gesture(d); else A.onKey(d, { target: document.body }); };
  const hint = () => { let h = g.hint; if (typeof h === 'function') h = h(); return h || { wait: true }; };
  const ev = (type, x, y) => inp.dom.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 7, isPrimary: true, pointerType: 'mouse', bubbles: true, button: 0 }));
  let think = () => {};
  const tapH = h => { st.acts++; if (h.do) return h.do(); if (h.key) return key(h.key); if (h.tap && h.tap.enabled !== false) h.tap.onTap?.(inp); };
  // ---------------------------------------------------------------- exploits: no brain at all
  if (P.mode && P.mode !== 'human') {
    let t = 0, i = 0; const X = { mash: () => key('tap'), left: () => key('left'), right: () => key('right'), alt: () => key(i % 2 ? 'left' : 'right'), up: () => key('up'), none: () => {} };
    think = dt => { t += dt; if (P.mode === 'sweep') { const S = g.S; if (!S) return; const k = now() * (P.w || 1.2); let x, y; const F = S.P.field, tri = u => Math.abs(((u % 2) + 2) % 2 - 1); if (S.ready && (now() % 2.2) < (P.sky || 0.7)) { x = S.P.sky[0] * S.w; y = S.P.sky[1] * S.h; } else { x = (F[0] + (F[1] - F[0]) * tri(k * 0.35)) * S.w; y = (0.58 + 0.12 * Math.sin(k * 2.2)) * S.h; }  if (!i++) ev('pointerdown', x, y); ev('pointermove', x, y); return; }
      if (t < (P.every || 0.15)) return; t = 0; i++;
      if (id === 'genesis') { const B = g.B; const L = [...B.st.map(s => s.h), ...B.queue.map(q => q.h)]; const h = L[i % Math.max(1, L.length)]; if (P.mode === 'mash' && h && h.enabled !== false) { st.acts++; h.onTap?.(inp); } return; }
      if (id === 'observatoire') { const C = g.crown, f = C.settled() ? C.front() : null; if (f?.active) { st.acts++; if (f.kind === 'choice') f.choose(R() < 0.5 ? 1 : -1); else if (f.kind === 'hold') { if (f.held) { if (f.t > 1.6) f.release(); } else f.press(); } else f.press(); } else { const h = hint(); if (h.do) h.do(); } return; }
      X[P.mode]?.(); };
  }
  // ---------------------------------------------------------------- forge: rhythm, and a choice: the safe middle of the blue, or the heart near its edge
  else if (id === 'forge') {
    let cur = null, plan = null, off = 0, heart = false, readyT = 0, seenTag = 0; const D = g.lm.dial, cdf = z => 1 / (1 + Math.exp(-1.7 * z)), pr = (a, b) => Math.max(0, cdf((b - P.bias) / P.sd) - cdf((a - P.bias) / P.sd)); // the blue forgives 45 ms late and 10 ms early, the heart 20 ms late
    /** what this hand can expect from each aim: 350 for the heart, 100 for the blue. A miss costs three seconds and half the streak, about 1000 */
    const better = v => { const b = D.b / v, s = D.s / v, e = Math.abs(D.e) / v, H = pr(-b, b + 0.02), B = (pr(-s - e - 0.01, s - e + 0.045) + pr(-s + e - 0.01, s + e + 0.045)) / 2, H0 = (pr(e - b, e + b + 0.02) + pr(-e - b, b - e + 0.02)) / 2, B0 = pr(-s - 0.01, s + 0.045); return H * 350 + (B - H) * 100 - (1 - B) * 1000 > H0 * 350 + (B0 - H0) * 100 - (1 - B0) * 1000; };
    think = () => { const h = hint(); if (h.wait) { cur = null; plan = null; return; } const tagged = String(h.id).startsWith('tag'), n = tagged ? h.id : 'hit';
      if (tagged) { if (cur !== n) { cur = n; plan = null; const notice = R() < 0.35 + 0.62 * K - (seenTag ? 0 : 0.05); seenTag++; const t = now() + react(1.25) + (P.touch ? 0.32 : 0.4) + nov('tag', 0.9); at(t, notice ? () => { st.acts++; h.do(); } : () => key('tap')); } return; }
      if (cur !== n) { cur = n; readyT = now() + react(0.7) + nov('hit', 0.8) - 0.1; plan = null; }
      const e = heart ? h.heart : h.in;
      if (plan == null && now() >= readyT) { // aim at the next passage that leaves enough time to prepare
        heart = R() < K ? better(h.v) : R() < 0.65; const e1 = heart ? h.heart : h.in; if (e1 < Math.max(0.16, P.rt * 0.75)) return; const sloppy = R() < (1 - K) * 0.45; off = tim(1) + (sloppy ? N() * D.s / Math.PI * 0.55 : 0); plan = { t: now() + e1 + off, id: h.id }; st[heart ? 'heart' : 'blue'] = (st[heart ? 'heart' : 'blue'] || 0) + 1; }
      else if (plan) { if (plan.id === h.id && plan.t - now() > 0.15) plan.t = now() + e + off; /* the eye follows the needle until the hand is on its way */ if (now() >= plan.t) { plan = null; cur = null; key('tap'); } } };
  }
  // ---------------------------------------------------------------- phares: aim
  else if (id === 'phares') {
    const S = g.S; let G2 = null; let x = S.ax, y = S.ay, sx = x, sy = y, t0 = 0, MT = 0.4, G = null, dec = 0, down = false, dodge = true, tw = null; const cand = () => S.L.filter(L => !L.lit && !S.groups[L.f].done);
    /* the squall: keep out of it, finish a begun group before it comes, begin nothing in its way */ const squall = L => { if (!S.gale.visible) return 0; const v = S.gale.u.uX.value, d = (L.sx / S.w - v.x) * S.wind.dir; return d < -v.y || d > 0.45 ? 0 : d < v.y ? 4 * K : S.groups[L.f].lit ? (d > 0.2 ? -2 * K : 2 * K) : 2.5 * K; };
    const pos = G => G === 'sky' ? [S.P.sky[0] * S.w, S.P.sky[1] * S.h] : [G.sx, G.sy];
    const choose = () => { const R0 = S.R, left = S.T - S.t; const done = S.groups.filter(f => f.done).length; if (done >= 3 && !S.sealed) { const F = S.groups[S.last()], need = F ? 3 - F.lit : 9, dare = 0.15 + K * 2.5 * Math.max(0, left / S.T - need * 0.09 - 0.2); if (left < need * 1.35 + 1.4 || R() > dare) return 'sky'; }
      const T = S.twin, on = T && T.sx > -900; let b = null, bc = 1e9; for (const L of cand()) { const near = on && Math.hypot(T.sx - L.sx, T.sy - L.sy) < R0 * 1.4; const c = Math.hypot(L.sx - S.ax, L.sy - S.ay) / R0 - S.groups[L.f].lit * 1.6 * (0.3 + 0.7 * K) - (G && G.f === L.f ? 1.2 : 0) + (near ? 6 * K : 0) + squall(L) + Math.abs(N()) * (2.2 - 1.8 * K); if (c < bc) { bc = c; b = L; } } return b || (S.ready ? 'sky' : null); };
    think = dt => { if (S.sealed || !S.G.length) { G = null; dec = Math.max(dec, now() + 0.15); return; } if (!down) { down = true; ev('pointerdown', x, y); dec = now() + react(1.3) + nov('start', 1.5); }
      if (S.twin !== tw) { tw = S.twin; dodge = R() < 0.35 + 0.6 * K; }
      const stale = !G || (G.p && (G.lit || S.groups[G.f].done)) || (G === 'sky' && !S.ready);
      if (stale) { if (G) { dec = now() + react(G.p && S.groups[G.f].done ? 0.9 : 0.55); G = null; } if (now() < dec) return; G = choose(); if (!G) return; sx = x; sy = y; t0 = now(); let [px, py] = G !== 'sky' && K > 0.6 ? S.aimAt(G) : pos(G); G2 = [px, py]; const d = Math.hypot(px - x, py - y); MT = 0.1 + 0.125 * Math.log2(d / (S.R * 0.8) + 1) / Math.log2(2) * (1.15 - 0.3 * K); G.ox = 0; }
      if (G) { let [px, py] = G !== 'sky' && K > 0.6 ? S.aimAt(G) : pos(G); const T = S.twin; if (dodge && T && T.sx > -900) [px, py] = S.dodge(px, py); const k = Math.min(1, (now() - t0) / MT), e = k * k * k * (10 - 15 * k + 6 * k * k); x = sx + (px - sx) * e + N() * S.R * 0.05; y = sy + (py - sy) * e + N() * S.R * 0.05; ev('pointermove', x, y); if (now() - t0 > 3) G = null; } };
  }
  // ---------------------------------------------------------------- ancre: judge, then the ring
  else if (id === 'ancre') {
    const sky = g.sky, tag = g.tag.bind(g); let named = { good: true } /* a case shown for the first time carries its name, green or red; the very first one is healthy */; g.tag = (at, text, o) => { if (/good|bad/.test(o?.cls || '')) named = { good: /good/.test(o.cls) }; return tag(at, text, o); }; let S0 = null, dec = 0, choice = null, T = null, sent = false, kind = '', sig = '', early = false; const E = { ok: .1, orphan: .32, ghost: .4, rival: .5, stub: .55, back: .55, old: .34, young: .38, long: .34, far: .38 } /* the limit is written beside the number for the last four */, D = { ok: .5, orphan: .55, ghost: .65, rival: .75, stub: .85, back: .75, old: .7, young: .8, long: .7, far: .75 };
    const kindOf = s => { const c = s.cand, b = s.b, lead = b && b.tip > s.a.tip ? 'b' : 'a', top = Math.max(s.a.tip, b ? b.tip : 0); if (c.on === 'x') return 'ghost'; if (b && c.h > b.from && c.on !== lead) return 'orphan'; if (c.h < s.ref) return 'back'; if (top - c.h > 36) return 'far'; if (s.age > 120) return 'old'; if (b && Math.abs(s.a.tip - b.tip) <= 2) return 'rival'; if (b) return 'stub'; if (s.tag === 'lag') return 'long'; if (s.tag === 'age') return 'young'; return 'ok'; };
    const judge = first => { kind = kindOf(sky.S); const label = first && !!sky.S.named, adv = label ? sky.S.named.good : /^(ok|stub|long|young)$/.test(kind); const t = (label ? 0.45 : D[kind] * (1.75 - 0.85 * K)) * LN(0.2) + react(first ? 1 : 0.8) + (label ? 0 : nov(kind, 0.35)); const p = label ? 0.03 : E[kind] * (1 - K) + 0.015; dec = now() + t; choice = (R() < p) !== adv ? 'right' : 'left'; early = R() < (1 - K) * 0.5; };
    think = () => { const s = sky.S; if (s !== S0) { S0 = s; sent = false; T = null; sig = kindOf(s); s.named = named; named = null; judge(true); }
      if (sent) return; const h = hint(); if (!h.wait && h.in != null && T == null) T = now() + h.in; const k = kindOf(s); if (k !== sig) { sig = k; if (!S0.named && R() < 0.35 + 0.6 * K) judge(false); }
      if (now() < dec) return; if (T == null) return; const goal = early ? now() : Math.max(now(), T + tim(1)); sent = true; const S1 = s; at(goal, () => { if (sky.S === S1) key(choice); }); };
  }
  // ---------------------------------------------------------------- fourches: the runner
  else if (id === 'fourches') {
    const ride = g.ride, { forks, pays } = g.plan; const seenP = new Map(); let fk = null, dec = 0, want = 0, done = false, late0 = false, idx = 0; const sum = l => l.blocks.reduce((q, b) => q + b.w, 0);
    think = () => { const f = forks[ride.fi];
      if (f?.shown && !f.state) { if (fk !== f) { fk = f; done = false; late0 = false; const nb = f.lanes.reduce((q, l) => q + l.blocks.length, 0), wn = sum(f.lanes[f.win]), ot = Math.max(...f.lanes.filter((l, i) => i !== f.win).map(sum)); const lockbad = /lock|bad/.test(f.kind); let p = lockbad ? (1 - K) * 0.55 + 0.025 : 0.42 * Math.exp(-(wn / Math.max(1, ot) - 1) * (2.2 + 3 * K)) + (f.kind === 'late' ? 0 : 0.01); if (f.easy) p *= 0.3; if (!lockbad && f.lanes.some((l, i) => i !== f.win && l.blocks.length > f.lanes[f.win].blocks.length)) p += (1 - K) * 0.3; const ok = R() >= p; const others = f.lanes.map((l, i) => i).filter(i => i !== f.win); want = ok ? f.win : others[Math.floor(R() * others.length)]; dec = now() + react(1) + (0.28 + (lockbad ? 0.16 : 0.055 * nb)) * (1.55 - 0.6 * K) * LN(0.2) + nov(f.kind, 0.5); }
        if (f.late?.done && !late0) { late0 = true; if (R() < 0.45 + 0.52 * K) { want = f.win; dec = now() + react(1.1) + 0.12; done = false; } }
        if (!done && now() >= dec) { const c = f.lane ?? (f.lanes.length > 2 ? 1 : null); if (c === want && (f.lane != null || f.lanes.length > 2)) { done = true; return; } if (f.lanes.length < 3) { key(want ? 'right' : 'left'); done = true; } else { key(want > c ? 'right' : 'left'); dec = now() + 0.17; } } return; }
      for (let i = ride.pi; i < pays.length; i++) { const p = pays[i], d = (p.s - ride.s) / Math.max(5, ride.v); if (d > 1.7) break; if (p.got || d < 0) continue; if (!seenP.has(i)) { seenP.set(i, 1); const wrong = R() < 0.02 + (1 - K) * 0.12, skip = R() < P.lapse; if (skip) continue; const t = Math.max(now() + react(0.95), now() + d - 0.1 + tim(1.15)); at(t, () => { const q = forks[ride.fi]; if (!(q?.shown && !q.state)) key((wrong ? -p.side : p.side) < 0 ? 'left' : 'right'); }); } } };
  }
  // ---------------------------------------------------------------- jumeaux: drop
  else if (id === 'jumeaux') {
    let cur = null, busy = 0, r0 = null, dk = null; think = () => { const h = hint(); if (h.wait || now() < busy) return; const s = String(h.id);
      if (s[0] === 'r') { const e = s.split('-')[0]; if (r0 !== e) { r0 = e; busy = now() + react(1.25) + nov('reorg', 1.4); if (R() < (1 - K) * 0.5) { at(busy - 0.05, () => key('tap')); busy += 0.55; } return; } key('down'); busy = now() + 0.13 + R() * 0.07; return; }
      if (s[0] === 'd') { if (dk !== s) { dk = s; if (R() < (1 - K) * 0.55 + 0.03) at(now() + h.in + tim(), () => { if (g.pair?.dark || true) key('tap'); }); } return; }
      if (s[0] === 'm') { if (cur === s) return; cur = s; const miss = nov('pour', 1) ? R() < 0.2 : false; /* the first tube is slow and says what to do */ at(now() + h.in + tim(1.1) + (miss ? 0.2 : 0), () => key('tap')); return; }
      if (cur === s) return; const lead = Math.max(0.2, P.rt * 0.8); const q = g.pair; if (!q) return; if (h.in < lead || q.t < P.rt * 0.8) { return; } cur = s; const hes = R() < (1 - K) * 0.18; if (hes) return; at(now() + h.in + tim(1), () => { if (g.pair === q) key('tap'); }); };
  }
  // ---------------------------------------------------------------- genesis: juggle
  else if (id === 'genesis') {
    let cur = null, due = 0, h0 = null, fg = false, rawT = 0; think = () => {
      if (g.fg.on && !fg) { fg = true; if (R() < (1 - K) * 0.6 + 0.04) at(now() + react(1.4) + 0.4 + R() * 0.8, () => { if (g.fg.on && !g.fg.out && g.fg.h) { st.acts++; g.fg.h.onTap?.(inp); } }); } if (!g.fg.on) fg = false;
      const h = hint(); if (h.wait) { cur = null; return; } if (h.id !== cur) { cur = h.id; h0 = h; const big = String(h.id)[0]; if (big === 'f' && R() > 0.35 + 0.6 * K) { due = now() + 9; return; } const point = 0.16 + 0.22 * LN(0.25); due = now() + Math.max(h.in ?? 0, react(big === 'b' ? 0.75 : 0.9) + point + (1 - K) * 0.22 + nov(big, 1.0)); if (big === 'h' && (h.in ?? 0) > 0) due = Math.max(due, now() + h.in + P.rt * 0.5); if (R() < (1 - K) * 0.05 && h.bad) h0 = h.bad; }
      if (now() >= due) { tapH(h0 === h.bad ? h0 : h); cur = null; } };
  }
  // ---------------------------------------------------------------- pali: compare two papers
  else if (id === 'pali') {
    let c0 = null, due = 0, d = null; const row = { s_who: .55, s_addr: 1.5, s_amount: .75, s_net: 1.05, s_inf: .7, s_cap: .85, s_print: 1.0, s_early: 1.35, s_late: 1.35, s_second: 1.0 };
    const miss = { s_who: .06, s_addr: .5, s_amount: .12, s_net: .3, s_inf: .3, s_cap: .2, s_print: .25, s_early: .4, s_late: .4, s_second: .3 };
    think = () => { const s = g._cur; if (!s || s.over) return; if (s !== c0) { c0 = s; const sp = 1.45 - 0.55 * K; let t; d = s.ans;
        if (s.kind === 'key') t = 1.0 * sp + nov('key', 1); else if (s.kind === 'phrase') { t = 0.75 * sp + nov('phrase', 0.9); if (R() < (1 - K) * 0.35) d = 'left'; } else if (s.ans === 'right') { t = ({ pay: 1.75, permit: 1.6, duo: 1.6, queue: 1.6 }[s.kind] || 1.6) * sp; if (s.as?.step === 2) t *= 0.85; if (R() < 0.02 + (1 - K) * 0.08) d = 'left'; } else { const w = s.why === 's_second' ? 's_addr' : s.why; t = (row[w] || 1) * sp; if (R() < (miss[w] || .2) * (1.15 - 0.95 * K)) { d = 'right'; t = 1.6 * sp; } } if (s.slow && s.id !== 'v0') t = Math.min(t, 1.8);
        t = t * LN(0.22) + react(0.8); if (P.hurry && t > s.limit * 0.6) t = s.limit * (0.5 + 0.12 * R()); due = now() + t; }
      if (now() >= due) { key(d); due = 1e9; } };
  }
  // ---------------------------------------------------------------- observatoire: the mix
  else if (id === 'observatoire') {
    const C = g.crown; let cur = null, due = 0, go = null, rel = 0; think = () => { const h = hint(), f = C.settled() ? C.front() : null, act = f?.active ? f : null;
      if (!act) { cur = null; if (h.wait) { go = null; return; } if (go !== h.id) { go = h.id; const wrong = R() < 0.03 + (1 - K) * 0.12; due = now() + react(1.05) + 0.12 + nov('turn', 1.2); const o = wrong ? h.bad : h; at(due, () => { if (!(C.settled() && C.front().active) && hint().id === h.id) { st.acts++; o.do(); } go = null; }); } return; }
      const k = act.id + act.n, j = act.job, nv = nov; if (act.kind === 'choice') { if (cur !== k) { cur = k; let ok = true, t; if (act.id === 'pali') { ok = R() >= (j.phrase ? 0.05 : 0.04) + (1 - K) * 0.16; t = (j.phrase ? 0.5 : 0.75) * (1.5 - 0.6 * K); } else { const lb = /crack|lock/.test(j.why); ok = R() >= (lb ? (1 - K) * 0.5 : 0.02 + (1 - K) * 0.18); t = (0.35 + 0.05 * (j.L.length + j.R.length)) * (1.5 - 0.5 * K); } due = now() + react(0.9) + t * LN(0.2) + nv(act.id, 1.1); at(due, () => { if (act.active && act.job === j) { st.acts++; const good = act.id === 'pali' ? (j.ok ? 1 : -1) : j.right; act.choose(ok ? good : -good); } }); } return; }
      if (act.id === 'phares') { if (!act.held) { if (cur !== k + act.tries) { cur = k + act.tries; at(now() + react(0.9) + nv('hold', 1.1), () => { if (act.active && !act.held) { st.acts++; act.press(); if (!act.held) cur = null; } }); rel = 0; } return; } if (!rel) { rel = 1; const v = act.hint(); const soon = R() < (1 - K) * 0.16; at(now() + Math.max(0.25, (v.in - 0.07) + (soon ? -0.12 : react(0.85))), () => { if (act.held) { st.acts++; act.release(); } rel = 0; cur = null; }); } return; }
      if (act.press) { const h2 = act.hint(); if (h2.wait || h2.in == null) return; if (cur === k && due > now()) return; if (h2.in < Math.max(0.2, P.rt * 0.8) || now() - act.t0 < P.rt) return; cur = k; due = now() + h2.in + tim(1.05) + 0.02; const wrong = act.id === 'genesis' && R() < (1 - K) * 0.2; at(due, () => { if (act.active && act.job === j) { st.acts++; if (wrong && h2.bad) h2.bad.do(); else act.press(); } }); due += 0.15; } };
  }
  g.on(dt => { if (!g.live || A.ctx !== g || g.paused) return; const t = now(); for (let i = Q.length - 1; i >= 0; i--) if (t >= Q[i].t) { const q = Q.splice(i, 1)[0]; q.fn(); } think(dt); });
};
