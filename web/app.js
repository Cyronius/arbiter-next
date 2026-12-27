// Arbiter board: draws the state and handles input. Sample data only, no agents (2026-12-25)
(function () {
  'use strict';
  const M = ArbModel, TH = ArbThemes, KEY = 'arbiter-board', MACHINE_KEY = 'arbiter-machine';
  const root = document.getElementById('app'), toastBox = document.getElementById('toast');
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const KIND_NAMES = { idea: 'Idea', queue: 'Queue', work: 'Work', check: 'Check', user: 'You decide', done: 'Done' };

  const ROWS = '<path d="M2 6h56v1H2zM2 13h56v1H2zM2 20h56v1H2z" opacity=".5"/><path d="M2 4h16v5H2zM42 4h16v5H42zM22 11h16v5H22zM2 18h16v5H2zM22 18h16v5H22z"/>';
  const LAYOUTS = {
    stage: ['Lanes', 'Cards from all projects are together.', '<path d="M2 3h16v5H2zM2 10h16v5H2zM2 17h16v5H2zM22 3h16v5H22zM22 10h16v5H22zM42 3h16v5H42z"/>'],
    project: ['Rows by project', 'Each project has its own line across the lanes.', ROWS],
    agent: ['Rows by agent', 'See which agent has each card.', ROWS],
    machine: ['Rows by machine', 'See where each card runs.', ROWS]
  };
  const icon = d => `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONS = { board: 'M3 3h3.6v14H3zM8.2 3h3.6v8H8.2zM13.4 3H17v11h-3.6z', list: 'M3 5h.01M7 5h10M3 10h.01M7 10h10M3 15h.01M7 15h10', filter: 'M3 5h14M6 10h8M8.5 15h3', search: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM13 13l4 4', look: 'M3 3h14v14H3zM3 8h14M3 12.5h14M8 3v14', group: 'M3 4h7M6 7.5h11M3 12h7M6 15.5h11', down: 'M5 8l5 5 5-5', home: 'M3 3h6v7H3zM11.5 3H17v4h-5.5zM11.5 9.5H17V17h-5.5zM3 12.5h6V17H3z', inbox: 'M3 11l2.5-7h9L17 11v5H3zM3 11h4.5l1 2h3l1-2H17', machines: 'M3 3.5h14v9H3zM7 16.5h6M10 12.5v4', config: 'M3 6h6M13 6h4M3 14h3M10 14h7M11 4v4M8 12v4', edit: 'M4 16l1-4 8.5-8.5 3 3L8 15z', plus: 'M10 4v12M4 10h12', trash: 'M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.7 11h7.6l.7-11M8.5 8.5v5M11.5 8.5v5', undo: 'M7 4L3.5 7.5 7 11M3.5 7.5H12a4.2 4.2 0 0 1 0 8.5H8' };

  const SYMBOLS = ['Boat', 'Lantern', 'Flame', 'Bird', 'Star', 'Cross', 'Moon', 'Diamond'];

  let state, machine, ui = { view: 'board', panel: null, lane: null }, pending = null, shown, timer;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state || state.v !== 1) state = M.sample();
  try { machine = JSON.parse(localStorage.getItem(MACHINE_KEY)); } catch { machine = null; }
  if (machine && machine.v < 5) {
    const { v, conductor, rules, view, views, peers, found } = machine;
    machine = { ...M.sampleMachine(), rules, theme: (M.by(state.boards, state.current) || state.boards[0]).theme || 'daybreak', agent: (conductor || 'Claude').toLowerCase(), ...view && { view }, ...views && { views }, ...v === 4 && { peers, found } };
  }
  if (!machine || machine.v !== 5) machine = M.sampleMachine();
  for (const id in machine.choices) if (!M.by(M.defaultRules(machine), id)) delete machine.choices[id];
  if (machine.view) { const [group, ...id] = (machine.view.show || '').split(':'); machine.views = { home: { by: machine.view.by, filter: id.length ? { [group]: [id.join(':')] } : {} } }; delete machine.view; }

  // The first version shipped lane limits, and those also limited the number of sessions. Remove this after 2027-01.
  if (!state.unlimited) { for (const b of state.boards) for (const l of b.lanes) if (l.limit === { ready: 5, building: 4, review: 3, testing: 3, doing: 2 }[l.id]) l.limit = 0; state.unlimited = true; }
  // Old sample names meant nothing to a reader. Remove this after 2027-01.
  if (!state.named) for (const p of state.projects) p.name = { Harbor: 'Tide app', Lantern: 'Reader app', Kiln: 'Image model', Tern: 'Bird call app', 'Ferry desk': 'Ferry tickets', 'Low Tide': 'New album', 'Night Talk': 'Podcast' }[p.name] || p.name;
  state.named = true;
  // Older saved cards hold the machine only as text, and no time.
  for (const old of M.sample().cards) {
    const c = M.by(state.cards, old.id); if (!c) continue;
    c.at ??= old.at;
    if (c.machine === undefined) [c.who, c.machine = old.machine] = c.who.split(', ');
    if (old.machine && c.who === old.info) { c.who = old.who; c.info = c.info || old.info; }
  }

  for (const c of state.cards) c.at ??= Date.now();
  for (const b of state.boards) { delete b.theme; for (const l of b.lanes) if (l.role === 'Conductor') l.role = 'Arbiter Agent'; }

  const board = () => M.by(state.boards, state.current) || state.boards[0];
  const theme = () => TH.get(machine.theme);
  const project = (c, s = state) => M.by(s.projects, c.project);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(MACHINE_KEY, JSON.stringify(machine)); } catch { say('This browser cannot save your changes.'); } };
  const changed = c => { const m = Math.floor((Date.now() - c.at) / 60000); return m < 1 ? 'Now' : `${ago(m)} ago`; };
  const ago = m => m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`;

  const AGENTS = ['Claude', 'Codex', 'OpenCode', 'agy'];
  const machineName = id => id === machine.id ? machine.name : M.by(machine.peers, id)?.name || id;
  const whoText = c => c.machine && AGENTS.includes(c.who) ? `${c.who}, ${machineName(c.machine)}` : c.who;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function context(b, s, live) {
    const seen = {}, hits = live && new Set(found().cards);
    return b.lanes.map((lane, i) => {
      const cards = M.cardsIn(s, b.id, lane.id), next = b.lanes[i + 1];
      seen[lane.kind] = (seen[lane.kind] ?? -1) + 1;
      return { lane, i, n: b.lanes.length, p: b.lanes.length > 1 ? i / (b.lanes.length - 1) : 1, kind: lane.kind, nth: seen[lane.kind], cards, shown: live ? cards.filter(k => hits.has(k)) : cards, full: M.isFull(s, b.id, lane),
        shut: !!next && M.isFull(s, b.id, next), colors: cards.map(k => project(k, s).color) };
    });
  }
  // Hidden cards still count for the lane limit.
  const countText = c => (c.lane.limit ? `${c.cards.length} of ${c.lane.limit}${c.full ? ', full' : ''}` : c.kind === 'user' ? `${c.cards.length} wait` : `${c.cards.length}`) + (c.shown.length < c.cards.length ? `. ${c.shown.length} shown` : '');
  const laneStyle = (t, c) => { const l = t.lane(c); return `--lb:${l.bg};--li:${l.ink};--i:${c.i};--p:${c.p}`; };

  // A preview passes its own state and must not repeat view-transition names.
  function cardHtml(t, c, card, s, live) {
    const p = project(card, s), pc = TH.color(t, p.color), look = t.card(c, pc);
    const facts = `<span class="proj">${TH.mark(p.color)}${esc(p.name)}</span><b>${esc(card.title)}</b>${card.who ? `<span>${esc(whoText(card))}</span>` : ''}${card.info ? `<span>${esc(card.info)}</span>` : ''}${card.need ? `<strong>${esc(card.need.ask)}</strong>` : ''}`;
    return `<li draggable="true" data-card="${card.id}"${live ? ` style="view-transition-name:card-${card.id}"` : ''}><button class="card${card.need ? ' need' : ''}" id="c-${card.id}" data-act="card" data-id="${card.id}" aria-current="${live && ui.panel?.type === 'card' && ui.panel.id === card.id}" data-kind="${c.kind}" style="--pc:${pc};--cb:${look.bg};--ci:${look.ink}">${t.art ? t.art(c, card.need && t.id === 'stained-glass' ? '#F0A92B' : pc, p.color) : ''}${facts}</button></li>`;
  }
  const headHtml = (t, c) => `<button class="head" id="h-${c.lane.id}" data-act="lane" data-id="${c.lane.id}" title="${esc(c.lane.guidance)}">${t.head ? t.head(c) : ''}<span class="name">${esc(c.lane.name)}</span><span class="count${c.full ? ' full' : ''}">${countText(c)}</span></button>`;

  const boardLook = (b, t) => LAYOUTS[b.group || t.group] ? b.group || t.group : 'stage';
  const boardRows = (b, s, by, cards) => by === 'project' ? M.projectsOf(s, b.id).map(p => ({ ...p, cards: cards.filter(c => c.project === p.id) })) : grouped(by, cards);
  function boardHtml(b, t, s = state, live = true) {
    const lanes = context(b, s, live), by = boardLook(b, t), rows = by !== 'stage', hides = lanes.some(c => c.shown.length < c.cards.length), phoneLane = M.by(b.lanes, ui.lane) ? ui.lane : (lanes.find(c => c.kind === 'user' && c.shown.length) || lanes[0]).lane.id;
    const tabs = `<nav class="tabs" aria-label="Lanes">${lanes.map(c => `<button data-act="tab" data-id="${c.lane.id}" aria-current="${c.lane.id === phoneLane}" aria-label="${esc(c.lane.name)}, ${countText(c)}" style="${laneStyle(t, c)}">${c.shown.length}</button>`).join('')}</nav>`;
    const attrs = c => `data-lane="${c.lane.id}" data-kind="${c.kind}" data-on="${c.lane.id === phoneLane}" data-shut="${c.shut}" data-last="${c.i === c.n - 1}" style="${laneStyle(t, c)}"`;
    let inner;
    if (!rows) inner = lanes.map(c => `<section class="lane" aria-label="${esc(c.lane.name)}" ${attrs(c)}>${headHtml(t, c)}<ul class="cards">${c.shown.map(k => cardHtml(t, c, k, s, live)).join('')}</ul>${t.foot ? t.foot(c) : ''}</section>`).join('');
    else inner = `<div class="backdrop"></div><div class="corner">${GROUPS[by].name}</div>${lanes.map(c => `<div class="lane top-only" ${attrs(c)}>${headHtml(t, c)}</div>`).join('')}` + boardRows(b, s, by, lanes.flatMap(c => c.shown)).filter(p => p.cards.length || !hides).map((p, i) => `<h2 class="row-name">${by === 'agent' || p.loose ? `<span>${esc(p.name)}</span>` : `<button id="r-${p.id}" data-act="${by}" data-id="${p.id}">${by === 'project' ? TH.mark(p.color) : ''}${esc(p.name)}</button>`}</h2>${lanes.map(c => {
      const own = c.shown.filter(k => p.cards.includes(k));
      return `<div class="cell" ${attrs(c).replace('style="', `style="--pc:${TH.color(t, p.color ?? i)};`)}><ul class="cards${own.length ? '' : ' empty'}">${own.map(k => cardHtml(t, c, k, s, live)).join('')}</ul></div>`;
    }).join('')}`).join('');
    return `${tabs}<div class="stage">${t.scene ? t.scene() : ''}<div class="scroll" id="scroll" tabindex="-1"><div class="board${rows ? ' rows' : ''}" style="--n:${lanes.length}">${inner}</div></div></div>`;
  }

  const answers = c => c.need.options.map((o, i) => `<button class="${i ? 'btn' : 'btn main'}" data-act="answer" data-id="${c.id}" data-n="${i}">${esc(o.label)}</button>`).join('');

  function inboxHtml() {
    const list = M.waiting(state);
    return `<div class="stage"><div class="scroll" id="scroll" tabindex="-1"><div class="inbox"><h1>${list.length ? `${list.length} ${list.length === 1 ? 'question waits' : 'questions wait'} for you` : 'Nothing waits for you'}</h1><p>${list.length ? 'From all boards, oldest first.' : 'The agents have what they need. New questions from every board appear here.'}</p>${list.map(c => {
      const b = M.boardOf(state, c), p = project(c);
      return `<article><div class="proj">${TH.mark(p.color)}${esc(p.name)}, on ${esc(b.name)}<time>${ago(c.need.min)}</time></div><h2>${esc(c.title)}: ${esc(c.need.ask)}</h2><p>${esc([whoText(c), c.spec].filter(Boolean).join('. '))}</p><div class="btns">${answers(c)}<button class="btn" data-act="open" data-id="${c.id}">See the card</button></div></article>`;
    }).join('')}</div></div></div>`;
  }

  const field = (label, id, html) => `<label for="${id}">${label}</label>${html}`;
  const options = (list, on) => list.map(([v, n]) => `<option value="${esc(v)}"${v === on ? ' selected' : ''}>${esc(n)}</option>`).join('');

  const cardCount = id => { const n = state.cards.filter(c => c.project === id).length; return n === 1 ? '1 card' : `${n} cards`; };
  const page = html => `<div class="stage"><div class="scroll" id="scroll" tabindex="-1"><div class="config">${html}</div></div></div>`;
  const settingsHtml = b => page(`<button class="btn small" id="to-board" data-act="view" data-id="board">Back to the board</button><h1 class="after" id="config-title">${esc(b.name)}</h1><p>These settings belong to this board. They go with the board to each machine that has it.</p><div class="cols even"><div>
    <section>${field('Board name', 'b-name', `<input id="b-name" data-act="board-name" value="${esc(b.name)}" maxlength="30">`)}</section>
    <section><h2>Projects</h2>${M.projectsOf(state, b.id).map(p => `<button class="line" id="q-${p.id}" data-act="project" data-id="${p.id}" aria-current="${ui.panel?.type === 'project' && ui.panel.id === p.id}">${TH.mark(p.color)}<b>${esc(p.name)}</b><span>${cardCount(p.id)}</span></button>`).join('') || '<p>This board has no projects yet.</p>'}
      <form class="add" data-act="project-add"><input id="new-project" name="name" maxlength="24" required aria-label="Name of the new project" placeholder="New project"><button class="btn">Add</button></form></section></div><div>
    <section><h2>Lanes</h2>${b.lanes.map(l => `<button class="line" id="g-${l.id}" data-act="lane" data-id="${l.id}" aria-current="${ui.panel?.type === 'lane' && ui.panel.id === l.id}"><b>${esc(l.name)}</b><span>${KIND_NAMES[l.kind]}${l.limit ? `, limit ${l.limit}` : ''}</span></button>`).join('')}</section>
    <section><h2>Delete this board</h2>${M.projectsOf(state, b.id).length ? '<p>Move or delete its projects first.</p>' : state.boards.length === 1 ? '<p>Arbiter needs at least one board.</p>' : '<button class="btn" data-act="board-delete">Delete board</button>'}</section></div></div>`);

  const LISTS = [['allow', 'Allow'], ['ask', 'Ask'], ['never', 'Never']];
  const rounds = (name, on, label, safety) => LISTS.map(([k, n]) => safety && k === 'allow' ? '<td class="pickcell"><span class="hide">Not possible</span></td>' : `<td class="pickcell"><label><input type="radio" name="${name}" id="${name}-${k}" data-rule="${name}" value="${k}"${on === k ? ' checked' : ''} aria-label="${n}: ${esc(label)}"></label></td>`).join('');
  const small = (act, data, shape, label) => `<button class="tool" id="${act}-${data}" data-act="${act}" data-id="${data}" aria-label="${esc(label)}" title="${esc(label)}">${icon(ICONS[shape])}</button>`;
  // The part above the themes, so that a change here does not redraw the previews.
  const configTop = () => {
    const defaults = M.defaultRules(machine);
    return `<h1>Config</h1><p>These settings are for <strong>${esc(machine.name)}</strong> only. Each of your machines has its own Config. The machine name comes from Tailscale.</p>
      <section><div class="title"><h2>Arbiter Agent</h2><button class="btn" id="add-agent" data-act="modal" data-id="agent">Add an agent</button></div><p>It plans the work, chooses an agent for each card, and brings questions to you. It does not write code.</p>
      <table class="table agents"><thead><tr><th scope="col">Use</th><th scope="col">Agent</th><th scope="col" class="wide">Runs with</th><th scope="col">Model</th><th scope="col"><span class="hide">Delete</span></th></tr></thead><tbody>${machine.agents.map(a => `<tr${machine.agent === a.id ? ' class="on"' : ''}><td class="pickcell"><label><input type="radio" name="agent" id="agent-${a.id}" data-agent value="${a.id}"${machine.agent === a.id ? ' checked' : ''} aria-label="Use ${esc(a.name)}"></label></td><th scope="row">${esc(a.name)}</th><td class="wide">${a.address ? `${esc(a.address)}${a.key ? ', with a key' : ''}` : `<code>${esc(a.command)}</code>`}</td>
        <td><select id="model-${a.id}" data-model="${a.id}" aria-label="Model for ${esc(a.name)}">${options([['', 'Default'], ...[...new Set([...a.models, a.model])].filter(Boolean).map(x => [x, x]), ['+', 'Other model…']], a.model)}</select></td><td>${a.fixed ? '' : small('agent-remove', a.id, 'trash', `Delete ${a.name}`)}</td></tr>`).join('')}</tbody></table></section>
      <section><div class="title"><h2>Permission rules</h2><button class="btn" id="add-rule" data-act="modal" data-id="rule">New rule</button></div><p>Your own rules never expire. If two rules match, “Never” wins. A command that you allow also skips its usual safety question, but a new danger still asks you.</p>
      <table class="table rules"><thead><tr><th scope="col">Rule</th><th scope="col" class="wide">Type</th>${LISTS.map(([, n]) => `<th scope="col" class="pickcell">${n}</th>`).join('')}<th scope="col"><span class="hide">Delete or reset</span></th></tr></thead>
      ${[['Your rules', false, 'You have no rules of your own yet.'], ['Your locations: “Allow” gives access to the files there, as in the project', true, 'You have no locations yet.']].map(([band, place, none]) => `<tbody><tr class="band"><th colspan="6" scope="rowgroup">${band}</th></tr>${machine.rules.map((r, i) => (r.kind === 'Location') !== place ? '' : `<tr><th scope="row"><code>${esc(r.text)}</code></th><td class="wide">${r.kind}</td>${rounds('own-' + i, r.list, r.text)}<td>${small('rule-remove', i, 'trash', `Delete the rule for ${r.text}`)}</td></tr>`).join('') || `<tr><td colspan="6">${none}</td></tr>`}</tbody>`).join('')}
      ${[['Safety: never allowed without you', true], ['Permissions', false]].map(([band, safety]) => `<tbody><tr class="band"><th colspan="6" scope="rowgroup">${band}</th></tr>${defaults.filter(r => r.safety === safety).map(r => `<tr><th scope="row">${esc(r.text)}</th><td class="wide">${safety ? 'Safety' : 'Permission'}</td>${rounds('base-' + r.id, r.list, r.text, safety)}<td>${r.changed ? small('rule-reset', r.id, 'undo', `Put back the default for ${r.text}`) : ''}</td></tr>`).join('')}</tbody>`).join('')}</table></section>`;
  };
  const configHtml = t => page(`<div id="config-top">${configTop()}</div><section><h2>Theme</h2><p>The theme applies to all boards on this machine. ${useSample(board()) ? 'The previews show the sample board, because this board has few cards.' : `Each preview shows ${esc(board().name)} with its own cards.`}</p><div class="gallery">${TH.list.map(x => `<button id="th-${x.id}" data-act="theme" data-id="${x.id}" aria-pressed="${x === t}"><span class="thumb" data-preview="${x.id}" style="background:${x.v.bg}"></span><b>${x.name}</b><span>${x.say}</span></button>`).join('')}</div></section>`);

  const allMachines = () => [{ ...machine, awake: true, here: true }, ...machine.peers].sort((a, b) => a.name.localeCompare(b.name));
  const laneOf = c => M.by(M.boardOf(state, c).lanes, c.lane);
  const asleep = c => M.by(machine.peers, c.machine)?.awake === false;
  // keep: show a column with no work, because an idle machine or agent is useful to see.
  const GROUPS = {
    machine: { name: 'Machine', keep: true, list: allMachines, key: c => c.machine || '' },
    agent: { name: 'Agent', keep: true, list: () => AGENTS.map(a => ({ id: a, name: a })), key: c => AGENTS.includes(c.who) ? c.who : '' },
    project: { name: 'Project', list: () => state.projects, key: c => c.project },
    board: { name: 'Board', list: () => state.boards, key: c => M.boardOf(state, c).id },
    stage: { name: 'Stage', list: () => ['work', 'check', 'user', 'queue', 'idea', 'done'].map(k => ({ id: k, name: KIND_NAMES[k] })), key: c => laneOf(c).kind },
    lane: { name: 'Lane', list: () => board().lanes, key: c => c.lane },
    status: { name: 'Status', list: () => [['waits', 'Waits for you'], ['fails', 'Tests fail'], ['works', 'Running'], ['paused', 'Machine asleep'], ['planned', 'Not started'], ['done', 'Done']].map(([id, name]) => ({ id, name })), key: c => c.need ? 'waits' : laneOf(c).kind === 'done' ? 'done' : ['idea', 'queue'].includes(laneOf(c).kind) ? 'planned' : asleep(c) ? 'paused' : c.checks.tests === false ? 'fails' : 'works' }
  };
  GROUPS.recent = { name: 'Recent', list: () => [{ id: 'all', name: 'Recent changes' }], key: () => 'all' };
  const FILTERS = { home: ['machine', 'agent', 'project', 'board', 'stage', 'status'], board: ['project', 'agent', 'machine', 'lane', 'status'] };
  const grouped = (by, cards, keep) => {
    const g = GROUPS[by], list = g.list().map(x => ({ ...x, cards: cards.filter(c => g.key(c) === x.id) })), loose = cards.filter(c => !M.by(list, g.key(c)));
    return [...list.filter(x => x.cards.length || keep && g.keep), ...loose.length ? [{ id: 'none', name: `No ${g.name.toLowerCase()}`, cards: loose, loose: true }] : []];
  };

  // The way you look at a board stays on this machine. It is not board data.
  const look = () => (machine.views ??= {})[ui.view === 'home' ? 'home' : 'board:' + board().id] ??= {};
  const filters = () => FILTERS[ui.view];
  const isList = () => ui.view === 'home' || look().list === true;
  const groupBy = () => { const by = look().by; return by === 'recent' || filters().includes(by) ? by : ui.view === 'home' ? 'machine' : 'recent'; };
  const cardText = c => [c.title, project(c).name, whoText(c), machineName(c.machine || ''), laneOf(c).name, M.boardOf(state, c).name, c.info, c.need?.ask, c.spec].join(' ');
  function found() {
    const filter = {};
    // A choice can point to a project or machine that is gone.
    for (const k of filters()) { const ids = (look().filter?.[k] || []).filter(id => M.by(GROUPS[k].list(), id)); if (ids.length) filter[k] = ids; }
    const all = ui.view === 'home' ? M.activeCards(state) : state.cards.filter(c => project(c).board === board().id), query = (ui.query || '').trim();
    return { all, filter, on: !!query || Object.keys(filter).length > 0, cards: M.pick(all, { filter, query, key: (k, c) => GROUPS[k].key(c), text: cardText }) };
  }

  function findHtml() {
    const { all, filter } = found(), list = isList(), home = ui.view === 'home', by = groupBy(), layout = boardLook(board(), theme());
    const item = (on, k, inner) => `<button class="pick" id="e-${k}" data-act="look" data-id="${k}" aria-pressed="${on}">${inner}</button>`;
    const menu = ui.menu === 'look' ? `<div class="pop" id="pop">${list ? ['recent', ...filters()].map(k => item(k === by, k, `<b>${GROUPS[k].name}${k === 'recent' ? ', no groups' : ''}</b>`)).join('') : Object.entries(LAYOUTS).map(([k, [name, say, art]]) => item(k === layout, k, `<svg viewBox="0 0 60 25" fill="currentColor" aria-hidden="true">${art}</svg><span><b>${name}</b>${say}</span>`)).join('')}</div>` : '';
    const choices = ui.menu === 'filter' ? `<div class="pop filters" id="pop">${filters().map(k => { const used = GROUPS[k].list().filter(x => filter[k]?.includes(x.id) || all.some(c => GROUPS[k].key(c) === x.id)); return used.length ? `<fieldset><legend>${GROUPS[k].name}</legend>${used.map(x => `<label class="check"><input type="checkbox" id="x-${k}-${x.id}" data-filter="${k}" value="${esc(x.id)}"${filter[k]?.includes(x.id) ? ' checked' : ''}>${esc(x.name)}</label>`).join('')}</fieldset>` : ''; }).join('') || '<p>There are no cards to filter.</p>'}</div>` : '';
    return `${home ? '' : `<div class="switch" role="group" aria-label="Show the cards as">${[['board', 'Board'], ['list', 'List']].map(([k, name]) => `<button id="v-${k}" data-act="mode" data-id="${k}" aria-pressed="${list === (k === 'list')}" aria-label="${name}" title="${name}">${icon(ICONS[k])}</button>`).join('')}</div>`}
      <div class="drop"><button id="v-look" data-act="menu" data-id="look" aria-expanded="${ui.menu === 'look'}" title="${list ? 'Group by' : 'Board view'}">${icon(ICONS[list ? 'group' : 'look'])}<span><span class="pre">${list ? by === 'recent' ? '' : 'Group by: ' : 'Board view: '}</span><b>${list ? GROUPS[by].name : LAYOUTS[layout][0]}</b></span>${icon(ICONS.down)}</button>${menu}</div>
      <div class="drop"><button id="v-filter" data-act="menu" data-id="filter" aria-expanded="${ui.menu === 'filter'}" title="Filter">${icon(ICONS.filter)}<b id="v-count"></b></button>${choices}</div>
      <label class="search">${icon(ICONS.search)}<input id="v-search" type="search" data-search value="${esc(ui.query)}" placeholder="Search" aria-label="Search cards" autocomplete="off" spellcheck="false"></label>
      <div class="note" id="v-note" role="status"></div>
      ${home ? '' : `<div class="own"><button id="t-edit" data-act="view" data-id="settings" title="Name, projects and lanes of ${esc(board().name)}">${icon(ICONS.edit)}<span>Edit board</span></button><button id="t-card" class="main" data-act="newcard">${icon(ICONS.plus)}<span>New card</span></button></div>`}`;
  }
  const FINDS = ['home', 'board'];
  function drawFind() { const on = FINDS.includes(ui.view); $('find').hidden = !on; $('find').innerHTML = on ? findHtml() : ''; if (on) drawNote(); }
  // Separate from the search box, so that a redraw does not move the text cursor.
  function drawNote() {
    const { all, cards, filter, on } = found(), n = Object.values(filter).flat().length, asks = list => list.filter(c => c.need).length, hidden = asks(all) - asks(cards);
    $('v-count').textContent = n || ''; $('v-filter').classList.toggle('on', n > 0); $('v-filter').setAttribute('aria-label', n ? `Filter, ${n} active` : 'Filter');
    $('v-note').innerHTML = on ? `<span>${cards.length} of ${plural(all.length, 'card', 'cards')} shown.${hidden ? ` <strong>${plural(hidden, 'hidden question waits', 'hidden questions wait')} for you.</strong>` : ''}</span><button id="show-all" data-act="show-all">Clear</button>` : '';
  }

  const rowHtml = c => {
    const p = project(c), agent = AGENTS.includes(c.who), info = [agent ? '' : c.who, /^\d+ min$/.test(c.info) ? 'Running' : c.info].filter(Boolean).join(', ');
    return `<button class="row${c.need ? ' waits' : ''}" id="w-${c.id}" data-act="card" data-id="${c.id}" aria-current="${ui.panel?.type === 'card' && ui.panel.id === c.id}" style="view-transition-name:card-${c.id}"><b>${esc(c.title)}</b><span class="proj">${TH.mark(p.color)}${esc(p.name)}</span><span>${esc(laneOf(c).name)}</span><span>${agent ? esc(c.who) : ''}</span><span>${c.machine ? esc(machineName(c.machine)) : ''}</span>${c.need ? `<strong>${esc(c.need.ask)}</strong>` : `<span>${esc(info)}</span>`}<span class="when">${changed(c)}</span></button>`;
  };
  function listHtml() {
    const { cards, on } = found(), by = groupBy(), asks = M.waiting(state).filter(c => cards.includes(c)), order = by === 'recent' ? M.recent(cards) : [...asks, ...M.recent(cards.filter(c => !c.need))];
    return `<div class="stage"><div class="scroll" id="scroll" tabindex="-1"><div class="list">${cards.length ? `<div class="row-head" aria-hidden="true"><span>Card</span><span>Project</span><span>Lane</span><span>Agent</span><span>Machine</span><span>State</span><span class="when">Changed</span></div>` : `<p>${on ? 'No card matches your search and filter.' : 'This board has no cards yet.'}</p>`}${grouped(by, order).map(g => `<section data-group="${esc(g.id)}">${by === 'recent' ? '' : `<h2>${by === 'project' ? TH.mark(g.color) : ''}${esc(g.name)}<span>${plural(g.cards.length, 'card', 'cards')}</span></h2>`}${g.cards.map(rowHtml).join('')}</section>`).join('')}</div></div></div>`;
  }

  const groupFacts = (g, by) => {
    if (g.loose) return 'Arbiter has not placed this work.';
    if (by === 'machine') return `${g.awake ? '' : `Asleep for ${ago(g.seen)}. `}${sessionText(g)}.${g.here ? ' You are here.' : ''}`;
    if (!g.cards.length) return 'No work now';
    if (by === 'project') return `On ${M.by(state.boards, g.board).name}`;
    if (by === 'agent') return `On ${[...new Set(g.cards.map(c => machineName(c.machine)))].filter(Boolean).sort().join(', ')}`;
    return plural(g.cards.length, 'card', 'cards');
  };
  const jobHtml = (c, by) => {
    const p = project(c), who = by === 'agent' ? machineName(c.machine) : by === 'machine' ? (AGENTS.includes(c.who) ? c.who : '') : AGENTS.includes(c.who) ? whoText(c) : machineName(c.machine), more = [who, c.info].filter(Boolean).join(', ');
    return `<button class="job${c.need ? ' waits' : ''}" id="w-${c.id}" data-act="card" data-id="${c.id}" aria-current="${ui.panel?.type === 'card' && ui.panel.id === c.id}">${by === 'project' ? '' : `<span class="proj">${TH.mark(p.color)}${esc(p.name)}</span>`}<b>${esc(c.title)}</b><span>${esc(laneOf(c).name)}${more ? `: ${esc(more)}` : ''}</span>${c.need ? `<strong>${esc(c.need.ask)}</strong>` : ''}</button>`;
  };
  const gauge = (label, text, percent) => `<p>${label}<b>${text}</b></p><i class="meter" aria-hidden="true"><i style="width:${Math.min(100, percent)}%"></i></i>`;
  const sessionText = m => { const all = M.sessionsOn(state, m, AGENTS), names = [...new Set(all)].map(w => [w, all.filter(x => x === w).length]).sort((a, b) => b[1] - a[1]); return `${all.length ? plural(all.length, 'session', 'sessions') : 'No sessions'}${all.length && !m.awake ? ' paused' : ''}${all.length ? `: ${names.map(([w, n]) => `${n} ${w}`).join(', ')}` : ''}`; };
  const statusText = m => `${m.awake ? 'Awake' : `Asleep for ${ago(m.seen)}`}${m.here ? '. You are here' : ''}`;
  const faultsHtml = m => m.awake && m.load ? M.loadFaults(m.load).map(x => `<strong class="fault">${esc(x)}</strong>`).join('') : '';
  const gauges = m => {
    if (!m.load) return '<p>No load data yet.</p>';
    const { cpu, gpu, gpuMemory, memory, disks } = m.load, part = ([a, b]) => gauge('Memory', `${a} of ${b} GB`, a / b * 100);
    return `<div class="gauges">${m.awake ? gauge('CPU', `${cpu}%`, cpu) + (gpu === null ? '<p>GPU<b>None</b></p>' : gauge('GPU', `${gpu}%`, gpu)) + (gpuMemory ? part(gpuMemory).replace('Memory', 'GPU memory') : '') + part(memory) : '<p>Load shows when it is awake.</p>'}${disks.map(([n, free, all]) => gauge(`Disk ${esc(n)}`, `${free} GB free`, (all - free) / all * 100)).join('')}</div>`;
  };

  function machinesHtml() {
    const list = allMachines(), m = M.by(list, ui.machine), asks = id => M.activeCards(state).filter(c => c.machine === id && c.need).length;
    if (!m) return page(`<div class="top"><div><h1>Machines</h1><p>${plural(list.length, 'machine', 'machines')}, ${list.filter(x => x.awake).length} awake.</p></div><button class="btn main" id="add-machine" data-act="panel" data-id="addmachine">Add a machine</button></div>
      <div class="fleet tiles">${list.map(x => `<section data-machine-tile="${x.id}"><h2><button id="m-${x.id}" data-act="machine" data-id="${x.id}">${esc(x.name)}</button>${asks(x.id) ? `<span class="badge" title="${plural(asks(x.id), 'question waits', 'questions wait')} for you">${asks(x.id)}</span>` : ''}</h2><p>${statusText(x)}. ${sessionText(x)}.${faultsHtml(x)}</p>${gauges(x)}</section>`).join('')}</div>`);
    const work = M.activeCards(state).filter(c => c.machine === m.id);
    return page(`<button class="btn small" id="all-machines" data-act="view" data-id="machines">All machines</button><h1 class="after">${esc(m.name)}</h1><p>${esc(m.system)}. ${statusText(m)}.</p>
      <div class="cols"><div><section><h2>Load</h2>${faultsHtml(m)}${gauges(m)}</section>
      <section><h2>${m.here ? 'Settings' : 'Remove'}</h2>${m.here ? '<p>Arbiter Agent, permission rules and theme.</p><button class="btn" data-act="view" data-id="config">Open Config</button>' : `<p>${esc(m.name)} keeps its files, but it stops the sync with your other machines.</p><button class="btn" data-act="machine-remove" data-id="${m.id}">Remove ${esc(m.name)}</button>`}</section></div>
      <section class="work"><h2>Work</h2><p>${sessionText(m)}.</p>${work.map(c => jobHtml(c, 'machine')).join('') || '<p>Arbiter has no work here.</p>'}
      ${m.others.length ? `<h3>Sessions that Arbiter did not start</h3>${m.others.map(o => `<div class="line"><b>${esc(o.who)}</b><span>${esc(o.folder)}, ${ago(o.min)}</span></div>`).join('')}` : ''}</section></div>`);
  }

  const lasts = m => m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : plural(Math.round(m / 1440), 'day', 'days');
  const windowName = m => m === 10080 ? 'This week' : m === 1440 ? 'Today' : `${lasts(m)} window`;
  const limitsHtml = cards => `<section class="limits" aria-labelledby="limits-title"><h2 id="limits-title">Agent limits</h2><div>${AGENTS.map(a => {
    const windows = M.by(machine.limits.map(l => ({ ...l, id: l.agent })), a)?.windows || [], n = cards.filter(c => c.who === a && !c.need).length;
    return `<section data-limit="${a}"><h3>${a}<span>${n ? `${plural(n, 'card', 'cards')}` : 'No work now'}</span></h3>${windows.map(w => {
      const out = M.runsOut(w), soon = out > 60 ? Math.round(out / 10) * 10 : out;
      return `<p>${windowName(w.length)}<b>${w.used}% used</b></p><i class="meter" aria-hidden="true"><i style="width:${Math.min(100, w.used)}%"></i></i><p>${out === 0 ? '<strong>Used up.</strong> ' : out ? `<strong>Runs out in about ${lasts(soon)}.</strong> ` : ''}Resets in ${lasts(w.reset)}.</p>`;
    }).join('') || '<p>This agent does not report a limit.</p>'}</section>`;
  }).join('')}</div></section>`;
  const homeHtml = () => {
    const { all, cards, on } = found(), by = groupBy(), asks = M.waiting(state).length, groups = grouped(by, by === 'recent' ? M.recent(cards) : cards, !on);
    return `<div class="stage"><div class="scroll" id="scroll" tabindex="-1"><div class="config"><div class="top"><div><h1>Dashboard</h1><p>${plural(machine.peers.length + 1, 'machine', 'machines')}, ${plural(allMachines().filter(m => m.awake).reduce((n, m) => n + M.sessionsOn(state, m, AGENTS).length, 0), 'session', 'sessions')} running. ${asks ? `${plural(asks, 'question waits', 'questions wait')} for you.` : 'Nothing waits for you.'}</p></div></div>
      ${limitsHtml(all)}
      <div class="fleet">${groups.map(g => { const n = g.cards.filter(c => c.need).length; return `<section data-group="${esc(g.id)}"><h2>${by === 'project' ? TH.mark(g.color) : ''}${by === 'machine' && !g.loose ? `<button id="m-${g.id}" data-act="machine" data-id="${g.id}">${esc(g.name)}</button>` : esc(g.name)}${n ? `<span class="badge" title="${plural(n, 'question waits', 'questions wait')} for you">${n}</span>` : ''}</h2><p>${esc(groupFacts(g, by))}</p>${by === 'machine' && !g.loose ? faultsHtml(g) : ''}${g.cards.map(c => jobHtml(c, by)).join('')}</section>`; }).join('') || '<p>No card matches your search and filter.</p>'}</div></div></div></div>`;
  };


  // Each preview is the real board in a shadow root, so its theme cannot leak into the page.
  const previews = new Map(), sampleState = M.sample();
  const useSample = b => M.projectsOf(state, b.id).reduce((n, p) => n + state.cards.filter(c => c.project === p.id).length, 0) < 4;
  const cssVars = t => Object.entries({ askBg: 'transparent', ...t.v }).map(([k, v]) => `--${k.replace(/[A-Z]/g, x => '-' + x.toLowerCase())}:${v}`).join(';');
  const fit = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--k', e.contentRect.width / e.target.dataset.w)));
  const seen = new IntersectionObserver(es => es.forEach(e => { e.target.dataset.seen = e.isIntersecting; if (e.isIntersecting) paint(e.target); }), { rootMargin: '300px' });
  let paintTimer;
  function paint(host) {
    const b = board(), sample = useSample(b), s = sample ? sampleState : state, src = sample ? { ...sampleState.boards[0], group: b.group } : b, small = innerWidth <= 760, t = TH.get(host.dataset.preview);
    const sign = JSON.stringify([src.lanes, src.group, small, M.projectsOf(s, src.id), s.cards.map(c => [c.id, c.title, c.lane, whoText(c), c.info, c.need?.ask])]);
    if (previews.get(host) === sign) return;
    previews.set(host, sign);
    const w = small ? 390 : 1440; host.dataset.w = w; host.style.setProperty('--k', host.clientWidth / w);
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    if (!root.firstChild) root.innerHTML = '<link rel="stylesheet" href="app.css"><div class="view mini" inert></div>';
    const mini = root.querySelector('.mini');
    mini.dataset.theme = t.id; mini.style.cssText = cssVars(t); mini.innerHTML = boardHtml(src, t, s, false);
  }
  function mountPreviews() {
    document.querySelectorAll('[data-preview]').forEach(h => { if (!h.dataset.w) { h.dataset.w = 1440; fit.observe(h); seen.observe(h); } });
    clearTimeout(paintTimer); paintTimer = setTimeout(() => document.querySelectorAll('[data-preview][data-seen=true]').forEach(paint), 160);
  }

  const PANELS = {
    addmachine() {
      return `<h1>Add a machine</h1><p>These devices are on your tailnet, but Arbiter does not use them yet.</p>${machine.found.map(f => `<h2>${esc(f.name)}</h2><p>${esc(f.system)}. ${f.ready ? 'Arbiter runs on it.' : 'Arbiter is not installed on it.'}</p>${f.ready ? `<button class="btn main" data-act="machine-add" data-id="${f.id}">Add ${esc(f.name)}</button>` : `<ol class="steps"><li>Install Arbiter on ${esc(f.name)}.</li><li>Run <code>arb join ${esc(machine.name)}</code> there.</li></ol>`}`).join('') || '<p>No more devices were found.</p>'}
        <h2>What a new machine gets</h2><p>It gets a copy of all your boards, and agents can work on it. It starts with its own empty permission rules.</p>`;
    },
    card(b) {
      const c = M.by(state.cards, ui.panel.id); if (!c) return '';
      const home = M.boardOf(state, c), lane = M.by(home.lanes, c.lane), p = project(c), next = home.lanes[home.lanes.indexOf(lane) + 1];
      return `<div class="proj">${TH.mark(p.color)}${esc(p.name)}</div><h1>${esc(c.title)}</h1>${c.spec ? `<p>${esc(c.spec)}</p>` : '<p>No requirement is written yet.</p>'}
        ${c.need ? `<div class="ask"><h2>${esc(c.need.ask)}</h2><div class="btns">${answers(c)}</div></div>` : ''}
        <h2>Checks</h2><ul class="facts">${Object.entries(M.CHECKS).map(([k, n]) => `<li>${n}<span>${c.checks[k] === true ? 'Yes' : c.checks[k] === false ? 'No' : 'Not run'}</span></li>`).join('')}</ul>
        ${field('Lane', 'f-move', `<select id="f-move" data-act="move" data-id="${c.id}">${options(home.lanes.map(l => [l.id, l.name]), c.lane)}</select>`)}
        ${next ? `<button class="btn wide" data-act="next" data-id="${c.id}" data-to="${next.id}">Move to ${esc(next.name)}</button>` : ''}
        <h2>What the agent reads in ${esc(lane.name)}</h2><p>${esc(lane.guidance) || 'This lane has no guidance.'}</p>
        <h2>History</h2>${c.path.length ? `<ol class="path">${c.path.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '<p>Nothing has happened to this card yet.</p>'}
        <h2>Edit this card</h2>${field('Title', 'k-title', `<input id="k-title" data-card-field="title" value="${esc(c.title)}" maxlength="40">`)}${field('Requirement', 'k-spec', `<textarea id="k-spec" data-card-field="spec" rows="3">${esc(c.spec)}</textarea>`)}<button class="btn wide" data-act="card-delete" data-id="${c.id}">Delete card</button>`;
    },
    project() {
      const p = M.by(state.projects, ui.panel.id); if (!p) return '';
      return `<h1>${esc(p.name)}</h1>${field('Project name', 'j-name', `<input id="j-name" data-project-name value="${esc(p.name)}" maxlength="24">`)}
        <fieldset><legend>Symbol and color</legend><div class="symbols">${SYMBOLS.map((n, i) => `<button id="s-${i}" data-act="symbol" data-n="${i}" aria-label="${n}" aria-pressed="${p.color % 8 === i}">${TH.mark(i)}</button>`).join('')}</div></fieldset>
        ${field('Board', 'p-' + p.id, `<select id="p-${p.id}" data-act="project-move" data-id="${p.id}">${options(state.boards.map(x => [x.id, x.name]), p.board)}</select>`)}<p class="hint">A project is on one board only. Its cards go with it.</p>
        ${ui.panel.map ? mapHtml(M.by(state.boards, p.board)) : ''}
        <h2>Delete</h2><p>This also deletes ${cardCount(p.id)}. Files and git branches stay.</p><button class="btn" data-act="project-delete">Delete project</button>`;
    },
    newcard(b) {
      return `<h1>New card</h1><form data-act="card-add">${field('Title', 'k-new', '<input id="k-new" name="title" maxlength="40" required>')}${field('Project', 'k-project', `<select id="k-project" name="project">${options(M.projectsOf(state, b.id).map(p => [p.id, p.name]))}</select>`)}<button class="btn main">Add to ${esc(b.lanes[0].name)}</button></form>`;
    },
    lane(b) {
      const l = M.by(b.lanes, ui.panel.id); if (!l) return '';
      const i = b.lanes.indexOf(l);
      return `<h1>${esc(l.name)} lane</h1>
        ${field('Name', 'l-name', `<input id="l-name" data-lane-field="name" value="${esc(l.name)}" maxlength="24">`)}
        ${field('Guidance for the agent', 'l-guidance', `<textarea id="l-guidance" data-lane-field="guidance" rows="6">${esc(l.guidance)}</textarea>`)}
        ${field('Kind', 'l-kind', `<select id="l-kind" data-lane-field="kind">${options(M.KINDS.map(k => [k, KIND_NAMES[k]]), l.kind)}</select>`)}
        <div class="two"><div>${field('Card limit (0 is none)', 'l-limit', `<input id="l-limit" data-lane-field="limit" type="number" min="0" max="99" value="${l.limit}">`)}</div><div>${field('Who works here', 'l-role', `<select id="l-role" data-lane-field="role">${options(['Arbiter Agent', 'Spec writer', 'Builder', 'Reviewer', 'Tester', 'You'].map(r => [r, r]), l.role)}</select>`)}</div></div>
        <fieldset><legend>A card can enter only when</legend>${Object.entries(M.CHECKS).map(([k, n]) => `<label class="check"><input type="checkbox" id="l-${k}" data-lane-check="${k}"${l.checks.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</fieldset>
        <div class="btns"><button class="btn" data-act="lane-left"${i ? '' : ' disabled'}>Move left</button><button class="btn" data-act="lane-right"${i < b.lanes.length - 1 ? '' : ' disabled'}>Move right</button><button class="btn" data-act="lane-add"${b.lanes.length < 10 ? '' : ' disabled'}>Add a lane after this</button><button class="btn" data-act="lane-delete">Delete lane</button></div>`;
    },
    'new'() {
      return `<h1>New board</h1><p>A board has its own projects and lanes. You can change the lanes later.</p><form data-act="board-add">${field('Name', 'n-name', '<input id="n-name" name="name" maxlength="30" required>')}${field('Start with the lanes from', 'n-from', `<select id="n-from" name="from">${options([...Object.entries(M.TEMPLATES).map(([k, x]) => [k, `${x.name} (default)`]), ...state.boards.map(b => [b.id, b.name])], 'team')}</select>`)}<button class="btn main">Create board</button></form>`;
    }
  };
  function mapHtml(b) {
    const { project: id, to, map } = ui.panel.map, target = M.by(state.boards, to);
    return `<form class="ask" data-act="project-map"><h2>Where do the cards from ${esc(M.by(state.projects, id).name)} go?</h2><p>${esc(target.name)} has no matching lane for these.</p>${Object.keys(map).filter(k => !map[k]).map(k => field(esc(M.by(b.lanes, k).name), 'm-' + k, `<select id="m-${k}" name="${k}">${options(target.lanes.map(l => [l.id, l.name]))}</select>`)).join('')}<button class="btn main">Move the project</button></form>`;
  }

  root.innerHTML = '<header class="bar" id="bar"></header><nav class="rail" id="rail" aria-label="Pages"></nav><main id="main"><div class="view"><div class="find" id="find"></div><div id="view"></div></div></main><dialog id="modal"></dialog>';
  const $ = id => document.getElementById(id);

  function drawBar() {
    const waits = M.waiting(state).length, on = ui.panel?.type === 'new' ? 't-new' : { home: 't-home', config: 't-config', machines: 't-machines', inbox: 't-inbox' }[ui.view] || 'b-' + board().id;
    const tab = (id, act, text, data = '', more = '') => `<button id="${id}" data-act="${act}" data-id="${data}" aria-current="${id === on ? 'page' : 'false'}" ${more}>${text}</button>`;
    $('bar').innerHTML = `<button class="logo" id="t-logo" data-act="view" data-id="home" title="Dashboard">Arbiter</button><nav aria-label="Boards">${state.boards.map(x => tab('b-' + x.id, 'go', esc(x.name), x.id)).join('')}${tab('t-new', 'panel', '+', 'new', 'aria-label="New board"')}</nav>`;
    $('rail').innerHTML = [['home', 'Dashboard'], ['inbox', 'Inbox'], ['machines', 'Machines'], ['config', 'Config']].map(([k, name]) => tab('t-' + k, 'view', `${icon(ICONS[k])}<span>${name}</span>${k === 'inbox' && waits ? `<b class="badge">${waits}</b>` : ''}`, k, k === 'inbox' ? `aria-label="Inbox, ${waits} waiting"` : '')).join('');
    document.title = waits ? `(${waits}) Arbiter` : 'Arbiter';
  }
  function drawTheme() {
    const t = theme(), page = document.documentElement;
    page.dataset.theme = t.id; page.dataset.mode = t.mode; page.style.cssText = cssVars(t);
  }
  function drawView() {
    const b = board(), t = theme(), view = $('view'), old = $('scroll'), at = old && [old.scrollLeft, old.scrollTop], key = ui.view + (ui.machine || '') + (ui.view === 'config' ? b.id + useSample(b) : ui.view === 'board' ? b.id + isList() : '');
    const same = view.dataset.key === key, tops = same ? [...view.querySelectorAll('.lane > .cards')].map(x => [x.parentNode.dataset.lane, x.scrollTop]).filter(x => x[1]) : [];
    // The previews stay in place, because a new shadow root loads its styles again and flashes.
    if (ui.view === 'config' && same) { $('config-top').innerHTML = configTop(); for (const x of TH.list) $('th-' + x.id).setAttribute('aria-pressed', x === t); }
    else {
      view.innerHTML = { board: () => isList() ? listHtml() : boardHtml(b, t), home: homeHtml, inbox: inboxHtml, settings: () => settingsHtml(b), config: () => configHtml(t), machines: machinesHtml }[ui.view]();
      if (at && same) [$('scroll').scrollLeft, $('scroll').scrollTop] = at;
      const names = view.querySelector('.backdrop'); if (names) names.parentNode.style.setProperty('--names', names.offsetHeight + 'px');
      for (const [id, top] of tops) { const x = view.querySelector(`.lane[data-lane="${id}"] > .cards`); if (x) x.scrollTop = top; }
      view.dataset.key = key;
    }
    if (ui.view === 'config') mountPreviews();
  }
  function drawPanel() {
    const body = ui.panel && PANELS[ui.panel.type](board()), key = ui.panel && ui.panel.type + ui.panel.id; let side = document.querySelector('.panel');
    $('main').className = body ? 'with-panel' : '';
    if (!body) return side?.remove();
    if (!side) { side = document.createElement('aside'); side.className = 'panel'; side.setAttribute('aria-label', 'Details'); $('main').append(side); }
    const top = side.dataset.key === key ? side.scrollTop : 0; side.dataset.key = key;
    side.innerHTML = `<button class="close" id="close" data-act="close" aria-label="Close"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2"/></svg></button>${body}`;
    side.scrollTop = top;
  }
  function draw() {
    const focus = document.activeElement?.id;
    drawTheme(); drawBar(); drawFind(); drawView(); drawPanel();
    if (ui.panel?.id && ui.panel.id !== shown) (ui.panel.type === 'card' ? $('c-' + ui.panel.id) || $('w-' + ui.panel.id) : $((ui.view === 'settings' ? 'g-' : 'h-') + ui.panel.id))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    shown = ui.panel?.id;
    if (focus) $(focus)?.focus({ preventScroll: true });
  }
  // A card that is scrolled out of sight would fly over the page during the fade.
  function onlyVisible() {
    for (const el of document.querySelectorAll('[style*="view-transition-name"]')) {
      const a = el.getBoundingClientRect(), b = el.closest('.lane > .cards, .scroll').getBoundingClientRect();
      if (a.bottom > b.bottom + 6 || a.top < b.top - 6) el.style.viewTransitionName = 'none';
    }
  }
  function fade(then) {
    const go = () => { draw(); then?.(); };
    if (!document.startViewTransition || theme().still || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    onlyVisible();
    document.startViewTransition(() => { go(); onlyVisible(); });
  }
  function update(move) { save(); if (move) fade(); else draw(); }
  function say(text, action) {
    clearTimeout(timer); pending = action || null;
    toastBox.innerHTML = `<p>${esc(text)}</p>${action ? `<button data-act="pending">${esc(action.label)}</button>` : ''}<button data-act="hush" aria-label="Close message">Close</button>`;
    toastBox.className = 'on'; timer = setTimeout(hush, action ? 12000 : 6000);
  }
  function hush() { toastBox.className = ''; toastBox.innerHTML = ''; pending = null; }

  const modal = $('modal'), radios = (name, list, on) => list.map(([k, n]) => `<label class="check"><input type="radio" name="${name}" value="${k}"${k === on ? ' checked' : ''}>${n}</label>`).join('');
  // Shows what a command rule covers before the user adds it.
  const ruleSay = f => {
    const words = M.commandWords(f.text.value);
    $('u-say').textContent = f.kind.value !== 'Command' || !words ? '' : f.list.value !== 'allow' ? '' : M.isBroad(words) ? `“${words}” can run any program, so this rule allows almost everything.` : `Covers each command that starts with “${words}”, with any flags. A flag that adds a new danger still asks you.`;
  };
  const MODALS = {
    rule: () => ['New rule', `<fieldset><legend>This rule is for a</legend><div class="across">${radios('kind', [['Command', 'Command'], ['Location', 'Location'], ['Action', 'Action']], 'Command')}</div></fieldset>
      ${field('Command, location or action', 'u-text', '<input id="u-text" name="text" maxlength="120" required autocomplete="off" spellcheck="false" placeholder="git push origin main">')}<p class="hint" id="u-say" role="status"></p><p class="hint for-place">“Allow” lets an agent read and change files there, as in the project. It does not allow commands.</p>
      <fieldset><legend>When an agent wants to do it</legend><div class="across">${radios('list', LISTS, 'allow')}</div></fieldset>`, 'Add rule'],
    agent: () => ['Add an agent', `<fieldset><legend>Type</legend>${radios('type', [['endpoint', 'OpenAI-compatible server'], ['command', 'Agent on this machine']], 'endpoint')}</fieldset>
      ${field('Name', 'a-name', '<input id="a-name" name="name" maxlength="24" required autocomplete="off">')}
      <fieldset class="part" id="for-endpoint">${field('Address', 'a-address', '<input id="a-address" name="address" required autocomplete="off" spellcheck="false" placeholder="192.168.1.20:8080">')}
        ${field('API key (optional)', 'a-key', '<input id="a-key" name="key" type="password" autocomplete="off">')}<p class="hint">This preview does not save the key.</p></fieldset>
      <fieldset class="part" id="for-command" hidden disabled>${field('Command', 'a-command', '<input id="a-command" name="command" required autocomplete="off" spellcheck="false" placeholder="my-agent --quiet">')}</fieldset>
      ${field('Model (optional)', 'a-model', '<div class="add"><input id="a-model" name="model" list="a-models" autocomplete="off" spellcheck="false" placeholder="Default model"><button type="button" class="btn" id="a-find" data-act="find-models">Find models</button></div><datalist id="a-models"></datalist>')}<p class="hint" id="a-say" role="status"></p>`, 'Add agent'],
    model: id => [`Model for ${esc(M.by(machine.agents, id).name)}`, `${field('Model name', 'o-model', `<input id="o-model" name="model" required autocomplete="off" spellcheck="false" value="${esc(M.by(machine.agents, id).model)}">`)}<input type="hidden" name="agent" value="${id}">`, 'Use this model']
  };
  function openModal(type, id) {
    const [title, body, done] = MODALS[type](id);
    modal.innerHTML = `<form data-act="modal-${type}" aria-labelledby="modal-title"><h1 id="modal-title">${title}</h1>${body}<div class="btns end"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn main">${done}</button></div></form>`;
    modal.showModal(); modal.querySelector('input:not([type=radio])').focus();
  }
  async function findModels() {
    const url = M.endpoint($('a-address').value), key = $('a-key').value, tell = t => { if ($('a-say')) $('a-say').textContent = t; };
    if (!url) return tell('Type the address first.');
    tell(`Asking ${url} for its models.`);
    try {
      const r = await fetch(url + '/models', { headers: key ? { Authorization: 'Bearer ' + key } : {}, signal: AbortSignal.timeout(5000) });
      if (!r.ok) return tell(r.status === 401 || r.status === 403 ? 'The server did not accept the API key.' : `The server answered with error ${r.status}.`);
      const names = (await r.json()).data.map(x => x.id);
      if (!$('a-models')) return;
      $('a-models').innerHTML = names.map(x => `<option value="${esc(x)}">`).join('');
      tell(names.length ? `Models: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ` and ${names.length - 8} more` : ''}.` : 'The server has no models.');
    } catch { tell('No list from this address. You can type the model name, or leave it empty.'); }
  }

  function tryMove(id, laneId) {
    const faults = M.moveCard(state, id, laneId);
    if (faults.length) { say(faults.join(' '), { label: 'Move it anyway', run() { M.moveCard(state, id, laneId, { override: true }); update(true); } }); draw(); }
    else { hush(); update(true); }
  }
  function setLane(key, value) {
    const faults = M.editLanes(state, board().id, ls => { M.by(ls, ui.panel.id)[key] = key === 'limit' ? Math.min(99, Math.max(0, Math.floor(+value) || 0)) : value; });
    save(); return faults;
  }
  function change(fn) {
    const faults = M.editLanes(state, board().id, fn);
    if (faults.length) { say(faults.join(' ')); draw(); return false; }
    update(); return true;
  }

  const ACT = {
    card: d => { ui.panel = { type: 'card', id: d.id }; draw(); },
    open: d => { const c = M.by(state.cards, d.id); state.current = M.boardOf(state, c).id; ui = { view: 'board', panel: { type: 'card', id: d.id }, lane: c.lane }; if (!found().cards.includes(c)) look().filter = {}; update(); },
    menu: d => { ui.menu = ui.menu === d.id ? null : d.id; drawFind(); $(ui.menu ? 'pop' : 'v-' + d.id).querySelector('[aria-pressed=true],input,button')?.focus(); if (!ui.menu) $('v-' + d.id).focus(); },
    mode: d => { look().list = d.id === 'list'; update(true); },
    look: d => { if (isList()) look().by = d.id; else board().group = d.id; ui.menu = null; update(true); $('v-look').focus(); },
    lane: d => { ui.panel = { type: 'lane', id: d.id }; draw(); },
    machine: d => { ui = { view: 'machines', machine: d.id, panel: null, lane: null }; fade(() => $('scroll').focus({ preventScroll: true })); },
    'machine-add': d => { const { name } = M.by(machine.found, d.id); if (M.addMachine(machine, d.id)) { update(); say(`${name} is added.`); } },
    'machine-remove': d => { const { name } = M.by(machine.peers, d.id), old = [machine.peers, machine.found], faults = M.removeMachine(state, machine, d.id); if (faults.length) return say(faults.join(' ')); ui = { view: 'machines', panel: null, lane: null }; update(); say(`${name} is removed.`, { label: 'Undo', run() { [machine.peers, machine.found] = old; update(); } }); },
    'show-all': () => { look().filter = {}; ui.query = ''; update(); $('v-filter').focus(); },
    project: d => { ui.panel = { type: 'project', id: d.id }; draw(); },
    panel: d => { ui.panel = ui.panel?.type === d.id ? null : { type: d.id }; draw(); $('n-name')?.focus(); },
    newcard: () => { if (!M.projectsOf(state, board().id).length) { ui = { view: 'settings', panel: null, lane: null }; draw(); $('new-project').focus(); return say('Add a project first. Each card belongs to a project.'); } ui = { view: 'board', panel: { type: 'newcard' }, lane: ui.lane }; draw(); $('k-new').focus(); },
    close: () => { const { type, id } = ui.panel || {}, back = { card: ['w-', 'c-'], lane: ['g-', 'h-'], project: ['q-', 'r-'] }[type]; ui.panel = null; draw(); ((back || []).map(x => $(x + id)).find(Boolean) || $({ new: 't-new', newcard: 't-card', addmachine: 'add-machine' }[type]) || $('scroll')).focus({ preventScroll: true }); },
    go: d => { state.current = d.id; ui = { view: 'board', panel: null, lane: null }; update(true); },
    view: d => { ui = { view: d.id, panel: null, lane: null }; fade(); },
    tab: d => { ui.lane = d.id; draw(); },
    theme: d => { machine.theme = d.id; update(true); },
    symbol: d => { M.by(state.projects, ui.panel.id).color = +d.n; update(); },
    'project-delete': () => { const gone = M.removeProject(state, ui.panel.id); ui.panel = null; update(); say(`${gone.project.name} is deleted.`, { label: 'Undo', run() { M.restoreProject(state, gone); update(); } }); },
    'card-delete': d => { const c = M.by(state.cards, d.id); state.cards = state.cards.filter(x => x !== c); ui.panel = null; update(); say(`${c.title} is deleted.`, { label: 'Undo', run() { if (project(c)) state.cards.push(c); update(); } }); },
    'board-delete': () => { const name = board().name, faults = M.removeBoard(state, board().id); if (faults.length) return say(faults.join(' ')); ui = { view: 'board', panel: null, lane: null }; update(); say(`${name} is deleted.`); },
    'rule-remove': d => { const [gone] = machine.rules.splice(+d.id, 1); update(); say(`The rule for ${gone.text} is deleted.`, { label: 'Undo', run() { machine.rules.splice(+d.id, 0, gone); update(); } }); },
    'rule-reset': d => { M.chooseDefault(machine, d.id); update(); $(`base-${d.id}-${M.by(M.defaultRules(machine), d.id).list}`).focus(); },
    'agent-remove': d => { const old = [machine.agents, machine.agent], { name } = M.by(machine.agents, d.id); if (M.removeAgent(machine, d.id)) { update(); say(`${name} is deleted.`, { label: 'Undo', run() { [machine.agents, machine.agent] = old; update(); } }); } },
    modal: d => openModal(d.id),
    'modal-close': () => modal.close(),
    'find-models': findModels,
    answer: d => { const c = M.by(state.cards, d.id); M.answer(state, d.id, +d.n); say(`${c.title}: ${c.info || 'answered'}.`); update(true); },
    next: d => tryMove(d.id, d.to),
    pending: () => { const p = pending; hush(); p?.run(); },
    hush,
    'lane-left': () => shift(-1), 'lane-right': () => shift(1),
    'lane-add': () => { let id; const at = ui.panel.id; if (change(ls => { id = M.uid(ls, 'new-lane'); ls.splice(ls.findIndex(l => l.id === at) + 1, 0, { id, name: 'New lane', kind: 'check', limit: 0, role: 'Reviewer', checks: [], guidance: '' }); })) { ui.panel = { type: 'lane', id }; draw(); const f = $('l-name'); f.focus(); f.select(); } },
    'lane-delete': () => { const id = ui.panel.id; if (change(ls => ls.splice(ls.findIndex(l => l.id === id), 1))) { ui.panel = null; draw(); } }
  };
  const shift = d => change(ls => { const i = ls.findIndex(l => l.id === ui.panel.id); ls.splice(i + d, 0, ls.splice(i, 1)[0]); });

  modal.addEventListener('mousedown', e => { if (e.target === modal) modal.close(); });
  document.addEventListener('click', e => { const el = e.target.closest('button[data-act]'); if (ui.menu && !e.target.closest('.pop,[data-act=menu]')) { ui.menu = null; drawFind(); } if (el && ACT[el.dataset.act]) ACT[el.dataset.act](el.dataset); });
  document.addEventListener('change', e => {
    const el = e.target, d = el.dataset;
    if (el.name === 'kind' || el.name === 'list') ruleSay(el.form);
    if (el.name === 'kind') $('u-text').placeholder = { Command: 'git push origin main', Location: '~/datasets', Action: 'Write to the shared database' }[el.value];
    if (d.act === 'move') return tryMove(d.id, el.value);
    if (d.filter) { const v = look(), old = found().filter; v.filter = { ...old, [d.filter]: el.checked ? [...old[d.filter] || [], el.value] : old[d.filter].filter(x => x !== el.value) }; save(); drawNote(); return drawView(); }
    if (d.act === 'board-name') { el.value = board().name; return; }
    if ('projectName' in d) { el.value = M.by(state.projects, ui.panel.id).name; return; }
    if (d.cardField) { el.value = M.by(state.cards, ui.panel.id)[d.cardField]; return; }
    if (d.rule) { const [, group, id] = d.rule.match(/^(own|base)-(.+)$/); if (group === 'own') machine.rules[+id].list = el.value; else M.chooseDefault(machine, id, el.value); return update(); }
    if ('agent' in d) { machine.agent = el.value; return update(); }
    if (d.model) { const a = M.by(machine.agents, d.model); if (el.value === '+') { el.value = a.model; return openModal('model', a.id); } a.model = el.value; return save(); }
    if (el.name === 'type') { for (const k of ['endpoint', 'command']) $('for-' + k).hidden = $('for-' + k).disabled = k !== el.value; $('a-find').hidden = el.value !== 'endpoint'; $('a-say').textContent = ''; return; }
    if (d.act === 'project-move') {
      const map = M.mapLanes(state, d.id, el.value), name = M.by(state.projects, d.id).name, to = M.by(state.boards, el.value).name;
      if (Object.values(map).some(v => !v)) { ui.panel.map = { project: d.id, to: el.value, map }; return draw(); }
      M.moveProject(state, d.id, el.value, map); ui.panel = null; say(`${name} is now on ${to}.`); return update();
    }
    if (d.laneField) { const faults = setLane(d.laneField, el.value); if (faults.length) say(faults.join(' ')); el.value = M.by(board().lanes, ui.panel.id)[d.laneField]; if (el.tagName === 'SELECT') drawView(); }
    if (d.laneCheck) change(ls => { const l = M.by(ls, ui.panel.id); l.checks = el.checked ? [...l.checks, d.laneCheck] : l.checks.filter(k => k !== d.laneCheck); });
  });
  // Text saves on each key. A redraw of the panel on blur would lose the next click.
  document.addEventListener('input', e => {
    const el = e.target, d = el.dataset;
    if (el.id === 'u-text') return ruleSay(el.form);
    if ('search' in d) { ui.query = el.value; drawNote(); return drawView(); }
    if (d.act === 'board-name' && el.value.trim()) { board().name = el.value.trim(); $('b-' + board().id).textContent = $('config-title').textContent = board().name; save(); }
    if ('projectName' in d && el.value.trim()) { M.by(state.projects, ui.panel.id).name = el.value.trim(); save(); drawView(); }
    if (d.cardField && (el.value.trim() || d.cardField === 'spec')) { M.by(state.cards, ui.panel.id)[d.cardField] = el.value.trim(); M.by(state.cards, ui.panel.id).at = Date.now(); save(); drawView(); }
    if (d.laneField && el.tagName !== 'SELECT' && !setLane(d.laneField, el.value).length && d.laneField !== 'guidance') drawView();
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), act = e.target.dataset.act, b = board();
    if (act === 'project-map') { const m = ui.panel.map; M.moveProject(state, m.project, m.to, { ...m.map, ...f }); ui.panel = null; say(`${M.by(state.projects, m.project).name} is now on ${M.by(state.boards, m.to).name}.`); return update(); }
    if (act === 'modal-rule') { const text = f.text.trim(); if (!text) return; const did = M.addRule(machine, f.list, f.kind, text); modal.close(); update(); return say({ added: 'The rule is active on this machine.', moved: 'This rule existed. Your new choice is active.', same: 'This rule already exists.', empty: 'This rule has no command, only flags.' }[did]); }
    if (act === 'modal-agent') { const a = M.addAgent(machine, { ...f, models: [...document.querySelectorAll('#a-models option')].map(x => x.value) }); if (!a) { $('a-say').textContent = f.type === 'endpoint' ? 'This address is not correct. Use an address such as 192.168.1.20:8080.' : 'Type a name and a command.'; return; } modal.close(); update(); return say(`${a.name} is added. Choose it in the table to use it.`); }
    if (act === 'modal-model') { M.by(machine.agents, f.agent).model = f.model.trim(); modal.close(); return update(); }
    const name = (f.name || f.title || '').trim(); if (!name) return;
    if (act === 'project-add') { M.addProject(state, b.id, name); update(); $('new-project').value = ''; return; }
    if (act === 'card-add') state.cards.push({ id: M.uid(state.cards, f.project + '-' + name), project: f.project, lane: b.lanes[0].id, title: name, who: '', machine: '', info: '', need: null, spec: '', checks: {}, path: ['You added it'], at: Date.now() }), ui.panel = null;
    if (act === 'board-add') { state.current = M.addBoard(state, name, f.from).id; ui = { view: 'settings', panel: null, lane: null }; }
    update();
    if (act === 'card-add' && !found().cards.includes(state.cards.at(-1))) say(`${name} is added, but your filter hides it.`, { label: 'Clear the filter', run: ACT['show-all'] });
  });

  let drag = null;
  const clear = () => document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
  document.addEventListener('dragstart', e => { const li = e.target.closest?.('[data-card]'); if (li) { drag = li.dataset.card; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); } });
  document.addEventListener('dragover', e => { const l = drag && e.target.closest('.view [data-lane]'); if (l) { e.preventDefault(); if (!l.classList.contains('over')) { clear(); l.classList.add('over'); } } });
  document.addEventListener('drop', e => { const l = drag && e.target.closest('.view [data-lane]'); if (l) { e.preventDefault(); tryMove(drag, l.dataset.lane); } });
  document.addEventListener('dragend', () => { drag = null; clear(); });

  document.addEventListener('keydown', e => {
    if (modal.open) return;
    if (e.key === 'Escape') { if (ui.menu) ACT.menu({ id: ui.menu }); else if (e.target.id === 'v-search' && ui.query) { ui.query = e.target.value = ''; drawNote(); drawView(); } else if (toastBox.className) hush(); else if (ui.panel) ACT.close(); return; }
    const line = e.target.closest?.('.row,.pick'), step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (line && step) { const all = [...document.querySelectorAll(line.matches('.row') ? '.row' : '.pick')]; e.preventDefault(); return all[all.indexOf(line) + step]?.focus(); }
    const card = e.target.closest?.('.card'), d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!card || !d) return;
    e.preventDefault();
    const col = b => [...document.querySelectorAll(`.view [data-lane="${b}"] .card`)], ids = board().lanes.map(l => l.id), at = ids.indexOf(card.closest('[data-lane]').dataset.lane), row = col(ids[at]).indexOf(card);
    if (d[1]) return col(ids[at])[row + d[1]]?.focus();
    for (let i = at + d[0]; i >= 0 && i < ids.length; i += d[0]) { const c = col(ids[i]); if (c.length) return c[Math.min(row, c.length - 1)].focus(); }
  });

  draw();
})();
