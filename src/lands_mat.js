// The matters of the small lands: rock that has a story (streaks, lichen, a dark tide, signs that fill with light), old blue ice under snow, and clear crystal.
import * as THREE from 'three';
import { patch } from './core/env.js';
import { groundMat, noiseTex } from './world_mat.js';

const C = h => new THREE.Color(h);
/** adds code to a material that patch() has already prepared */
function more(m, key, uni, { vp = '', v = '', fp = '', swap = [] }) {
  const before = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fp); for (const [a, b] of swap) f = f.replace(a, () => b); sh.fragmentShader = f;
  }; m.customProgramCacheKey = () => key + '|' + ck.call(m); return m;
}

// ---------- old rock ----------
/** nine signs, each drawn in a square from -1 to 1: how far a point is from the groove */
const SIGNS = `float sgSeg(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, q = p - a; return length(q - e*clamp(dot(q, e)/dot(e, e), 0.0, 1.0)); }
  float sgDist(vec2 p, float k){ float r = length(p), a = atan(p.y, p.x), d = 9.0;
    if (k < 0.5) d = min(min(abs(r - 0.92), abs(r - 0.56)), abs(r - 0.18));
    else if (k < 1.5) { float s = r - a*0.0477; d = max(abs(s - 0.3*floor(s/0.3 + 0.5)), r - 0.95); }
    else if (k < 2.5) { float q = mod(a, 0.7854) - 0.3927; d = min(abs(r - 0.42), max(abs(r*sin(q)), abs(r - 0.80) - 0.18)); }
    else if (k < 3.5) { for (int i = -1; i < 2; i++) d = min(d, abs(p.y - float(i)*0.46 - 0.12*sin(p.x*5.6))*0.86); d = max(d, abs(p.x) - 0.88); }
    else if (k < 4.5) d = min(abs(max(r - 0.88, 0.72 - length(p - vec2(0.40, 0.12)))), abs(length(p - vec2(0.42, 0.12)) - 0.16));
    else if (k < 5.5) { d = sgSeg(p, vec2(0.0, -0.95), vec2(0.0, 0.95)); vec2 q = vec2(abs(p.x), p.y); for (int i = 0; i < 3; i++) d = min(d, sgSeg(q, vec2(0.0, -0.5 + float(i)*0.45), vec2(0.62 - float(i)*0.14, -0.08 + float(i)*0.45))); }
    else if (k < 6.5) { d = min(sgSeg(p, vec2(-0.7, 0.62), vec2(-0.1, 0.15)), min(sgSeg(p, vec2(-0.1, 0.15), vec2(0.62, 0.48)), sgSeg(p, vec2(-0.1, 0.15), vec2(0.18, -0.72)))); d = min(d, min(min(length(p - vec2(-0.7, 0.62)), length(p - vec2(-0.1, 0.15))), min(length(p - vec2(0.62, 0.48)), length(p - vec2(0.18, -0.72)))) - 0.09); }
    else if (k < 7.5) d = min(abs(length(vec2(p.x, abs(p.y) + 0.55)) - 1.08), abs(r - 0.24));
    else { vec2 q = vec2(p.x, max(p.y - 0.1, 0.0)); float l = length(q); d = max(min(abs(l - 0.84), min(abs(l - 0.50), abs(l - 0.16))), -0.95 - p.y); }
    return d; }`;
/**
 * paint: as in PAINT (world_terrain.js), detail: 0..2. streak: colour of what the rain has carried down the walls, how much (0..1) ; lichen: how much (0..1) ; tide: height in metres of the dark foot ;
 * own: the matter sticks to the thing and moves with it (what floats) ; signs: { uL } the walls carry engraved signs (attribute aS: across, up, which sign, how much the wall faces it)
 */
export function rockMat(paint, detail, { streak = '#ffffff', wash = 0, lichen = 0, tide = 1.2, own = null, signs = null } = {}) {
  const uni = { uOldC: { value: C(streak) }, uOld: { value: new THREE.Vector4(wash, lichen, tide, 0) }, uOwn: { value: own || new THREE.Vector3() }, ...(signs || {}) }, key = `old${own ? 'o' : ''}${signs ? 's' : ''}`;
  return more(groundMat(paint, detail), key, uni, { vp: signs ? 'attribute vec4 aS; varying vec4 vS;' : '', v: signs ? 'vS = aS;' : '', fp: `uniform vec3 uOldC, uOwn; uniform vec4 uOld; ${signs ? `uniform float uL; varying vec4 vS; ${SIGNS}` : ''}`, swap: [...(own ? [['vec3 P = vWP,', 'vec3 P = vOP + uOwn,'], ['matG(M_earth, g/TILE_earth, Px.xz/TILE_earth, Py.xz/TILE_earth)', 'matG(M_earth, vec2(P.x + P.z, P.y*1.1)/TILE_earth, vec2(Px.x + Px.z, Px.y*1.1)/TILE_earth, vec2(Py.x + Py.z, Py.y*1.1)/TILE_earth)']] : []), ['sysN = nn; roughnessFactor = M.r;', `
      if (kR > 0.2) { float up_ = smoothstep(0.75, 0.30, abs(nn.y)), c_ = texture2D(uNz, vec2((P.x*0.8 + P.z*1.1)*0.17, P.y*0.011 + 0.3)).g, f_ = texture2D(uNz, vec2((P.x*1.1 - P.z*0.8)*0.62, P.y*0.03)).r;
        M.c = mix(M.c, uOldC*(0.62 + 0.55*n3.g), smoothstep(0.50, 0.70, c_ + (f_ - 0.5)*0.30)*up_*uOld.x*kR);
        if (uOld.y > 0.0) { vec2 q_ = vec2(P.x + P.z*0.73, P.y + (P.x - P.z)*0.21); vec4 a_ = texture2D(uNz, q_*0.27), b_ = texture2D(uNz, q_.yx*0.83 + 0.4); float ed = (b_.g - 0.5)*0.22; M.c = mix(M.c, vec3(0.42, 0.44, 0.33)*(0.65 + 0.7*b_.r), smoothstep(0.58, 0.64, a_.b + ed)*0.55*uOld.y); M.c = mix(M.c, vec3(0.40, 0.27, 0.095)*(0.6 + 0.8*b_.r), smoothstep(0.72, 0.77, texture2D(uNz, q_*0.71 + 0.2).r + ed*1.3)*0.50*uOld.y); }
        float t_ = smoothstep(uOld.z, uOld.z*0.35, P.y + soft*2.2 + mid*0.9); M.c *= mix(vec3(1.0), vec3(0.46, 0.47, 0.40), t_*step(1.3, uOld.z)); M.r = mix(M.r, 0.55, t_*step(1.3, uOld.z)); }
      ${signs ? `if (vS.w > 0.02) { vec2 sp = vS.xy; float in_ = smoothstep(1.35, 0.95, length(sp)); if (in_ > 0.0) { sp += (vec2(n3.r, n3.b) - 0.5)*0.07; float d = sgDist(sp, vS.z), aa = fwidth(d) + 0.012, g_ = smoothstep(0.066 + aa, 0.066 - aa, d)*smoothstep(0.05, 0.4, vS.w), w_ = 0.5 + 0.5*sin(uTimeW*2.2 - vS.z*0.698), k_ = 0.03 + 0.08*uNightW + uL*(0.12 + 0.36*w_*w_*w_);
        vec3 li = mix(vec3(0.26, 0.58, 0.98), vec3(1.0, 0.72, 0.36), w_*uL); M.c *= 1.0 - 0.62*g_; M.c *= 1.0 + 0.18*(smoothstep(0.17, 0.10, d) - g_)*vS.w; totalEmissiveRadiance += li*k_*g_*(0.45 + 0.9*smoothstep(0.07, 0.0, d)) + li*M.c*uL*w_*w_*0.9*exp(-max(d, 0.0)*5.0)*vS.w*in_; } }` : ''}
      sysN = nn; roughnessFactor = M.r; totalEmissiveRadiance += M.c*skyBase(normalize(vec3(nn.x, 0.10, nn.z)))*0.17*(1.0 - 0.6*max(nn.y, 0.0)); /* a rock alone on the water: the bright horizon lights its shady side */`]] });
}

// ---------- ice ----------
/** needs the attributes of the ground. aM.x: 0 snow, 1 ice, 2 ice that the light reaches only through the roof ; colour: 1 = old ice, less in the cracks, more than 1 = clear young ice (icicles) */
export function iceMat(detail = 1) {
  const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.04, key: 'ice' + detail, uni: { uNz: { value: noiseTex() } }, pars: `varying vec4 vM; uniform sampler2D uNz;
    vec4 tri(vec3 p, vec3 w){ return texture2D(uNz, p.zy)*w.x + texture2D(uNz, p.xz)*w.y + texture2D(uNz, p.xy)*w.z; } float rid(float v){ return 1.0 - abs(2.0*v - 1.0); }`,
  surf: `
      vec3 P = vWP, w = pow(abs(sysN), vec3(4.0)); w /= w.x + w.y + w.z; float sh = vColor.r, cave = clamp(vM.x - 1.0, 0.0, 1.0), clear = clamp((sh - 1.02)*3.0, 0.0, 1.0), near = 1.0 - smoothstep(25.0, 90.0, sysD), hy = P.y + dot(P.xz, vec2(0.10, -0.07));
      vec4 a = tri(P*0.052, w), b = tri(P*0.31 + 0.3, w); vec3 D = normalize(sysV - sysN*0.55), n = (b.rgr - 0.5)*0.07 + (a.gbr - 0.5)*0.14;
      // the body: pale where air is still in it, deep blue where the weight of a thousand winters has pressed it out; thin lines of dust, one for each summer
      float air = smoothstep(0.36, 0.66, a.r*0.6 + b.g*0.4 + (sh - 0.85)*0.5); vec3 c = mix(vec3(0.032, 0.165, 0.335), vec3(0.235, 0.465, 0.630), air); c = mix(c, vec3(0.62, 0.78, 0.84), smoothstep(0.56, 0.86, a.g*0.6 + b.r*0.4)*0.42); c = mix(vec3(0.012, 0.105, 0.250), c, smoothstep(0.42, 0.86, sh));
      float yr = texture2D(uNz, vec2(0.13 + a.b*0.010, hy*0.19)).b; c *= 1.0 - 0.26*smoothstep(0.60, 0.72, yr)*(1.0 - clear);
      ${detail ? `// under the skin, seen through it: planes of old cracks and strings of bubbles
      vec4 q1 = tri((P + D*0.45)*0.105 + 0.11, w), q2 = tri((P + D*1.5)*0.075 + 0.53, w); float cr = smoothstep(0.90, 1.0, rid(q1.r))*smoothstep(0.42, 0.60, q2.b) + 0.6*smoothstep(0.88, 1.0, rid(q2.g))*smoothstep(0.44, 0.62, q1.b); c = mix(c, vec3(0.42, 0.66, 0.78), clamp(cr, 0.0, 1.0)*0.34);
      if (near > 0.02) { vec4 q3 = tri((P + D*0.22)*vec3(1.9, 1.5, 1.9) + a.rgb*0.8, w); c = mix(c, vec3(0.70, 0.84, 0.90), smoothstep(0.70, 0.80, q3.b)*smoothstep(0.52, 0.66, a.b)*cave*0.34*near); }` : ''}
      vec3 nn = normalize(sysN + n*(1.0 - 0.5*clear)); float fr = 0.03 + 0.97*pow(1.0 - clamp(-dot(nn, sysV), 0.0, 1.0), 5.0);
      if (clear > 0.0) { vec3 rf = refract(sysV, nn, 0.76); rf.y = abs(rf.y) + 0.05; c = mix(c, vec3(0.66, 0.82, 0.88), clear*0.5); totalEmissiveRadiance += skyBase(normalize(rf))*clear*0.34; }
      // light that has gone through: from behind, and down the roof of the cave
      vec3 through = vec3(0.060, 0.275, 0.50)*uKeyCol; totalEmissiveRadiance += through*(0.030 + 0.16*pow(max(dot(sysV, uKeyDir), 0.0), 3.0) + cave*(0.045 + 0.150*smoothstep(1.0, 8.5, P.y)*(0.45 + 1.1*a.r)))*(0.35 + 0.65*air)*min(sh, 1.0);
      vec3 rr = reflect(sysV, nn); rr.y = abs(rr.y) + 0.03; totalEmissiveRadiance += skyBase(normalize(rr))*fr*(0.55 - 0.40*cave);
      // snow lies on what looks up, and hangs over the edges
      float sn = smoothstep(0.46, 0.70, sysN.y + (b.g - 0.5)*0.40 + (a.g - 0.5)*0.55 + clamp(1.0 - vM.x + vM.y*0.6, 0.0, 1.0)*0.42 + 0.16*smoothstep(3.0, 9.0, P.y)*(1.0 - cave) - clear*0.9 - cave*0.15)*smoothstep(0.20, 0.85, P.y + (a.g - 0.5)*0.9 + (b.r - 0.5)*0.35);
      vec3 sc = vec3(0.74, 0.785, 0.85)*(0.88 + 0.20*tri(P*vec3(0.16, 0.5, 0.34), w).g), comb = vec3(0.0);
      ${detail ? 'if (sn > 0.05) { vec2 wd = vec2(P.x*0.80 + P.z*0.60, P.z*0.80 - P.x*0.60); vec3 s1 = texture2D(uNz, wd*vec2(0.050, 0.21) + a.rg*0.07).rgb, s2 = texture2D(uNz, wd*vec2(0.19, 0.80) + s1.gb*0.05).rgb; comb = vec3(-0.60, 0.0, 0.80)*((s1.r - 0.5)*0.95 + (s2.g - 0.5)*0.60*near)*sn; sc *= 0.86 + 0.20*s1.g + 0.12*(s2.r - 0.3)*near; } // the wind has combed it in long low ridges' : ''}
      c = mix(c, sc, sn); totalEmissiveRadiance *= 1.0 - 0.9*sn; roughnessFactor = mix(0.34 - 0.16*clear, 0.98, sn);
      ${detail ? 'if (near > 0.3 && sn > 0.5) { vec3 g = floor(P*26.0); float s = fract(sin(dot(g, vec3(12.99, 78.23, 37.72)))*43758.5); totalEmissiveRadiance += uKeyCol*step(0.9965, s)*smoothstep(0.6, 1.0, fract(s*91.7 + dot(sysV, vec3(7.0, 5.0, 9.0))))*0.30*near; }' : ''}
      // the foot stands on dark stones
      float ft = smoothstep(0.95, 0.15, P.y + (a.g - 0.5)*3.2 + (b.r - 0.5)*0.9)*smoothstep(0.6, 1.0, vM.x)*(1.0 - cave)*(1.0 - clear); c = mix(c, vec3(0.105, 0.108, 0.105)*(0.5 + 1.1*b.r), ft); totalEmissiveRadiance *= 1.0 - 0.8*ft; roughnessFactor = mix(roughnessFactor, 0.45, ft);
      diffuseColor.rgb = c*mix(1.0, sh, 0.45*(1.0 - clear)); sysN = normalize(mix(nn, sysN, sn*0.6) + comb);` });
  return more(m, 'ice' + detail, {}, { vp: 'attribute vec4 aM; varying vec4 vM;', v: 'vM = aM;' });
}

/** clear quartz. aQ: how high on the crystal (0..1), how near the edge of its face (0..1), a number of its own */
export function gemMat() {
  if (gemMat.m) return gemMat.m; const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0, key: 'gem', uni: { uNz: { value: noiseTex() } }, pars: 'varying vec3 vQ; uniform sampler2D uNz;', surf: `
      vec3 N = sysN, tint = vColor.rgb, rf = refract(sysV, N, 0.66); if (dot(rf, rf) < 0.1) rf = sysV; float a0 = vQ.z*6.283;
      // the far faces, seen through the near one: each part of the stone shows another piece of sky
      vec3 q = vOP + rf*0.5; float cell = floor(dot(q, vec3(cos(a0), 0.35, sin(a0)))*3.1 + vQ.z*7.0), h = fract(sin(cell*17.3 + vQ.z*91.0)*437.5); vec3 back = normalize(rf + vec3(cos(h*19.0), 0.9*h - 0.2, sin(h*19.0))*0.62); float down = smoothstep(0.1, -0.5, back.y); back.y = abs(back.y) + 0.04;
      vec3 inside = skyBase(normalize(back))*mix(vec3(1.0), tint, 0.75)*mix(1.0, 0.22, down); float veil = texture2D(uNz, vec2(dot(q.xz, vec2(0.7, 0.6)), q.y*0.7)*0.55).g, milk = clamp(smoothstep(0.62, 0.05, vQ.x + (veil - 0.5)*0.7) + 0.35*smoothstep(0.62, 0.70, veil), 0.0, 1.0);
      float edge = smoothstep(0.86, 0.98, vQ.y), fr = 0.045 + 0.955*pow(1.0 - clamp(-dot(N, sysV), 0.0, 1.0), 5.0), grow = 0.5 + 0.5*sin(vOP.y*70.0 + veil*9.0); N = normalize(N + vec3(0.0, (grow - 0.5)*0.05, 0.0)); vec3 r = reflect(sysV, N); r.y = abs(r.y) + 0.03;
      diffuseColor.rgb = tint*(0.10 + 0.55*milk) + 0.22*edge; roughnessFactor = 0.06; float thru = pow(max(dot(sysV, uKeyDir), 0.0), 4.0);
      totalEmissiveRadiance += inside*(1.0 - 0.75*milk)*(0.62 - 0.35*uNight) + skyBase(normalize(r))*fr*0.9 + uKeyCol*tint*(0.030*milk + 0.10*thru + 0.05*edge) + tint*tint*uNight*(0.16 + 0.30*milk);` });
  return gemMat.m = more(m, 'gem', {}, { vp: 'attribute vec3 aQ; varying vec3 vQ;', v: 'vQ = aQ;' });
}
