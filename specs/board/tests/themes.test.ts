import { expect, test } from 'vitest';
import '../../../web/themes.js';
const T = (globalThis as any).ArbThemes;
const KINDS = ['idea', 'queue', 'work', 'check', 'user', 'done'];

// Traces: BOARD-THEME-CONTRAST
test.each(T.list.map((t: any) => [t.name, t]))('%s keeps text at 4.5:1 for 3 to 10 lanes', (_n, t: any) => {
  const bad: string[] = [], check = (what: string, a: string, b: string) => { const r = T.contrast(a, b); if (r < 4.5) bad.push(`${what} ${a} on ${b} ${r.toFixed(2)}`); };
  const v = t.v;
  check('top', v.topInk, v.top); check('page', v.ink, v.bg); check('panel', v.panelInk, v.panel); check('accent', v.accentInk, v.accent); check('need', v.needInk, v.need); check('ask', v.ask, v.askBg ?? v.need);
  for (let n = 3; n <= 10; n++) for (let i = 0; i < n; i++) for (const kind of KINDS) {
    const c = { i, n, p: i / (n - 1), kind, nth: 0, colors: [0] }, l = t.lane(c);
    check(`lane ${i}/${n} ${kind}`, l.ink, l.bg);
    for (let k = 0; k < 8; k++) { const x = t.card(c, T.color(t, k)); check(`card ${i}/${n} ${kind} ${k}`, x.ink, x.bg); }
  }
  expect([...new Set(bad)]).toEqual([]);
});
