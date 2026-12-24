import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 }, uFlash: { value: 0 }, uWarm: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uVig,uFlash; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; if(any(isnan(c))||any(isinf(c))){ c=texture2D(tDiffuse,vUv+vec2(0.003,0.0)).rgb; if(any(isnan(c))||any(isinf(c))) c=vec3(0.25,0.2,0.4); } float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,1.1);                                   // a touch of saturation
      c=mix(c, c*vec3(0.95,0.98,1.12), smoothstep(0.35,0.0,l)*0.6); // cool shadows
      c=mix(c, c*vec3(1.05,1.0,0.94), smoothstep(0.45,1.0,l)*0.5);  // warm lights
      vec2 q=vUv-0.5; c*=1.0-dot(q,q)*0.62*uVig; c+=uFlash;
      c+=(h(vUv*731.0+fract(uTime))-0.5)*0.016;                 // paper grain
      gl_FragColor=vec4(c,1.0); }`,
};
export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.on = true;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.c = new EffectComposer(renderer, rt);
    this.c.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.75, 0.92); this.c.addPass(this.bloom);
    // one invalid pixel (NaN or infinity) would be spread over the whole picture by the blur and turn it black: drop it here
    const hp = this.bloom.materialHighPassFilter, line = 'vec4 texel = texture2D( tDiffuse, vUv );'; if (!hp.fragmentShader.includes(line)) console.warn('bloom guard not installed');
    hp.fragmentShader = hp.fragmentShader.replace(line, `${line} if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.0); texel = clamp(texel, 0.0, 200.0);`);
    this.c.addPass(new OutputPass()); this.grade = new ShaderPass(Grade); this.c.addPass(this.grade);
  }
  resize(w, h, pr) { this.c.setPixelRatio(pr); this.c.setSize(w, h); }
  render(dt) { this.grade.uniforms.uTime.value += dt; if (this.on) this.c.render(dt); else this.r.render(this.scene, this.camera); }
}
