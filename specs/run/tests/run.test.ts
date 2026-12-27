import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { by, runOf } from '../../../core/model.ts';
import { sampleMachine } from '../../../core/sample.ts';
import { App } from '../../../server/app.ts';
import { Ledger } from '../../../server/db.ts';
import { Runs } from '../../../server/runs.ts';

// A small program that speaks the protocol of Claude, so no model runs.
const AGENT = `import { createInterface } from 'node:readline';
const out = v => console.log(JSON.stringify(v)), text = t => out({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } });
const end = () => out({ type: 'result', subtype: 'success', is_error: false });
const mcp = JSON.parse(process.argv[process.argv.indexOf('--mcp-config') + 1]).mcpServers.arbiter;
const tool = (name, args) => fetch(mcp.url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.ARBITER_TOKEN }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) });
const shell = (id, command, code) => { out({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Bash', input: { command } }] } }); out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: code > 0, content: code ? 'Exit code ' + code : 'ok' }] } }); };
createInterface({ input: process.stdin }).on('line', async l => {
  const m = JSON.parse(l);
  if (m.request?.subtype === 'initialize') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); out({ type: 'system', subtype: 'init', session_id: 'session-1' }); }
  if (m.type === 'control_response') { shell('t1', 'npm test', m.response.response.behavior === 'allow' ? 0 : 3); text(process.cwd()); end(); }
  if (m.type !== 'user') return;
  const said = m.message.content;
  if (said.includes('PERMISSION')) { out({ type: 'control_request', request_id: 'r1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'npm test' }, permission_suggestions: [{ type: 'addRules' }] } }); setTimeout(() => shell('t0', 'while you were away', 0), 400); }
  else if (said.includes('QUESTION')) { await tool('ask', { question: 'Red or blue?', options: ['Red', 'Blue'] }); await tool('ask', { question: 'Big or small?' }); end(); }
  else if (said === 'CRASH') process.exit(7);
  else { text('heard: ' + said); end(); }
});`;

const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'arbiter-run-'))), PATH = process.env.PATH, repo = path.join(root, 'repo');
let app: App, card: string, data: string, port = 0, n = 0;
beforeAll(() => {
  const bin = path.join(root, 'bin'); mkdirSync(bin); mkdirSync(repo);
  writeFileSync(path.join(bin, 'fake.js'), AGENT); writeFileSync(path.join(bin, 'package.json'), '{"type":"module"}');
  writeFileSync(path.join(bin, 'claude.cmd'), '"%~dp0\\fake.js" %*'); writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env node\nimport('${path.join(bin, 'fake.js').replaceAll('\\', '/')}');`); chmodSync(path.join(bin, 'claude'), 0o755);
  process.env.PATH = bin + path.delimiter + PATH;
  const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a]);
  git('init', '-q'); git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'start');
});
afterAll(() => { process.env.PATH = PATH; rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); });

async function open() {
  app = new App(new Ledger(path.join(data, 'arbiter.db'), 'moss'), sampleMachine());
  app.runs = new Runs(app, data);
  port = await app.listen(port); await app.runs.start(port);
}
async function close() { app.runs!.close(); await app.close(); app.ledger.db.close(); }
beforeEach(async () => {
  data = path.join(root, 'data' + ++n); mkdirSync(data); port = 0; await open();
  const board = app.do('board.add', { name: 'Main', from: 'team' }).id!, project = app.do('project.add', { board, name: 'Tide app', path: repo, machine: 'moss' }).id!;
  card = app.do('card.add', { project, title: 'Tide store' }).id!;
});
afterEach(async () => { if (M()?.state !== 'stopped' && M()) await app.ask('run.stop', { card }); await app.runs!.holder.send({ do: 'quit' }); await close(); });
const M = () => runOf(app.ledger.state, card), need = () => by(app.ledger.state.cards, card).need;
const until = async (f: () => unknown) => { for (let i = 0; i < 200; i++) { if (f()) return; await new Promise(r => setTimeout(r, 25)); } throw new Error(`Waited too long for ${f}`); };
const start = (spec: string, more = {}) => { app.do('card.edit', { id: card, spec }); return app.ask('run.start', { card, agent: 'claude', ...more }); };
const kept = (kind: string) => app.ledger.entries(card).filter(e => e.kind === kind);

// Traces: RUN-START
test('an agent starts in a separate git branch without an upstream', async () => {
  await start('PERMISSION', { branch: true });
  await until(need);
  await expect(app.ask('run.start', { card, agent: 'claude' })).rejects.toThrow('already has a session');
  await app.ask('card.answer', { id: card, option: 0 });
  await until(() => M()!.state === 'idle');
  const own = path.join(data, 'worktrees', card);
  expect(kept('agent').map(e => e.text)).toEqual([own]);
  expect(execFileSync('git', ['-C', own, 'for-each-ref', '--format=%(refname:short) %(upstream)', 'refs/heads/arb/'], { encoding: 'utf8' }).trim()).toBe(`arb/${card}`);
  expect(by(app.ledger.state.cards, card).lane).toBe('building');
});
test('a project without a folder refuses the start', async () => {
  app.do('project.folder', { id: app.ledger.state.projects[0].id, path: '', machine: 'moss' });
  await expect(start('x')).rejects.toThrow('no folder on this machine');
});

// Traces: RUN-SURVIVES, RUN-RECORD
test('a session continues while the server is off', async () => {
  await start('PERMISSION'); await until(need);
  await close(); await new Promise(r => setTimeout(r, 600)); await open();
  expect([M()!.state, need()!.kind, need()!.next]).toEqual(['working', 'permission', undefined]);
  expect(kept('command').map(e => [e.text, e.exit])).toEqual([['while you were away', 0]]);
  await app.ask('card.answer', { id: card, option: 0 });
  await until(() => M()!.state === 'idle');
  await close(); await open();
  expect(kept('command').map(e => [e.text, e.exit])).toEqual([['while you were away', 0], ['npm test', 0]]);
  expect([M()!.state, M()!.session, need()!.kind]).toEqual(['idle', 'session-1', 'turn']);
});
test('a process that ends without notice asks the user', async () => {
  await start('hello'); await until(() => M()!.state === 'idle');
  await app.ask('run.say', { card, text: 'CRASH' });
  await until(() => M()!.state === 'failed');
  expect([need()!.ask, need()!.detail]).toEqual(['The agent stopped. What now?', 'The process ended with code 7.']);
  await app.ask('card.answer', { id: card, option: 0 });
  await until(() => M()!.state === 'idle');
  expect(kept('agent').at(-1)!.text).toBe('heard: Continue.');
});

// Traces: RUN-REST
test('an idle process closes, and the next message opens the same session', async () => {
  app.runs!.restAfter = 50;
  await start('hello'); await until(() => M()!.state === 'idle'); await until(() => !app.runs!.holder.alive.size);
  expect([M()!.state, need()!.kind]).toEqual(['idle', 'turn']);
  await app.ask('run.say', { card, text: 'again' });
  await until(() => kept('agent').some(e => e.text === 'heard: again'));
  expect(readFileSync(app.runs!.log(M()!.id), 'utf8')).toContain('"--resume","session-1"');
});

// Traces: RUN-QUESTION
test('questions wait in order, and a typed answer goes back to the agent', async () => {
  await start('QUESTION'); await until(() => need()?.next && M()!.state === 'idle');
  await app.ask('run.stop', { card });
  expect([need()!.ask, need()!.next!.map(x => x.ask)]).toEqual(['Red or blue?', ['Big or small?']]);
  await app.ask('card.answer', { id: card, text: 'Green' });
  await until(() => kept('agent').length);
  expect(kept('agent')[0].text).toBe('heard: Answer to your question “Red or blue?”: Green');
  expect(kept('answer').map(e => [e.why, e.text])).toEqual([['Red or blue?', 'Green']]);
  expect(need()!.ask).toBe('Big or small?');
});
test('a refused permission reaches the agent, and it goes away with its process', async () => {
  await start('PERMISSION'); await until(need);
  await app.ask('card.answer', { id: card, option: 2 });
  await until(() => M()!.state === 'idle');
  expect(kept('command').map(e => e.exit)).toContain(3);
  await app.ask('run.say', { card, text: 'PERMISSION' }); await until(() => need()?.kind === 'permission');
  await app.ask('run.stop', { card });
  expect(need()).toBe(null);
});

// Traces: RUN-HANDOFF
test('an open question goes to the next agent', async () => {
  await start('QUESTION'); await until(() => need()?.next);
  const old = M()!.id;
  await app.ask('run.start', { card, agent: 'claude', handoff: true });
  await until(() => M()!.id !== old && M()!.session);
  expect([need()!.run, need()!.next![0].run]).toEqual([M()!.id, M()!.id]);
  expect(app.ledger.state.runs.map(r => r.state)[0]).toBe('stopped');
  expect(readFileSync(app.runs!.log(M()!.id), 'utf8')).toContain('Questions with no answer yet');
});

test('only a session that ended in the middle of its turn is without notice', async () => {
  await start('hello'); await until(() => M()!.state === 'idle');
  await app.ask('run.stop', { card });
  expect(await app.runs!.handoff(card)).not.toContain('stopped without notice');
  await app.ask('run.say', { card, text: 'PERMISSION' }); await until(() => kept('command').length);
  await app.ask('run.stop', { card });
  const text = await app.runs!.handoff(card);
  expect(text).toContain('Claude stopped without notice'); expect(text).toContain('Bash: while you were away');
});

// Traces: RUN-TOOLS
test('the tools accept only the token of a run', async () => {
  await start('hello'); await until(() => M()!.state === 'idle');
  const call = (headers: Record<string, string>) => fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'note', arguments: { kind: 'fact', text: 'x' } } }) }).then(r => r.status);
  const good = `Bearer ${app.runs!.token(M()!.id)}`;
  expect([await call({}), await call({ authorization: good.slice(0, -1) + '!' }), await call({ authorization: good, origin: 'http://evil.example' })]).toEqual([403, 403, 403]);
  expect(kept('fact')).toEqual([]);
  expect(await call({ authorization: good })).toBe(200);
  expect(kept('fact').map(e => e.text)).toEqual(['x']);
});
