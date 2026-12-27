import { expect, test } from 'vitest';
import { handoff } from '../../../core/handoff.ts';
import type { Entry } from '../../../core/ledger.ts';
import { adapter } from '../../../server/agents.ts';
import type { Setup } from '../../../server/agents.ts';

const setup: Setup = { folder: '/code/tide', model: '', session: '', url: '', token: '', rules: 'rules', locations: [] };
function open(vendor: 'claude' | 'codex') { const sent: any[] = [], a = adapter(vendor, v => { sent.push(v); a.sent(v); }, setup); a.open(); return { a, sent }; }

// These lines are from real sessions (Claude Code and Codex 0.179.0, 2026-12-27), without the fields that Arbiter does not read.
const CLAUDE = [
  { type: 'control_response', response: { subtype: 'success', request_id: 'arbiter-open' } },
  { type: 'system', subtype: 'init', session_id: 's-1' },
  { type: 'rate_limit_event', rate_limit_info: { unifiedWindows: { seven_day: { utilization: 0.31, resetsAt: 1798423200 } } } },
  { type: 'control_request', request_id: 'r-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', display_name: 'Bash', input: { command: 'npm test' }, permission_suggestions: [{ type: 'addRules' }] } },
  { type: 'assistant', parent_tool_use_id: null, message: { content: [{ type: 'tool_use', id: 't-1', name: 'Bash', input: { command: 'npm test' } }] } },
  { type: 'user', parent_tool_use_id: null, message: { content: [{ type: 'tool_result', tool_use_id: 't-1', is_error: true, content: 'Exit code 3\nno' }] } },
  { type: 'assistant', parent_tool_use_id: 't-9', message: { content: [{ type: 'text', text: 'A sub-agent speaks' }] } },
  { type: 'assistant', parent_tool_use_id: null, message: { content: [{ type: 'tool_use', id: 't-2', name: 'Write', input: { file_path: '/code/tide/a.js' } }] } },
  { type: 'user', parent_tool_use_id: null, message: { content: [{ type: 'tool_result', tool_use_id: 't-2', content: 'File created' }] } },
  { type: 'assistant', parent_tool_use_id: null, message: { content: [{ type: 'text', text: 'Done.' }] } },
  { type: 'result', subtype: 'success', is_error: false, result: 'Done.' }];
const thread = 'th-1', CODEX = [
  { id: 1, result: {} }, { id: 2, result: { config: { sandbox_mode: null, approval_policy: null } } }, { id: 5, result: { thread: { id: thread } } },
  { id: 3, result: { rateLimits: { primary: { usedPercent: 20, windowDurationMins: 43200, resetsAt: 1800549800 }, secondary: null } } },
  { id: 6, result: { turn: { id: 'tu-1' } } },
  { id: 0, method: 'item/commandExecution/requestApproval', params: { threadId: thread, command: 'pwsh -Command "npm test"', commandActions: [{ command: 'npm test' }], reason: 'May I?', proposedExecpolicyAmendment: ['npm', 'test'] } },
  { method: 'item/started', params: { threadId: thread, item: { type: 'commandExecution', id: 't-1', command: 'pwsh -Command "npm test"', commandActions: [{ command: 'npm test' }] } } },
  { method: 'item/completed', params: { threadId: thread, item: { type: 'commandExecution', id: 't-1', status: 'failed', exitCode: 3, command: '', commandActions: [{ command: 'npm test' }] } } },
  { method: 'item/completed', params: { threadId: 'other', item: { type: 'agentMessage', text: 'A sub-agent speaks' } } },
  { method: 'item/completed', params: { threadId: thread, item: { type: 'fileChange', id: 't-2', status: 'completed', changes: [{ path: '/code/tide/a.js' }] } } },
  { method: 'item/completed', params: { threadId: thread, item: { type: 'agentMessage', text: 'Done.' } } },
  { method: 'turn/completed', params: { threadId: thread, turn: { status: 'completed', error: null } } }];

// Traces: RUN-RECORD
test('Claude and Codex give the same events', () => {
  const seen = ([['claude', CLAUDE], ['codex', CODEX]] as const).map(([v, lines]) => { const { a } = open(v); a.say('Go'); return lines.flatMap(l => a.read(l)).filter(e => !['tool', 'models'].includes(e.type)); });
  const strip = (list: any[]) => list.map(({ type, text, exit, path, ok, used, windows, always }) => ({ type, text, exit, path, ok, used: windows?.[0].used ?? used, always }));
  const want = (used: number) => [{ type: 'session' }, { type: 'limits', used }, { type: 'permission', always: true }, { type: 'command', text: 'npm test', exit: 3 }, { type: 'file', path: '/code/tide/a.js', ok: true }, { type: 'text', text: 'Done.' }, { type: 'turn', ok: true }];
  expect(strip(seen[0])).toEqual(want(31)); expect(strip(seen[1])).toEqual(want(20));
});

// Traces: RUN-QUESTION
test('each permission choice has the form of its own protocol', () => {
  const say = (v: 'claude' | 'codex', choice: 'once' | 'always' | 'no') => { const { a, sent } = open(v); for (const l of (v === 'claude' ? CLAUDE.slice(0, 4) : CODEX.slice(0, 6))) a.read(l); a.permit(v === 'claude' ? 'r-1' : '0', choice); return v === 'claude' ? sent.at(-1).response.response : sent.at(-1).result.decision; };
  expect(say('claude', 'once')).toEqual({ behavior: 'allow', updatedInput: { command: 'npm test' } });
  expect(say('claude', 'always').updatedPermissions).toEqual([{ type: 'addRules' }]);
  expect(say('claude', 'no').behavior).toBe('deny');
  expect([say('codex', 'once'), say('codex', 'always'), say('codex', 'no')]).toEqual(['accept', { acceptWithExecpolicyAmendment: { execpolicy_amendment: ['npm', 'test'] } }, 'decline']);
});
test('a message that Codex gets after the end of a turn starts a new turn', () => {
  const { a, sent } = open('codex'); a.say('Go'); for (const l of CODEX.slice(0, 5)) a.read(l);
  a.say('One more thing');
  const steer = sent.at(-1); expect(steer.method).toBe('turn/steer');
  a.read({ id: steer.id, error: { message: 'no active turn' } });
  expect([sent.at(-1).method, sent.at(-1).params.input[0].text]).toEqual(['turn/start', 'One more thing']);
});
test('Codex keeps the sandbox of the user', () => {
  const { a, sent } = open('codex'); a.read(CODEX[0]); a.read({ id: 2, result: { config: { sandbox_mode: 'danger-full-access', approval_policy: 'never' } } });
  expect(sent.at(-1)).toMatchObject({ method: 'thread/start', params: { cwd: '/code/tide' } });
  expect(sent.at(-1).params).not.toHaveProperty('sandbox');
});

// Traces: RUN-HANDOFF
test('the handoff text holds the whole record', () => {
  const e = (kind: Entry['kind'], text: string, why?: string, exit?: number): Entry => ({ id: text, card: 'c', run: 'r', kind, text, why, exit, at: 0 });
  const entries = [e('you', 'Use meters inside'), e('question', 'Red or blue?'), e('answer', 'Blue', 'Red or blue?'), e('question', 'Big or small?'), e('decision', 'Keep integers', 'No drift'), e('failed', 'Regex parser', 'Nested brackets'), e('state', 'Parser works', 'Write the tests'), e('command', 'npm test', undefined, 1), e('agent', 'I stop here.')];
  const facts = { from: 'claude' as const, card: { title: 'Tide store', spec: 'Seven days offline.' }, entries, changes: ' M a.js', log: '/log', tail: [{ id: '1', run: 'r', at: 0, kind: 'agent' as const, text: 'I stop here.' }, { id: '2', run: 'r', at: 0, kind: 'tool' as const, name: 'Bash', text: 'npm run lint', ok: false }] };
  const text = handoff({ ...facts, clean: false });
  for (const part of ['Seven days offline.', '- Use meters inside', '- Red or blue?\n  Answer: Blue', 'no answer yet\n- Big or small?', '- Keep integers\n  Reason: No drift', '- Regex parser\n  Cause: Nested brackets', 'Next: Write the tests', '`npm test` ended with code 1', ' M a.js', 'Claude stopped without notice', '- Claude: I stop here.', '- Bash: npm run lint (failed)', 'do the rest of the requirement now', 'The record is newer than the requirement']) expect(text).toContain(part);
  expect(handoff({ ...facts, clean: true }).split('I stop here.').length).toBe(2);
});
