export default { id: 't_night', hash: 'observatoire', sec: 6,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /ouvr|coupole|comète|dôme/i.test(F.says()) && g.ctx.time > 60, { log: true, max: 200 }); return F.where(); },
};
