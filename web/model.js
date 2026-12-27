// Board rules without any drawing code (2026-12-25)
(function (g) {
  'use strict';
  const KINDS = ['idea', 'queue', 'work', 'check', 'user', 'done'];
  const NEEDED = ['queue', 'work', 'done'];
  const CHECKS = { tests: 'Tests pass', review: 'Another agent reviewed it', questions: 'No open questions', manual: 'You checked it by hand' };

  const lane = (id, name, kind, limit, role, checks, guidance) => ({ id, name, kind, limit, role, checks, guidance });
  const TEMPLATES = {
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

  const by = (list, id) => list.find(x => x.id === id);
  const uid = (list, base) => { const s = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'; let id = s, n = 2; while (by(list, id)) id = s + '-' + n++; return id; };
  const projectsOf = (s, boardId) => s.projects.filter(p => p.board === boardId);
  const boardOf = (s, card) => by(s.boards, by(s.projects, card.project).board);
  const cardsIn = (s, boardId, laneId) => s.cards.filter(c => c.lane === laneId && by(s.projects, c.project).board === boardId);
  const isFull = (s, boardId, l) => l.limit > 0 && cardsIn(s, boardId, l.id).length >= l.limit;

  function laneFaults(lanes) {
    const f = NEEDED.filter(k => !lanes.some(l => l.kind === k)).map(k => `A board needs at least one “${k}” lane.`);
    if (lanes.some(l => !l.name.trim())) f.push('Every lane needs a name.');
    return f;
  }

  function moveFaults(s, cardId, laneId) {
    const c = by(s.cards, cardId), b = boardOf(s, c), to = by(b.lanes, laneId), f = [];
    if (c.lane === laneId) return f;
    if (isFull(s, b.id, to)) f.push(`${to.name} is full (${to.limit} of ${to.limit}).`);
    if (b.lanes.indexOf(to) > b.lanes.findIndex(l => l.id === c.lane)) for (const k of to.checks) if (c.checks[k] !== true) f.push(`Check not complete: ${CHECKS[k].toLowerCase()}.`);
    return f;
  }

  function moveCard(s, cardId, laneId, { override = false, by: who = 'You' } = {}) {
    const faults = moveFaults(s, cardId, laneId), c = by(s.cards, cardId);
    if (c.lane === laneId || (faults.length && !override)) return faults;
    const to = by(boardOf(s, c).lanes, laneId);
    c.lane = laneId; c.at = Date.now();
    s.cards.push(s.cards.splice(s.cards.indexOf(c), 1)[0]);
    c.path.push(`${who} moved it to ${to.name}${faults.length ? ', and overruled: ' + faults.join(' ') : ''}`);
    return [];
  }

  const waiting = s => s.cards.filter(c => c.need).sort((a, b) => b.need.min - a.need.min);

  const ACTIVE = ['work', 'check', 'user'];
  function activeCards(s) {
    const min = c => c.need ? c.need.min : -1;
    return s.cards.filter(c => c.need || ACTIVE.includes(by(boardOf(s, c).lanes, c.lane).kind)).sort((a, b) => min(b) - min(a));
  }

  // The agent of each session on a machine, with the sessions that Arbiter did not start. A card that waits for the user has no session.
  const sessionsOn = (s, m, agents) => [...activeCards(s).filter(c => c.machine === m.id && !c.need && agents.includes(c.who)), ...m.others].map(x => x.who);

  const recent = cards => [...cards].sort((a, b) => b.at - a.at);
  // Choices in one group add cards. Choices in different groups narrow the result.
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function pick(cards, { filter = {}, query = '', key, text }) {
    const words = plain(query).split(/\s+/).filter(Boolean), chosen = Object.entries(filter).filter(([, ids]) => ids.length);
    return cards.filter(c => chosen.every(([group, ids]) => ids.includes(key(group, c))) && (!words.length || (t => words.every(w => t.includes(w)))(plain(text(c)))));
  }

  function answer(s, cardId, index) {
    const c = by(s.cards, cardId), o = c.need.options[index], ask = c.need.ask;
    c.need = null; c.at = Date.now();
    c.path.push(`You answered “${o.label}” to “${ask}”`);
    if (o.info) c.info = o.info;
    const to = o.to && boardOf(s, c).lanes.find(l => l.kind === o.to);
    if (to) moveCard(s, cardId, to.id, { override: true });
  }

  function editLanes(s, boardId, change) {
    const b = by(s.boards, boardId), next = b.lanes.map(l => ({ ...l, checks: [...l.checks] }));
    change(next);
    const faults = laneFaults(next);
    for (const l of b.lanes) if (!by(next, l.id) && cardsIn(s, boardId, l.id).length) faults.push(`${l.name} still holds cards. Move them first.`);
    if (!faults.length) b.lanes = next;
    return faults;
  }

  // A null target means that no lane of that kind exists, so the user must choose.
  function mapLanes(s, projectId, boardId) {
    const from = by(s.boards, by(s.projects, projectId).board), to = by(s.boards, boardId), map = {};
    for (const c of s.cards) if (c.project === projectId && !(c.lane in map)) {
      const kind = by(from.lanes, c.lane).kind, nth = from.lanes.filter(l => l.kind === kind).findIndex(l => l.id === c.lane);
      const same = to.lanes.filter(l => l.kind === kind);
      map[c.lane] = same.length ? same[Math.min(nth, same.length - 1)].id : null;
    }
    return map;
  }

  function moveProject(s, projectId, boardId, map = mapLanes(s, projectId, boardId)) {
    const to = by(s.boards, boardId), open = Object.keys(map).filter(k => !by(to.lanes, map[k]));
    if (open.length) return open;
    for (const c of s.cards) if (c.project === projectId) { c.lane = map[c.lane]; c.at = Date.now(); c.path.push(`You moved the project to ${to.name}`); }
    by(s.projects, projectId).board = boardId;
    return [];
  }

  function addProject(s, boardId, name) {
    const used = projectsOf(s, boardId).map(p => p.color), free = [0, 1, 2, 3, 4, 5, 6, 7].find(c => !used.includes(c));
    const p = { id: uid(s.projects, name), name, board: boardId, color: free ?? used.length % 8 };
    s.projects.push(p);
    return p;
  }
  function removeProject(s, id) {
    const gone = { project: by(s.projects, id), cards: s.cards.filter(c => c.project === id) };
    s.projects = s.projects.filter(p => p.id !== id); s.cards = s.cards.filter(c => c.project !== id);
    return gone;
  }
  // Lanes or boards can change before the user clicks Undo.
  function restoreProject(s, gone) {
    const b = by(s.boards, gone.project.board) || s.boards[0];
    s.projects.push({ ...gone.project, board: b.id });
    s.cards.push(...gone.cards.map(c => by(b.lanes, c.lane) ? c : { ...c, lane: b.lanes[0].id }));
  }
  function removeBoard(s, id) {
    if (s.boards.length === 1) return ['Arbiter needs at least one board.'];
    if (projectsOf(s, id).length) return ['This board still has projects. Move or delete them first.'];
    s.boards = s.boards.filter(b => b.id !== id);
    if (s.current === id) s.current = s.boards[0].id;
    return [];
  }

  // The Arbiter Agent plans the work. Any of these can do it.
  const AGENTS = [
    { id: 'claude', name: 'Claude', command: 'claude', model: '', models: ['claude-fable-5-2', 'claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'], fixed: true },
    { id: 'codex', name: 'Codex', command: 'codex', model: '', models: [], fixed: true },
    { id: 'opencode', name: 'OpenCode', command: 'opencode', model: '', models: [], fixed: true },
    { id: 'agy', name: 'agy', command: 'agy', model: '', models: [], fixed: true }];
  // Placeholder names, until the list comes from the classifier itself.
  // The ids are the tags of the action classifier (docs/action-taxonomy.md in that repo).
  const DEFAULT_RULES = [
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
  ].map(([id, text, list]) => ({ id, text, list, safety: id.startsWith('s.') }));
  const mayChoose = (r, list) => !(r.safety && list === 'allow');
  const defaultRules = m => DEFAULT_RULES.map(r => { const own = m.choices[r.id], use = own && mayChoose(r, own); return { ...r, list: use ? own : r.list, changed: !!use }; });
  function chooseDefault(m, id, list) {
    const r = by(DEFAULT_RULES, id);
    if (list && !mayChoose(r, list)) return false;
    if (!list || r.list === list) delete m.choices[id]; else m.choices[id] = list;
    return true;
  }

  // Accepts "192.168.1.20:8080" or a full address. Returns null when it is not an address.
  function endpoint(text) {
    const t = text.trim();
    try {
      const u = new URL(/^[a-z]+:\/\//i.test(t) ? t : 'http://' + t);
      if (!/^https?:$/.test(u.protocol) || /\s/.test(t)) return null;
      return u.origin + (u.pathname.replace(/\/+$/, '') || '/v1');
    } catch { return null; }
  }
  function addAgent(m, { name, command = '', address = '', key = '', model = '', models = [] }) {
    const url = address && endpoint(address);
    if (!name.trim() || !(command.trim() || url)) return null;
    // The key itself never goes into this object, because the browser would save it as plain text.
    const a = { id: uid(m.agents, name), name: name.trim(), ...url ? { address: url, key: !!key } : { command: command.trim() }, model, models };
    m.agents.push(a);
    return a;
  }
  function removeAgent(m, id) {
    if (by(m.agents, id).fixed) return false;
    m.agents = m.agents.filter(a => a.id !== id);
    if (m.agent === id) m.agent = m.agents[0].id;
    return true;
  }

  // Machine config is a separate object, so board data can sync without it.
  // Sizes are in GB: [used, total] for memory, [free, total] for a disk.
  const sampleMachine = () => ({ v: 5, id: 'moss', name: 'moss', system: 'Windows 11', theme: 'daybreak', agent: 'claude', agents: AGENTS.map(a => ({ ...a })), choices: {}, load: { cpu: 46, gpu: 12, gpuMemory: [3, 12], memory: [38, 64], disks: [['C:', 212, 1000]] },
    others: [{ who: 'Claude', folder: '~/code/notes', min: 25 }, { who: 'Codex', folder: '~/code/tide-app', min: 4 }], peers: [
    { id: 'atlas', name: 'atlas', system: 'Ubuntu 24.04', awake: true, seen: 0, load: { cpu: 71, gpu: 98, gpuMemory: [23, 24], memory: [81, 128], disks: [['/', 340, 2000], ['/data', 2900, 8000]] }, others: [{ who: 'Claude', folder: '~/models', min: 190 }] },
    { id: 'pebble', name: 'pebble', system: 'macOS 26', awake: true, seen: 0, load: { cpu: 18, gpu: 5, gpuMemory: null, memory: [9, 16], disks: [['/', 31, 500]] }, others: [] },
    { id: 'quarry', name: 'quarry', system: 'Ubuntu 24.04', awake: false, seen: 130, load: { cpu: 0, gpu: null, gpuMemory: null, memory: [0, 32], disks: [['/', 690, 1000]] }, others: [] }],
    found: [{ id: 'basalt', name: 'basalt', system: 'Ubuntu 24.04', ready: true }, { id: 'fern', name: 'fern', system: 'macOS 26', ready: false }], limits: [
    { agent: 'Claude', windows: [{ length: 300, reset: 130, used: 62 }, { length: 10080, reset: 4320, used: 41 }] }, { agent: 'Codex', windows: [{ length: 300, reset: 200, used: 18 }, { length: 10080, reset: 2880, used: 88 }] },
    { agent: 'OpenCode', windows: [] }, { agent: 'agy', windows: [{ length: 1440, reset: 540, used: 35 }] }], rules: [
    { list: 'never', kind: 'Location', text: '~/.ssh' }, { list: 'never', kind: 'Command', text: 'git push --force origin main' },
    { list: 'allow', kind: 'Command', text: 'git status' }, { list: 'allow', kind: 'Location', text: '~/datasets' }] });
  // All times are in minutes. Returns the minutes until the limit is used up, or null when it lasts until the reset.
  function runsOut({ length, reset, used }) {
    if (used >= 100) return 0;
    const passed = length - reset;
    // Too little time has passed for a fair estimate.
    if (passed < length * 0.05 || used <= 0) return null;
    const left = (100 - used) * passed / used;
    return left < reset ? Math.round(left) : null;
  }
  function loadFaults({ cpu, gpuMemory, memory, disks }) {
    const full = x => x && x[0] / x[1] >= 0.9;
    return [cpu >= 90 && 'CPU is almost full', full(memory) && 'Memory is almost full', full(gpuMemory) && 'GPU memory is almost full', ...disks.filter(d => d[1] / d[2] < 0.1).map(d => `Disk ${d[0]} is almost full`)].filter(Boolean);
  }
  function addMachine(m, id) {
    const f = by(m.found, id);
    if (!f?.ready) return false;
    m.found = m.found.filter(x => x !== f);
    m.peers.push({ id, name: f.name, system: f.system, awake: true, seen: 0, load: null, others: [] });
    return true;
  }
  function removeMachine(s, m, id) {
    const p = by(m.peers, id), n = activeCards(s).filter(c => c.machine === id).length;
    if (n) return [`${p.name} still has ${n === 1 ? '1 active card' : `${n} active cards`}. Finish or move that work first.`];
    m.peers = m.peers.filter(x => x !== p);
    m.found = [...m.found, { id, name: p.name, system: p.system, ready: true }];
    return [];
  }
  const tokens = text => text.trim().split(/\s+/).filter(Boolean), isFlag = t => t.startsWith('-');
  const commandWords = text => tokens(text).filter(t => !isFlag(t)).join(' ');
  // These run any program, so a rule with only this word allows almost everything.
  const RUNNERS = ['sudo', 'doas', 'su', 'env', 'xargs', 'eval', 'exec', 'bash', 'sh', 'zsh', 'pwsh', 'powershell', 'cmd', 'python', 'python3', 'node', 'npx', 'ssh'];
  const isBroad = text => RUNNERS.includes(commandWords(text));
  // Other flags never matter, but a flag in the rule must also be in the command.
  function covers(rule, line) {
    const parts = line.split(/[;&|<>`\n(){}]+/).filter(p => p.trim());
    if (rule.list === 'allow' && (parts.length !== 1 || parts[0] !== line)) return false;
    const words = tokens(commandWords(rule.text)), flags = tokens(rule.text).filter(isFlag);
    return words.length > 0 && parts.some(p => { const w = tokens(commandWords(p)), f = tokens(p); return words.every((x, i) => x === w[i]) && flags.every(x => f.includes(x)); });
  }
  function addRule(m, list, kind, text) {
    if (kind === 'Command' && list === 'allow') text = commandWords(text);
    if (!text) return 'empty';
    const old = m.rules.find(r => r.kind === kind && r.text === text);
    if (old) { const moved = old.list !== list; old.list = list; return moved ? 'moved' : 'same'; }
    m.rules.push({ list, kind, text });
    return 'added';
  }

  function addBoard(s, name, template) {
    const from = by(s.boards, template), lanes = from ? from.lanes.map(l => ({ ...l, checks: [...l.checks] })) : TEMPLATES[template].lanes();
    const b = { id: uid(s.boards, name), name, group: '', lanes };
    s.boards.push(b);
    return b;
  }

  function sample() {
    const s = { v: 1, current: 'side-projects', boards: [], projects: [], cards: [] };
    addBoard(s, 'Side projects', 'team');
    const client = addBoard(s, 'Client work', 'team'), music = addBoard(s, 'Music', 'simple');
    client.lanes.splice(4, 0, lane('security', 'Security', 'check', 2, 'Reviewer', ['tests', 'review'], 'Look for secrets, open permissions and unsafe input. Do not approve your own change.'));
    client.lanes[6].name = 'Client sign-off'; client.lanes[7].name = 'Released';
    music.lanes = [
      lane('sparks', 'Sparks', 'idea', 0, 'Arbiter Agent', [], 'Keep the voice memo with the card. Do not judge it.'),
      lane('writing', 'Writing', 'queue', 4, 'Spec writer', [], 'Describe the mood and the length before any arrangement.'),
      lane('recording', 'Recording', 'work', 2, 'Builder', [], 'Keep each take. Name files by song and take number.'),
      lane('mastering', 'Mastering', 'check', 2, 'Tester', [], 'Measure loudness and check it in mono.'),
      lane('ears', 'Your ears', 'user', 0, 'You', [], 'Send one file and one question.'),
      lane('out', 'Out', 'done', 0, 'Arbiter Agent', ['questions'], 'Store the final file and the credits.')
    ];
    const project = (id, name, board, color) => s.projects.push({ id, name, board, color });
    [['harbor', 'Tide app'], ['lantern', 'Reader app'], ['kiln', 'Image model'], ['tern', 'Bird call app']].forEach(([id, n], c) => project(id, n, 'side-projects', c));
    project('ferry-desk', 'Ferry tickets', 'client-work', 4); project('clinic-forms', 'Clinic forms', 'client-work', 5);
    project('low-tide', 'New album', 'music', 0); project('night-talk', 'Podcast', 'music', 6);
    const card = (project, lane, title, by, info, more = {}) => { const [who, machine = ''] = by.split(', '); s.cards.push({ id: uid(s.cards, project + '-' + title), project, lane, title, who, machine, info, need: null, spec: '', checks: {}, path: [], ...more }); };
    const ok = { tests: true, review: true, questions: true }, need = (ask, min, ...options) => ({ ask, min, options });
    card('harbor', 'ideas', 'Shared trips', '', '', { spec: 'Two people can see the same trip plan.' });
    card('lantern', 'ideas', 'Voice bookmarks', '', '');
    card('kiln', 'ideas', 'Smaller model', '', '');
    card('tern', 'ideas', 'Bird calls map', '', '');
    card('harbor', 'ready', 'Harbor photos', 'Next for Codex', '');
    card('lantern', 'ready', 'Dark theme', 'Next for Claude', '');
    card('tern', 'ready', 'Label 200 clips', 'Next for agy', '');
    card('harbor', 'building', 'Tide store', 'Codex, atlas', '', { spec: 'The app shall show the last seven days of tides when there is no signal.', checks: { tests: true, questions: false }, path: ['Codex started on atlas', 'Codex removed a 40 MB file from the branch history'],
      need: need('May it force a push?', 126, { label: 'Allow once', info: 'Push allowed once' }, { label: 'Always on this branch', info: 'Push always allowed' }, { label: 'Deny', info: 'Looks for another way' }) });
    card('harbor', 'building', 'Age label', 'Claude, moss', '6 min', { spec: 'When tide data is older than one day, the app shall show its age.' });
    card('lantern', 'building', 'Page turn', 'Codex, atlas', '4 tests fail', { checks: { tests: false } });
    card('tern', 'building', 'Call model', 'Claude, atlas', '52 min');
    card('harbor', 'review', 'Map loader', 'OpenCode, pebble', '11 min', { checks: { tests: true } });
    card('kiln', 'review', 'Clean data', 'OpenCode, atlas', '3 min', { checks: { tests: true } });
    card('harbor', 'testing', 'Units', 'agy, quarry', 'Machine asleep', { checks: { tests: true, review: true } });
    card('lantern', 'testing', 'Font size', 'agy, moss', '9 of 12 pass', { checks: { tests: false, review: true } });
    card('harbor', 'call', 'Tide alert', 'Claude, moss', 'All checks pass', { spec: 'When a tide is 30 minutes from the user’s mark, the app shall send one alert.', checks: { ...ok, manual: false }, path: ['Claude built it on moss in 41 min', 'OpenCode found one fault and sent it back', 'Claude fixed the fault', 'agy tested it in 6 min'],
      need: need('Merge it?', 9, { label: 'Merge', to: 'done', info: 'Merged now' }, { label: 'Send back', to: 'work', info: 'Sent back by you' }) });
    card('kiln', 'call', 'Round 2', 'Codex, atlas', 'Worse than round 1', { checks: ok, spec: 'The new model shall make fewer mistakes than the last one.', path: ['Round 2 ended on atlas after 3 hours'],
      need: need('Stop or go on?', 40, { label: 'Stop', to: 'done', info: 'Stopped' }, { label: 'Go on', to: 'work', info: 'Round 3 is next' }) });
    [['harbor', 'Tide files', 'Merged today'], ['harbor', 'Places', 'Merged Tuesday'], ['lantern', 'Reader', 'Merged Monday'], ['kiln', 'Round 1', 'Closed Monday']].forEach(([p, t, w]) => card(p, 'done', t, w, '', { checks: ok }));
    card('ferry-desk', 'ideas', 'Group tickets', '', '');
    card('ferry-desk', 'ready', 'Seat map', 'Next for Claude', '');
    card('clinic-forms', 'building', 'Print layout', 'Claude, atlas', '18 min');
    card('ferry-desk', 'review', 'Refund rules', 'Codex, moss', '7 min', { checks: { tests: true } });
    card('clinic-forms', 'security', 'File upload', 'OpenCode, atlas', '12 min', { checks: { tests: true, review: true } });
    card('ferry-desk', 'testing', 'Timetable', 'agy, moss', '30 of 41 pass', { checks: { tests: false, review: true } });
    card('clinic-forms', 'call', 'Consent page', 'OpenCode, atlas', 'All checks pass', { checks: ok, spec: 'The form shall not save before the patient agrees.', need: need('Send it to the client?', 65, { label: 'Send it', to: 'done', info: 'Sent today' }, { label: 'Change it first', to: 'work', info: 'Sent back by you' }) });
    card('ferry-desk', 'done', 'Sign in', 'Released Friday', '', { checks: ok });
    card('low-tide', 'sparks', 'Bell loop', '', '');
    card('low-tide', 'writing', 'Slow water', 'Next for Claude', '');
    card('low-tide', 'recording', 'Grey boats', 'Claude, moss', 'Take 4');
    card('night-talk', 'mastering', 'Episode 6', 'agy, moss', '2 min');
    card('low-tide', 'ears', 'First light', 'agy, moss', 'Two mixes are ready', { checks: { questions: true }, need: need('Mix A or mix B?', 200, { label: 'Mix A', to: 'done', info: 'Mix A chosen' }, { label: 'Mix B', to: 'done', info: 'Mix B chosen' }, { label: 'Neither', to: 'work', info: 'New mix needed' }) });
    card('night-talk', 'out', 'Episode 5', 'Out Sunday', '', { checks: ok });
    // Minutes since the last change. A card with a question uses the age of the question.
    const ages = { 'harbor-shared-trips': 4400, 'lantern-voice-bookmarks': 11600, 'kiln-smaller-model': 2900, 'tern-bird-calls-map': 17300, 'harbor-harbor-photos': 1500, 'lantern-dark-theme': 310, 'tern-label-200-clips': 1700, 'harbor-age-label': 6, 'lantern-page-turn': 14, 'tern-call-model': 52, 'harbor-map-loader': 11, 'kiln-clean-data': 3, 'harbor-units': 130, 'lantern-font-size': 2,
      'harbor-tide-files': 240, 'harbor-places': 5800, 'lantern-reader': 7300, 'kiln-round-1': 7400, 'ferry-desk-group-tickets': 8800, 'ferry-desk-seat-map': 420, 'clinic-forms-print-layout': 18, 'ferry-desk-refund-rules': 7, 'clinic-forms-file-upload': 12, 'ferry-desk-timetable': 5, 'ferry-desk-sign-in': 1600, 'low-tide-bell-loop': 6100, 'low-tide-slow-water': 1900, 'low-tide-grey-boats': 34, 'night-talk-episode-6': 2, 'night-talk-episode-5': 8700 };
    for (const c of s.cards) c.at = Date.now() - (c.need ? c.need.min : ages[c.id]) * 60000;
    return s;
  }

  g.ArbModel = { KINDS, CHECKS, TEMPLATES, by, uid, projectsOf, boardOf, cardsIn, isFull, laneFaults, moveFaults, moveCard, waiting, activeCards, sessionsOn, recent, pick, answer, editLanes, mapLanes, moveProject, addProject, removeProject, restoreProject, removeBoard, addBoard, sample, sampleMachine, runsOut, loadFaults, addMachine, removeMachine, commandWords, isBroad, covers, addRule, defaultRules, chooseDefault, endpoint, addAgent, removeAgent };
})(globalThis);
