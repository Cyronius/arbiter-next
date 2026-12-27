// The live session on a card: start, watch, talk, answer, stop, and hand over (2026-12-27)
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, ReactNode } from 'react';
import type { FeedItem } from '../../core/handoff.ts';
import type { Entry } from '../../core/ledger.ts';
import * as M from '../../core/model.ts';
import type { Card, Need, Run, Vendor } from '../../core/model.ts';
import { Field, Options } from './fields.tsx';
import { ago, machineName, openPanel, plural, project, since } from './look.tsx';
import { act, loadFeed, now, say, set } from './store.ts';

export async function answer(c: Card, how: { option?: number; text?: string }) {
  if (await act('card.answer', { id: c.id, ...how })) say(`${c.title}: ${M.find(now().state.cards, c.id)?.info || 'answered'}.`);
}
const HINTS = { question: 'Or type an answer', permission: 'Or refuse, and say what to do', turn: 'Next message' };
// A need of a real session also takes free text.
export function Answers({ c, detail, children }: { c: Card; detail?: boolean; children?: ReactNode }) {
  const need = c.need as Need, [text, setText] = useState(''), send = async (e: FormEvent) => { e.preventDefault(); if (text.trim()) { setText(''); await answer(c, { text }); } };
  return <>{detail && need.detail && <pre className="detail">{need.detail}</pre>}
    <div className="btns">{need.options.map((o, i) => <button key={o.label} className={i || need.kind === 'turn' ? 'btn' : 'btn main'} onClick={() => answer(c, { option: i })}>{o.label}</button>)}{children}</div>
    {need.run && need.kind && <form className="add" onSubmit={send}><input id={'a-' + c.id} value={text} onChange={e => setText(e.target.value)} aria-label={HINTS[need.kind]} placeholder={HINTS[need.kind]} autoComplete="off" /><button className="btn">Send</button></form>}
    {!!need.next?.length && <p className="hint">{plural(need.next.length, 'more question')} after this one.</p>}</>;
}

const Inline = ({ text }: { text: string }) => text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).map((t, i) => i % 2 ? t[0] === '`' ? <code key={i}>{t.slice(1, -1)}</code> : <b key={i}>{t.slice(2, -2)}</b> : t);
const Text = ({ text }: { text: string }) => text.trim().split(/```\w*\n?([^]*?)```/).map((t, i) => i % 2 ? <pre key={i}>{t.trimEnd()}</pre> : t.trim() && <p key={i}><Inline text={t.trim()} /></p>);
const Step = ({ i }: { i: FeedItem }) => <li className={i.ok === false ? 'bad' : ''}><b>{i.name}{i.ok === false && ', failed'}</b> <code>{i.text}</code></li>;

function Steps({ list, live }: { list: FeedItem[]; live: boolean }) {
  const bad = list.filter(i => i.ok === false).length, last = list.at(-1)!;
  return <details className="steps-of"><summary>{live ? <><b>{last.name}</b> <code>{last.text}</code></> : `${plural(list.length, 'step')}${bad ? `, ${bad} failed` : ''}`}</summary><ol>{list.map(i => <Step key={i.id} i={i} />)}</ol></details>;
}
function Feed({ items, runs }: { items: FeedItem[]; runs: Run[] }) {
  const box = useRef<HTMLDivElement>(null), stick = useRef(true), [all, setAll] = useState(false), groups: FeedItem[][] = [];
  useLayoutEffect(() => { const x = box.current; if (x && stick.current) x.scrollTop = x.scrollHeight; }, [items]);
  for (const i of items) { const last = groups.at(-1); if (i.kind === 'tool' && last?.[0].kind === 'tool' && last[0].run === i.run) last.push(i); else groups.push([i]); }
  const shown = all ? groups : groups.slice(-60), who = (id: string) => { const r = M.find(runs, id); return r ? M.VENDORS[r.agent] : 'The agent'; };
  return <div className="feed" ref={box} tabIndex={0} role="log" aria-label="Session" onScroll={e => { const x = e.currentTarget; stick.current = x.scrollHeight - x.scrollTop - x.clientHeight < 40; }}>
    {shown.length < groups.length && <button className="btn small" onClick={() => setAll(true)}>Show all {groups.length} parts</button>}
    {shown.map((g, n) => { const [i] = g;
      if (i.kind === 'tool') return <Steps key={i.id} list={g} live={n === shown.length - 1 && M.find(runs, i.run)?.state === 'working'} />;
      if (i.kind === 'arbiter') return <details key={i.id} className="steps-of"><summary>What Arbiter gave to {who(i.run)}</summary><pre>{i.text}</pre></details>;
      return <div key={i.id} className={'said ' + i.kind}><b>{i.kind === 'you' ? 'You' : i.kind === 'end' ? 'Error' : who(i.run)}</b><Text text={i.text} /></div>; })}
    {!groups.length && <p>The agent starts now.</p>}</div>;
}

const NOTES: [Entry['kind'], string][] = [['decision', 'Decisions'], ['failed', 'Approaches that failed'], ['fact', 'Facts']];
function Notes({ entries }: { entries: Entry[] }) {
  const state = entries.findLast(e => e.kind === 'state'), lists = NOTES.map(([k, n]) => ({ n, list: entries.filter(e => e.kind === k) })).filter(x => x.list.length);
  if (!state && !lists.length) return null;
  return <section className="notes"><h2>Record</h2>{state && <dl><dt>Done</dt><dd>{state.text}</dd><dt>Next</dt><dd>{state.why}</dd></dl>}
    {lists.map(({ n, list }) => <div key={n}><h3>{n}</h3><ul>{list.map(e => <li key={e.id}>{e.text}{e.why && <span>{e.why}</span>}</li>)}</ul></div>)}</section>;
}

const others = (folder: string, card: string) => now().state.runs.filter(r => r.folder === folder && r.card !== card && r.machine === now().machine.id && M.isOpen(r));
function Choose({ c, old, close }: { c: Card; old?: Run; close?: () => void }) {
  const { machine } = now(), p = project(c), [agent, setAgent] = useState<Vendor>(old?.agent === 'claude' ? 'codex' : 'claude'), a = M.by(machine.agents, agent), [model, setModel] = useState<string | null>(null), [branch, setBranch] = useState(false), [busy, setBusy] = useState(false), [text, setText] = useState<string | null>(null);
  const near = !old && !branch ? others(p.folders[machine.id], c.id) : [], used = M.find(machine.limits.map(l => ({ ...l, id: l.agent })), a.name)?.windows.reduce((n, w) => Math.max(n, w.used), 0);
  useEffect(() => { if (old) fetch('/api/handoff?card=' + c.id).then(r => r.json()).then(r => setText(r.text)).catch(() => {}); }, [old?.id, old?.at, now().feed?.entries.length]);
  const start = async (e: FormEvent) => { e.preventDefault(); setBusy(true); const r = await act('run.start', { card: c.id, agent, model: model ?? a.model, branch, handoff: !!old }); setBusy(false); if (r) close?.(); };
  if (!old && !p.folders[machine.id]) return <><p>{p.name} has no folder on {machine.name}, so no agent can start.</p><button className="btn" onClick={() => openPanel('project', p.id)}>Set the folder</button></>;
  return <form className="choose" onSubmit={start}><div className="two"><div><Field label="Agent" id="v-agent"><select id="v-agent" value={agent} onChange={e => { setAgent(e.target.value as Vendor); setModel(null); }}><Options list={Object.entries(M.VENDORS)} /></select></Field></div>
    <div><Field label="Model" id="v-model"><select id="v-model" value={model ?? a.model} onChange={e => setModel(e.target.value)}><Options list={[['', 'Default'], ...[...new Set([...a.models, a.model])].filter(Boolean).map((x): [string, string] => [x, x])]} /></select></Field></div></div>
    {used !== undefined && <p className="hint">{a.name} used {used}% of its limit.</p>}
    {!old && <label className="check"><input type="checkbox" id="v-branch" checked={branch} onChange={e => setBranch(e.target.checked)} />Work on a separate git branch and folder</label>}
    {near.length > 0 && <p className="warn">{plural(near.length, 'other session')} can change files in the same folder now.</p>}
    {old && <details className="steps-of"><summary>What {a.name} will read</summary><pre id="handoff">{text ?? 'One moment.'}</pre></details>}
    <div className="btns"><button className="btn main" id="v-start" disabled={busy}>{busy ? 'One moment' : old ? `Continue in ${a.name}` : `Start ${a.name}`}</button>{close && <button type="button" className="btn" onClick={close}>Cancel</button>}</div></form>;
}

const STATES = { working: 'works', idle: 'waits for your next message', stopped: 'is stopped', failed: 'stopped with an error' };
export function Session({ c }: { c: Card }) {
  const { state, machine, feed, demo } = now(), runs = state.runs.filter(r => r.card === c.id), run = runs.at(-1), [text, setText] = useState(''), [over, setOver] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { loadFeed(c.id); return () => { if (now().feed?.card === c.id) set({ feed: null }); }; }, [c.id]);
  if (demo) return null;
  if (!run) return <section className="session"><h2>Start an agent</h2><Choose c={c} /></section>;
  const here = run.machine === machine.id, own = feed?.card === c.id ? feed : null, open = M.isOpen(run);
  const wait = async (f: () => Promise<unknown>) => { setBusy(true); await f(); setBusy(false); };
  const send = async (e?: FormEvent) => { e?.preventDefault(); const t = text; if (t.trim() && await act('run.say', { card: c.id, text: t })) setText(''); };
  const terminal = () => wait(async () => { const r = await act('run.terminal', { card: c.id }); if (r) say(r.ok ? 'The session is open in a terminal. Arbiter does not record that part.' : `No terminal opened. Run this: ${r.command}`); });
  return <section className="session"><h2>{M.VENDORS[run.agent]} {STATES[run.state]}</h2>
    <p className="hint">{[ago(since(run.at)), machineName(run.machine), run.model, run.branch].filter(Boolean).join(', ')}</p>{run.error && run.state === 'failed' && !c.need?.detail && <p className="warn">{run.error}</p>}
    <Feed items={own?.items ?? []} runs={runs} />
    {here && <><form className="talk" onSubmit={send}><textarea id="v-say" rows={2} value={text} onChange={e => setText(e.target.value)} aria-label={`Message to ${M.VENDORS[run.agent]}`} placeholder={`Message to ${M.VENDORS[run.agent]}`} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} /><button className="btn main" id="v-send" disabled={!text.trim()}>Send</button></form>
      <div className="btns">{c.need?.kind === 'turn' && run.state === 'idle' && <button className="btn" id="v-seen" onClick={() => answer(c, { option: 0 })}>Mark as read</button>}{open && <button className="btn" id="v-stop" disabled={busy} onClick={() => wait(() => act('run.stop', { card: c.id }))}>Stop</button>}<button className="btn" id="v-over" aria-expanded={over} disabled={busy} onClick={() => setOver(!over)}>Hand over</button><button className="btn" id="v-terminal" disabled={busy || !run.session} onClick={terminal}>Open in terminal</button></div>
      {over && <Choose key={run.id} c={c} old={run} close={() => setOver(false)} />}</>}
    <Notes entries={own?.entries ?? []} /></section>;
}
