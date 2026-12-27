// Dashboard, inbox, machines, board settings and Config (2026-12-27)
import { memo, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as M from '../../core/model.ts';
import type { Card, Config, List, State } from '../../core/model.ts';
import { sample } from '../../core/sample.ts';
import sheet from './app.css?inline';
import { BoardView, openMachine } from './Board.tsx';
import { Draft, Field, Options, Tool } from './fields.tsx';
import { AGENTS, KIND_NAMES, Page, ago, allMachines, board, css, found, groupBy, grouped, isOpen, laneOf, lookPatch, machineName, openPanel, plural, project, since, theme, waits, whoText, $ } from './look.tsx';
import type { Group, Place } from './look.tsx';
import { act, ask, fade, now, say, set } from './store.ts';
import { mark, themeOf, themes } from './themes.tsx';
import type { Theme } from './themes.tsx';

export const go = (view: 'home' | 'board' | 'inbox' | 'machines' | 'config') => fade({ view, at: null, panel: null, lane: null, menu: null });

export async function answer(c: Card, option: number) {
  if (await act('card.answer', { id: c.id, option })) say(`${c.title}: ${M.find(now().state.cards, c.id)?.info || 'answered'}.`);
}
export const Answers = ({ c }: { c: Card }) => c.need!.options.map((o, i) => <button key={o.label} className={i ? 'btn' : 'btn main'} onClick={() => answer(c, i)}>{o.label}</button>);
function openCard(c: Card) {
  set({ board: M.boardOf(now().state, c).id, view: 'board', panel: { type: 'card', id: c.id }, lane: c.lane });
  if (!found().cards.includes(c)) set({ ...lookPatch({ filter: {} }), query: '' });
}

export function Inbox() {
  const list = M.waiting(now().state);
  return <div className="stage"><div className="scroll" id="scroll" tabIndex={-1}><div className="inbox">
    <h1>{list.length ? waits(list.length) : 'Nothing waits for you'}</h1><p>{list.length ? 'From all boards, oldest first.' : 'The agents have what they need. New questions from every board appear here.'}</p>
    {list.map(c => { const p = project(c); return <article key={c.id}><div className="proj">{mark(p.color)}{p.name}, on {M.boardOf(now().state, c).name}<time>{ago(since(c.need!.at))}</time></div><h2>{c.title}: {c.need!.ask}</h2><p>{[whoText(c), c.spec].filter(Boolean).join('. ')}</p>
      <div className="btns"><Answers c={c} /><button className="btn" onClick={() => openCard(c)}>See the card</button></div></article>; })}
  </div></div></div>;
}

const cardCount = (id: string) => plural(now().state.cards.filter(c => c.project === id).length, 'card');
export function Settings() {
  const b = board(), { state, machine } = now(), own = M.projectsOf(state, b.id), [name, setName] = useState('');
  const remove = async () => { if (await act('board.remove', { id: b.id })) { fade({ view: 'board', panel: null, lane: null }); say(`${b.name} is deleted.`); } };
  return <Page><button className="btn small" id="to-board" onClick={() => go('board')}>Back to the board</button><h1 className="after" id="config-title">{b.name}</h1><p>These settings belong to this board. They go with the board to each machine that has it.</p>
    <div className="cols even"><div>
      <section><Field label="Board name" id="b-name"><Draft key={b.id} id="b-name" value={b.name} maxLength={30} blank={() => {}} save={v => act('board.edit', { id: b.id, name: v })} /></Field></section>
      <section><div className="title"><h2>Projects</h2><button className="btn" id="add-folders" onClick={() => set({ dialog: { type: 'folders' } })}>Add from folders</button></div>
        {own.map(p => <button key={p.id} className="line" id={'q-' + p.id} onClick={() => openPanel('project', p.id)} aria-current={isOpen('project', p.id)}>{mark(p.color)}<b>{p.name}</b><span>{cardCount(p.id)}{!now().demo && !p.folders[machine.id] && ', no folder'}</span></button>)}{!own.length && <p>This board has no projects yet.</p>}
        <form className="add" onSubmit={async e => { e.preventDefault(); if (name.trim() && await act('project.add', { board: b.id, name })) setName(''); }}><input id="new-project" value={name} onChange={e => setName(e.target.value)} maxLength={40} required aria-label="Name of the new project" placeholder="New project" /><button className="btn">Add</button></form></section></div>
    <div>
      <section><h2>Lanes</h2>{b.lanes.map(l => <button key={l.id} className="line" id={'g-' + l.id} onClick={() => openPanel('lane', l.id)} aria-current={isOpen('lane', l.id)}><b>{l.name}</b><span>{KIND_NAMES[l.kind]}{l.limit ? `, limit ${l.limit}` : ''}</span></button>)}</section>
      <section><h2>Delete this board</h2>{own.length ? <p>Move or delete its projects first.</p> : state.boards.length === 1 ? <p>Arbiter needs at least one board.</p> : <button className="btn" onClick={remove}>Delete board</button>}</section></div></div></Page>;
}

export const LISTS: [List, string][] = [['allow', 'Allow'], ['ask', 'Ask'], ['never', 'Never']];
const Rounds = ({ name, on, label, safety, pick }: { name: string; on: List; label: string; safety?: boolean; pick: (l: List) => void }) => LISTS.map(([k, n]) => safety && k === 'allow' ? <td key={k} className="pickcell"><span className="hide">Not possible</span></td>
  : <td key={k} className="pickcell"><label><input type="radio" name={name} id={`${name}-${k}`} value={k} checked={on === k} onChange={() => pick(k)} aria-label={`${n}: ${label}`} /></label></td>);

function AgentTable({ m }: { m: Config }) {
  const remove = async (id: string) => {
    const agent = M.by(m.agents, id), back = { agent, at: m.agents.indexOf(agent), chosen: m.agent === id };
    if ((await act('agent.remove', { id }))?.ok) say(`${agent.name} is deleted.`, 'Undo', () => act('agent.restore', back));
  };
  return <table className="table agents"><thead><tr><th scope="col">Use</th><th scope="col">Agent</th><th scope="col" className="wide">Runs with</th><th scope="col">Model</th><th scope="col"><span className="hide">Delete</span></th></tr></thead><tbody>
    {m.agents.map(a => <tr key={a.id} className={m.agent === a.id ? 'on' : ''}><td className="pickcell"><label><input type="radio" name="agent" id={'agent-' + a.id} checked={m.agent === a.id} onChange={() => act('config.agent', { id: a.id })} aria-label={`Use ${a.name}`} /></label></td><th scope="row">{a.name}</th>
      <td className="wide">{a.address ? `${a.address}${a.key ? ', with a key' : ''}` : <code>{a.command}</code>}</td>
      <td><select id={'model-' + a.id} value={a.model} onChange={e => e.target.value === '+' ? set({ dialog: { type: 'model', id: a.id } }) : act('agent.model', { id: a.id, model: e.target.value })} aria-label={`Model for ${a.name}`}><Options list={[['', 'Default'], ...[...new Set([...a.models, a.model])].filter(Boolean).map((x): [string, string] => [x, x]), ['+', 'Other model…']]} /></select></td>
      <td>{!a.fixed && <Tool id={'agent-remove-' + a.id} icon="trash" label={`Delete ${a.name}`} onClick={() => remove(a.id)} />}</td></tr>)}</tbody></table>;
}
function RuleTable({ m }: { m: Config }) {
  const defaults = M.defaultRules(m), band = (text: string) => <tr className="band"><th colSpan={6} scope="rowgroup">{text}</th></tr>;
  const remove = async (at: number) => { const rule = m.rules[at]; if (await act('rule.remove', { at })) say(`The rule for ${rule.text} is deleted.`, 'Undo', () => act('rule.restore', { at, rule })); };
  const reset = async (id: string) => { await act('rule.default', { id }); $(`base-${id}-${M.by(M.defaultRules(now().machine), id).list}`)?.focus(); };
  const own = (title: string, place: boolean, none: string) => { const list = m.rules.map((r, i) => ({ r, i })).filter(({ r }) => (r.kind === 'Location') === place); return <tbody>{band(title)}
    {list.map(({ r, i }) => <tr key={i}><th scope="row"><code>{r.text}</code></th><td className="wide">{r.kind}</td><Rounds name={'own-' + i} on={r.list} label={r.text} pick={list => act('rule.set', { at: i, list })} /><td><Tool id={'rule-remove-' + i} icon="trash" label={`Delete the rule for ${r.text}`} onClick={() => remove(i)} /></td></tr>)}
    {!list.length && <tr><td colSpan={6}>{none}</td></tr>}</tbody>; };
  const base = (title: string, safety: boolean) => <tbody>{band(title)}{defaults.filter(r => r.safety === safety).map(r => <tr key={r.id}><th scope="row">{r.text}</th><td className="wide">{safety ? 'Safety' : 'Permission'}</td><Rounds name={'base-' + r.id} on={r.list} label={r.text} safety={safety} pick={list => act('rule.default', { id: r.id, list })} />
    <td>{r.changed && <Tool id={'rule-reset-' + r.id} icon="undo" label={`Put back the default for ${r.text}`} onClick={() => reset(r.id)} />}</td></tr>)}</tbody>;
  return <table className="table rules"><thead><tr><th scope="col">Rule</th><th scope="col" className="wide">Type</th>{LISTS.map(([k, n]) => <th key={k} scope="col" className="pickcell">{n}</th>)}<th scope="col"><span className="hide">Delete or reset</span></th></tr></thead>
    {own('Your rules', false, 'You have no rules of your own yet.')}{own('Your locations: “Allow” gives access to the files there, as in the project', true, 'You have no locations yet.')}
    {base('Safety: never allowed without you', true)}{base('Permissions', false)}</table>;
}

export function ConfigPage() {
  const { machine: m, state } = now(), t = theme(), b = board(), few = M.projectsOf(state, b.id).reduce((n, p) => n + state.cards.filter(c => c.project === p.id).length, 0) < 4;
  return <Page><div id="config-top"><h1>Config</h1><p>These settings are for <strong>{m.name}</strong> only. Each of your machines has its own Config. The machine name comes from Tailscale.</p>
    <section><div className="title"><h2>Arbiter Agent</h2><button className="btn" id="add-agent" onClick={() => set({ dialog: { type: 'agent' } })}>Add an agent</button></div><p>It plans the work, chooses an agent for each card, and brings questions to you. It does not write code.</p><AgentTable m={m} /></section>
    <section><div className="title"><h2>Permission rules</h2><button className="btn" id="add-rule" onClick={() => set({ dialog: { type: 'rule' } })}>New rule</button></div><p>Your own rules never expire. If two rules match, “Never” wins. A command that you allow also skips its usual safety question, but a new danger still asks you.</p><RuleTable m={m} /></section></div>
    <section><h2>Theme</h2><p>The theme applies to all boards on this machine. {few ? 'The previews show the sample board, because this board has few cards.' : `Each preview shows ${b.name} with its own cards.`}</p>
      <div className="gallery">{themes.map(x => <button key={x.id} id={'th-' + x.id} onClick={() => act('config.theme', { id: x.id })} aria-pressed={x === t}><Preview t={x} s={few ? null : state} board={few ? '' : b.id} group={b.group} /><b>{x.name}</b><span>{x.say}</span></button>)}</div></section></Page>;
}

export const themeVars = (t: Theme) => css(Object.fromEntries(Object.entries({ askBg: 'transparent', ...t.v }).map(([k, v]) => ['--' + k.replace(/[A-Z]/g, x => '-' + x.toLowerCase()), v])));
const demo = sample();
let shared: CSSStyleSheet | undefined;
// Each preview is the real board in a shadow root, so its theme cannot leak into the page.
const Preview = memo(({ t, s, board: id, group }: { t: Theme; s: State | null; board: string; group: string }) => {
  const host = useRef<HTMLSpanElement>(null), [root, setRoot] = useState<ShadowRoot | null>(null), w = innerWidth <= 760 ? 390 : 1440;
  useEffect(() => {
    const el = host.current!, fit = new ResizeObserver(([e]) => el.style.setProperty('--k', String(e.contentRect.width / w)));
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      const r = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
      if (!shared) { shared = new CSSStyleSheet(); shared.replaceSync(sheet); }
      r.adoptedStyleSheets = [shared]; setRoot(r);
    }, { rootMargin: '300px' });
    fit.observe(el); seen.observe(el);
    return () => { fit.disconnect(); seen.disconnect(); };
  }, []);
  const b = s ? M.by(s.boards, id) : { ...demo.boards[0], group };
  return <><span className="thumb" data-preview={t.id} style={{ background: t.v.bg }} ref={host} />{root && createPortal(<div className="view mini" inert data-theme={t.id} style={themeVars(t)}><BoardView b={b} t={t} s={s ?? demo} live={false} /></div>, root)}</>;
});

const groupFacts = (g: Group, by: string) => {
  if (g.loose) return 'Arbiter has not placed this work.';
  if (by === 'machine') { const m = M.by(allMachines(), g.id); return `${m.awake ? '' : `Asleep for ${ago(m.seen)}. `}${sessionText(m)}.${m.here ? ' You are here.' : ''}`; }
  if (!g.cards.length) return 'No work now';
  if (by === 'project') return `On ${M.by(now().state.boards, M.by(now().state.projects, g.id).board).name}`;
  if (by === 'agent') return `On ${[...new Set(g.cards.map(c => machineName(c.machine)))].filter(Boolean).sort().join(', ')}`;
  return plural(g.cards.length, 'card');
};
function Job({ c, by }: { c: Card; by: string }) {
  const p = project(c), agent = AGENTS.includes(c.who), who = by === 'agent' ? machineName(c.machine) : by === 'machine' ? agent && c.who : agent ? whoText(c) : machineName(c.machine), more = [who, c.info].filter(Boolean).join(', ');
  return <button className={c.need ? 'job waits' : 'job'} id={'w-' + c.id} onClick={() => openPanel('card', c.id)} aria-current={isOpen('card', c.id)}>{by !== 'project' && <span className="proj">{mark(p.color)}{p.name}</span>}<b>{c.title}</b><span>{laneOf(c).name}{more && `: ${more}`}</span>{c.need && <strong>{c.need.ask}</strong>}</button>;
}
const Meter = ({ percent }: { percent: number }) => <i className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, percent)}%` }} /></i>;
const Gauge = ({ label, text, percent }: { label: string; text: string; percent: number }) => <><p>{label}<b>{text}</b></p><Meter percent={percent} /></>;
const sessions = (m: Place) => M.sessionsOn(now().state, m, AGENTS);
const sessionText = (m: Place) => {
  const all = sessions(m), names = [...new Set(all)].map(w => [w, all.filter(x => x === w).length] as const).sort((a, b) => b[1] - a[1]);
  return all.length ? `${plural(all.length, 'session')}${m.awake ? '' : ' paused'}: ${names.map(([w, n]) => `${n} ${w}`).join(', ')}` : 'No sessions';
};
const statusText = (m: Place) => `${m.awake ? 'Awake' : `Asleep for ${ago(m.seen)}`}${m.here ? '. You are here' : ''}`;
const Faults = ({ m }: { m: Place }) => m.awake && m.load ? M.loadFaults(m.load).map(x => <strong key={x} className="fault">{x}</strong>) : null;
function Gauges({ m }: { m: Place }) {
  if (!m.load) return <p>No load data yet.</p>;
  const { cpu, gpu, gpuMemory, memory, disks } = m.load, part = (label: string, [a, b]: [number, number]) => <Gauge label={label} text={`${a} of ${b} GB`} percent={a / b * 100} />;
  return <div className="gauges">{m.awake ? <><Gauge label="CPU" text={`${cpu}%`} percent={cpu} />{gpu === null ? <p>GPU<b>Not measured</b></p> : <Gauge label="GPU" text={`${gpu}%`} percent={gpu} />}{gpuMemory && part('GPU memory', gpuMemory)}{part('Memory', memory)}</> : <p>Load shows when it is awake.</p>}
    {disks.map(([n, free, all]) => <Gauge key={n} label={`Disk ${n}`} text={`${free} GB free`} percent={(all - free) / all * 100} />)}</div>;
}
const Badge = ({ n }: { n: number }) => n ? <span className="badge" title={waits(n)}>{n}</span> : null;

export function Machines() {
  const { state, at } = now(), list = allMachines(), m = M.find(list, at), work = (id: string) => M.activeCards(state).filter(c => c.machine === id);
  if (!m) return <Page><div className="top"><div><h1>Machines</h1><p>{plural(list.length, 'machine')}, {list.filter(x => x.awake).length} awake.</p></div><button className="btn main" id="add-machine" onClick={() => set({ panel: { type: 'addmachine' } })}>Add a machine</button></div>
    <div className="fleet tiles">{list.map(x => <section key={x.id} data-machine-tile={x.id}><h2><button id={'m-' + x.id} onClick={() => openMachine(x.id)}>{x.name}</button><Badge n={work(x.id).filter(c => c.need).length} /></h2><p>{statusText(x)}. {sessionText(x)}.<Faults m={x} /></p><Gauges m={x} /></section>)}</div></Page>;
  const remove = async () => { if (await act('machine.remove', { id: m.id })) { fade({ at: null, panel: null }); say(`${m.name} is removed.`, 'Undo', () => act('machine.add', { id: m.id })); } };
  return <Page><button className="btn small" id="all-machines" onClick={() => go('machines')}>All machines</button><h1 className="after">{m.name}</h1><p>{m.system}. {statusText(m)}.</p>
    <div className="cols"><div><section><h2>Load</h2><Faults m={m} /><Gauges m={m} /></section>
      <section><h2>{m.here ? 'Settings' : 'Remove'}</h2>{m.here ? <><p>Arbiter Agent, permission rules and theme.</p><button className="btn" onClick={() => go('config')}>Open Config</button></> : <><p>{m.name} keeps its files, but it stops the sync with your other machines.</p><button className="btn" id="machine-remove" onClick={remove}>Remove {m.name}</button></>}</section></div>
    <section className="work"><h2>Work</h2><p>{sessionText(m)}.</p>{work(m.id).map(c => <Job key={c.id} c={c} by="machine" />)}{!work(m.id).length && <p>Arbiter has no work here.</p>}
      {m.others.length > 0 && <><h3>Sessions that Arbiter did not start</h3>{m.others.map((o, i) => <div key={i} className="line"><b>{o.who}</b><span>{o.folder}, {ago(o.min)}</span></div>)}</>}</section></div></Page>;
}

const lasts = (m: number) => m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : plural(Math.round(m / 1440), 'day');
const windowName = (m: number) => m === 10080 ? 'This week' : m === 1440 ? 'Today' : `${lasts(m)} window`;
function Limits({ cards }: { cards: Card[] }) {
  return <section className="limits" aria-labelledby="limits-title"><h2 id="limits-title">Agent limits</h2><div>{AGENTS.map(a => {
    const known = now().machine.limits.find(l => l.agent === a), windows = known?.windows ?? [], n = cards.filter(c => c.who === a && !c.need).length;
    return <section key={a} data-limit={a}><h3>{a}<span>{n ? plural(n, 'card') : 'No work now'}</span></h3>{windows.map((w): ReactNode => {
      const out = M.runsOut(w);
      return <div key={w.length}><p>{windowName(w.length)}<b>{w.used}% used</b></p><Meter percent={w.used} /><p>{out === 0 ? <strong>Used up. </strong> : out && <strong>Runs out in about {lasts(out > 60 ? Math.round(out / 10) * 10 : out)}. </strong>}Resets in {lasts(w.reset)}.</p></div>;
    })}{!windows.length && <p>{known ? 'This agent does not report a limit.' : 'No data yet.'}</p>}</section>;
  })}</div></section>;
}
export function Home() {
  const { state } = now(), { all, cards, on } = found(), by = groupBy(), asks = M.waiting(state).length, groups = grouped(by, by === 'recent' ? M.recent(cards) : cards, !on), list = allMachines();
  return <Page><div className="top"><div><h1>Dashboard</h1><p>{plural(list.length, 'machine')}, {plural(list.filter(m => m.awake).reduce((n, m) => n + sessions(m).length, 0), 'session')} running. {asks ? waits(asks) : 'Nothing waits for you'}.</p></div></div>
    <Limits cards={all} />
    <div className="fleet">{groups.map(g => <section key={g.id} data-group={g.id}><h2>{by === 'project' && !g.loose && mark(g.color!)}{by === 'machine' && !g.loose ? <button id={'m-' + g.id} onClick={() => openMachine(g.id)}>{g.name}</button> : g.name}<Badge n={g.cards.filter(c => c.need).length} /></h2><p>{groupFacts(g, by)}</p>
      {by === 'machine' && !g.loose && <Faults m={M.by(list, g.id)} />}{g.cards.map(c => <Job key={c.id} c={c} by={by} />)}</section>)}{!groups.length && <p>{on ? 'No card matches your search and filter.' : 'No card is active now.'}</p>}</div></Page>;
}
