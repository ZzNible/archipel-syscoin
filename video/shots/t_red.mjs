export default { id: 't_red', hash: 'phares', sec: 8,
  pre: async (g, F) => { await F.until(g => g.mode === 'level' && g.ctx); await F.robot(g => /branche rouge/i.test(F.obj()), { max: 240 }); await F.wait(0.6); const L = []; g.ctx.stage.traverse(o => { if (o.isBlock && o.visible) L.push([o.n || '', o.position.toArray().map(v => +v.toFixed(2)), F.at(o).map(v => +v.toFixed(2)), o.size]); }); return F.where() + JSON.stringify(L) + ' cam ' + JSON.stringify(g.camera.position.toArray().map(v => +v.toFixed(2))) + g.camera.fov.toFixed(1) + ' hour ' + g.env.t.toFixed(2); },
  each: (g, F, t, i) => { if (i === 9) g.doHint(g.getHint()); if (i % 15 === 0) console.warn(t.toFixed(2) + ' ' + F.where()); },
};
