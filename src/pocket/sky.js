// The evening behind the small games: the sun has just gone down, the lanterns of the archipelago are being lit, far away and out of focus.
// DUSK is the whole of it as a function of a direction and of the hour: uHour = 0 just after sunset, 1 at night. It is also painted, small, on the six sides of a cube: glass, steel and pearls look things up there.
import { AdditiveBlending, BufferAttribute, BufferGeometry, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, WebGLCubeRenderTarget } from 'three';

/** a colour as the light it stands for, written for a shader */
export const lin = h => { const n = parseInt(h.slice(1), 16), f = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return `vec3(${[n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toFixed(5)).join()})`; };

/** what every shader of these pages ends with: a soft shoulder for the strong lights, then a grain finer than one step of colour, so that the sky shows no bands */
export const SHOW = /* glsl */`
vec3 film(vec3 c){ c = max(c, 0.0); return clamp((c*(2.51*c + 0.03))/(c*(2.43*c + 0.59) + 0.14), 0.0, 1.0); }
vec3 coded(vec3 c){ return mix(c*12.92, 1.055*pow(max(c, vec3(1e-5)), vec3(0.41667)) - 0.055, step(0.0031308, c)); }
vec4 show(vec3 c, float a){ return vec4(coded(film(c)) + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5)/255.0, a); }`;

export const NOISE = /* glsl */`
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }`;

// the lanterns: how far to the side, how high, how large, how bright, and which colour. Everything in tangents, seen from the eye, looking at the sunset
const seed = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const WARM = [1.0, 0.47, 0.13], KINDS = [WARM, [1.0, 0.60, 0.28], WARM, [0.30, 1.0, 0.70], WARM, [1.0, 0.50, 0.30], [0.55, 0.75, 1.0], WARM, [1.0, 0.42, 0.72]];
export const LANTERNS = Array.from({ length: 72 }, (_, i) => { const far = i % 4 > 0, u = seed(i) * 2 - 1, x = Math.sign(u) * (0.35 * Math.abs(u) + 0.65 * u * u) * 0.46, y = far ? 0.003 + 0.017 * seed(i + 40) ** 1.5 : -0.010 + 0.046 * seed(i + 40); return { x, y, r: (far ? 0.0034 : 0.0094) * (0.7 + 0.8 * seed(i + 80)), k: (far ? 0.80 : 0.20) * (0.40 + seed(i + 120)), c: KINDS[Math.floor(seed(i + 160) * KINDS.length)], p: seed(i + 200) * 6.283 }; });

export const DUSK = /* glsl */`
uniform float uHour; const vec2 SET = vec2(0.22, -0.975); // where the sun went down
float isle(float x){ return max(max(0.036*exp(-pow((x + 0.215)/0.060, 2.0)) + 0.022*exp(-pow((x + 0.125)/0.040, 2.0)), 0.027*exp(-pow((x - 0.235)/0.050, 2.0)) + 0.015*exp(-pow((x - 0.32)/0.05, 2.0))), 0.008*exp(-pow((x - 0.05)/0.08, 2.0))); }
vec3 sky(vec3 d){
  float h = max(d.y, 0.0), s = max(dot(normalize(d.xz + 1e-5), SET), 0.0), w = s*s*s;
  vec3 c = mix(${lin('#3a5a9e')}, ${lin('#16407f')}, smoothstep(0.02, 0.13, h)); c = mix(c, ${lin('#0a2150')}, smoothstep(0.09, 0.30, h)); c = mix(c, ${lin('#040a1e')}, smoothstep(0.32, 0.95, h));
  c *= mix(vec3(1.0), vec3(0.20, 0.27, 0.42), uHour); float low = 1.0 - uHour*0.55, ember = (1.0 - uHour)*(1.0 - uHour); c = mix(c, mix(mix(${lin('#4a5a9c')}, ${lin('#cf6f6e')}, w), mix(${lin('#16305f')}, ${lin('#4a3f78')}, w), smoothstep(0.0, 0.85, uHour)), exp(-h*mix(30.0, 25.0, w)/low)*mix(0.45, 0.88, w)*mix(1.0, 0.70, uHour));
  c += (${lin('#ff8a3c')}*exp(-h*58.0)*w*0.80 + ${lin('#ffd39a')}*exp(-h*95.0)*pow(s, 24.0)*1.3)*mix(ember, 1.0, 0.03);
  vec2 p = d.xz/(h + 0.10); float n = fbm(vec2(p.x*0.55 + 3.0, p.y*1.7)), k = smoothstep(0.48, 0.76, n)*smoothstep(0.012, 0.07, h)*smoothstep(0.55, 0.15, h); // long clouds, lit from under
  return mix(c, mix(mix(${lin('#20305f')}, ${lin('#e8806a')}, w*smoothstep(0.20, 0.03, h))*0.80, ${lin('#14224a')}*0.8, smoothstep(0.0, 0.7, uHour)), k*mix(0.55, 0.40, uHour));
}
vec3 dusk(vec3 d){
  vec3 up = sky(vec3(d.x, abs(d.y), d.z)); float x = d.x/max(abs(d.z), 0.05), top = isle(x), y = d.y/max(abs(d.z), 0.05), ld = step(1e-4, top)*step(d.z, -0.2);
  if (d.y > 0.0) return mix(up, ${lin('#1c2750')}*mix(1.0, 0.30, uHour), smoothstep(top + 0.004, top - 0.005, y)*ld*0.90);
  float q = -y, far = smoothstep(0.0, 0.085, q); vec2 p = vec2(d.x, d.z)/max(-d.y, 0.012); float w = (noise(p*vec2(0.55, 1.5)) - 0.5)*far, w2 = (noise(p*vec2(1.3, 4.2) + 9.0) - 0.5)*far; vec3 r = normalize(vec3(d.x + (w + w2*0.5)*0.09, max(-d.y*0.80 + 0.012 + w*0.050 + w2*0.034, 0.003), d.z));
  vec3 c = sky(r)*mix(0.72, 0.20, smoothstep(0.0, 0.30, q))*vec3(0.74, 0.88, 1.0); c = mix(c, ${lin('#101d42')}*mix(0.7, 0.25, uHour), smoothstep(top*1.5 + 0.014, top*1.5 - 0.014, q)*0.70*ld); return mix(c, ${lin('#040c22')}, smoothstep(0.03, 0.50, q)*0.82);
}`;

const TRI = () => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };

/** the evening on the six sides of a cube, sharp first, then softer and softer. What stands behind the player is two large soft lamps: a window of cold light high on the left, a warm band low on the right */
export function surroundings(gl, uHour, size = 256) {
  const half = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'), rt = new WebGLCubeRenderTarget(size, { type: half ? HalfFloatType : UnsignedByteType, format: RGBAFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const L = LANTERNS.map(l => `c += vec3(${l.c.map(v => v.toFixed(3)).join()})*${(l.k * 0.8).toFixed(3)}*smoothstep(${(l.r * 2.0 + 0.006).toFixed(4)}, 0.0, length(q - vec2(${l.x.toFixed(4)}, ${l.y.toFixed(4)})));`).join('\n');
  const m = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uSide: { value: 0 }, uSize: { value: size }, uHour }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `uniform int uSide; uniform float uSize; ${NOISE} ${DUSK}
void main(){ vec2 s = gl_FragCoord.xy/uSize*2.0 - 1.0; vec3 d = uSide == 0 ? vec3(1.0, -s.y, -s.x) : uSide == 1 ? vec3(-1.0, -s.y, s.x) : uSide == 2 ? vec3(s.x, 1.0, s.y) : uSide == 3 ? vec3(s.x, -1.0, -s.y) : uSide == 4 ? vec3(s.x, -s.y, 1.0) : vec3(-s.x, -s.y, -1.0); d = normalize(d); vec3 c = dusk(d);
  if (d.z < -0.2) { vec2 q = d.xy/-d.z; ${L} }
  vec3 a = normalize(vec3(-0.62, 0.66, 0.42)), u = normalize(cross(vec3(0.0, 1.0, 0.0), a)), v = cross(a, u); float f = dot(d, a); if (f > 0.1) { vec2 q = vec2(dot(d, u), dot(d, v))/f; q.x += q.y*0.12; vec2 e = abs(q) - vec2(0.20, 0.34); c += vec3(0.62, 0.80, 1.0)*7.5*smoothstep(0.05, -0.05, max(e.x, e.y))*(0.8 + 0.4*q.y); }
  a = normalize(vec3(0.86, 0.10, 0.50)); u = normalize(cross(vec3(0.0, 1.0, 0.0), a)); v = cross(a, u); f = dot(d, a); if (f > 0.1) { vec2 q = vec2(dot(d, u), dot(d, v))/f, e = abs(q) - vec2(0.045, 0.55); c += vec3(1.0, 0.66, 0.42)*3.6*smoothstep(0.03, -0.03, max(e.x, e.y)); }
  if (d.z > 0.3) { vec2 q = d.xy/d.z; float e = dot(q, vec2(-0.82, 0.57)); c += vec3(0.50, 0.70, 1.0)*(0.85*smoothstep(-0.006, 0.012, e)*smoothstep(0.26, 0.02, e) + 0.42*smoothstep(-0.062, -0.052, e)*smoothstep(-0.026, -0.036, e))*smoothstep(1.1, 0.3, length(q)); }
  gl_FragColor = vec4(min(c, vec3(${half ? '12.0' : '1.0'})), 1.0); }` });
  const sc = new Scene(), cam = new OrthographicCamera(), t = new Mesh(TRI(), m); t.frustumCulled = false; sc.add(t);
  return { texture: rt.texture, paint() { const mip = rt.texture.generateMipmaps, was = gl.getRenderTarget(); for (let i = 0; i < 6; i++) { rt.texture.generateMipmaps = mip && i === 5; m.uniforms.uSide.value = i; gl.setRenderTarget(rt, i); gl.render(sc, cam); } rt.texture.generateMipmaps = mip; gl.setRenderTarget(was); return this; } }.paint();
}

/** what is seen behind: the evening itself, darker towards the edges of the picture. uGlow = the light that the scene throws in the air: x, y on the screen, how wide, how strong */
export function backdrop(U) {
  const m = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: `varying vec3 vD; varying vec2 vS; void main(){ vec4 a = inverse(projectionMatrix)*vec4(position.xy, 1.0, 1.0); vD = mat3(inverse(viewMatrix))*(a.xyz/a.w); vS = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `varying vec3 vD; varying vec2 vS; uniform vec4 uGlow; uniform vec3 uGlowC; uniform float uRatio, uDim, uTime; ${NOISE} ${DUSK} ${SHOW}
/** stars: one here and there in a net of cells, none in the haze of the horizon */
float stars(vec3 d){ vec2 p = d.xy/max(-d.z, 0.2)*62.0, i = floor(p), f = fract(p) - 0.5; float r = hash(i), a = hash(i + 7.0); vec2 o = vec2(hash(i + 3.0), hash(i + 5.0))*0.7 - 0.35; return step(0.72, r)*smoothstep(0.10, 0.0, length(f - o)*(1.0 + 2.2*a))*(0.35 + 0.9*a*a)*(0.78 + 0.22*sin(uTime*(1.0 + 2.0*a) + r*40.0)); }
void main(){ vec3 D = normalize(vD), c = dusk(D); if (uHour > 0.2 && D.y > 0.02) c += vec3(0.72, 0.82, 1.0)*stars(D)*smoothstep(0.25, 0.95, uHour)*smoothstep(0.03, 0.22, D.y)*0.55; vec2 q = (vS - uGlow.xy)*vec2(min(uRatio, 1.0), 1.0/max(uRatio, 1.0)); c += uGlowC*uGlow.w*exp(-dot(q, q)/(uGlow.z*uGlow.z)); vec2 e = vS*vec2(0.62, 0.60); c *= 1.0 - 0.42*smoothstep(0.35, 1.25, dot(e, e)*1.6); c *= 1.0 - uDim; gl_FragColor = show(c, 1.0); }` });
  const b = new Mesh(TRI(), m); b.frustumCulled = false; b.renderOrder = -10; return b;
}

/** the far lanterns: discs of light as a lens draws what it does not look at, and their long reflections on the sea */
export function lanterns(U) {
  const n = LANTERNS.length, g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n * 2;
  const a = new Float32Array(n * 8), c = new Float32Array(n * 8); LANTERNS.forEach((l, i) => { a.set([l.x, l.y, l.r, 0], i * 4); c.set([...l.c.map(v => v * l.k), l.p], i * 4); a.set([l.x, -0.006 - Math.abs(l.y) * 0.9 - l.r * 4, l.r, 1], (n + i) * 4); c.set([...l.c.map(v => v * l.k * 0.30), l.p + 1], (n + i) * 4); }); g.setAttribute('aA', new InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new InstancedBufferAttribute(c, 4));
  const m = new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: AdditiveBlending, uniforms: U, vertexShader: `attribute vec4 aA, aC; varying vec2 vQ; varying vec3 vC; varying float vS; uniform float uTime, uHour; void main(){ vQ = position.xy; vS = aA.w; float tw = 0.80 + 0.20*sin(uTime*(0.7 + fract(aC.w)*1.3) + aC.w*5.0); vC = aC.rgb*tw*mix(0.85, 1.25, uHour); vec2 s = aA.w > 0.5 ? vec2(aA.z*(0.75 + 0.1*sin(uTime*1.7 + aC.w)), aA.z*5.0) : vec2(aA.z); vec3 d = vec3(aA.xy + position.xy*s, -1.0); gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*d*50.0, 1.0); }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vS; uniform float uTime, uDim; void main(){ float r = length(vQ), f = fwidth(r)*1.2 + 0.03, k = vS > 0.5 ? exp(-vQ.x*vQ.x*4.0)*smoothstep(1.0, 0.0, abs(vQ.y))*(0.7 + 0.3*sin(vQ.y*9.0 + uTime*2.0)) : smoothstep(1.0, 1.0 - f - 0.14, r)*(0.55 + 0.45*r*r*r); gl_FragColor = vec4(vC*k*0.85*(1.0 - uDim), 1.0); }` });
  const b = new Mesh(g, m); b.frustumCulled = false; b.renderOrder = -9; return b;
}
export const ratio = () => new Vector2(innerWidth, innerHeight);
