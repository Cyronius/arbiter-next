// Starts agents on cards, records what they do, and hands a card from one agent to another (2026-12-27)
import { execFile, spawn } from 'node:child_process';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { ArgsOf, Result } from '../core/actions.ts';
import { handoff, merge } from '../core/handoff.ts';
import type { FeedItem } from '../core/handoff.ts';
import type { Entry } from '../core/ledger.ts';
import * as M from '../core/model.ts';
import type { Card, Need, Run, Vendor } from '../core/model.ts';
import { adapter, argv, cleanEnv, program, terminal } from './agents.ts';
import type { Adapter, Event, Setup, Window } from './agents.ts';
import type { App } from './app.ts';
import { Holder } from './holder.ts';

const git = async (folder: string, ...args: string[]) => (await promisify(execFile)('git', ['-C', folder, ...args], { windowsHide: true, timeout: 15000, maxBuffer: 2 ** 24 })).stdout.trimEnd();
interface Live { adapter: Adapter; at: number; busy: Promise<void>; last: string; error: string; rest?: ReturnType<typeof setTimeout>; stopping?: boolean }
interface Line { kind: string; time: number; text: string; end: number }

export class Runs {
  app: App; folder: string; holder: Holder; port = 0; restAfter: number;
  #live = new Map<string, Live>();
  #secret: string;
  #limits: Partial<Record<Vendor, Window[]>>;

  constructor(app: App, folder: string, restAfter = 10 * 60000) {
    this.app = app; this.restAfter = restAfter; this.folder = folder; this.holder = new Holder(folder);
    this.#secret = app.ledger.local('secret', randomBytes(32).toString('hex')); this.#limits = app.ledger.local('limits', {});
    mkdirSync(path.join(folder, 'logs'), { recursive: true });
    this.holder.onNews = async id => { await this.#pump(id); this.#check(id); };
  }
  get #ledger() { return this.app.ledger; }
  log(id: string) { return path.join(this.folder, 'logs', id + '.log'); }
  #run(id: string) { return M.by(this.#ledger.state.runs, id); }
  #mine() { return this.#ledger.state.runs.filter(r => r.machine === this.#ledger.machine && M.isOpen(r)); }

  // Finds the sessions that went on while the server was off.
  async start(port: number) {
    this.port = port; this.limits();
    this.sweep();
    if (!this.#mine().length) return;
    await this.holder.open();
    for (const r of this.#mine()) { this.#attach(r); await this.#pump(r.id); this.#check(r.id); }
  }
  // A deleted card needs no agent.
  sweep() { for (const r of this.#mine()) if (!M.find(this.#ledger.state.cards, r.card)) this.#stop(r).catch(e => console.error(e)); }
  #check(id: string) {
    if (M.find(this.#ledger.state.runs, id)?.state === 'working' && !this.holder.alive.has(id) && !this.#live.get(id)?.stopping) this.#state(id, 'failed', 'The process of this session is gone. The computer or Arbiter stopped.');
  }

  limits() {
    const now = Date.now();
    this.app.machine.limits = (Object.keys(M.VENDORS) as Vendor[]).filter(v => this.#limits[v]).map(v => ({ agent: M.VENDORS[v], windows: this.#limits[v]!.filter(w => w.resetAt > now).map(({ length, used, resetAt }) => ({ length, used, reset: Math.round((resetAt - now) / 60000) })) }));
  }

  // ---- What the user asks for

  async do(act: string, a: any): Promise<Result> {
    if (act === 'run.start') return this.#start(a);
    const run = M.runOf(this.#ledger.state, a.card);
    if (!run) throw new Error('This card has no session.');
    if (run.machine !== this.#ledger.machine) throw new Error(`This session is on ${run.machine}.`);
    if (act === 'run.say') { await this.#say(run, String(a.text).trim()); return {}; }
    if (act === 'run.stop') { await this.#stop(run); return {}; }
    if (act === 'run.terminal') return this.#terminal(run);
    throw new Error(`Arbiter does not know the action “${act}”.`);
  }

  async #start({ card: id, agent, model = '', branch = false, handoff: over = false }: ArgsOf<'run.start'>): Promise<Result> {
    const s = this.#ledger.state, card = M.by(s.cards, id), project = M.by(s.projects, card.project), home = project.folders[this.#ledger.machine], old = M.runOf(s, id);
    if (!(agent in M.VENDORS)) throw new Error('Choose Claude or Codex.');
    if (!home) throw new Error(`${project.name} has no folder on this machine. Open the project and set one.`);
    if (!existsSync(home)) throw new Error(`The folder ${home} does not exist.`);
    if (!program(agent)) throw new Error(`The command “${agent}” is not installed on this machine.`);
    if (old && !over && (old.state === 'working' || old.state === 'idle')) throw new Error('This card already has a session.');
    if (over && old) await this.#stop(old);
    const first = over && old ? await this.handoff(id) : '';
    const place = over && old ? { folder: old.folder, branch: old.branch } : branch ? await this.#branch(home, card) : { folder: home, branch: '' };
    const run: Run = { id: M.newId(card.title), card: id, agent, machine: this.#ledger.machine, ...place, model: model.trim(), session: '', state: 'working', error: '', started: Date.now(), at: Date.now(), pos: Date.now() };
    this.app.change(state => {
      const c = M.by(state.cards, id), lanes = M.boardOf(state, c).lanes, now = M.laneOf(state, c);
      state.runs.push(run); M.passNeeds(c, run.id);
      Object.assign(c, { who: M.VENDORS[agent], machine: run.machine, info: '', at: Date.now() });
      c.path.push(over && old ? `${M.VENDORS[agent]} took over from ${M.VENDORS[old.agent]}` : `${M.VENDORS[agent]} started on ${this.app.machine.name}${place.branch ? `, on the branch ${place.branch}` : ''}`);
      if (now.kind === 'idea' || now.kind === 'queue') M.moveCard(state, id, lanes.find(l => l.kind === 'work')!.id, { override: true, by: 'Arbiter' });
      return {};
    });
    try { await this.#open(run); } catch (e) { this.#state(run.id, 'failed', (e as Error).message); throw e; }
    await this.#mark(run.id, 'arbiter', first || this.#task(card));
    this.#live.get(run.id)!.adapter.say(first || this.#task(card));
    return { id: run.id };
  }

  #task(card: Card) { return `# ${card.title}\n${card.spec || 'No requirement is written. Read the title, look at the project, and ask if the goal is not clear.'}`; }
  #rules(card: Card) {
    const s = this.#ledger.state, lane = M.laneOf(s, card);
    return `You work on one card of the project “${M.by(s.projects, card.project).name}”. Arbiter runs this session, and the user follows it on a board.${lane.guidance ? `\n\nHow to work in the lane “${lane.name}”: ${lane.guidance}` : ''}

Another agent can take over this card at any time and without notice. It sees only the files and the record of the card. Keep that record with the arbiter tools while you work, not at the end:
- note: immediately when you decide something that the files do not show, when an approach fails, or when you find a fact that cost you effort.
- ask: when only the user can answer. End your turn after it. The answer comes as the next message. Never ask a question in normal text.
- state: after each completed step, and before you end your turn.`;
  }
  #setup(run: Run): Setup {
    return { folder: run.folder, model: run.model, session: run.session, url: `http://127.0.0.1:${this.port}/mcp`, token: this.token(run.id), rules: this.#rules(M.by(this.#ledger.state.cards, run.card)), locations: this.app.machine.rules };
  }
  async #open(run: Run) {
    const live = this.#attach(run), setup = this.#setup(run);
    live.stopping = false; live.error = '';
    await this.holder.send({ do: 'start', id: run.id, argv: argv(run.agent, setup), cwd: run.folder, env: { ...cleanEnv(), ARBITER_TOKEN: setup.token }, log: this.log(run.id) });
    this.holder.alive.add(run.id);
    live.adapter = adapter(run.agent, v => this.#send(run.id, v), setup);
    live.adapter.open();
  }
  #send(id: string, value: unknown) { this.holder.send({ do: 'send', id, text: JSON.stringify(value) }).catch(e => this.#state(id, 'failed', e.message)); }
  // A mark in the log keeps the words of the user apart from the texts of Arbiter.
  #mark(id: string, kind: 'you' | 'arbiter', text: string) { return this.holder.send({ do: 'mark', id, text: JSON.stringify({ kind, text }) }); }

  async #branch(folder: string, card: Card) {
    const branch = 'arb/' + card.id, place = path.join(this.folder, 'worktrees', card.id);
    if (!existsSync(place)) await git(folder, 'worktree', 'add', '--no-track', '-b', branch, place).catch(e => { throw new Error(`Git cannot make a separate copy: ${String(e.stderr || e.message).trim()}`); });
    return { folder: place, branch };
  }

  async #say(run: Run, text: string, entry: Partial<Entry> = {}) {
    if (!text) throw new Error('Type a message.');
    const asked = entry.kind === 'answer';
    if (!this.holder.alive.has(run.id)) await this.#open(run);
    const live = this.#live.get(run.id)!;
    clearTimeout(live.rest);
    this.#entry(run, { kind: 'you', text, ...entry });
    this.app.change(s => { M.dropNeeds(M.by(s.cards, run.card), n => n.kind === 'turn'); Object.assign(M.by(s.runs, run.id), { state: 'working', error: '', at: Date.now() }); M.by(s.cards, run.card).at = Date.now(); return {}; });
    await this.#mark(run.id, 'you', text);
    live.adapter.say(asked ? `Answer to your question “${entry.why}”: ${text}` : text);
  }

  // The board already removed the question. Now the agent gets the answer.
  async answered(need: Need, a: { option?: number; text?: string }) {
    const run = M.find(this.#ledger.state.runs, need.run); if (!run) return;
    const label = a.option === undefined ? undefined : need.options[a.option]?.label, text = label ?? a.text?.trim() ?? '';
    if (need.kind === 'permission') { this.#live.get(run.id)?.adapter.permit(need.request!, a.option === undefined || label === 'Deny' ? 'no' : label === 'Allow once' ? 'once' : 'always'); if (a.option === undefined && text) await this.#say(run, text); }
    else if (need.kind === 'question') await this.#say(run, text, { kind: 'answer', why: need.ask });
    else if (a.option === undefined) await this.#say(run, text);
    else if (label === 'Continue') await this.#say(run, 'Continue.');
  }

  async #stop(run: Run) {
    const live = this.#live.get(run.id);
    if (live && this.holder.alive.has(run.id)) {
      live.stopping = true; clearTimeout(live.rest);
      live.adapter.interrupt();
      await new Promise(r => setTimeout(r, 400));
      await this.holder.send({ do: 'end', id: run.id });
      for (let i = 0; i < 80 && this.holder.alive.has(run.id); i++) await new Promise(r => setTimeout(r, 100));
      await live.busy;
    }
    this.#state(run.id, 'stopped', '');
  }

  async #terminal(run: Run): Promise<Result> {
    if (!run.session) throw new Error('This session has no ID yet. Try again in a moment.');
    await this.#stop(run);
    const words = terminal(run.agent, run.session), command = words.join(' ');
    this.#entry(run, { kind: 'fact', text: `The user continued this session in a terminal at ${new Date().toISOString()}. Arbiter did not record that part.` });
    const [app, args]: [string, string[]] = process.platform === 'win32' ? ['wt.exe', ['-w', '0', 'new-tab', '-d', run.folder, 'cmd', '/k', ...words]]
      : process.platform === 'darwin' ? ['osascript', ['-e', `tell application "Terminal" to do script ${JSON.stringify(`cd ${JSON.stringify(run.folder)} && ${command}`)}`, '-e', 'tell application "Terminal" to activate']]
      : ['x-terminal-emulator', ['-e', 'sh', '-c', `cd ${JSON.stringify(run.folder)} && ${command}`]];
    const opened = await new Promise<boolean>(done => { const p = spawn(app, args, { detached: true, stdio: 'ignore', env: cleanEnv() }); p.once('error', () => done(false)); p.once('spawn', () => { p.unref(); done(true); }); });
    return { ok: opened, command: `cd ${run.folder} && ${command}` };
  }

  // ---- What the agents do

  token(id: string) { return `${id}.${createHmac('sha256', this.#secret).update(id).digest('hex')}`; }
  runOfToken(token: string) {
    const id = token.slice(0, token.lastIndexOf('.')), good = Buffer.from(this.token(id)), given = Buffer.from(token);
    return good.length === given.length && timingSafeEqual(good, given) ? M.find(this.#ledger.state.runs, id) : undefined;
  }
  tool(run: Run, name: string, a: Record<string, any>) {
    const text = (k: string) => { const t = a[k]; if (typeof t !== 'string' || !t.trim()) throw new Error(`“${k}” must be text.`); return t.trim().slice(0, 4000); };
    if (name === 'note') {
      if (!['decision', 'failed', 'fact'].includes(a.kind)) throw new Error('“kind” must be decision, failed or fact.');
      this.#entry(run, { kind: a.kind, text: text('text'), ...a.why && { why: text('why') } });
      return 'Saved.';
    }
    if (name === 'state') { this.#entry(run, { kind: 'state', text: text('done'), why: text('next') }); return 'Saved.'; }
    if (name !== 'ask') throw new Error('Unknown tool.');
    const ask = text('question'), options = (Array.isArray(a.options) ? a.options : []).slice(0, 4).map(o => ({ label: String(o).slice(0, 200) }));
    this.#entry(run, { kind: 'question', text: ask });
    this.app.change(s => { M.addNeed(M.by(s.cards, run.card), { ask, options, kind: 'question', run: run.id, at: Date.now() }); return {}; });
    return 'The question is in the inbox of the user. End your turn now. The answer comes as the next message.';
  }

  #entry(run: Run, e: Partial<Entry> & Pick<Entry, 'kind' | 'text'>) { this.app.entry({ id: M.newId(e.kind), card: run.card, run: run.id, at: Date.now(), ...e }); }
  #state(id: string, state: Run['state'], error: string) {
    if (!M.find(this.#ledger.state.runs, id)) return;
    this.app.change(s => {
      const r = M.by(s.runs, id), c = M.find(s.cards, r.card);
      if (r.state === state && r.error === error) return {};
      Object.assign(r, { state, error, at: Date.now() });
      if (c && state !== 'working') {
        // A question stays when the process ends, but a permission belongs to the process.
        M.dropNeeds(c, n => n.run === id && (state === 'stopped' ? n.kind !== 'question' : n.kind === 'permission' || n.kind === 'turn'));
        if (state === 'failed') M.addNeed(c, { ask: 'The agent stopped. What now?', detail: error, options: [{ label: 'Continue' }], kind: 'turn', run: id, at: Date.now() });
      }
      return {};
    });
  }

  #attach(run: Run): Live {
    const old = this.#live.get(run.id); if (old) return old;
    const live: Live = { adapter: adapter(run.agent, v => { if (live.adapter.live) this.#send(run.id, v); }, this.#setup(run)), at: this.#ledger.local(`log ${run.id}`, 0), busy: Promise.resolve(), last: '', error: '' };
    this.#live.set(run.id, live);
    if (live.at) {
      live.adapter.live = false;
      const lines = split(readFileSync(this.log(run.id)).subarray(0, live.at), 0);
      for (const l of lines.slice(lines.findLastIndex(x => x.kind === 's'))) {
        if (l.kind === '>') live.adapter.sent(JSON.parse(l.text));
        if (l.kind === '<') for (const e of this.#read(live, l)) if (e.type === 'text') live.last = e.text;
      }
      live.adapter.live = true;
    }
    if (run.state === 'idle') this.#rest(run.id, live);
    return live;
  }
  #read(live: Live, l: Line): Event[] { try { return live.adapter.read(JSON.parse(l.text)); } catch { return []; } }

  // Reads the new part of the log. The log is the only source, so nothing is lost or counted two times.
  #pump(id: string) {
    const live = this.#live.get(id); if (!live) return;
    return live.busy = live.busy.then(async () => {
      const file = await open(this.log(id)).catch(() => null); if (!file) return;
      try {
        const { size } = await file.stat(); if (size <= live.at) return;
        const part = Buffer.alloc(size - live.at); await file.read(part, 0, part.length, live.at);
        const lines = split(part, live.at), items: FeedItem[] = [];
        if (!lines.length) return;
        for (const l of lines) {
          if (l.kind === '<') { const events = this.#read(live, l); items.push(...feedOf(id, l, events)); events.forEach((e, i) => this.#event(id, live, e, `${id}-${l.end}-${i}`)); }
          else { items.push(...feedOf(id, l, [])); if (l.kind === '!') live.error = l.text; if (l.kind === 'x') this.#ended(id, live, l.text); }
        }
        live.at = lines.at(-1)!.end; this.#ledger.setLocal(`log ${id}`, live.at);
        const run = M.find(this.#ledger.state.runs, id);
        if (items.length && run) this.app.tell({ feed: { card: run.card, items } });
      } finally { await file.close(); }
    }).catch(e => console.error(e));
  }

  #event(id: string, live: Live, e: Event, at: string) {
    const run = M.find(this.#ledger.state.runs, id); if (!run || !M.find(this.#ledger.state.cards, run.card)) return;
    // A message that arrives late in a turn starts a new turn without notice.
    if ((e.type === 'text' || e.type === 'tool') && run.state === 'idle' && !live.stopping) this.app.change(s => { Object.assign(M.by(s.runs, id), { state: 'working', at: Date.now() }); M.dropNeeds(M.by(s.cards, run.card), n => n.kind === 'turn'); return {}; });
    if (e.type === 'session' && e.id !== run.session) this.app.change(s => { M.by(s.runs, id).session = e.id; return {}; });
    if (e.type === 'text') live.last = e.text;
    if (e.type === 'command') this.#entry(run, { id: at, kind: 'command', text: e.text, exit: e.exit });
    if (e.type === 'file' && e.ok) this.#entry(run, { id: at, kind: 'file', text: path.relative(run.folder, path.resolve(run.folder, e.path)).replaceAll('\\', '/') });
    if (e.type === 'permission') this.app.change(s => { M.addNeed(M.by(s.cards, run.card), { ask: e.ask, detail: e.detail, options: [{ label: 'Allow once' }, ...e.always ? [{ label: 'Always allow' }] : [], { label: 'Deny' }], kind: 'permission', run: id, request: e.request, at: Date.now() }); return {}; });
    if (e.type === 'withdrawn') this.app.change(s => { M.dropNeeds(M.by(s.cards, run.card), n => n.run === id && n.request === e.request); return {}; });
    if (e.type === 'limits') { this.#limits[run.agent] = e.windows; this.#ledger.setLocal('limits', this.#limits); this.limits(); this.app.tell({ machine: this.app.machine }); }
    if (e.type === 'models') { const a = M.find(this.app.machine.agents, run.agent); if (a && String(a.models) !== String(e.list)) this.app.do('agent.models', { id: a.id, models: e.list }); }
    if (e.type !== 'turn' || live.stopping) return;
    if (live.last) this.#entry(run, { id: at, kind: 'agent', text: live.last.slice(0, 8000) });
    if (!e.ok) this.#state(id, 'failed', e.error);
    else {
      this.#state(id, 'idle', '');
      const said = live.last;
      this.app.change(s => { const c = M.by(s.cards, run.card); if (!c.need) M.addNeed(c, { ask: 'Its turn ended. What next?', detail: said, options: [{ label: 'Seen' }], kind: 'turn', run: id, at: Date.now() }); return {}; });
    }
    live.last = ''; this.#rest(id, live);
  }
  // An idle process only uses memory. The session comes back when the user writes.
  #rest(id: string, live: Live) {
    clearTimeout(live.rest);
    live.rest = setTimeout(() => { if (M.find(this.#ledger.state.runs, id)?.state !== 'working' && this.holder.alive.has(id)) this.holder.send({ do: 'end', id }); }, this.restAfter);
    live.rest.unref();
  }
  #ended(id: string, live: Live, code: string) {
    clearTimeout(live.rest);
    if (!live.stopping && M.find(this.#ledger.state.runs, id)?.state === 'working') this.#state(id, 'failed', live.error || (/^\d+$|^killed$/.test(code) ? `The process ended with code ${code}.` : code));
  }

  // ---- What the card remembers

  async feed(card: string): Promise<FeedItem[]> {
    const all = this.#ledger.state.runs.filter(r => r.card === card && r.machine === this.#ledger.machine);
    return all.flatMap(r => {
      if (!existsSync(this.log(r.id))) return [];
      let a = adapter(r.agent, () => {}, this.#setup(r)); a.live = false;
      return split(readFileSync(this.log(r.id)), 0).flatMap(l => {
        if (l.kind === 's') { a = adapter(r.agent, () => {}, this.#setup(r)); a.live = false; }
        if (l.kind === '>') a.sent(JSON.parse(l.text));
        let events: Event[] = [];
        if (l.kind === '<') try { events = a.read(JSON.parse(l.text)); } catch { /* A line that is not JSON has no meaning here. */ }
        return feedOf(r.id, l, events);
      });
    });
  }
  async handoff(id: string) {
    const card = M.by(this.#ledger.state.cards, id), run = M.runOf(this.#ledger.state, id); if (!run) throw new Error('This card has no session yet.');
    const feed = merge((await this.feed(id)).filter(i => i.run === run.id)), noted = feed.findLastIndex(i => i.kind === 'tool' && /^arbiter (note|state)$/.test(i.name ?? ''));
    // The last message of a turn is recorded only when the turn ends, so a session that you stop later is still complete.
    const entries = this.#ledger.entries(id), last = feed.findLast(i => i.kind !== 'arbiter' && i.kind !== 'end'), clean = last?.kind === 'agent' && entries.findLast(e => e.kind === 'agent' && e.run === run.id)?.text === last.text.slice(0, 8000);
    const changes = await git(run.folder, 'status', '--short').catch(() => '');
    return handoff({ from: run.agent, card, entries, tail: feed.slice(noted + 1).filter(i => i.kind !== 'arbiter' && i.kind !== 'end' && !i.name?.startsWith('arbiter ')), changes, log: this.log(run.id), clean });
  }
  close() { this.holder.close(); }
}

function split(part: Buffer, start: number): Line[] {
  const lines: Line[] = []; let from = 0;
  for (let to = part.indexOf(10); to >= 0; to = part.indexOf(10, from)) {
    const text = part.toString('utf8', from, to), [, kind, time, rest] = text.match(/^(\S) (\d+) ([^]*)$/) ?? [];
    from = to + 1;
    if (kind) lines.push({ kind, time: +time, text: rest, end: start + from });
  }
  return lines;
}
function feedOf(run: string, l: Line, events: Event[]): FeedItem[] {
  const base = { run, at: l.time };
  if (l.kind === 'm') return [{ ...base, id: `${run} ${l.end}`, ...JSON.parse(l.text) }];
  return events.flatMap((e, i): FeedItem[] => {
    if (e.type === 'text') return [{ ...base, id: `${run} ${l.end} ${i}`, kind: 'agent', text: e.text }];
    if (e.type === 'tool') return [{ ...base, id: e.id, kind: 'tool', name: e.name, text: e.text }];
    if (e.type === 'command') return [{ ...base, id: e.id, kind: 'tool', text: '', ok: e.exit === 0 }];
    if (e.type === 'file' || e.type === 'over') return [{ ...base, id: e.id, kind: 'tool', text: '', ok: e.ok }];
    if (e.type === 'turn' && !e.ok) return [{ ...base, id: `${run} ${l.end} ${i}`, kind: 'end', text: e.error }];
    return [];
  });
}
