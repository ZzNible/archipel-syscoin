// Sending something to somebody: a link that plays again what was done, or a picture. Nothing goes through a server: the phone's own share sheet, or the clipboard.
//   give(ui, { text, url })                    a link
//   card(S, ui, { title, big, small, ... })    the scene as it stands, 1080 x 1350, with a few words, as a picture to send or to keep
import { WebGLRenderTarget } from 'three';
const phone = matchMedia('(pointer: coarse)').matches;
export async function give(ui, { text, url }) {
  if (phone && navigator.share) { try { await navigator.share({ text, url }); return true; } catch (e) { if (e?.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { const a = document.createElement('textarea'); a.value = `${text} ${url}`; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch { /* nothing more to try */ } a.remove(); } ui.toast('copied'); return true;
}
/** draws the scene apart, larger than the screen, and hands it over as a canvas */
export function picture(S, { w = 1080, h = 1350, shape, words, top = 170, bottom = 210, sky = 0.80 }) {
  const gl = S.gl, rt = new WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true }), was = { w: S.w, h: S.h, want: { ...S.want }, yaw: S.yaw }, k = 540 / 390;
  S.w = w; S.h = h; S.yaw = 0; S.want = { ...S.want, ...shape(), top, bottom, left: 50, right: 50, sky }; S.fit(); S.before?.(); gl.setRenderTarget(rt); gl.clear(); gl.render(S.scene, S.cam); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); rt.dispose(); Object.assign(S, { w: was.w, h: was.h, yaw: was.yaw }); S.want = was.want; S.fit();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let r = 0; r < h; r++) im.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); words?.(x, k, w, h); return c;
}
const F = "'Google Sans Flex Rounded', system-ui, sans-serif";
export const write = (x, s, y, size, { weight = 600, color = '#fff', at = 540, align = 'center' } = {}) => { x.font = `${weight} ${size}px ${F}`; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillStyle = color; x.shadowColor = '#030a1eaa'; x.shadowBlur = size * 0.5; x.fillText(s, at, y); x.shadowBlur = 0; };
export async function card(S, ui, { title, big, small, file, text, url, shape, after }) {
  const c = picture(S, { shape, words: x => { const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#040a1ef2'); g.addColorStop(0.55, '#040a1ec8'); g.addColorStop(1, '#040a1e00'); x.fillStyle = g; x.fillRect(0, 0, 1080, 200); write(x, title, 104, 62, { weight: 700 }); write(x, big, 1224, 66, { weight: 700 }); write(x, small, 1284, 32, { weight: 500, color: '#ffffffd9' }); write(x, url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 1330, 25, { weight: 500, color: '#ffffffa8' }); } }); after?.(); globalThis.__card = globalThis.DEV ? c : null;
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92)), f = new File([blob], file + '.jpg', { type: 'image/jpeg' }); if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${text} ${url}` }); return c; } catch (e) { if (e?.name === 'AbortError') return c; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast('saved'); return c;
}
