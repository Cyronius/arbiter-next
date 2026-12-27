// Every change that a window can ask for. The server runs these; the browser only names them (2026-12-27)
import * as M from './model.ts';
import type { Agent, Check, Config, Kind, Lane, LaneMap, List, Machine, Rule, RuleKind, State, Vendor } from './model.ts';

export interface Result { faults?: string[]; open?: LaneMap; id?: string; cards?: string[]; did?: string; ok?: boolean; command?: string }
const text = (v: unknown, max: number) => {
  if (typeof v !== 'string') throw new Error('This value must be text.');
  return v.trim().slice(0, max);
};
const named = (v: unknown, max: number) => {
  const t = text(v, max);
  if (!t) throw new Error('Type a name.');
  return t;
};

export const BOARD = {
  'card.add': (s: State, a: { project: string; title: string }): Result => ({ id: M.addCard(s, a.project, named(a.title, 120)).id }),
  'card.edit': (s: State, a: { id: string; title?: string; spec?: string }): Result => {
    const c = M.by(s.cards, a.id), old = [c.title, c.spec].join('\n');
    if (a.title !== undefined) c.title = named(a.title, 120);
    if (a.spec !== undefined) c.spec = text(a.spec, 4000);
    if ([c.title, c.spec].join('\n') !== old) c.at = Date.now();
    return {};
  },
  'card.move': (s: State, a: { id: string; lane: string; override?: boolean }): Result => ({ faults: M.moveCard(s, a.id, a.lane, { override: a.override === true }) }),
  'card.answer': (s: State, a: { id: string; option?: number; text?: string }): Result => { M.answer(s, a.id, a); return {}; },
  'card.remove': (s: State, a: { id: string }): Result => { M.removeCard(s, a.id); return {}; },
  'card.restore': (s: State, a: { id: string }): Result => { M.restoreCard(s, a.id); return {}; },

  // The server checks each path and fills in its own machine.
  'project.add': (s: State, a: { board: string; name: string; path?: string; machine?: string }): Result => ({ id: M.addProject(s, a.board, named(a.name, 40), a.path ? { [a.machine!]: a.path } : {}).id }),
  'project.folder': (s: State, a: { id: string; path: string; machine?: string }): Result => {
    const { folders } = M.by(s.projects, a.id);
    if (a.path) folders[a.machine!] = a.path; else delete folders[a.machine!];
    return {};
  },
  'project.edit': (s: State, a: { id: string; name?: string; color?: number }): Result => {
    const p = M.by(s.projects, a.id);
    if (a.name !== undefined) p.name = named(a.name, 40);
    if (Number.isInteger(a.color) && a.color! >= 0 && a.color! < 8) p.color = a.color!;
    return {};
  },
  'project.move': (s: State, a: { id: string; board: string; map?: LaneMap }): Result => {
    const open = M.moveProject(s, a.id, a.board, a.map);
    return open.length ? { open: M.mapLanes(s, a.id, a.board) } : {};
  },
  'project.remove': (s: State, a: { id: string }): Result => { const cards = s.cards.filter(c => c.project === a.id).map(c => c.id); M.removeProject(s, a.id); return { cards }; },
  'project.restore': (s: State, a: { id: string; cards: string[] }): Result => { M.restoreProject(s, a.id, a.cards); return {}; },

  'board.add': (s: State, a: { name: string; from: string }): Result => ({ id: M.addBoard(s, named(a.name, 30), a.from).id }),
  'board.edit': (s: State, a: { id: string; name?: string; group?: string }): Result => {
    const b = M.by(s.boards, a.id);
    if (a.name !== undefined) b.name = named(a.name, 30);
    if (a.group !== undefined) b.group = text(a.group, 10);
    return {};
  },
  'board.remove': (s: State, a: { id: string }): Result => ({ faults: M.removeBoard(s, a.id) }),

  'lane.edit': (s: State, a: { board: string; id: string; name?: string; guidance?: string; kind?: Kind; role?: string; limit?: number; checks?: Check[] }): Result => ({ faults: M.editLanes(s, a.board, ls => {
    const l = M.by(ls, a.id);
    if (a.name !== undefined) l.name = text(a.name, 24);
    if (a.guidance !== undefined) l.guidance = text(a.guidance, 4000);
    if (a.kind && M.KINDS.includes(a.kind)) l.kind = a.kind;
    if (a.role !== undefined) l.role = text(a.role, 24);
    if (a.limit !== undefined) l.limit = Math.min(99, Math.max(0, Math.floor(+a.limit) || 0));
    if (a.checks) l.checks = (Object.keys(M.CHECKS) as Check[]).filter(k => a.checks!.includes(k));
  }) }),
  'lane.add': (s: State, a: { board: string; after: string }): Result => {
    const id = M.uid(M.by(s.boards, a.board).lanes, 'new-lane'), fresh: Lane = M.lane(id, 'New lane', 'check', 0, 'Reviewer', [], '');
    return { id, faults: M.editLanes(s, a.board, ls => { ls.splice(ls.indexOf(M.by(ls, a.after)) + 1, 0, fresh); }) };
  },
  'lane.shift': (s: State, a: { board: string; id: string; by: 1 | -1 }): Result => ({ faults: M.editLanes(s, a.board, ls => { const i = ls.indexOf(M.by(ls, a.id)); ls.splice(Math.max(0, i + a.by), 0, ls.splice(i, 1)[0]); }) }),
  'lane.remove': (s: State, a: { board: string; id: string }): Result => ({ faults: M.editLanes(s, a.board, ls => { ls.splice(ls.indexOf(M.by(ls, a.id)), 1); }) })
};

// Config belongs to this machine and never becomes a row.
export const CONFIG = {
  'config.theme': (m: Config, a: { id: string }): Result => { m.theme = text(a.id, 30); return {}; },
  'config.agent': (m: Config, a: { id: string }): Result => { m.agent = M.by(m.agents, a.id).id; return {}; },
  'agent.model': (m: Config, a: { id: string; model: string }): Result => { M.by(m.agents, a.id).model = text(a.model, 100); return {}; },
  'agent.models': (m: Config, a: { id: string; models: string[] }): Result => { M.by(m.agents, a.id).models = a.models.map(x => text(x, 100)); return {}; },
  'agent.add': (m: Config, a: { name: string; command?: string; address?: string; key?: boolean; model?: string; models?: string[] }): Result => ({ id: M.addAgent(m, { name: a.name, command: a.command, address: a.address, key: a.key === true, model: a.model, models: a.models })?.id }),
  'agent.remove': (m: Config, a: { id: string }): Result => ({ ok: M.removeAgent(m, a.id) }),
  'agent.restore': (m: Config, a: { agent: Agent; at: number; chosen: boolean }): Result => {
    if (!M.find(m.agents, a.agent.id)) m.agents.splice(a.at, 0, { ...a.agent, fixed: false });
    if (a.chosen) m.agent = a.agent.id;
    return {};
  },
  'rule.add': (m: Config, a: { list: List; kind: RuleKind; text: string }): Result => ({ did: M.addRule(m, a.list, a.kind, text(a.text, 200)) }),
  'rule.set': (m: Config, a: { at: number; list: List }): Result => { m.rules[a.at].list = a.list; return {}; },
  'rule.remove': (m: Config, a: { at: number }): Result => { m.rules.splice(a.at, 1); return {}; },
  'rule.restore': (m: Config, a: { at: number; rule: Rule }): Result => { m.rules.splice(a.at, 0, a.rule); return {}; },
  'rule.default': (m: Config, a: { id: string; list?: List }): Result => ({ ok: M.chooseDefault(m, a.id, a.list) })
};

export const MACHINES = {
  'machine.add': (_: State, m: Machine, a: { id: string }): Result => ({ ok: M.addMachine(m, a.id) }),
  'machine.remove': (s: State, m: Machine, a: { id: string }): Result => ({ faults: M.removeMachine(s, m, a.id) })
};

// The server runs these with real agents (server/runs.ts).
export interface RunActs {
  'run.start': (a: { card: string; agent: Vendor; model?: string; branch?: boolean; handoff?: boolean }) => Result;
  'run.say': (a: { card: string; text: string }) => Result;
  'run.stop': (a: { card: string }) => Result;
  'run.terminal': (a: { card: string }) => Result;
}

type Args<F> = F extends (...x: infer P) => Result ? P extends [...any[], infer A] ? A : never : never;
type All = typeof BOARD & typeof CONFIG & typeof MACHINES & RunActs;
export type Act = keyof All;
export type ArgsOf<K extends Act> = Args<All[K]>;
