// The modal dialogs (2026-12-27)
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import * as M from '../../core/model.ts';
import type { List, RuleKind } from '../../core/model.ts';
import type { Folder } from '../../server/folders.ts';
import { Field } from './fields.tsx';
import { ago, board, plural, since } from './look.tsx';
import { LISTS } from './Pages.tsx';
import { act, now, say, set } from './store.ts';

const close = () => set({ dialog: null });
function Frame({ title, done, submit, ready = true, children }: { title: string; done: string; submit: () => void; ready?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    box.current!.showModal(); box.current!.querySelector<HTMLElement>('input:not([type=radio],[type=checkbox])')?.focus();
    return () => from?.focus();
  }, []);
  return <dialog id="modal" ref={box} onClose={close} onMouseDown={e => { if (e.target === box.current) close(); }}><form aria-labelledby="modal-title" onSubmit={(e: FormEvent) => { e.preventDefault(); submit(); }}>
    <h1 id="modal-title">{title}</h1>{children}<div className="btns end"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn main" disabled={!ready}>{done}</button></div></form></dialog>;
}
const Radios = <T extends string>({ name, list, on, pick }: { name: string; list: [T, string][]; on: T; pick: (v: T) => void }) => list.map(([k, n]) => <label key={k} className="check"><input type="radio" name={name} value={k} checked={k === on} onChange={() => pick(k)} />{n}</label>);

function RuleDialog() {
  const [kind, setKind] = useState<RuleKind>('Command'), [list, setList] = useState<List>('allow'), [text, setText] = useState(''), words = M.commandWords(text);
  const hint = kind !== 'Command' || !words || list !== 'allow' ? '' : M.isBroad(words) ? `“${words}” can run any program, so this rule allows almost everything.` : `Covers each command that starts with “${words}”, with any flags. A flag that adds a new danger still asks you.`;
  const submit = async () => {
    const r = text.trim() && await act('rule.add', { list, kind, text }); if (!r) return;
    close(); say({ added: 'The rule is active on this machine.', moved: 'This rule existed. Your new choice is active.', same: 'This rule already exists.', empty: 'This rule has no command, only flags.' }[r.did!]!);
  };
  return <Frame title="New rule" done="Add rule" submit={submit}><fieldset><legend>This rule is for a</legend><div className="across"><Radios name="kind" list={[['Command', 'Command'], ['Location', 'Location'], ['Action', 'Action']]} on={kind} pick={setKind} /></div></fieldset>
    <Field label="Command, location or action" id="u-text"><input id="u-text" value={text} onChange={e => setText(e.target.value)} maxLength={200} required autoComplete="off" spellCheck={false} placeholder={{ Command: 'git push origin main', Location: '~/datasets', Action: 'Write to the shared database' }[kind]} /></Field><p className="hint" id="u-say" role="status">{hint}</p>
    {kind === 'Location' && <p className="hint">“Allow” lets an agent read and change files there, as in the project. It does not allow commands.</p>}
    <fieldset><legend>When an agent wants to do it</legend><div className="across"><Radios name="list" list={LISTS} on={list} pick={setList} /></div></fieldset></Frame>;
}

function AgentDialog() {
  const [type, setType] = useState<'endpoint' | 'command'>('endpoint'), [f, setF] = useState({ name: '', address: '', key: '', command: '', model: '' }), [models, setModels] = useState<string[]>([]), [note, setNote] = useState('');
  const input = (k: keyof typeof f, id: string, more: { [k: string]: string | boolean } = {}) => <input id={id} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} autoComplete="off" spellCheck={false} {...more} />;
  const findModels = async () => {
    const url = M.endpoint(f.address);
    if (!url) return setNote('Type the address first.');
    setNote(`Asking ${url} for its models.`);
    try {
      const r = await fetch(url + '/models', { headers: f.key ? { Authorization: 'Bearer ' + f.key } : {}, signal: AbortSignal.timeout(5000) });
      if (!r.ok) return setNote(r.status === 401 || r.status === 403 ? 'The server did not accept the API key.' : `The server answered with error ${r.status}.`);
      const names = ((await r.json()).data as { id: string }[]).map(x => x.id);
      setModels(names);
      setNote(names.length ? `Models: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ` and ${names.length - 8} more` : ''}.` : 'The server has no models.');
    } catch { setNote('No list from this address. You can type the model name, or leave it empty.'); }
  };
  const submit = async () => {
    const r = await act('agent.add', { name: f.name, model: f.model, models, ...type === 'endpoint' ? { address: f.address, key: !!f.key } : { command: f.command } }); if (!r) return;
    if (!r.id) return setNote(type === 'endpoint' ? 'This address is not correct. Use an address such as 192.168.1.20:8080.' : 'Type a name and a command.');
    close(); say(`${f.name.trim()} is added. Choose it in the table to use it.`);
  };
  return <Frame title="Add an agent" done="Add agent" submit={submit}><fieldset><legend>Type</legend><Radios name="type" list={[['endpoint', 'OpenAI-compatible server'], ['command', 'Agent on this machine']]} on={type} pick={t => { setType(t); setNote(''); }} /></fieldset>
    <Field label="Name" id="a-name">{input('name', 'a-name', { required: true })}</Field>
    {type === 'endpoint' ? <><Field label="Address" id="a-address">{input('address', 'a-address', { required: true, placeholder: '192.168.1.20:8080' })}</Field><Field label="API key (optional)" id="a-key">{input('key', 'a-key', { type: 'password' })}</Field><p className="hint">Arbiter does not save the key yet.</p></>
      : <Field label="Command" id="a-command">{input('command', 'a-command', { required: true, placeholder: 'my-agent --quiet' })}</Field>}
    <Field label="Model (optional)" id="a-model"><div className="add">{input('model', 'a-model', { list: 'a-models', placeholder: 'Default model' })}{type === 'endpoint' && <button type="button" className="btn" id="a-find" onClick={findModels}>Find models</button>}</div></Field><datalist id="a-models">{models.map(x => <option key={x} value={x} />)}</datalist><p className="hint" id="a-say" role="status">{note}</p></Frame>;
}

function ModelDialog({ id }: { id: string }) {
  const a = M.by(now().machine.agents, id), [model, setModel] = useState(a.model);
  return <Frame title={`Model for ${a.name}`} done="Use this model" submit={async () => { if (await act('agent.model', { id, model })) close(); }}><Field label="Model name" id="o-model"><input id="o-model" value={model} onChange={e => setModel(e.target.value)} required autoComplete="off" spellCheck={false} /></Field></Frame>;
}

function FolderDialog() {
  const [at, setAt] = useState(''), [found, setFound] = useState<{ here: string; exists: boolean; folders: Folder[] } | null>(null), [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    const stop = new AbortController(), t = setTimeout(async () => {
      const r = await fetch('/api/folders?at=' + encodeURIComponent(at), { signal: stop.signal }).then(x => x.json(), () => null); if (!r) return;
      setFound(r); setPicked([]); if (!at) setAt(r.here);
    }, at ? 250 : 0);
    return () => { clearTimeout(t); stop.abort(); };
  }, [at]);
  const list = found?.folders ?? [], here = found && { path: found.here, name: found.here.split(/[\\/]/).filter(Boolean).at(-1) ?? found.here };
  const submit = async () => {
    const b = board(), names = [...here ? [here] : [], ...list].filter(x => picked.includes(x.path)); let n = 0;
    for (const x of names) if (await act('project.add', { board: b.id, name: x.name, path: x.path })) n++; else return;
    close(); say(`${plural(n, 'project')} added to ${b.name}.`);
  };
  const line = (path: string, name: string, more: string, used = false) => <label key={path} className="check"><input type="checkbox" checked={picked.includes(path)} disabled={used} onChange={e => setPicked(e.target.checked ? [...picked, path] : picked.filter(x => x !== path))} /><b>{name}</b><span>{used ? 'Already a project' : more}</span></label>;
  return <Frame title="Add projects" done={picked.length ? `Add ${plural(picked.length, 'project')}` : 'Add projects'} submit={submit} ready={picked.length > 0}>
    <Field label={`Folder on ${now().machine.name}`} id="d-at"><input id="d-at" value={at} onChange={e => setAt(e.target.value)} autoComplete="off" spellCheck={false} /></Field>
    {found && !found.exists ? <p className="hint">There is no folder at {found.here}.</p> : <fieldset className="folders"><legend>Folders in it, last change first</legend>{list.map(x => line(x.path, x.name, `${x.git ? 'Git, ' : ''}${ago(since(x.at))}`, x.used))}{here && line(here.path, `Only “${here.name}” itself`, '')}</fieldset>}</Frame>;
}

export function DialogView() {
  const { dialog } = now();
  return !dialog ? null : dialog.type === 'rule' ? <RuleDialog /> : dialog.type === 'agent' ? <AgentDialog /> : dialog.type === 'model' ? <ModelDialog id={dialog.id} /> : <FolderDialog />;
}
