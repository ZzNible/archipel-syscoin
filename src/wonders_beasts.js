// The living and the dreamt: a family of penguins, the sleeping turtle, the bottle, the ship of mist, jellyfish that taste the wind, a cloud of sheep, a very old carp, a crab with a drum.
import * as THREE from 'three';
import { rng } from './core/kit.js';
import { patch } from './core/env.js';
import { clamp, smooth, damp, noise3 } from './core/noise.js';
import { at } from './world_build.js';
import { bottle } from './flight_things.js';
import { thingMat } from './flight_hull.js';
import { STACKS } from './world.js';
import { V, TAU, P, here, setIn, riding, cull } from './wonders_kit.js';
import { sheet, pelt } from './beast_coat.js';
import { penguinGeo, penguinCoat, sheepGeo, sheepCoat, crabGeo, crabMat, carpGeo, carpMats } from './beast_forms.js';
import { turtleGeo, turtleMat, eyeMat, lidGeo, barnacleGeo, rimSpots, backAt, EYE } from './beast_turtle.js';
import { jellies, cloudMesh, cloudTop, shipMesh } from './beast_dream.js';

const { sin, cos, max, min, atan2 } = Math, puls = (x, k) => Math.exp(-k * x);
/** how much of the ice there is towards the angle a */
const floe = a => 1 + 0.16 * noise3(cos(a) * 1.7 + 4, 1, sin(a) * 1.7) + 0.10 * noise3(cos(a) * 5, 7, sin(a) * 5);
/** a slab of old ice: snow on its back, clear blue in its wall, a foot worn by the water */
function iceMesh(level) {
  const n = [28, 44, 64][level], T = [0.02, 0.45, 0.85, 0.96, 1, 1.01, 0.93, 0.99, 0.9], Y = [0.10, 0.07, 0.02, -0.02, -0.10, -0.34, -0.50, -0.62, -1.3], g = sheet(T.length - 1, n, (u, v) => { const i = Math.round(u * (T.length - 1)), a = v * TAU, f = floe(a), x = sin(a) * f * T[i], z = cos(a) * f * T[i], w = i > 3 && i < 8 ? 0.05 * noise3(x * 5, i, z * 5) : 0; return [x * (1 + w), Y[i] + (i < 4 ? 0.09 * noise3(x * 2.2, 3, z * 2.2) * (i ? 1 : 0.6) : 0.03 * noise3(x * 6, i * 2, z * 6)), z * (1 + w)]; }, true);
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ roughness: 0.32 }), { rim: 0.12, key: 'floe', pars: 'vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b)/255.0, vec3(2.2)); }', surf: `float up = smoothstep(0.45, 0.80, vON.y), n1 = texture2D(tNoise, vOP.xz*0.35).r, n2 = texture2D(tNoise, vWP.xz*0.31 + vWP.y*0.5).a, st = texture2D(tNoise, vec2(vOP.x*0.25 + vOP.z*0.2, vOP.y*1.6)).r; vec3 deep = mix(rgb(86.0, 168.0, 204.0), rgb(188.0, 226.0, 238.0), smoothstep(0.30, 0.70, st)), snow = rgb(238.0, 244.0, 250.0)*(0.88 + 0.14*n1 + 0.06*n2); up *= smoothstep(0.22, 0.45, n1 + 0.2); diffuseColor.rgb = mix(deep, snow, up); roughnessFactor = mix(0.16, 0.85, up); totalEmissiveRadiance += deep*(1.0 - up)*(uHor*0.22 + uKeyCol*0.05)*smoothstep(-0.7, 0.0, vOP.y);` })); m.name = 'glace'; m.castShadow = m.receiveShadow = true; return m;
}
/** s: the Site of the winter land */
export const penguins = s => {
  const spots = [0, 1, 2, 3, 4].map(i => [-12 - (i % 3) * 0.9 + (i > 3 ? 1.6 : 0), 14.5 + i * 0.75, i * 1.9]), cx = -12.5, cz = 16.1, top = 0.50, ice = iceMesh(s.level); ice.position.set(cx, top - 0.06, cz); ice.scale.set(2.25, 1.0, 2.6); s.land.add(ice);
  s.land.add(pelt(penguinGeo(s.level), penguinCoat(), spots.map(([x, z, r]) => at(x, top - 0.02, z, r, 1.1)), { layers: [2, 4, 6], level: s.level, near: 11, name: 'manchots' }));
};

export function* buildingBeasts(W, level) {
  const R = rng(515);
  // ----- the turtle -----
  yield 'beasts'; {
    const g = setIn(W, 'tortue', P.turtle[0], -0.6, P.turtle[1], 2.2), mat = turtleMat(level), form = yield* turtleGeo(level), body = new THREE.Mesh(form, mat); body.name = 'tortue'; body.castShadow = body.receiveShadow = true; body.userData.live = true; g.add(body);
    yield 'turtle'; const em = eyeMat(), lg = lidGeo(level), globe = new THREE.SphereGeometry(1, [20, 28, 36][level], [14, 20, 26][level]), eyes = [-1, 1].map(a => { const e = new THREE.Group(); e.position.set(a * EYE[0], EYE[1], EYE[2]); e.rotation.set(-0.08, a * 0.96, a * 0.14, 'YXZ'); const lid = new THREE.Mesh(lg, mat), low = new THREE.Mesh(lg, mat), ball = new THREE.Mesh(globe, em); low.rotation.x = Math.PI + 0.75; for (const q of [ball, lid, low]) { q.receiveShadow = true; q.userData.live = true; e.add(q); } g.add(e); return [e, lid, ball]; });
    yield 'turtle'; const sp = rimSpots([50, 120, 240][level]), bn = new THREE.InstancedMesh(barnacleGeo(), patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.08 }), sp.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), nn = V(0, 0, 0); sp.forEach(([x, y, z, k, r, a], i) => { Q.setFromUnitVectors(up, nn.set(sin(a) * 1.3, 0.75, cos(a) * 1.3).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, r)); bn.setMatrixAt(i, M.compose(V(x, y - 0.12, z), Q, V(k, k * 0.95, k))); }); bn.name = 'balanes'; bn.receiveShadow = true; bn.userData.live = true; g.add(bn);
    yield 'turtle'; const T = []; for (let i = 0; i < 17; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 17) * 0.66, x = cos(a) * r * 12.4, z = sin(a) * r * 14.8; T.push([['oak', 'bush', 'windpine', 'bush', 'cypress'][i % 5], x, backAt(x, z) + 0.05, z, i % 2 ? 1.2 : 0.66 + (i % 4) * 0.12, i]); } riding(g, T);
    let open = 0, wake = 0; const q = V(0, 0, 0), tip = V(0, 0, 0); W.ups.push((dt, t, app) => {
      const cam = app.camera.position, d = cam.distanceTo(g.position); if (d > 320) return; g.position.y = -0.7 + sin(t * 0.55) * 0.35; g.rotation.x = sin(t * 0.55 - 0.6) * 0.012; open = damp(open, d < 62 ? 1 : 0.0, d < 62 ? 0.8 : 1.1, dt); const bl = sin(t * 0.7) > 0.985 ? 0 : 1, o = open * open * (3 - 2 * open);
      eyes.forEach(([e, lid, ball], i) => { const want = 1.0 - o * bl * (i ? 1.46 : 1.50); lid.rotation.x = dt > 0 ? damp(lid.rotation.x, want, bl ? 7 : 16, dt) : want; ball.visible = lid.rotation.x < 0.97; });
      if (open > 0.02) { q.copy(cam); eyes[1][0].worldToLocal(q).normalize(); const w = eyes[0][0].worldToLocal(tip.copy(cam)).normalize(), b = q.z > w.z ? q : w; em.userData.look.set(clamp(b.x, -0.42, 0.42) * 0.8, clamp(b.y, -0.25, 0.25) * 0.8); }
      wake -= dt; if (wake < 0 && d < 90 && app.sea?.splash) { wake = 2.4 + R(); for (const s of [-1, 1]) { tip.set(s * 21, 0, 0.5); g.localToWorld(tip); app.sea.splash(tip.x, tip.z, 2.2, 0.16); } } }); cull(W, g, 26, 300);
    STACKS.push({ x: P.turtle[0], z: P.turtle[1], r: 12, h: 6.5 });
  }
  // ----- the bottle -----
  yield 'beasts'; {
    const g = setIn(W, 'bouteille', P.bottle[0], 0, P.bottle[1]), t = bottle(thingMat()); t.scale.setScalar(1.15); g.add(t); W.ups.push((dt, T, app) => { const y = app.sea?.heightAt?.(g.position.x, g.position.z) ?? 0; g.position.set(P.bottle[0] + Math.sin(T * 0.05) * 9, y + 0.46 + Math.sin(T * 0.8) * 0.10, P.bottle[1] + Math.cos(T * 0.037) * 9); g.rotation.y = T * 0.06; t.rotation.set(1.52 + Math.sin(T * 0.9) * 0.05, 0, Math.sin(T * 0.7) * 0.16); here.bottle = g.position.clone().setY(1.6); }); W.halos = [[P.bottle, 1.5]]; cull(W, g, 12, 170);
  }
  // ----- the ship of mist -----
  yield 'beasts'; {
    const g = setIn(W, 'vaisseau', 0, 0, 0); const mist = shipMesh(level); g.add(mist); g.scale.setScalar(1.15); W.ups.push((dt, t, app) => { mist.userData.look(app.camera.position.distanceTo(g.position)); const a = -t * 0.016 + 2.4, r = 262 + sin(a * 3) * 9; g.position.set(cos(a) * r, 0.2 + sin(t * 0.5) * 0.35, sin(a) * r); g.rotation.set(sin(t * 0.4) * 0.02, -a + Math.PI, sin(t * 0.53) * 0.035, 'YXZ'); here.ghost = V(g.position.x, 9, g.position.z); }); W.ghost = g;
  }
  // ----- jellyfish that taste the wind -----
  yield 'jellies'; { const m = jellies([10, 14, 20][level], 21, R, level); m.position.set(P.jelly[0], 0, P.jelly[1]); W.group.add(m); W.lods.push({ x: P.jelly[0], z: P.jelly[1], r: 22, set: d => { m.visible = d < 210; m.userData.look(d); } }); }
  // ----- the cloud of sheep -----
  yield 'beasts'; {
    const g = setIn(W, 'nuage', P.cloud[0], 63, P.cloud[1], 0.6), wool = sheepCoat(1), heads = wool.userData.heads; g.add(cloudMesh(level));
    yield 'sheep'; g.add(pelt(sheepGeo(level), wool, [[0, 1.4, 0.4], [3.4, -0.4, 2.2], [-3.4, 0.6, -1], [-6.4, -0.6, 1.4], [6.6, 1.6, -2.4]].map(([x, z, r]) => at(x, cloudTop(x, z) - 0.22, z, r, 1.45)), { layers: [3, 4, 7], level, name: 'moutons', cast: false }));
    W.ups.push((dt, t, app) => { g.position.set(P.cloud[0] + sin(t * 0.045) * 7, 63 + sin(t * 0.24) * 0.8, P.cloud[1] + cos(t * 0.037) * 6); if (app.camera.position.distanceTo(g.position) < 130) heads.forEach((h, i) => { const w = sin(t * 0.21 + i * 2.1); h.set(clamp(sin(t * 0.33 + i * 1.7) * 1.6, -0.7, 0.7), i === 0 ? 0.85 : smooth(0.45, 0.8, w) * 0.8); }); }); // the first one looks down at the sea
  }
  // ----- the crab with a drum: it sits on a stone behind it and beats, right, left, right right left -----
  yield 'crab'; if (W.drum) {
    const mat = crabMat(true), beat = mat.userData.beat, c = new THREE.Mesh(crabGeo(level), mat), g = new THREE.Group(), st = new THREE.Mesh(sheet(7, 18, (u, v) => { const a = v * TAU, r = sin(u * Math.PI * 0.62) * (1 + 0.14 * noise3(cos(a) * 1.5, u * 2, sin(a) * 1.5)); return [sin(a) * r * 0.60, 0.27 * Math.min(1, 1.5 * cos(u * Math.PI * 0.62)), cos(a) * r * 0.44]; }, true), patch(new THREE.MeshLambertMaterial({ color: '#8d8272' }), { rim: 0.05, key: 'seat', surf: 'float n = texture2D(tNoise, vOP.xz*0.9 + vOP.y*0.7).r, m = texture2D(tNoise, vOP.xz*3.1 + vOP.y*2.0).a; diffuseColor.rgb *= 0.55 + 0.75*n + 0.25*m;' })); st.name = c.name = 'crabe'; st.castShadow = st.receiveShadow = c.castShadow = c.receiveShadow = true; c.userData.live = true;
    g.position.copy(W.drum).y -= 0.42; const face = atan2(W.drum.x, W.drum.z); g.rotation.y = face; st.position.set(0, 0, -0.74); c.position.set(0, 0.26, -0.63); c.scale.setScalar(1.35); g.add(st, c); W.group.add(g); const SONG = [0, 0.5, 1, 1.25, 1.5, 2, 2.5, 3, 3.5]; W.ups.push((dt, t, app) => { if (app.camera.position.distanceToSquared(W.drum) > 8100) return; const p = t * 1.7 % 4; for (const s of [0, 1]) { let u = 0.55; for (let i = s; i < SONG.length; i += 2) { const d = (p - SONG[i] + 4) % 4, b = 4 - d; u = min(u, d < 1 ? 0.55 * (1 - puls(d, 7)) : 1, b < 0.16 ? 0.55 * b / 0.16 : 1); } s ? beat.y = u - 0.05 : beat.x = u - 0.05; } c.position.y = 0.26 + 0.012 * sin(t * 1.7 * Math.PI); });
  }
}

/** the very old carp, in the pond of the garden, once the garden is there */
export function carp(W, level) {
  const site = W.isles.pali.site, k = site.koi, g = new THREE.Group(), [bg, fg] = carpGeo(level), [bm, fm, go] = carpMats(); g.name = 'carpe'; for (const [a, b, n] of [[bg, bm, 'carpe'], [fg, fm, 'carpe-voile']]) { const m = new THREE.Mesh(a, b); m.name = n; m.castShadow = true; m.receiveShadow = a === bg; m.userData.live = true; g.add(m); } g.scale.setScalar(1.15); site.land.add(g);
  let wt = 5, j = -1, wet = 0, drip = 0; W.fish.push([...site.world(k[0], k[3] + 0.03, k[1]).toArray().filter((_, i) => i !== 1), 4.8, 9, k[3] + 0.06, 0.6, ['#f5c3ab', '#ffffff'], 0.85]);
  const drop = (app, x, y, z, vx, vy, vz, size, life = 0.8) => app.fx.emit(V(x, y, z), '#e6f7ff', { v: [vx, vy, vz], life, size, grav: -10, k: 0.5 });
  W.ups.push((dt, t, app) => { const a = t * 0.34, r = k[2] * (0.78 + 0.16 * sin(t * 0.21)); wt -= dt; if (wt < 0 && j < 0) { j = 0; wet = 0; } let y = k[3] - 0.2, rx = 0, air = 0; if (j >= 0) { j += dt / 1.35; y += sin(Math.PI * j) * 3.1; rx = -cos(Math.PI * j) * 0.95; air = clamp(sin(Math.PI * clamp(j)) * 1.6); if (j > 1) { j = -1; wt = 6 + Math.random() * 8; } }
    go.set(3 + air * 0, 1 + air * 0.25, damp(go.z, air * sin(t * 5.2) * 1.5, 9, dt)); g.position.set(k[0] + cos(a) * r, y, k[1] + sin(a) * r); g.rotation.set(rx, -a, sin(t * 3) * 0.08 + air * 0.5, 'YXZ'); g.getWorldPosition(here.koi ||= V(0, 0, 0)); const wy = here.koi.y; here.koi.y = max(here.koi.y, 5); if (!app.fx || app.camera.position.distanceTo(here.koi) > 90) return;
    if ((j > 0.02 && wet === 0) || (j > 0.93 && wet === 1)) { wet++; const n = [12, 20, 30][W.now ?? level]; for (let q = 0; q < n; q++) { const b = q / n * TAU, w = 1.1 + Math.random() * 1.5; drop(app, here.koi.x + cos(b) * 0.4, k[3] + 0.15, here.koi.z + sin(b) * 0.4, cos(b) * w, 2.4 + Math.random() * 2.8, sin(b) * w, 0.12 + Math.random() * 0.2); } } // a crown of drops
    drip -= dt; if (air > 0.3 && drip < 0) { drip = 0.03; drop(app, here.koi.x + (Math.random() - 0.5) * 0.7, wy - 0.3, here.koi.z + (Math.random() - 0.5) * 0.7, 0, -0.4, 0, 0.11 + Math.random() * 0.08, 0.7); } });
}
