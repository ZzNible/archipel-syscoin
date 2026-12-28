// The quay of "keep or advance", seen from above: wet planks nailed on their beams, a heavy edge, piles, and still water behind it. Everything of the game lies on it.
import { THREE, G, Builder, xf } from '../core/kit.js';
import { noise3 } from '../core/noise.js';
import { current } from '../core/quality.js';
import { raw } from '../core/masonry.js';
import { craft } from '../core/stage_craft.js';
import { once, rnd } from '../core/stage_base.js';
import { eyesGeo } from '../core/stage_metal.js';
import { coil, pool, oldIron } from '../levels/set_ancre.js';

const fine = () => current().veg >= 1 ? 2 : current().veg >= 0.5 ? 1 : 0;
/** width of a plank, distance between the beams under it (its nails are there) */
const PLANK = 0.40, BEAM = 1.72;
/** where the first beam lies */
const uX0 = { value: 0 };
/** old timber after the rain: grey and brown, dark where it drinks, a skin of water in its hollows that holds the sky. Colour of a point: r = tone of its plank, g = its seed, b = across it, 0..1 */
const wet = () => once('qu-wet', () => craft(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { key: 'quay', rim: 0, uni: { uX0 }, pars: 'uniform float uX0; float film_ = 0.0;', surf: /* glsl */`{
  vec2 p = vRaw.xz; float id = vColor.g, x = (vColor.b - 0.5)*2.0, top = smoothstep(0.55, 0.9, vON.y); vec2 u = vec2(p.x*1.15 + id*9.7, p.y*2.1 + id*5.3 + (1.0 - top)*vRaw.y)/TILE_oak; Mat m = matG(M_oak, u, dFdx(u), dFdy(u));
  float big = texture2D(tNoise, p*0.085 + 0.13).r, mid = texture2D(tNoise, p*vec2(0.21, 0.55) + id).g, fib = m.h - 0.5; vec3 c = m.c/matFar(M_oak);
  vec3 dry = mix(vec3(0.290, 0.225, 0.165), vec3(0.330, 0.300, 0.262), clamp(vColor.r*0.9 + (mid - 0.5)*0.9, 0.0, 1.0))*(0.80 + 0.42*vColor.r); c = dry*0.74*mix(vec3(1.0), c, 0.62)*(0.95 + 0.30*fib);
  // water: it gathers in the middle of planks that have cupped, and in wide pools where the quay has sunk a little
  float hold = big*1.55 + (mid - 0.5)*0.55 - 0.30*x*x + id*0.12 - fib*0.42 - 0.66; film_ = smoothstep(0.02, 0.22, hold)*top; float damp_ = smoothstep(-0.75, 0.10, hold);
  c *= mix(1.0, 0.56, damp_*0.85 + 0.15*film_); c = mix(c, c*vec3(0.80, 0.95, 1.0), film_*0.6);
  // the edges are worn round and dark ; a little moss sleeps in the joints
  float e = smoothstep(0.72, 1.0, abs(x)); c *= 1.0 - 0.42*e*e; c = mix(c, vec3(0.075, 0.098, 0.030), e*smoothstep(0.52, 0.70, big*0.6 + mid*0.5)*0.55);
  // two nails on every beam, and the rust that the rain takes from them
  { float bx = abs(fract((p.x - uX0)/${BEAM.toFixed(2)}) - 0.5)*${BEAM.toFixed(2)} + (fract(id*7.1) - 0.5)*0.02, nz = (abs(x) - 0.52)*${(PLANK / 2).toFixed(2)}, r = length(vec2(bx, nz)), w = fwidth(r) + 1e-4; c = mix(c, vec3(0.095, 0.040, 0.018), exp(-r*r*620.0)*0.55 + exp(-nz*nz*2600.0 - bx*bx*46.0)*0.32*mid*2.0*top); float n = smoothstep(0.0195 + w, 0.0195 - w, r)*top; c = mix(c, vec3(0.060, 0.050, 0.044)*(1.0 + 1.5*smoothstep(0.016, 0.004, length(vec2(bx - 0.006, nz - 0.006)))), n); film_ *= 1.0 - n*0.6; }
  diffuseColor.rgb = c; roughnessFactor = mix(mix(0.82, 0.46, damp_), 0.10, film_); vec2 s = m.n*mix(0.85, 0.10, film_) + vec2(0.0, x*0.10)*(1.0 - film_); sysN = normalize(mix(sysN, bend(sysN, dFdx(p), dFdy(p), s), top)); }`,
  extraFrag: /* glsl */`{ vec2 q = vRaw.xz; vec3 a = texture2D(tNoise, q*0.33 + uTime*vec2(0.006, 0.004)).rgb - 0.5; vec3 n = normalize(sysN + vec3(a.r, 0.0, a.b)*0.05*film_), r = reflect(sysV, n); r.y = abs(r.y) + 0.02; float nv = clamp(-dot(sysV, n), 0.0, 1.0), cl = texture2D(tNoise, r.xz/(r.y + 0.4)*0.16 + q*0.014 + 0.4).r; // the sky in it, with its clouds
  vec3 sky = skyBase(normalize(r)) + uHor*0.45*smoothstep(0.42, 0.66, cl); outgoingLight = mix(outgoingLight, sky, film_*(0.070 + 0.89*pow(1.0 - nv, 4.0))); outgoingLight += uKeyCol*sysSh*film_*(pow(max(dot(normalize(r), uKeyDir), 0.0), 90.0)*0.5); }` }));

/** planks side by side over L x W metres (they run along x), each one a little higher, lower or shorter than its neighbour */
function planks(L, W, seed) {
  const n = Math.round(W / PLANK), q = fine(), P = [], N = [], K = []; for (let i = 0; i < n; i++) { const z = -W / 2 + (i + 0.5) * PLANK; let x = -L / 2, m = Math.floor(rnd(seed + i) * 3); for (let j = 0; x < L / 2 - 0.05; j++) { const k = seed + i * 13 + j * 5; m += rnd(k) < 0.4 ? 2 : 3; const end = Math.min(L / 2, -L / 2 + (m - 0.5) * BEAM), l = end - x - 0.012, w = PLANK - 0.018 - rnd(k + 1) * 0.012; if (l < 0.1) continue;
    const g0 = q ? G.rbox(l, 0.10, w, q > 1 ? 0.017 : 0.014, q > 1 ? 2 : 1) : new THREE.BoxGeometry(l, 0.10, w), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, tone = rnd(k + 2), id = rnd(k + 3), h = (rnd(k + 4) - 0.5) * 0.020; for (let a = 0; a < p.count; a++) K.push(tone, id, p.getZ(a) / w + 0.5); g.applyMatrix4(xf(x + l / 2 + 0.006, -0.05 + h, z, (rnd(k + 5) - 0.5) * 0.022, 0, (rnd(k + 6) - 0.5) * 0.002)); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); x = end; } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return o;
}

/**
 * The quay. y = height of its planks on the stage ; back = z of its edge, the water begins there ; across: the planks run away from us instead of along the edge ; w, d = its size ; ropes = places of the coils
 */
export function quay({ y = 0.62, back = -5, w = 20, d = 14, across = false, piles = [-4, 2.5], ropes = [] } = {}) {
  const g = new THREE.Group(), b = new Builder(5), q = fine(), deck = new THREE.Mesh(planks(across ? d : w, across ? w : d, 3), wet()); deck.receiveShadow = true; uX0.value = -(across ? d : w) / 2 % BEAM; deck.position.set(0, 0, back + d / 2); if (across) deck.rotation.y = Math.PI / 2; g.add(deck);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a0d0c' })); under.position.set(0, -0.13, back + d / 2); g.add(under); // the dark between the planks
  // the edge: squared timbers end to end, held by straps of iron ; the piles come up behind it
  const oak = k => raw('#5d5140', k), iron = oldIron(1.6, { paint: -0.6, dark: 0.35 }); let x = -w / 2, i = 0; while (x < w / 2) { const l = 4.3 + rnd(i + 2) * 1.6; b.add(G.rbox(l - 0.02, 0.36, 0.34, 0.035, q + 1), oak(0.85 + 0.25 * rnd(i + 5)), xf(x + l / 2, -0.06 + 0.01 * rnd(i), back - 0.17, 0, 0, 0), 'wood'); for (const e of [0.5, l - 0.5]) b.add(G.rbox(0.10, 0.385, 0.375, 0.012, 1), iron, xf(x + e, -0.055, back - 0.17), 'iron'); x += l; i++; }
  for (const [j, X] of piles.entries()) { const r = 0.30 + 0.03 * rnd(j); b.add(G.cyl(r, r * 1.03, 2.1, 20), oak(0.72 + 0.2 * rnd(j + 7)), xf(X, -1.75, back - 0.36 - r, 0.02, j, 0.015), 'wood'); b.add(new THREE.CylinderGeometry(r * 0.30, r * 1.05, 0.05, 28), raw('#6d706c', 0.9 + 0.2 * rnd(j)), xf(X, 0.365, back - 0.36 - r, 0.02, 0, 0.015), 'metal').add(new THREE.TorusGeometry(r + 0.012, 0.026, 6, [14, 24, 36][q]).rotateX(Math.PI / 2), iron, xf(X, 0.18, back - 0.36 - r), 'iron'); }
  for (const [X, Z, R, tail] of ropes) coil(b, xf(X, 0, Z), { R, r: 0.044, tail, color: '#94815f' }); const m = b.build(); m.children.forEach(o => { o.castShadow = q > 0; }); g.add(m);
  const sea = pool(1, '#12333a'); sea.geometry.dispose(); sea.geometry = new THREE.PlaneGeometry(w + 8, 26).rotateX(-Math.PI / 2); sea.position.set(0, -0.50, back - 12.4); sea.receiveShadow = true; g.add(sea); g.traverse(o => { o.raycast = () => {}; }); g.position.y = y; g.dispose = () => { for (const o of [deck, under, sea]) o.geometry.dispose(); under.material.dispose(); sea.material.dispose(); m.children.forEach(o => o.geometry.dispose()); }; return g;
}
/** the anchor of the lesson, freshly limewashed: white where nothing rubs, rust on its edges and its arms. One sees it at once on dark wood */
export const washed = geo => once('qu-anchor', () => { const g = geo.clone(), c = g.attributes.color.clone(), p = g.attributes.position, n = g.attributes.normal, w = new THREE.Color('#d8d4c8'), t = new THREE.Color(); g.setAttribute('color', c); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = noise3(x * 5, y * 5, z * 5), b = noise3(x * 17 + 3, y * 17, z * 17), k = Math.min(1, Math.max(0, 0.74 + a * 0.75 + b * 0.55 - Math.max(0, -y - 0.80) * 2.2 - (Math.abs(n.getZ(i)) < 0.45 ? 0.10 : 0))); t.fromBufferAttribute(c, i).multiplyScalar(1.25).lerp(w, k * k * (3 - 2 * k) * 0.94); c.setXYZ(i, t.r, t.g, t.b); } return g; });
/** one eye bolt alone, where a branch leaves the side of a block */
export const sideEye = () => once('qu-eye', () => { const s = eyesGeo(), p = s.attributes.position, n = s.attributes.normal, I = s.index, P = [], N = []; for (let i = 0; i < I.count; i += 3) if (p.getX(I.getX(i)) > 0) for (let k = 0; k < 3; k++) { const a = I.getX(i + k); P.push(p.getX(a), p.getY(a), p.getZ(a)); N.push(n.getX(a), n.getY(a), n.getZ(a)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; });
/** three small blocks of amber on the chain: here many blocks are left out */
export class Many extends THREE.InstancedMesh {
  constructor(n, size) { super(once('qu-bead' + fine(), () => fine() ? G.rbox(1, 1, 1, 0.16, 2) : new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshStandardMaterial({ color: '#f07c17', emissive: '#b4460a', emissiveIntensity: 0.55, roughness: 0.18 }), n * 3); this.s = size; this.n = 0; this.o = new THREE.Object3D(); this.castShadow = true; this.frustumCulled = false; this.raycast = () => {}; this.begin(); this.count = 0; }
  begin() { this.n = 0; return this; }
  /** between a and b, k 0..1 */
  put(a, b, k) { if ((this.n + 1) * 3 > this.instanceMatrix.count) return; for (let i = 0; i < 3; i++) { const o = this.o; o.position.lerpVectors(a, b, (i + 0.5) / 3); o.rotation.set(0, 0, 0.12 * (i - 1)); o.scale.setScalar(Math.max(1e-4, this.s * k)); o.updateMatrix(); this.setMatrixAt(this.n * 3 + i, o.matrix); } this.n++; }
  end() { this.count = this.n * 3; this.visible = this.count > 0; this.instanceMatrix.needsUpdate = true; }
}
