// The sky: gradient, sun, moon, stars, galaxy, aurora, shooting stars, and sculpted clouds at several distances.
import * as THREE from 'three';
import { uniforms, SKY_GLSL } from './env.js';
import { rng, clamp } from './noise.js';
import { maps } from './render_bake.js';
import { current } from './quality.js';

const DOME = steps => /* glsl */`${SKY_GLSL}
    varying vec3 vD; uniform sampler2D tNoise, tMilky; uniform vec4 uShootA, uShootB; uniform float uStorm, uHot; uniform vec4 uCloudOff;
    void main(){
      vec3 d = normalize(vD), c = skyBase(d); float up = smoothstep(-0.015, 0.02, d.y);
      // sun: white heart, amber rim, a little flattened near the horizon
      vec3 ds = d - uSunDir; ds.y *= 1.0 + 0.16*smoothstep(0.12, 0.0, uSunDir.y); float sr = length(ds)/0.0405;
      if (sr < 1.1) c = mix(c, mix(vec3(1.0,0.90,0.70), uSunCol, smoothstep(0.35,1.0,sr)*0.75) * uHot * (1.0-0.55*uStorm), smoothstep(1.03, 0.94, sr) * up * (1.0-uNight));
      if (d.y > 0.0) {
        float night = smoothstep(0.42, 1.0, uNight) * (1.0-uStorm);
        if (night > 0.0) {
          // the galaxy, seamless because it is unrolled along its own equator
          const vec3 K = vec3(0.6196,0.5055,-0.6005), A = vec3(-0.6716,0.7269,-0.0811) ; vec3 ax = normalize(cross(K, A)), t2 = cross(ax, K);
          float lon = atan(dot(d,t2), dot(d,K)), lat = asin(clamp(dot(d,ax),-1.0,1.0)); vec3 g = textureLod(tMilky, vec2(lon/6.2831853 + 0.3024, lat/1.5707963 + 0.5), 0.0).rgb;
          g *= g; c += g * (0.34+0.52*dot(g,vec3(0.3333))) * night * smoothstep(0.0, 0.30, d.y) * vec3(0.86,0.90,1.30);
          // dust of stars, denser in the bright arms
          vec2 sg = vec2(lon*cos(lat)*190.0, lat*190.0), si = floor(sg); float sh = fract(sin(dot(si, vec2(127.1,311.7)))*43758.5453), s2 = fract(sh*917.3); vec2 so = fract(sg)-0.5-(vec2(s2, fract(sh*331.7))-0.5)*0.6; float gl = g.r+g.g+g.b;
          c += mix(vec3(0.72,0.84,1.0), vec3(1.0,0.86,0.70), s2) * step(0.975-0.26*min(gl,1.0), sh) * exp(-dot(so,so)*42.0) * (0.10+0.62*s2*s2+0.25*min(gl,1.0)) * night * smoothstep(0.02,0.25,d.y);
        }
        // moon: seas, craters, a soft dark side
        vec3 mr = normalize(cross(vec3(0.0,1.0,0.0), uMoonDir)), mu = cross(uMoonDir, mr); vec2 q = vec2(dot(d,mr), dot(d,mu))/0.046; float ml = length(q);
        if (ml < 1.06 && dot(d,uMoonDir) > 0.0 && uNight > 0.02) {
          vec3 n = vec3(q, sqrt(max(0.0, 1.0-ml*ml))); vec2 s = q/(0.55+0.45*n.z); float sea = smoothstep(0.44, 0.62, texture2D(tNoise, s*0.16+vec2(0.31,0.62)).r), rock = texture2D(tNoise, s*0.42+0.2).r, rim = texture2D(tNoise, s*0.24+0.7).a;
          float li = smoothstep(-0.12, 0.62, dot(n, vec3(-0.50,0.34,0.62)) + (rock-0.5)*0.22); vec3 m = mix(vec3(0.98,0.96,0.90), vec3(0.60,0.66,0.80), sea*0.72) * (0.80+0.42*rock+0.16*rim); m = m*(li*1.55) + vec3(0.05,0.07,0.13);
          c = mix(c, m, smoothstep(1.03, 0.97, ml) * smoothstep(0.02, 0.55, uNight) * (1.0-0.8*uStorm));
        }
        // high veils of ice, combed by the wind; in a storm they close into a ceiling
        vec2 cp = d.xz/(d.y+0.14) + uCloudOff.xy*0.0006; float n1 = texture2D(tNoise, vec2(cp.x*0.055+cp.y*0.030, cp.y*0.17-cp.x*0.09)).r, n2 = texture2D(tNoise, vec2(cp.x*0.16+cp.y*0.08, cp.y*0.52-cp.x*0.27)+n1*0.10).r;
        float ci = smoothstep(0.46, 0.82, n1*0.62+n2*0.46) * smoothstep(0.05, 0.26, d.y) * (1.0-smoothstep(0.60, 0.98, d.y)*0.6), sunny = pow(max(dot(d,uSunDir),0.0), 3.0);
        c = mix(c, mix(mix(uMid,uAnti,0.45)*1.06, mix(uLow,uHor,0.65)*1.12, 0.25+0.75*sunny)*(1.0-uNight*0.35), ci*(0.62-0.44*uNight)*(1.0-uStorm));
        if (uStorm > 0.004) { vec2 sp = d.xz/(d.y+0.20)*0.13 + uCloudOff.xy*0.0016; float a = texture2D(tNoise, sp).r, b = texture2D(tNoise, sp*2.7+a*0.30).g, e = texture2D(tNoise, sp*7.3-uCloudOff.xy*0.0021+b*0.12).g; float l = smoothstep(0.34,0.84,a*0.40+b*0.46+e*0.26); c = mix(c, mix(uTop*0.42+vec3(0.004,0.008,0.020), mix(uMid, uHor, 0.35)*vec3(0.74,0.88,1.08), l*l)*(0.62+0.62*smoothstep(0.55,0.0,d.y)), uStorm*smoothstep(0.0,0.16,d.y)*0.94); }
        // aurora: thin curtains, green at the foot, violet at the top
        if (uAurora > 0.001) {
          float av = 0.0, jit = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))); vec3 ac = vec3(0.0);
          for (int i=0;i<${steps};i++){ float f = (float(i)+jit)/float(${steps}); vec2 p = d.xz*((0.75+f*0.62)/(d.y*1.35+0.24)); float n = texture2D(tNoise, p*0.105+vec2(uTime*0.0011, uTime*0.0006)).r, w = texture2D(tNoise, p*0.62+vec2(uTime*0.004,n)).b;
            float r = 1.0-smoothstep(0.0, 0.055+0.035*f, abs(n-0.5+(w-0.5)*0.05)); av = mix(av, r*r*(0.35+0.95*w), 0.55); ac += av*exp(-f*2.6)*mix(vec3(0.10,1.0,0.58), mix(vec3(0.16,0.55,1.0), vec3(0.78,0.28,1.0), smoothstep(0.45,1.0,f)), smoothstep(0.05,0.55,f)); }
          c += ac * uAurora * ${(4.2 / steps).toFixed(4)} * smoothstep(0.03,0.22,d.y)*(1.0-smoothstep(0.72,0.98,d.y))*(1.0-uStorm);
        }
        if (uShootB.w > 0.0) { // a shooting star: bright head, long fading tail
          vec3 ab = uShootB.xyz-uShootA.xyz, ap = d-uShootA.xyz; float h = clamp(dot(ap,ab)/dot(ab,ab), 0.0, uShootA.w), dd = length(ap-ab*h); float tail = smoothstep(uShootA.w-0.55, uShootA.w, h);
          c += vec3(0.80,0.90,1.0)*(exp(-dd*dd*4.0e5)*2.6*tail*tail + exp(-dd*dd*3.0e4)*0.35*tail*tail*tail)*uShootB.w;
        }
      }
      if (any(isnan(c)) || any(isinf(c))) c = uMid;
      gl_FragColor = vec4(c, 0.0); // see the note about alpha in env.js
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef TONE_MAPPING
        gl_FragColor.a = 1.0; // straight to the screen
      #endif
    }`;

// ---------- clouds ----------
/** the composition: [angle in degrees, distance, height of the base, width, picture 0..7, mirrored, haze]. The sun sets near -144 degrees. */
const HERO = [[-121, 1560, 20, 1060, 0, 0, 0.30], [-171, 1500, 26, 1000, 5, 1, 0.34], [-146, 1900, 6, 1050, 3, 0, 0.52], [-101, 1750, 8, 900, 7, 0, 0.45], [-62, 1650, 12, 980, 4, 1, 0.34], [-24, 1800, 4, 1100, 1, 0, 0.42], [14, 1600, 18, 980, 5, 0, 0.34], [52, 1750, 8, 1050, 0, 1, 0.38], [92, 1650, 14, 1000, 4, 0, 0.34], [131, 1700, 10, 1120, 1, 1, 0.40], [162, 1800, 6, 900, 7, 1, 0.46],
  [-131, 900, 196, 330, 2, 0, 0.14], [-158, 1020, 214, 420, 3, 1, 0.18], [-110, 820, 238, 300, 7, 0, 0.12], [-88, 960, 186, 400, 1, 1, 0.16]];
function field(n) {
  const R = rng(23), L = [], G = 2.39996; for (const h of HERO) L.push([...h]);
  for (let i = 0; L.length < Math.max(n, HERO.length); i++) { const near = i % 3 === 2, r = near ? 380 + R() * 260 : 720 + R() * 480, small = [2, 3, 6, 7, 1]; L.push([(i * G * 57.29578 + R() * 14) % 360, r, near ? 250 + R() * 130 : 165 + R() * 130, near ? 120 + R() * 120 : 210 + R() * 210, small[(R() * 5) | 0], R() < 0.5 ? 1 : 0, near ? 0.04 : 0.10 + R() * 0.10]); }
  const keep = n < HERO.length ? L.slice(0, n) : L; keep.sort((a, b) => b[1] - a[1]); // painted from the farthest to the nearest, once for all: nothing pops
  const a = new Float32Array(keep.length * 4), b = new Float32Array(keep.length * 4); keep.forEach((c, i) => { a.set([c[0] * Math.PI / 180, c[1], c[2], c[3]], i * 4); b.set([c[4], c[5] ? -1 : 1, c[6], i * 0.37 % 1], i * 4); }); return { a, b, n: keep.length };
}
function makeClouds() {
  const geo = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0); geo.index = pl.index; geo.setAttribute('position', pl.attributes.position); geo.setAttribute('uv', pl.attributes.uv);
  const u = { ...uniforms, tCloud: maps.tCloud }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u,
    vertexShader: /* glsl */`attribute vec4 aA, aB; uniform float uTime; varying vec2 vUv, vQ; varying vec3 vP, vR, vU, vF; varying vec2 vK;
    void main(){ float a = aA.x + uTime*0.00022*(1.0 + 900.0/aA.y); vec3 c = vec3(cos(a)*aA.y, aA.z, sin(a)*aA.y), to = cameraPosition-c; vF = normalize(vec3(to.x, to.y*0.45, to.z)); vR = normalize(cross(vec3(0.0,1.0,0.0), vF)); vU = cross(vF, vR);
      vP = c + vR*position.x*aA.w*0.5*aB.y + vU*(position.y-0.13)*aA.w*0.5; vR *= aB.y; vec2 t = uv; vUv = (t*vec2(0.992,0.985)+vec2(0.004,0.0075) + vec2(mod(aB.x,4.0), floor(aB.x/4.0)))*vec2(0.25,0.5); vQ = vec2(position.x, position.y) + aB.w*7.0; vK = vec2(aB.z, aB.w);
      gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: /* glsl */`${SKY_GLSL} varying vec2 vUv, vQ; varying vec3 vP, vR, vU, vF; varying vec2 vK; uniform sampler2D tCloud, tNoise; uniform float uStorm;
    void main(){ vec4 t = texture2D(tCloud, vUv); if (t.a < 0.004) discard;
      // the outline breathes slowly
      float n = texture2D(tNoise, vQ*0.55 + vec2(uTime*0.0021, uTime*0.0012)).g; float a = smoothstep(0.015, 0.34, t.a - (1.0-t.a)*(n-0.30)*0.42);
      vec2 g = t.xy*2.0-1.0; vec3 N = normalize(vR*g.x + vU*g.y + vF*sqrt(max(0.05, 1.0-dot(g,g)))), V = normalize(vP-cameraPosition);
      float moon = smoothstep(0.45, 0.72, uNight); vec3 S = normalize(uSunDir - vec3(0.0, 0.10+0.10*uNight, 0.0)), L = normalize(mix(S, uMoonDir, moon)); float l = dot(N, L)*0.5+0.5, into = max(dot(V, L), 0.0);
      l = smoothstep(0.14, 1.0, l*(0.68+0.48*t.b) + 0.10*(t.b-0.5)); float top = N.y*0.5+0.5;
      vec3 shade = mix(mix(uAnti, uMid, 0.55), uTop, 0.30 + 0.25*uNight)*(0.80+0.34*top)*(0.74+0.36*t.b) + uLow*0.16*(1.0-top)*(1.0-uNight); shade *= 1.0 - 0.26*into*into*(1.0-moon)*(1.15-0.75*t.b); // against the sun the heart of a cloud is dark
      shade *= 0.88 + 0.12*uNight; vec3 warm = mix(shade, uLow*1.04, 0.86), hot = mix(uHor, uSunCol, 0.22)*1.42; vec3 c = mix(shade, warm, smoothstep(0.0,0.50,l)); c = mix(c, hot, smoothstep(0.34,1.0,l)*(1.0-0.55*uNight));
      c = mix(c, shade*0.95 + vec3(0.40,0.52,0.80)*(l*0.34 + top*top*0.13), moon);
      // silver lining: thin edges let the light through when it stands behind
      float thin = 1.0-smoothstep(0.04, 0.38, t.a), i4 = into*into*into*into; c += mix(uSunCol*2.1*(1.0-uNight), vec3(0.50,0.62,0.92)*0.45, moon)*thin*i4*i4*0.95 + mix(uSunCol*(1.0-uNight), vec3(0.0), moon)*i4*0.10;
      c = mix(c, shade*0.62, uStorm*0.75); vec3 back = skyBase(normalize(vec3(V.x, max(V.y,0.02), V.z))); c = mix(c, back, clamp(vK.x + smoothstep(90.0, 0.0, vP.y)*0.55, 0.0, 1.0));
      gl_FragColor = vec4(c, a*(0.97-0.30*uNight));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = -8; o.raycast = () => {}; o.userData.noPick = true;
  o.set = n => { if (o.n === n) return; o.n = n; const f = field(n); geo.setAttribute('aA', new THREE.InstancedBufferAttribute(f.a, 4)); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(f.b, 4)); geo.instanceCount = f.n; geo._maxInstanceCount = f.n; };
  return o;
}

export function makeSky() {
  const g = new THREE.Group(), q0 = current(), du = { ...uniforms, tMilky: maps.tMilky, uShootA: { value: new THREE.Vector4() }, uShootB: { value: new THREE.Vector4() }, uHot: { value: 7 } };
  // drawn last among solid things, only where nothing hides it
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: false, uniforms: du,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = p.xyww; }',
    fragmentShader: DOME(q0.aurora),
  }));
  dome.frustumCulled = false; dome.renderOrder = 10; dome.userData.noPick = true;
  g.add(dome);

  // stars: mostly faint, a few bright ones, with their true tints
  const R = rng(7), N = 4600, pos = new Float32Array(N * 3), a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = Math.pow(R(), 0.85), th = R() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(th) * r, y + 0.01, Math.sin(th) * r], i * 3);
    a.set([i < 46 ? 3.1 + R() * 1.5 : Math.pow(R(), 6) * 2.0 + 0.95, R() * 6.28, R()], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('a', new THREE.BufferAttribute(a, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...uniforms, uPR: { value: 1 } },
    vertexShader: `attribute vec3 a; varying float vA, vH, vS; uniform float uTime,uNight,uPR,uStorm; void main(){ vH=a.z; vS=a.x;
      float tw = sin(uTime*(1.1+a.z*3.4)+a.y)*sin(uTime*(0.7+a.z*1.3)+a.y*2.7); vA = smoothstep(0.22,0.95,uNight + a.x*0.045) * (0.70+0.42*tw) * smoothstep(0.015,0.22,position.y) * (1.0-uStorm);
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = vA < 0.004 ? vec4(2.0,2.0,2.0,1.0) : p.xyww; gl_PointSize = a.x*uPR*(a.x > 3.0 ? 3.1 : 1.75); }`,
    fragmentShader: `varying float vA, vH, vS; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q), s=smoothstep(0.5,0.0,d); s*=s; if (vS > 3.0) s = exp(-d*d*150.0) + 0.55*exp(-abs(q.x)*36.0-abs(q.y)*9.0) + 0.55*exp(-abs(q.y)*36.0-abs(q.x)*9.0); s *= smoothstep(0.5,0.36,d);
      vec3 c = vH < 0.62 ? mix(vec3(0.66,0.80,1.0),vec3(1.0),vH*1.6) : mix(vec3(1.0,0.93,0.80),vec3(1.0,0.70,0.46),(vH-0.62)*2.6); gl_FragColor=vec4(c*1.9, clamp(s*vA,0.0,1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  stars.frustumCulled = false; stars.renderOrder = -9; stars.userData.noPick = true;
  g.add(stars); g.userData.stars = stars;
  g.clouds = makeClouds(); g.add(g.clouds);

  // ---------- small life of the sky ----------
  const S = { t: 0, on: 0, next: 5 }, Rn = () => Math.random(); let last = -1, q = null;
  /** a shooting star; dir = where it appears (optional) */
  g.shoot = dir => { const az = Rn() * 6.283, el = 0.45 + Rn() * 0.45, A = dir ? dir.clone().normalize() : new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), s = Rn() < 0.5 ? -1 : 1, side = new THREE.Vector3(-A.z, 0, A.x).normalize(), B = A.clone().addScaledVector(side, s * (0.28 + Rn() * 0.22)); B.y -= 0.16 + Rn() * 0.12; B.normalize(); du.uShootA.value.set(A.x, A.y, A.z, 0); du.uShootB.value.set(B.x, B.y, B.z, 0); S.on = 1; S.t = 0; S.dur = 0.75 + Rn() * 0.5; };
  dome.onBeforeRender = () => {
    const t = uniforms.uTime.value; if (t === last) return; const dt = clamp(t - last, 0, 0.1); last = t;
    const c = current(); if (c !== q) { q = c; g.clouds.set(c.clouds); sg.setDrawRange(0, c.stars); du.uHot.value = c.post ? 7 : 2.6; const f = DOME(c.aurora); if (dome.material.fragmentShader !== f) { dome.material.fragmentShader = f; dome.material.needsUpdate = true; } }
    if (S.on) { S.t += dt / S.dur; du.uShootA.value.w = clamp(S.t); du.uShootB.value.w = clamp((1.15 - S.t) * 5) * clamp(S.t * 9) * clamp(uniforms.uNight.value * 1.6 - 0.4); if (S.t > 1.2) { S.on = 0; du.uShootB.value.w = 0; S.next = 5 + Rn() * 11; } }
    else if (uniforms.uNight.value > 0.6 && uniforms.uStorm.value < 0.3 && (S.next -= dt) < 0) g.shoot();
  };
  g.clouds.set(q0.clouds);
  return g;
}
