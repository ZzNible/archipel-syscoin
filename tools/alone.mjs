// For exact numbers: the other test browsers of this machine stand still for a moment, then go on where they were.
//   const go = await alone(); ... one short measure ...; go();
// 45 s at most, even if the tool that asked dies in the meantime. One hold at a time on the machine, and the others work at least as long as they have waited before they are stopped again.
import fs from 'node:fs'; import os from 'node:os'; import { spawn, execFileSync } from 'node:child_process';
const wait = ms => new Promise(r => setTimeout(r, ms)), HOLD = '^((/usr)?(/bin/)?bash )?([^ ]*/)?quiet[.]sh ', other = () => { try { return !!execFileSync('pgrep', ['-f', HOLD]).toString().trim(); } catch { return false; } }; let rested = 0, last = 0;
export async function alone(max = 45) {
  await wait(Math.max(0, rested + last - Date.now())); for (let i = 0; i < 400 && other(); i++) await wait(300);
  // It is called quiet.sh so that the holds see each other, and lets go when its input closes, that is when this program ends, whatever the reason. If somebody else holds the browsers at that moment, they are left still until he has finished
  const free = `for i in $(seq 180); do pgrep -f '^(/usr)?(/bin/)?bash ([^ ]*/)?quiet[.]sh ' >/dev/null || break; sleep 0.25; done; [ -n "$P" ] && kill -CONT $P 2>/dev/null`;
  const t0 = Date.now(), p = spawn('bash', ['-c', `P=$(pgrep -f 'headless[-_]shell-linux' | tr '\\n' ' '); go() { ${free}; }; trap go EXIT; [ -n "$P" ] && kill -STOP $P 2>/dev/null; echo held; timeout ${max} cat`, 'x'], { argv0: 'quiet.sh', stdio: ['pipe', 'pipe', 'ignore'] });
  await new Promise(ok => { p.stdout.once('data', ok); p.once('exit', ok); }); let done = false; return () => { if (done) return; done = true; p.stdin.end(); last = Date.now() - t0; rested = Date.now(); };
}
/** the processes of one browser (mark: a word of its command line, or of one of its parents'): what each is, its processor time in ms, and whether somebody has stopped it */
export const family = mark => {
  try {
    const P = new Map(); for (const d of fs.readdirSync('/proc')) if (/^\d+$/.test(d)) try { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '), c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); P.set(+d, { id: d, up: +f[1], still: f[0] === 'T', t: (+f[11] + +f[12]) * 10, is: c.match(/--type=([\w-]+)/)?.[1] || '', mine: c.includes(mark) }); } catch { /* gone */ }
    const ours = p => { for (let i = 0; p && i < 9; i++, p = P.get(p.up)) if (p.mine) return true; return false; }; return [...P.values()].filter(ours);
  } catch { return []; }
};
/** asked again and again: is this browser being held by somebody else at this moment? */
export const stopped = mark => { let L = [], at = 0; return () => { if (Date.now() - at > 2000) { at = Date.now(); L = family(mark).map(q => q.id); } return L.some(d => { try { return / T /.test(fs.readFileSync(`/proc/${d}/stat`, 'utf8').replace(/^.*\)/, '')); } catch { return false; } }); }; };
/** the time that all the processors of the machine have worked so far, in ms */
export const busy = () => os.cpus().reduce((a, c) => a + c.times.user + c.times.nice + c.times.sys + c.times.irq, 0);
