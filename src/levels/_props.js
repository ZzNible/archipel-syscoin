// Props and helpers shared by the chapters.
import { THREE, PAL, G, Builder, xf, mesh, newMat, glowMat, glow, lum, glyphMesh, rng } from '../core/kit.js';
import { uniforms, SKY_GLSL } from '../core/env.js';

// ---------- real SHA-256 (synchronous, small) ----------
const K = new Uint32Array(64), H0 = new Uint32Array(8); { let n = 2, i = 0; const fr = x => ((x - Math.floor(x)) * 4294967296) >>> 0; while (i < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (i < 8) H0[i] = fr(Math.sqrt(n)); K[i++] = fr(Math.cbrt(n)); } n++; } }
export function sha256(bytes) {
  const l = bytes.length, N = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(N); m.set(bytes); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setUint32(N - 8, Math.floor(l * 8 / 4294967296)); dv.setUint32(N - 4, (l * 8) >>> 0);
  const h = H0.slice(), w = new Uint32Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < N; o += 64) { for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4); for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rr(b, 17) ^ rr(b, 19) ^ (b >>> 10))) | 0; } let [a, b, c, d, e, f, g, q] = h; for (let i = 0; i < 64; i++) { const t1 = (q + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; q = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; } h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += q; }
  const out = new Uint8Array(32), od = new DataView(out.buffer); h.forEach((v, i) => od.setUint32(i * 4, v)); return out;
}
export const sha256d = b => sha256(sha256(b));
export const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
/** hash of a string, as hex: feed it to glyphMesh() / block({hash}) */
export const hashOf = s => hex(sha256d(new TextEncoder().encode(s)));

// ---------- animated energy surface: lava, portal membranes, magic light ----------
export function energyMat(a, b, { scale = 1, speed = 1, opacity = 1, k = 1.6, round = false, add = false, flow = [0, 1] } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uA: { value: lum(a, k) }, uB: { value: lum(b, k * 0.55) }, uO: { value: opacity } }, transparent: opacity < 1 || round || add, depthWrite: !(opacity < 1 || round || add), side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uA,uB; uniform float uO; varying vec2 vU; varying vec3 vW; ${SKY_GLSL}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vU*${(4 * scale).toFixed(2)}; vec2 fl=vec2(${flow[0].toFixed(2)},${flow[1].toFixed(2)})*uTime*${(0.35 * speed).toFixed(3)}; float n=ns(p*1.5-fl+ns(p*2.0+fl*0.7)*1.6); float v=smoothstep(0.32,0.72,n); vec3 c=mix(uB,uA,v); c+=uA*pow(v,6.0)*0.7; float o=uO*(${add ? '0.25+0.75*v' : '1.0'}); ${round ? 'float r=length(vU-0.5)*2.0; o*=1.0-smoothstep(0.82,1.0,r); c+=uA*smoothstep(0.55,0.95,r)*0.8;' : ''} gl_FragColor=vec4(c,o); #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace('gl_FragColor=vec4(c,o); #include', 'gl_FragColor=vec4(c,o);\n#include'),
  });
}

/** Stone plinth with a light ring. .setLight(hex, k) */
export function pedestal(r = 1, h = 0.8, color = PAL.sys) {
  const b = new Builder(), k = Math.min(1, r / 0.9), n = 28; // foot, moulding, waisted drum with carved ribs, brass collar, worn top
  b.add(G.cyl(r * 1.2, r * 1.25, h * 0.14, n), PAL.stoneD, xf(), 'stone'); b.add(G.cyl(r * 1.02, r * 1.16, h * 0.1, n), PAL.stone, xf(0, h * 0.13, 0), 'stone');
  b.add(new THREE.LatheGeometry([[0.98, 0.2], [0.88, 0.32], [0.84, 0.5], [0.87, 0.66], [0.97, 0.78]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), n), PAL.stone, null, 'stone');
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.add(G.box(r * 0.16, h * 0.46, r * 0.1), PAL.stoneL, xf(Math.sin(a) * r * 0.87, h * 0.49, Math.cos(a) * r * 0.87, 0, a), 'stone'); }
  b.add(G.tor(r * 0.985, 0.035 * k + 0.012, 6, 32).rotateX(Math.PI / 2), '#d39a4e', xf(0, h * 0.79, 0), 'brass'); b.add(G.cyl(r * 1.08, r * 1.0, h * 0.18, n), PAL.stoneL, xf(0, h * 0.82, 0), 'floor');
  const g = b.build(), ring = mesh(G.ring(r * 0.72, r * 0.86, 48), glowMat(color, 1.8), { cast: false, receive: false, pos: [0, h + 0.015, 0] }); g.add(ring); g.userData.ring = ring; g.top = h; g.setLight = (c, k = 1.8) => ring.material.color.copy(lum(c, k)); return g;
}
// ---------- cut stones ----------
const gems = {};
/** crown, girdle and pavilion: the facets of a real cut, within the size of the plain shapes used before */
const gemGeo = shape => gems[shape] ||= (() => {
  const lathe = (p, n, sx = 1) => { const g = new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n).toNonIndexed(); g.scale(sx, 1, sx); g.computeVertexNormals(); return g; };
  if (shape === 'hex') return lathe([[0, 0.55], [0.4, 0.55], [0.62, 0.36], [0.62, -0.36], [0.4, -0.55], [0, -0.55]], 6);
  if (shape === 'ico') return lathe([[0, 0.72], [0.36, 0.7], [0.66, 0.34], [0.76, 0.06], [0.76, -0.06], [0.5, -0.46], [0, -0.78]], 9);
  if (shape === 'box') return G.rbox(1.15, 1.15, 0.6, 0.14, 2);
  return lathe([[0, 0.952], [0.3, 0.62], [0.58, 0.16], [0.655, 0.03], [0.655, -0.03], [0.36, -0.48], [0, -0.952]], 8);
})();
/** the light bends twice inside the stone and picks the sky on its way out */
function cut(m) {
  const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f?.call(m, sh, r); if (!sh.fragmentShader.includes('vec3 skyBase')) return;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp;').replace('#include <opaque_fragment>', /* glsl */`{
      vec3 gn = inverseTransformDirection(normal, viewMatrix), gv = normalize(vWP - cameraPosition), acc = vec3(0.0); float ndv = clamp(-dot(gv, gn), 0.0, 1.0);
      for (int i = 0; i < 3; i++) { vec3 r = refract(gv, gn, 0.62 + 0.04 * float(i)); if (!(dot(r, r) > 0.01)) r = gv; float ca = atan(vGp.z, vGp.x + 1e-4) * 1.2732 + float(i) * 0.02, sl = floor(ca + r.x * 1.7) * 0.7854; vec3 fn = normalize(vec3(cos(sl), vGp.y > r.y * 0.4 ? 0.65 : -0.75, sin(sl))), q = reflect(r, fn); float s = 0.5 + 0.5 * sin(dot(q, vec3(4.1, 6.3, 3.7)) * 1.6 + vGp.y * 2.0); acc[i] = s; }
      float fz = pow(1.0 - ndv, 3.0); vec3 base = diffuseColor.rgb, lamp = emissive;
      float pale = smoothstep(0.35, 0.85, min(base.r, min(base.g, base.b))); vec3 deep = base * exp((base - 1.0) * 1.1) * mix(1.0, 0.62, pale); lamp *= mix(1.0, 0.42, pale);
      vec3 c = outgoingLight * 0.36 + (deep * 0.5 + lamp * 0.7) * (0.16 + 1.25 * acc * acc) + lamp * exp(-dot(vGp, vGp) * 3.0) * 0.4; c += skyBase(normalize(reflect(gv, gn) * vec3(1.0, 1.0, 1.0) + vec3(0.0, 0.25, 0.0))) * (0.05 + 0.65 * fz);
      outgoingLight = min(c, vec3(5.0)); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|cut'; return m;
}
/** Cut gem, the usual thing to pick up. shape: 'oct' | 'hex' | 'ico' | 'box' . Optional glyph (hash fingerprint) floating in front. */
export function crystal(color = PAL.sys, { size = 0.6, shape = 'oct', hash = null, k = 0.75 } = {}) {
  const g = new THREE.Group(), m = new THREE.Mesh(gemGeo(shape), cut(newMat(color, { rough: 0.18, metal: 0.05, emissive: color, ei: k, rim: 0.3, flat: shape !== 'box', kind: 'plain' }))); m.castShadow = true; g.add(m); const h = glow(color, 2.6, 0.32); g.add(h); g.userData.gem = m; g.userData.halo = h;
  if (hash) { const f = glyphMesh(hash, 0.95, '#ffffff', 1.5); f.position.z = shape === 'box' ? 0.34 : 0.72; g.add(f); g.userData.glyph = f; } g.scale.setScalar(size);
  g.setColor = c => { m.material.color.set(c); m.material.emissive.set(c); h.material.color.set(c); }; g.setGlow = v => { m.material.emissiveIntensity = k * v; h.material.opacity = 0.32 * v; }; return g;
}
/** Stone gate with a living membrane. .mem is the membrane, .setOpen(0..1) */
export function gate(color, { w = 3.4, h = 4.4 } = {}) {
  const b = new Builder(), r = w / 2, spring = h - r, R1 = r + 0.62, n = 11, tint = i => new THREE.Color(PAL.stoneL).lerp(new THREE.Color(PAL.stone), (i * 0.618) % 1 * 0.5);
  for (const s of [-1, 1]) { // two pillars on moulded feet, a lamp on each
    b.add(G.slab(1.2, 0.3, 1.5), PAL.stoneD, xf(s * (r + 0.31), 0, 0), 'stone'); b.add(G.slab(1.0, 0.24, 1.28), PAL.stone, xf(s * (r + 0.31), 0.3, 0), 'stone'); b.add(G.slab(0.64, spring - 0.72, 0.9), PAL.stoneL, xf(s * (r + 0.31), 0.5, 0), 'stone'); b.add(G.slab(0.4, spring - 0.8, 0.5), PAL.stoneD, xf(s * (r + 0.72), 0.3, 0), 'stone');
    b.add(G.slab(0.86, 0.13, 1.12), '#cf9a55', xf(s * (r + 0.31), spring - 0.26, 0), 'brass'); b.add(G.slab(0.96, 0.17, 1.2), PAL.stoneL, xf(s * (r + 0.31), spring - 0.14, 0), 'stone');
    b.add(G.box(0.36, 0.5, 0.09), PAL.stoneD, xf(s * (r + 0.31), h * 0.42, 0.45), 'stone'); b.glow(G.oct(0.16), color, xf(s * (r + 0.31), h * 0.42, 0.52), 2.2);
  }
  for (let i = 0; i < n; i++) { // voussoirs, the keystone stands out
    const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, key = i === (n - 1) / 2, o = key ? 0.26 : (i % 2) * 0.05, s = new THREE.Shape(), g0 = 0.012, P = (rr, a) => [Math.cos(a) * rr, Math.sin(a) * rr]; const c = [P(r, a0 + g0), P(R1 + o, a0 + g0), P(R1 + o, (a0 + a1) / 2), P(R1 + o, a1 - g0), P(r, a1 - g0), P(r, (a0 + a1) / 2)]; c.forEach((q, k) => (k ? s.lineTo(...q) : s.moveTo(...q))); s.closePath();
    const d = key ? 1.1 : 0.88 + (i % 2) * 0.06; b.add(new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.04, bevelOffset: -0.035, bevelSegments: 1 }).translate(0, spring, -d / 2 + 0.04), key ? '#cbc0dc' : tint(i), null, 'plain');
  }
  b.add(new THREE.TorusGeometry(R1 + 0.1, 0.075, 6, 26, Math.PI), '#cf9a55', xf(0, spring, 0), 'brass'); b.add(G.box(0.62, 0.16, 1.2), '#cf9a55', xf(0, h + 0.94, 0), 'brass'); b.glow(G.oct(0.24), color, xf(0, h + 0.4, 0.62), 2.4); b.add(G.slab(w + 0.2, 0.09, 1.2), PAL.stoneD, xf(0, -0.02, 0), 'floor');
  const g = b.build(), s = new THREE.Shape(), q = w / 2 - 0.03; s.moveTo(-q, 0.02); s.lineTo(-q, h - q); s.absarc(0, h - q, q, Math.PI, 0, true); s.lineTo(q, 0.02); s.closePath(); const geo = new THREE.ShapeGeometry(s, 16), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / w);
  const mem = new THREE.Mesh(geo, energyMat(color, new THREE.Color(color).lerp(new THREE.Color('#101238'), 0.55), { opacity: 0.8, scale: 0.9, speed: 1.3, k: 1.1 })); mem.position.z = 0.02; g.add(mem); const gl = glow(color, w * 2.6, 0.28); gl.position.set(0, h * 0.5, 0.4); g.add(gl); g.mem = mem; g.setOpen = k => { mem.material.uniforms.uO.value = 0.25 + 0.6 * k; gl.material.opacity = 0.1 + 0.4 * k; }; return g;
}
/** continuous particles; returns stop() */
export function emitter(ctx, at, color, { rate = 14, spread = 0.4, v = [0, 1.4, 0], life = 1.6, size = 0.2, k = 1.5, grav = 0 } = {}) { let acc = 0, on = true; const P = new THREE.Vector3(); const off = ctx.on(dt => { if (!on) return; acc += dt * rate; while (acc > 1) { acc--; P.copy(ctx.world(at)); P.x += (Math.random() - 0.5) * spread * 2; P.y += (Math.random() - 0.5) * spread; P.z += (Math.random() - 0.5) * spread * 2; ctx.fx.emit(P, color, { v: [v[0] + (Math.random() - 0.5) * 0.6, v[1] * (0.7 + Math.random() * 0.6), v[2] + (Math.random() - 0.5) * 0.6], life: life * (0.6 + Math.random() * 0.8), size, k, grav }); } }); return () => { on = false; off(); }; }
/** toothed wheel, axis along z */
export function gear(r = 1, teeth = 12, d = 0.4, color = '#a5764f') {
  const b = new Builder(), dark = new THREE.Color(color).multiplyScalar(0.55), lite = new THREE.Color(color).lerp(new THREE.Color('#ffd9a0'), 0.25), at = (a, m) => new THREE.Matrix4().makeRotationZ(a).multiply(m), rim = new THREE.Shape(), big = r > 0.7, N = teeth * 2;
  rim.absarc(0, 0, r, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.74, 0, Math.PI * 2, true); rim.holes.push(hole); b.add(new THREE.ExtrudeGeometry(rim, { depth: d * 0.86, bevelEnabled: true, bevelSize: d * 0.07, bevelThickness: d * 0.07, bevelOffset: -d * 0.07, bevelSegments: 1, curveSegments: N }).translate(0, 0, -d * 0.43), color, null, 'brass');
  b.add(new THREE.CylinderGeometry(r * 0.76, r * 0.76, d * 0.34, N).rotateX(Math.PI / 2), dark, null, 'iron');
  const t = new THREE.Shape(), a = r * 0.15, c = r * 0.095, y0 = r * 0.93, y1 = r * 1.15; t.moveTo(-a, y0); t.lineTo(-c, y1); t.lineTo(c, y1); t.lineTo(a, y0); t.closePath(); const tooth = new THREE.ExtrudeGeometry(t, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); for (let i = 0; i < teeth; i++) b.add(tooth, i % 2 ? color : lite, at(i / teeth * Math.PI * 2, xf()), 'brass');
  for (let i = 0; i < 5; i++) { const A = i / 5 * Math.PI * 2, s = new THREE.Shape(); s.moveTo(-r * 0.1, r * 0.2); s.lineTo(-r * 0.06, r * 0.76); s.lineTo(r * 0.06, r * 0.76); s.lineTo(r * 0.1, r * 0.2); s.closePath(); b.add(new THREE.ExtrudeGeometry(s, { depth: d * 0.72, bevelEnabled: false }).translate(0, 0, -d * 0.36), color, at(A, xf()), 'brass'); if (big) for (const z of [-1, 1]) b.add(G.sph(r * 0.035, 7, 5), lite, at(A + Math.PI / 5, xf(0, r * 0.87, z * d * 0.47)), 'brass'); }
  b.add(new THREE.CylinderGeometry(r * 0.27, r * 0.27, d * 1.1, 18).rotateX(Math.PI / 2), lite, null, 'brass'); b.add(new THREE.CylinderGeometry(r * 0.15, r * 0.17, d * 1.5, 14).rotateX(Math.PI / 2), dark, null, 'iron'); b.add(new THREE.CylinderGeometry(r * 0.07, r * 0.07, d * 1.62, 6).rotateX(Math.PI / 2), lite, null, 'brass'); return b.build();
}
/** wooden crate: planks between a frame, iron corners */
export function crate(b, s, m = null, c = PAL.wood) {
  const at = q => (m ? m.clone().multiply(q) : q), f = new THREE.Color(c).multiplyScalar(0.74), t = s * 0.13, h = s / 2; b.add(G.slab(s * 0.93, s * 0.93, s * 0.93), c, at(xf(0, s * 0.035, 0)), 'wood');
  for (const i of [-1, 1]) for (const j of [-1, 1]) { b.add(G.box(t, s, t), f, at(xf(i * (h - t / 2), h, j * (h - t / 2))), 'wood'); for (const y of [t / 2, s - t / 2]) { b.add(G.box(s - 2 * t, t, t), f, at(xf(0, y, i * (h - t / 2))), 'wood'); if (j > 0) b.add(G.box(t, t, s - 2 * t), f, at(xf(i * (h - t / 2), y, 0)), 'wood'); } }
  for (const i of [-1, 1]) { b.add(G.box(t * 0.85, s * 1.08, t * 0.5), f, at(xf(0, h, i * (h - t * 0.35), 0, 0, i * 0.78)), 'wood'); b.add(G.box(t * 0.5, s * 1.08, t * 0.85), f, at(xf(i * (h - t * 0.35), h, 0, i * 0.78)), 'wood'); }
  return b;
}
/** barrel with staves and iron hoops */
export function barrel(b, r = 0.42, h = 1, m = null, c = '#8f5f4a') {
  const at = q => (m ? m.clone().multiply(q) : q), n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; b.add(new THREE.CylinderGeometry(r * 1.02, r * 0.84, h / 2, 2, 1, true, -Math.PI / n, Math.PI * 2 / n - 0.03).translate(0, h * 0.25, 0), c, at(xf(0, 0, 0, 0, a)), 'wood'); b.add(new THREE.CylinderGeometry(r * 0.84, r * 1.02, h / 2, 2, 1, true, -Math.PI / n, Math.PI * 2 / n - 0.03).translate(0, h * 0.75, 0), c, at(xf(0, 0, 0, 0, a)), 'wood'); }
  b.add(new THREE.CylinderGeometry(r * 0.78, r * 0.78, h * 0.94, 16).translate(0, h * 0.49, 0), new THREE.Color(c).multiplyScalar(0.7), at(xf()), 'wood'); for (const y of [0.1, 0.3, 0.7, 0.9]) { const q = r * (0.86 + 0.19 * (1 - Math.abs(y - 0.5) * 2)); b.add(new THREE.CylinderGeometry(q, q, h * 0.06, 18, 1, true), PAL.dark, at(xf(0, y * h, 0)), 'iron'); } return b;
}
/** small heap of clutter to dress a plaza */
export function crates(b, x, z, seed = 1, y = 0) {
  const R = rng(seed); for (let i = 0; i < 4; i++) { const s = 0.7 + R() * 0.5; crate(b, s, xf(x + (i % 2) * 1.05 - 0.4, y + (i > 2 ? 0.95 : 0), z + (i === 1 ? 0.5 : i === 2 ? -1 : 0), 0, R() * 0.8, 0), i % 2 ? PAL.wood : '#a4704f'); }
  barrel(b, 0.42, 1, xf(x + 1.3, y, z - 0.6)); // a sack and a coil of rope left on the ground
  b.add(new THREE.SphereGeometry(0.3, 12, 8).scale(1, 0.8, 0.85), '#cdb489', xf(x + 0.95, y + 0.2, z + 0.95, 0, seed), 'cloth'); b.add(G.cyl(0.07, 0.13, 0.12, 8), '#cdb489', xf(x + 0.95, y + 0.4, z + 0.95, 0.2), 'cloth'); for (let i = 0; i < 3; i++) b.add(G.tor(0.24 - i * 0.02, 0.04, 6, 18).rotateX(Math.PI / 2), '#c9a273', xf(x - 1.1, y + 0.05 + i * 0.065, z + 0.55, 0, i), 'rope');
}
/** 12 345 / 12,345 */
export const num = (n, lang) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'fr' ? '\u202f' : ',');
