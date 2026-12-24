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
  const b = new Builder(); b.add(G.cyl(r * 1.12, r * 1.25, h * 0.22, 14), PAL.stoneD, xf()); b.add(G.cyl(r * 0.86, r * 0.98, h * 0.66, 14), PAL.stone, xf(0, h * 0.2, 0)); b.add(G.cyl(r * 1.08, r * 0.94, h * 0.18, 14), PAL.stoneL, xf(0, h * 0.82, 0));
  const g = b.build(), ring = mesh(G.ring(r * 0.72, r * 0.86, 40), glowMat(color, 1.8), { cast: false, receive: false, pos: [0, h + 0.015, 0] }); g.add(ring); g.userData.ring = ring; g.top = h; g.setLight = (c, k = 1.8) => ring.material.color.copy(lum(c, k)); return g;
}
/** Cut gem, the usual thing to pick up. shape: 'oct' | 'hex' | 'ico' | 'box' . Optional glyph (hash fingerprint) floating in front. */
export function crystal(color = PAL.sys, { size = 0.6, shape = 'oct', hash = null, k = 0.75 } = {}) {
  const g = new THREE.Group(), geo = shape === 'hex' ? new THREE.CylinderGeometry(0.62, 0.62, 1.1, 6) : shape === 'ico' ? new THREE.IcosahedronGeometry(0.78, 0) : shape === 'box' ? G.rbox(1.15, 1.15, 0.6, 0.14, 1) : new THREE.OctahedronGeometry(0.85, 0).scale(0.78, 1.12, 0.78);
  const m = mesh(geo, newMat(color, { rough: 0.18, metal: 0.05, emissive: color, ei: k, rim: 0.5 })); g.add(m); const h = glow(color, 3, 0.5); g.add(h); g.userData.gem = m; g.userData.halo = h; if (hash) { const f = glyphMesh(hash, 0.95, '#ffffff', 1.5); f.position.z = shape === 'box' ? 0.34 : 0.72; g.add(f); g.userData.glyph = f; } g.scale.setScalar(size);
  g.setColor = c => { m.material.color.set(c); m.material.emissive.set(c); h.material.color.set(c); }; g.setGlow = v => { m.material.emissiveIntensity = k * v; h.material.opacity = 0.5 * v; }; return g;
}
/** Stone gate with a living membrane. .mem is the membrane, .setOpen(0..1) */
export function gate(color, { w = 3.4, h = 4.4 } = {}) {
  const b = new Builder(); b.add(G.arch(w + 1.3, h + 0.7, 0.9, 0.68), PAL.stoneL, xf()); b.add(G.arch(w + 1.7, h + 0.3, 0.5, 0.5), PAL.stoneD, xf()); for (const s of [-1, 1]) { b.add(G.slab(1.1, 0.5, 1.4), PAL.stoneD, xf(s * (w / 2 + 0.3), 0, 0)); b.glow(G.oct(0.16), color, xf(s * (w / 2 + 0.31), h * 0.42, 0.52), 2.2); } b.add(G.box(0.7, 0.9, 1.05), PAL.stoneL, xf(0, h + 0.4, 0)); b.glow(G.oct(0.24), color, xf(0, h + 0.4, 0.56), 2.4);
  const g = b.build(), s = new THREE.Shape(), r = w / 2 - 0.03; s.moveTo(-r, 0.02); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0.02); s.closePath(); const geo = new THREE.ShapeGeometry(s, 16), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / w);
  const mem = new THREE.Mesh(geo, energyMat(color, new THREE.Color(color).lerp(new THREE.Color('#101238'), 0.55), { opacity: 0.8, scale: 0.9, speed: 1.3, k: 1.1 })); mem.position.z = 0.02; g.add(mem); const gl = glow(color, w * 2.6, 0.28); gl.position.set(0, h * 0.5, 0.4); g.add(gl); g.mem = mem; g.setOpen = k => { mem.material.uniforms.uO.value = 0.25 + 0.6 * k; gl.material.opacity = 0.1 + 0.4 * k; }; return g;
}
/** continuous particles; returns stop() */
export function emitter(ctx, at, color, { rate = 14, spread = 0.4, v = [0, 1.4, 0], life = 1.6, size = 0.2, k = 1.5, grav = 0 } = {}) { let acc = 0, on = true; const P = new THREE.Vector3(); const off = ctx.on(dt => { if (!on) return; acc += dt * rate; while (acc > 1) { acc--; P.copy(ctx.world(at)); P.x += (Math.random() - 0.5) * spread * 2; P.y += (Math.random() - 0.5) * spread; P.z += (Math.random() - 0.5) * spread * 2; ctx.fx.emit(P, color, { v: [v[0] + (Math.random() - 0.5) * 0.6, v[1] * (0.7 + Math.random() * 0.6), v[2] + (Math.random() - 0.5) * 0.6], life: life * (0.6 + Math.random() * 0.8), size, k, grav }); } }); return () => { on = false; off(); }; }
/** toothed wheel, axis along z */
export function gear(r = 1, teeth = 12, d = 0.4, color = '#a5764f') { const b = new Builder(); b.add(new THREE.CylinderGeometry(r, r, d, teeth * 2).rotateX(Math.PI / 2), color, xf()); b.add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, d * 1.12, teeth * 2).rotateX(Math.PI / 2), new THREE.Color(color).multiplyScalar(0.62), xf()); b.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, d * 1.5, 10).rotateX(Math.PI / 2), color, xf()); for (let i = 0; i < teeth; i++) b.add(G.box(r * 0.24, r * 0.2, d), color, new THREE.Matrix4().makeRotationZ(i / teeth * Math.PI * 2).multiply(xf(0, r * 1.05, 0))); for (let i = 0; i < 5; i++) b.add(G.box(r * 0.13, r * 0.6, d * 1.25), color, new THREE.Matrix4().makeRotationZ(i / 5 * Math.PI * 2).multiply(xf(0, r * 0.44, 0))); return b.build(); }
/** small heap of clutter to dress a plaza */
export function crates(b, x, z, seed = 1, y = 0) { const R = rng(seed); for (let i = 0; i < 4; i++) { const s = 0.7 + R() * 0.5; b.add(G.slab(s, s, s), i % 2 ? PAL.wood : '#a4704f', xf(x + (i % 2) * 1.05 - 0.4, y + (i > 2 ? 0.95 : 0), z + (i === 1 ? 0.5 : i === 2 ? -1 : 0), 0, R() * 0.8, 0)); } b.add(G.cyl(0.42, 0.42, 1, 10), '#8f5f4a', xf(x + 1.3, y, z - 0.6)); b.add(G.cyl(0.45, 0.45, 0.09, 10), PAL.dark, xf(x + 1.3, y + 0.25, z - 0.6)); b.add(G.cyl(0.45, 0.45, 0.09, 10), PAL.dark, xf(x + 1.3, y + 0.72, z - 0.6)); }
/** 12 345 / 12,345 */
export const num = (n, lang) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'fr' ? '\u202f' : ',');
