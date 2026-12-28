export default { id: 't_comet', hash: 'observatoire', sec: 14,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /vers le haut/i.test(F.obj()), { max: 200 }); await F.wait(0.4); return F.where() + ' night ' + g.env.t.toFixed(2); },
  each: (g, F, t, i) => { if (i === 6) g.doHint(g.getHint()); },
};
