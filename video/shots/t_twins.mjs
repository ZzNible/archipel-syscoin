export default { id: 't_twins', hash: 'jumeaux', sec: 12,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => F.obj() !== '', { max: 240, log: true }); await F.wait(0.6); return F.where() + ' cam ' + JSON.stringify(g.camera.position.toArray().map(v => +v.toFixed(2))) + g.camera.fov.toFixed(1); },
  each: (g, F, t, i) => { if (i % 15 === 0) console.warn(t.toFixed(2) + ' ' + F.where()); if (g.time - (F.last || -9) < 0.6 || t < 0.4) return; const h = g.getHint(); if (h && !h.wait) { console.warn(t.toFixed(2) + ' does'); g.doHint(h); F.last = g.time; } else { const d = document.querySelector('#dlg'); if (d && !d.classList.contains('wait')) { (d.querySelector('.go') || d).click(); F.last = g.time; } } },
};
