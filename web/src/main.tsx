// The window: bar, menu, open page, and the keys and drags that work everywhere (2026-12-27)
import { Component, useEffect, useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import * as M from '../../core/model.ts';
import './app.css';
import { BoardView, Find, ListView, toggleMenu, tryMove } from './Board.tsx';
import { DialogView } from './Dialogs.tsx';
import { Icon, board, isList, theme, $ } from './look.tsx';
import type { IconName } from './look.tsx';
import { ConfigPage, Home, Inbox, Machines, Settings, go, themeVars } from './Pages.tsx';
import { PanelView, closePanel } from './Panels.tsx';
import { connect, fade, hush, now, set, useWindow } from './store.ts';

const MENU = [['home', 'Dashboard'], ['inbox', 'Inbox'], ['machines', 'Machines'], ['config', 'Config']] as const;
function Bars() {
  const { state, view, panel, demo, online } = now(), waits = M.waiting(state).length, fresh = panel?.type === 'new', on = (yes: boolean) => yes && !fresh ? 'page' : 'false', boards = view === 'board' || view === 'settings';
  return <><header className="bar" id="bar"><button className="logo" id="t-logo" onClick={() => go('home')} title="Dashboard">Arbiter</button>
    <nav aria-label="Boards">{state.boards.map(b => <button key={b.id} id={'b-' + b.id} onClick={() => fade({ board: b.id, view: 'board', panel: null, lane: null, menu: null })} aria-current={on(boards && b.id === board().id)}>{b.name}</button>)}
      <button id="t-new" onClick={() => set({ panel: fresh ? null : { type: 'new' } }, () => $('n-name')?.focus())} aria-current={fresh ? 'page' : 'false'} aria-label="New board">+</button></nav>
    {(demo || !online) && <p className="state" role="status">{online ? 'Demo with sample data' : 'Arbiter does not answer. Start it again to go on.'}</p>}</header>
    <nav className="rail" id="rail" aria-label="Pages">{MENU.map(([k, name]) => <button key={k} id={'t-' + k} onClick={() => go(k)} aria-current={on(view === k)} aria-label={k === 'inbox' ? `Inbox, ${waits} waiting` : undefined}><Icon name={k as IconName} /><span>{name}</span>{k === 'inbox' && waits > 0 && <b className="badge">{waits}</b>}</button>)}</nav></>;
}

function App() {
  const w = useWindow(), t = theme(), b = board(), finds = w.view === 'home' || w.view === 'board', waits = M.waiting(w.state).length;
  useLayoutEffect(() => { const page = document.documentElement; page.dataset.theme = t.id; page.dataset.mode = t.mode; page.style.cssText = ''; for (const [k, v] of Object.entries(themeVars(t))) page.style.setProperty(k, v as string); }, [t]);
  useEffect(() => { document.title = waits ? `(${waits}) Arbiter` : 'Arbiter'; }, [waits]);
  const open = w.panel?.id && w.panel.type + w.panel.id;
  useLayoutEffect(() => { if (open) (w.panel!.type === 'card' ? $('c-' + w.panel!.id) ?? $('w-' + w.panel!.id) : $((w.view === 'settings' ? 'g-' : 'h-') + w.panel!.id))?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [open]);
  return <><Bars /><main id="main" className={w.panel ? 'with-panel' : ''}><div className="view">{finds && <Find />}
    <div id="view" key={w.view + (w.at ?? '') + (w.view === 'board' || w.view === 'settings' ? b.id + isList() : '')}>{{ board: () => isList() ? <ListView /> : <BoardView b={b} t={t} s={w.state} live />, home: () => <Home />, inbox: () => <Inbox />, settings: () => <Settings />, config: () => <ConfigPage />, machines: () => <Machines /> }[w.view]()}</div></div><PanelView /></main>
    <DialogView /><div id="toast" role="status" aria-live="polite" className={w.toast ? 'on' : ''}>{w.toast && <><p>{w.toast.text}</p>{w.toast.run && <button onClick={() => { const { run } = w.toast!; hush(); run!(); }}>{w.toast.label}</button>}<button id="hush" onClick={hush} aria-label="Close message">Close</button></>}</div></>;
}

const near = (e: Event, what: string) => (e.target as Element).closest?.<HTMLElement>(what) ?? null;
let drag: string | null = null;
const clear = () => document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
document.addEventListener('dragstart', e => { const li = near(e, '[data-card]'); if (li) { drag = li.dataset.card!; e.dataTransfer!.effectAllowed = 'move'; e.dataTransfer!.setData('text/plain', drag); } });
document.addEventListener('dragover', e => { const l = drag && near(e, '.view [data-lane]'); if (l) { e.preventDefault(); if (!l.classList.contains('over')) { clear(); l.classList.add('over'); } } });
document.addEventListener('drop', e => { const l = drag && near(e, '.view [data-lane]'); if (l) { e.preventDefault(); tryMove(drag!, l.dataset.lane!); } });
document.addEventListener('dragend', () => { drag = null; clear(); });
document.addEventListener('click', e => { if (now().menu && !near(e, '.pop,[data-menu]') && (e.target as Element).isConnected) set({ menu: null }); });

document.addEventListener('keydown', e => {
  const { dialog, menu, query, toast, panel } = now();
  if (dialog) return;
  if (e.key === 'Escape') { if (menu) toggleMenu(menu); else if ((e.target as Element).id === 'v-search' && query) set({ query: '' }); else if (toast) hush(); else if (panel) closePanel(); return; }
  const line = near(e, '.row,.pick'), step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (line && step) { const all = [...document.querySelectorAll<HTMLElement>(line.matches('.row') ? '.row' : '.pick')]; e.preventDefault(); return all[all.indexOf(line) + step]?.focus(); }
  const card = near(e, '.card'), d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (!card || !d) return;
  e.preventDefault();
  const col = (lane: string) => [...document.querySelectorAll<HTMLElement>(`.view [data-lane="${lane}"] .card`)], ids = board().lanes.map(l => l.id), at = ids.indexOf(card.closest<HTMLElement>('[data-lane]')!.dataset.lane!), row = col(ids[at]).indexOf(card);
  if (d[1]) return col(ids[at])[row + d[1]]?.focus();
  for (let i = at + d[0]; i >= 0 && i < ids.length; i += d[0]) { const c = col(ids[i]); if (c.length) return c[Math.min(row, c.length - 1)].focus(); }
});

class Guard extends Component<{ children: ReactNode }> {
  state = { fault: '' };
  static getDerivedStateFromError(e: unknown) { return { fault: String(e) }; }
  render() { return this.state.fault ? <div className="inbox"><h1>This page has a fault</h1><p>Your data is safe. {this.state.fault}</p><button className="btn" onClick={() => location.reload()}>Open it again</button></div> : this.props.children; }
}

const root = createRoot(document.getElementById('app')!);
const Start = () => useWindow().state ? <App /> : null;
root.render(<Guard><Start /></Guard>);
connect();
