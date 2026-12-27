// The matters of the ground. How a layer is written: see matter.js. Colours are what the eye sees at noon, before any light.
export const LAND = {
  // limestone cliff: beds of unequal thickness, broken into blocks, thin laminae, holes, rust in some beds, grey where water runs. v is the height
  rock: { tile: 9, relief: 0.75, glsl: `
    void layer(vec2 p, out float h, out vec3 c, out float r){ vec2 w = p + vec2(fbmT(p*3.0, 3.0, 1.0, 5)*0.045, fbmT(p*3.0, 3.0, 2.0, 5)*0.030); vec4 e = course(w, 9.0, 0.78, 3.0, 5.0, 3.0); vec3 q = h3(vec3(e.z, 5.0, 2.0)), b = h3(vec3(e.w, e.z, 11.0));
      float fine = fbmT(p*22.0, 22.0, 30.0, 5), wide = fbmT(p*2.0, 2.0, 40.0, 4), mid = fbmT(p*7.0, 7.0, 41.0, 4), lam = fbmV(w*vec2(5.0, 54.0), vec2(5.0, 54.0), 50.0, 4);
      float edge = min(e.x*0.55, e.y*1.1) + mid*0.012 + fine*0.006, face = smoothstep(0.0, 0.026, edge), pit = smoothstep(0.36, 0.10, cells(w*24.0, 24.0, 60.0).x)*smoothstep(0.05, 0.4, wide + mid*0.6);
      h = 0.20 + (q.x*0.30 + b.x*0.17)*mix(0.72, 1.0, face) + face*0.15 + mid*0.16 + fine*0.13 + lam*0.085 - pit*0.12;
      c = mix(vec3(0.60, 0.555, 0.48), vec3(0.735, 0.695, 0.615), sat(q.y*0.75 + b.y*0.35 + mid*0.6)); c = mix(c, vec3(0.70, 0.55, 0.38), sat(step(0.72, q.z)*0.55 + smoothstep(0.1, 0.55, wide - lam*0.4)*0.30)); c = mix(c, vec3(0.49, 0.485, 0.46), smoothstep(0.02, 0.5, fbmV(w*vec2(18.0, 3.0), vec2(18.0, 3.0), 70.0, 4) - wide*0.3)*0.50);
      c *= mix(0.60, 1.0, smoothstep(-0.004, 0.022, edge)); c *= 1.0 - pit*0.35; c *= 0.96 + fine*0.34 + lam*0.16; r = 0.92 - 0.06*fine; }` },
  // meadow seen from above: short blades over one another, some of them dry
  grass: { tile: 2.4, relief: 0.10, glsl: `
    void layer(vec2 p, out float h, out vec3 c, out float r){ float n = fbmT(p*3.0, 3.0, 4.0, 4); h = 0.06; c = vec3(0.17, 0.19, 0.085); 
      for (int l = 0; l < 4; l++) { float N = 20.0 + float(l)*9.0, lift = float(l)*0.10; vec2 q = p*N, i = floor(q), f = q - i;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = wrap(i + o, N); vec3 a = h3(vec3(k, 10.0 + float(l))), b = h3(vec3(k, 30.0 + float(l))); float g = a.z*6.2831853, len = 0.62 + 0.38*b.x; vec2 d = vec2(cos(g), sin(g)), m = f - o - a.xy*0.9; float t = clamp(dot(m, d)/len, 0.0, 1.0), bend = (b.y - 0.5)*0.5*t*t; vec2 s = m - d*t*len - vec2(-d.y, d.x)*bend; float w = (0.115 - 0.085*t)*(0.75 + 0.5*b.z), z = length(s) - w;
          float H = 0.10 + lift + t*(0.42 + 0.20*b.x) - length(s)*0.5 + n*0.08; if (z < 0.0 && H > h) { h = H; vec3 green = mix(vec3(0.255, 0.335, 0.135), vec3(0.43, 0.515, 0.225), b.y); green = mix(green, vec3(0.62, 0.655, 0.36), t*t*0.55); green = mix(green, vec3(0.69, 0.61, 0.39), step(0.90, fract(b.z*7.3 + a.x))*0.75); c = green*(0.62 + 0.42*t + 0.12*(b.x - 0.5)); } } }
      r = 0.86; }` },
  // dry sand: ripples left by the wind, grains of several colours, crumbs of shell
  sand: { tile: 3.2, relief: 0.05, glsl: `
    void layer(vec2 p, out float h, out vec3 c, out float r){ float n = fbmT(p*3.0, 3.0, 1.0, 4), m = fbmT(p*9.0, 9.0, 2.0, 4), a = 6.2831853*(p.y*13.0 + p.x*2.0) + n*5.0 + m*2.0, k = smoothstep(-0.25, 0.35, fbmT(p*2.0, 2.0, 7.0, 3)); float rip = pow(0.5 + 0.5*sin(a), 1.7), g = h3(vec3(floor(p*512.0), 3.0)).x, g2 = fbmT(p*90.0, 90.0, 5.0, 2);
      h = 0.40 + rip*0.20*k + n*0.35 + m*0.14 + g2*0.07; c = vec3(0.80, 0.715, 0.55)*(0.95 + n*0.14 + g2*0.16 + (rip - 0.5)*0.05*k); c = mix(c, vec3(0.46, 0.38, 0.30), step(0.93, g)*0.55); c = mix(c, vec3(0.95, 0.92, 0.86), step(g, 0.05)*0.55);
      vec4 s = stones(p, 17.0, 20.0, 0.10); h += s.x*0.22; c = mix(c, mix(vec3(0.90, 0.86, 0.78), vec3(0.62, 0.52, 0.44), s.y), step(0.001, s.x)*0.9); r = 0.94; }` },
  // trodden earth with stones set in it
  earth: { tile: 2.8, relief: 0.07, glsl: `
    void layer(vec2 p, out float h, out vec3 c, out float r){ float n = fbmT(p*4.0, 4.0, 1.0, 5), m = fbmT(p*16.0, 16.0, 2.0, 4); h = 0.30 + n*0.30 + m*0.12; c = mix(vec3(0.51, 0.42, 0.315), vec3(0.655, 0.56, 0.43), sat(0.5 + n*0.9 + m*0.5));
      for (int i = 0; i < 4; i++) { float N = i == 0 ? 7.0 : i == 1 ? 13.0 : i == 2 ? 27.0 : 46.0; vec4 s = stones(p, N, 10.0 + float(i)*3.0, i == 0 ? 0.30 : i == 1 ? 0.36 : 0.40); float H = 0.25 + n*0.28 + s.x*(i == 0 ? 0.42 : i == 1 ? 0.30 : 0.17); if (s.x > 0.0 && H > h) { h = H; c = mix(mix(vec3(0.66, 0.62, 0.55), vec3(0.50, 0.46, 0.41), s.y), vec3(0.72, 0.60, 0.46), step(0.75, s.z)*0.6)*(0.86 + m*0.3 + s.x*0.14); } }
      r = 0.92; }` },
  // cushions of moss
  moss: { tile: 1.6, relief: 0.07, glsl: `
    void layer(vec2 p, out float h, out vec3 c, out float r){ vec2 w = p + vec2(fbmT(p*5.0, 5.0, 1.0, 3), fbmT(p*5.0, 5.0, 2.0, 3))*0.04; float a = cells(w*7.0, 7.0, 4.0).x, b = cells(w*17.0, 17.0, 5.0).x, f = fbmT(p*60.0, 60.0, 6.0, 3), n = fbmT(p*3.0, 3.0, 8.0, 4); h = 0.75 - a*a*0.50 - b*b*0.22 + f*0.16; c = mix(vec3(0.21, 0.27, 0.085), vec3(0.475, 0.51, 0.175), sat(h*1.15 - 0.15 + n*0.6)); c = mix(c, vec3(0.55, 0.50, 0.24), smoothstep(0.15, 0.6, n)*0.4)*(0.9 + f*0.6); r = 0.95; }` },
};
