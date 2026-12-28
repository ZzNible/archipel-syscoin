// The gorge of the race: one height of rock that closes on itself, hung two or three times one above the other. It goes down as our block climbs.
// Everything it carries (ledges, ferns, ivy, a wedged trunk, a trickle of water) goes down with it. It is hidden when the race ends.
import { THREE, Builder } from '../core/kit.js';
import { patch } from '../core/env.js';
import { matter, MATTER_GLSL } from '../core/matter.js';
import { Foliage } from '../core/foliage.js';
import { sweep } from '../core/sculpt.js';
import { tier } from '../core/stage_glass.js';
import { raw } from '../core/masonry.js';
import { clamp, lerp, rng, smooth, noise3 } from '../core/noise.js';
import { alone } from './alone.js';
import { crease, face } from '../world_rock.js';

const P = 18, SHADES = [0, 9, 14]; // the height that repeats, in metres: a multiple of every size used in the matter below

/** the gorge seen from above: a flat back, and two sides that come towards us. t = metres along it, from the middle ; gives [x, z, nx, nz] */
const plan = (half, r, z0) => t => { const s = Math.sign(t) || 1, a = Math.abs(t); if (a < half) return [t, z0 - 0.35 * Math.cos(a / half * 1.57), 0, 1]; const w = Math.min(1.35, (a - half) / r), l = Math.max(0, a - half - 1.35 * r), c = Math.cos(w), q = Math.sin(w); return [s * (half + r * q + l * c), z0 + r * (1 - c) + l * q, -s * q, c]; };

function build(wide) {
  const q = tier(), half = wide ? 6.2 : 1.7, r = wide ? 5.6 : 2.8, at = plan(half, r, wide ? -5.0 : -3.3), T = half + r * 1.35 + (wide ? 2.4 : 1.4), cell = [0.42, 0.235, 0.155][q], nu = Math.round(T * 2 / cell), nv = Math.round(P / cell), k = wide ? 1.0 : 1.45, R = rng(wide ? 21 : 12);
  // ledges: where the ferns hold. [along, height, width, how far it comes out]
  const L = wide ? [[-7.6, 2.0, 1.7, 0.85], [-3.6, 5.6, 1.3, 0.5], [5.2, 4.2, 1.6, 0.6], [8.6, 8.4, 1.8, 0.9], [-8.8, 9.4, 1.6, 0.9], [1.6, 11.2, 1.2, 0.4], [-5.4, 13.6, 1.6, 0.65], [6.6, 14.6, 1.7, 0.7], [-1.0, 16.6, 1.2, 0.35], [9.6, 1.0, 1.5, 0.8]]
    : [[-2.7, 1.8, 1.0, 0.62], [2.6, 4.6, 1.1, 0.68], [-3.0, 7.6, 1.0, 0.66], [0.5, 9.7, 0.9, 0.30], [2.9, 11.6, 1.1, 0.62], [-2.4, 14.2, 1.1, 0.55], [2.4, 16.8, 0.9, 0.5]];
  const near = (y, y0) => { let d = y - y0; d -= Math.round(d / P) * P; return d; }, skin = (x, y, z) => (face(x * k + 30, y * k + 9, z * k, 3, 0.9, q > 0) + 0.45) / k * (q ? 1.35 : 1.2);
  const out = (t, y) => { const [x, z] = at(t), m = ((y % P) + P) % P, w = smooth(P - 3.5, P, m); let d = w > 0 ? lerp(skin(x, m, z), skin(x, m - P, z), w) : skin(x, m, z); for (const [a, b, g, e] of L) { const u = Math.abs(t - a) / g, v = near(y, b); if (u < 1.2 && v < 0.3 && v > -2) d = Math.max(d, lerp(d, e * (1 - u * u * 0.7) + 0.10 * noise3(x * 2, y * 2, z * 2), smooth(-1.9, -0.1, v) * smooth(0.22, 0.02, v) * smooth(1.15, 0.8, u))); } return d; };
  const point = (t, y, o = 0) => { const [x, z, a, b] = at(t), d = out(t, y) + o; return [x + a * d, y, z + b * d]; };
  const W = nu + 1, H = nv + 3, D = new Float32Array(W * H), pos = [], idx = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const t = -T + 2 * T * i / nu, y = (j - 1) / nv * P, [x, z, a, b] = at(t), d = D[j * W + i] = out(t, y); pos.push(x + a * d, y, z + b * d); }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if ((i + j) & 1) idx.push(a, b, c, b, d, c); else idx.push(a, b, d, a, d, c); }
  // what is lower than its surroundings gets less sky
  const n = Math.max(1, Math.round(0.55 / cell)), ao = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, c = 0; for (let e = -2; e <= 2; e++) for (let f = -2; f <= 2; f++) { const a = clamp(i + Math.round(e * n / 2), 0, W - 1), b = ((j + Math.round(f * n / 2) - 1 + nv * 2) % nv) + 1; s += D[b * W + a]; c++; } const above = D[(((j + n * 2 - 1) % nv) + 1) * W + i], v = D[j * W + i]; ao[j * W + i] = clamp(1.0 + (v - s / c) * 1.5 - Math.max(0, above - v) * 0.55, 0.22, 1.18); }
  const g0 = crease(pos, idx, 0.80), g = new THREE.BufferGeometry(), m = g0.from.length, C = new Float32Array(m * 3), keep = []; for (let i = 0; i < m; i++) { const f = g0.from[i], t = -T + 2 * T * (f % W) / nu; C[i * 3] = ao[f] / 1.2; C[i * 3 + 1] = t / 40 + 0.5; C[i * 3 + 2] = clamp(Math.abs(t) / T); }
  for (let i = 0; i < g0.idx.length; i += 3) { const j = Math.floor(Math.min(g0.from[g0.idx[i]], g0.from[g0.idx[i + 1]], g0.from[g0.idx[i + 2]]) / W); if (j >= 1 && j <= nv) keep.push(g0.idx[i], g0.idx[i + 1], g0.idx[i + 2]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(g0.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(g0.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(keep);
  // what grows on it
  const F = new Foliage(wide ? 5 : 8), rich = [0.35, 0.7, 1][q], fern = (x, y, z, h) => { const n = 5 + Math.round(5 * rich), a0 = R() * 6.28; for (let j = 0; j < n; j++) { const a = a0 + j / n * 6.283, c = Math.cos(a), d = Math.sin(a), u = new THREE.Vector3(c, 0.75 + R() * 0.9, d).normalize(); F.card('fern', new THREE.Vector3(x + c * 0.03, y - 0.03, z + d * 0.03), u, new THREE.Vector3(-d, 0, c), h * (0.8 + R() * 0.4), { n: new THREE.Vector3(c * 0.3, 1, d * 0.3 + 0.3).normalize(), w: 0.42, bend: -h * 0.42, root: 0, color: R() < 0.5 ? '#66823a' : '#7b9446', k: 0.85 + R() * 0.3 }); } }, up = (t, y) => new THREE.Vector3(...point(t, y)); for (const [a, b, w, e] of L) { const c = Math.round((w > 1.4 ? 8 : 5) * (0.5 + rich * 0.5)); for (let i = 0; i < c; i++) { const u = ((i + 0.5) / c - 0.5) * 1.7 * w + (R() - 0.5) * 0.2, p = up(a + u, b - 0.06), kind = R(), z = p.z + 0; const [, , nx, nz] = at(a + u); const px = p.x - nx * 0.10, pz = z - nz * 0.10; if (kind < 0.5) fern(px, p.y, pz, 0.44 + R() * 0.34); else if (kind < 0.88) F.tuft('grass', px, p.y, pz, 0.34 + R() * 0.26, { cards: 3, lean: 0.4, w: 0.9, color: R() < 0.5 ? '#80883f' : '#6c7f3a' }); else F.cloud('small', [px, p.y + 0.16, pz], [0.26, 0.20, 0.24], Math.round(22 * rich) + 8, 0.17, { color: '#5b7535' }); }
    if (e > 0.6) for (let i = 0; i < Math.round(26 * rich) + 6; i++) { const u = (R() - 0.5) * 1.2 * w, d = R() * R() * 1.5, p = up(a + u, b - 0.15 - d), [, , nx, nz] = at(a + u); F.card('ivy', p, new THREE.Vector3(nx * 0.35 + (R() - 0.5) * 0.5, -1, nz * 0.35).normalize(), new THREE.Vector3(nz, 0, -nx), 0.20 + R() * 0.12, { n: new THREE.Vector3(nx, 0.5, nz).normalize(), color: R() < 0.5 ? '#4b6b30' : '#5f7a38', k: 0.75 + R() * 0.4, bend: 0.04 }); } }
  // roots that hold the rock, and a trunk that fell and stayed
  const b = new Builder(), bark = raw('#6f5f4e'), pale = raw('#8a7a64'), root = (t0, y0, t1, y1, w, o = 0.03) => { const pts = []; for (let i = 0; i <= 16; i++) { const f = i / 16, t = lerp(t0, t1, f) + Math.sin(f * 7 + t0) * 0.16, y = lerp(y0, y1, f); pts.push(point(t, y, w * 0.25 + o - (i === 0 || i === 16 ? 0.8 : 0))); } b.add(sweep(pts, v => w * (1 - v * 0.75), { sides: q ? 8 : 5, steps: q ? 36 : 14, lobes: [3, 0.14], twist: 3 }), bark, null, 'bark'); };
  if (wide) { root(-6.9, 13.4, -4.9, 8.6, 0.16); root(-6.4, 13.4, -6.9, 10.2, 0.11); root(7.4, 8.2, 5.9, 4.4, 0.15); root(8.9, 8.2, 9.1, 5.6, 0.10); } else { root(2.7, 11.4, 1.7, 7.4, 0.10); root(3.1, 11.4, 3.3, 8.6, 0.075); root(-2.7, 14.0, -1.8, 11.2, 0.085); }
  { const y = wide ? 16.0 : 5.9, s = wide ? 0.30 : 0.19, a = point(wide ? -11.0 : -3.9, y - 0.8, -1.7), c = point(wide ? 9.4 : 3.6, y + (wide ? 1.7 : 0.85), -1.7), z = wide ? -2.6 : -1.5, mid = f => [lerp(a[0], c[0], f), lerp(a[1], c[1], f) - Math.sin(f * 3.14) * 0.22, lerp(lerp(a[2], c[2], f), z, Math.sin(f * 3.14) * 0.8)], pts = [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1].map(mid);
    b.add(sweep(pts, v => s * (1.15 - 0.5 * v), { sides: q ? 14 : 7, steps: q ? 44 : 16, lobes: [4, 0.07], twist: 1.4 }), bark, null, 'bark'); for (const [f, dx, dy, dz, l] of [[0.24, -0.25, 0.8, 0.3, 0.75], [0.62, 0.4, 0.75, -0.2, 0.9], [0.80, 0.3, -0.7, 0.35, 0.5]]) { const p = mid(f); b.add(sweep([p, [p[0] + dx * l * 0.5, p[1] + dy * l * 0.5, p[2] + dz * l * 0.4], [p[0] + dx * l * 1.25, p[1] + dy * l, p[2] + dz * l]], v => s * 0.34 * (1 - v * 0.7), { sides: q ? 7 : 5, steps: 8 }), pale, null, 'bark'); }
    for (let i = 0; i < Math.round(16 * rich) + 4; i++) { const f = 0.08 + R() * 0.84, p = mid(f); if (R() < 0.45) fern(p[0], p[1] + s * 0.75, p[2], 0.26 + R() * 0.2); else F.tuft('grass', p[0], p[1] + s * 0.8, p[2] + 0.04, 0.13 + R() * 0.08, { cards: 3, lean: 0.9, w: 1.4, color: '#6d8238' }); } }
  return { rock: g, wood: b.build(), leaves: F, water: wide ? -4.6 : -1.75 };
}

const SURF = q => /* glsl */`
  vec3 p_ = vOP, w_ = vWP - uO; vec2 s_ = vec2(uRy.x*w_.x - uRy.y*w_.z, w_.y); float sz_ = uRy.y*w_.x + uRy.x*w_.z, t_ = (vColor.g - 0.5)*40.0, ao_ = vColor.r*1.2, cut_ = vColor.b;
  vec3 n1_ = texture2D(tNoise, vec2(t_*0.061, p_.y/${P}.0)).rgb, n2_ = texture2D(tNoise, vec2(t_*0.21 + 0.3, p_.y/${(P / 4).toFixed(2)})).rgb, nn_, n3_;
  Mat r_ = matTri(M_rock, p_/9.0, vON, nn_); vec3 c_ = r_.c/matFar(M_rock); ${q ? `{ Mat f_ = matTri(M_rock, p_/3.0 + 0.31, vON, n3_); c_ *= mix(vec3(1.0), f_.c/matFar(M_rock), 0.62); nn_ = normalize(mix(vON, nn_, 0.60) + (n3_ - vON)*0.42); r_.o *= mix(1.0, f_.o, 0.7); r_.h = mix(r_.h, f_.h, 0.4); }` : ''}
  float bed_ = texture2D(tNoise, vec2(0.31 + t_*0.004, p_.y/${(P / 2).toFixed(2)})).r, run_ = texture2D(tNoise, vec2(t_*0.34, p_.y/${P}.0 + 0.2)).g;                      // beds one above the other, and what the rain drew over them
  vec3 a_ = mix(vec3(0.365, 0.290, 0.212), vec3(0.560, 0.470, 0.355), smoothstep(0.34, 0.62, bed_*0.6 + n1_.g*0.4)); a_ = mix(a_, vec3(0.540, 0.345, 0.200), smoothstep(0.56, 0.74, n1_.r)*0.45); a_ = mix(a_, vec3(0.310, 0.305, 0.300), smoothstep(0.50, 0.74, run_)*0.50*smoothstep(0.75, 0.2, vON.y));
  c_ = mix(vec3(1.0), c_, 0.58)*a_*(0.84 + 0.32*n2_.g); float calm_ = smoothstep(uWide*1.25, uWide*0.55, abs(s_.x)); c_ = mix(c_, a_*0.94, calm_*0.42); float moss_ = smoothstep(0.52, 0.80, vON.y*0.85 + n2_.r*0.55 + (r_.h - 0.5)*0.3)*0.95 + smoothstep(0.60, 0.76, n1_.b*0.7 + n2_.b*0.3)*0.55*smoothstep(1.02, 0.7, ao_); vec3 g_ = mix(vec3(0.190, 0.220, 0.070), vec3(0.330, 0.330, 0.115), n2_.b)*(0.55 + 0.9*r_.h); c_ = mix(c_, g_, clamp(moss_*(1.0 - 0.35*calm_), 0.0, 0.85));
  // a trickle: the stone is dark and shines, the light runs down on it
  float x_ = t_ - uWat - 0.42*sin(p_.y*${(Math.PI * 2 / P * 2).toFixed(5)}) - (n2_.r - 0.5)*0.55, wet_ = smoothstep(0.62, 0.20, abs(x_) + (r_.h - 0.5)*0.35), film_ = 0.0; c_ *= mix(1.0, 0.46, wet_); roughnessFactor = mix(0.95, 0.30, wet_); ${q ? `if (wet_ > 0.01) { float u_ = texture2D(tNoise, vec2(t_*0.62, p_.y*${(2 / P).toFixed(6)} + uTime*0.55)).r, v_ = texture2D(tNoise, vec2(t_*1.9 + 0.4, p_.y*${(4 / P).toFixed(6)} + uTime*0.95)).g; film_ = smoothstep(0.50, 0.78, u_*0.55 + v_*0.45)*smoothstep(0.34, 0.05, abs(x_)); nn_ = normalize(nn_ + vec3((v_ - 0.5)*0.8, (u_ - 0.5)*0.9, 0.0)*wet_); }` : ''}
  // the light falls into the gorge from above, and the shadow of what stands in front of the rock walks on it
  float sky_ = mix(0.50, 1.16, smoothstep(uY.x, uY.y, s_.y))*mix(1.0, 0.74, cut_*cut_), sh_ = 1.0; ${q ? `for (int i = 0; i < ${SHADES[q]}; i++) { vec4 e_ = uSh[i]; if (e_.w < 0.01) continue; float d_ = 1.2 - sz_; vec2 v_ = abs(s_ - e_.xy + vec2(0.16, 0.30)*d_*0.5); float h_ = length(max(v_ - e_.z*0.62, 0.0)); sh_ *= 1.0 - e_.w*(1.0 - smoothstep(0.0, e_.z*0.45 + d_*0.085, h_)); }` : ''}
  nn_ = normalize(mix(nn_, vON, calm_*0.55)); diffuseColor.rgb = c_*mix(1.0, r_.o, 0.75 - 0.45*calm_)*ao_*sky_*sh_; sysN = normalize(vec3(uRy.x*nn_.x + uRy.y*nn_.z, nn_.y, uRy.x*nn_.z - uRy.y*nn_.x));
  { float b_ = 0.5 + 0.5*dot(nn_, vec3(0.33, 0.60, 0.73)); totalEmissiveRadiance += diffuseColor.rgb*(uKeyCol*0.098 + skyBase(vec3(0.0, 1.0, 0.0))*0.22)*b_*b_; } // what the other side of the gorge sends back
  totalEmissiveRadiance += vec3(0.62, 0.72, 0.78)*film_*0.30*sky_ + skyBase(vec3(0.0, 0.35, -1.0))*0.11*smoothstep(0.0, -6.0, sz_)*(1.0 - 0.8*uNight); for (int i = 0; i < 3; i++) { vec3 e_ = vec3(uFl[i].xy - s_, 1.2 - sz_); float d_ = dot(e_, e_), l_ = max(dot(nn_, e_*inversesqrt(d_)), 0.0); totalEmissiveRadiance += diffuseColor.rgb*uFc[i]*uFl[i].w*(0.25 + l_)*7.0/(1.5 + d_); }`;

export class Canyon {
  /** S: the stage ; y: middle of the picture ; h: its height ; wide: a computer or a phone held sideways */
  constructor(S, { y, h, wide }) {
    const q = tier(), B = build(wide), I = S.ctx.isle, V4 = n => Array.from({ length: n }, () => new THREE.Vector4()), a = I.stage.rotation.y; this.S = S; this.y = 0; this.i = 0; this.f = 0; this.top = y + h;
    const u = this.u = { uO: { value: I.stage.getWorldPosition(new THREE.Vector3()) }, uRy: { value: new THREE.Vector2(Math.cos(a), Math.sin(a)) }, uY: { value: new THREE.Vector2(y - h * 0.95, y + h * 0.65) }, uWat: { value: B.water }, uWide: { value: wide ? 3.6 : 1.9 }, uFl: { value: V4(3) }, uFc: { value: [0, 1, 2].map(() => new THREE.Color()) }, ...(q ? { uSh: { value: V4(SHADES[q]) } } : {}), ...matter };
    const mat = patch(new (q ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ vertexColors: true }), { rim: 0, key: 'gorge' + q, uni: u, pars: `${MATTER_GLSL}uniform vec3 uO, uFc[3]; uniform vec2 uRy, uY; uniform float uWat, uWide; uniform vec4 uFl[3]; ${q ? `uniform vec4 uSh[${SHADES[q]}];` : ''}`, surf: SURF(q) });
    const one = new THREE.Group(), rock = new THREE.Mesh(B.rock, mat), leaves = B.leaves.mesh({ cast: q > 1 }); rock.receiveShadow = true; rock.castShadow = false; one.add(rock, B.wood, leaves); B.wood.traverse(m => { if (m.isMesh && q < 2) m.castShadow = false; }); one.traverse(m => { m.raycast = () => {}; });
    const n = Math.ceil((h * 2.1) / P) + 1; this.low = y - h * 1.05; this.parts = Array.from({ length: n }, (_, i) => S.add(i ? one.clone() : one)); this.move(0);
    alone(S.ctx); if (I.landmark?.group) { const o = I.landmark.group, was = o.visible; o.visible = false; S.ctx.offs.push(() => { o.visible = was; }); } S.ctx.offs.push(() => { this.parts.forEach(p => p.removeFromParent()); B.rock.dispose(); leaves.geometry.dispose(); mat.dispose(); B.wood.traverse(m => m.geometry?.dispose()); });
  }
  /** the rock comes down by d metres */
  move(d) { this.y = (this.y + d) % P; this.parts.forEach((p, i) => { p.position.y = Math.floor(this.low / P) * P - this.y + i * P; if (p.position.y + P < this.low) p.position.y += this.parts.length * P; }); }
  /** the shadows of this picture: begin(), then one call for each thing in front of the rock */
  begin() { this.i = 0; }
  shade(x, y, r, k = 0.5) { const L = this.u.uSh?.value; if (L && this.i < L.length && k > 0.02) L[this.i++].set(x, y, r, k); }
  end(dt) { const L = this.u.uSh?.value; if (L) for (let i = this.i; i < L.length; i++) L[i].w = 0; for (const f of this.u.uFl.value) f.w *= Math.exp(-dt * 5.5); }
  /** a splash of light on the rock */
  flash(x, y, k = 1, color = '#cfe0ff') { const i = this.f++ % 3; this.u.uFl.value[i].set(x, y, 0, k); this.u.uFc.value[i].set(color); }
}
