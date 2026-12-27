// Turns changes into rows, and rows into the current state (2026-12-27)
import type { Lists, State } from './model.ts';

const LISTS = { board: 'boards', project: 'projects', card: 'cards', run: 'runs' } as const;
type Thing = keyof typeof LISTS;
type Item = { id: string; pos: number } & Record<string, any>;
// Entries are the memory of a card. They are rows, but not a part of the state.
export interface Entry { id: string; card: string; run: string; kind: 'you' | 'agent' | 'question' | 'answer' | 'decision' | 'failed' | 'fact' | 'state' | 'command' | 'file'; text: string; why?: string; exit?: number; at: number }
export interface Change { type: `${Thing}.${'set' | 'del' | 'back'}`; content: { id: string; set?: Record<string, unknown>; add?: Record<string, unknown[]> } }
export interface Row extends Change { machine: string; number: number; time: number }

// Two machines can change different keys of these fields, so each key is its own change.
const KEYED = ['checks', 'folders'];
// These lists only grow, so a row holds only the new entries.
const GROWING = ['path'];
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

function changes(old: Item | undefined, now: Item) {
  const set: Record<string, unknown> = {}, add: Record<string, unknown[]> = {};
  for (const k in now) {
    if (k === 'id' || (old && same(old[k], now[k]))) continue;
    if (old && KEYED.includes(k)) { for (const x of new Set([...Object.keys(old[k]), ...Object.keys(now[k])])) if (!same(old[k][x], now[k][x])) set[`${k}.${x}`] = now[k][x] ?? null; }
    else if (old && GROWING.includes(k) && same(old[k], now[k].slice(0, old[k].length))) add[k] = now[k].slice(old[k].length);
    else set[k] = now[k];
  }
  return { id: now.id, ...Object.keys(set).length && { set }, ...Object.keys(add).length && { add } };
}

export function diff(before: State, after: State): Change[] {
  const rows: Change[] = [];
  for (const thing of Object.keys(LISTS) as Thing[]) {
    const list = LISTS[thing], map = (x: Lists) => new Map((x[list] as Item[]).map(i => [i.id, i])), old = map(before), gone = map(before.trash), now = map(after);
    for (const [id, item] of now) {
      const was = old.get(id), content = changes(was ?? gone.get(id), item);
      if (!was && gone.has(id)) rows.push({ type: `${thing}.back`, content });
      else if (content.set || content.add) rows.push({ type: `${thing}.set`, content });
    }
    for (const id of old.keys()) if (!now.has(id)) rows.push({ type: `${thing}.del`, content: { id } });
  }
  return rows;
}

// Returns new objects only for the things that changed, so React can skip the rest.
export function apply(s: State, { type, content: { id, set = {}, add = {} } }: { type: string; content: Change['content'] }): State {
  if (type === 'entry') return s;
  const [thing, act] = type.split('.') as [Thing, string], list = LISTS[thing], live = s[list] as Item[], trash = s.trash[list] as Item[];
  const put = (a: Item[], b: Item[]) => ({ ...s, [list]: a, trash: { ...s.trash, [list]: b } }) as State;
  const old = live.find(x => x.id === id);
  if (act === 'del') return old ? put(live.filter(x => x !== old), [...trash, old]) : s;
  const base = old ?? (act === 'back' ? trash.find(x => x.id === id) : undefined), item: Item = { ...base, id } as Item;
  for (const [k, v] of Object.entries(set)) {
    const [field, key] = k.split(/\.(.*)/s);
    if (key === undefined) item[k] = v;
    else { item[field] = { ...item[field] }; if (v === null) delete item[field][key]; else item[field][key] = v; }
  }
  for (const [k, v] of Object.entries(add)) item[k] = [...item[k] ?? [], ...v];
  const next = old ? live.map(x => x === old ? item : x) : [...live, item];
  if (!old || old.pos !== item.pos) next.sort((a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1));
  return put(next, act === 'back' ? trash.filter(x => x.id !== id) : trash);
}
