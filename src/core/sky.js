// The sky: a clear gradient, veils of ice combed by the wind, fair-weather clouds that melt into the haze of the horizon and step back during a lesson; at night
// the stars, the galaxy with its dark lanes, the moon with its real face, aurora, a shooting star now and then. Clouds are painted once (render_bake.js) and lit here.
import * as THREE from 'three';
import { uniforms, SKY_GLSL } from './env.js';
import { rng, clamp } from './noise.js';
import { maps } from './render_bake.js';
import { current } from './quality.js';

const DOME = steps => /* glsl */`${SKY_GLSL}
    varying vec3 vD; uniform sampler2D tNoise, tMilky, tHeap, tFine, tMoon; uniform vec4 uShootA, uShootB; uniform float uStorm, uHot; uniform vec4 uCloudOff, uCalm;
    /** the painted clouds in the direction d; q = how much they step back, px = size of a point of the picture in radians. Colour, cover */
    vec4 heaps(vec3 d, vec3 back, float q, float px){
      float v = sqrt(d.y/0.94), lon = atan(d.z, d.x)/6.2831853 + 0.5 + 0.036*sin(uTime*0.0018); vec2 S = vec2(textureSize(tHeap, 0)), u = vec2(lon, v);
      float lod = clamp(log2(px*S.x*0.1592/max(sqrt(1.0-d.y*d.y), 0.2)) - 0.3, 0.0, 6.0); vec4 t = textureLod(tHeap, u, max(lod, 2.6*q));
      if (t.a < 0.02 && q < 0.01 || t.a < 0.004) return vec4(0.0);
      ${/* the edge is torn finer than the painting, and breathes */ ''}float k = 0.0; if (q < 0.99 && t.a > 0.02) k = (textureLod(tNoise, vec2(lon*26.0, v*7.0) + vec2(uTime*0.0016, uTime*0.0009), 0.0).g*0.62 + textureLod(tNoise, vec2(lon*71.0, v*19.0) - vec2(uTime*0.0021, 0.0), 0.0).g*0.38 - 0.36)*(1.0-q); float a = smoothstep(0.10, 0.92, t.a + k*1.35*(1.0-t.a*0.75)*smoothstep(0.02,0.30,t.a));
      float el = uSunDir.y, day = smoothstep(-0.10, 0.03, el)*(1.0-uNight*0.75), moon = smoothstep(0.55, 0.95, uNight), hi = smoothstep(0.10, 0.40, el), s = mix(t.g, t.r, hi), into = max(dot(d, uSunDir), 0.0), m = max(dot(d, uMoonDir), 0.0); s *= 1.0 + (k-0.02)*0.55;
      vec3 sky = mix(uMid, uTop, 0.25), grey = vec3(dot(sky, vec3(0.2126,0.7152,0.0722))), shade = mix(grey, sky, 0.55)*(0.62 + 0.72*t.b) + uLow*(0.14*(1.0-0.8*uNight)); // the base sees the sea, the top the sky
      vec3 lit = mix(uSunCol*uSunCol*1.15, vec3(1.0,0.965,0.91), hi*0.85); vec3 c = shade + lit*s*s*day*(0.86 + 0.5*into*into*into);
      c += lit*day*pow(into, 14.0)*(1.0-t.a)*1.5; // thin edges let the light through
      c = mix(c, shade*0.80 + vec3(0.46,0.58,0.78)*(t.r*t.r*(0.34 + 0.5*m*m*m) + pow(m, 24.0)*(1.0-t.a)*0.5), moon);
      float air = exp(-0.052/max(d.y, 0.004)); c = mix(back, c, air*(0.94 - 0.10*uNight)); c = mix(c, max(c, back*0.97), (1.0-moon)*mix(mix(0.35, 0.75, hi), 1.0, q)); // hardly darker than the sky behind: no smudge
      return vec4(c, a*(1.0-0.62*q)*(1.0-uStorm)*smoothstep(0.034, 0.085, d.y)); }
    void main(){
      vec3 d = normalize(vD), c = skyBase(d); float px = length(fwidth(d))*0.6, calm = smoothstep(0.0, 0.30, uCalm.w); float up = smoothstep(-0.015, 0.02, d.y);
      // sun: white heart, amber rim, a little flattened near the horizon
      vec3 ds = d - uSunDir; ds.y *= 1.0 + 0.16*smoothstep(0.12, 0.0, uSunDir.y); float sr = length(ds)/0.0405;
      if (sr < 1.1 && uHot > 0.0) c = mix(c, mix(vec3(1.0,0.90,0.70), uSunCol, smoothstep(0.35,1.0,sr)*0.75) * uHot * (1.0-0.55*uStorm), smoothstep(1.03, 0.94, sr) * up * (1.0-uNight));
      if (d.y > 0.0) {
        float night = smoothstep(0.42, 1.0, uNight) * (1.0-uStorm);
        if (night > 0.0) {
          // the galaxy, seamless because it is unrolled along its own equator
          const vec3 K = vec3(0.6196,0.5055,-0.6005), A = vec3(-0.6716,0.7269,-0.0811) ; vec3 ax = normalize(cross(K, A)), t2 = cross(ax, K);
          float lon = atan(dot(d,t2), dot(d,K)), lat = asin(clamp(dot(d,ax),-1.0,1.0)); vec3 g = textureLod(tMilky, vec2(lon/6.2831853 + 0.3024, lat/1.0367 + 0.5), 0.0).rgb;
          g *= g; c += g * (0.11+0.19*dot(g,vec3(0.3333))) * night * smoothstep(0.03, 0.40, d.y) * vec3(0.84,0.95,1.16);
          // dust of stars, denser in the bright arms: row after row, each one as long as its circle, so that every grain stays round. It comes out last, when the sky is really dark
          float row = floor(lat*190.0); vec2 sg = vec2(lon*cos((row + 0.5)/190.0)*190.0, lat*190.0), si = floor(sg); float sh = fract(sin(dot(si, vec2(127.1,311.7)))*43758.5453), s2 = fract(sh*917.3); vec2 so = fract(sg)-0.5-(vec2(s2, fract(sh*331.7))-0.5)*0.6; float gl = g.r+g.g+g.b;
          c += mix(vec3(0.80,0.90,1.0), vec3(1.0,0.95,0.88), s2) * step(0.982-0.16*min(gl,1.0), sh) * exp(-dot(so,so)*42.0) * (0.05+0.34*s2*s2+0.12*min(gl,1.0)) * night*night*night * smoothstep(0.02,0.25,d.y);
        }
        // the moon: its real face, a soft edge of shade on one side
        vec3 mr = normalize(cross(vec3(0.0,1.0,0.0), uMoonDir)), mu = cross(uMoonDir, mr); vec2 q = vec2(-dot(d,mr), dot(d,mu))/0.046; float ml = length(q);
        if (ml < 1.06 && dot(d,uMoonDir) > 0.0 && uNight > 0.02) {
          vec3 n = vec3(q, sqrt(max(0.0, 1.0-ml*ml))); vec2 f = mat2(0.940,0.342,-0.342,0.940)*q; float al = textureLod(tMoon, f*0.5+0.5, max(log2(px*128.0/0.046), 0.0)).r;
          float li = smoothstep(-0.10, 0.55, dot(n, vec3(0.62,0.22,0.50)) + (al-0.6)*0.10); vec3 m = mix(vec3(0.58,0.63,0.74), vec3(1.0,0.975,0.92), al)*al*al*(0.86+0.14*n.z)*li*2.5 + vec3(0.035,0.05,0.09)*al;
          c = mix(c, m, smoothstep(1.02, 0.975, ml) * smoothstep(0.02, 0.55, uNight) * (1.0-0.8*uStorm));
        }
        // high veils of ice, combed by the wind; in a storm they close into a ceiling
        vec2 cp = d.xz/(d.y+0.10) + uCloudOff.xy*0.0006; float ci = texture2D(tFine, mat2(0.92,0.39,-0.39,0.92)*cp*vec2(0.105,0.150) + 0.21).r; ci *= smoothstep(0.04, 0.24, d.y)*(1.0-0.5*smoothstep(0.55, 0.95, d.y)); float sunny = pow(max(dot(d,uSunDir),0.0), 3.0);
        c = mix(c, mix(mix(uMid,vec3(1.0),0.62*(1.0-uNight)), mix(uSunCol,vec3(1.0),0.45), 0.25+0.75*sunny)*(1.0-uNight*0.45), ci*(0.46-0.34*uNight)*(1.0-uStorm)*(1.0-0.45*calm));
        vec4 hp = heaps(d, c, calm, px); c = mix(c, hp.rgb, hp.a);
        if (uStorm > 0.004) { vec2 sp = d.xz/(d.y+0.20)*0.13 + uCloudOff.xy*0.0016; float a = texture2D(tNoise, sp).r, b = texture2D(tNoise, sp*2.7+a*0.30).g, e = texture2D(tNoise, sp*7.3-uCloudOff.xy*0.0021+b*0.12).g; float l = smoothstep(0.34,0.84,a*0.40+b*0.46+e*0.26); c = mix(c, mix(uTop*0.42+vec3(0.004,0.008,0.020), mix(uMid, uHor, 0.35)*vec3(0.74,0.88,1.08), l*l)*(0.62+0.62*smoothstep(0.55,0.0,d.y)), uStorm*smoothstep(0.0,0.16,d.y)*0.94); }
        // aurora: thin curtains, mint at the foot, blue at the top
        if (uAurora > 0.001) {
          float av = 0.0, jit = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))); vec3 ac = vec3(0.0);
          for (int i=0;i<${steps};i++){ float f = (float(i)+jit)/float(${steps}); vec2 p = d.xz*((0.75+f*0.62)/(d.y*1.35+0.24)); float n = texture2D(tNoise, p*0.105+vec2(uTime*0.0011, uTime*0.0006)).r, w = texture2D(tNoise, p*0.62+vec2(uTime*0.004,n)).b;
            float r = 1.0-smoothstep(0.0, 0.055+0.035*f, abs(n-0.5+(w-0.5)*0.05)); av = mix(av, r*r*(0.35+0.95*w), 0.55); ac += av*exp(-f*2.6)*mix(vec3(0.22,0.95,0.68), vec3(0.22,0.58,1.0), smoothstep(0.05,0.75,f)); }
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

export function makeSky() {
  const g = new THREE.Group(), q0 = current(), du = { ...uniforms, tMilky: maps.tMilky, tHeap: maps.tHeap, tFine: maps.tFine, tMoon: maps.tMoon, uShootA: { value: new THREE.Vector4() }, uShootB: { value: new THREE.Vector4() }, uHot: { value: 7 } };
  // drawn last among solid things, only where nothing hides it
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: false, uniforms: du,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = p.xyww; }',
    fragmentShader: DOME(q0.aurora),
  }));
  dome.frustumCulled = false; dome.renderOrder = 10; dome.userData.noPick = true;
  g.add(dome);

  // stars: mostly faint, a few bright ones, with their true tints. A part of them gathers along the galaxy
  const R = rng(7), N = 2400, pos = new Float32Array(N * 3), a = new Float32Array(N * 3), ax = new THREE.Vector3(0.6196, 0.5055, -0.6005).cross(new THREE.Vector3(-0.6716, 0.7269, -0.0811)).normalize(), p = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const y = Math.pow(R(), 0.85), th = R() * Math.PI * 2, r = Math.sqrt(1 - y * y); p.set(Math.cos(th) * r, y, Math.sin(th) * r);
    if (i > 60 && i % 5 < 2) { p.addScaledVector(ax, -p.dot(ax) * (0.55 + 0.4 * R())).normalize(); if (p.y < 0) p.y = -p.y; }
    pos.set([p.x, p.y + 0.01, p.z], i * 3);
    a.set([i < 9 ? 3.6 + R() * 1.1 : i < 60 ? 2.1 + R() * 1.1 : Math.pow(R(), 5) * 1.3 + 0.8, R() * 6.28, R()], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('a', new THREE.BufferAttribute(a, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...uniforms, tHeap: maps.tHeap, uPR: { value: 1 } },
    vertexShader: `attribute vec3 a; varying float vA, vH, vS; uniform sampler2D tHeap; uniform float uTime,uNight,uPR,uStorm; void main(){ vH=a.z; vS=a.x;
      float tw = sin(uTime*(1.1+a.z*3.4)+a.y)*sin(uTime*(0.7+a.z*1.3)+a.y*2.7); vA = smoothstep(0.52-min(a.x, 4.0)*0.09,0.97,uNight) * (0.70+0.42*tw) * smoothstep(0.015,0.22,position.y) * (1.0-uStorm);
      if (vA > 0.004) vA *= 1.0-smoothstep(0.08,0.5, textureLod(tHeap, vec2(atan(position.z,position.x)/6.2831853+0.5+0.036*sin(uTime*0.0018), sqrt(max(position.y,0.0)/0.94)), 1.0).a); // a cloud hides them
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = vA < 0.004 ? vec4(2.0,2.0,2.0,1.0) : p.xyww; gl_PointSize = a.x*uPR*(a.x > 2.0 ? 2.5 : 1.75); }`,
    fragmentShader: `varying float vA, vH, vS; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q), s=smoothstep(0.5,0.0,d); s = vS > 2.0 ? pow(s,7.0)*1.5 + s*s*0.16 : s*s; 
      vec3 c = vH < 0.62 ? mix(vec3(0.56,0.74,1.0),vec3(1.0),vH*1.6) : mix(vec3(1.0,0.96,0.88),vec3(1.0,0.76,0.52),(vH-0.62)*2.6); gl_FragColor=vec4(c*1.5, clamp(s*vA,0.0,1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  stars.frustumCulled = false; stars.renderOrder = -9; stars.userData.noPick = true;
  g.add(stars); g.userData.stars = stars;

  // ---------- small life of the sky ----------
  const S = { t: 0, on: 0, next: 5 }, Rn = () => Math.random(); let last = -1, q = null;
  /** a shooting star; dir = where it appears (optional) */
  g.shoot = dir => { const az = Rn() * 6.283, el = 0.45 + Rn() * 0.45, A = dir ? dir.clone().normalize() : new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), s = Rn() < 0.5 ? -1 : 1, side = new THREE.Vector3(-A.z, 0, A.x).normalize(), B = A.clone().addScaledVector(side, s * (0.28 + Rn() * 0.22)); B.y -= 0.16 + Rn() * 0.12; B.normalize(); du.uShootA.value.set(A.x, A.y, A.z, 0); du.uShootB.value.set(B.x, B.y, B.z, 0); S.on = 1; S.t = 0; S.dur = 0.75 + Rn() * 0.5; };
  let hot = 7; dome.onBeforeRender = (_, scene, cam) => {
    du.uHot.value = cam.name === 'mirror' ? 0 : hot; // on the water the sun is a broken road (sea.js), never a second round sun
    const t = uniforms.uTime.value; if (t === last) return; const dt = clamp(t - last, 0, 0.1); last = t;
    const c = current(); if (c !== q) { q = c; sg.setDrawRange(0, c.stars); hot = c.post ? 7 : 2.6; const f = DOME(c.aurora); if (dome.material.fragmentShader !== f) { dome.material.fragmentShader = f; dome.material.needsUpdate = true; } }
    if (S.on) { S.t += dt / S.dur; du.uShootA.value.w = clamp(S.t); du.uShootB.value.w = clamp((1.15 - S.t) * 5) * clamp(S.t * 9) * clamp(uniforms.uNight.value * 1.6 - 0.4); if (S.t > 1.2) { S.on = 0; du.uShootB.value.w = 0; S.next = 5 + Rn() * 11; } }
    else if (uniforms.uNight.value > 0.6 && uniforms.uStorm.value < 0.3 && (S.next -= dt) < 0) g.shoot();
  };
  return g;
}
