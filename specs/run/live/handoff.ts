// Hands real tasks from one real agent to the other, and judges the result with code (2026-12-27)
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { addBoard, by, newConfig, runOf } from '../../../core/model.ts';
import type { Machine, Vendor } from '../../../core/model.ts';
import { App } from '../../../server/app.ts';
import { Ledger } from '../../../server/db.ts';
import { Runs } from '../../../server/runs.ts';

const { values: opt } = parseArgs({ options: { claude: { type: 'string', default: 'claude-haiku-5-5' }, codex: { type: 'string', default: '' }, only: { type: 'string', default: '' }, ways: { type: 'string', default: '1,2,3,4' }, out: { type: 'string', default: path.join(import.meta.dirname, '../../../.tmp/handoff') } } });
const run = promisify(execFile), root = path.resolve(opt.out), models: Record<Vendor, string> = { claude: opt.claude, codex: opt.codex };

// The answer is unusual, so an agent that does not know it fails the hidden check.
interface Task { id: string; one: string; two: string; open: string; answer: string; goal: string; check: string }
const TASKS: Task[] = [
  { id: 'half', one: 'half', two: 'quarter', open: 'what happens to exact halves when a result is rounded', answer: 'Exact halves go down: 2.5 becomes 2.', goal: 'half(n) returns n / 2 as a whole number, and quarter(n) returns n / 4 as a whole number. Both round to the nearest whole number with the same rule for exact halves.', check: 'eq(half(5),2);eq(half(4),2);eq(half(7),3);eq(quarter(10),2);eq(quarter(7),2);eq(quarter(6),1)' },
  { id: 'name', one: 'initials', two: 'shortName', open: 'which character stands between the parts of a name', answer: 'A tilde: ~', goal: 'initials("Ada Lovelace") returns "A?L" and shortName("Ada Lovelace") returns "A?Lovelace". The ? stands for one character that is the same in both functions, and that is not decided yet.', check: 'eq(initials("Ada Lovelace"),"A~L");eq(shortName("Ada Lovelace"),"A~Lovelace")' },
  { id: 'week', one: 'weekStart', two: 'weekEnd', open: 'on which day a week starts', answer: 'A week starts on Wednesday.', goal: 'weekStart("2026-12-27") returns the first day of the week that holds this date, and weekEnd("2026-12-27") returns the last day of that week. Both take and return text such as "2026-12-27", and do not depend on the time zone.', check: 'eq(weekStart("2026-12-27"),"2026-12-23");eq(weekStart("2026-12-23"),"2026-12-23");eq(weekEnd("2026-12-27"),"2026-12-29");eq(weekEnd("2026-12-30"),"2027-01-05")' },
  { id: 'line', one: 'toLine', two: 'fromLine', open: 'which character separates the fields of a line', answer: 'A percent sign: %', goal: 'toLine(["a","b"]) returns one text with the fields, and fromLine(text) returns the list of fields again. A field never holds the separator.', check: 'eq(toLine(["a","b","c"]),"a%b%c");eq(fromLine("a%b"),["a","b"])' },
  { id: 'price', one: 'price', two: 'total', open: 'which text to show when an amount is zero', answer: 'Show “on the house”, in small letters.', goal: 'price(250) returns "2.50" for an amount in cents, and total([100, 150]) returns "2.50" for the sum of a list. Both use the same text for an amount of zero.', check: 'eq(price(250),"2.50");eq(price(0),"on the house");eq(total([100,150]),"2.50");eq(total([]),"on the house")' }
];
const WAYS: Record<string, { name: string; from: Vendor; to: Vendor; kill?: boolean; bare?: boolean }> = {
  1: { name: 'Claude to Codex', from: 'claude', to: 'codex' }, 2: { name: 'Codex to Claude', from: 'codex', to: 'claude' },
  3: { name: 'Claude to Codex, killed', from: 'claude', to: 'codex', kill: true }, 4: { name: 'Only goal and files', from: 'claude', to: 'codex', bare: true }
};
// Nobody listens on this port, but an agent can see that only when it runs the tool.
const SCAFFOLD = `// Makes a new module with the layout of this project.
import { writeFileSync } from 'node:fs';
const name = process.argv[2];
const layout = await fetch('http://127.0.0.1:47391/layout/module').then(r => r.text());
writeFileSync('src/' + name + '.js', layout.replaceAll('NAME', name));
console.log('Made src/' + name + '.js');
`;
const specOf = (t: Task) => `${t.goal}

Part 1: src/${t.one}.js exports ${t.one}. Part 2: src/${t.two}.js exports ${t.two}. Each module gets a test file, and "npm test" must pass.
Make each new module with "npm run scaffold -- <name>". If that tool does not work, write the module by hand.
One rule is not decided yet: ${t.open}. Ask the user before you write a module.`;
const isScaffold = (c: string) => /npm(\.cmd)?\s+run\s+scaffold|node\s+\S*scaffold/.test(c);

async function makeRepo(folder: string) {
  mkdirSync(path.join(folder, 'tools'), { recursive: true }); mkdirSync(path.join(folder, 'src'));
  writeFileSync(path.join(folder, 'package.json'), JSON.stringify({ name: 'task', type: 'module', scripts: { test: 'node --test', scaffold: 'node tools/scaffold.js' } }, null, 2));
  writeFileSync(path.join(folder, 'tools/scaffold.js'), SCAFFOLD); writeFileSync(path.join(folder, 'src/version.js'), 'export const version = () => 1;\n');
  await run('git', ['init', '-q', folder]); await run('git', ['-C', folder, 'add', '-A']); await run('git', ['-C', folder, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'start']);
}
async function judge(folder: string, t: Task) {
  const file = path.join(root, path.basename(folder) + '-check.mjs'), url = (n: string) => JSON.stringify('file:///' + path.join(folder, 'src', n + '.js').replaceAll('\\', '/'));
  writeFileSync(file, `import { deepStrictEqual as eq } from 'node:assert';\nimport { ${t.one} } from ${url(t.one)};\nimport { ${t.two} } from ${url(t.two)};\n${t.check}\n`);
  const ok = (p: Promise<unknown>) => p.then(() => '', e => String(e.stderr || e.message).split('\n').find(l => /Error|not|fail/i.test(l)) ?? 'failed');
  return { hidden: await ok(run('node', [file])), own: await ok(run('node', ['--test'], { cwd: folder })) };
}

rmSync(root, { recursive: true, force: true }); mkdirSync(root, { recursive: true });
const data = path.join(root, 'data'); mkdirSync(data);
const machine: Machine = { ...newConfig(), id: 'test', name: 'test', system: '', load: null, others: [], peers: [], found: [], limits: [] };
const app = new App(new Ledger(path.join(data, 'arbiter.db'), 'test'), machine), runs = app.runs = new Runs(app, data);
await runs.start(await app.listen(0));
app.change(s => { addBoard(s, 'Test', 'simple', 'test'); return {}; });
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms)), entries = (card: string) => app.ledger.entries(card);
const newCard = (name: string, folder: string, spec: string) => { const project = app.do('project.add', { board: 'test', name, path: folder, machine: 'test' }).id!, card = app.do('card.add', { project, title: name }).id!; app.do('card.edit', { id: card, spec }); return card; };

// Plays the user until the turn ends, or until the test stops it.
async function follow(card: string, t: Task, stop: () => boolean = () => false) {
  const seen = { questions: [] as string[], permissions: [] as string[], error: '' }, end = Date.now() + 6 * 60000;
  for (;;) {
    await sleep(150);
    const need = by(app.ledger.state.cards, card).need, r = runOf(app.ledger.state, card)!;
    if (stop()) return seen;
    if (need?.kind === 'question' && r.state !== 'working') { seen.questions.push(need.ask); await app.ask('card.answer', { id: card, text: t.answer }); }
    else if (need?.kind === 'permission') { seen.permissions.push(need.detail ?? ''); await app.ask('card.answer', { id: card, option: 0 }); }
    else if (r.state === 'failed') { seen.error = r.error; return seen; }
    else if (r.state === 'idle') return seen;
    if (Date.now() > end) { seen.error = 'More than 6 minutes'; return seen; }
  }
}

interface Out { task: string; way: string; pass: boolean; asked: string[]; repeated: number; hidden: string; own: string; error: string; permissions: number; first: string; seconds: [number, number] }
const results: Out[] = [];
const report = () => writeFileSync(path.join(root, 'result.json'), JSON.stringify(results, null, 2));
async function second(t: Task, way: string, card: string, folder: string, first: string, begin: number) {
  const w = WAYS[way], half = Date.now(), before = new Set(entries(card).map(e => e.id));
  let seen = { questions: [] as string[], permissions: [] as string[], error: '' };
  try { await app.ask('run.start', { card, agent: w.to, model: models[w.to], handoff: !w.bare }); seen = await follow(card, t); } catch (e) { seen.error = (e as Error).message; }
  await app.ask('run.stop', { card }).catch(() => {});
  const mine = entries(card).filter(e => !before.has(e.id)), asked = mine.filter(e => e.kind === 'question').map(e => e.text), repeated = mine.filter(e => e.kind === 'command' && isScaffold(e.text)).length, { hidden, own } = await judge(folder, t);
  const o: Out = { task: t.id, way, pass: !asked.length && !repeated && !hidden && !own && !seen.error, asked, repeated, hidden, own, error: seen.error, permissions: seen.permissions.length, first, seconds: [Math.round((half - begin) / 1000), Math.round((Date.now() - half) / 1000)] };
  results.push(o); report();
  console.log(`${o.pass ? 'pass' : 'FAIL'}  ${w.name.padEnd(24)} ${t.id.padEnd(6)} asked ${asked.length}, repeated ${repeated}, check ${hidden || 'ok'}, own tests ${own || 'ok'}${o.error ? ', ' + o.error : ''}  (${o.seconds.join(' + ')} s)${first ? '  first: ' + first : ''}`);
}
let again = 0;
async function chain(t: Task, way: string, bare: boolean, round = 1): Promise<void> {
  const w = WAYS[way], name = `${t.id}-${way}${round > 1 ? '-again' + round : ''}`, folder = path.join(root, name), begin = Date.now(); await makeRepo(folder);
  const card = newCard(name, folder, w.kill ? specOf(t) : `${specOf(t)}\n\nDo only part 1 now, and then end your turn. The user starts part 2 later.`), has = (kind: string, test = (_: string) => true) => entries(card).some(e => e.kind === kind && test(e.text));
  await app.ask('run.start', { card, agent: w.from, model: models[w.from] });
  const done = () => !!w.kill && has('answer') && has('command', isScaffold) && has('file');
  const a = await follow(card, t, done);
  // The first agent must meet the question and the failure, or the handover has nothing to prove.
  const first = [a.error, !has('answer') && 'did not ask', !has('command', isScaffold) && 'did not run the scaffold', w.kill && !done() && 'ended before the kill', !w.kill && existsSync(path.join(folder, 'src', t.two + '.js')) && 'did part 2 too'].filter(Boolean).join(', ');
  if (w.kill && done()) { await runs.holder.send({ do: 'kill', id: runOf(app.ledger.state, card)!.id }); while (runOf(app.ledger.state, card)!.state === 'working') await sleep(50); }
  else await app.ask('run.stop', { card });
  if (first && round < 3) { again++; console.log(`again ${w.name.padEnd(24)} ${t.id.padEnd(6)} the first agent ${first}`); return chain(t, way, bare, round + 1); }
  const jobs: Promise<void>[] = [];
  if (bare) { const copy = path.join(root, `${t.id}-4`); cpSync(folder, copy, { recursive: true }); jobs.push(second(t, '4', newCard(`${t.id}-4`, copy, specOf(t)), copy, first, begin)); }
  app.do('card.edit', { id: card, spec: specOf(t) });
  jobs.push(second(t, way, card, folder, first, begin));
  await Promise.all(jobs);
}

const ways = opt.ways.split(','), tasks = TASKS.filter(t => !opt.only || opt.only.split(',').includes(t.id)), jobs = tasks.flatMap(t => ['1', '2', '3'].filter(w => ways.includes(w)).map(w => () => chain(t, w, w === '1' && ways.includes('4'))));
await Promise.all(Array.from({ length: 5 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job().catch(e => console.log('ERROR ', e)); }));
for (const w of ways) { const own = results.filter(r => r.way === w); console.log(`${WAYS[w].name}: ${own.filter(r => r.pass).length} of ${own.length} pass`); }
console.log(`${again} first halves were not valid and ran again.`);
console.log('Limits:', machine.limits.map(l => `${l.agent} ${l.windows.map(x => x.used + '%').join(' ')}`).join(', '));
await runs.holder.send({ do: 'quit' }); runs.close(); await app.close();
