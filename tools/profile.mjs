// Where the processor time goes. const stop = await record(cdp); ... ; console.log(await stop(20)) : the heaviest functions, alone and with everything they call
export async function record(cdp, every = 400) {
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: every }); await cdp.send('Profiler.start');
  return async (n = 20) => {
    const { profile: P } = await cdp.send('Profiler.stop'), N = new Map(P.nodes.map(x => [x.id, { ...x, self: 0 }])), self = {}, all = {}; P.samples.forEach((id, i) => { N.get(id).self += (P.timeDeltas[i + 1] || 0) / 1000; });
    const walk = (x, up, above) => { const f = x.callFrame.functionName, k = f || `(inside ${above})`, first = !up.has(k); let t = x.self; self[k] = (self[k] || 0) + x.self; if (first) up.add(k); for (const c of x.children || []) t += walk(N.get(c), up, f || above); if (first) { up.delete(k); all[k] = (all[k] || 0) + t; } return t; }; walk(N.get(P.nodes[0].id), new Set(), 'page');
    const top = o => Object.entries(o).filter(([k]) => !/^\((root|program|idle)\)$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(' · '); return `alone (ms): ${top(self)}\nwith what they call (ms): ${top(all)}`;
  };
}
