// scouting: the pearl above the lantern of the boat, seen from the front, at ten places of the loop around the islands
export default { id: 's_poster', sec: 7.5,
  pre: async (g, F) => { await F.wait(1); F.hour(0.3); g.player.g.pay.state.rise = 1; await F.wait(1.5); F.us = [0.02, 0.098, 0.16, 0.24, 0.33, 0.42, 0.5, 0.6, 0.7, 0.78, 0.86, 0.93, 0.05, 0.28, 0.64]; const p = []; g.player.g.pay.traverse(o => p.push(o.type)); return JSON.stringify([F.at(g.player.g.pay), g.player.pos.toArray(), g.player.yaw, p]); },
  each: async (g, F, t, i) => { if (i % 15 === 0) { g.flight.cine.u = F.us[i / 15]; g.flight.cine.sh = null; F.k = i / 15; } },
  cam: t => { const F = window.F, P = F.g.player, y = P.yaw, s = F.k % 3, a = y + [0.62, -0.62, 0.9][s], q = F.at(P.g.pay), d = [4.6, 4.6, 6.5][s], l = [q[0], q[1] + 0.75, q[2]]; return { p: [l[0] + Math.sin(a) * d, l[1] + 0.35, l[2] + Math.cos(a) * d], l, f: 34 }; },
};
