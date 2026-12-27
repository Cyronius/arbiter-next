// Facts about this computer: name, load, and the other devices of the tailnet (2026-12-27)
import { execFile } from 'node:child_process';
import { statfs } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Load, Machine } from '../core/model.ts';

const run = promisify(execFile), GB = 2 ** 30;
const SYSTEMS: Record<string, string> = { windows: 'Windows', macOS: 'macOS', linux: 'Linux', iOS: 'iOS', android: 'Android' };

export async function tailnet(): Promise<{ name: string; found: Machine['found'] } | null> {
  try {
    const { Self, Peer } = JSON.parse((await run('tailscale', ['status', '--json'], { timeout: 5000, windowsHide: true, maxBuffer: 2 ** 24 })).stdout), name = (d: any) => d.DNSName.split('.')[0];
    // Another user's shared device is not one of your machines.
    const own = Object.values<any>(Peer ?? {}).filter(p => p.UserID === Self.UserID && ['windows', 'macOS', 'linux'].includes(p.OS));
    return { name: name(Self), found: own.map(p => ({ id: name(p), name: name(p), system: SYSTEMS[p.OS], ready: false })).sort((a, b) => a.name.localeCompare(b.name)) };
  } catch { return null; }
}
export const system = () => process.platform === 'win32' ? os.version().replace(/^Microsoft /, '') : process.platform === 'darwin' ? 'macOS' : `Linux ${os.release()}`;

let before = os.cpus();
function cpu() {
  const now = os.cpus(), sum = (list: os.CpuInfo[]) => list.reduce((n, c) => { const all = Object.values(c.times).reduce((a, b) => a + b); return [n[0] + all, n[1] + c.times.idle]; }, [0, 0]);
  const [a, b] = [sum(before), sum(now)]; before = now;
  return b[0] === a[0] ? 0 : Math.round(100 - (b[1] - a[1]) / (b[0] - a[0]) * 100);
}
// null: no NVIDIA tool. It is not asked again.
let nvidia: Pick<Load, 'gpu' | 'gpuMemory'> | null | undefined;
async function gpu() {
  if (nvidia === null) return { gpu: null, gpuMemory: null };
  try {
    const [use, used, all] = (await run('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used,memory.total', '--format=csv,noheader,nounits'], { timeout: 3000, windowsHide: true })).stdout.split('\n')[0].split(',').map(Number);
    return nvidia = { gpu: use, gpuMemory: [Math.round(used / 1024), Math.round(all / 1024)] };
  } catch { nvidia ??= null; return nvidia ?? { gpu: null, gpuMemory: null }; }
}
export async function load(folders: string[]): Promise<Load> {
  const disks = new Map<string, [string, number, number]>();
  for (const root of new Set([os.homedir(), ...folders].map(f => process.platform === 'win32' ? path.parse(f).root : f))) {
    const d = await statfs(root).catch(() => null);
    if (d) disks.set(`${d.type} ${d.blocks}`, [disks.size && process.platform !== 'win32' ? root : path.parse(root).root.replace(/\\$/, ''), Math.round(d.bavail * d.bsize / GB), Math.round(d.blocks * d.bsize / GB)]);
  }
  return { cpu: cpu(), ...await gpu(), memory: [Math.round((os.totalmem() - os.freemem()) / GB), Math.round(os.totalmem() / GB)], disks: [...disks.values()] };
}
