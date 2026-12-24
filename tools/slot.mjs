// At most 3 browsers at once on this machine: the others wait for their turn.
import fs from 'node:fs'; import os from 'node:os';
const dir = os.tmpdir() + '/archipel-slots'; fs.mkdirSync(dir, { recursive: true });
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };
export async function slot(max = 3) { for (;;) { for (let i = 0; i < max; i++) { const f = `${dir}/${i}`; try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => fs.rmSync(f, { force: true })); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(143)); return i; } catch { const p = +fs.readFileSync(f, 'utf8') || 0; if (p && !alive(p)) fs.rmSync(f, { force: true }); } } await new Promise(r => setTimeout(r, 500)); } }
