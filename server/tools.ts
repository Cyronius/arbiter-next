// The three tools that each agent gets, as an MCP server over HTTP (2026-12-27)
const text = (description: string) => ({ type: 'string', description });
export const TOOLS = [
  { name: 'note', description: 'Save one thing that the next agent on this card must know. Call it at the moment you decide, or at the moment an approach fails.', inputSchema: { type: 'object', required: ['kind', 'text'], properties: {
    kind: { type: 'string', enum: ['decision', 'failed', 'fact'], description: 'decision: a choice you made. failed: an approach that did not work. fact: something you found that is hard to see in the files.' },
    text: text('One or two sentences, with exact names.'), why: text('The reason for the decision, or the cause of the failure.') } } },
  { name: 'ask', description: 'Ask the user a question that only the user can answer. It goes to the inbox of the user. This tool returns immediately: end your turn after it, and the answer comes as the next message.', inputSchema: { type: 'object', required: ['question'], properties: {
    question: text('One short question that is clear without other text.'), options: { type: 'array', items: { type: 'string' }, maxItems: 4, description: 'Short answers to choose from, best one first. The user can also type an answer.' } } } },
  { name: 'state', description: 'Say what is done and what is next. Call it when you complete a step, and before you end your turn.', inputSchema: { type: 'object', required: ['done', 'next'], properties: { done: text('What works now, and how you checked it.'), next: text('The next step, or “Nothing” when the card is complete.') } } }
];
export type Call = (name: string, args: Record<string, any>) => string;

export function mcp({ id, method, params }: { id?: number | string; method: string; params?: any }, call: Call) {
  const reply = (result: unknown) => ({ jsonrpc: '2.0', id, result });
  if (id === undefined) return null;
  if (method === 'initialize') return reply({ protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'arbiter', version: '0.1.0' } });
  if (method === 'ping') return reply({});
  if (method === 'tools/list') return reply({ tools: TOOLS });
  if (method === 'tools/call') {
    try { return reply({ content: [{ type: 'text', text: call(params.name, params.arguments ?? {}) }] }); }
    catch (e) { return reply({ content: [{ type: 'text', text: (e as Error).message }], isError: true }); }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Unknown method' } };
}
