// For exact numbers: the other test browsers of this machine stand still for a moment, then go on where they were.
//   const go = await alone({ mark }); ... one short measure ...; go();
// 45 s at most, even if the tool that asked dies in the meantime. One hold at a time on the machine, and the others work at least as long as they have waited before they are stopped again.
// mark: a word of the command line of the browser that measures (the folder of its profile, for instance). With it, a browser that somebody else opens in the meantime waits too.
import fs from 'node:fs'; import os from 'node:os'; import { spawn } from 'node:child_process';
const wait = ms => new Promise(r => setTimeout(r, ms)), HOLD = /^((\/usr)?(\/bin\/)?bash )?([^ ]*\/)?quiet\.sh /, SHELL = /headless[-_]shell-linux/; let rested = 0, last = 0;
/** all the processes of the machine: number, parent, command line, whether they are stopped, processor time in ms */
const everybody = () => { const L = []; try { for (const d of fs.readdirSync('/proc')) if (/^\d+$/.test(d)) try { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); L.push({ id: +d, up: +f[1], still: f[0] === 'T', gone: f[0] === 'Z', t: (+f[11] + +f[12]) * 10, line: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').replace(/\0/g, ' ') }); } catch { /* gone */ } } catch { /* not a Linux */ } return L; };
const kin = (L, mark) => { const P = new Map(L.map(p => [p.id, p])); return L.filter(p => { for (let i = 0; p && i < 9; i++, p = P.get(p.up)) if (p.line.includes(mark)) return true; return false; }); };
export async function alone({ mark = '', max = 44 } = {}) {
  const held = () => everybody().some(p => HOLD.test(p.line)); await wait(Math.max(0, rested + last - Date.now())); for (let i = 0; i < 400 && held(); i++) await wait(300);
  // It is called quiet.sh so that the holds see each other, and lets go when its input closes, that is when this program ends, whatever the reason. If somebody else holds the browsers at that moment, they are left still until he has finished.
  // Each line it reads is one more process to stop.
  const script = `P=$(pgrep -f 'headless[-_]shell-linux' | tr '\\n' ' '); go() { for i in $(seq 180); do pgrep -f '^(/usr)?(/bin/)?bash ([^ ]*/)?quiet[.]sh ' >/dev/null || break; sleep 0.25; done; [ -n "$P" ] && kill -CONT $P 2>/dev/null; }; trap go EXIT; [ -n "$P" ] && kill -STOP $P 2>/dev/null; echo held
    while [ $SECONDS -lt ${max} ]; do read -r -t 1 x; c=$?; if [ $c = 0 ]; then P="$P $x"; kill -STOP $x 2>/dev/null; elif [ $c -lt 128 ]; then break; fi; done`;
  const t0 = Date.now(), p = spawn('bash', ['-c', script, 'x'], { argv0: 'quiet.sh', stdio: ['pipe', 'pipe', 'ignore'] }); p.stdin.on('error', () => {}); await new Promise(ok => { p.stdout.once('data', ok); p.once('exit', ok); });
  // those who come later, unless somebody else is measuring: then this hold has lost, and touches nothing any more
  const late = mark && setInterval(() => { const L = everybody(); if (L.some(q => HOLD.test(q.line) && q.id !== p.pid && q.up !== p.pid)) return clearInterval(late); const mine = new Set(kin(L, mark).map(q => q.id)); for (const q of L) if (SHELL.test(q.line) && !q.still && !q.gone && !mine.has(q.id)) p.stdin.write(q.id + '\n'); }, 400);
  let done = false; const go = () => { if (done) return; done = true; clearInterval(late); p.stdin.end(); last = Date.now() - t0; rested = Date.now(); }; p.once('exit', () => { if (!done) { clearInterval(late); done = true; last = Date.now() - t0; rested = Date.now(); } }); return go;
}
/** the processes of one browser: what each is, its processor time in ms */
export const family = mark => kin(everybody(), mark).map(p => ({ ...p, is: p.line.match(/--type=([\w-]+)/)?.[1] || '' }));
/** asked again and again: is this browser being held by somebody else at this moment? */
export const stopped = mark => { let L = [], at = 0; return () => { if (Date.now() - at > 2000) { at = Date.now(); L = family(mark).map(q => q.id); } return L.some(d => { try { return / T /.test(fs.readFileSync(`/proc/${d}/stat`, 'utf8').replace(/^.*\)/, '')); } catch { return false; } }); }; };
/** the time that all the processors of the machine have worked so far, in ms */
export const busy = () => os.cpus().reduce((a, c) => a + c.times.user + c.times.nice + c.times.sys + c.times.irq, 0);
