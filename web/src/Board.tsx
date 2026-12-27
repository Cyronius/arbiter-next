// The board, the list and the controls above them (2026-12-27)
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import * as M from '../../core/model.ts';
import type { Board, Card, Lists } from '../../core/model.ts';
import { act, ask, fade, hush, now, say, set } from './store.ts';
import { AGENTS, GROUPS, Icon, ago, board, columns, countText, css, filters, found, groupBy, grouped, infoText, isList, isOpen, laneOf, laneStyle, look, lookPatch, machineName, openPanel, plural, project, since, theme, whoText, $ } from './look.tsx';
import type { Column } from './look.tsx';
import { colorOf, mark } from './themes.tsx';
import type { Theme } from './themes.tsx';

const ROWS = <><path d="M2 6h56v1H2zM2 13h56v1H2zM2 20h56v1H2z" opacity=".5" /><path d="M2 4h16v5H2zM42 4h16v5H42zM22 11h16v5H22zM2 18h16v5H2zM22 18h16v5H22z" /></>;
const LAYOUTS: Record<string, [string, string, ReactNode]> = {
  stage: ['Lanes', 'Cards from all projects are together.', <path d="M2 3h16v5H2zM2 10h16v5H2zM2 17h16v5H2zM22 3h16v5H22zM22 10h16v5H22zM42 3h16v5H42z" />],
  project: ['Rows by project', 'Each project has its own line across the lanes.', ROWS],
  agent: ['Rows by agent', 'See which agent has each card.', ROWS],
  machine: ['Rows by machine', 'See where each card runs.', ROWS]
};
const layoutOf = (b: Board, t: Theme) => { const k = b.group || t.group || ''; return k in LAYOUTS ? k : 'stage'; };

export async function tryMove(id: string, lane: string) {
  const { faults } = await ask('card.move', { id, lane });
  if (faults?.length) say(faults.join(' '), 'Move it anyway', () => act('card.move', { id, lane, override: true }));
  else hush();
}

// A preview passes its own state and must not repeat view-transition names.
function CardItem({ t, c, card, s, live }: { t: Theme; c: Column; card: Card; s: Lists; live: boolean }) {
  const p = project(card, s), pc = colorOf(t, p.color), { bg, ink } = t.card(c, pc);
  return <li draggable data-card={card.id} style={live ? { viewTransitionName: 'card-' + card.id } : undefined}>
    <button className={card.need ? 'card need' : 'card'} id={'c-' + card.id} onClick={() => openPanel('card', card.id)} aria-current={live && isOpen('card', card.id)} data-kind={c.kind} style={css({ '--pc': pc, '--cb': bg, '--ci': ink })}>
      {t.art?.(c, card.need && t.id === 'stained-glass' ? '#F0A92B' : pc, p.color)}
      <span className="proj">{mark(p.color)}{p.name}</span><b>{card.title}</b>
      {card.who && <span>{whoText(card)}</span>}{infoText(card, s) && <span>{infoText(card, s)}</span>}{card.need && <strong>{card.need.ask}</strong>}
    </button></li>;
}
const Head = ({ t, c }: { t: Theme; c: Column }) => <button className="head" id={'h-' + c.lane.id} onClick={() => openPanel('lane', c.lane.id)} title={c.lane.guidance}>{t.head?.(c)}<span className="name">{c.lane.name}</span><span className={c.full ? 'count full' : 'count'}>{countText(c)}</span></button>;

export function BoardView({ b, t, s, live }: { b: Board; t: Theme; s: Lists; live: boolean }) {
  const lanes = columns(b, s, live), by = layoutOf(b, t), rows = by !== 'stage', hides = lanes.some(c => c.shown.length < c.cards.length), { lane } = now();
  const phoneLane = M.find(b.lanes, lane) ? lane : (lanes.find(c => c.kind === 'user' && c.shown.length) ?? lanes[0]).lane.id;
  const backdrop = useRef<HTMLDivElement>(null), shown = lanes.flatMap(c => c.shown);
  useLayoutEffect(() => { const x = backdrop.current; if (x) x.parentElement!.style.setProperty('--names', x.offsetHeight + 'px'); });
  const marks = (c: Column) => ({ 'data-lane': c.lane.id, 'data-kind': c.kind, 'data-on': c.lane.id === phoneLane, 'data-shut': c.shut, 'data-last': c.i === c.n - 1 });
  const cards = (c: Column, list: Card[]) => list.map(k => <CardItem key={k.id} t={t} c={c} card={k} s={s} live={live} />);
  const lines = (): { id: string; name: string; color?: number; cards: Card[]; loose?: boolean }[] => by === 'project' ? M.projectsOf(s, b.id).map(p => ({ ...p, cards: shown.filter(c => c.project === p.id) })) : grouped(by, shown);
  return <>
    <nav className="tabs" aria-label="Lanes">{lanes.map(c => <button key={c.lane.id} onClick={() => set({ lane: c.lane.id })} aria-current={c.lane.id === phoneLane} aria-label={`${c.lane.name}, ${countText(c)}`} style={laneStyle(t, c)}>{c.shown.length}</button>)}</nav>
    <div className="stage">{t.scene?.()}<div className="scroll" id="scroll" tabIndex={-1}><div className={rows ? 'board rows' : 'board'} style={css({ '--n': lanes.length })}>
      {!rows ? lanes.map(c => <section key={c.lane.id} className="lane" aria-label={c.lane.name} {...marks(c)} style={laneStyle(t, c)}><Head t={t} c={c} /><ul className="cards">{cards(c, c.shown)}</ul>{t.foot?.(c)}</section>) : <>
        <div className="backdrop" ref={backdrop} /><div className="corner">{GROUPS[by].name}</div>
        {lanes.map(c => <div key={c.lane.id} className="lane top-only" {...marks(c)} style={laneStyle(t, c)}><Head t={t} c={c} /></div>)}
        {lines().filter(p => p.cards.length || !hides).map((p, i) => <Line key={p.id}>
          <h2 className="row-name">{by === 'agent' || p.loose ? <span>{p.name}</span> : <button id={'r-' + p.id} onClick={() => by === 'project' ? openPanel('project', p.id) : openMachine(p.id)}>{by === 'project' && mark(p.color!)}{p.name}</button>}</h2>
          {lanes.map(c => { const own = c.shown.filter(k => p.cards.includes(k)); return <div key={c.lane.id} className="cell" {...marks(c)} style={laneStyle(t, c, { '--pc': colorOf(t, p.color ?? i) })}><ul className={own.length ? 'cards' : 'cards empty'}>{cards(c, own)}</ul></div>; })}
        </Line>)}</>}
    </div></div></div></>;
}
const Line = ({ children }: { children: ReactNode }) => <>{children}</>;
export const openMachine = (id: string) => fade({ view: 'machines', at: id, panel: null, lane: null, menu: null }, () => $('scroll')?.focus({ preventScroll: true }));

const Row = ({ c, on, waits }: { c: Card; on: boolean; waits: boolean }) => {
  const p = project(c), agent = AGENTS.includes(c.who), info = [agent ? '' : c.who, /^\d+ min$/.test(infoText(c)) ? 'Running' : infoText(c)].filter(Boolean).join(', '), min = since(c.at);
  return <button className={waits ? 'row waits' : 'row'} id={'w-' + c.id} onClick={() => openPanel('card', c.id)} aria-current={on} style={{ viewTransitionName: 'card-' + c.id }}>
    <b>{c.title}</b><span className="proj">{mark(p.color)}{p.name}</span><span>{laneOf(c).name}</span><span>{agent && c.who}</span><span>{c.machine && machineName(c.machine)}</span>
    {c.need ? <strong>{c.need.ask}</strong> : <span>{info}</span>}<span className="when">{min < 1 ? 'Now' : `${ago(min)} ago`}</span></button>;
};
export function ListView() {
  const { cards, on } = found(), by = groupBy(), asks = M.waiting(now().state).filter(c => cards.includes(c)), order = by === 'recent' ? M.recent(cards) : [...asks, ...M.recent(cards.filter(c => !c.need))];
  return <div className="stage"><div className="scroll" id="scroll" tabIndex={-1}><div className="list">
    {cards.length ? <div className="row-head" aria-hidden="true"><span>Card</span><span>Project</span><span>Lane</span><span>Agent</span><span>Machine</span><span>State</span><span className="when">Changed</span></div> : <p>{on ? 'No card matches your search and filter.' : 'This board has no cards yet.'}</p>}
    {grouped(by, order).map(g => <section key={g.id} data-group={g.id}>{by !== 'recent' && <h2>{by === 'project' && !g.loose && mark(g.color!)}{g.name}<span>{plural(g.cards.length, 'card')}</span></h2>}{g.cards.map(c => <Row key={c.id} c={c} on={isOpen('card', c.id)} waits={!!c.need} />)}</section>)}
  </div></div></div>;
}

export const showAll = () => { set({ ...lookPatch({ filter: {} }), query: '' }); $('v-filter')?.focus(); };
export function newCard() {
  if (M.projectsOf(now().state, board().id).length) return set(w => ({ view: 'board', panel: { type: 'newcard' }, lane: w.lane, menu: null }), () => $('k-new')?.focus());
  set({ view: 'settings', panel: null, lane: null, menu: null }, () => $('new-project')?.focus());
  say('Add a project first. Each card belongs to a project.');
}
export function toggleMenu(id: 'look' | 'filter') {
  const open = now().menu !== id;
  set({ menu: open ? id : null }, () => (open ? $('pop')?.querySelector<HTMLElement>('[aria-pressed=true],input,button') : $('v-' + id))?.focus());
}
function chooseLook(k: string) {
  if (isList()) fade({ ...lookPatch({ by: k }), menu: null }, () => $('v-look')?.focus());
  else { set({ menu: null }, () => $('v-look')?.focus()); act('board.edit', { id: board().id, group: k }); }
}

export function Find() {
  const { view, menu, query } = now(), { all, cards, filter, on } = found(), list = isList(), home = view === 'home', by = groupBy(), layout = layoutOf(board(), theme());
  const n = Object.values(filter).flat().length, asks = (x: Card[]) => x.filter(c => c.need).length, hidden = asks(all) - asks(cards);
  const item = (yes: boolean, k: string, inner: ReactNode) => <button key={k} className="pick" id={'e-' + k} onClick={() => chooseLook(k)} aria-pressed={yes}>{inner}</button>;
  const choose = (k: string, id: string, yes: boolean) => set(lookPatch({ filter: { ...filter, [k]: yes ? [...filter[k] ?? [], id] : filter[k].filter(x => x !== id) } }));
  const groups = menu === 'filter' ? filters().map(k => [k, GROUPS[k].list().filter(x => filter[k]?.includes(x.id) || all.some(c => GROUPS[k].key(c) === x.id))] as const).filter(([, used]) => used.length) : [];
  return <div className="find" id="find">
    {!home && <div className="switch" role="group" aria-label="Show the cards as">{([['board', 'Board'], ['list', 'List']] as const).map(([k, name]) => <button key={k} id={'v-' + k} onClick={() => fade({ ...lookPatch({ list: k === 'list' }), menu: null })} aria-pressed={list === (k === 'list')} aria-label={name} title={name}><Icon name={k} /></button>)}</div>}
    <div className="drop"><button id="v-look" onClick={() => toggleMenu('look')} data-menu aria-expanded={menu === 'look'} title={list ? 'Group by' : 'Board view'}><Icon name={list ? 'group' : 'look'} /><span><span className="pre">{list ? by === 'recent' ? '' : 'Group by: ' : 'Board view: '}</span><b>{list ? GROUPS[by].name : LAYOUTS[layout][0]}</b></span><Icon name="down" /></button>
      {menu === 'look' && <div className="pop" id="pop">{list ? ['recent', ...filters()].map(k => item(k === by, k, <b>{GROUPS[k].name}{k === 'recent' && ', no groups'}</b>)) : Object.entries(LAYOUTS).map(([k, [name, say, art]]) => item(k === layout, k, <><svg viewBox="0 0 60 25" fill="currentColor" aria-hidden="true">{art}</svg><span><b>{name}</b>{say}</span></>))}</div>}</div>
    <div className="drop"><button id="v-filter" onClick={() => toggleMenu('filter')} data-menu className={n ? 'on' : ''} aria-expanded={menu === 'filter'} title="Filter" aria-label={n ? `Filter, ${n} active` : 'Filter'}><Icon name="filter" /><b id="v-count">{n || ''}</b></button>
      {menu === 'filter' && <div className="pop filters" id="pop">{groups.map(([k, used]) => <fieldset key={k}><legend>{GROUPS[k].name}</legend>{used.map(x => <label key={x.id} className="check"><input type="checkbox" id={`x-${k}-${x.id}`} checked={!!filter[k]?.includes(x.id)} onChange={e => choose(k, x.id, e.target.checked)} />{x.name}</label>)}</fieldset>)}{!groups.length && <p>There are no cards to filter.</p>}</div>}</div>
    <label className="search"><Icon name="search" /><input id="v-search" type="search" value={query} onChange={e => set({ query: e.target.value })} placeholder="Search" aria-label="Search cards" autoComplete="off" spellCheck={false} /></label>
    <div className="note" id="v-note" role="status">{on && <><span>{cards.length} of {plural(all.length, 'card')} shown.{hidden > 0 && <> <strong>{plural(hidden, 'hidden question waits', 'hidden questions wait')} for you.</strong></>}</span><button id="show-all" onClick={showAll}>Clear</button></>}</div>
    {!home && <div className="own"><button id="t-edit" onClick={() => fade({ view: 'settings', panel: null, lane: null, menu: null })} title={`Name, projects and lanes of ${board().name}`}><Icon name="edit" /><span>Edit board</span></button><button id="t-card" className="main" onClick={newCard}><Icon name="plus" /><span>New card</span></button></div>}
  </div>;
}
