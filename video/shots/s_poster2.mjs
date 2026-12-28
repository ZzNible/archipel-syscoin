// scouting: six frames for the first picture, in full definition
export default { id: 's_poster2', sec: 6,
  pre: async (g, F) => { await F.wait(1); F.hour(0.3); g.player.g.pay.state.rise = 1; await F.wait(1.5); F.us = [0.42, 0.42, 0.78, 0.64, 0.5, 0.24]; F.ho = [0.3, 0.36, 0.36, 0.32, 0.3, 0.3]; },
  each: async (g, F, t, i) => { if (i % 30 === 0) { const k = i / 30; g.flight.cine.u = F.us[k]; g.flight.cine.sh = null; F.k = k; F.hour(F.ho[k]); } },
  cam: t => { const F = window.F, P = F.g.player, y = P.yaw, a = y + [0.72, 0.5, 0.62, 0.8, 0.62, 0.7][F.k], q = F.at(P.g.pay), d = [6.2, 5.2, 6, 6.4, 6, 6][F.k], s = 1.75; const l = [q[0] + Math.cos(a) * -s, q[1] + 0.95, q[2] + Math.sin(a) * s]; return { p: [q[0] + Math.sin(a) * d + Math.cos(a) * -s, l[1] - 0.1, q[2] + Math.cos(a) * d + Math.sin(a) * s], l, f: 34 }; },
};
