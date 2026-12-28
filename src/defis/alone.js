// A challenge that brings its own place: the world around it rests, it is neither drawn nor mirrored, and comes back at the end.
/** g: the challenge. Everything goes but the stage of its island, the sky and the lights */
export function alone(g) {
  const { app, isle } = g, W = app.world, sea = app.sea, gone = [], hide = o => { if (o?.visible) { o.visible = false; gone.push(o); } }; if (!W?.group || !isle.group) return;
  for (const o of W.group.children) if (o !== isle.group) hide(o); for (const o of isle.group.children) if (o !== isle.stage) hide(o); hide(isle.landmark?.group?.children[0]); hide(sea?.mesh); const mirror = sea?.enabled; if (sea) sea.enabled = false;
  g.offs.push(() => { for (const o of gone) o.visible = true; if (sea) sea.enabled = mirror; app.env._farAge = 99; /* the wide shadows are drawn again with the world in them */ });
}
