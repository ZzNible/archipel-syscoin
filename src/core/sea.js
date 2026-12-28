// The sea: a slow swell, ripples of several sizes, streaks of wind, clear reflections, sand and dark weed under turquoise shallows, a surf that comes in, breaks
// into lace and withdraws, foam round the rocks, a road of light under the sun and the moon, a wake behind the hulls, rain in a storm.
import * as THREE from 'three';
import { uniforms, SKY_GLSL, HAZE_GLSL, GUST_GLSL } from './env.js';
import { clamp, smooth } from './noise.js';
import { maps } from './render_bake.js';
import { tend } from './paint.js';
import { current } from './quality.js';
import { Ripples } from './render_ripples.js';
import { drain } from './works.js';

// the same swell in the shader and in heightAt(): [direction in radians, wave length in metres, height in metres, speed in radians per second]
const WAVES = [[0.55, 52, 0.150, 0.66], [1.15, 33, 0.095, 0.86], [0.05, 21, 0.055, 1.08], [1.85, 13.5, 0.028, 1.34], [-0.55, 8.6, 0.013, 1.66]].map(([a, l, h, w]) => { const k = 2 * Math.PI / l; return [Math.cos(a) * k, Math.sin(a) * k, h * 2.2, w]; });
const N3 = a => a.map(v => v.toFixed(5)).join(',');
const SWELL_GLSL = /* glsl */`
  // y = height, xz = slope. Pointed crests, wide troughs.
  vec3 swell(vec2 p, float t){ vec3 s = vec3(0.0); ${WAVES.map(w => `{ vec4 w = vec4(${N3(w)}); float a = dot(p,w.xy)-t*w.w, e = exp(sin(a)-1.0); s += vec3(w.x*cos(a)*e, e-0.4658, w.y*cos(a)*e)*w.z; }`).join('\n')} return s; }`;
const noShade = new THREE.DepthTexture(1, 1); noShade.compareFunction = THREE.LessEqualCompare; noShade.needsUpdate = true;
/** the open sea, for as long as nobody has said where the land is: ten metres deep, every shore far away */
const nowhere = new THREE.DataTexture(new Uint16Array([-10, 60].map(THREE.DataUtils.toHalfFloat)), 1, 1, THREE.RGFormat, THREE.HalfFloatType); nowhere.needsUpdate = true;
const metres = (() => { let T = null; return () => { if (!T) { T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = THREE.DataUtils.fromHalfFloat(i); } return T; }; })(); // every half float there is, already read
// the surf: two rows of waves follow each other towards the land, each one lasts 1 / PERIOD seconds from the first white to the last wet lace
const PERIOD = '0.078', LAP = '(0.075*sin(c*12.566) - 0.01)';
const FADE = [150, 330]; // the swell flattens with the distance to the eye, where it would be smaller than a pixel

/** Rings around the eye: small cells near, large cells far. */
function disc(n) {
  const P = [], I = [], f = 1 + Math.PI * 2 / n * 1.25; const R = [0]; for (let r = 1.2; r < 360; r *= f) R.push(r); R.push(480, 700, 1050, 1500, 2100);
  R.forEach((r, j) => { for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; if (j % 2) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}

export class Sea {
  /** it paints nothing and may be drawn at once: a plain sea until the ripples and the foam are painted (paint.js), an open one until it knows the land. depthTex may come later, see ground() */
  constructor(renderer, env, depthTex = null, extent = 282) {
    this.renderer = renderer; this.env = env; this.enabled = true; this.scale = 0.5; this.extent = extent; this.depth = null;
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 });
    this.cam = new THREE.PerspectiveCamera(); this.cam.name = 'mirror'; this.texM = new THREE.Matrix4(); this.eye = new THREE.Vector3(); this.ripples = null; this.boat = { k: 0, v: new THREE.Vector4() };
    this.u = {
      ...uniforms, ...maps,
      tRefl: { value: this.rt.texture }, uTexM: { value: this.texM }, uRefl: { value: 1 },
      tDepth: { value: nowhere }, uExt: { value: extent },
      uDeep: { value: env.seaDeep }, uShal: { value: env.seaShal }, uKeyCol: uniforms.uKeyCol, uKeyDir: uniforms.uKeyDir,
      uAmb: { value: env.hemi.color }, uAmbK: { value: 1 }, uSwell: { value: 1 }, uBed: { value: 1 }, tWake: { value: null }, uWake: { value: new THREE.Vector4(0, 0, 1, 0) }, uBoat: { value: this.boat.v },
      tShade: { value: noShade }, uShadeM: { value: new THREE.Matrix4() }, uShade: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */`uniform mat4 uTexM; uniform float uTime, uSwell, uExt; uniform sampler2D tDepth, tNoise; varying vec3 vWP; varying vec4 vUv4; varying vec3 vSw; varying vec4 vOut;
      ${SWELL_GLSL}
      void main(){ vec4 w = vec4(position.x+cameraPosition.x, 0.0, position.z+cameraPosition.z, 1.0); vec2 uv = clamp(w.xz/(2.0*uExt)+0.5,0.0,1.0), hs = textureLod(tDepth, uv, 0.0).rg; float ht = hs.r, d = max(-ht, 0.0), r = length(position.xz);
        float k = uSwell * (0.10+0.90*smoothstep(0.3,6.5,d)) * (1.0-smoothstep(${FADE[0].toFixed(1)},${FADE[1].toFixed(1)},r)); vec3 s = r < ${FADE[1].toFixed(1)} ? swell(w.xz, uTime) : vec3(0.0); s *= k;
        vUv4 = uTexM*w; w.y = s.y - 0.14*(1.0-smoothstep(0.0,0.45,d));
        // near the land: which way the open sea is, and the water that climbs the sand and goes back
        vOut = vec4(0.0); if (abs(hs.g) < 30.0 && r < 330.0) { vec2 e = vec2(1.6/uExt, 0.0); vec2 g = vec2(textureLod(tDepth, uv+e.xy, 0.0).g - textureLod(tDepth, uv-e.xy, 0.0).g, textureLod(tDepth, uv+e.yx, 0.0).g - textureLod(tDepth, uv-e.yx, 0.0).g); vOut.xy = g/max(length(g), 1e-3); vOut.z = textureLod(tNoise, w.xz*0.009, 0.0).r; vOut.w = smoothstep(1.3, 3.2, -textureLod(tDepth, uv + vOut.xy*(max(3.5-hs.g, 0.0)/(2.0*uExt)), 0.0).r); float c = ${PERIOD}*uTime + vOut.z*3.0; w.y += ${LAP}*(1.0-smoothstep(1.0,5.0,abs(hs.g))); } w.y -= 4.0*step(30.0, ht)*step(r, 140.0); // no puddles behind the beach
         vWP = w.xyz; vSw = s; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`${SKY_GLSL}\n${HAZE_GLSL}
      uniform sampler2D tRefl, tDepth, tNoise, tRip, tFine, tWake; uniform float uRefl, uExt, uStorm, uBed, uAmbK; uniform vec3 uDeep, uShal, uKeyDir, uKeyCol, uAmb; uniform vec4 uGust, uCloudOff, uWake, uBoat;
      uniform highp sampler2DShadow tShade; uniform mat4 uShadeM; uniform float uShade;
      varying vec3 vWP; varying vec4 vUv4; varying vec3 vSw; varying vec4 vOut;
      ${GUST_GLSL}
      float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      vec2 deep(vec2 p){ return texture2D(tDepth, clamp(p/(2.0*uExt)+0.5, 0.0, 1.0)).rg; } // height of the ground, distance to the shore
      vec2 rot(vec2 p){ return vec2(p.x*0.5736-p.y*0.8192, p.x*0.8192+p.y*0.5736); } // turning the layers hides the repetition
      vec2 rip(vec2 uv){ return texture2D(tRip, uv).xy - 0.5; }
      // rings of raindrops on a grid of cells
      vec2 rain(vec2 p, float t){ vec2 i = floor(p), f = fract(p)-0.5; float h = hash(i), a = fract(t*(0.9+h*0.5)+h*7.0); vec2 o = (vec2(hash(i+3.1), hash(i+7.7))-0.5)*0.5, d = f-o; float l = length(d), r = a*0.42; return d/max(l,1e-3) * sin((l-r)*44.0)*exp(-abs(l-r)*26.0)*(1.0-a)*step(l,0.46); }
      void main(){
        vec3 V = cameraPosition - vWP; float dist = length(V); V /= dist; vec2 p = vWP.xz; float t = uTime;
        vec2 bed = deep(p); float ht = bed.r, sd = bed.g, depth = max(-ht, 0.0), gust = gustAt(p), near = exp(-dist*0.010), far = smoothstep(40.0, 260.0, dist);
        // ---- surface: swell + three layers of ripples, stronger under the gusts
        vec2 r1 = rip(p*0.013 + vec2(t*0.0044,t*0.0028)), r2 = rip(p*0.037 - vec2(t*0.0080,-t*0.0054)), r3 = rip(rot(p)*0.104 + vec2(t*0.0125,t*0.0096));
        vec2 wp = vec2(p.x*0.8139+p.y*0.5810, p.y*0.8139-p.x*0.5810); // along the wind, across it
        float streak = texture2D(tFine, wp*vec2(0.0021,0.0098)+vec2(t*0.0007,0.0)).b, lane = smoothstep(0.30,0.70,streak), amp = (0.21 + 0.20*lane + 0.26*gust + 0.9*uStorm) * (0.30+0.70*smoothstep(0.0,3.0,depth)); vec2 sl = vSw.xz + (r1*0.62*exp(-dist*0.0030) + r2*0.48*exp(-dist*0.0110) + r3*0.30*near) * amp;
        float wakeF = 0.0, wakeH = 0.0;
        if (uWake.w > 0.0) { vec2 wu = (p-uWake.xy)*uWake.z + 0.5; vec2 e2 = abs(wu-0.5)*2.0; float in1 = 1.0-smoothstep(0.80,0.98,max(e2.x,e2.y)); if (in1 > 0.0) { float e = 1.0/uWake.w; vec4 w0 = texture2D(tWake, wu); float wx = texture2D(tWake, wu+vec2(e,0.0)).r, wz = texture2D(tWake, wu+vec2(0.0,e)).r; sl += vec2(wx-w0.r, wz-w0.r)*uWake.z*uWake.w*1.15*in1; wakeF = w0.b*in1; wakeH = w0.r*in1; } }
        if (uStorm > 0.02 && dist < 90.0) sl += (rain(p*0.9, t) + rain(p*1.7+5.3, t*1.13)*0.8)*0.55*uStorm*(1.0-dist/90.0);
        // ---- the surf: rows of low waves that turn white, break, run up the sand and leave a net of foam behind
        float surf = 0.0, crest = 0.0, film = 0.0, steep = 0.0;
        if (sd < 24.0 && ht < 6.0) {
          float lace = texture2D(tFine, p*0.135 + r2*0.10).g, fine = texture2D(tFine, rot(p)*0.47 + r1*0.2).g, net = lace*0.62+fine*0.52, c = ${PERIOD}*t + vOut.z*3.0, s1 = sd + (r2.x+r1.y)*5.0 + (lace-0.5)*0.9, sf = 0.02+dist*0.0010; steep = vOut.w; vec2 up = vec2(0.0);
          for (int i=0;i<2;i++) { float ph = fract(c + 0.5*float(i)), run = min(ph/0.62, 1.0), x = mix(15.0, -0.5, 1.0-pow(1.0-run,1.35)) + max(ph-0.62,0.0)*2.6, be = s1 - x, w = mix(0.35, 1.7, run) + max(ph-0.62,0.0)*5.0;
            float white = smoothstep(0.30,0.60,ph)*(1.0-smoothstep(0.66,1.0,ph))*(1.0-smoothstep(1.4,3.4,depth)), cov = smoothstep(-0.10-sf*4.0,0.10,be)*exp(-max(be,0.0)/w)*white; surf = max(surf, smoothstep(0.86-cov*0.86, 1.20-cov*0.62, net)*smoothstep(0.0,0.12,cov)*(0.55+0.45*cov));
            float hill = smoothstep(0.02,0.40,ph)*(1.0-smoothstep(0.52,0.66,ph))*(1.0-steep), q = (be-0.7)/1.15, b = exp(-q*q)*hill; crest += b; up += vOut.xy*(-q*b*0.70); }
          sl += up*(0.4+0.6*near);
          // round the rocks the swell never stops licking
          float lick = 0.40 + 0.40*sin(c*12.566+vOut.z*9.0) + 1.1*(lace-0.4) + r2.x*1.4, ring = smoothstep(lick+0.9, lick-0.8, sd)*steep*0.80; surf = max(surf, smoothstep(0.84-ring*0.78, 1.15-ring*0.58, net)*smoothstep(0.0,0.25,ring)*(0.5+0.45*ring));
          float wd = vWP.y - ht; film = smoothstep(0.34, 0.02, wd)*(1.0-steep)*step(-3.0, sd); float rim = smoothstep(0.02,0.05+sf,wd)*smoothstep(0.16+sf*1.5,0.05,wd); surf = max(surf, rim*smoothstep(0.22,0.60,net)*0.75*(1.0-0.5*steep)); // the wet edge draws a thin broken line
        }
        vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)); float nv = clamp(dot(N,V), 0.0, 1.0);
        // ---- what the surface reflects
        float fres = 0.022 + 0.978*pow(1.0-nv, 5.0); fres = mix(fres, 0.42, smoothstep(120.0, 900.0, dist)*smoothstep(0.35,0.95,fres)*0.35);
        vec3 R = reflect(-V, uRefl > 0.5 ? N : normalize(vec3(N.x*0.62, N.y, N.z*0.62))); R.y = abs(R.y)+0.012; R = normalize(R); vec3 sky = skyBase(R), refl = sky;
        if (uRefl > 0.5) { vec4 uvp = vUv4; float nd = 1.0/(1.0+dist*0.004); vec2 off = N.xz*vec2(0.055,0.170)*nd; vec2 suv = uvp.xy/uvp.w; vec3 pr = texture2D(tRefl, suv+off).rgb*0.6 + texture2D(tRefl, suv+off*2.1+vec2(0.0,-0.006*nd)).rgb*0.4; if (any(isnan(pr)) || any(isinf(pr))) pr = sky; refl = mix(min(pr, vec3(6.0)), sky, 0.10 + 0.25*uStorm); }
        // far away the eye sees the faces of the waves, and they mirror a higher, deeper sky: darker where the wind combs the water, pale streaks where it rests
        if (far > 0.004) { float w = far*(0.35+0.65*lane)*(1.0-0.6*uStorm); vec3 hi = skyBase(normalize(vec3(R.x, R.y+0.34, R.z))); refl = mix(refl, hi, w*0.62); fres *= 1.0-0.42*w; }
        // ---- light on the water
        float shade = 1.0; if (uShade > 0.5) { vec4 sc = uShadeM*vec4(vWP,1.0); vec2 q = abs(sc.xy-0.5)*2.0; if (max(q.x,q.y) < 1.0) { vec2 j = N.xz*0.0016; shade = (texture(tShade, vec3(sc.xy+j, sc.z-0.0012)) + texture(tShade, vec3(sc.xy-j*1.7+0.0005, sc.z-0.0012)))*0.5; } }
        float cl = uCloudOff.w > 0.0 ? 1.0-uCloudOff.w*smoothstep(0.50,0.66,texture2D(tNoise,(p+uCloudOff.xy)*uCloudOff.z).r) : 1.0; shade *= cl;
        vec3 key = uKeyCol*0.3183*max(uKeyDir.y,0.0), amb = uAmb*uAmbK*0.3183, li = key*(0.25+0.75*shade)*1.5 + amb;
        // ---- under the surface: sand, weeds and caustics, seen through turquoise water
        float path = depth*(1.0+0.55/max(V.y+0.12,0.25)); vec3 T = exp(-path*vec3(0.44,0.095,0.115)); vec3 veil = mix(uDeep, uShal*0.70, exp(-depth*0.19))*li*(0.62+0.38*exp(-depth*0.10));
        vec3 body = veil*(0.86+0.55*clamp(vSw.y+0.15,0.0,1.0));
        if (uBed > 0.5 && depth < 9.0 && dist < 420.0) {
          vec2 b = p - V.xz/max(V.y+0.25,0.35)*depth*0.62 + N.xz*depth*0.9; float bh = deep(b).r, bd = clamp(-bh, 0.0, 10.0); vec4 n0 = texture2D(tNoise, b*0.019), n1 = texture2D(tNoise, b*0.11);
          vec3 sand = mix(vec3(0.43,0.345,0.23), vec3(0.60,0.50,0.35), n1.r); sand *= 0.90+0.20*smoothstep(0.35,0.65,n1.b); sand *= 1.0-0.34*smoothstep(0.0,0.5,bd); sand = mix(sand, vec3(0.34,0.245,0.135), film*0.8); sand = mix(sand, vec3(0.085,0.085,0.060)*(0.7+n1.g), steep*0.85);
          float weed = smoothstep(0.592,0.660, n0.r*0.80+n1.r*0.42)*smoothstep(0.6,1.8,bd); sand = mix(sand, mix(vec3(0.055,0.085,0.045), vec3(0.16,0.17,0.075), n1.g*n1.r*1.6), weed*0.86); // meadows of weed with ragged edges
          float c1 = texture2D(tNoise, b*0.075+vec2(t*0.010,t*0.006)+N.xz*0.05).a, c2 = texture2D(tNoise, b*0.092-vec2(t*0.008,-t*0.011)).a; float ca = min(c1,c2)*1.7 + c1*c2*0.7; ca *= smoothstep(0.05,0.9,bd)*exp(-bd*0.26)*shade*exp(-dist*0.012);
          vec3 floorC = sand*(li + key*ca*2.5*(1.0+uNight*0.6)); body = mix(veil, floorC, T*exp(-path*0.045)*(1.0-smoothstep(4.5,8.8,depth))); // the bed is lost in the blue before it ends
        }
        if (uBed < 0.5) body = mix(vec3(0.36,0.28,0.17)*li, body, 1.0-exp(-max(vWP.y-ht,0.0)*2.4)); // the light version: only the sand near the edge
        body += uShal*li*crest*0.16;
        // light going through the crests, towards the sun
        float into = max(dot(-V, normalize(uKeyDir*vec3(1.0,0.35,1.0))), 0.0); body += uShal*uKeyCol*0.10*shade*clamp(vSw.y*1.5+0.12+(r1.x+r2.y)*0.3,0.0,1.0)*into*into*(1.0-0.5*uNight);
        vec3 c = mix(body, refl, clamp(fres, 0.0, 0.96));
        // ---- sun and moon on the water: a wide, gentle road
        vec2 g3 = rip(rot(p)*0.127 + vec2(t*0.017,-t*0.012)) + rip(rot(rot(p))*0.223 - vec2(t*0.021,t*0.016)); vec3 Ns = normalize(vec3(-sl.x*0.80-g3.x*0.26*near, 1.0, -sl.y*0.80-g3.y*0.26*near));
        vec3 S1 = normalize(uSunDir+vec3(0.0,0.02,0.0)), H1 = normalize(V+S1), H2 = normalize(V+uMoonDir); float h1 = max(dot(Ns,H1),0.0), h2 = max(dot(Ns,H2),0.0), day = 1.0-uNight, sun = smoothstep(-0.04,0.05,uSunDir.y)*day*(1.0-uStorm);
        c += uSunCol*(pow(h1,56.0)*0.30 + pow(h1,260.0)*0.9)*sun*(0.45+0.55*cl); c += vec3(0.74,0.84,1.0)*(pow(h2,40.0)*0.10 + pow(h2,110.0)*0.34 + pow(h2,420.0)*0.95)*uNight*uNight*(1.0-uStorm);
        // a few soft sparks that open and close on it
        float spk = texture2D(tRip, rot(p)*0.113+vec2(t*0.021,0.0)).b*texture2D(tRip, p*0.079-vec2(0.0,t*0.016)).b; spk = smoothstep(0.42,0.56,spk); c += mix(uSunCol*0.7*sun, vec3(0.7,0.82,1.0)*0.35, uNight)*spk*(pow(h1,26.0)*sun+pow(h2,30.0)*uNight)*exp(-dist*0.0045);
        // ---- foam: the surf, the wake; crests only in a storm
        float lace = 0.0, fine = 0.0, broad = 0.5, net = 0.0, foam = surf; if (uStorm > 0.02 || wakeF > 0.004 || uBoat.w > 0.01) { lace = texture2D(tFine, p*0.105 + N.xz*0.05 + vec2(t*0.004,-t*0.003)).g; fine = texture2D(tFine, p*0.31 - vec2(t*0.006,t*0.004)).g; broad = texture2D(tNoise, p*0.021).r; net = lace*0.62+fine*0.45; }
        if (uStorm > 0.02) { float cov = smoothstep(0.34-0.16*uStorm, 0.98, vSw.y*0.95 + gust*0.36 + (broad-0.5)*0.9 + uStorm*0.2); foam = max(foam, uStorm*smoothstep(1.0-0.72*cov, 1.22-0.55*cov, net)*smoothstep(0.10,0.45,cov)*0.72*(1.0-smoothstep(140.0,300.0,dist))); }
        foam = max(foam, clamp(wakeF*1.25,0.0,1.0)*smoothstep(0.62-0.55*clamp(wakeF,0.0,1.0),1.0-0.45*clamp(wakeF,0.0,1.0),net+0.12));
        // the light version draws its wake without simulation
        if (uBoat.w > 0.01 && uWake.w == 0.0) { vec2 q = p-uBoat.xy; float cs = cos(uBoat.z), sn = sin(uBoat.z), bx = -(q.x*sn+q.y*cs), by = abs(q.x*cs-q.y*sn); float arm = smoothstep(0.9,0.0,abs(by-bx*0.30))*smoothstep(26.0,1.0,bx)*step(0.0,bx) + smoothstep(1.3,0.2,by)*smoothstep(16.0,0.0,bx)*step(0.0,bx)*0.8; foam = max(foam, arm*uBoat.w*smoothstep(0.25,0.7,net)); }
        vec3 fc = (li*0.92 + key*0.45*shade)*vec3(0.95,0.98,1.0)*(0.80+0.24*clamp(foam,0.0,1.0))*(1.0-0.34*uNight); c = mix(c, fc, clamp(foam,0.0,1.0)*0.90);
        c += vec3(0.16,0.42,0.56)*uNight*uNight*(1.0-uStorm*0.7)*(foam*0.10 + wakeF*0.5 + abs(wakeH)*0.25); // a little light wakes up at night where the water is stirred
        vec4 hz = sysAir(-V, dist, cameraPosition.y); hz.w = max(hz.w, smoothstep(700.0, 1500.0, dist)); c = mix(sysMelt(c, hz.rgb, sysCalm(vWP)), hz.rgb, hz.w);
        if (any(isnan(c)) || any(isinf(c))) c = uDeep;
        gl_FragColor = vec4(c,0.0); // see the note about alpha in env.js
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      #ifdef TONE_MAPPING
        gl_FragColor.a = 1.0; // straight to the screen
      #endif
      }`,
    });
    this.mesh = new THREE.Mesh(disc(current().sea), mat); this.mesh.frustumCulled = false; this._n = current().sea; this.mesh.userData.noPick = true;
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.q = new THREE.Vector4(); this.v = new THREE.Vector3(); this.cp = new THREE.Vector4();
    if (depthTex) drain(this.ground(depthTex, extent));
  }
  /** the land is known: tex = its height map (half floats), extent = half its width in metres. A work in pieces; the water changes when it is over */
  *ground(tex, extent = this.extent) {
    const im = tex.image, src = im.data, W = im.width, H = im.height, n = W * H, half = src instanceof Uint16Array, M = half && metres(), h = new Float32Array(n), ROWS = 48; for (let j = 0; j < H; j += ROWS) { for (let k = j * W, e = Math.min(H, j + ROWS) * W; k < e; k++) h[k] = half ? M[src[k]] : src[k]; yield; }
    yield* this.dry(h, W, H); const map = yield* this.coast(h, W, H, 2 * extent / W); this.renderer.initTexture(map); yield; if (this.u.tDepth.value !== nowhere) this.u.tDepth.value.dispose(); this.depth = map; this._h = h; this._w = W; this._j = H; this.extent = this.u.uExt.value = extent; this.u.tDepth.value = map;
  }
  /** hollows of the land that are lower than the sea but not linked to it stay dry: they are marked 60 in the height map, and the water sinks there */
  *dry(h, W, H) {
    const open = new Uint8Array(W * H), q = new Int32Array(W * H); let n = 0, m = 0; const wet = c => { if (!open[c] && h[c] < 0) { open[c] = 1; q[n++] = c; } };
    for (let i = 0; i < W; i++) { wet(i); wet((H - 1) * W + i); } for (let j = 0; j < H; j++) { wet(j * W); wet(j * W + W - 1); }
    while (n) { const c = q[--n], i = c % W; if (i < W - 1) wet(c + 1); if (i > 0) wet(c - 1); if (c < W * (H - 1)) wet(c + W); if (c >= W) wet(c - W); if (!(++m & 65535)) yield; } yield;
    const holes = []; for (let c = 0; c < W * H; c++) if (!open[c] && h[c] < 0) holes.push(c); yield;
    for (const c of holes) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = c + a + b * W; if (k >= 0 && k < W * H && !open[k]) h[k] = 60; }
  }
  /** the map the shader reads: height of the ground, and how many metres away the shore is (negative on land). m: metres between two points */
  *coast(h, W, H, m) {
    const n = W * H, F = THREE.DataUtils.toHalfFloat, D = new Float32Array(n).fill(1e4), out = new Uint16Array(n * 2), ROWS = 24;
    // on both sides of the waterline the slope tells the distance; from there it spreads, there and back
    for (let j = 1; j < H - 1; j++) { for (let k = j * W + 1, e = k + W - 2; k < e; k++) { const a = h[k], b = h[k + 1], c = h[k + W]; if (a < 0 !== b < 0) { const t = Math.min(1, a / (a - b)); D[k] = Math.min(D[k], t); D[k + 1] = Math.min(D[k + 1], 1 - t); } if (a < 0 !== c < 0) { const t = Math.min(1, a / (a - c)); D[k] = Math.min(D[k], t); D[k + W] = Math.min(D[k + W], 1 - t); } } if (!(j % (ROWS * 4))) yield; }
    const A = 1, B = Math.SQRT2, C = Math.sqrt(5), S = [[-1, 0, A], [0, -1, A], [-1, -1, B], [1, -1, B], [-2, -1, C], [2, -1, C], [-1, -2, C], [1, -2, C]], O = S.map(([x, y]) => y * W + x), L = S.map(s => s[2]);
    for (const way of [1, -1]) for (let i = 0, a = 2 * W + 2, N = n - a; i < N;) { for (const e = Math.min(N, i + ROWS * W); i < e; i++) { const k = way > 0 ? a + i : n - 1 - a - i; let d = D[k]; for (let q = 0; q < 8; q++) { const v = D[k + way * O[q]] + L[q]; if (v < d) d = v; } D[k] = d; } yield; }
    for (let k = 0; k < n;) { for (const e = Math.min(n, k + ROWS * W); k < e; k++) { out[k * 2] = F(h[k]); let d = D[k]; if (k > W && k < n - W) d = d * 0.4 + (D[k - 1] + D[k + 1] + D[k - W] + D[k + W]) * 0.15; out[k * 2 + 1] = F(Math.min(60, d * m) * (h[k] < 0 ? 1 : -1)); } yield; }
    const t = new THREE.DataTexture(out, W, H, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  resize(w, h) { this.drawn = false; this.rt.setSize(Math.max(64, w * this.scale | 0), Math.max(64, h * this.scale | 0)); }
  /** depth of the sea bed under a point, positive under water */
  bedAt(x, z) { const h = this._h; if (!h) return 10; const E = this.extent, W = this._w, u = (x / (2 * E) + 0.5) * W - 0.5, v = (z / (2 * E) + 0.5) * W - 0.5; if (u < 0 || v < 0 || u > W - 1 || v > W - 1) return 10; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, r = Math.min(i + 1, W - 1) - i, k = j * W + i, l = Math.min(j + 1, this._j - 1) * W + i; return -((h[k] * (1 - a) + h[k + r] * a) * (1 - b) + (h[l] * (1 - a) + h[l + r] * a) * b); }
  /** height of the swell at a point of the world, the same as on screen */
  heightAt(x, z) {
    const t = uniforms.uTime.value, d = Math.max(0, this.bedAt(x, z)), low = 0.14 * (1 - smooth(0, 0.45, d)), r = Math.hypot(x - this.eye.x, z - this.eye.z), k = this.u.uSwell.value * (0.10 + 0.90 * smooth(0.3, 6.5, d)) * (1 - smooth(FADE[0], FADE[1], r)); if (k <= 0) return -low;
    let y = 0; for (const w of WAVES) y += (Math.exp(Math.sin(x * w[0] + z * w[1] - t * w[3]) - 1) - 0.4658) * w[2]; return y * k - low;
  }
  /** call every frame while a hull touches the water: foam and ripples stay behind it. strength 0..1 */
  wake(x, z, yaw, strength = 1) { this.ripples?.boat(x, z, yaw, strength); this.boat.v.set(x, z, yaw, Math.max(this.boat.v.w, strength)); this.boat.k = strength; }
  /** something falls into the water */
  splash(x, z, radius = 2, strength = 1) { this.ripples?.drop(x, z, radius, strength); }
  /** what it draws besides itself is asked for: the small square of living water. Returns its materials */
  ask() { const r = this.renderer, q = current(), old = r.getRenderTarget(); if (!q.ripples) return []; this.ripples ||= new Ripples(r, q.ripples); r.setRenderTarget(this.ripples.b); try { return [...r.compile(this.ripples.q, this.ripples.cam)]; } finally { r.setRenderTarget(old); } }
  /** once per frame, whatever the quality */
  prepare(camera) {
    const q = current(), t = uniforms.uTime.value, dt = clamp(t - (this._t ?? t), 0, 0.12); this._t = t; tend(this.renderer);
    camera.getWorldPosition(this.eye); this.env.view = camera; this.u.uSwell.value = 1 + uniforms.uStorm.value * 1.3 + uniforms.uGust.value.w * 0.18; this.u.uAmbK.value = this.env.hemi.intensity * 0.78; this.u.uBed.value = q.bed; this.u.uAmb.value = this.env.hemi.color;
    if (q.sea !== this._n) { this._n = q.sea; this.mesh.geometry.dispose(); this.mesh.geometry = disc(q.sea); }
    const f = this.env.far, m = f?.visible ? f.shadow.map?.depthTexture : null; this.u.uShade.value = m ? 1 : 0; this.u.tShade.value = m || noShade; if (m) { this.u.uShadeM.value.copy(f.shadow.matrix); }
    if (q.ripples && !this.ripples) this.ripples = new Ripples(this.renderer, q.ripples); else if (this.ripples && this.ripples.n !== q.ripples) { this.ripples.dispose(); this.ripples = q.ripples ? new Ripples(this.renderer, q.ripples) : null; }
    const R = this.ripples, w = this.u.uWake.value; if (R) { R.step(dt, this.eye, camera, t); this.u.tWake.value = R.texture; w.set(R.at.x, R.at.y, 1 / R.size, R.active ? R.n : 0); } else w.w = 0;
    this.boat.k *= Math.exp(-dt * 2); this.boat.v.w = this.boat.k;
  }
  /** Mirror pass. `hide` lists objects that must not be reflected (UI helpers, particles). `swap` { begin, end } changes detailed forms for coarse ones. */
  reflect(scene, camera, hide = [], swap = null) {
    this.prepare(camera);
    this.u.uRefl.value = this.enabled ? 1 : 0;
    if (!this.enabled || camera.position.y < 0.2 || this.env.key.castShadow && !this.env.key.shadow.map) { /* the first frame must build the shadow map */ this.u.uRefl.value = 0; return; } if (this.env.rest && this.drawn) return; this.drawn = true;
    const c = this.cam;
    c.fov = camera.fov; c.aspect = camera.aspect; c.near = camera.near; c.far = camera.far; c.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const p = camera.getWorldPosition(this.v), d = new THREE.Vector3(); camera.getWorldDirection(d);
    c.position.set(p.x, -p.y, p.z);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    c.up.set(up.x, -up.y, up.z); c.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z);
    c.updateMatrixWorld();
    this.texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.texM.multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // oblique near plane at sea level
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.05).applyMatrix4(c.matrixWorldInverse);
    const cp = this.cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = c.projectionMatrix, q = this.q;
    q.x = (Math.sign(cp.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5];
    q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    cp.multiplyScalar(2 / cp.dot(q));
    pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1; pm.elements[14] = cp.w;
    const vis = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); this.mesh.visible = false;
    const r = this.renderer, old = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, tm = r.toneMapping;
    r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
    swap?.begin(); try { r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); } finally { swap?.end(); }
    r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; r.toneMapping = tm;
    this.mesh.visible = true; hide.forEach((o, i) => { o.visible = vis[i]; });
  }
}
