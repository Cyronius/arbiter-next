// Groups, filters and texts that several pages share (2026-12-27)
import type { CSSProperties, ReactNode } from 'react';
import * as M from '../../core/model.ts';
import type { Board, Card, Filter, Kind, Lane, Lists, Machine, Peer } from '../../core/model.ts';
import { now, set } from './store.ts';
import type { Look } from './store.ts';
import { themeOf } from './themes.tsx';
import type { LaneLook, Theme } from './themes.tsx';

export const KIND_NAMES: Record<Kind, string> = { idea: 'Idea', queue: 'Queue', work: 'Work', check: 'Check', user: 'You decide', done: 'Done' };
const ICONS = { board: 'M3 3h3.6v14H3zM8.2 3h3.6v8H8.2zM13.4 3H17v11h-3.6z', list: 'M3 5h.01M7 5h10M3 10h.01M7 10h10M3 15h.01M7 15h10', filter: 'M3 5h14M6 10h8M8.5 15h3', search: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM13 13l4 4', look: 'M3 3h14v14H3zM3 8h14M3 12.5h14M8 3v14', group: 'M3 4h7M6 7.5h11M3 12h7M6 15.5h11', down: 'M5 8l5 5 5-5', home: 'M3 3h6v7H3zM11.5 3H17v4h-5.5zM11.5 9.5H17V17h-5.5zM3 12.5h6V17H3z', inbox: 'M3 11l2.5-7h9L17 11v5H3zM3 11h4.5l1 2h3l1-2H17', machines: 'M3 3.5h14v9H3zM7 16.5h6M10 12.5v4', config: 'M3 6h6M13 6h4M3 14h3M10 14h7M11 4v4M8 12v4', edit: 'M4 16l1-4 8.5-8.5 3 3L8 15z', plus: 'M10 4v12M4 10h12', trash: 'M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.7 11h7.6l.7-11M8.5 8.5v5M11.5 8.5v5', undo: 'M7 4L3.5 7.5 7 11M3.5 7.5H12a4.2 4.2 0 0 1 0 8.5H8', close: 'M4 4l12 12M16 4L4 16' };
export type IconName = keyof typeof ICONS;
export const Icon = ({ name }: { name: IconName }) => <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;

export const css = (vars: Record<string, string | number>) => vars as CSSProperties;
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const waits = (n: number) => plural(n, 'question waits', 'questions wait') + ' for you';
export const ago = (m: number) => m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`;
export const since = (at: number) => Math.max(0, Math.floor((Date.now() - at) / 60000));
export const $ = (id: string) => document.getElementById(id) as HTMLInputElement | null;

export const AGENTS = M.AGENTS.map(a => a.name);
export const board = () => M.find(now().state.boards, now().board) ?? now().state.boards[0];
export const theme = () => themeOf(now().machine.theme);
export const project = (c: Card, s: Lists = now().state) => M.by(s.projects, c.project);
export const machineName = (id: string) => { const { machine } = now(); return id === machine.id ? machine.name : M.find(machine.peers, id)?.name ?? id; };
export const whoText = (c: Card) => c.machine && AGENTS.includes(c.who) ? `${c.who}, ${machineName(c.machine)}` : c.who;
const RUN_STATES = { working: 'Works', idle: 'Turn ended', stopped: 'Stopped', failed: 'Stopped with an error' };
export const infoText = (c: Card, s: Lists = now().state) => { const r = M.runOf(s, c.id); return !r ? c.info : `${RUN_STATES[r.state]}, ${ago(since(r.at))}`; };
export const isOpen = (type: string, id: string) => { const { panel } = now(); return panel?.type === type && panel.id === id; };
export const openPanel = (type: 'card' | 'lane' | 'project', id: string) => set({ panel: { type, id } });

export interface Column extends LaneLook { lane: Lane; cards: Card[]; shown: Card[]; full: boolean; shut: boolean }
export function columns(b: Board, s: Lists, live: boolean): Column[] {
  const seen: Partial<Record<Kind, number>> = {}, hits = live && new Set(found().cards);
  return b.lanes.map((lane, i) => {
    const cards = M.cardsIn(s, b.id, lane.id), next = b.lanes[i + 1], nth = seen[lane.kind] = (seen[lane.kind] ?? -1) + 1;
    return { lane, i, n: b.lanes.length, p: b.lanes.length > 1 ? i / (b.lanes.length - 1) : 1, kind: lane.kind, nth, cards, shown: hits ? cards.filter(k => hits.has(k)) : cards, full: M.isFull(s, b.id, lane),
      shut: !!next && M.isFull(s, b.id, next), colors: cards.map(k => project(k, s).color) };
  });
}
// Hidden cards still count for the lane limit.
export const countText = (c: Column) => (c.lane.limit ? `${c.cards.length} of ${c.lane.limit}${c.full ? ', full' : ''}` : c.kind === 'user' ? `${c.cards.length} wait` : `${c.cards.length}`) + (c.shown.length < c.cards.length ? `. ${c.shown.length} shown` : '');
export const laneStyle = (t: Theme, c: Column, more: Record<string, string> = {}) => { const l = t.lane(c); return css({ ...more, '--lb': l.bg, '--li': l.ink, '--i': c.i, '--p': c.p }); };

export interface Place extends Peer { here?: boolean }
export const allMachines = (m: Machine = now().machine): Place[] => [{ ...m, awake: true, seen: 0, here: true } as Place, ...m.peers].sort((a, b) => a.name.localeCompare(b.name));
export const laneOf = (c: Card) => M.laneOf(now().state, c);
const asleep = (c: Card) => M.find(now().machine.peers, c.machine)?.awake === false;
const statusOf = (c: Card) => c.need ? 'waits' : laneOf(c).kind === 'done' ? 'done' : ['idea', 'queue'].includes(laneOf(c).kind) || !AGENTS.includes(c.who) ? 'planned' : asleep(c) ? 'paused' : (M.runOf(now().state, c.id)?.state ?? 'working') !== 'working' ? 'rests' : c.checks.tests === false ? 'fails' : 'works';

interface Choice { id: string; name: string; color?: number }
export interface Group extends Choice { cards: Card[]; loose?: boolean }
// keep: show a column with no work, because an idle machine or agent is useful to see.
export const GROUPS: Record<string, { name: string; keep?: boolean; list: () => Choice[]; key: (c: Card) => string }> = {
  machine: { name: 'Machine', keep: true, list: () => allMachines(), key: c => c.machine },
  agent: { name: 'Agent', keep: true, list: () => AGENTS.map(a => ({ id: a, name: a })), key: c => AGENTS.includes(c.who) ? c.who : '' },
  project: { name: 'Project', list: () => now().state.projects, key: c => c.project },
  board: { name: 'Board', list: () => now().state.boards, key: c => M.boardOf(now().state, c).id },
  stage: { name: 'Stage', list: () => (['work', 'check', 'user', 'queue', 'idea', 'done'] as Kind[]).map(k => ({ id: k, name: KIND_NAMES[k] })), key: c => laneOf(c).kind },
  lane: { name: 'Lane', list: () => board().lanes, key: c => c.lane },
  status: { name: 'Status', list: () => [['waits', 'Waits for you'], ['fails', 'Tests fail'], ['works', 'Running'], ['paused', 'Machine asleep'], ['rests', 'Agent stopped'], ['planned', 'Not started'], ['done', 'Done']].map(([id, name]) => ({ id, name })), key: statusOf },
  recent: { name: 'Recent', list: () => [{ id: 'all', name: 'Recent changes' }], key: () => 'all' }
};
export function grouped(kind: string, cards: Card[], keep = false): Group[] {
  const g = GROUPS[kind], list = g.list().map(x => ({ ...x, cards: cards.filter(c => g.key(c) === x.id) })), loose = cards.filter(c => !M.find(list, g.key(c)));
  return [...list.filter(x => x.cards.length || (keep && g.keep)), ...loose.length ? [{ id: 'none', name: `No ${g.name.toLowerCase()}`, cards: loose, loose: true }] : []];
}

// The way you look at a board belongs to this window. It is not board data.
const lookKey = () => now().view === 'home' ? 'home' : 'board:' + board().id;
export const look = (): Look => now().looks[lookKey()] ?? {};
export const lookPatch = (patch: Look) => ({ looks: { ...now().looks, [lookKey()]: { ...look(), ...patch } } });
export const filters = () => now().view === 'home' ? ['machine', 'agent', 'project', 'board', 'stage', 'status'] : ['project', 'agent', 'machine', 'lane', 'status'];
export const isList = () => now().view === 'home' || look().list === true;
export const groupBy = () => { const { by } = look(); return by && (by === 'recent' || filters().includes(by)) ? by : now().view === 'home' ? 'machine' : 'recent'; };
const cardText = (c: Card) => [c.title, project(c).name, whoText(c), machineName(c.machine), laneOf(c).name, M.boardOf(now().state, c).name, infoText(c), c.need?.ask, c.spec].join(' ');
export function found() {
  const { state, view, query } = now(), filter: Filter = {}, chosen = look().filter;
  // A choice can point to a project or machine that is gone.
  for (const k of filters()) { const ids = (chosen?.[k] ?? []).filter(id => M.find(GROUPS[k].list(), id)); if (ids.length) filter[k] = ids; }
  const all = view === 'home' ? M.activeCards(state) : state.cards.filter(c => project(c).board === board().id);
  return { all, filter, on: !!query.trim() || Object.keys(filter).length > 0, cards: M.pick(all, { filter, query: query.trim(), key: (k, c) => GROUPS[k].key(c), text: cardText }) };
}

export const Page = ({ children }: { children: ReactNode }) => <div className="stage"><div className="scroll" id="scroll" tabIndex={-1}><div className="config">{children}</div></div></div>;
