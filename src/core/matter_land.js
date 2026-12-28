// The matters of the ground. How a layer is written: see matter.js. Colours are what the eye sees at noon, before any light.
/** plates of broken stone. x: distance to the nearest edge, y: a number of the plate, z: how it leans (-0.5 .. 0.5) */
const SHARD = `vec4 shard(vec2 p, vec2 P, float s){ vec2 q = p*P, i = floor(q), f = q - i, m = vec2(0.0), g = vec2(0.0); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = mod(i + o, P); vec2 r = o + h3(vec3(k, s)).xy*0.84 + 0.08 - f; float d = max(abs(r.x + r.y*0.28), abs(r.y - r.x*0.22))*0.7 + length(r)*0.3; if (d < a) { b = a; a = d; m = r; g = k; } else if (d < b) b = d; } vec3 t = h3(vec3(g, s + 1.0)); return vec4(b - a, t.x, clamp(dot(m, t.yz - 0.5), -0.5, 0.5), t.z); }`;
export const LAND = {
  // limestone cliff: a massive stone split by upright cracks into plates that lie at slightly different depths, a few broken joints of beds, holes of the rain, grey tears, rust in some places. v is the height
  rock: { tile: 9, relief: 0.95, rough: [0.96, 0.84], far: [0.399, 0.36, 0.284], glsl: `${SHARD}
    void layer(vec2 p, out float h, out vec3 c){ vec2 k = vec2(fbmT(p*4.0, 4.0, 1.0, 5), fbmT(p*4.0, 4.0, 2.0, 5)), w = p + k*0.022; float wide = fbmT(p*2.0, 2.0, 40.0, 4), mid = fbmT(p*7.0, 7.0, 41.0, 5), fine = fbmT(p*26.0, 26.0, 30.0, 5);
      vec4 a = shard(w, vec2(6.0, 2.0), 3.0), b = shard(w + k*0.012, vec2(12.0, 5.0), 5.0), d = shard(p + k.yx*0.012, vec2(34.0, 29.0), 7.0);
      float open = smoothstep(0.02, 0.30, fbmT(p*3.0, 3.0, 62.0, 3) + (a.w - 0.5)*0.45), fis = smoothstep(0.055, 0.0, a.x + mid*0.06)*open + smoothstep(0.05, 0.0, b.x + fine*0.06)*0.30*smoothstep(0.0, 0.3, mid + wide*0.5);
      float yb = w.y*3.0 + k.x*0.10, lay = floor(yb), joint = smoothstep(0.022, 0.0, abs(fract(yb) - 0.35 - 0.3*h3(vec3(mod(lay, 3.0), 9.0, 1.0)).x))*smoothstep(-0.02, 0.22, fbmT(p*5.0, 5.0, 63.0, 3));
      float pit = smoothstep(0.32, 0.08, cells(w*21.0, 21.0, 60.0).x)*smoothstep(0.12, 0.42, wide + mid*0.7), lam = fbmV(w*vec2(4.0, 62.0), vec2(4.0, 62.0), 50.0, 3);
      h = 0.44 + (a.y - 0.5)*0.26 + a.z*0.20 + (b.y - 0.5)*0.13 + b.z*0.12 + (d.y - 0.5)*0.045 + d.z*0.05 + mid*0.12 + fine*0.10 + lam*0.035 - fis*0.30 - joint*0.16 - pit*0.10 ;
      c = mix(vec3(0.63, 0.595, 0.53), vec3(0.775, 0.745, 0.675), sat(0.5 + wide*0.9 + (b.y - 0.5)*0.30 + (a.y - 0.5)*0.25)); c = mix(c, vec3(0.72, 0.58, 0.41), sat(smoothstep(0.10, 0.52, fbmT(p*3.0, 3.0, 70.0, 5) + fis*0.15)*0.62)); float tear = smoothstep(0.08, 0.46, fbmV(p*vec2(16.0, 2.0) + k*0.7, vec2(16.0, 2.0), 71.0, 4) + wide*0.15); c = mix(c, vec3(0.475, 0.475, 0.46), tear*0.55);
      c *= 1.0 - 0.50*fis - 0.30*joint - 0.26*pit; c *= 0.98 + fine*0.34 + mid*0.12 + (d.y - 0.5)*0.07; }` },
  // broken stones that have fallen from the cliff, pebbles of the beach: every size, lying over one another
  scree: { tile: 3.2, relief: 0.16, rough: [0.96, 0.86], far: [0.319, 0.276, 0.203], glsl: `
    void layer(vec2 p, out float h, out vec3 c){ float n = fbmT(p*4.0, 4.0, 1.0, 4), f = fbmT(p*70.0, 70.0, 2.0, 3); h = 0.10 + n*0.1 + f*0.05; c = vec3(0.40, 0.35, 0.285)*(1.0 + f*0.5);
      for (int i = 0; i < 6; i++) { float N = i < 2 ? 9.0 : i < 4 ? 19.0 : 37.0; vec4 s = stones(p + 0.013*vec2(fbmT(p*20.0, 20.0, 5.0, 2), fbmT(p*20.0, 20.0, 6.0, 2)), N, 10.0 + float(i)*3.0, i < 2 ? 0.55 : 0.85); float H = 0.12 + n*0.10 + min(s.x*1.25, 0.85 + s.x*0.12)*(i < 2 ? 0.62 : i < 4 ? 0.40 : 0.24); if (s.x > 0.0 && H > h) { h = H; c = mix(mix(vec3(0.52, 0.49, 0.44), vec3(0.76, 0.725, 0.65), s.y), vec3(0.68, 0.55, 0.41), step(0.80, s.z)*0.6)*(0.86 + f*0.35 + s.x*0.16); } } }` },
  // meadow seen from above: short blades over one another, some of them dry
  grass: { tile: 2.4, relief: 0.10, rough: [0.95, 0.8], far: [0.055, 0.075, 0.014], glsl: `
    void layer(vec2 p, out float h, out vec3 c){ float n = fbmT(p*3.0, 3.0, 4.0, 4); h = 0.06; c = vec3(0.215, 0.245, 0.11);
      for (int l = 0; l < 4; l++) { float N = 30.0 + float(l)*13.0, lift = float(l)*0.10; vec2 q = p*N, i = floor(q), f = q - i;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = wrap(i + o, N); vec3 a = h3(vec3(k, 10.0 + float(l))), b = h3(vec3(k, 30.0 + float(l))); float g = a.z*6.2831853, len = 0.62 + 0.38*b.x; vec2 d = vec2(cos(g), sin(g)), m = f - o - a.xy*0.9; float t = clamp(dot(m, d)/len, 0.0, 1.0), bend = (b.y - 0.5)*0.5*t*t; vec2 s = m - d*t*len - vec2(-d.y, d.x)*bend; float w = (0.115 - 0.085*t)*(0.75 + 0.5*b.z), z = length(s) - w;
          float H = 0.10 + lift + t*(0.42 + 0.20*b.x) - length(s)*0.5 + n*0.08; if (z < 0.0 && H > h) { h = H; vec3 green = mix(vec3(0.255, 0.335, 0.135), vec3(0.43, 0.515, 0.225), b.y); green = mix(green, vec3(0.62, 0.655, 0.36), t*t*0.38); green = mix(green, vec3(0.66, 0.59, 0.38), step(0.90, fract(b.z*7.3 + a.x))*0.75); c = green*(0.72 + 0.30*t + 0.12*(b.x - 0.5)); } } } }` },
  // dry sand: ripples left by the wind, grains of several colours, crumbs of shell
  sand: { tile: 3.2, relief: 0.05, rough: [0.96, 0.92], far: [0.543, 0.429, 0.244], glsl: `
    void layer(vec2 p, out float h, out vec3 c){ float n = fbmT(p*3.0, 3.0, 1.0, 4), m = fbmT(p*9.0, 9.0, 2.0, 4), a = 6.2831853*(p.y*13.0 + p.x*2.0) + n*5.0 + m*2.0, k = smoothstep(-0.25, 0.35, fbmT(p*2.0, 2.0, 7.0, 3)); float rip = pow(0.5 + 0.5*sin(a), 1.7), g = h3(vec3(floor(p*512.0), 3.0)).x, g2 = fbmT(p*90.0, 90.0, 5.0, 2);
      h = 0.40 + rip*0.20*k + n*0.35 + m*0.14 + g2*0.07; c = vec3(0.80, 0.715, 0.55)*(0.95 + n*0.14 + g2*0.16 + (rip - 0.5)*0.05*k); c = mix(c, vec3(0.46, 0.38, 0.30), step(0.93, g)*0.55); c = mix(c, vec3(0.95, 0.92, 0.86), step(g, 0.05)*0.55);
      vec4 s = stones(p, 17.0, 20.0, 0.10); h += s.x*0.22; c = mix(c, mix(vec3(0.90, 0.86, 0.78), vec3(0.62, 0.52, 0.44), s.y), step(0.001, s.x)*0.9); }` },
  // trodden earth with stones set in it
  earth: { tile: 2.8, relief: 0.07, rough: [0.96, 0.84], far: [0.297, 0.222, 0.142], glsl: `
    void layer(vec2 p, out float h, out vec3 c){ float n = fbmT(p*4.0, 4.0, 1.0, 5), m = fbmT(p*16.0, 16.0, 2.0, 4); h = 0.30 + n*0.30 + m*0.12; c = mix(vec3(0.51, 0.42, 0.315), vec3(0.655, 0.56, 0.43), sat(0.5 + n*0.9 + m*0.5));
      for (int i = 0; i < 4; i++) { float N = i == 0 ? 7.0 : i == 1 ? 13.0 : i == 2 ? 27.0 : 46.0; vec4 s = stones(p, N, 10.0 + float(i)*3.0, i == 0 ? 0.30 : i == 1 ? 0.36 : 0.40); float H = 0.25 + n*0.28 + s.x*(i == 0 ? 0.42 : i == 1 ? 0.30 : 0.17); if (s.x > 0.0 && H > h) { h = H; c = mix(mix(vec3(0.66, 0.62, 0.55), vec3(0.50, 0.46, 0.41), s.y), vec3(0.72, 0.60, 0.46), step(0.75, s.z)*0.6)*(0.86 + m*0.3 + s.x*0.14); } } }` },
  // cushions of moss
  moss: { tile: 1.6, relief: 0.07, rough: [0.97, 0.93], far: [0.08, 0.103, 0.01], glsl: `
    void layer(vec2 p, out float h, out vec3 c){ vec2 w = p + vec2(fbmT(p*5.0, 5.0, 1.0, 3), fbmT(p*5.0, 5.0, 2.0, 3))*0.04; float a = cells(w*7.0, 7.0, 4.0).x, b = cells(w*17.0, 17.0, 5.0).x, f = fbmT(p*60.0, 60.0, 6.0, 3), n = fbmT(p*3.0, 3.0, 8.0, 4); h = 0.75 - a*a*0.50 - b*b*0.22 + f*0.16; c = mix(vec3(0.21, 0.27, 0.085), vec3(0.475, 0.51, 0.175), sat(h*1.15 - 0.15 + n*0.6)); c = mix(c, vec3(0.55, 0.50, 0.24), smoothstep(0.15, 0.6, n)*0.4)*(0.9 + f*0.6); }` },
};
