// Finds project folders on this computer (2026-12-27)
import { readdir, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Ledger } from './db.ts';

export interface Folder { path: string; name: string; git: boolean; used: boolean; at: number }
const full = (text: string) => path.resolve(text.trim().replace(/^~(?=$|[\\/])/, os.homedir()) || os.homedir());

// Without a path, it starts where the last project is.
export async function folders(at: string, ledger: Ledger) {
  const { machine, state } = ledger, used = new Set(state.projects.map(p => p.folders[machine]).filter(Boolean));
  const last = state.projects.findLast(p => p.folders[machine])?.folders[machine], here = full(at || (last ? path.dirname(last) : ''));
  const entries = await readdir(here, { withFileTypes: true }).catch(() => null);
  if (!entries) return { here, exists: false, folders: [] };
  const list = await Promise.all(entries.filter(e => e.isDirectory() && !/^[.$]|^node_modules$/.test(e.name)).map(async (e): Promise<Folder> => {
    const p = path.join(here, e.name), git = await stat(path.join(p, '.git')).catch(() => null), own = git ?? await stat(p).catch(() => null);
    return { path: p, name: e.name, git: !!git, used: used.has(p), at: own?.mtimeMs ?? 0 };
  }));
  return { here, exists: true, folders: list.sort((a, b) => b.at - a.at) };
}

export async function projectFolder(args: { path?: string; machine?: string }, machine: string) {
  const p = full(String(args.path ?? '')), s = await stat(p).catch(() => null);
  if (args.path && !s?.isDirectory()) throw new Error(`There is no folder at ${p}.`);
  args.path = args.path ? p : ''; args.machine = machine;
}
