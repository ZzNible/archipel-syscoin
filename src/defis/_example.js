// The smallest complete challenge: read it before writing yours. Lanterns rise, each with a hash. Tap those that pass under the bar.
import { THREE, PAL, block } from '../core/kit.js';

const text = {
  fr: { _title: 'Sous la barre', _rule: 'Attrape les lanternes dont le hash passe sous la cible.', _how: 'Touche une lanterne quand elle est assez basse.', _learn: 'Un travail compte seulement si son hash ne dépasse pas la cible.', high: 'Trop haut : au-dessus de la cible, rien ne compte.', gone: 'Trop tard : elle est repartie.' },
  en: { _title: 'Under the bar', _rule: 'Catch the lanterns whose hash is under the target.', _how: 'Tap a lantern when it is low enough.', _learn: 'Work counts only if its hash is not above the target.', high: 'Too high: above the target nothing counts.', gone: 'Too late: it has left.' },
};

export const defi = {
  id: 'forge', status: 'timeless', seconds: 40, medals: [900, 2200, 4200], text,
  async setup(g) {
    const bar = g.add(new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: PAL.btc }))); bar.position.set(0, 4, 0); g.bar = bar;
    await g.cam.frame({ at: [0, 4, 0], w: 16, h: 9, yaw: 0, pitch: 0.06, portrait: { w: 10, h: 14 } }, 1.2);
  },
  async run(g) {
    let next = 0.2; const alive = new Set(), W = g.portrait ? 3.6 : 6;
    const spawn = () => {
      const b = g.add(block('sys')); b.scale.setScalar(0.01); b.position.set(g.range(-W, W), 9, 0); const low = g.range(1.4, 6.4), life = g.ramp(2.6, 1.4), o = { b, t: 0, life, low, done: false }; alive.add(o); g.pop(b, 0.9, 0.25).catch(() => {});
      o.h = g.pick(b, () => { if (o.done) return; const y = b.position.y; if (y > 4) return g.miss('high', { at: b }); o.done = true; g.hit(y < 2 ? 'perfect' : y < 3 ? 'great' : 'good', { at: b }); out(o); }, { tol: 40, hover: false });
    };
    const out = o => { alive.delete(o); o.h.off(); g.vanish(o.b, 0.2).then(() => g.root.remove(o.b)).catch(() => {}); };
    g.on(dt => {
      if (!g.live) return; next -= dt; if (next <= 0 && alive.size < 5) { spawn(); next = g.ramp(1.1, 0.45); }
      for (const o of [...alive]) { o.t += dt; const k = o.t / o.life; o.b.position.y = o.low + (9 - o.low) * Math.pow(Math.abs(1 - k), 1.6); if (k >= 2) { if (o.low < 4 && !o.done) g.miss('gone', { at: o.b, cost: 1 }); out(o); } }
      // what a good player would do now: `in` is the ideal moment, in seconds from now
      const best = [...alive].filter(o => o.low < 4 && o.t < o.life * 1.2).sort((a, b) => a.life - a.t - (b.life - b.t))[0]; g.hint = best ? { tap: best.h, in: Math.max(0, best.life - best.t) } : { wait: true };
    });
    await g.until(() => !g.live);
  },
};
