import { beforeEach, expect, test } from 'vitest';
import '../../../web/model.js';
const M = (globalThis as any).ArbModel;
let s: any;
beforeEach(() => { s = M.sample(); });
const card = (id: string) => M.by(s.cards, id);

// Traces: BOARD-LANE-LIMIT
test('a full lane refuses a card until the user overrules', () => {
  M.by(s.boards[0].lanes, 'building').limit = 4;
  expect(M.moveCard(s, 'harbor-harbor-photos', 'building')).toEqual(['Building is full (4 of 4).']);
  expect(card('harbor-harbor-photos').lane).toBe('ready');
  expect(M.moveCard(s, 'harbor-harbor-photos', 'building', { override: true })).toEqual([]);
  expect(card('harbor-harbor-photos').lane).toBe('building');
  expect(card('harbor-harbor-photos').path.at(-1)).toContain('overruled: Building is full');
});

// Traces: BOARD-LANE-CHECKS
test('entry checks stop forward moves only', () => {
  expect(M.moveCard(s, 'lantern-page-turn', 'review')).toEqual(['Check not complete: tests pass.']);
  expect(card('lantern-page-turn').lane).toBe('building');
  expect(M.moveCard(s, 'lantern-page-turn', 'ready')).toEqual([]);
  expect(card('lantern-page-turn').lane).toBe('ready');
});

// Traces: BOARD-LANE-EDIT
test('a board keeps its required lanes, and a lane with cards cannot be deleted', () => {
  const drop = (id: string) => M.editLanes(s, 'side-projects', (l: any[]) => l.splice(l.findIndex(x => x.id === id), 1));
  expect(drop('ideas')).toEqual(['Ideas still holds cards. Move them first.']);
  expect(M.editLanes(s, 'side-projects', (l: any[]) => { l.find(x => x.id === 'building').kind = 'check'; })).toEqual(['A board needs at least one “work” lane.']);
  expect(M.by(s.boards, 'side-projects').lanes).toHaveLength(7);
  expect(M.by(M.by(s.boards, 'side-projects').lanes, 'building').kind).toBe('work');
});

// Traces: BOARD-OWNS-PROJECTS
test('a moved project leaves its old board and maps cards by lane kind', () => {
  const before = s.cards.filter((c: any) => c.project === 'harbor').length;
  expect(M.moveProject(s, 'harbor', 'client-work')).toEqual([]);
  expect(M.projectsOf(s, 'side-projects').map((p: any) => p.id)).toEqual(['lantern', 'kiln', 'tern']);
  expect(card('harbor-units').lane).toBe('security');
  const lanes = M.by(s.boards, 'client-work').lanes;
  expect(lanes.flatMap((l: any) => M.cardsIn(s, 'client-work', l.id)).filter((c: any) => c.project === 'harbor')).toHaveLength(before);
});
test('a move with no matching lane changes nothing and names the lanes to choose', () => {
  const b = M.addBoard(s, 'Small', 'simple', 'ember');
  expect(M.moveProject(s, 'kiln', b.id).sort()).toEqual(['call', 'ideas', 'review']);
  expect(M.by(s.projects, 'kiln').board).toBe('side-projects');
  expect(card('kiln-round-2').lane).toBe('call');
});
test('a board copied from another board does not share its lanes', () => {
  const b = M.addBoard(s, 'Copy', 'side-projects', 'quiet');
  M.editLanes(s, b.id, (l: any[]) => { l[0].name = 'Seeds'; });
  expect(b.lanes[0].name).toBe('Seeds');
  expect(M.by(s.boards, 'side-projects').lanes[0].name).toBe('Ideas');
});

// Traces: BOARD-INBOX
test('the inbox holds questions from every board, oldest first, and an answer removes one', () => {
  expect(M.waiting(s).map((c: any) => c.id)).toEqual(['low-tide-first-light', 'harbor-tide-store', 'clinic-forms-consent-page', 'kiln-round-2', 'harbor-tide-alert']);
  M.answer(s, 'harbor-tide-alert', 0);
  expect(card('harbor-tide-alert').lane).toBe('done');
  M.answer(s, 'harbor-tide-store', 0);
  expect(card('harbor-tide-store').lane).toBe('building');
  expect(M.waiting(s)).toHaveLength(3);
});

// Traces: BOARD-PROJECT-CONFIG
test('a deleted project takes its cards, and undo brings both back', () => {
  const cards = s.cards.length, gone = M.removeProject(s, 'kiln');
  expect(gone.cards).toHaveLength(4);
  expect(s.cards).toHaveLength(cards - 4);
  M.restoreProject(s, gone);
  expect(s.cards).toHaveLength(cards);
  expect(card('kiln-round-2').lane).toBe('call');
});
test('undo puts a card in the first lane when its lane is gone', () => {
  const gone = M.removeProject(s, 'low-tide');
  expect(M.editLanes(s, 'music', (l: any[]) => l.splice(0, 1))).toEqual([]);
  M.restoreProject(s, gone);
  expect(card('low-tide-bell-loop').lane).toBe('writing');
});
test('a board with projects cannot be deleted', () => {
  expect(M.removeBoard(s, 'music')).toEqual(['This board still has projects. Move or delete them first.']);
  M.removeProject(s, 'low-tide'); M.removeProject(s, 'night-talk'); s.current = 'music';
  expect(M.removeBoard(s, 'music')).toEqual([]);
  expect(s.current).toBe('side-projects');
});

// Traces: BOARD-CONFIG-MACHINE
test('one rule is on one list only', () => {
  const m = M.sampleMachine(), n = m.rules.length;
  expect(M.addRule(m, 'never', 'Command', 'git status')).toBe('moved');
  expect(m.rules).toHaveLength(n);
  expect(m.rules.filter((r: any) => r.text === 'git status')).toEqual([{ list: 'never', kind: 'Command', text: 'git status' }]);
});

// Traces: BOARD-DASHBOARD
test('active work covers every machine, and the oldest question comes first', () => {
  const list = M.activeCards(s);
  expect(list.slice(0, 5).map((c: any) => c.need.min)).toEqual([200, 126, 65, 40, 9]);
  expect([...new Set(list.map((c: any) => c.machine))].sort()).toEqual(['atlas', 'moss', 'pebble', 'quarry']);
  M.answer(s, 'kiln-round-2', 0);
  expect(M.activeCards(s).map((c: any) => c.id)).not.toContain('kiln-round-2');
});

// Traces: BOARD-LIMITS
test('a limit warns only when it runs out before the reset', () => {
  expect(M.runsOut({ length: 300, reset: 130, used: 62 })).toBe(104);
  expect(M.runsOut({ length: 10080, reset: 4320, used: 41 })).toBeNull();
  expect(M.runsOut({ length: 300, reset: 50, used: 100 })).toBe(0);
  expect(M.runsOut({ length: 300, reset: 290, used: 20 })).toBeNull();
  expect(M.runsOut({ length: 300, reset: 100, used: 0 })).toBeNull();
});

// Traces: BOARD-MACHINES
test('load warnings appear only when something is almost full', () => {
  const [atlas, pebble] = M.sampleMachine().peers;
  expect(M.loadFaults(atlas.load)).toEqual(['GPU memory is almost full']);
  expect(M.loadFaults(pebble.load)).toEqual(['Disk / is almost full']);
  expect(M.loadFaults(M.sampleMachine().load)).toEqual([]);
});
test('a machine with active cards stays, and a device without Arbiter cannot join', () => {
  const m = M.sampleMachine();
  expect(M.removeMachine(s, m, 'pebble')).toEqual(['pebble still has 1 active card. Finish or move that work first.']);
  expect(M.addMachine(m, 'fern')).toBe(false);
  expect(M.addMachine(m, 'basalt')).toBe(true);
  expect(m.peers.map((p: any) => p.id)).toEqual(['atlas', 'pebble', 'quarry', 'basalt']);
  expect(M.removeMachine(s, m, 'basalt')).toEqual([]);
  expect(m.found.map((f: any) => f.id)).toEqual(['fern', 'basalt']);
});

// Traces: BOARD-VIEWS
test('a card that changes goes to the top of the recent list', () => {
  const first = () => M.recent(s.cards)[0].id;
  expect(first()).toBe('lantern-font-size');
  M.moveCard(s, 'harbor-shared-trips', 'ready');
  expect(first()).toBe('harbor-shared-trips');
  s.cards.forEach((c: any) => { c.at -= 60000; });
  M.answer(s, 'harbor-tide-store', 0);
  expect(first()).toBe('harbor-tide-store');
});

// Traces: BOARD-FILTER
test('choices in one group add cards, and other groups and search words narrow the result', () => {
  const pick = (filter: any, query = '') => M.pick(s.cards, { filter, query, key: (k: string, c: any) => c[k], text: (c: any) => `${c.title} ${c.who} ${c.machine}` }).map((c: any) => c.title);
  expect(pick({ who: ['agy'], machine: ['quarry'] })).toEqual(['Units']);
  expect(pick({ who: ['Codex', 'OpenCode'], machine: ['pebble', 'moss'] })).toEqual(['Map loader', 'Refund rules']);
  expect(pick({}, '  TIDE codex ')).toEqual(['Tide store']);
  expect(pick({ who: [] }, 'tide moss')).toEqual(['Tide alert']);
  s.cards[0].title = 'Café opening';
  expect(pick({}, 'cafe')).toEqual(['Café opening']);
});

// Traces: BOARD-SESSIONS
test('a machine runs all its cards at the same time', () => {
  const atlas = M.sampleMachine().peers[0], count = () => M.sessionsOn(s, atlas, ['Claude', 'Codex', 'OpenCode', 'agy']).length;
  expect(count()).toBe(6);
  M.answer(s, 'harbor-tide-store', 0);
  expect(count()).toBe(7);
});

// Traces: BOARD-SESSIONS
test('no shipped lane has a card limit', () => {
  for (const t of Object.values<any>(M.TEMPLATES)) expect(t.lanes().every((l: any) => l.limit === 0)).toBe(true);
  for (let i = 0; i < 30; i++) s.cards.push({ ...card('harbor-harbor-photos'), id: 'more-' + i });
  for (let i = 0; i < 30; i++) expect(M.moveCard(s, 'more-' + i, 'building')).toEqual([]);
});

// Traces: BOARD-CONFIG-MACHINE
test('a default rule keeps only a choice that differs from the default', () => {
  const m = M.sampleMachine(), rule = () => M.by(M.defaultRules(m), 'p.git_push');
  expect(rule()).toMatchObject({ list: 'allow', changed: false });
  M.chooseDefault(m, 'p.git_push', 'never');
  expect(rule()).toMatchObject({ list: 'never', changed: true });
  M.chooseDefault(m, 'p.git_push', 'allow');
  expect(m.choices).toEqual({});
});

// Traces: BOARD-CONFIG-MACHINE
test('no choice or saved data can allow a safety rule', () => {
  const m = M.sampleMachine(), safety = () => M.defaultRules(m).filter(r => r.safety);
  expect(safety()).toHaveLength(10);
  expect(M.defaultRules(m)).toHaveLength(26);
  expect(M.chooseDefault(m, 's.data_egress', 'allow')).toBe(false);
  expect(m.choices).toEqual({});
  for (const r of safety()) m.choices[r.id] = 'allow';
  expect(safety().every(r => r.list === 'ask' && !r.changed)).toBe(true);
  expect(M.chooseDefault(m, 's.data_egress', 'never')).toBe(true);
  expect(M.by(M.defaultRules(m), 's.data_egress')).toMatchObject({ list: 'never', changed: true });
});

// Traces: BOARD-COMMAND-RULE
test('an allowed command covers its flags and arguments, but no second command', () => {
  const allow = (text: string, line: string) => M.covers({ list: 'allow', text }, line);
  expect(allow('sudo apt', 'sudo apt update -y')).toBe(true);
  expect(allow('sudo apt update', 'sudo apt -q update')).toBe(true);
  expect(allow('sudo apt update', 'sudo apt install curl')).toBe(false);
  expect(allow('sudo apt', 'sudo apt-get update')).toBe(false);
  expect(allow('git push --force', 'git push')).toBe(false);
  for (const line of ['git status && rm -rf x', 'git status > ~/.bashrc', 'git status $(rm x)', 'git status\nrm x', 'git status &']) expect(allow('git status', line)).toBe(false);
});

// Traces: BOARD-COMMAND-RULE
test('a blocked command can name a flag, and a second command does not hide it', () => {
  const never = (line: string) => M.covers({ list: 'never', text: 'git push --force origin main' }, line);
  expect(never('git push origin main --force')).toBe(true);
  expect(never('git fetch && git push --force origin main')).toBe(true);
  expect(never('git push origin main')).toBe(false);
});

// Traces: BOARD-COMMAND-RULE
test('an allowed command is saved without flags', () => {
  const m = M.sampleMachine();
  expect(M.addRule(m, 'allow', 'Command', 'sudo apt update -y')).toBe('added');
  expect(m.rules.at(-1).text).toBe('sudo apt update');
  expect(M.addRule(m, 'allow', 'Command', '--yes')).toBe('empty');
  expect(M.isBroad('sudo -E')).toBe(true);
  expect(M.isBroad('sudo apt')).toBe(false);
});

// Traces: BOARD-ARBITER-AGENT
test('an address becomes a full endpoint', () => {
  expect(M.endpoint('192.168.1.20:8080')).toBe('http://192.168.1.20:8080/v1');
  expect(M.endpoint(' https://box.example/api/v2/ ')).toBe('https://box.example/api/v2');
  expect(M.endpoint('ftp://box')).toBeNull();
  expect(M.endpoint('two words')).toBeNull();
});
test('an API key never enters the saved config, and a deleted agent is replaced', () => {
  const m = M.sampleMachine(), a = M.addAgent(m, { name: 'Garage', address: '10.0.0.5:1234', key: 'secret-1' });
  expect(a).toMatchObject({ address: 'http://10.0.0.5:1234/v1', key: true });
  expect(JSON.stringify(m)).not.toContain('secret-1');
  m.agent = a.id;
  expect(M.removeAgent(m, a.id)).toBe(true);
  expect(m.agent).toBe('claude');
  expect(M.removeAgent(m, 'claude')).toBe(false);
  expect(M.addAgent(m, { name: 'No address' })).toBeNull();
});
