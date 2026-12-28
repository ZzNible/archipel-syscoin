// A clock that only moves when the film asks for it. Until start() it is the real one, so that the game can load as usual.
(() => {
  const R = { now: performance.now.bind(performance), set: window.setTimeout.bind(window), clear: window.clearTimeout.bind(window), every: window.setInterval.bind(window), stop: window.clearInterval.bind(window), raf: window.requestAnimationFrame.bind(window), craf: window.cancelAnimationFrame.bind(window), date: Date.now.bind(Date), idle: window.requestIdleCallback?.bind(window) };
  const K = window.__clock = { on: false, t: 0, d0: 0, q: new Map(), rafs: new Map(), id: 1e9, real: R };
  performance.now = () => K.on ? K.t : R.now(); Date.now = () => K.on ? K.d0 + K.t : R.date();
  window.setTimeout = (f, ms = 0, ...a) => { if (!K.on) return R.set(f, ms, ...a); const id = ++K.id; K.q.set(id, { at: K.t + Math.max(0, +ms || 0), f, a }); return id; };
  window.clearTimeout = id => { if (!K.q.delete(id)) R.clear(id); };
  window.setInterval = (f, ms = 0, ...a) => { if (!K.on) return R.every(f, ms, ...a); const id = ++K.id; K.q.set(id, { at: K.t + Math.max(1, +ms || 1), f, a, ms: Math.max(1, +ms || 1) }); return id; };
  window.clearInterval = id => { if (!K.q.delete(id)) R.stop(id); };
  window.requestAnimationFrame = f => { if (!K.on) return R.raf(f); const id = ++K.id; K.rafs.set(id, f); return id; };
  window.cancelAnimationFrame = id => { if (!K.rafs.delete(id)) R.craf(id); };
  if (R.idle) window.requestIdleCallback = f => K.on ? window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 20 }), 1) : R.idle(f);
  K.start = () => { K.t = R.now(); K.d0 = R.date() - K.t; K.on = true; };
  /** moves the clock: every delay that falls due is served in its order, then the callbacks of the picture */
  K.go = ms => { const end = K.t + ms; for (let n = 0; n < 5000; n++) { let k = null, b = null; for (const [i, e] of K.q) if (e.at <= end + 1e-6 && (!b || e.at < b.at)) { k = i; b = e; } if (!b) break; K.t = Math.max(K.t, b.at); if (b.ms) b.at += b.ms; else K.q.delete(k); try { typeof b.f === 'function' && b.f(...b.a); } catch (e) { console.error('timer', e); } } K.t = end; const L = [...K.rafs.values()]; K.rafs.clear(); for (const f of L) try { f(K.t); } catch (e) { console.error('frame', e); } K.css(); };
  /** the movements written in the style sheets follow the same clock */
  const seen = new WeakMap(); K.css = () => { for (const a of document.getAnimations?.() || []) { try { let s = seen.get(a); if (s === undefined) { a.pause(); s = K.t - (+a.currentTime || 0); seen.set(a, s); } const T = a.effect?.getComputedTiming?.().endTime, c = K.t - s; if (T !== undefined && isFinite(T) && c >= T) a.finish(); else a.currentTime = c; } catch { /* already gone */ } } };
  /** lets the promises that are waiting go on */
  K.rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
})();
