// What this window shows, and its connection to the server (2026-12-27)
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import type { Act, ArgsOf, Result } from '../../core/actions.ts';
import { merge } from '../../core/handoff.ts';
import type { FeedItem } from '../../core/handoff.ts';
import { apply } from '../../core/ledger.ts';
import type { Entry, Row } from '../../core/ledger.ts';
import { find } from '../../core/model.ts';
import type { Filter, LaneMap, Machine, State } from '../../core/model.ts';
import { themeOf } from './themes.tsx';

export type Panel = { type: 'card' | 'lane'; id: string } | { type: 'project'; id: string; move?: { to: string; map: LaneMap } } | { type: 'new' | 'newcard' | 'addmachine'; id?: undefined };
export type Dialog = { type: 'rule' | 'agent' | 'folders' } | { type: 'model'; id: string };
export interface Look { list?: boolean; by?: string; filter?: Filter }
// What the open card shows of its sessions.
export interface Feed { card: string; items: FeedItem[]; entries: Entry[] }
export interface Toast { text: string; label?: string; run?: () => void }
export type View = 'home' | 'board' | 'inbox' | 'machines' | 'config' | 'settings';
export interface Window {
  state: State; machine: Machine; last: number; demo: boolean; online: boolean;
  view: View; board: string; at: string | null; panel: Panel | null; lane: string | null; menu: 'look' | 'filter' | null; query: string; dialog: Dialog | null; toast: Toast | null;
  looks: Record<string, Look>; feed: Feed | null;
}

const KEY = 'arbiter-window';
let saved: Partial<Pick<Window, 'board' | 'looks'>> = {};
try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* A blocked storage only loses the last view. */ }
let win = { last: -1, online: true, view: 'board', board: '', at: null, panel: null, lane: null, menu: null, query: '', dialog: null, toast: null, feed: null, looks: {}, ...saved } as unknown as Window;
const readers = new Set<() => void>(), waits = new Set<{ last: number; done: () => void }>();

export const now = () => win;
const listen = (f: () => void) => { readers.add(f); return () => { readers.delete(f); }; };
export const useWindow = () => useSyncExternalStore(listen, now);

type Patch = Partial<Window> | ((w: Window) => Partial<Window>);
export function set(patch: Patch, then?: () => void) {
  const old = win;
  win = { ...win, ...typeof patch === 'function' ? patch(win) : patch };
  if (win.board !== old.board || win.looks !== old.looks) try { localStorage.setItem(KEY, JSON.stringify({ board: win.board, looks: win.looks })); } catch { /* See above. */ }
  flushSync(() => readers.forEach(f => f()));
  then?.();
  for (const w of waits) if (win.last >= w.last) { waits.delete(w); w.done(); }
}

// A card that is scrolled out of sight would fly over the page during the fade.
function hideFar() {
  const far: [HTMLElement, string][] = [];
  for (const el of document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]')) {
    const a = el.getBoundingClientRect(), b = el.closest('.lane > .cards, .scroll')!.getBoundingClientRect();
    if (a.bottom > b.bottom + 6 || a.top < b.top - 6) { far.push([el, el.style.viewTransitionName]); el.style.viewTransitionName = 'none'; }
  }
  return () => { for (const [el, name] of far) el.style.viewTransitionName = name; };
}
export function fade(patch: Patch, then?: () => void) {
  if (!document.startViewTransition || document.hidden || themeOf(win.machine.theme).still || matchMedia('(prefers-reduced-motion: reduce)').matches) return set(patch, then);
  let back = hideFar();
  const t = document.startViewTransition(() => { back(); set(patch, then); back = hideFar(); });
  // A newer fade stops this one, and that is not an error.
  t.ready.catch(() => {}); t.finished.catch(() => {}).finally(() => back());
}

let timer: ReturnType<typeof setTimeout>;
export function say(text: string, label?: string, run?: () => void) {
  clearTimeout(timer);
  set({ toast: { text, label, run } });
  timer = setTimeout(hush, run ? 12000 : 6000);
}
export const hush = () => { clearTimeout(timer); if (win.toast) set({ toast: null }); };

const moves = (r: Row) => /\.(del|back)$/.test(r.type) || (r.type === 'card.set' && !!r.content.set && ('lane' in r.content.set || 'project' in r.content.set)) || (r.type === 'board.set' && !!r.content.set && 'group' in r.content.set);
// A thing that is open here can go away in another window.
function tidy(w: Window): Window {
  const { state, panel } = w, board = find(state.boards, w.board) ? w.board : state.boards[0].id;
  const list = panel?.type === 'card' ? state.cards : panel?.type === 'project' ? state.projects : panel?.type === 'lane' ? find(state.boards, board)!.lanes : null;
  return { ...w, board, panel: list && !find<{ id: string }>(list, panel!.id) ? null : panel };
}
const feedOf = (w: Window, card: string, more: Partial<Feed>, first = false): Partial<Window> => {
  const f = w.feed; if (f?.card !== card) return {};
  const [a, b] = first ? [more, f] : [f, more], entries = new Map([...a.entries ?? [], ...b.entries ?? []].map(e => [e.id, e]));
  return { feed: { card, items: merge([...a.items ?? [], ...b.items ?? []]), entries: [...entries.values()] } };
};
export const dropFeed = (card: string) => { if (win.feed?.card === card) win = { ...win, feed: null }; };
export async function loadFeed(card: string) {
  // React calls this while it draws, so an empty feed must not draw again.
  if (win.feed?.card !== card) win = { ...win, feed: { card, items: [], entries: [] } };
  const r = await fetch('/api/card?card=' + encodeURIComponent(card)).then(r => r.ok ? r.json() : null).catch(() => null);
  // Steps that arrive while this loads stay after the older ones.
  if (r) set(w => feedOf(w, card, r, true));
}
export function connect() {
  const live = new EventSource('/api/live');
  live.onmessage = e => {
    const { state, machine, rows, last, demo, entry, feed } = JSON.parse(e.data) as { state?: State; machine?: Machine; rows?: Row[]; last?: number; demo?: boolean; entry?: Entry; feed?: { card: string; items: FeedItem[] } };
    if (state) { set(w => tidy({ ...w, state, machine: machine!, last: last!, demo: demo!, online: true })); if (win.feed) loadFeed(win.feed.card); return; }
    if (entry) return set(w => ({ last: last!, ...feedOf(w, entry.card, { entries: [entry] }) }));
    if (feed) return win.feed?.card === feed.card ? set(w => feedOf(w, feed.card, { items: feed.items })) : undefined;
    if (machine) return machine.theme === win.machine.theme ? set({ machine }) : fade({ machine });
    if (rows) (rows.some(moves) ? fade : set)(w => tidy({ ...w, state: rows.reduce(apply, w.state), last: rows.at(-1)!.number }));
  };
  live.onerror = () => { if (win.online) set({ online: false }); };
}

// One change at a time, so that fast typing cannot arrive in the wrong order.
let queue: Promise<unknown> = Promise.resolve();
export function ask<K extends Act>(act: K, args: ArgsOf<K>): Promise<Result> {
  const run = async (): Promise<Result> => {
    try {
      const r = await fetch('/api/do', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ act, args }), keepalive: true }), body = await r.json() as { result: Result; last: number; error?: string };
      if (!r.ok) return { faults: [body.error ?? 'Arbiter refused this change.'] };
      if (body.last > win.last) await new Promise<void>(done => { const w = { last: body.last, done }; waits.add(w); setTimeout(() => { waits.delete(w); done(); }, 2000); });
      return body.result;
    } catch { return { faults: ['Arbiter does not answer. The change is not saved.'] }; }
  };
  const p = queue.then(run);
  queue = p;
  return p;
}
// Tells the user why a change was refused, and then returns null.
export async function act<K extends Act>(name: K, args: ArgsOf<K>): Promise<Result | null> {
  const r = await ask(name, args);
  if (!r.faults?.length) return r;
  say(r.faults.join(' '));
  return null;
}
