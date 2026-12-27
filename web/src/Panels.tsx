// The panel at the right side: a card, a lane, a project or a new thing (2026-12-27)
import { useState } from 'react';
import type { FormEvent } from 'react';
import * as M from '../../core/model.ts';
import type { Check, Kind, LaneMap } from '../../core/model.ts';
import { showAll, tryMove } from './Board.tsx';
import { Draft, Field, Options } from './fields.tsx';
import { KIND_NAMES, Icon, board, found, plural, project, $ } from './look.tsx';
import { Answers, Session } from './Session.tsx';
import { act, ask, fade, now, say, set } from './store.ts';
import { mark } from './themes.tsx';

const SYMBOLS = ['Boat', 'Lantern', 'Flame', 'Bird', 'Star', 'Cross', 'Moon', 'Diamond'];
const pairs = (list: { id: string; name: string }[]) => list.map((x): [string, string] => [x.id, x.name]);
const formOf = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };

export function closePanel() {
  const { panel } = now(); if (!panel) return;
  const back = { card: ['w-', 'c-'], lane: ['g-', 'h-'], project: ['q-', 'r-'], new: [], newcard: [], addmachine: [] }[panel.type], own = { new: 't-new', newcard: 't-card', addmachine: 'add-machine' } as Record<string, string>;
  set({ panel: null }, () => (back.map(x => $(x + panel.id)).find(Boolean) ?? $(own[panel.type]) ?? $('scroll'))?.focus({ preventScroll: true }));
}

function AddMachine() {
  const { machine } = now(), add = async (id: string, name: string) => { if ((await act('machine.add', { id }))?.ok) say(`${name} is added.`); };
  return <><h1>Add a machine</h1><p>These devices are on your tailnet, but Arbiter does not use them yet.</p>
    {machine.found.map(f => <div key={f.id}><h2>{f.name}</h2><p>{f.system}. {f.ready ? 'Arbiter runs on it.' : 'Arbiter is not installed on it.'}</p>{f.ready ? <button className="btn main" id={'machine-add-' + f.id} onClick={() => add(f.id, f.name)}>Add {f.name}</button> : now().demo && <ol className="steps"><li>Install Arbiter on {f.name}.</li><li>Run <code>arb join {machine.name}</code> there.</li></ol>}</div>)}
    {!machine.found.length && <p>No more devices were found.</p>}
    {now().demo ? <><h2>What a new machine gets</h2><p>It gets a copy of all your boards, and agents can work on it. It starts with its own empty permission rules.</p></> : <><h2>Not possible yet</h2><p>This version of Arbiter works on one machine. The sync between machines is the next step.</p></>}</>;
}

function CardPanel({ id }: { id: string }) {
  const { state } = now(), c = M.by(state.cards, id), home = M.boardOf(state, c), lane = M.by(home.lanes, c.lane), p = project(c), next = home.lanes[home.lanes.indexOf(lane) + 1];
  // The session below already shows the last message and a field for the next one.
  const quiet = c.need?.kind === 'turn' && M.runOf(state, id)?.state === 'idle';
  const remove = async () => { if (await act('card.remove', { id })) say(`${c.title} is deleted.`, 'Undo', () => act('card.restore', { id })); };
  return <><div className="proj">{mark(p.color)}{p.name}</div><h1>{c.title}</h1><p>{c.spec || 'No requirement is written yet.'}</p>
    {c.need && !quiet && <div className="ask"><h2>{c.need.ask}</h2><Answers c={c} detail /></div>}
    <Session c={c} />
    <h2>Checks</h2><ul className="facts">{(Object.keys(M.CHECKS) as Check[]).map(k => <li key={k}>{M.CHECKS[k]}<span>{c.checks[k] === true ? 'Yes' : c.checks[k] === false ? 'No' : 'Not run'}</span></li>)}</ul>
    <Field label="Lane" id="f-move"><select id="f-move" value={c.lane} onChange={e => tryMove(id, e.target.value)}><Options list={pairs(home.lanes)} /></select></Field>
    {next && <button className="btn wide" onClick={() => tryMove(id, next.id)}>Move to {next.name}</button>}
    <h2>What the agent reads in {lane.name}</h2><p>{lane.guidance || 'This lane has no guidance.'}</p>
    <h2>History</h2>{c.path.length ? <ol className="path">{c.path.map((x, i) => <li key={i}>{x}</li>)}</ol> : <p>Nothing has happened to this card yet.</p>}
    <h2>Edit this card</h2><Field label="Title" id="k-title"><Draft id="k-title" value={c.title} maxLength={120} blank={() => {}} save={v => act('card.edit', { id, title: v })} /></Field>
    <Field label="Requirement" id="k-spec"><Draft id="k-spec" value={c.spec} area={3} save={v => act('card.edit', { id, spec: v })} /></Field><button className="btn wide" onClick={remove}>Delete card</button></>;
}

function ProjectPanel({ id }: { id: string }) {
  const { state, machine, panel, demo } = now(), p = M.by(state.projects, id), home = M.by(state.boards, p.board), [folder, setFolder] = useState<string | null>(null), saved = p.folders[machine.id] ?? '';
  // Another window can move the project while this question is open.
  const asked = panel?.type === 'project' ? panel.move : undefined, move = asked && asked.to !== p.board && Object.keys(asked.map).every(k => M.find(home.lanes, k)) ? asked : undefined;
  const to = async (target: string, map?: LaneMap) => {
    const r = await act('project.move', { id, board: target, map });
    if (r?.open) return set({ panel: { type: 'project', id, move: { to: target, map: r.open } } });
    if (r) { fade({ panel: null }); say(`${p.name} is now on ${M.by(now().state.boards, target).name}.`); }
  };
  const remove = async () => { const r = await act('project.remove', { id }); if (r) say(`${p.name} is deleted.`, 'Undo', () => act('project.restore', { id, cards: r.cards! })); };
  return <><h1>{p.name}</h1><Field label="Project name" id="j-name"><Draft id="j-name" value={p.name} maxLength={40} blank={() => {}} save={v => act('project.edit', { id, name: v })} /></Field>
    <fieldset><legend>Symbol and color</legend><div className="symbols">{SYMBOLS.map((n, i) => <button key={n} id={'s-' + i} onClick={() => act('project.edit', { id, color: i })} aria-label={n} aria-pressed={p.color % 8 === i}>{mark(i)}</button>)}</div></fieldset>
    {!demo && <form onSubmit={async e => { e.preventDefault(); if (await act('project.folder', { id, path: folder ?? saved })) setFolder(null); }}><Field label={`Folder on ${machine.name}`} id="j-folder"><div className="add"><input id="j-folder" value={folder ?? saved} onChange={e => setFolder(e.target.value)} autoComplete="off" spellCheck={false} placeholder="~/code/my-project" /><button className="btn" disabled={folder === null || folder === saved}>Save</button></div></Field><p className="hint">Agents work in this folder. Each machine has its own.</p></form>}
    <Field label="Board" id={'p-' + id}><select id={'p-' + id} value={move?.to ?? p.board} onChange={e => to(e.target.value)}><Options list={pairs(state.boards)} /></select></Field><p className="hint">A project is on one board only. Its cards go with it.</p>
    {move && <form className="ask" onSubmit={e => to(move.to, formOf(e))}><h2>Where do the cards from {p.name} go?</h2><p>{M.by(state.boards, move.to).name} has no matching lane for these.</p>
      {Object.keys(move.map).filter(k => !move.map[k]).map(k => <Field key={k} label={M.by(home.lanes, k).name} id={'m-' + k}><select id={'m-' + k} name={k}><Options list={pairs(M.by(state.boards, move.to).lanes)} /></select></Field>)}<button className="btn main">Move the project</button></form>}
    <h2>Delete</h2><p>This also deletes {plural(state.cards.filter(c => c.project === id).length, 'card')}. Files and git branches stay.</p><button className="btn" onClick={remove}>Delete project</button></>;
}

function NewCard() {
  const b = board(), add = async (e: FormEvent<HTMLFormElement>) => {
    const f = formOf(e), r = await act('card.add', { project: f.project, title: f.title }); if (!r) return;
    set({ panel: null });
    if (!found().cards.some(c => c.id === r.id)) say(`${f.title.trim()} is added, but your filter hides it.`, 'Clear the filter', showAll);
  };
  return <><h1>New card</h1><form onSubmit={add}><Field label="Title" id="k-new"><input id="k-new" name="title" maxLength={120} required autoComplete="off" /></Field><Field label="Project" id="k-project"><select id="k-project" name="project"><Options list={pairs(M.projectsOf(now().state, b.id))} /></select></Field><button className="btn main">Add to {b.lanes[0].name}</button></form></>;
}

function LanePanel({ id }: { id: string }) {
  const b = board(), l = M.by(b.lanes, id), i = b.lanes.indexOf(l), edit = (set: Partial<M.Lane>) => act('lane.edit', { board: b.id, id, ...set });
  const add = async () => { const r = await act('lane.add', { board: b.id, after: id }); if (r) set({ panel: { type: 'lane', id: r.id! } }, () => { $('l-name')?.focus(); $('l-name')?.select(); }); };
  return <><h1>{l.name} lane</h1>
    <Field label="Name" id="l-name"><Draft id="l-name" value={l.name} maxLength={24} blank={() => say('Every lane needs a name.')} save={v => edit({ name: v })} /></Field>
    <Field label="Guidance for the agent" id="l-guidance"><Draft id="l-guidance" value={l.guidance} area={6} save={v => edit({ guidance: v })} /></Field>
    <Field label="Kind" id="l-kind"><select id="l-kind" value={l.kind} onChange={e => edit({ kind: e.target.value as Kind })}><Options list={M.KINDS.map(k => [k, KIND_NAMES[k]])} /></select></Field>
    <div className="two"><div><Field label="Card limit (0 is none)" id="l-limit"><Draft id="l-limit" type="number" value={String(l.limit)} save={v => edit({ limit: +v })} /></Field></div>
      <div><Field label="Who works here" id="l-role"><select id="l-role" value={l.role} onChange={e => edit({ role: e.target.value })}><Options list={['Arbiter Agent', 'Spec writer', 'Builder', 'Reviewer', 'Tester', 'You'].map(r => [r, r])} /></select></Field></div></div>
    <fieldset><legend>A card can enter only when</legend>{(Object.keys(M.CHECKS) as Check[]).map(k => <label key={k} className="check"><input type="checkbox" id={'l-' + k} checked={l.checks.includes(k)} onChange={e => edit({ checks: e.target.checked ? [...l.checks, k] : l.checks.filter(x => x !== k) })} />{M.CHECKS[k]}</label>)}</fieldset>
    <div className="btns"><button className="btn" onClick={() => act('lane.shift', { board: b.id, id, by: -1 })} disabled={!i}>Move left</button><button className="btn" onClick={() => act('lane.shift', { board: b.id, id, by: 1 })} disabled={i === b.lanes.length - 1}>Move right</button><button className="btn" onClick={add} disabled={b.lanes.length >= 10}>Add a lane after this</button><button className="btn" onClick={() => act('lane.remove', { board: b.id, id })}>Delete lane</button></div></>;
}

function NewBoard() {
  const { state } = now(), add = async (e: FormEvent<HTMLFormElement>) => { const f = formOf(e), r = await act('board.add', { name: f.name, from: f.from }); if (r) fade({ board: r.id, view: 'settings', panel: null, lane: null }); };
  return <><h1>New board</h1><p>A board has its own projects and lanes. You can change the lanes later.</p><form onSubmit={add}><Field label="Name" id="n-name"><input id="n-name" name="name" maxLength={30} required autoComplete="off" /></Field>
    <Field label="Start with the lanes from" id="n-from"><select id="n-from" name="from" defaultValue="team"><Options list={[...Object.entries(M.TEMPLATES).map(([k, x]): [string, string] => [k, `${x.name} (default)`]), ...pairs(state.boards)]} /></select></Field><button className="btn main">Create board</button></form></>;
}

export function PanelView() {
  const { panel } = now(); if (!panel) return null;
  const { type, id = '' } = panel;
  return <aside className="panel" aria-label="Details" key={type + id}><button className="close" id="close" onClick={closePanel} aria-label="Close"><Icon name="close" /></button>
    {type === 'card' ? <CardPanel id={id} /> : type === 'lane' ? <LanePanel id={id} /> : type === 'project' ? <ProjectPanel id={id} /> : type === 'new' ? <NewBoard /> : type === 'newcard' ? <NewCard /> : <AddMachine />}</aside>;
}
