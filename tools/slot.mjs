// At most 3 browsers at once on this machine (a number written in <dir>/max changes it for everybody). First come, first served; a session older than HOLD minutes closes when somebody waits.
import fs from 'node:fs'; import os from 'node:os';
const dir = process.env.SLOT_DIR || os.tmpdir() + '/archipel-slots', HOLD = +(process.env.SLOT_HOLD || 12) * 60000;
fs.mkdirSync(dir, { recursive: true });
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };
const drop = f => fs.rmSync(f, { force: true });
const owner = f => { try { return +fs.readFileSync(f, 'utf8') || 0; } catch { return 0; } };
const limit = max => owner(dir + '/max') || max;
/** Tickets of those who wait, oldest first. */
const queue = () => fs.readdirSync(dir).filter(n => n.startsWith('w-')).sort().filter(n => { const p = +n.split('-')[2]; if (alive(p)) return true; drop(`${dir}/${n}`); return false; });
/** Who holds a place, oldest first, without those who are long past their time and do not give way. */
const held = max => Array.from({ length: max }, (_, i) => `${dir}/${i}`).filter(f => fs.existsSync(f)).map(f => [fs.statSync(f).mtimeMs, owner(f)]).filter(x => Date.now() - x[0] < HOLD * 1.2 + 6000).sort((a, b) => a[0] - b[0]).map(x => x[1]);
export async function slot(max = 3) {
  const ticket = `w-${Date.now()}-${process.pid}`, mine = [`${dir}/${ticket}`];
  fs.writeFileSync(mine[0], '');
  process.on('exit', () => mine.forEach(drop));
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(143));
  for (;;) {
    const free = [];
    for (let i = 0; i < limit(max); i++) { const f = `${dir}/${i}`; if (fs.existsSync(f)) { const p = owner(f); if (p && !alive(p)) drop(f); } if (!fs.existsSync(f)) free.push(i); }
    const rank = queue().indexOf(ticket);
    if (rank < free.length) for (const i of free) {
      const f = `${dir}/${i}`;
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); } catch { continue; }
      drop(mine[0]); mine[0] = f;
      const t0 = Date.now();
      setInterval(() => {
        // as many sessions close as people wait, the oldest first
        if (Date.now() - t0 < HOLD || held(limit(max)).indexOf(process.pid) >= queue().length) return;
        console.error(`slot: this session has used its ${HOLD / 60000} minutes and somebody is waiting, so it closes. Nothing is broken: start it again to take a new turn.`);
        process.exit(75);
      }, 4000 + Math.random() * 2000).unref();
      return i;
    }
    await new Promise(r => setTimeout(r, 500));
  }
}
