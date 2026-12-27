// Builds the text that one agent gets from the record of another, without a model (2026-12-27)
import type { Entry } from './ledger.ts';
import type { Card, Vendor } from './model.ts';
import { VENDORS } from './model.ts';

export interface FeedItem { id: string; run: string; at: number; kind: 'you' | 'arbiter' | 'agent' | 'tool' | 'end'; name?: string; text: string; ok?: boolean }
// Items with the same id are one step: the start, and later its result.
export function merge(items: FeedItem[]): FeedItem[] {
  const map = new Map<string, FeedItem>();
  for (const i of items) { const old = map.get(i.id); map.set(i.id, old ? { ...old, ...i, name: i.name ?? old.name, text: i.text || old.text } : i); }
  return [...map.values()];
}
export interface HandoffFacts { from: Vendor; card: Pick<Card, 'title' | 'spec'>; entries: Entry[]; tail: FeedItem[]; changes: string; log: string; clean: boolean }

const list = (title: string, lines: string[]) => lines.length ? `## ${title}\n${lines.map(l => `- ${l.trim().replace(/\n/g, '\n  ')}`).join('\n')}\n\n` : '';
const cut = (t: string, n: number) => t.length > n ? t.slice(0, n) + '…' : t;
const unique = (x: string[]) => [...new Set(x)];

export function handoff({ from, card, entries, tail, changes, log, clean }: HandoffFacts) {
  const of = (...kinds: Entry['kind'][]) => entries.filter(e => kinds.includes(e.kind)), why = (e: Entry, word: string) => e.text + (e.why ? `\n${word}: ${e.why}` : '');
  const answers = of('answer'), open = of('question').filter(q => !answers.some(a => a.why === q.text)), state = of('state').at(-1), said = of('agent').at(-1);
  // The last message has its own part in the text.
  const steps = clean ? tail.filter(t => t.kind !== 'agent' || t.text !== said?.text) : tail;
  const wrong = unique(of('command').filter(e => e.exit).map(e => `\`${cut(e.text, 200)}\` ended with code ${e.exit}`)).slice(-8);
  return `You take over this card from ${VENDORS[from]}. This is the record of the work until now. The files are in the state that ${VENDORS[from]} left. The record is newer than the requirement, so follow the record where they do not agree.\n\n`
    + `# ${card.title}\n${card.spec || 'No requirement is written.'}\n\n`
    + list('What the user said, oldest first', of('you').map(e => e.text))
    + list('Questions that the user already answered. Do not ask them again', answers.map(a => `${a.why}\nAnswer: ${a.text}`))
    + list('Questions with no answer yet', open.map(q => q.text))
    + list('Decisions. Keep them, unless the user changes them', of('decision').map(e => why(e, 'Reason')))
    + list('Approaches that failed. Do not try them again, also when the requirement names them, unless you know that the cause is gone', of('failed').map(e => why(e, 'Cause')))
    + list('Facts', of('fact').map(e => why(e, 'Note')))
    + (state ? `## Last known state\nDone: ${state.text}\nNext: ${state.why}\n\n` : '')
    + list('Changed files', unique(of('file').map(e => e.text)))
    + (changes ? `## Git status now\n${cut(changes, 3000)}\n\n` : '')
    + list('Commands that failed', wrong)
    + (clean && said ? `## Last message from ${VENDORS[from]}\n${cut(said.text, 3000)}\n\n` : '')
    + (steps.length ? `## After the last note\n${clean ? 'These steps have no note.' : `${VENDORS[from]} stopped without notice, so this work has no note.`} Look at the files, then save the missing decisions and failed approaches with the note tool before you go on.\n${steps.slice(-40).map(t => `- ${t.kind === 'tool' ? `${t.name}: ${cut(t.text, 300)}${t.ok === false ? ' (failed)' : ''}` : `${t.kind === 'you' ? 'User' : VENDORS[from]}: ${cut(t.text, 1200)}`}`).join('\n')}\n\n` : '')
    + `The full log of the earlier session is at ${log}. Read it only if something is missing here.\n\nCheck the state of the files first. Then do the rest of the requirement now. The user gave you this card so that the work goes on, so a note above that waits for the user to say “go” is out of date. Wait only for a question that has no answer.`;
}
