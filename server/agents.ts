// Speaks the control protocol of each agent. All vendor details are in this file (2026-12-27)
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Limit, Rule, Vendor } from '../core/model.ts';

export interface Setup { folder: string; model: string; session: string; url: string; token: string; rules: string; locations: Rule[] }
export interface Window extends Omit<Limit, 'reset'> { resetAt: number }
export type Event =
  | { type: 'session'; id: string } | { type: 'text'; text: string } | { type: 'tool'; id: string; name: string; text: string }
  | { type: 'command'; id: string; text: string; exit: number } | { type: 'file'; id: string; path: string; ok: boolean } | { type: 'over'; id: string; ok: boolean }
  | { type: 'permission'; request: string; ask: string; detail: string; always: boolean } | { type: 'withdrawn'; request: string }
  | { type: 'turn'; ok: boolean; error: string } | { type: 'limits'; windows: Window[] } | { type: 'models'; list: string[] };
export type Choice = 'once' | 'always' | 'no';

export interface Adapter {
  // The first lines to a new process.
  open(): void;
  say(text: string): void;
  // Reads one line from the agent and returns what it means.
  read(line: any): Event[];
  permit(request: string, choice: Choice): void;
  interrupt(): void;
  // After a restart of the server, the log is read again: sent() gets the old lines to the agent, and live is false.
  sent(line: any): void;
  live: boolean;
}
type Send = (value: unknown) => void;
const TOOLS = ['note', 'ask', 'state'];

// npm installs a .cmd file on Windows, and Node cannot start it without a shell.
export function program(name: string): string[] | null {
  const win = process.platform === 'win32';
  for (const dir of (process.env.PATH ?? process.env.Path ?? '').split(path.delimiter)) for (const end of win ? ['.exe', '.cmd'] : ['']) {
    const file = path.join(dir, name + end);
    if (!dir || !existsSync(file)) continue;
    if (end !== '.cmd') return [file];
    const script = readFileSync(file, 'utf8').match(/%(?:~dp0|dp0%)\\([^"]+\.js)"/)?.[1];
    if (script) return [process.execPath, path.join(dir, script)];
  }
  return null;
}
// A server that starts inside an agent session must not hand that session to its own agents.
export const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k, v]) => v !== undefined && !/^(CLAUDECODE|CLAUDE_PID|CLAUDE_EFFORT|AI_AGENT|CLAUDE_CODE_(BRIDGE|CHILD|ENTRYPOINT|EXECPATH|MESSAGING|PLUGIN_DIRS|SESSION|SSE|STARTER)\w*)$/.test(k))) as Record<string, string>;

export function argv(vendor: Vendor, s: Setup): string[] {
  const cmd = program(vendor);
  if (!cmd) throw new Error(`The command “${vendor}” is not installed on this machine.`);
  const allowed = s.locations.filter(r => r.kind === 'Location' && r.list === 'allow').map(r => r.text.replace(/^~/, process.env.HOME ?? process.env.USERPROFILE ?? '~'));
  if (vendor === 'claude') return [...cmd, '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--permission-prompts', 'host', '--permission-prompt-tool', 'stdio',
    '--disallowedTools', 'AskUserQuestion', '--allowedTools', TOOLS.map(t => 'mcp__arbiter__' + t).join(','),
    '--mcp-config', JSON.stringify({ mcpServers: { arbiter: { type: 'http', url: s.url, headers: { Authorization: 'Bearer ${ARBITER_TOKEN}' } } } }), '--append-system-prompt', s.rules,
    ...s.model ? ['--model', s.model] : [], ...s.session ? ['--resume', s.session] : [], ...allowed.length ? ['--add-dir', ...allowed] : []];
  const set = (k: string, v: unknown) => ['-c', `${k}=${JSON.stringify(v)}`];
  return [...cmd, 'app-server', ...set('mcp_servers.arbiter.url', s.url), ...set('mcp_servers.arbiter.bearer_token_env_var', 'ARBITER_TOKEN'), ...TOOLS.flatMap(t => set(`mcp_servers.arbiter.tools.${t}.approval_mode`, 'approve')),
    ...allowed.length ? set('sandbox_workspace_write.writable_roots', allowed) : []];
}
// The same session in the agent's own window.
export const terminal = (vendor: Vendor, session: string) => vendor === 'claude' ? ['claude', '--resume', session] : ['codex', 'resume', session];

const short = (v: unknown, n = 300) => { const t = typeof v === 'string' ? v : JSON.stringify(v ?? ''); return t.length > n ? t.slice(0, n) + '…' : t; };

class Claude implements Adapter {
  send: Send; live = true; ready = false; queue: string[] = []; count = 0;
  tools = new Map<string, { name: string; input: any }>(); requests = new Map<string, any>();
  constructor(send: Send) { this.send = send; }
  open() { this.send({ type: 'control_request', request_id: 'arbiter-open', request: { subtype: 'initialize' } }); }
  say(text: string) { if (!this.ready) this.queue.push(text); else this.send({ type: 'user', message: { role: 'user', content: text }, parent_tool_use_id: null, session_id: '' }); }
  permit(id: string, choice: Choice) {
    const r = this.requests.get(id); if (!r) return;
    this.requests.delete(id);
    this.send({ type: 'control_response', response: { subtype: 'success', request_id: id, response: choice === 'no' ? { behavior: 'deny', message: 'The user refused this. Find another way, or ask.' } : { behavior: 'allow', updatedInput: r.input, ...choice === 'always' && { updatedPermissions: r.permission_suggestions } } } });
  }
  sent(m: any) { if (m.type === 'control_response') this.requests.delete(m.response.request_id); }
  interrupt() { this.send({ type: 'control_request', request_id: `arbiter-stop-${++this.count}`, request: { subtype: 'interrupt' } }); }
  read(m: any): Event[] {
    if (m.type === 'control_response' && m.response?.request_id === 'arbiter-open') {
      if (m.response.subtype !== 'success') return [{ type: 'turn', ok: false, error: short(m.response.error) }];
      this.ready = true; for (const t of this.queue.splice(0)) this.say(t);
    }
    if (m.type === 'system' && m.subtype === 'init') return [{ type: 'session', id: m.session_id }];
    if (m.type === 'rate_limit_event') {
      const w = m.rate_limit_info?.unifiedWindows ?? {}, windows = ([['five_hour', 300], ['seven_day', 10080]] as const).filter(([k]) => w[k]).map(([k, length]) => ({ length, used: Math.round(w[k].utilization * 100), resetAt: w[k].resetsAt * 1000 }));
      return windows.length ? [{ type: 'limits', windows }] : [];
    }
    if (m.type === 'control_cancel_request') { this.requests.delete(m.request_id); return [{ type: 'withdrawn', request: m.request_id }]; }
    if (m.type === 'control_request') {
      const r = m.request;
      if (r?.subtype !== 'can_use_tool') { this.send({ type: 'control_response', response: { subtype: 'error', request_id: m.request_id, error: 'Arbiter does not support this request.' } }); return []; }
      this.requests.set(m.request_id, r);
      const command = typeof r.input?.command === 'string';
      return [{ type: 'permission', request: m.request_id, ask: command ? 'May it run this command?' : r.input?.file_path ? 'May it change this file?' : `May it use ${r.display_name ?? r.tool_name}?`, detail: short(command ? r.input.command : r.input?.file_path ?? r.input, 2000), always: r.permission_suggestions?.length > 0 }];
    }
    // A line with a parent belongs to a sub-agent.
    if (m.parent_tool_use_id) return [];
    if (m.type === 'assistant') return (m.message?.content ?? []).flatMap((c: any): Event[] => {
      if (c.type === 'text' && c.text.trim()) return [{ type: 'text', text: c.text }];
      if (c.type !== 'tool_use' || c.name === 'ToolSearch') return [];
      this.tools.set(c.id, c);
      const { command, file_path, pattern, description, query, url } = c.input ?? {}, name = c.name.replace(/^mcp__(\w+?)__/, '$1 ');
      return [{ type: 'tool', id: c.id, name, text: short(command ?? file_path ?? pattern ?? query ?? url ?? description ?? (name.startsWith('arbiter ') ? c.input?.question ?? c.input?.text ?? c.input?.done : c.input)) }];
    });
    if (m.type === 'user' && Array.isArray(m.message?.content)) return m.message.content.flatMap((c: any): Event[] => {
      const t = c.type === 'tool_result' && this.tools.get(c.tool_use_id); if (!t) return [];
      this.tools.delete(c.tool_use_id);
      const id = c.tool_use_id, ok = !c.is_error, out = typeof c.content === 'string' ? c.content : c.content?.[0]?.text ?? '';
      if (t.input?.command) return [{ type: 'command', id, text: short(t.input.command, 1000), exit: ok ? 0 : +(out.match(/^Exit code (\d+)/)?.[1] ?? 1) }];
      if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(t.name)) return [{ type: 'file', id, path: t.input.file_path ?? t.input.notebook_path, ok }];
      return [{ type: 'over', id, ok }];
    });
    if (m.type === 'result') return [{ type: 'turn', ok: !m.is_error, error: m.is_error ? short(m.errors?.[0] ?? m.result ?? m.subtype) : '' }];
    return [];
  }
}

class Codex implements Adapter {
  send: Send; setup: Setup; live = true; steered = new Map<number, string>(); thread = ''; turn = ''; starting = false; count = 0; queue: string[] = [];
  asked = new Map<number, string>(); requests = new Map<string, any>();
  constructor(send: Send, setup: Setup) { this.send = send; this.setup = setup; }
  sent(m: any) {
    if (!m.method) { this.requests.delete(String(m.id)); return; }
    if (m.id === undefined) return;
    this.asked.set(m.id, m.method); this.count = Math.max(this.count, m.id);
    if (m.method === 'turn/start') this.starting = true;
  }
  call(method: string, params: unknown) { if (!this.live) return; this.asked.set(++this.count, method); this.send({ id: this.count, method, params }); }
  open() { this.call('initialize', { clientInfo: { name: 'arbiter', title: 'Arbiter', version: '0.1.0' }, capabilities: { experimentalApi: false, optOutNotificationMethods: ['item/agentMessage/delta', 'item/commandExecution/outputDelta', 'item/reasoning/textDelta', 'item/reasoning/summaryTextDelta', 'thread/tokenUsage/updated'] } }); }
  say(text: string) {
    if (!this.thread || this.starting) { this.queue.push(text); return; }
    const input = [{ type: 'text', text }];
    if (this.turn) { this.call('turn/steer', { threadId: this.thread, expectedTurnId: this.turn, input }); this.steered.set(this.count, text); }
    else { this.starting = true; this.call('turn/start', { threadId: this.thread, input }); }
  }
  permit(id: string, choice: Choice) {
    const r = this.requests.get(id); if (!r) return;
    this.requests.delete(id);
    const rule = r.params.proposedExecpolicyAmendment;
    this.send({ id: r.id, result: { decision: choice === 'no' ? 'decline' : choice === 'once' ? 'accept' : rule?.length ? { acceptWithExecpolicyAmendment: { execpolicy_amendment: rule } } : 'acceptForSession' } });
  }
  interrupt() { if (this.turn) this.call('turn/interrupt', { threadId: this.thread, turnId: this.turn }); }
  flush() { const all = this.queue.splice(0); if (all.length) this.say(all.join('\n\n')); }
  read(m: any): Event[] {
    if (m.method && m.id !== undefined) {
      const id = String(m.id), p = m.params ?? {}, command = m.method === 'item/commandExecution/requestApproval';
      if (!command && m.method !== 'item/fileChange/requestApproval') { this.send({ id: m.id, error: { code: -32601, message: 'Arbiter does not support this request.' } }); return []; }
      this.requests.set(id, m);
      return [{ type: 'permission', request: id, ask: command ? 'May it run this command?' : 'May it change these files?', detail: short([command ? plainCommand(p) : p.grantRoot, p.reason].filter(Boolean).join('\n'), 2000), always: true }];
    }
    if (m.id !== undefined) {
      const method = this.asked.get(m.id); this.asked.delete(m.id);
      // The turn can end while a message is on its way.
      if (method === 'turn/steer') { const text = this.steered.get(m.id); this.steered.delete(m.id); if (m.error && text) { this.turn = ''; this.say(text); } return []; }
      if (method === 'turn/start' || method?.startsWith('thread/')) { this.starting = false; if (m.error) return [{ type: 'turn', ok: false, error: short(m.error.message) }]; }
      if (method === 'initialize') {
        this.send({ method: 'initialized' });
        this.call('config/read', { cwd: this.setup.folder, includeLayers: false });
        this.call('account/rateLimits/read', undefined); this.call('model/list', {});
      }
      if (method === 'config/read') {
        // Codex can only read in a folder that it does not know. The user's own choice stays.
        const { folder, model, session, rules } = this.setup, own = m.result?.config ?? {}, params = { cwd: folder, developerInstructions: rules, ...model && { model }, ...!own.sandbox_mode && { sandbox: 'workspace-write' }, ...!own.approval_policy && { approvalPolicy: 'on-request' } };
        if (session) this.call('thread/resume', { threadId: session, ...params }); else this.call('thread/start', params);
      }
      if (method?.startsWith('thread/')) { this.thread = m.result.thread.id; this.flush(); return [{ type: 'session', id: this.thread }]; }
      if (method === 'turn/start') { this.turn = m.result.turn.id; this.flush(); }
      if (method === 'account/rateLimits/read') return this.limits(m.result?.rateLimits);
      if (method === 'model/list') return [{ type: 'models', list: (m.result?.data ?? []).filter((x: any) => !x.hidden).map((x: any) => x.id) }];
      return [];
    }
    const p = m.params ?? {}, item = p.item;
    // Codex can run helper threads in the same process.
    if (p.threadId && this.thread && p.threadId !== this.thread) return [];
    if (m.method === 'turn/started') this.turn = p.turn.id;
    if (m.method === 'account/rateLimits/updated') return this.limits(p.rateLimits);
    if (m.method === 'serverRequest/resolved') { const id = String(p.requestId); return this.requests.delete(id) ? [{ type: 'withdrawn', request: id }] : []; }
    if (m.method === 'turn/completed') { this.turn = ''; this.requests.clear(); return [{ type: 'turn', ok: p.turn.status !== 'failed', error: short(p.turn.error?.message ?? '') }]; }
    if (m.method === 'item/started' || m.method === 'item/completed') {
      const over = m.method === 'item/completed';
      if (item.type === 'agentMessage') return over && item.text.trim() ? [{ type: 'text', text: item.text }] : [];
      if (item.type === 'commandExecution') { const text = short(plainCommand(item), 1000); return over ? [{ type: 'command', id: item.id, text, exit: item.exitCode ?? (item.status === 'completed' ? 0 : 1) }] : [{ type: 'tool', id: item.id, name: 'Shell', text: short(text) }]; }
      if (item.type === 'fileChange') return item.changes.map((c: any, i: number): Event => over ? { type: 'file', id: `${item.id}-${i}`, path: c.path, ok: item.status === 'completed' } : { type: 'tool', id: `${item.id}-${i}`, name: 'Edit', text: c.path });
      if (item.type === 'mcpToolCall') { const a = item.arguments ?? {}; return over ? [{ type: 'over', id: item.id, ok: item.status === 'completed' }] : [{ type: 'tool', id: item.id, name: `${item.server} ${item.tool}`, text: short(item.server === 'arbiter' ? a.question ?? a.text ?? a.done : a) }]; }
      if (item.type === 'webSearch' && over) return [{ type: 'tool', id: item.id, name: 'Search', text: short(item.query) }, { type: 'over', id: item.id, ok: true }];
    }
    return [];
  }
  limits(r: any): Event[] {
    const windows = [r?.primary, r?.secondary].filter(w => w?.windowDurationMins && w.resetsAt).map(w => ({ length: w.windowDurationMins, used: Math.round(w.usedPercent), resetAt: w.resetsAt * 1000 }));
    return windows.length ? [{ type: 'limits', windows }] : [];
  }
}
// Codex wraps each command in the shell of the system.
const plainCommand = (x: any): string => x.commandActions?.length ? x.commandActions.map((a: any) => a.command).join('; ') : x.command ?? '';

export const adapter = (vendor: Vendor, send: Send, setup: Setup): Adapter => vendor === 'claude' ? new Claude(send) : new Codex(send, setup);
