// Sending something to somebody: a link that plays again what was done, or a picture. Nothing goes through a server: the phone's own share sheet, or the clipboard.
//   give(ui, { text, url })                    a link
//   card(S, ui, { title, big, small, ... })    the scene as it stands, 1080 x 1350, with a few words, as a picture to send or to keep
import { WebGLRenderTarget } from 'three';
import { meta } from './ui.js';
const phone = matchMedia('(pointer: coarse)').matches;
/** a copy shown before the game is online: its links lead nowhere yet, and its frame lets nothing out. It shows what the other person would get */
const preview = !!meta('preview');
export async function give(ui, { text, url }) {
  if (preview) { ui.toast('early'); setTimeout(() => { location.hash = url.split('#')[1] || ''; }, 2600); return true; }
  if (phone && navigator.share) { try { await navigator.share({ text, url }); return true; } catch (e) { if (e?.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { const a = document.createElement('textarea'); a.value = `${text} ${url}`; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* refused as well */ } a.remove(); if (!ok) { prompt('', a.value); return true; } /* the browser's own box shows the link, ready to be copied by hand */ } ui.toast('copied'); return true;
}
/** draws the scene apart, larger than the screen, and hands it over as a canvas */
export function picture(S, { w = 1080, h = 1350, shape, words, top = 170, bottom = 210, left = 50, right = 50, sky = 0.80 }) {
  const gl = S.gl, rt = new WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true }), was = { w: S.w, h: S.h, want: { ...S.want }, yaw: S.yaw }, k = 540 / 390;
  S.w = w; S.h = h; S.yaw = 0; S.want = { ...S.want, ...shape(), top, bottom, left, right, sky }; S.fit(); S.before?.(); gl.setRenderTarget(rt); gl.clear(); gl.render(S.scene, S.cam); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); rt.dispose(); Object.assign(S, { w: was.w, h: was.h, yaw: was.yaw }); S.want = was.want; S.fit();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let r = 0; r < h; r++) im.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); words?.(x, k, w, h); return c;
}
const F = "'Google Sans Flex Rounded', system-ui, sans-serif";
export const write = (x, s, y, size, { weight = 600, color = '#fff', at = 540, align = 'center' } = {}) => { x.font = `${weight} ${size}px ${F}`; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillStyle = color; x.shadowColor = '#030a1eaa'; x.shadowBlur = size * 0.5; x.fillText(s, at, y); x.shadowBlur = 0; };
const draw = (S, { title, big, small, url, shape, sky }) => picture(S, { shape, sky, words: x => { const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#040a1ef2'); g.addColorStop(0.55, '#040a1ec8'); g.addColorStop(1, '#040a1e00'); x.fillStyle = g; x.fillRect(0, 0, 1080, 200); write(x, title, 104, 62, { weight: 700 }); write(x, big, 1224, big.length > 26 ? 54 : 66, { weight: 700 }); write(x, small, 1284, 32, { weight: 500, color: '#ffffffd9' }); write(x, url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 1330, 25, { weight: 500, color: '#ffffffa8' }); } });
/** takes the picture now, for later: a phone shares only what is ready at the moment of the touch */
export const ready = (S, o) => { o.before?.(); const canvas = draw(S, o); o.after?.(); return { canvas, blob: new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.92)) }; };
/** o: { title, big, small, file, text, url, shape }, or { ready } when the picture was taken earlier */
export async function card(S, ui, o) {
  const { file, text, url } = o, r = o.ready || ready(S, o), c = r.canvas; if (globalThis.DEV) globalThis.__card = c;
  if (preview) { const i = new Image(); i.src = c.toDataURL('image/jpeg', 0.92); i.alt = o.big || ''; ui.show_(i, 'early2', [['back', shut => shut(), 1]]); return c; }
  const blob = await r.blob, f = new File([blob], file + '.jpg', { type: 'image/jpeg' }); if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${text} ${url}` }); return c; } catch (e) { if (e?.name === 'AbortError') return c; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast('saved'); return c;
}

/** which kind of film this browser can make, or null */
export const filmKind = () => { const M = globalThis.MediaRecorder; if (!M || !HTMLCanvasElement.prototype.captureStream) return null; return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(k => M.isTypeSupported(k)) || null; };
/** films what the screen shows, upright, 720 x 1280, with a few words on it and the sound of the game. words(x, t) is called at each picture. stop() gives the file */
export function camera(S, sound, words, W = 720, H = 1280) {
  const kind = filmKind(); if (!kind) return null; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { alpha: false }), st = c.captureStream(30), ear = sound?.tap?.(); for (const t of ear?.stream.getAudioTracks() || []) st.addTrack(t);
  const r = new MediaRecorder(st, { mimeType: kind, videoBitsPerSecond: 7e6 }), L = [], t0 = S.t; r.ondataavailable = e => { if (e.data.size) L.push(e.data); };
  const paint = () => { const g = S.gl.domElement, k = Math.max(W / g.width, H / g.height); x.drawImage(g, (W - g.width * k) / 2, (H - g.height * k) / 2, g.width * k, g.height * k); words?.(x, S.t - t0, W, H); }; S.after = paint; paint();
  let on = true; const end = () => { if (!on) return; on = false; S.after = null; ear?.off(); for (const t of st.getTracks()) t.stop(); }; try { r.start(500); } catch (e) { end(); throw e; }
  return { stop: () => new Promise(ok => { S.after = null; r.onstop = () => { end(); ok(new Blob(L, { type: kind.split(';')[0] })); }; r.stop(); }),
    /** somebody leaves in the middle: the camera is put away, nothing is kept. After stop() there is nothing left to do */
    drop() { if (on) { r.onstop = null; if (r.state !== 'inactive') r.stop(); end(); } } };
}
/** shows the film that has just been made, and offers to send it */
export const screen = (ui, blob, name, text, back) => { const v = document.createElement('video'); v.src = URL.createObjectURL(blob); v.loop = v.playsInline = true; ui.show_(v, preview ? 'early2' : '', [...(preview ? [] : [['sendfilm', () => send(ui, blob, name, text), 1]]), ['back', shut => { shut(); URL.revokeObjectURL(v.src); back(); }, preview]]); v.play().catch(() => { v.muted = true; v.play().catch(() => { v.controls = true; }); }); };
/** hands a file over: the share sheet on a phone, a download elsewhere */
export async function send(ui, blob, name, text) { const f = new File([blob], `${name}.${/mp4/.test(blob.type) ? 'mp4' : /webm/.test(blob.type) ? 'webm' : 'jpg'}`, { type: blob.type }); if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text }); return; } catch (e) { if (e?.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast('kept'); }
