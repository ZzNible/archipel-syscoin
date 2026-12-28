export default { id: 't_lock', hash: 'phares', sec: 12,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /phare/i.test(F.obj()), { max: 200, log: true }); return F.where(); },
  each: (g, F, t, i) => { if (g.time - (F.last || -9) < 0.5) return; const h = g.getHint(); if (h && !h.wait) { console.warn(t.toFixed(2) + ' ' + F.where()); g.doHint(h); F.last = g.time; } else { const d = document.querySelector('#dlg'); if (d && !d.classList.contains('wait') && t < 9) { console.warn(t.toFixed(2) + ' says ' + F.says()); (d.querySelector('.go') || d).click(); F.last = g.time; } } },
};
