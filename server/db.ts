// The database of this machine: rows that never change, and the state that comes from them (2026-12-27)
import { DatabaseSync } from 'node:sqlite';
import { apply, diff } from '../core/ledger.ts';
import type { Entry, Row } from '../core/ledger.ts';
import { emptyState } from '../core/model.ts';
import type { State } from '../core/model.ts';

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS events (machine TEXT NOT NULL, number INTEGER NOT NULL, time INTEGER NOT NULL, type TEXT NOT NULL, content TEXT NOT NULL, PRIMARY KEY (machine, number)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS local (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
  CREATE UNIQUE INDEX IF NOT EXISTS entries ON events (json_extract(content, '$.card'), json_extract(content, '$.id')) WHERE type = 'entry';
  CREATE TRIGGER IF NOT EXISTS events_keep BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'Rows never change'); END;
  CREATE TRIGGER IF NOT EXISTS events_stay BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'Rows never change'); END;`;

export class Ledger {
  db: DatabaseSync;
  machine: string;
  state: State;
  last = 0;
  #time = 0;

  constructor(file: string, machine: string) {
    this.db = new DatabaseSync(file);
    this.db.exec(SCHEMA);
    this.machine = this.local('machine', machine);
    this.state = this.rebuild();
    const end = this.db.prepare('SELECT max(number) AS number, max(time) AS time FROM events WHERE machine = ?').get(this.machine) as { number: number | null; time: number | null };
    this.last = end.number ?? 0; this.#time = end.time ?? 0;
  }

  // Reads a value of this machine, or saves the first one.
  local<T>(key: string, first: T): T {
    const row = this.db.prepare('SELECT value FROM local WHERE key = ?').get(key) as { value: string } | undefined;
    if (row) return JSON.parse(row.value);
    this.setLocal(key, first);
    return first;
  }
  setLocal(key: string, value: unknown) { this.db.prepare('INSERT INTO local VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value)); }

  rows(): Row[] {
    return (this.db.prepare('SELECT * FROM events ORDER BY time, machine, number').all() as any[]).map(r => ({ ...r, content: JSON.parse(r.content) }));
  }
  rebuild(): State { return this.rows().reduce(apply, emptyState()); }

  // The same entry can arrive again after a crash, and then it is ignored.
  addEntry(e: Entry) {
    const time = Math.max(Date.now(), this.#time), { changes } = this.db.prepare("INSERT OR IGNORE INTO events VALUES (?, ?, ?, 'entry', ?)").run(this.machine, this.last + 1, time, JSON.stringify(e));
    if (changes) { this.last++; this.#time = time; }
    return changes > 0;
  }
  entries(card: string): Entry[] {
    return (this.db.prepare("SELECT content FROM events WHERE type = 'entry' AND json_extract(content, '$.card') = ? ORDER BY time, machine, number").all(card) as { content: string }[]).map(r => JSON.parse(r.content));
  }

  // Runs one change on a copy, then writes only the fields that are different.
  change<T extends object>(run: (s: State) => T): { result: T; rows: Row[] } {
    const next = structuredClone(this.state), result = run(next);
    if ((result as { faults?: string[] }).faults?.length) return { result, rows: [] };
    const time = Math.max(Date.now(), this.#time), rows = diff(this.state, next).map((c, i): Row => ({ machine: this.machine, number: this.last + i + 1, time, ...c }));
    if (!rows.length) return { result, rows };
    const add = this.db.prepare('INSERT INTO events VALUES (?, ?, ?, ?, ?)');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const r of rows) add.run(r.machine, r.number, r.time, r.type, JSON.stringify(r.content));
      this.db.exec('COMMIT');
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
    this.state = rows.reduce(apply, this.state);
    this.last += rows.length; this.#time = time;
    return { result, rows };
  }
}
