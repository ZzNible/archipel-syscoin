// trial of the pearl of the boat
export default { id: 'x_pearl', sec: 3,
  pre: async (g, F) => { await F.wait(1); F.hour(0.3); g.player.g.pay.state.rise = 1; g.flight.cine.u = 0.42; await F.wait(1.2); },
  each: async (g, F, t, i) => { window.__pearl = [{ gold: 1, glow: 0 }, { gold: 1.15, glow: 0 }, { gold: 1.3, glow: 0, sign: 1 }][Math.min(2, Math.floor(i / 30))]; },
  cam: t => { const F = window.F, P = F.g.player, y = P.yaw, a = y + 0.72, q = F.at(P.g.pay), d = 2.6, s = 0.6; const l = [q[0] + Math.cos(a) * -s, q[1] + 0.55, q[2] + Math.sin(a) * s]; return { p: [q[0] + Math.sin(a) * d + Math.cos(a) * -s, l[1] - 0.1, q[2] + Math.cos(a) * d + Math.sin(a) * s], l, f: 34 }; },
};
