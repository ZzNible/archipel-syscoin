import * as THREE from 'three';
import { uniforms, SKY_GLSL } from './env.js';

/** Stylised sea: planar reflection, sky fresnel, depth-tinted shallows, animated shoreline foam and a glitter path. */
export class Sea {
  constructor(renderer, env, depthTex, extent) {
    this.renderer = renderer; this.env = env; this.enabled = true; this.scale = 0.5;
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 });
    this.cam = new THREE.PerspectiveCamera(); this.texM = new THREE.Matrix4();
    this.u = {
      ...uniforms,
      tRefl: { value: this.rt.texture }, uTexM: { value: this.texM }, uRefl: { value: 1 },
      tDepth: { value: depthTex }, uExt: { value: extent },
      uDeep: { value: env.seaDeep }, uShal: { value: env.seaShal }, uKeyDir: { value: env.keyDir }, uKeyCol: { value: env.key.color },
    };
    const geo = new THREE.CircleGeometry(1900, 96); geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'uniform mat4 uTexM; varying vec3 vWP; varying vec4 vUv4; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWP=w.xyz; vUv4=uTexM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `${SKY_GLSL}
      uniform sampler2D tRefl, tDepth; uniform float uRefl, uExt; uniform vec3 uDeep, uShal, uKeyDir, uKeyCol;
      varying vec3 vWP; varying vec4 vUv4;
      float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      float wave(vec2 p){ float t=uTime;
        return vn(p*0.11+vec2(t*0.10,t*0.05))*1.0 + vn(p*0.29-vec2(t*0.16,-t*0.09))*0.52 + vn(p*0.83+vec2(-t*0.31,t*0.22))*0.22; }
      void main(){
        vec3 V = cameraPosition - vWP; float dist = length(V); V /= dist;
        vec2 p = vWP.xz; float e = 0.32 + dist*0.004;
        float w0 = wave(p), wx = wave(p+vec2(e,0.0)), wz = wave(p+vec2(0.0,e));
        float amp = 0.55 * exp(-dist*0.0042) + 0.035;
        vec3 N = normalize(vec3(-(wx-w0)/e*amp, 1.0, -(wz-w0)/e*amp));
        vec2 duv = p/(2.0*uExt)+0.5;
        float ht = texture2D(tDepth, clamp(duv,0.0,1.0)).r;     // terrain height, sea level = 0
        float depth = max(-ht, 0.0);
        float fres = 0.035 + 0.965*pow(clamp(1.0-dot(N,V),0.0,1.0), 4.2);
        vec3 R = reflect(-V, N); R.y = abs(R.y)+0.01;
        vec3 refl = skyBase(normalize(R));
        if (uRefl > 0.5) {
          vec4 uvp = vUv4; uvp.xy += N.xz * uvp.w * 0.055;
          vec3 pr = texture2DProj(tRefl, uvp).rgb; if (any(isnan(pr)) || any(isinf(pr))) pr = refl;
          refl = mix(pr, refl, 0.12);
        }
        float shal = exp(-depth*0.30);
        vec3 body = mix(uDeep, uShal, shal*0.85);
        body *= 0.62 + 0.5*max(dot(N,uKeyDir),0.0) + 0.10*(w0-0.8);
        vec3 c = mix(body, refl, clamp(fres*0.94,0.0,0.94));
        // glitter path (sun, then moon)
        vec3 H1 = normalize(V + normalize(uSunDir+vec3(0.0,0.02,0.0)));
        vec3 H2 = normalize(V + uMoonDir);
        float sp = vn(p*2.3+uTime*0.7)*vn(p*1.7-uTime*0.5);
        c += uSunCol * pow(max(dot(N,H1),0.0), 260.0) * (1.4+7.0*sp) * (1.0-uNight);
        c += vec3(0.72,0.82,1.0) * pow(max(dot(N,H2),0.0), 420.0) * (0.8+5.0*sp) * uNight;
        // shoreline foam
        float fn = vn(p*0.75+uTime*0.12)*0.8 + vn(p*2.4-uTime*0.2)*0.45;
        float shore = smoothstep(0.75+fn*0.5, 0.05, depth);
        float ring = smoothstep(0.80,0.95, sin(depth*2.1 - uTime*0.85 + fn*2.4)*0.5+0.5) * smoothstep(5.2,0.7,depth);
        float foam = clamp(shore*0.85 + ring*0.55*step(0.42,fn), 0.0, 1.0) * step(ht, 0.35);
        c = mix(c, mix(uHor, vec3(1.0), 0.45)*(0.92-0.42*uNight), foam*0.78);
        float fa = 1.0-exp(-pow(dist*uFog*0.92,1.6));
        vec3 vd = -V;
        c = mix(c, skyBase(normalize(vec3(vd.x,0.012,vd.z))), clamp(fa,0.0,1.0));
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    this.mesh.frustumCulled = false;
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.q = new THREE.Vector4(); this.v = new THREE.Vector3(); this.cp = new THREE.Vector4();
  }
  resize(w, h) { this.rt.setSize(Math.max(64, w * this.scale | 0), Math.max(64, h * this.scale | 0)); }
  /** Mirror pass. `hide` lists objects that must not be reflected (UI helpers, particles). */
  reflect(scene, camera, hide = []) {
    this.u.uRefl.value = this.enabled ? 1 : 0;
    if (!this.enabled || camera.position.y < 0.2 || !this.env.key.shadow.map) { /* the first frame must build the shadow map */ this.u.uRefl.value = 0; return; }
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
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, c);
    r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; r.toneMapping = tm;
    this.mesh.visible = true; hide.forEach((o, i) => { o.visible = vis[i]; });
  }
}
