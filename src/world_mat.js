// Materials of the landscape: ground, cliffs, leaves, grass and running water. No image file: the grain of rock, turf, sand and earth is painted
// at start-up (matter.js); one small noise tile makes the tones vary over metres, so that no two places look the same.
import * as THREE from 'three';
import { press } from './core/foliage.js';
import { patch, uniforms, SKY_GLSL, HAZE_GLSL } from './core/env.js';
import { noiseTile } from './core/noise.js';
import { matter, MATTER_GLSL } from './core/matter.js';

/** the noise has been made elsewhere (see W.grain in world.js) */
let tile, grain = null; export const setGrain = d => { grain = d; };
export const noiseTex = () => { if (!tile) { tile = new THREE.DataTexture(grain || noiseTile(256), 256, 256, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; } return tile; };
/** wind shared by every leaf: x, z = direction, y = phase of the travelling gust, w = strength. boat: x, y, z, how hard it blows the grass aside */
export const W = { wind: { value: new THREE.Vector4(0.86, 0, 0.5, 1) }, boat: { value: new THREE.Vector4(0, -99, 0, 0) }, far: { value: 46 }, still: false };
export function blow(dt, t, boat, speed) {
  const w = W.wind.value, g = uniforms.uGust?.value, u = uniforms.uWind?.value, k = typeof u === 'number' ? u : u?.w ?? 1;
  if (g?.isVector4) { const l = Math.hypot(g.x, g.y) || 1; w.x = g.x / l || 0.86; w.z = g.y / l || 0.5; }
  w.y += dt * (g?.isVector4 && g.w > 0 ? 0.8 + g.w * 0.5 : 1); w.w = k * (0.75 + 0.35 * Math.sin(t * 0.13) + 0.2 * Math.sin(t * 0.37 + 1)); if (g?.isVector4) w.w = Math.max(w.w, k * 0.6 + g.w * 0.5);
  if (boat) press.value.set(boat.x, boat.y, boat.z, Math.min(1.4, 0.5 + speed / 40)); else press.value.w *= 0.96;
  if (boat) W.boat.value.set(boat.x, boat.y, boat.z, Math.min(1.4, 0.5 + speed / 40));
}
const own = () => ({ uNz: { value: noiseTex() }, uWindW: W.wind, uBoatW: W.boat, uFarW: W.far, uTimeW: uniforms.uTime, uNightW: uniforms.uNight, uSunDirW: uniforms.uSunDir, uSunColW: uniforms.uSunCol });

/** adds code to a patched built-in material without knowing what patch() itself does */
function extend(m, key, uni, { vp = '', v = '', fp = '', color = '', normal = '', light = '' }) {
  const before = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fp).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + normal).replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => key + '|' + ck.call(m); return m;
}

// ---------- ground and rocks ----------
/** the tones of PAINT are what the eye should see at noon; the grain comes from the painted matters */
export const MEADOW = 1;
const GROUND_V = 'attribute vec4 aM; varying vec4 vM; varying float vNy;';
/** the stream of fire of the volcano. at(y): the angle, in degrees round the crater, where it passes at the height y ; u: the crater (x, z) and the turn of the island, in the world, how bright */
export const FIRE = { at: y => { const k = Math.min(1, Math.max(0, (21.5 - y) / 19.1)); return 210 + 9 * k + 6 * Math.sin(y * 0.5) * Math.min(1, 4 * k); }, u: { value: new THREE.Vector4(0, 0, 0, 0) } };
const FIRELIGHT = /* glsl */`{ vec2 r_ = vWP.xz - uFire.xy; float R_ = length(r_), y_ = vWP.y, k_ = clamp((21.5 - y_)/19.1, 0.0, 1.0), t_ = uFire.z + 3.7525, a_ = atan(r_.y*cos(t_) - r_.x*sin(t_), r_.x*cos(t_) + r_.y*sin(t_)) - radians(9.0*k_ - 5.0 + 6.0*sin(y_*0.5)*min(1.0, 4.0*k_)), d_ = a_*R_, h_ = abs(d_)/1.25;
      if (R_ < 16.0 && abs(d_) < 8.0) { vec2 o_ = r_/max(R_, 0.1); vec3 l_ = normalize(vec3(o_.y*sign(d_) + o_.x*0.45, 0.10, -o_.x*sign(d_) + o_.y*0.45)); totalEmissiveRadiance += M.c*mix(0.6, 1.0, M.o)*vec3(2.3, 0.56, 0.085)*uFire.w*mix(0.42, 1.0, uNightW)*(0.90 + 0.10*sin(uTimeW*1.9 + y_*0.7))*(0.25 + 0.75*max(dot(nn, l_), 0.0))*smoothstep(26.0, 20.0, y_)*smoothstep(16.0, 9.0, R_)*smoothstep(8.0, 3.0, abs(d_))/(0.35 + h_*h_); } }`;
/** from some way off one sees the sides of the tufts, one behind the other, never a flat carpet: the look goes through a layer of grass in a few steps, and the sun casts the shade of each tuft on the next */
const TUSSOCK = detail => { const N = [4, 7, 10][detail], H = v => `(0.14 + 0.46*${v}.r + 0.24*smoothstep(0.0, 0.55, ${v}.b) + 1.05*(${v}.a - 0.5))*tall`; return /* glsl */`if (afar > 0.001) {
            const float K = 0.165; float rough = smoothstep(0.34, 0.62, n1.r*0.5 + n2.g*0.5), tall = mix(0.52, 1.0, rough)*(1.0 - 0.65*trod), c = max(-dot(sysV, sysN), 0.15), y = 1.0, h = 0.0, y0 = 1.0, h0 = 0.0; vec2 S = (sysV.xz/c + sysN.xz)*0.42, q = g, dx = Px.xz*K*0.5, dy = Py.xz*K*0.5; vec4 s = vec4(0.5);
            for (int i = 0; i < ${N}; i++) { y0 = y; h0 = h; y = 1.0 - (float(i) + 0.6)/${N}.0; q = g - S*y; s = textureGrad(uNz, q*K, dx, dy); h = ${H('s')}; if (h >= y) break; }
            float k_ = clamp((h - y)/max(h - y + y0 - h0, 1e-3), 0.0, 1.0), hit = clamp(mix(y, y0, k_), 0.0, 1.0), lit = 0.86, blade = s.a; q = g - S*hit;
            ${detail ? `vec4 s1 = textureGrad(uNz, (q + uKeyDir.xz/max(uKeyDir.y, 0.35)*0.16)*K, dx, dy), s2 = textureGrad(uNz, vec2(q.x*0.8 - q.y*0.6, q.x*0.6 + q.y*0.8)*K*3.1, dx*3.1, dy*3.1); lit = 1.0 - smoothstep(0.0, 0.40, ${H('s1')} - hit*0.94); blade = s2.a*0.6 + s2.r*0.4;` : ''}
            vec3 tc = mix(t, uGc, 0.50*smoothstep(0.40, 0.95, hit + (blade - 0.5)*0.5)*(1.0 - 0.4*rough))*(0.78 + 0.44*s.g)*mix(0.52, 1.18, smoothstep(0.05, 0.85, hit))*mix(0.70, 1.08, lit)*(0.62 + 0.76*blade); tc = mix(tc, mix(uGc*(0.54 + 0.72*blade)*(0.86 + 0.28*s.g), uPa*(0.62 + 0.55*s.a), smoothstep(0.42, 0.62, s.r*0.55 + s.a*0.45)), trod*0.62); M.c = mix(M.c, tc, afar); M.h = mix(M.h, 0.25 + 0.75*hit, afar); M.n *= 1.0 - 0.75*afar; M.o = mix(M.o, 1.0, afar); }`; };
/** detail: 2 = cliffs with two sizes of relief, 1 = one, 0 = the least that still shows stone and grass */
export function groundMat(p, detail = 1) {
  const c = h => ({ value: new THREE.Color(h) }), uni = { ...own(), ...matter, uGa: c(p.grass[0]), uGb: c(p.grass[1]), uGc: c(p.grass[2] || p.grass[0]), uRa: c(p.rock[0]), uRb: c(p.rock[1]), uSa: c(p.sand), uPa: c(p.path), uFx: { value: new THREE.Vector4(p.snow || 999, p.bed ?? 0.58, p.open ?? 0.08, p.moss ?? 0.3) }, ...(p.fire ? { uFire: FIRE.u } : {}) }, key = 'ground' + detail + (p.fire ? 'f' : '');
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: p.side || THREE.FrontSide }), { rim: 0.05, key, uni,
    pars: `${MATTER_GLSL} varying vec4 vM; varying float vNy; uniform sampler2D uNz; uniform vec3 uGa, uGb, uGc, uRa, uRb, uSa, uPa; uniform vec4 uFx; uniform float uNightW, uTimeW; /* used by those who build on this ground, see lands_mat.js */ ${p.fire ? 'uniform vec4 uFire;' : ''}`,
    surf: `
      vec3 P = vWP, Px = dFdx(P), Py = dFdy(P); vec2 g = P.xz; vec4 n1 = texture2D(uNz, g*0.0137), n2 = texture2D(uNz, vec2(g.x*0.8 - g.y*0.6, g.x*0.6 + g.y*0.8)*0.046 + n1.rg*0.10), n3 = texture2D(uNz, vec2(g.x*0.6 + g.y*0.8, g.y*0.6 - g.x*0.8)*0.19 + n1.ba*0.2);
      float soft = n2.r - 0.5, mid = n3.r - 0.5, near = 1.0 - smoothstep(40.0, 160.0, sysD);
      vec3 gN = cross(Px, Py); float gy = abs(gN.y)/max(length(gN), 1e-9), ge = clamp(length(dFdx(vM.x)*cross(Py, gN) + dFdy(vM.x)*cross(gN, Px))/max(dot(gN, gN), 1e-20), 0.35, 6.0), rim = (vM.x - 0.46)/ge + soft*1.5 + mid*1.1, torn = smoothstep(0.16, 0.36, sysN.y - gy)*smoothstep(0.70, 0.55, gy)*smoothstep(-0.45, -0.10, rim); // rim: how many metres to the edge of the turf, the same wobble whatever the size of the triangles. torn: a bank steeper than its light says: bare rock, read from the side ; steep: neither sand nor pebbles hold on a wall
      float steep = smoothstep(0.50, 0.32, gy)*smoothstep(0.02, 0.25, max(vM.y, vM.z)); torn = max(torn, steep);
      float kV = 0.46 + 1.6*rim + 0.8*smoothstep(0.66, 0.52, sysN.y) + torn, kR = max(smoothstep(0.30, 0.62, kV), steep), kS = smoothstep(0.30, 0.70, vM.y + soft*0.34 + mid*0.20)*(1.0 - 0.6*kR), kP = smoothstep(0.34, 0.66, vM.w + soft*0.26 + mid*0.22);
      Mat M = Mat(vec3(0.3), vec2(0.0), 0.95, 1.0, 0.5); float turf = (1.0 - kS)*(1.0 - kP), bump = 1.0;
      if (kR < 0.999) {
        if (kS < 0.999) { // meadow: three tones, dry on the humps, deep green in the hollows, clumps one step wide
          vec3 t = mix(uGa, uGb, smoothstep(0.24, 0.76, n1.r*0.6 + n2.g*0.4)); t = mix(t, uGc, smoothstep(0.50, 0.78, n1.g*0.6 + n2.r*0.4)*0.80); t *= (0.80 + 0.40*n3.g)*(0.88 + 0.24*n2.b); float trod = smoothstep(0.06, 0.42, vM.w + mid*0.20), afar = smoothstep(4.0, 11.0, sysD); t = mix(t, uGc*0.92, trod*0.38); /* the feet of those who leave the path */
          if (afar < 0.999) { M = matG(M_grass, g/TILE_grass, Px.xz/TILE_grass, Py.xz/TILE_grass); ${detail ? 'vec2 g2 = vec2(g.x*0.83 + g.y*0.56, g.y*0.83 - g.x*0.56)*0.61 + 0.37; Mat M2 = matG(M_grass, g2/TILE_grass, Px.xz*0.61/TILE_grass, Py.xz*0.61/TILE_grass); M = matMix(M, M2, smoothstep(0.35, 0.65, n2.b + (M2.h - M.h)*0.3));' : ''} M.c = M.c/matFar(M_grass)*t; }
          ${TUSSOCK(detail)}
        }
        if (kS > 0.001) { // from the turf to the water: a small step of earth and roots, dry sand, the line of weed left by the last tide, pebbles, wet sand
          Mat A = matG(M_sand, g/TILE_sand, Px.xz/TILE_sand, Py.xz/TILE_sand); A.c = A.c/matFar(M_sand)*uSa*(0.88 + 0.14*n2.g + 0.12*n3.r); float hy = P.y + soft*0.22 + mid*0.16;
          float sh = smoothstep(0.66, 0.30, hy)*smoothstep(-1.6, -0.2, hy)*smoothstep(0.30, 0.80, n2.r*0.45 + n3.b*0.25 + n1.b*0.25 + mid*0.3); if (sh > 0.01) { Mat B = matG(M_scree, g/(TILE_scree*0.55), Px.xz/(TILE_scree*0.55), Py.xz/(TILE_scree*0.55)); B.c = mix(B.c, A.c, 0.30)*1.12; A = matMix(A, B, matEdge(0.45, B.h*1.7, sh, 0.16)); }
          float weed = smoothstep(0.12, 0.0, abs(P.y - 0.62 - 0.55*soft - 0.30*(n1.r - 0.5)))*smoothstep(0.50, 0.72, n3.r*0.55 + n2.b*0.20 + A.h*0.40); A.c = mix(A.c, vec3(0.060, 0.050, 0.028)*(0.6 + 0.9*A.h), weed*0.7);
          M = matMix(M, A, kS > 0.999 ? 1.0 : matEdge(M.h*0.8, A.h, kS, 0.12)); float lip = smoothstep(1.12, 1.24, hy)*smoothstep(1.54, 1.38, hy)*smoothstep(0.98, 0.93, sysN.y + mid*0.05); M.c = mix(M.c, vec3(0.135, 0.090, 0.052)*(0.55 + 0.9*n3.g), lip*0.8); }
        if (vM.z > 0.02) { Mat A = matG(M_scree, g/TILE_scree, Px.xz/TILE_scree, Py.xz/TILE_scree); A.c = A.c/matFar(M_scree)*uRa*(0.80 + 0.30*n3.g); float k = clamp(vM.z*1.25 + soft*0.7 + mid*0.4 - 0.12, 0.0, 1.0); k = matEdge(M.h*0.6, A.h*1.4, k, 0.12); M = matMix(M, A, k); turf *= 1.0 - k; }
        if (kP > 0.001) { Mat A = matG(M_earth, g/TILE_earth, Px.xz/TILE_earth, Py.xz/TILE_earth); A.c = A.c/matFar(M_earth)*uPa*(0.86 + 0.28*n3.g); M = matMix(M, A, kP > 0.999 ? 1.0 : matEdge(M.h*0.9, A.h, kP, 0.14)); }
      }
      vec3 N0 = sysN, nn = normalize(N0 + vec3(M.n.x, 0.0, M.n.y)*0.95); float wet = smoothstep(0.62, 0.24, P.y + soft*0.35);
      if (kR > 0.001) { // cliffs: beds that undulate, blocks, holes, and here and there a massive wall where the beds hardly show
        vec3 ga = abs(gN)/max(length(gN), 1e-9), w = pow(abs(normalize(mix(N0, ga, torn))), vec3(6.0)); w /= w.x + w.y + w.z; float bad = smoothstep(0.50, 0.30, dot(w, ga)); if (bad > 0.0) { w = pow(normalize(mix(abs(N0), ga, bad)), vec3(6.0)); w /= w.x + w.y + w.z; } /* a face turned away from its own light would be painted askew: read it from its true side */ float y = P.y + dot(g, vec2(0.05, -0.04)) + soft*0.6; vec3 q = vec3(P.x, y, P.z)/TILE_rock, qx = Px/TILE_rock, qy = Py/TILE_rock; Mat R = Mat(vec3(0.0), vec2(0.0), 0.0, 0.0, 0.0); vec3 rn = vec3(0.0); float mass = smoothstep(0.30, 0.66, n2.b*0.6 + n1.r*0.4);
        if (w.x > 0.03) { Mat a = matG(M_rock, q.zy*0.46, qx.zy*0.46, qy.zy*0.46); a.n *= 0.80 + 0.45*mass; ${detail > 1 ? 'if (near > 0.01) { Mat b = matG(M_rock, q.zy*1.37 + 0.4, qx.zy*1.37, qy.zy*1.37); a.c *= mix(vec3(1.0), b.c/matFar(M_rock), 0.6*near); a.n += b.n*0.6*near; a.o *= mix(1.0, b.o, near); }' : ''} R.c += a.c*w.x; R.o += a.o*w.x; R.h += a.h*w.x; R.r += a.r*w.x; rn += vec3(0.0, a.n.y, a.n.x)*w.x; }
        if (w.z > 0.03) { Mat a = matG(M_rock, q.xy*0.46, qx.xy*0.46, qy.xy*0.46); a.n *= 0.80 + 0.45*mass; ${detail > 1 ? 'if (near > 0.01) { Mat b = matG(M_rock, q.xy*1.37 + 0.4, qx.xy*1.37, qy.xy*1.37); a.c *= mix(vec3(1.0), b.c/matFar(M_rock), 0.6*near); a.n += b.n*0.6*near; a.o *= mix(1.0, b.o, near); }' : ''} R.c += a.c*w.z; R.o += a.o*w.z; R.h += a.h*w.z; R.r += a.r*w.z; rn += vec3(a.n.x, a.n.y, 0.0)*w.z; }
        if (w.y > 0.03) { Mat a = matG(M_slab, g/(TILE_slab*2.2), Px.xz/(TILE_slab*2.2), Py.xz/(TILE_slab*2.2)); a.c *= matFar(M_rock)/matFar(M_slab); R.c += a.c*w.y; R.o += a.o*w.y; R.h += a.h*w.y; R.r += a.r*w.y; rn += vec3(a.n.x, 0.0, a.n.y)*w.y*1.6; }
        float s = max(w.x*step(0.03, w.x) + w.y*step(0.03, w.y) + w.z*step(0.03, w.z), 0.2); R.c /= s; R.o /= s; R.h /= s; R.r /= s; rn = normalize(N0 + rn*1.05/s);
        float band = texture2D(uNz, vec2(0.31, y*uFx.y*0.085)).r; vec3 t = mix(uRb, uRa, 0.12 + 0.88*smoothstep(0.34, 0.60, band*0.62 + n1.g*0.38)); R.c = R.c/matFar(M_rock)*t*(0.84 + 0.32*n2.g);
        // rain leaves grey tears below the ledges, algae darken the foot, moss and grass hold where water stays
        float tear = texture2D(uNz, vec2((P.x + P.z)*0.21, P.y*0.018)).g; R.c *= 1.0 - 0.34*smoothstep(0.52, 0.76, tear)*(1.0 - smoothstep(0.35, 0.8, abs(rn.y))); float tide = smoothstep(1.5, 0.45, P.y + soft*1.3 + mid*0.6); R.c *= mix(vec3(1.0), vec3(0.47, 0.47, 0.39), tide); R.r = mix(R.r, 0.60, tide*tide);
        float grow = smoothstep(0.58, 0.80, rn.y + mid*0.35 + soft*0.2)*uFx.w*1.7*smoothstep(1.4, 2.6, P.y)*smoothstep(0.38, 0.62, N0.y); if (grow > 0.01) { Mat a = matG(M_moss, g/TILE_moss, Px.xz/TILE_moss, Py.xz/TILE_moss); a.c = a.c/matFar(M_moss)*mix(uGb, uGa, n3.g)*0.62; float e = matEdge(R.h, a.h*0.6, clamp(grow, 0.0, 1.0)*0.75, 0.25); R = matMix(R, a, e); }
        R.c *= mix(vec3(0.66, 0.64, 0.57), vec3(1.0), max(smoothstep(0.0, 1.7, rim), 1.0 - smoothstep(0.62, 0.86, sysN.y))); /* a slab in the grass is grey with dust and lichen along its rim */ float soil = smoothstep(0.92, 0.60, kV + (n2.b - 0.5)*0.35)*(1.0 - kS)*smoothstep(1.4, 2.4, P.y); if (soil > 0.01) { float root = texture2D(uNz, vec2((P.x - P.z)*0.63, P.y*0.10 + soft)).b; R.c = mix(R.c, vec3(0.082, 0.061, 0.042)*(0.45 + 0.9*n3.g + 1.0*smoothstep(0.40, 0.10, root)*smoothstep(0.90, 0.60, sysN.y)), soil*0.85); R.h = mix(R.h, 0.25, soil); } // the turf hangs over a hand of dark earth and roots
        float e = kR > 0.999 ? 1.0 : matEdge(M.h*0.55, R.h, kR, 0.10); if (kR < 0.999) R.c *= 1.0 - 0.45*(1.0 - smoothstep(0.55, 1.0, e))*step(0.01, e); /* the foot of a stone sits in its own shade */ M = matMix(M, R, e); nn = normalize(mix(nn, rn, e)); turf *= 1.0 - e;
      }
      M.c = mix(M.c, vec3(0.80, 0.84, 0.90), smoothstep(uFx.x, uFx.x + 6.0, P.y + soft*5.0)*smoothstep(0.30, 0.62, nn.y + mid*0.2));
      M.c *= mix(vec3(1.0), vec3(0.56, 0.51, 0.45), wet*(1.0 - kR)); M.r = mix(M.r, 0.30, wet*0.85*(1.0 - kR));
      sysN = nn; roughnessFactor = M.r; totalEmissiveRadiance += M.c*vColor.r*mix(uAnti, uLow, 0.5 + 0.5*dot(nn.xz, uSunDir.xz)/max(length(uSunDir.xz), 0.05))*uFx.z*(1.0 - 0.6*max(nn.y, 0.0))*mix(0.25, 1.0, kR); /* the bright horizon lights the shady side of a cliff. open: how much; more for a rock with water all round */ ${p.fire ? FIRELIGHT : ''} float gz = 1.0 - clamp(abs(dot(N0, sysV)), 0.0, 1.0); diffuseColor.rgb *= M.c*mix(1.0, M.o, 0.85)*(1.0 + 0.30*turf*gz*gz);` });
  return extend(m, key, {}, { vp: GROUND_V, v: 'vM = aM; vNy = normal.y;' });
}

// ---------- leaves ----------
const WIND = `uniform vec4 uWindW, uBoatW; uniform float uTimeW, uFarW;
  float gustW(vec2 p) { float a = dot(p, uWindW.xz) * 0.055 - uWindW.y * 1.15; return 0.5 + 0.5 * sin(a + 1.7 * sin(dot(p, vec2(-uWindW.z, uWindW.x)) * 0.031 + uWindW.y * 0.21)); }`;
/** geometry needs: color, aL = (flex, inner light) */
export function leafMat() {
  if (leafMat.m) return leafMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0 });
  return leafMat.m = extend(m, 'leaf', own(), {
    vp: `attribute vec2 aL; varying float vGl; varying vec3 vTW; varying vec3 vNo; varying vec4 vOL; ${WIND}`,
    v: `{ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 o = M[3].xyz, wp = (M * vec4(transformed, 1.0)).xyz; float hgt = wp.y - o.y, gu = gustW(wp.xz), ph = dot(o.xz, vec2(0.37, 0.23));
      vec3 off = vec3(uWindW.x, 0.0, uWindW.z) * (gu * 0.9 + 0.22 * sin(uTimeW * 1.7 + ph)) * hgt * hgt * 0.0065 * uWindW.w;
      off += vec3(sin(uTimeW * 3.1 + wp.x * 1.9 + wp.y), sin(uTimeW * 2.3 + wp.z * 2.1) * 0.6, cos(uTimeW * 2.7 + wp.z * 1.7 + wp.y)) * 0.06 * (0.45 + gu * uWindW.w) ;
      off *= aL.x; transformed += (off * mat3(M)) / dot(M[0].xyz, M[0].xyz); vGl = aL.y; vTW = wp; vNo = normalize(mat3(M) * normal); vOL = vec4(position * length(M[0].xyz), aL.x); }`,
    fp: 'varying float vGl; varying vec3 vTW; varying vec3 vNo; varying vec4 vOL; uniform vec3 uSunDirW, uSunColW; uniform float uNightW; uniform sampler2D uNz; vec3 gLf;',
    // leaves are only suggested: a fine grain of light on a soft volume, gone before it can shimmer
    color: `{ vec3 q = vOL.xyz * 0.42; float lk = (1.0 - smoothstep(26.0, 80.0, distance(cameraPosition, vTW))) * smoothstep(0.05, 0.25, vOL.w); vec3 la = texture2D(uNz, q.xy + q.z * vec2(0.37, 0.61)).rga, lb = texture2D(uNz, (q.zy + q.x * vec2(0.53, 0.29)) * 2.4).rga; gLf = vec3(la.x + lb.y, lb.x + la.z, la.y + lb.z) - 1.0; diffuseColor.rgb *= 1.0 + (la.y * 0.45 + lb.x * 0.55 - 0.5) * 0.30 * lk; gLf *= lk; }`,
    normal: 'normal = normalize(mat3(viewMatrix) * normalize(vNo + gLf * 0.42 + uKeyDir * 0.24));',
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW), 0.0, 1.0), 3.0) * (1.0 - uNightW); outgoingLight += diffuseColor.rgb * uSunColW * back * 0.42 * (0.4 + 0.6 * clamp(vNo.y + 0.4, 0.0, 1.0)); outgoingLight += diffuseColor.rgb * vec3(0.15, 0.16, 0.14) * (1.0 - 0.7 * uNightW); /* light that wanders between the leaves */ outgoingLight += diffuseColor.rgb * vGl * (0.25 + 0.75 * uNightW); }`,
  });
}
/** tufts of grass: instanced, they grow out of the ground when you come near and lie down under the boat */
export function grassMat() {
  if (grassMat.m) return grassMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { rim: 0 });
  return grassMat.m = extend(m, 'grass', own(), {
    vp: `attribute vec2 aL; varying float vH; varying vec3 vTW; ${WIND}`,
    v: `{ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 o = M[3].xyz; float d = distance(cameraPosition.xz, o.xz), rnd = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453), grow = 1.0 - smoothstep(uFarW * (0.45 + 0.4 * rnd), uFarW * (0.6 + 0.4 * rnd), d); transformed *= grow;
      vec3 wp = (M * vec4(transformed, 1.0)).xyz; float k = aL.x * aL.x, gu = gustW(wp.xz); vec3 off = vec3(uWindW.x, -0.25, uWindW.z) * (0.16 + gu * 0.62) * k * uWindW.w + vec3(sin(uTimeW * 2.6 + wp.x * 0.9), 0.0, cos(uTimeW * 2.2 + wp.z * 1.1)) * 0.07 * k;
      vec2 b = wp.xz - uBoatW.xz; float bd = length(b) + 0.01, pr = uBoatW.w * (1.0 - smoothstep(1.5, 9.0, bd)) * (1.0 - smoothstep(3.0, 11.0, abs(uBoatW.y - wp.y))); off += vec3(b.x / bd, -0.55, b.y / bd) * pr * k * 0.8;
      transformed += (off * mat3(M)) / dot(M[0].xyz, M[0].xyz); vH = aL.x + aL.y * 4.0; vTW = wp; }`,
    fp: 'varying float vH; varying vec3 vTW; uniform vec3 uSunDirW, uSunColW; uniform float uNightW;',
    normal: 'normal = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));',
    light: `{ vec3 vd = normalize(vTW - cameraPosition); float back = pow(clamp(dot(vd, uSunDirW) , 0.0, 1.0), 3.0) * (1.0 - uNightW), tip = fract(vH * 0.2499) * 4.0; outgoingLight *= 0.98 + 0.16 * tip; outgoingLight += diffuseColor.rgb * uSunColW * back * tip * 0.35; }`,
  });
}

// ---------- running water: ponds, streams, falls ----------
/** aF = (along in metres, across 0..1, kind 0 pond .. 1 stream .. 2 fall, speed) */
export function flowMat() {
  if (flowMat.m) return flowMat.m;
  return flowMat.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...uniforms, ...own(), uDeepW: { value: new THREE.Color('#2f8f9f') }, uPaleW: { value: new THREE.Color('#8fe0d6') } },
    vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; varying vec3 vC; attribute vec3 color; void main(){ vF = aF; vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
${HAZE_GLSL}
      uniform sampler2D uNz; varying vec4 vF; varying vec3 vP; varying vec3 vC;
      void main(){
        vec3 V = cameraPosition - vP; float dist = length(V); V /= max(dist, 1e-4); float t = uTime * vF.w; vec4 a, b; vec3 c; float al = 1.0;
        if (vF.z > 1.5) { // a fall: long white threads
          a = texture2D(uNz, vec2(vF.y * 0.9 + vC.b, vF.x * 0.035 - t * 0.13)); b = texture2D(uNz, vec2(vF.y * 2.3, vF.x * 0.06 - t * 0.21)); float w = smoothstep(0.34, 0.72, a.r * 0.6 + b.g * 0.5); c = mix(vC * 0.75, vec3(1.0), w * 0.85) * mix(vec3(1.0), uLow * 0.5 + 0.55, 0.5); c *= 0.62 + 0.38 * (1.0 - uNight * 0.55); al = smoothstep(0.0, 0.14, vF.y + (a.g - 0.5) * 0.14) * smoothstep(1.0, 0.86, vF.y + (b.r - 0.5) * 0.14) * (0.72 + 0.28 * w) * smoothstep(2.98, 2.3, vF.z + (a.g - 0.5) * 0.5);
        } else {
          vec2 p = vF.z > 0.5 ? vec2(vF.y * 0.25, vF.x * 0.075 - t * 0.10) : vP.xz * 0.07; a = texture2D(uNz, p + vec2(uTime * 0.004, 0.0)); b = texture2D(uNz, p * 2.3 - vec2(uTime * 0.007, t * 0.05)); vec3 N = normalize(vec3((a.r - 0.5) * 0.35 + (b.g - 0.5) * 0.22, 1.0, (a.g - 0.5) * 0.35 + (b.r - 0.5) * 0.22)); float fr = 0.06 + 0.94 * pow(clamp(1.0 - dot(N, V), 0.0, 1.0), 3.6); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
          c = mix(vC * (0.55 + 0.35 * (1.0 - uNight * 0.6)) * (0.85 + 0.3 * a.r), skyBase(normalize(R)), fr * 0.85); vec3 H = normalize(V + normalize(uSunDir + vec3(0.0, 0.02, 0.0))); c += uSunCol * pow(max(dot(N, H), 0.0), 180.0) * 2.2 * (1.0 - uNight); vec3 H2 = normalize(V + uMoonDir); c += vec3(0.7, 0.8, 1.0) * pow(max(dot(N, H2), 0.0), 220.0) * 1.6 * uNight;
          float e = vF.z > 0.5 ? min(vF.y, 1.0 - vF.y) * 2.0 : 1.0 - vF.y; float foam = smoothstep(0.22 + (a.g - 0.5) * 0.35, 0.02, e) + (vF.z > 0.5 ? smoothstep(0.62, 0.78, b.r * 0.6 + a.g * 0.45) * 0.5 : 0.0); c = mix(c, vec3(1.0, 0.98, 0.95) * (0.95 - 0.45 * uNight), clamp(foam, 0.0, 1.0) * 0.6); al = 0.94;
        }
        vec4 hz = sysAir(-V, dist, cameraPosition.y); c = mix(sysMelt(c, hz.rgb, sysCalm(vP)), hz.rgb, hz.w);
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
/** molten rock */
export function lavaMat() {
  return lavaMat.m ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, ...own() }, vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; void main(){ vF = aF; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY_GLSL}
${HAZE_GLSL}
      uniform sampler2D uNz; varying vec4 vF; varying vec3 vP;
      void main(){ float t = uTime * 0.02 * vF.w; vec2 p = vF.z > 0.5 ? vec2(vF.y * 0.21, vF.x * 0.0155 - t * 0.42) : vP.xz * 0.045 + vec2(t * 0.25, -t * 0.16); vec4 a = texture2D(uNz, p), b = texture2D(uNz, p * 2.1 + a.rg * 0.13 + vec2(-t * 0.3, t * 0.2)); float crust = smoothstep(0.10, 0.42, b.b) * smoothstep(0.25, 0.65, a.r + 0.12); float e = vF.z > 0.5 ? min(vF.y, 1.0 - vF.y) * 2.0 : max(1.0 - vF.y, 0.0); vec4 g_ = vec4(0.5); if (vF.z > 0.5) { g_ = texture2D(uNz, vec2(vF.y * 0.75, vF.x * 0.14 - t * 3.8)); float m = texture2D(uNz, vec2(vF.x * 0.19, vF.y * 0.6)).g; e = (e + (m - 0.5) * 0.75 - 0.27) / 0.45; crust = smoothstep(0.42, 0.66, b.b * 0.65 + a.g * 0.35 + 0.50 * (1.0 - clamp(e, 0.0, 1.0)) + 0.0028 * vF.x) * 0.992; } /* a stream on a wall: long plates of crust that ride on it, more of them as it cools, black banks */ else crust = max(crust * 0.92, smoothstep(0.45, 0.0, e));
        vec3 c = vec3(2.6, 0.70, 0.085) * (0.85 + 0.25 * sin(uTime * 0.8 + a.g * 9.0)); if (vF.z > 0.5) c = mix(vec3(1.35, 0.17, 0.016), vec3(2.5, 0.74, 0.10), smoothstep(0.1, 1.3, e) * smoothstep(0.75, 0.30, b.b)); c = mix(c, vF.z > 0.5 ? (vec3(0.024, 0.016, 0.015) + vec3(0.9, 0.13, 0.015) * smoothstep(0.62, 0.70, g_.g) * 0.22 + skyBase(vec3(0.0, 1.0, 0.0)) * 0.035 * g_.r) * (0.20 + 1.4 * g_.r) : vec3(0.16, 0.045, 0.05) * (1.0 - 0.86 * smoothstep(1.0, 1.2, vF.y)), crust); float d = distance(cameraPosition, vP); vec3 vd = (vP - cameraPosition) / max(d, 1e-3); vec4 hz = sysAir(vd, d, cameraPosition.y); c = mix(sysMelt(c, hz.rgb, sysCalm(vP)), hz.rgb, hz.w * 0.9); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
