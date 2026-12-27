// Serves the board and runs each change for all open windows (2026-12-27)
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { BOARD, CONFIG, MACHINES } from '../core/actions.ts';
import type { Result } from '../core/actions.ts';
import type { FeedItem } from '../core/handoff.ts';
import type { Entry, Row } from '../core/ledger.ts';
import { find } from '../core/model.ts';
import type { Machine, State } from '../core/model.ts';
import { folders, projectFolder } from './folders.ts';
import type { Ledger } from './db.ts';
import type { Runs } from './runs.ts';
import { mcp } from './tools.ts';

const DIST = path.join(import.meta.dirname, '../dist');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
export type Page = (req: IncomingMessage, res: ServerResponse) => void;
export interface Live { state?: unknown; rows?: Row[]; machine?: Machine; last?: number; demo?: boolean; entry?: Entry; feed?: { card: string; items: FeedItem[] } }

// A web page from elsewhere can reach this port through the browser, so the names must match.
export function allowed(req: IncomingMessage, port: number) {
  const names = [`127.0.0.1:${port}`, `localhost:${port}`], { host = '', origin } = req.headers;
  if (!names.includes(host)) return false;
  if (req.method === 'GET') return !origin || origin === `http://${host}`;
  return req.method === 'POST' && origin === `http://${host}` && req.headers['content-type'] === 'application/json';
}

export class App {
  ledger: Ledger;
  machine: Machine;
  demo: boolean;
  runs: Runs | null = null;
  server = createServer((req, res) => { this.#answer(req, res).catch(e => { if (!res.headersSent) res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: String(e.message ?? e) })); }); });
  #windows = new Set<ServerResponse>();
  #page: Page;

  constructor(ledger: Ledger, machine: Machine, { demo = false, page = sendFile as Page } = {}) {
    this.ledger = ledger; this.machine = machine; this.demo = demo; this.#page = page;
    setInterval(() => { for (const w of this.#windows) w.write(':\n\n'); }, 25000).unref();
  }
  get watched() { return this.#windows.size > 0; }
  tell(live: Live) { const text = `data: ${JSON.stringify(live)}\n\n`; for (const w of this.#windows) w.write(text); }

  change(run: (s: State) => Result): Result {
    const { result, rows } = this.ledger.change(run);
    if (rows.length) this.tell({ rows });
    return result;
  }
  entry(e: Entry) { if (this.ledger.addEntry(e)) this.tell({ entry: e, last: this.ledger.last }); }

  // A change from a window can also reach a running agent.
  async ask(act: string, args: any): Promise<Result> {
    if (act.startsWith('run.')) { if (!this.runs) throw new Error('The demo has no real agents.'); return this.runs.do(act, args); }
    const need = act === 'card.answer' ? find(this.ledger.state.cards, args.id)?.need : null, result = this.do(act, args);
    if (need?.run) await this.runs?.answered(need, args);
    if (act === 'card.remove' || act === 'project.remove') this.runs?.sweep();
    return result;
  }
  do(act: string, args: any): Result {
    if (Object.hasOwn(CONFIG, act)) {
      const { theme, agent, agents, choices, rules } = this.machine, next = structuredClone({ theme, agent, agents, choices, rules }), result = (CONFIG as any)[act](next, args) as Result;
      Object.assign(this.machine, next);
      this.ledger.setLocal('config', next); this.tell({ machine: this.machine });
      return result;
    }
    if (Object.hasOwn(MACHINES, act)) { const result = (MACHINES as any)[act](this.ledger.state, this.machine, args) as Result; this.tell({ machine: this.machine }); return result; }
    if (!Object.hasOwn(BOARD, act)) throw new Error(`Arbiter does not know the action “${act}”.`);
    return this.change(s => (BOARD as any)[act](s, args) as Result);
  }

  async #answer(req: IncomingMessage, res: ServerResponse) {
    const { port } = this.server.address() as { port: number }, url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/mcp') return this.#tools(req, res, port);
    if (!allowed(req, port)) { res.writeHead(403).end('Only the Arbiter page on this computer can use this address.'); return; }
    const json = (v: unknown) => { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(v)); };
    if (url.pathname === '/api/live') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      const { state, last } = this.ledger;
      res.write(`retry: 1000\ndata: ${JSON.stringify({ state, last, machine: this.machine, demo: this.demo } satisfies Live)}\n\n`);
      this.#windows.add(res); req.on('close', () => this.#windows.delete(res));
      return;
    }
    if (url.pathname === '/api/folders') return json(await folders(url.searchParams.get('at') ?? '', this.ledger));
    const card = url.searchParams.get('card') ?? '';
    if (url.pathname === '/api/card') return json({ items: await this.runs?.feed(card) ?? [], entries: this.ledger.entries(card) });
    if (url.pathname === '/api/handoff' && this.runs) return json({ text: await this.runs.handoff(card) });
    if (url.pathname === '/api/do' && req.method === 'POST') {
      const { act, args } = JSON.parse(await bodyOf(req));
      if (args?.path !== undefined) await projectFolder(args, this.ledger.machine);
      const result = await this.ask(act, args);
      return json({ result, last: this.ledger.last });
    }
    if (url.pathname.startsWith('/api/')) { res.writeHead(404).end(); return; }
    this.#page(req, res);
  }

  // An agent process is not a browser, so it proves itself with the token of its run.
  async #tools(req: IncomingMessage, res: ServerResponse, port: number) {
    const run = this.runs?.runOfToken((req.headers.authorization ?? '').replace(/^Bearer /, ''));
    if (req.headers.origin || req.headers.host !== `127.0.0.1:${port}` || !run) { res.writeHead(403).end(); return; }
    if (req.method !== 'POST') { res.writeHead(405).end(); return; }
    const answer = mcp(JSON.parse(await bodyOf(req)), (name, args) => this.runs!.tool(run, name, args));
    if (answer) res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(answer)); else res.writeHead(202).end();
  }

  listen(port: number) { return new Promise<number>((done, fail) => { this.server.once('error', fail); this.server.listen(port, '127.0.0.1', () => done((this.server.address() as { port: number }).port)); }); }
  close() { for (const w of this.#windows) w.end(); this.server.closeAllConnections(); return new Promise(done => this.server.close(done)); }
}

async function bodyOf(req: IncomingMessage) {
  let body = '';
  for await (const part of req.setEncoding('utf8')) { body += part; if (body.length > 1e6) throw new Error('This change is too large.'); }
  return body;
}

async function sendFile(req: IncomingMessage, res: ServerResponse) {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost'), file = path.join(DIST, pathname === '/' ? 'index.html' : path.normalize(decodeURIComponent(pathname)));
  const body = file.startsWith(DIST) ? await readFile(file).catch(() => null) : null;
  if (!body) { res.writeHead(404).end(pathname === '/' ? 'The board is not built yet. Run "npm run build".' : ''); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': pathname.startsWith('/assets/') ? 'max-age=31536000, immutable' : 'no-cache' }).end(body);
}
