// The first look of a chapter: the camera passes by the person who welcomes us, comes close enough for a wave of the hand, then goes on to the lesson.
import { THREE } from '../core/kit.js';

/** p = somebody of the crew ; yaw = from which side we meet him (0 = from the sea, as the lessons are seen) ; room = how much of the place is seen beside him */
export async function meet(ctx, S, p, { yaw = p.rotation.y * 0.65, dur = 1.3, hold = 0.55, room = ctx.portrait ? 0.62 : 1.5, pitch = 0.03, tall = 1 } = {}) {
  if (ctx.app.reduced) return; // less motion: straight to the lesson
  ctx.stage.updateWorldMatrix(true, true); const h = ctx.stage.worldToLocal(p.headAt(new THREE.Vector3())), y = h.y * 1.10, at = [h.x + (ctx.portrait ? 0 : Math.cos(yaw) * y * 0.42), y * (0.5 + 0.10 / tall), h.z - (ctx.portrait ? 0 : Math.sin(yaw) * y * 0.42)];
  const eyes = ctx.on(() => p.look('camera')); ctx.wait(dur * 0.12).then(() => p.emote('wave'), () => {}); await S.frame([{ at, w: y * room, h: y * 0.92 * tall }], { dur, yaw, pitch, fov: 30, big: 9, soft: 0.7 }); await ctx.wait(hold); eyes(); p.look(null);
}
