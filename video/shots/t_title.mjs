export default { id: 't_title', sec: 6,
  pre: async (g, F) => { await F.wait(1.5); F.hour(0.26); await F.wait(0.3); return JSON.stringify({ mode: g.mode, boat: g.player.pos.toArray().map(v => +v.toFixed(1)), yaw: +g.player.yaw.toFixed(2), cam: g.camera.position.toArray().map(v => +v.toFixed(1)), fov: g.camera.fov, isles: Object.fromEntries(Object.entries(g.world.isles).map(([k, i]) => [k, i.pos.toArray().map(v => +v.toFixed(0))])) }); },
};
