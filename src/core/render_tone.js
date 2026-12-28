// The film stock of the game. The same curve and the same split toning serve the lens (post.js) and, on light devices, the materials themselves.
import * as THREE from 'three';

export const TONE_GLSL = /* glsl */`
#ifndef SYS_TONE
#define SYS_TONE
// film, with a quarter of a softer curve: the shade stays open and full of colour, the lights do not move
vec3 sysFilm(vec3 x){ return mix((x*(x+0.0245786)-0.000090537) / (x*(0.983729*x+0.4329510)+0.238081), x*1.02/(x+0.56), 0.25); }
// half film stock (hot lights melt to white), half hue-true (a blue stays blue, an amber stays amber); returns 0..1, linear
vec3 sysTone(vec3 c){
  c = max(c, 0.0) * (1.0/0.6); float m = max(c.r, max(c.g, c.b));
  vec3 a = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777) * c;
  a = clamp(mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602) * sysFilm(a), 0.0, 1.0);
  float t = clamp(sysFilm(vec3(m)).x, 0.0, 1.0); vec3 k = c * (t / max(m, 1e-4)); k = mix(k, vec3(t), smoothstep(1.6, 9.0, m)*0.6);
  return mix(a, k, 0.42);
}
// g is close to what the eye sees (square root of light). lo and hi are the tints of shadows and lights, k = contrast, s = saturation, tint of the whole
vec3 sysGrade(vec3 g, vec3 lo, vec3 hi, float k, float s){
  float l = dot(g, vec3(0.30,0.59,0.11)); g = max(mix(vec3(l), g, s), 0.0); g = mix(g, g*g*(3.0-2.0*g), k);
  float d = 1.0-l; return clamp(g*mix(vec3(1.0), hi, smoothstep(0.30,0.95,l)) + lo*d*d*d, 0.0, 1.0);
}
#endif
`;
/** default grade, also the constant one of the "low" level */
export const GRADE = { lo: [0.002, 0.003, 0.006], hi: [1.008, 1.0, 0.988], k: 0.24, s: 1.13 };
const v = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`;
const C = THREE.ShaderChunk, EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
if (C.tonemapping_pars_fragment.includes(EMPTY)) C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(EMPTY, `${TONE_GLSL}
vec3 CustomToneMapping( vec3 color ) { vec3 g = sqrt( sysTone( color * toneMappingExposure ) ); g = sysGrade( g, ${v(GRADE.lo)}, ${v(GRADE.hi)}, ${GRADE.k.toFixed(3)}, ${GRADE.s.toFixed(3)} ); return g * g; }`);
else console.warn('tone curve not installed');
