// Holds the agent processes, so that a restart of the server stops no session (2026-12-27)
// It knows nothing about the agents. Each line goes to the log of its run, and the server reads the log.
import { execFile, spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { createServer } from 'node:net';
import type { Socket } from 'node:net';
import { createInterface } from 'node:readline';

export const VERSION = 1;
export type Order =
  | { do: 'start'; id: string; argv: string[]; cwd: string; env: Record<string, string>; log: string }
  | { do: 'send' | 'mark'; id: string; text: string } | { do: 'end' | 'kill'; id: string } | { do: 'quit' };
export type News = { version: number; alive: string[] } | { id: string; alive: boolean };
interface Held { child: ChildProcess; log: string; done: boolean }

function serve(address: string) {
  const held = new Map<string, Held>(), servers = new Set<Socket>();
  const tell = (news: News) => { for (const s of servers) s.write(JSON.stringify(news) + '\n'); };
  // The first letter tells the direction: s start, < from the agent, > to the agent, ! error text, m mark, x end.
  const write = (id: string, log: string, kind: string, text: string) => { appendFileSync(log, `${kind} ${Date.now()} ${text}\n`); tell({ id, alive: held.has(id) }); };
  const kill = ({ child }: Held) => { if (process.platform === 'win32') execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {}); else try { process.kill(-child.pid!, 'SIGKILL'); } catch { child.kill('SIGKILL'); } };
  const run = (o: Order) => {
    if (o.do === 'quit') { if (!held.size) process.exit(0); return; }
    if (o.do === 'start') {
      if (held.has(o.id)) return;
      const child = spawn(o.argv[0], o.argv.slice(1), { cwd: o.cwd, env: o.env, windowsHide: true, detached: process.platform !== 'win32' }), h: Held = { child, log: o.log, done: false };
      held.set(o.id, h); write(o.id, o.log, 's', JSON.stringify(o.argv));
      const end = (text: string) => { if (h.done) return; h.done = true; held.delete(o.id); write(o.id, o.log, 'x', text); };
      createInterface({ input: child.stdout! }).on('line', l => write(o.id, o.log, '<', l));
      createInterface({ input: child.stderr! }).on('line', l => write(o.id, o.log, '!', l));
      child.on('error', e => end(e.message)); child.on('close', code => end(String(code ?? 'killed')));
      child.stdin!.on('error', () => {});
      return;
    }
    const h = held.get(o.id); if (!h) return;
    if (o.do === 'mark') write(o.id, h.log, 'm', o.text);
    else if (o.do === 'send') { write(o.id, h.log, '>', o.text); h.child.stdin!.write(o.text + '\n'); }
    else if (o.do === 'kill') kill(h);
    else { h.child.stdin!.end(); setTimeout(() => { if (!h.done) kill(h); }, 6000); }
  };
  let idle: ReturnType<typeof setTimeout> | undefined;
  const rest = () => { clearTimeout(idle); idle = setTimeout(() => { if (!servers.size && !held.size) process.exit(0); rest(); }, 600000); };
  rest();
  createServer(s => {
    servers.add(s); s.write(JSON.stringify({ version: VERSION, alive: [...held.keys()] }) + '\n');
    createInterface({ input: s }).on('line', l => { try { run(JSON.parse(l)); } catch (e) { console.error(e); } });
    s.on('error', () => {}); s.on('close', () => servers.delete(s));
  }).listen(address).on('error', () => process.exit(1));
}
if (process.argv[2] === '--serve') serve(process.argv[3]);
