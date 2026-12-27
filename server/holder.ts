// The connection from the server to the runner (2026-12-27)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { connect } from 'node:net';
import type { Socket } from 'node:net';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { VERSION } from '../runner/runner.ts';
import type { News, Order } from '../runner/runner.ts';

export class Holder {
  alive = new Set<string>();
  onNews: (id: string) => void = () => {};
  #address: string;
  #line: Socket | null = null;
  #opening: Promise<Socket> | null = null;

  // Each data folder has its own runner.
  constructor(folder: string) { this.#address = process.platform === 'win32' ? `\\\\.\\pipe\\arbiter-${createHash('sha256').update(path.resolve(folder)).digest('hex').slice(0, 16)}` : path.join(folder, 'runner.sock'); }

  open(): Promise<Socket> {
    if (this.#line) return Promise.resolve(this.#line);
    return this.#opening ??= this.#connect().finally(() => { this.#opening = null; });
  }
  async send(order: Order) { (await this.open()).write(JSON.stringify(order) + '\n'); }

  async #connect(): Promise<Socket> {
    let asked = false;
    for (let i = 0; i < 100; i++) {
      const line = await new Promise<Socket | null>(done => { const s = connect(this.#address); s.once('connect', () => done(s)); s.once('error', () => done(null)); });
      if (line && await this.#hello(line)) return line;
      if (!asked && !line) { asked = true; spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(import.meta.dirname, '../runner/runner.ts'), '--serve', this.#address], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); }
      await new Promise(r => setTimeout(r, 100));
    }
    throw new Error('The runner does not start, so Arbiter cannot start an agent.');
  }
  #hello(line: Socket) {
    return new Promise<boolean>(done => {
      createInterface({ input: line }).on('line', l => {
        const news = JSON.parse(l) as News;
        if ('id' in news) { if (news.alive) this.alive.add(news.id); else this.alive.delete(news.id); this.onNews(news.id); return; }
        // An old runner stays until its sessions end.
        if (news.version !== VERSION && !news.alive.length) { line.write('{"do":"quit"}\n'); done(false); return; }
        this.alive = new Set(news.alive); this.#line = line; done(true);
      });
      line.on('error', () => {});
      line.on('close', () => { if (this.#line === line) { this.#line = null; const lost = [...this.alive]; this.alive.clear(); for (const id of lost) this.onNews(id); } done(false); });
    });
  }
  // The sessions go on without this server, so nothing is lost here.
  close() { const line = this.#line; this.#line = null; line?.destroy(); }
}
