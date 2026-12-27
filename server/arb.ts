#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
// Starts Arbiter on this computer (2026-12-27)
import { mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { addBoard, newConfig } from '../core/model.ts';
import type { Machine } from '../core/model.ts';
import { sample, sampleMachine } from '../core/sample.ts';
import { App } from './app.ts';
import type { Page } from './app.ts';
import { Ledger } from './db.ts';
import { load, system, tailnet } from './machine.ts';
import { Runs } from './runs.ts';

const { values: opt } = parseArgs({ options: { port: { type: 'string', default: '4747' }, data: { type: 'string', default: path.join(os.homedir(), '.arbiter') }, demo: { type: 'boolean' }, state: { type: 'string' }, dev: { type: 'boolean' } } });

let page: Page | undefined;
if (opt.dev) {
  const { createServer } = await import('vite');
  const vite = await createServer({ configFile: path.join(import.meta.dirname, '../vite.config.ts'), server: { middlewareMode: true }, appType: 'spa' });
  page = (req, res) => vite.middlewares(req, res);
}

let app: App;
if (opt.demo) {
  const ledger = new Ledger(':memory:', 'moss'), first = opt.state ? JSON.parse(readFileSync(opt.state, 'utf8')) : sample();
  ledger.change(s => Object.assign(s, first));
  app = new App(ledger, sampleMachine(), { demo: true, page });
} else {
  mkdirSync(opt.data, { recursive: true });
  const net = await tailnet(), ledger = new Ledger(path.join(opt.data, 'arbiter.db'), net?.name ?? os.hostname().toLowerCase());
  if (!ledger.state.boards.length) ledger.change(s => { addBoard(s, 'Main', 'team'); return {}; });
  const machine: Machine = { ...ledger.local('config', newConfig()), id: ledger.machine, name: net?.name ?? ledger.machine, system: system(), load: null, others: [], peers: [], found: net?.found ?? [], limits: [] };
  app = new App(ledger, machine, { page });
  app.runs = new Runs(app, opt.data);
  const measure = async () => { machine.load = await load(ledger.state.projects.map(p => p.folders[ledger.machine]).filter(Boolean)); app.tell({ machine }); };
  await measure();
  setInterval(() => { if (app.watched) measure(); }, 10000);
  setInterval(async () => { const now = await tailnet(); if (now) machine.found = now.found; }, 300000);
}

const port = await app.listen(+opt.port).catch(e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.error(`Port ${opt.port} is in use. If Arbiter already runs, open http://localhost:${opt.port}`);
  process.exit(1);
});
await app.runs?.start(port);
console.log(`Arbiter${opt.demo ? ' demo' : ''}: http://localhost:${port}`);
