export default { id: 't_forge', hash: 'forge', sec: 5,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /marteau|aiguille/i.test(F.obj())); const L = []; g.ctx.stage.traverse(o => { if (o.isBlock) L.push([o.n || '', ...F.at(o)]); }); F.b = L; return JSON.stringify(L.map(a => a.map(v => typeof v === 'number' ? +v.toFixed(2) : v))); },
  cam: t => { const b = F.b[F.b.length - 1].slice(1), k = F.ease.io(t / 5); return F.move({ p: F.W('forge', 1.2, 1.5, 7.5), l: [b[0], b[1] + 0.1, b[2]], f: 34 }, { p: F.W('forge', 4.5, 2.6, 5.4), l: [b[0], b[1] + 0.5, b[2]], f: 38 }, k); },
  each: (g, F, t, i) => { const h = g.getHint(); if (t > 1.6 && !F.hit && h && !h.wait) { F.hit = t; console.warn('strike at ' + t.toFixed(2)); g.doHint(h); } },
};
