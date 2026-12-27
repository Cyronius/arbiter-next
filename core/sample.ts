// Invented data for the demo mode and the tests (2026-12-25)
import { addBoard, emptyState, lane, newConfig, uid } from './model.ts';
import type { Answer, Card, Machine, State } from './model.ts';

export const sampleMachine = (): Machine => ({ ...newConfig(), id: 'moss', name: 'moss', system: 'Windows 11', load: { cpu: 46, gpu: 12, gpuMemory: [3, 12], memory: [38, 64], disks: [['C:', 212, 1000]] },
  others: [{ who: 'Claude', folder: '~/code/notes', min: 25 }, { who: 'Codex', folder: '~/code/tide-app', min: 4 }], peers: [
  { id: 'atlas', name: 'atlas', system: 'Ubuntu 24.04', awake: true, seen: 0, load: { cpu: 71, gpu: 98, gpuMemory: [23, 24], memory: [81, 128], disks: [['/', 340, 2000], ['/data', 2900, 8000]] }, others: [{ who: 'Claude', folder: '~/models', min: 190 }] },
  { id: 'pebble', name: 'pebble', system: 'macOS 26', awake: true, seen: 0, load: { cpu: 18, gpu: 5, gpuMemory: null, memory: [9, 16], disks: [['/', 31, 500]] }, others: [] },
  { id: 'quarry', name: 'quarry', system: 'Ubuntu 24.04', awake: false, seen: 130, load: { cpu: 0, gpu: null, gpuMemory: null, memory: [0, 32], disks: [['/', 690, 1000]] }, others: [] }],
  found: [{ id: 'basalt', name: 'basalt', system: 'Ubuntu 24.04', ready: true }, { id: 'fern', name: 'fern', system: 'macOS 26', ready: false }], limits: [
  { agent: 'Claude', windows: [{ length: 300, reset: 130, used: 62 }, { length: 10080, reset: 4320, used: 41 }] }, { agent: 'Codex', windows: [{ length: 300, reset: 200, used: 18 }, { length: 10080, reset: 2880, used: 88 }] },
  { agent: 'OpenCode', windows: [] }, { agent: 'agy', windows: [{ length: 1440, reset: 540, used: 35 }] }], rules: [
  { list: 'never', kind: 'Location', text: '~/.ssh' }, { list: 'never', kind: 'Command', text: 'git push --force origin main' },
  { list: 'allow', kind: 'Command', text: 'git status' }, { list: 'allow', kind: 'Location', text: '~/datasets' }] });

export function sample(): State {
  const s = emptyState();
  addBoard(s, 'Side projects', 'team', 'side-projects');
  const client = addBoard(s, 'Client work', 'team', 'client-work'), music = addBoard(s, 'Music', 'simple', 'music');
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
  const project = (id: string, name: string, board: string, color: number) => s.projects.push({ id, name, board, color, folders: {}, pos: s.projects.length + 1 });
  [['harbor', 'Tide app'], ['lantern', 'Reader app'], ['kiln', 'Image model'], ['tern', 'Bird call app']].forEach(([id, n], c) => project(id, n, 'side-projects', c));
  project('ferry-desk', 'Ferry tickets', 'client-work', 4); project('clinic-forms', 'Clinic forms', 'client-work', 5);
  project('low-tide', 'New album', 'music', 0); project('night-talk', 'Podcast', 'music', 6);
  const card = (project: string, lane: string, title: string, by: string, info: string, more: Partial<Card> = {}) => { const [who, machine = ''] = by.split(', '); s.cards.push({ id: uid(s.cards, project + '-' + title), project, lane, title, who, machine, info, need: null, spec: '', checks: {}, path: [], at: 0, pos: s.cards.length + 1, ...more }); };
  const ok = { tests: true, review: true, questions: true }, need = (ask: string, min: number, ...options: Answer[]) => ({ ask, at: Date.now() - min * 60000, options });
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
  const ages: Record<string, number> = { 'harbor-shared-trips': 4400, 'lantern-voice-bookmarks': 11600, 'kiln-smaller-model': 2900, 'tern-bird-calls-map': 17300, 'harbor-harbor-photos': 1500, 'lantern-dark-theme': 310, 'tern-label-200-clips': 1700, 'harbor-age-label': 6, 'lantern-page-turn': 14, 'tern-call-model': 52, 'harbor-map-loader': 11, 'kiln-clean-data': 3, 'harbor-units': 130, 'lantern-font-size': 2,
    'harbor-tide-files': 240, 'harbor-places': 5800, 'lantern-reader': 7300, 'kiln-round-1': 7400, 'ferry-desk-group-tickets': 8800, 'ferry-desk-seat-map': 420, 'clinic-forms-print-layout': 18, 'ferry-desk-refund-rules': 7, 'clinic-forms-file-upload': 12, 'ferry-desk-timetable': 5, 'ferry-desk-sign-in': 1600, 'low-tide-bell-loop': 6100, 'low-tide-slow-water': 1900, 'low-tide-grey-boats': 34, 'night-talk-episode-6': 2, 'night-talk-episode-5': 8700 };
  for (const c of s.cards) c.at = c.need ? c.need.at : Date.now() - ages[c.id] * 60000;
  return s;
}
