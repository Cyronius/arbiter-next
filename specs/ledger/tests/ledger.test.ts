import { request } from 'node:http';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { apply, diff } from '../../../core/ledger.ts';
import { by } from '../../../core/model.ts';
import { sample, sampleMachine } from '../../../core/sample.ts';
import { App } from '../../../server/app.ts';
import { Ledger } from '../../../server/db.ts';

let app: App, ledger: Ledger, port: number;
beforeEach(async () => {
  ledger = new Ledger(':memory:', 'moss');
  ledger.change(s => Object.assign(s, sample()));
  app = new App(ledger, sampleMachine());
  port = await app.listen(0);
});
afterEach(() => app.close());
const rowsFrom = (n: number) => ledger.rows().filter(r => r.number > n).map(r => [r.type, r.content]);
const card = (id: string) => by(ledger.state.cards, id);

// Traces: LEDGER-EVENTS
test('a change writes only the fields that are different', () => {
  const n = ledger.last;
  app.do('card.edit', { id: 'harbor-units', title: 'Feet and meters' });
  expect(rowsFrom(n)).toEqual([['card.set', { id: 'harbor-units', set: { title: 'Feet and meters', at: card('harbor-units').at } }]]);
  app.do('card.move', { id: 'harbor-shared-trips', lane: 'ready' });
  const [type, { set, add }] = rowsFrom(n + 1)[0] as any;
  expect([type, Object.keys(set).sort(), add]).toEqual(['card.set', ['at', 'lane', 'pos'], { path: ['You moved it to Ready'] }]);
  expect(ledger.rows().map(r => r.number)).toEqual(Array.from({ length: ledger.last }, (_, i) => i + 1));
});
test('a saved row cannot change or go away', () => {
  expect(() => ledger.db.exec("UPDATE events SET type = 'x'")).toThrow('Rows never change');
  expect(() => ledger.db.exec('DELETE FROM events')).toThrow('Rows never change');
});
test('two machines that change different checks do not undo each other', () => {
  const start = ledger.state, one = structuredClone(start), two = structuredClone(start);
  by(one.cards, 'harbor-age-label').checks.tests = true; by(two.cards, 'harbor-age-label').checks.review = true;
  const end = [...diff(start, one), ...diff(start, two)].reduce(apply, start);
  expect(by(end.cards, 'harbor-age-label').checks).toEqual({ tests: true, review: true });
});

// Traces: LEDGER-REBUILD
test('the state from the rows is equal to the live state after every kind of change', () => {
  const { cards } = app.do('project.remove', { id: 'kiln' });
  app.do('project.restore', { id: 'kiln', cards });
  app.do('card.remove', { id: 'tern-bird-calls-map' });
  app.do('card.answer', { id: 'harbor-tide-alert', option: 0 });
  app.do('project.move', { id: 'harbor', board: 'client-work' });
  const { id: board } = app.do('board.add', { name: 'Garden', from: 'simple' }), { id: project } = app.do('project.add', { board, name: 'Beans', path: '/beans', machine: 'moss' });
  app.do('card.add', { project, title: 'Dig' });
  app.do('project.folder', { id: project, path: '', machine: 'moss' });
  app.do('lane.add', { board, after: 'next' });
  app.do('lane.shift', { board, id: 'new-lane', by: 1 });
  expect(by(ledger.state.projects, project).folders).toEqual({});
  expect(ledger.state.trash.cards.map(c => c.id)).toEqual(['tern-bird-calls-map']);
  expect(ledger.rebuild()).toEqual(ledger.state);
});
test('a deleted card comes back with its content', () => {
  const before = card('harbor-units');
  app.do('card.remove', { id: 'harbor-units' });
  app.do('card.restore', { id: 'harbor-units' });
  expect(card('harbor-units')).toEqual({ ...before, pos: expect.any(Number) });
  expect(ledger.state.trash.cards).toEqual([]);
});

// Traces: LEDGER-RULES
test('the server refuses what the board rules refuse, and writes nothing', () => {
  const n = ledger.last;
  expect(app.do('card.move', { id: 'lantern-page-turn', lane: 'review' })).toEqual({ faults: ['Check not complete: tests pass.'] });
  expect(app.do('lane.edit', { board: 'side-projects', id: 'building', name: ' ' }).faults).toEqual(['Every lane needs a name.']);
  expect(app.do('board.remove', { id: 'music' }).faults).toHaveLength(1);
  expect(() => app.do('card.edit', { id: 'harbor-units', title: '' })).toThrow('Type a name.');
  expect(() => app.do('constructor', {})).toThrow('does not know');
  expect(ledger.last).toBe(n);
});
test('config stays out of the rows', () => {
  const n = ledger.last;
  app.do('config.theme', { id: 'fog' });
  expect(ledger.last).toBe(n);
  expect(ledger.local<any>('config', null).theme).toBe('fog');
});

// Traces: LEDGER-LOCAL-ONLY
const ask = (headers: Record<string, string>, method = 'POST') => new Promise<number>((done, fail) => {
  const r = request({ port, host: '127.0.0.1', path: method === 'GET' ? '/api/folders' : '/api/do', method, headers }, x => { x.resume(); done(x.statusCode!); }).on('error', fail);
  r.end(method === 'GET' ? undefined : JSON.stringify({ act: 'card.edit', args: { id: 'harbor-units', title: 'From elsewhere' } }));
});
test('only the page of Arbiter on this computer can use the server', async () => {
  const host = `localhost:${port}`, type = { 'content-type': 'application/json' };
  expect(await ask({ host, ...type, origin: 'https://evil.example' })).toBe(403);
  expect(await ask({ host, ...type })).toBe(403);
  expect(await ask({ host: 'evil.example', ...type, origin: 'http://evil.example' })).toBe(403);
  expect(await ask({ host: `evil.example:${port}` }, 'GET')).toBe(403);
  expect(await ask({ host, origin: `http://${host}`, 'content-type': 'text/plain' })).toBe(403);
  expect(card('harbor-units').title).toBe('Units');
  expect(await ask({ host, ...type, origin: `http://${host}` })).toBe(200);
  expect(card('harbor-units').title).toBe('From elsewhere');
});
