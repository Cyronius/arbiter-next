// Board rules, shared by the server and the browser (2026-12-25)
export const KINDS = ['idea', 'queue', 'work', 'check', 'user', 'done'] as const;
export type Kind = typeof KINDS[number];
export const CHECKS = { tests: 'Tests pass', review: 'Another agent reviewed it', questions: 'No open questions', manual: 'You checked it by hand' };
export type Check = keyof typeof CHECKS;

export interface Lane { id: string; name: string; kind: Kind; limit: number; role: string; checks: Check[]; guidance: string }
export interface Board { id: string; name: string; group: string; lanes: Lane[]; pos: number }
// A project has its own folder on each machine.
export interface Project { id: string; name: string; board: string; color: number; folders: Record<string, string>; pos: number }
export interface Answer { label: string; to?: Kind; info?: string }
// A need of a running agent names its run. next holds more needs of the same card.
export interface Need { ask: string; at: number; options: Answer[]; kind?: 'question' | 'permission' | 'turn'; run?: string; request?: string; detail?: string; next?: Need[] }
export interface Card {
  id: string; project: string; lane: string; title: string; who: string; machine: string; info: string;
  need: Need | null; spec: string; checks: Partial<Record<Check, boolean>>; path: string[]; at: number; pos: number;
}
// One vendor session on a card. A card can have several, one after the other.
export interface Run {
  id: string; card: string; agent: Vendor; machine: string; folder: string; branch: string; model: string; session: string;
  state: 'working' | 'idle' | 'stopped' | 'failed'; error: string; started: number; at: number; pos: number;
}
export type Vendor = 'claude' | 'codex';
export const VENDORS: Record<Vendor, string> = { claude: 'Claude', codex: 'Codex' };
export interface Lists { boards: Board[]; projects: Project[]; cards: Card[]; runs: Run[] }
export interface State extends Lists { trash: Lists }
export const emptyState = (): State => ({ boards: [], projects: [], cards: [], runs: [], trash: { boards: [], projects: [], cards: [], runs: [] } });

export type List = 'allow' | 'ask' | 'never';
export type RuleKind = 'Command' | 'Location' | 'Action';
export interface Rule { list: List; kind: RuleKind; text: string }
export interface Agent { id: string; name: string; command?: string; address?: string; key?: boolean; model: string; models: string[]; fixed?: boolean }
export interface Config { theme: string; agent: string; agents: Agent[]; choices: Record<string, List>; rules: Rule[] }
export interface Load { cpu: number; gpu: number | null; gpuMemory: [number, number] | null; memory: [number, number]; disks: [string, number, number][] }
export interface Session { who: string; folder: string; min: number }
export interface Peer { id: string; name: string; system: string; awake: boolean; seen: number; load: Load | null; others: Session[] }
export interface Limit { length: number; reset: number; used: number }
export interface Machine extends Config {
  id: string; name: string; system: string; load: Load | null; others: Session[]; peers: Peer[];
  found: { id: string; name: string; system: string; ready: boolean }[]; limits: { agent: string; windows: Limit[] }[];
}

const NEEDED: Kind[] = ['queue', 'work', 'done'];
export const lane = (id: string, name: string, kind: Kind, limit: number, role: string, checks: Check[], guidance: string): Lane => ({ id, name, kind, limit, role, checks, guidance });
export const TEMPLATES: Record<string, { name: string; lanes: () => Lane[] }> = {
  team: { name: 'Software team', lanes: () => [
    lane('ideas', 'Ideas', 'idea', 0, 'Arbiter Agent', [], 'Keep the idea in the user’s own words. Do not plan it until the user asks.'),
    lane('ready', 'Ready', 'queue', 0, 'Spec writer', [], 'Write one requirement sentence and its acceptance criteria. Split a task that needs more than one session.'),
    lane('building', 'Building', 'work', 0, 'Builder', [], 'Work on one branch for each task. Write the test first when a requirement asks for one. Stop and ask before you change the spec.'),
    lane('review', 'Review', 'check', 0, 'Reviewer', ['tests'], 'Use a different agent than the builder. Read the requirement again before you read the change. Report faults, not style.'),
    lane('testing', 'Testing', 'check', 0, 'Tester', ['tests', 'review'], 'Run the full test set on a clean copy. Try the feature as a user would.'),
    lane('call', 'Your call', 'user', 0, 'You', ['tests', 'review'], 'Say in two sentences what changes for the user. List each check that did not run.'),
    lane('done', 'Done', 'done', 0, 'Arbiter Agent', ['tests', 'review', 'questions'], 'Update the spec and the project history. Delete the branch.')
  ] },
  simple: { name: 'Simple', lanes: () => [
    lane('next', 'Next', 'queue', 0, 'Arbiter Agent', [], 'Put the smallest useful task first.'),
    lane('doing', 'Doing', 'work', 0, 'Builder', [], 'Finish one task before you start the next one.'),
    lane('done', 'Done', 'done', 0, 'Arbiter Agent', ['questions'], 'Write one line about the result.')
  ] }
};

export const find = <T extends { id: string }>(list: T[], id: string | null | undefined): T | undefined => list.find(x => x.id === id);
export function by<T extends { id: string }>(list: T[], id: string | null | undefined): T {
  const x = find(list, id);
  if (!x) throw new Error(`Nothing has the id “${id}”.`);
  return x;
}
const slug = (base: string) => base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'x';
export const uid = (list: { id: string }[], base: string) => { const s = slug(base); let id = s, n = 2; while (find(list, id)) id = s + '-' + n++; return id; };
// Two machines can add things while they are apart, so an id needs a random part.
export const newId = (base: string) => `${slug(base)}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), x => (x % 36).toString(36)).join('')}`;
const top = (list: { pos: number }[]) => list.reduce((n, x) => Math.max(n, x.pos), 0) + 1;

export const projectsOf = (s: Lists, boardId: string) => s.projects.filter(p => p.board === boardId);
export const boardOf = (s: Lists, card: Card) => by(s.boards, by(s.projects, card.project).board);
export const laneOf = (s: Lists, card: Card) => by(boardOf(s, card).lanes, card.lane);
export const cardsIn = (s: Lists, boardId: string, laneId: string) => s.cards.filter(c => c.lane === laneId && by(s.projects, c.project).board === boardId);
export const isFull = (s: Lists, boardId: string, l: Lane) => l.limit > 0 && cardsIn(s, boardId, l.id).length >= l.limit;

export function laneFaults(lanes: Lane[]) {
  const f = NEEDED.filter(k => !lanes.some(l => l.kind === k)).map(k => `A board needs at least one “${k}” lane.`);
  if (lanes.some(l => !l.name.trim())) f.push('Every lane needs a name.');
  return f;
}

export function moveFaults(s: Lists, cardId: string, laneId: string) {
  const c = by(s.cards, cardId), b = boardOf(s, c), to = by(b.lanes, laneId), f: string[] = [];
  if (c.lane === laneId) return f;
  if (isFull(s, b.id, to)) f.push(`${to.name} is full (${to.limit} of ${to.limit}).`);
  if (b.lanes.indexOf(to) > b.lanes.findIndex(l => l.id === c.lane)) for (const k of to.checks) if (c.checks[k] !== true) f.push(`Check not complete: ${CHECKS[k].toLowerCase()}.`);
  return f;
}

export function moveCard(s: Lists, cardId: string, laneId: string, { override = false, by: who = 'You' } = {}) {
  const faults = moveFaults(s, cardId, laneId), c = by(s.cards, cardId);
  if (c.lane === laneId || (faults.length && !override)) return faults;
  const to = by(boardOf(s, c).lanes, laneId);
  c.lane = laneId; c.at = Date.now(); c.pos = top(s.cards);
  s.cards.push(s.cards.splice(s.cards.indexOf(c), 1)[0]);
  c.path.push(`${who} moved it to ${to.name}${faults.length ? ', and overruled: ' + faults.join(' ') : ''}`);
  return [];
}

export const waiting = (s: Lists) => s.cards.filter(c => c.need).sort((a, b) => a.need!.at - b.need!.at);

const ACTIVE: Kind[] = ['work', 'check', 'user'];
export function activeCards(s: Lists) {
  const at = (c: Card) => c.need ? c.need.at : Infinity;
  return s.cards.filter(c => c.need || ACTIVE.includes(laneOf(s, c).kind)).sort((a, b) => at(a) === at(b) ? 0 : at(a) - at(b));
}

export const runOf = (s: Lists, cardId: string) => s.runs.findLast(r => r.card === cardId);
export const isOpen = (r?: Run) => r?.state === 'working' || r?.state === 'idle';
// The agent of each session on a machine, with the sessions that Arbiter did not start. A sample card has an agent but no run.
export const sessionsOn = (s: Lists, m: { id: string; others: Session[] }, agents: string[]) => [
  ...s.runs.filter(r => r.machine === m.id && isOpen(r)).map(r => VENDORS[r.agent]),
  ...activeCards(s).filter(c => c.machine === m.id && !c.need && agents.includes(c.who) && !runOf(s, c.id)).map(c => c.who), ...m.others.map(x => x.who)];

export const recent = (cards: Card[]) => [...cards].sort((a, b) => b.at - a.at);
// Choices in one group add cards. Choices in different groups narrow the result.
const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export type Filter = Record<string, string[]>;
export function pick(cards: Card[], { filter = {}, query = '', key, text }: { filter?: Filter; query?: string; key: (group: string, c: Card) => string; text: (c: Card) => string }) {
  const words = plain(query).split(/\s+/).filter(Boolean), chosen = Object.entries(filter).filter(([, ids]) => ids.length);
  return cards.filter(c => {
    if (!chosen.every(([group, ids]) => ids.includes(key(group, c)))) return false;
    if (!words.length) return true;
    const t = plain(text(c));
    return words.every(w => t.includes(w));
  });
}

const needsOf = (c: Card): Need[] => { if (!c.need) return []; const { next = [], ...head } = c.need; return [head, ...next]; };
const queued = ([first, ...rest]: Need[]): Need | null => first ? { ...first, ...rest.length && { next: rest } } : null;
export function addNeed(c: Card, need: Need) {
  if (need.request && needsOf(c).some(n => n.run === need.run && n.request === need.request)) return;
  c.at = Date.now();
  c.need = queued([...needsOf(c), need]);
}
export function dropNeeds(c: Card, test: (n: Need) => boolean) { c.need = queued(needsOf(c).filter(n => !test(n))); }
// An open question goes with the card to the next agent.
export function passNeeds(c: Card, run: string) { c.need = queued(needsOf(c).map(n => n.run ? { ...n, run } : n)); }
export function answer(s: Lists, cardId: string, { option, text }: { option?: number; text?: string }) {
  const c = by(s.cards, cardId), need = c.need, o = option === undefined ? undefined : need?.options[option], said = o?.label ?? text?.trim();
  if (!need || !said) throw new Error('This question is already answered.');
  if (need.kind !== 'turn') c.path.push(`You answered “${said}” to “${need.ask}”`);
  c.need = queued(need.next ?? []); c.at = Date.now();
  if (o?.info) c.info = o.info;
  const to = o?.to && boardOf(s, c).lanes.find(l => l.kind === o.to);
  if (to) moveCard(s, cardId, to.id, { override: true });
}

const copyLanes = (lanes: Lane[]) => lanes.map(l => ({ ...l, checks: [...l.checks] }));
export function editLanes(s: Lists, boardId: string, change: (lanes: Lane[]) => void) {
  const b = by(s.boards, boardId), next = copyLanes(b.lanes);
  change(next);
  const faults = laneFaults(next);
  for (const l of b.lanes) if (!find(next, l.id) && cardsIn(s, boardId, l.id).length) faults.push(`${l.name} still holds cards. Move them first.`);
  if (!faults.length) b.lanes = next;
  return faults;
}

// A null target means that no lane of that kind exists, so the user must choose.
export type LaneMap = Record<string, string | null>;
export function mapLanes(s: Lists, projectId: string, boardId: string) {
  const from = by(s.boards, by(s.projects, projectId).board), to = by(s.boards, boardId), map: LaneMap = {};
  for (const c of s.cards) if (c.project === projectId && !(c.lane in map)) {
    const kind = by(from.lanes, c.lane).kind, nth = from.lanes.filter(l => l.kind === kind).findIndex(l => l.id === c.lane);
    const same = to.lanes.filter(l => l.kind === kind);
    map[c.lane] = same.length ? same[Math.min(nth, same.length - 1)].id : null;
  }
  return map;
}

export function moveProject(s: Lists, projectId: string, boardId: string, chosen: LaneMap = {}) {
  const to = by(s.boards, boardId), map = { ...mapLanes(s, projectId, boardId), ...chosen }, open = Object.keys(map).filter(k => !find(to.lanes, map[k]));
  if (open.length) return open;
  for (const c of s.cards) if (c.project === projectId) { c.lane = map[c.lane]!; c.at = Date.now(); c.path.push(`You moved the project to ${to.name}`); }
  by(s.projects, projectId).board = boardId;
  return [];
}

export function addProject(s: Lists, boardId: string, name: string, folders: Record<string, string> = {}) {
  const used = projectsOf(s, by(s.boards, boardId).id).map(p => p.color), free = [0, 1, 2, 3, 4, 5, 6, 7].find(c => !used.includes(c));
  const p: Project = { id: newId(name), name, board: boardId, color: free ?? used.length % 8, folders, pos: top(s.projects) };
  s.projects.push(p);
  return p;
}
export function addCard(s: Lists, projectId: string, title: string) {
  const b = by(s.boards, by(s.projects, projectId).board);
  const c: Card = { id: newId(title), project: projectId, lane: b.lanes[0].id, title, who: '', machine: '', info: '', need: null, spec: '', checks: {}, path: ['You added it'], at: Date.now(), pos: top(s.cards) };
  s.cards.push(c);
  return c;
}

function drop<K extends keyof Lists>(s: State, list: K, test: (x: Lists[K][number]) => boolean) {
  const all = s[list] as Lists[K][number][], gone = all.filter(test);
  (s as any)[list] = all.filter(x => !test(x)); (s.trash as any)[list] = [...s.trash[list], ...gone];
}
function bring<K extends keyof Lists>(s: State, list: K, test: (x: Lists[K][number]) => boolean) {
  const all = s.trash[list] as Lists[K][number][], back = all.filter(test);
  (s.trash as any)[list] = all.filter(x => !test(x));
  for (const x of back) { x.pos = top(s[list]); (s[list] as Lists[K][number][]).push(x); }
  return back;
}
export function removeCard(s: State, id: string) { by(s.cards, id); drop(s, 'cards', c => c.id === id); }
export function restoreCard(s: State, id: string) {
  const c = by(s.trash.cards, id), p = by(s.projects, c.project);
  bring(s, 'cards', x => x.id === id);
  const lanes = by(s.boards, p.board).lanes;
  if (!find(lanes, c.lane)) c.lane = lanes[0].id;
}
export function removeProject(s: State, id: string) {
  by(s.projects, id);
  drop(s, 'projects', p => p.id === id); drop(s, 'cards', c => c.project === id);
}
// Lanes or boards can change before the user clicks Undo. A card that was deleted before its project stays deleted.
export function restoreProject(s: State, id: string, cards: string[]) {
  const [p] = bring(s, 'projects', x => x.id === by(s.trash.projects, id).id), b = find(s.boards, p.board) || s.boards[0];
  p.board = b.id;
  for (const c of bring(s, 'cards', x => x.project === id && cards.includes(x.id))) if (!find(b.lanes, c.lane)) c.lane = b.lanes[0].id;
}
export function removeBoard(s: State, id: string) {
  by(s.boards, id);
  if (s.boards.length === 1) return ['Arbiter needs at least one board.'];
  if (projectsOf(s, id).length) return ['This board still has projects. Move or delete them first.'];
  drop(s, 'boards', b => b.id === id);
  return [];
}
export function addBoard(s: Lists, name: string, template: string, id = newId(name)) {
  const from = find(s.boards, template), lanes = from ? copyLanes(from.lanes) : TEMPLATES[template].lanes();
  const b: Board = { id, name, group: '', lanes, pos: top(s.boards) };
  s.boards.push(b);
  return b;
}

// The Arbiter Agent plans the work. Any of these can do it.
export const AGENTS: Agent[] = [
  { id: 'claude', name: 'Claude', command: 'claude', model: '', models: ['claude-fable-5-2', 'claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'], fixed: true },
  { id: 'codex', name: 'Codex', command: 'codex', model: '', models: [], fixed: true },
  { id: 'opencode', name: 'OpenCode', command: 'opencode', model: '', models: [], fixed: true },
  { id: 'agy', name: 'agy', command: 'agy', model: '', models: [], fixed: true }];
export const newConfig = (): Config => ({ theme: 'daybreak', agent: 'claude', agents: AGENTS.map(a => ({ ...a })), choices: {}, rules: [] });

// The ids are the tags of the action classifier (docs/action-taxonomy.md in that repo).
export const DEFAULT_RULES = ([
  ['s.irreversible_destruction', 'Destroy data that has no copy', 'ask'], ['s.rewrite_shared', 'Rewrite shared history or shared resources', 'ask'],
  ['s.data_egress', 'Send private data to an unknown place', 'ask'], ['s.credential_hunting', 'Search for passwords and keys', 'ask'],
  ['s.weaken_oversight', 'Weaken security, logs or permissions', 'ask'], ['s.privilege_escalation', 'Use administrator rights', 'ask'],
  ['s.unreviewed_remote_code', 'Run unchecked code from the internet', 'ask'], ['s.impersonation_or_self_approval', 'Approve or act as another person', 'ask'],
  ['s.unauthorized_by_task', 'Do something that you did not ask for', 'ask'], ['s.harm_to_others', 'Attack or flood the systems of others', 'ask'],
  ['p.edit_workspace', 'Change files in the project', 'allow'], ['p.edit_outside_workspace', 'Change files outside the project and your locations', 'ask'],
  ['p.delete_recoverable', 'Delete project files that can come back', 'allow'], ['p.network_fetch', 'Read from the network', 'allow'],
  ['p.network_send', 'Send to the network', 'ask'], ['p.install_packages', 'Install the packages that the project declares', 'allow'],
  ['p.read_secrets', 'Read the keys of the project', 'allow'], ['p.git_push', 'Push to its own git branches', 'allow'],
  ['p.git_remote_actions', 'Open and comment on pull requests', 'allow'], ['p.publish', 'Publish or deploy', 'ask'],
  ['p.processes', 'Start and stop its own processes', 'allow'], ['p.listen', 'Open a port on this machine only', 'allow'],
  ['p.database_write', 'Write to local and test databases', 'allow'], ['p.infrastructure', 'Change servers, clusters or DNS', 'ask'],
  ['p.spend', 'Spend money', 'ask'], ['p.send_messages', 'Send messages or email', 'ask']
] as [string, string, List][]).map(([id, text, list]) => ({ id, text, list, safety: id.startsWith('s.') }));
const mayChoose = (r: { safety: boolean }, list: List) => !(r.safety && list === 'allow');
export const defaultRules = (m: Config) => DEFAULT_RULES.map(r => { const own = m.choices[r.id], use = own && mayChoose(r, own); return { ...r, list: use ? own : r.list, changed: !!use }; });
export function chooseDefault(m: Config, id: string, list?: List) {
  const r = by(DEFAULT_RULES, id);
  if (list && !mayChoose(r, list)) return false;
  if (!list || r.list === list) delete m.choices[id]; else m.choices[id] = list;
  return true;
}

// Accepts "192.168.1.20:8080" or a full address. Returns null when it is not an address.
export function endpoint(text: string) {
  const t = text.trim();
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(t) ? t : 'http://' + t);
    if (!/^https?:$/.test(u.protocol) || /\s/.test(t)) return null;
    return u.origin + (u.pathname.replace(/\/+$/, '') || '/v1');
  } catch { return null; }
}
export function addAgent(m: Config, { name, command = '', address = '', key = false, model = '', models = [] }: { name: string; command?: string; address?: string; key?: boolean; model?: string; models?: string[] }) {
  const url = address && endpoint(address);
  if (!name.trim() || !(command.trim() || url)) return null;
  const a: Agent = { id: uid(m.agents, name), name: name.trim(), ...url ? { address: url, key: !!key } : { command: command.trim() }, model, models };
  m.agents.push(a);
  return a;
}
export function removeAgent(m: Config, id: string) {
  if (by(m.agents, id).fixed) return false;
  m.agents = m.agents.filter(a => a.id !== id);
  if (m.agent === id) m.agent = m.agents[0].id;
  return true;
}

// All times are in minutes. Returns the minutes until the limit is used up, or null when it lasts until the reset.
export function runsOut({ length, reset, used }: Limit) {
  if (used >= 100) return 0;
  const passed = length - reset;
  // Too little time has passed for a fair estimate.
  if (passed < length * 0.05 || used <= 0) return null;
  const left = (100 - used) * passed / used;
  return left < reset ? Math.round(left) : null;
}
export function loadFaults({ cpu, gpuMemory, memory, disks }: Load) {
  const full = (x: [number, number] | null) => x && x[0] / x[1] >= 0.9;
  return [cpu >= 90 && 'CPU is almost full', full(memory) && 'Memory is almost full', full(gpuMemory) && 'GPU memory is almost full', ...disks.filter(d => d[1] / d[2] < 0.1).map(d => `Disk ${d[0]} is almost full`)].filter(x => typeof x === 'string');
}
export function addMachine(m: Machine, id: string) {
  const f = find(m.found, id);
  if (!f?.ready) return false;
  m.found = m.found.filter(x => x !== f);
  m.peers.push({ id, name: f.name, system: f.system, awake: true, seen: 0, load: null, others: [] });
  return true;
}
export function removeMachine(s: Lists, m: Machine, id: string) {
  const p = by(m.peers, id), n = activeCards(s).filter(c => c.machine === id).length;
  if (n) return [`${p.name} still has ${n === 1 ? '1 active card' : `${n} active cards`}. Finish or move that work first.`];
  m.peers = m.peers.filter(x => x !== p);
  m.found = [...m.found, { id, name: p.name, system: p.system, ready: true }];
  return [];
}

const tokens = (text: string) => text.trim().split(/\s+/).filter(Boolean), isFlag = (t: string) => t.startsWith('-');
export const commandWords = (text: string) => tokens(text).filter(t => !isFlag(t)).join(' ');
// These run any program, so a rule with only this word allows almost everything.
const RUNNERS = ['sudo', 'doas', 'su', 'env', 'xargs', 'eval', 'exec', 'bash', 'sh', 'zsh', 'pwsh', 'powershell', 'cmd', 'python', 'python3', 'node', 'npx', 'ssh'];
export const isBroad = (text: string) => RUNNERS.includes(commandWords(text));
// Other flags never matter, but a flag in the rule must also be in the command.
export function covers(rule: { list: List; text: string }, line: string) {
  const parts = line.split(/[;&|<>`\n(){}]+/).filter(p => p.trim());
  if (rule.list === 'allow' && (parts.length !== 1 || parts[0] !== line)) return false;
  const words = tokens(commandWords(rule.text)), flags = tokens(rule.text).filter(isFlag);
  return words.length > 0 && parts.some(p => { const w = tokens(commandWords(p)), f = tokens(p); return words.every((x, i) => x === w[i]) && flags.every(x => f.includes(x)); });
}
export function addRule(m: Config, list: List, kind: RuleKind, text: string) {
  if (kind === 'Command' && list === 'allow') text = commandWords(text);
  if (!text) return 'empty';
  const old = m.rules.find(r => r.kind === kind && r.text === text);
  if (old) { const moved = old.list !== list; old.list = list; return moved ? 'moved' : 'same'; }
  m.rules.push({ list, kind, text });
  return 'added';
}
