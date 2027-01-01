// What a picture shows, and what throws a shadow in it. Everything else costs nothing, and nobody can tell the difference.
//   thrifty(shadow, dir)            the near shadow map leaves out the things whose shadow cannot be seen. dir: towards the light
//   const s = new Sight();
//   s.look(camera, env)             just before a picture. true = the eye or the light has moved enough for the lists made with the two questions below to be made again
//   s.sees(x, y, z, r)              may this ball be in the picture, or in its reflection in the sea ?
//   s.shades(x, y, z, r)            may its shadow be seen in the picture, near enough for the near shadow map ?
import * as THREE from 'three';
const _m = new THREE.Matrix4(), _s = new THREE.Sphere(), aimed = (F, cam) => F.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
/** The shadow of a ball lies somewhere on its way along the light, down to the sea. When all of this way is on the wrong side of one face of the picture, nobody sees it */
const lost = (F, x, y, z, r, L) => { const t = Math.max(0, y + 1) / Math.max(L.y, 0.05); for (const { normal: n, constant: c } of F.planes) { const a = n.x * x + n.y * y + n.z * z + c; if (a < -r && a - t * (n.x * L.x + n.y * L.y + n.z * L.z) < -r) return true; } return false; };

export function thrifty(shadow, dir) {
  const fr = shadow.getFrustum(), see = fr.intersectsObject, aim = shadow.updateMatrices, F = new THREE.Frustum(); let on = false;
  shadow.updateMatrices = function (light, cam) { aim.call(this, light, cam); on = !!cam?.isPerspectiveCamera; /* a map that is only prepared is drawn for nobody, and whole */ if (on) aimed(F, cam); };
  fr.intersectsObject = function (o) { if (!see.call(this, o)) return false; if (!on) return true; const c = _s.copy(o.boundingSphere || o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).center; return !lost(F, c.x, c.y, c.z, _s.radius + 1.5, dir); /* the map may be one picture old: some room */ };
}

export class Sight {
  constructor() { const V = () => new THREE.Vector3(); this.F = new THREE.Frustum(); this.at = V().setX(1e9); this.to = V(); this.lens = [0, 0, 0]; this.wide = Math.PI; this.fx = 0; this.fz = -1; this.sun = null; this.span = 0; this.c = V(); this.L = V(); this.X = V(); this.Y = V(); this._ = V(); }
  look(cam, env) {
    const e = cam.matrixWorld.elements, P = cam.projectionMatrix.elements, k = env.key.shadow, span = env.key.castShadow ? k.camera.right : 0, d = this._.set(-e[8], -e[9], -e[10]), [a, b, c] = this.lens;
    if (Math.hypot(e[12] - this.at.x, e[13] - this.at.y, e[14] - this.at.z) < 1.5 && d.dot(this.to) > 0.9976 /* 4 degrees */ && Math.abs(P[0] - a) < a * 0.02 && Math.abs(P[5] - b) < b * 0.02 && Math.abs(P[9] - c) < 0.03 && span === this.span && (!span || env.keyDir.dot(this.L) > 0.9995 && env.focus.distanceToSquared(this.c) < 4)) return false;
    this.at.set(e[12], e[13], e[14]); this.to.copy(d); this.lens = [P[0], P[5], P[9]]; aimed(this.F, cam); this.sun = k.camera; this.span = span; this.L.copy(env.keyDir); this.c.copy(env.focus); this.X.set(this.L.z, 0, -this.L.x).normalize(); this.Y.crossVectors(this.L, this.X);
    // seen from above, the picture and its reflection are a wedge: half its width is the corner that is furthest from the middle. When one of them is under the eye, all round
    const l = Math.hypot(d.x, d.z) || 1e-6, fx = this.fx = d.x / l, fz = this.fz = d.z / l; let w = 0; for (const y of [(1 + P[9]) / P[5], (P[9] - 1) / P[5], 1 / P[5], -1 / P[5]]) for (const x of [1 / P[0], -1 / P[0]]) { const vx = e[0] * x + e[4] * y + d.x, vz = e[2] * x + e[6] * y + d.z, f = vx * fx + vz * fz; w = Math.max(w, f > 0.05 ? Math.atan(Math.abs(vx * fz - vz * fx) / f) : Math.PI); }
    this.wide = w + 0.03 + 0.08 / l; return true;
  }
  sees(x, y, z, r) { const dx = x - this.at.x, dz = z - this.at.z, d = Math.hypot(dx, dz), q = r + 1.8; if (d < q + 0.5 || this.wide >= Math.PI) return true; return Math.acos(Math.min(1, Math.max(-1, (dx * this.fx + dz * this.fz) / d))) < this.wide + Math.asin(q / d); }
  shades(x, y, z, r) { if (!this.span) return false; const a = x - this.c.x, b = y - this.c.y, c = z - this.c.z, X = this.X, Y = this.Y, q = this.span + r + 3; return Math.abs(a * X.x + c * X.z) < q && Math.abs(a * Y.x + b * Y.y + c * Y.z) < q && !lost(this.F, x, y, z, r + 2 + 0.07 * Math.hypot(x - this.at.x, z - this.at.z), this.L); }
}
