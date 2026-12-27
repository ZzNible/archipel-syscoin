// The anchor: one tall arch, and an anchor of polished stone that hangs from it above still water.
import { THREE, PAL, G, Builder, xf, arch, villager } from '../core/kit.js';
import { patch } from '../core/env.js';
import { turned, melt, inlay, limb, hoop, Lamp } from '../core/stage_set.js';

export const ARCH = { x: -8.2, z: -8.6, ry: 0.68, h: 12.6, w: 4.3 };
/** the shape of an anchor, s metres high, its ring at the top at y = 0 */
export const anchorGeo = (s = 1, cell = 0.05) => melt([{ p: [[0, -0.12, 0], [0, -0.5, 0], [0, -0.93, 0]], r: k => 0.036 + 0.018 * k }, { p: [[-0.35, -0.55, 0], [-0.25, -0.77, 0], [0, -0.93, 0], [0.25, -0.77, 0], [0.35, -0.55, 0]], r: k => 0.03 + 0.036 * Math.sin(k * Math.PI) }, { p: [[-0.2, -0.235, 0], [0.2, -0.235, 0]], r: () => 0.026 }, { p: [[-0.435, -0.605, 0], [-0.35, -0.525, 0], [-0.265, -0.60, 0]], r: k => 0.012 + 0.03 * Math.sin(k * Math.PI) }, { p: [[0.435, -0.605, 0], [0.35, -0.525, 0], [0.265, -0.60, 0]], r: k => 0.012 + 0.03 * Math.sin(k * Math.PI) }].map(l => ({ p: l.p.map(q => q.map(v => v * s)), r: k => l.r(k) * s })), { k: 0.07 * s, cell: cell * s, flat: 0.9 });
/** still water: the sky on it, a slow ring from time to time */
export const pool = (r, color = '#2f8fa8') => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72).rotateX(-Math.PI / 2), patch(new THREE.MeshLambertMaterial({ color }), { rim: 0, local: true, key: 'pool', extraFrag: `{ float d_ = length(vOP.xz), w_ = sin(d_*9.0 - uTime*1.1)*exp(-d_*0.55)*0.035; vec3 n_ = normalize(vec3(vOP.x/max(d_, 0.01)*w_, 1.0, vOP.z/max(d_, 0.01)*w_)), r_ = reflect(sysV, n_); float f_ = 0.04 + 0.96*pow(1.0 - clamp(-dot(sysV, n_), 0.0, 1.0), 4.0); vec3 deep_ = diffuseColor.rgb*(0.45 + 0.3*uFillS); outgoingLight = mix(deep_, skyBase(normalize(vec3(r_.x, abs(r_.y) + 0.02, r_.z))), clamp(f_ + 0.16, 0.0, 1.0)); outgoingLight += uKeyCol*pow(max(dot(r_, uKeyDir), 0.0), 220.0)*1.5; }` })); return m; };

export function landmark() {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), A = new THREE.Group(), { h, w } = ARCH; arch.plaza(b, 14.6, 0.02); arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6); g.add(b.build());
  const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1; P.push([w * Math.sign(u) * Math.pow(Math.abs(u), 0.86), 0.2 + (h - 0.2) * (1 - (Math.cosh(1.72 * Math.abs(u) ** 0.86) - 1) / (Math.cosh(1.72) - 1)), 0]); }
  const size = u => { const e = Math.abs(u * 2 - 1); return [0.62 + 0.62 * e ** 2.2, 0.8 + 0.6 * e ** 2.2]; }; k.add(limb(P, size, { n: 120, square: 0.4, caps: false }), PAL.stoneL, null, 'plaster'); for (const s of [-1, 1]) k.add(turned([[1.24, 0], [1.24, 0.24], [1.16, 0.34], [0.9, 0.36]], 48, 20), PAL.stone, xf(s * w, 0, 0), 'stone');
  k.add(turned([[2.5, 0], [2.52, 0.34], [2.44, 0.42], [2.26, 0.42], [2.2, 0.34], [2.2, 0.1]], 72, 30), PAL.stoneL, null, 'stone'); k.add(hoop(2.36, 0.425, 0.014), PAL.brass, null, 'brass'); A.add(k.build()); const water = pool(2.21); water.position.y = 0.26; A.add(water);
  // the anchor swings a little, very slowly, from a thread of brass
  const hang = new THREE.Group(), q = new Builder(), top = h - 0.3, S = 5.2; q.add(anchorGeo(S), '#4e647c', xf(0, -2.5, 0), 'plaster'); q.add(new THREE.TorusGeometry(S * 0.085, S * 0.018, 12, 48), PAL.brass, xf(0, -2.5 - S * 0.055, 0), 'brass'); q.add(G.cyl(0.018, 0.018, 2.42, 8), PAL.brass, xf(0, -2.44, 0), 'brass'); hang.add(q.build()); hang.position.y = top; A.add(hang);
  const L = new Lamp({ r: 0.2, halo: 9 }); L.position.y = h + 0.55; A.add(L); A.position.set(ARCH.x, 0, ARCH.z); A.rotation.y = ARCH.ry; g.add(A); let lit = 0, on = 0.2, push = 0, away = 0, gone = 0;
  return { group: g, arch: A, anchor: hang, water, setLit(v) { lit = v; }, reset() { push = 0; away = 0; }, /** a touch makes it swing */ swing(v = 1) { push = Math.max(push, v); }, /** the anchor leaves its place (1) or comes back (0) */ away(v) { away = v; },
    update(dt, t) { on += (0.25 + lit * 0.75 - on) * Math.min(1, dt * 3); L.set(on); push = Math.max(0, push - dt * 0.25); hang.rotation.z = Math.sin(t * 0.9) * (0.012 + push * 0.09); hang.rotation.y = Math.sin(t * 0.21) * 0.22; gone += (away - gone) * Math.min(1, dt * 3); hang.scale.setScalar(Math.max(0.001, 1 - gone)); hang.visible = gone < 0.98; } };
}
export function crew(ctx, { maren = [-6.4, 0, -1.2, 0.75] } = {}) { const M = villager('#20707c', { hat: 'bun', scale: 1.4 }); M.position.set(maren[0], maren[1], maren[2]); M.rotation.y = maren[3]; ctx.add(M); return { maren: M, all: [M] }; }
