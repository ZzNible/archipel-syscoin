export default { id: 'x_night', sec: 3,
  pre: async (g, F) => { await F.wait(1); g.player.g.pay.state.rise = 0; g.flight.cine.u = 0.42; await F.wait(1); },
  each: async (g, F, t, i) => { if (i % 30 === 0) { F.hour([1, 0.47, 0][i / 30]); g.player.g.pay.state.rise = i === 0 ? 0 : 1; await F.wait(0.3); } },
  cam: t => { const F = window.F, P = F.g.player, y = P.yaw, a = y + 0.72, q = F.at(P.g.pay), d = 2.6, s = 0.6; const l = [q[0] + Math.cos(a) * -s, q[1] + 0.45, q[2] + Math.sin(a) * s]; return { p: [q[0] + Math.sin(a) * d + Math.cos(a) * -s, l[1] - 0.1, q[2] + Math.cos(a) * d + Math.sin(a) * s], l, f: 34 }; },
};
