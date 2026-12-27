// The thing that is followed from the first second to the last: a block that carries 80 SYS.
import { THREE, PAL, block, textMesh, lum } from '../core/kit.js';

/** what is written on its face, on two lines */
export function label(color = '#ffffff', k = 1.5) {
  const g = new THREE.Group(), L = [['80', 0.72, 0.1], ['SYS', 0.38, -0.265]].map(([s, size, y]) => { const m = textMesh(s, { size, k, weight: 800, color, font: '"Figtree Variable", Figtree, sans-serif' }); m.position.y = y; m.material.depthTest = false; m.renderOrder = 40; g.add(m); return m; });
  /** the ink changes when the block turns to gold */ g.tint = c => L.forEach(m => m.material.color.copy(lum(c, 1))); g.position.z = 0.62; return g;
}
/** the block itself, dark until it is mined */
export function parcel(size = 1) {
  const g = block('sys', size, { logo: false }); g.add(g.sign = label()); g.setGlow(0.2); g.sign.visible = false; return g;
}
export { PAL };
