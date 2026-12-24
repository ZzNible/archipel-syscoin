import * as THREE from 'three';
import { uniforms, SKY_GLSL } from './env.js';
import { rng } from './noise.js';

export function makeSky() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = p.xyww; }',
    fragmentShader: `${SKY_GLSL}
    varying vec3 vD;
    float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.02+vec2(17.0,9.2); a*=0.5; } return s; }
    void main(){
      vec3 d = normalize(vD);
      vec3 c = skyBase(d);
      // sun disc
      float sd = dot(d, uSunDir);
      float disc = smoothstep(0.99885, 0.99925, sd);
      c = mix(c, vec3(1.0,0.93,0.78)*2.2, disc * smoothstep(-0.02,0.01,d.y) * (1.0-uNight));
      // moon with soft craters
      float md = dot(d, uMoonDir);
      float moon = smoothstep(0.99936, 0.99950, md);
      if (moon > 0.0) {
        vec3 mr = normalize(cross(vec3(0,1,0), uMoonDir)), mu = cross(uMoonDir, mr);
        vec2 q = vec2(dot(d,mr), dot(d,mu)) / 0.032;
        float cr = fb(q*3.2+4.0);
        float lim = 0.72 + 0.28*dot(normalize(vec3(q, sqrt(max(0.0,1.0-dot(q,q))))), normalize(vec3(-0.4,0.5,0.75)));
        c = mix(c, vec3(0.93,0.95,1.0)*(0.95+0.35*cr)*lim*1.45, moon * smoothstep(0.1,0.5,uNight));
      }
      if (d.y > 0.0) {
        // milky way
        vec3 ax = normalize(vec3(0.55,0.35,0.75));
        float band = abs(dot(d, ax));
        // two seamless projections, each one used where the other would stretch into stripes
        float along = dot(d, vec3(-0.806,0.0,0.591)), cloud = mix(fb(vec2(along, d.y)*6.6), fb(vec2(dot(d, ax)*1.5, d.y)*6.6 + 7.0), smoothstep(0.5, 0.88, abs(along)));
        float mw = smoothstep(0.42, 0.0, band) * (0.35 + 0.95*cloud) * smoothstep(0.02,0.35,d.y);
        c += (vec3(0.16,0.2,0.42)*mw + vec3(0.32,0.2,0.3)*pow(mw,3.0)) * smoothstep(0.55,1.0,uNight) * 0.85;
        // painted cloud bands
        vec2 cp = d.xz / (d.y + 0.16);
        float n = fb(cp*vec2(0.55,1.25) + vec2(uTime*0.004, 3.0));
        float n2 = fb(cp*vec2(0.55,1.25) + vec2(uTime*0.004, 3.0) + uSunDir.xz*0.16);
        float cl = smoothstep(0.52, 0.78, n) * smoothstep(0.015, 0.16, d.y) * (1.0 - smoothstep(0.55,0.95,d.y));
        float lit = clamp((n - n2)*5.0 + 0.42, 0.0, 1.0);
        vec3 cc = mix(mix(uMid, uTop, 0.35), mix(uLow, uHor, 0.55)*1.18, lit*(1.0-uNight*0.65));
        c = mix(c, cc, cl * (0.62 - 0.32*uNight));
        // aurora
        if (uAurora > 0.001) {
          float a = 0.0; vec2 ap = d.xz/(d.y+0.32);
          for (int i=0;i<4;i++){ float fi=float(i);
            float w = sin(ap.x*(1.5+fi*0.5)+uTime*(0.11+fi*0.03)+fi*1.7)*0.42 + fb(ap*1.1+fi*3.1+uTime*0.03)*0.75;
            float dd = ap.y + w - 0.15 + fi*0.55;
            a += exp(-dd*dd*(dd>0.0?70.0:9.0)) * (0.35+0.65*vn(vec2(ap.x*13.0+uTime*0.6, fi))) * (0.5 + 0.5*sin(ap.x*0.9+fi*2.0));
          }
          vec3 ac = mix(vec3(0.12,0.95,0.72), vec3(0.32,0.4,1.0), smoothstep(0.15,0.75,d.y));
          c += ac * min(a,1.3) * uAurora * 0.34 * smoothstep(0.05,0.22,d.y) * (1.0-smoothstep(0.55,0.9,d.y));
        }
      }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  g.add(dome);

  // stars
  const R = rng(7), N = 2600, pos = new Float32Array(N * 3), a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = Math.pow(R(), 0.85), th = R() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(th) * r, y + 0.01, Math.sin(th) * r], i * 3);
    a.set([Math.pow(R(), 7) * 2.6 + 0.9, R() * 6.28, R()], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('a', new THREE.BufferAttribute(a, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { ...uniforms, uPR: { value: 1 } },
    vertexShader: `attribute vec3 a; varying float vA; varying float vH; uniform float uTime,uNight,uPR; void main(){ vH=a.z;
      vA = smoothstep(0.25,0.95,uNight + a.x*0.08) * (0.62+0.38*sin(uTime*(0.8+a.z*2.2)+a.y)) * smoothstep(0.02,0.2,position.y);
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*500.0,1.0); gl_Position = p.xyww; gl_PointSize = a.x*uPR*1.6; }`,
    fragmentShader: `varying float vA; varying float vH; void main(){ float d=length(gl_PointCoord-0.5); float s=smoothstep(0.5,0.0,d);
      gl_FragColor=vec4(mix(vec3(0.75,0.85,1.0),vec3(1.0,0.88,0.72),step(0.8,vH))*1.7, s*s*vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  stars.frustumCulled = false; stars.renderOrder = -9;
  g.add(stars); g.userData.stars = stars;
  return g;
}
