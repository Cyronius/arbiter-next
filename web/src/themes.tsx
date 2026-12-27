// The 12 board themes: colors and drawings for any number of lanes (2026-12-25)
import type { ReactNode, SVGProps } from 'react';
import type { Kind } from '../../core/model.ts';

export interface Look { bg: string; ink: string }
// What a theme knows about a lane. p goes from 0 (first lane) to 1 (last lane), and nth counts the lanes of the same kind.
export interface LaneLook { i: number; n: number; p: number; kind: Kind; nth: number; colors: number[] }
export interface Theme {
  id: string; name: string; mode: 'dark' | 'light'; group?: string; still?: boolean; say: string; pal: string[]; v: Record<string, string>;
  lane: (c: LaneLook) => Look; card: (c: LaneLook, color: string) => Look;
  art?: (c: LaneLook, color: string, i: number) => ReactNode; head?: (c: LaneLook) => ReactNode; foot?: (c: LaneLook) => ReactNode; scene?: () => ReactNode;
}
const SLICE = 'xMidYMax slice';

const hx = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = hx(a), y = hx(b); return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join(''); };
const lum = (c: string) => hx(c).reduce((s, v, i) => { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const ink = (bg: string, ...o: string[]) => o.reduce((a, b) => contrast(b, bg) > contrast(a, bg) ? b : a);
const pair = (bg: string, light: string, dark: string): Look => {
  for (let i = 0; i < 30 && contrast(ink(bg, light, dark), bg) < 4.8; i++) bg = mix(bg, ink(bg, light, dark) === light ? '#000000' : '#ffffff', .05);
  return { bg, ink: ink(bg, light, dark) };
};
const at = (stops: string[], p: number) => { const x = p * (stops.length - 1), i = Math.min(Math.floor(x), stops.length - 2); return mix(stops[i], stops[i + 1], x - i); };
const rng = (s: number) => () => (s = s * 16807 % 2147483647) / 2147483647;
// The inner text comes only from the code in this file, never from data.
const svg = (viewBox: string, inner: string, className = '', more: SVGProps<SVGSVGElement> = {}) => <svg viewBox={viewBox} aria-hidden="true" className={className} {...more} dangerouslySetInnerHTML={{ __html: inner }} />;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const MARKS = ['M8 1v10H2zM9 4v7h5zM1 12h14l-2 3H3z', 'M5 4h6l1 9H4zM6 1h4v2H6zM3 14h10v2H3z', 'M8 0c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 2 2 0-3-1-5 1-8z', 'M1 4c3-2 5-1 7 3 2-4 4-5 7-3-3 0-5 3-7 9-2-6-4-9-7-9z',
  'M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z', 'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z', 'M10 1a7 7 0 1 0 5 10A6 6 0 0 1 10 1z', 'M8 1l7 7-7 7-7-7z'];
export const mark = (i: number) => svg('0 0 16 16', `<path d="${MARKS[i % 8]}"/>`, 'mark', { width: 15, height: 15, fill: 'currentColor' });

const SKY = ['#1C1A48', '#38296F', '#643784', '#963F7C', '#D9656F', '#F6975B', '#FFD27A'];
const dawn = (p: number) => pair(at(SKY, p), '#FFF4FB', '#2B0A12');

const PATCH: ((x: number, y: number, s: number) => string)[] = [(x, y, s) => `M${x} ${y}h${s}L${x} ${y + s}z`, (x, y, s) => `M${x + s / 2} ${y + 2}l${s / 2 - 2} ${s / 2 - 2}-${s / 2 - 2} ${s / 2 - 2}-${s / 2 - 2}-${s / 2 - 2}z`, (x, y, s) => `M${x} ${y}h${s / 2}v${s}h${s / 2}v-${s / 2}h-${s}z`, (x, y, s) => `M${x} ${y + s}l${s / 2}-${s} ${s / 2} ${s}z`];
const CLOTH = [['#D8352A', '#F3B61F'], ['#2743A6', '#8CC5E8'], ['#5B1E5E', '#F08DB6'], ['#0C6B53', '#F6D8A8'], ['#B5480F', '#FFE1B8'], ['#27506B', '#F4C9C1'], ['#3A3A7C', '#C9D86A'], ['#7A1F3D', '#9ED3C2']];
const patch = (i: number, x: number, y: number, s: number) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${CLOTH[i % 8][0]}"/><path d="${PATCH[i % 4](x, y, s)}" fill="${CLOTH[i % 8][1]}"/>`;

const GLASS = ['#3F86E8', '#F0A92B', '#F0606C', '#35B07A', '#9A7BEA', '#2FA9B5', '#E27BB8', '#C9C15A'];

const moon = (f: number) => {
  const r = 25, rx = Math.abs(1 - 2 * f) * r;
  const lit = f > .01 ? `<path d="M30 ${30 - r}A${r} ${r} 0 0 1 30 ${30 + r}A${rx.toFixed(1)} ${r} 0 0 ${f > .5 ? 1 : 0} 30 ${30 - r}z" fill="#D9D2B4"/>` : '';
  return svg('0 0 60 60', `<circle cx="30" cy="30" r="${r}" fill="#262D47" stroke="#3E4767" stroke-width="1.5"/>${lit}`, 'moon', { width: 56, height: 56 });
};

const PX: Record<string, string> = { R: '#D8402F', W: '#FFFFFF', B: '#2C6FC9', D: '#6B3A1E', O: '#8A5A2B', G: '#B9BFCB', T: '#1F7A3D', L: '#FF7A1A', K: '#4A4458', Y: '#FFD23F', F: '#E8396B', P: '#5A3A22' };
const PLACE: Record<string, [string, string, string[]]> = {
  idea: ['#7CCB5A', '#4F9A3C', ['...WWW......', '.WWWWWWWW...', 'WWWWWWWWWWWW', '', '', '', '', '']],
  queue: ['#7CCB5A', '#4F9A3C', ['....RR....', '...RRRR...', '..RRRRRR..', '.RRRRRRRR.', '..WWWWWW..', '..WBWWDW..', '..WWWWDW..']],
  work: ['#D9B26A', '#B78A45', ['OOOOOOOO..', 'O...O.....', 'O..GGGGGG.', 'O..GBGGBG.', 'O..GGGGGG.', 'O..GBGGBG.', 'O..GGGGGG.']],
  check: ['#4FA34A', '#357A35', ['..T.....T...', '.TTT...TTT..', 'TTTTT.TTTTT.', '.TTT...TTT..', 'TTTTT.TTTTT.', '..P.....P...']],
  check2: ['#6A6076', '#4A4458', ['.....LL.....', '....LLLL....', '...KKLLKK...', '..KKKKLKKK..', '.KKKKKLLKKK.', 'KKKKKKKLKKKK']],
  user: ['#8E95A8', '#6A7086', ['K.K....K.K', 'KKK.KK.KKK', 'KKKKKKKKKK', 'KWKKYYKKWK', 'KKKYYYYKKK', 'KKKYYYYKKK']],
  done: ['#7CCB5A', '#4F9A3C', ['..FFFF..', '..FFFFFF', '..FFFF..', '..P.....', '..P..YY.', '..P.YYYY', '..P.DDDD']]
};
const place = (c: LaneLook) => {
  const [top, sub, rows] = PLACE[c.kind === 'check' && c.nth % 2 ? 'check2' : c.kind], w = Math.max(...rows.map(r => r.length)), x0 = 24 - Math.floor(w / 2);
  let o = `<path d="M0 11h48v6H0z" fill="${top}"/><path d="M0 15h48v2H0z${range(16).map(i => `M${i * 3} 14h1v1h-1z`).join('')}" fill="${sub}"/><path d="${range(10).map(i => `M${i * 5 + 1} 12h2v1h-2z`).join('')}" fill="#FFF2B8"/>`;
  rows.forEach((r, j) => [...r].forEach((ch, q) => { if (PX[ch]) o += `<path d="M${x0 + q} ${11 - rows.length + j}h1.02v1.02h-1.02z" fill="${PX[ch]}"/>`; }));
  return svg('0 0 48 17', o, 'foot', { preserveAspectRatio: SLICE, shapeRendering: 'crispEdges' });
};

const ridges = () => {
  const r = rng(77); let o = '';
  for (let k = 0; k < 5; k++) {
    const y = (x: number) => 130 + k * 62 - (44 - k * 4) * (Math.sin(x / (210 + k * 37) + k * 1.9) + .45 * Math.sin(x / (83 + k * 9) + k)), col = mix('#B3C0B9', '#6F897C', k / 4);
    o += `<path fill="${col}" d="M0 460${range(101).map(i => `L${i * 20} ${y(i * 20).toFixed(0)}`).join('')}L2000 460z"/>`;
    if (k > 1) o += `<path fill="${col}" d="${range(24).map(() => { const x = r() * 2000, w = 7 + k * 2, h = 26 + k * 9; return `M${x.toFixed(0)} ${(y(x) + 8).toFixed(0)}l${-w} 0 ${w} ${-h} ${w} ${h}z`; }).join('')}"/>`;
  }
  return svg('0 0 2000 460', o, 'scene', { preserveAspectRatio: SLICE });
};
const coals = () => {
  const r = rng(5);
  return svg('0 0 2000 70', range(46).map(i => { const x = i * 45 - 20; return `<path fill="${mix('#1A110D', '#8C3A16', Math.max(0, 1 - Math.abs(x - 1000) / 860) * (.35 + .65 * r()))}" d="M${x} 72l${(8 + 10 * r()).toFixed(0)}-${(24 + 28 * r()).toFixed(0)} ${(28 + 18 * r()).toFixed(0)}-${(2 + 10 * r()).toFixed(0)} ${(18 + 14 * r()).toFixed(0)} ${(22 + 16 * r()).toFixed(0)}v40z"/>`; }).join(''), 'scene', { preserveAspectRatio: SLICE });
};
const hills = () => {
  const r = rng(9), stars = range(90).map(() => `<circle cx="${(r() * 2000).toFixed(0)}" cy="${(r() * 300).toFixed(0)}" r="${r() > .7 ? 1.7 : 1}"/>`).join('');
  return svg('0 0 2000 460', `<g fill="#8089AB">${stars}</g><path fill="#101425" d="M0 380q240-70 520-20t580-30 460 20 440-30v140H0z"/><path fill="#0C101E" d="M0 424q330-50 720-10t700-14 580-6v66H0z"/>`, 'scene', { preserveAspectRatio: SLICE });
};
const lattice = (c: LaneLook) => {
  const r = rng(31 + c.i * 7), hues = ['#2F62B8', '#2A8FA0', '#5A4BB5', '#3873C9'], lit = .2 + .8 * c.p; let o = '';
  for (let y = -1; y < 22; y++) for (let x = 0; x < 6; x++) o += `<path d="M${x * 48 + (y % 2 ? 24 : 0)} ${y * 46}l24 46-24 46-24-46z" fill="${mix('#10131F', hues[Math.floor(r() * 4)], .18 + lit * (.4 + .35 * r()))}"/>`;
  return svg('0 0 240 960', `<g stroke="#0B0C12" stroke-width="4">${o}</g>`, 'lattice', { preserveAspectRatio: SLICE });
};
const facets = (pc: string) => svg('0 0 30 120', `<g stroke="#0B0C12" stroke-width="3">${['M0 0h30L0 40z', 'M30 0v60L0 40z', 'M0 40l30 20L0 84z', 'M30 60v60H0V84z'].map((d, k) => `<path d="${d}" fill="${mix(pc, k % 2 ? '#FFFFFF' : '#10131F', .12 + .09 * k)}"/>`).join('')}</g>`, 'facets', { preserveAspectRatio: 'none' });

const flat = (bg: string, i: string) => (): Look => ({ bg, ink: i });
const EMBER = { idea: '#271D18', queue: '#2B1F18', work: '#3D2417', check: '#35221A', user: '#33221A', done: '#2D2826' };

// v: top bar, page, panel, accent and "needs you" colors, each with its text color
const T: Theme[] = [
  { id: 'daybreak', name: 'Daybreak', mode: 'dark', say: 'Work moves from night to morning.', pal: ['#FF8A5C', '#FFD27A', '#F27FA5', '#8FD0B5', '#9DB8FF', '#E6A6FF', '#7FE0E6', '#F6F09A'],
    v: { top: '#1C1A48', topInk: '#F1EEFF', bg: '#1C1A48', ink: '#F1EEFF', panel: '#FFF8E6', panelInk: '#3C1503', accent: '#3C1503', accentInk: '#FFF8E6', need: '#FFF8E6', needInk: '#3C1503', ask: '#A32A12' },
    lane: c => dawn(c.p), card: c => { const l = dawn(c.p).bg; return pair(mix(l, '#FFFFFF', lum(l) < .1 ? .13 : .45), '#FFF4FB', '#2B0A12'); },
    foot: c => c.i === c.n - 1 ? svg('0 0 10 10', '<circle cx="5" cy="5" r="5" fill="#FFF3CF"/>', 'sun') : null },
  { id: 'night-line', name: 'Night Line', mode: 'dark', group: 'project', say: 'Each project is a line, and cards ride it to the right.', pal: ['#F0433A', '#3F7BFF', '#FFB000', '#1FB36B', '#B57BFF', '#28B9D6', '#FF7BB5', '#C3CE3A'],
    v: { top: '#0E1D3F', topInk: '#FFFFFF', bg: '#0E1D3F', ink: '#FFFFFF', panel: '#F4F7FF', panelInk: '#0E1D3F', accent: '#0E1D3F', accentInk: '#FFFFFF', need: '#FFD84A', needInk: '#0E1D3F', ask: '#0E1D3F' },
    lane: flat('#0E1D3F', '#FFFFFF'), card: (c, pc) => c.kind === 'done' ? pair(pc, '#FFFFFF', '#081127') : c.kind === 'idea' ? { bg: '#0E1D3F', ink: '#FFFFFF' } : { bg: '#F4F7FF', ink: '#0E1D3F' } },
  { id: 'quilt', name: 'Quilt', mode: 'dark', say: 'Finished work is sewn into a real quilt.', pal: CLOTH.map(c => c[0]),
    v: { top: '#1D5A66', topInk: '#EAF6F6', bg: '#1D5A66', ink: '#EAF6F6', panel: '#F7F3EA', panelInk: '#1C2B33', accent: '#1D5A66', accentInk: '#FFFFFF', need: '#FFE39A', needInk: '#1C2B33', ask: '#A81F16' },
    lane: flat('#1D5A66', '#EAF6F6'), card: flat('#F7F3EA', '#1C2B33'),
    art: (c, pc, i) => svg('0 0 170 34', range(5).map(k => patch(i, k * 34, 0, 34)).join(''), 'strip', { preserveAspectRatio: 'none' }),
    foot: c => {
      if (c.kind !== 'done') return null;
      const sewn = c.colors.slice(0, 40), n = Math.max(12, Math.ceil(sewn.length / 4) * 4);
      return svg(`0 0 168 ${n / 4 * 42}`, range(n).map(k => k < sewn.length ? patch(sewn[k], k % 4 * 42, (k >> 2) * 42, 42) : `<rect x="${k % 4 * 42 + 3}" y="${(k >> 2) * 42 + 3}" width="36" height="36" fill="none" stroke="#EAF6F6" stroke-opacity=".5" stroke-dasharray="4 4"/>`).join(''), 'quilt');
    } },
  { id: 'stained-glass', name: 'Stained Glass', mode: 'dark', say: 'Dark glass fills with light as work moves right.', pal: GLASS,
    v: { top: '#0B0C12', topInk: '#F5F2E8', bg: '#0B0C12', ink: '#F5F2E8', panel: '#171B2C', panelInk: '#F5F2E8', accent: '#FFE08A', accentInk: '#12131C', need: '#FFF3C4', needInk: '#12131C', ask: '#8E1526' },
    lane: c => c.kind === 'user' ? { bg: '#FFE08A', ink: '#12131C' } : pair(mix('#171B2C', '#4A5FA8', .2 + .7 * c.p), '#FFFFFF', '#12131C'), card: (c, pc) => pair(mix('#131624', pc, .2 + .76 * c.p), '#FFFFFF', '#12131C'),
    head: lattice, art: (c, pc) => facets(pc) },
  { id: 'moonrise', name: 'Moonrise', mode: 'dark', say: 'The moon fills as work moves right. For tired eyes.', pal: ['#8FA8E0', '#D9C48A', '#D99A8F', '#8FC4AE', '#B79FDB', '#86BFD0', '#D79FC0', '#B8C48A'],
    v: { top: '#151A2D', topInk: '#C3C9DC', bg: '#151A2D', ink: '#C3C9DC', panel: '#1D2338', panelInk: '#CBD1E2', accent: '#D9D2B4', accentInk: '#151A2D', need: '#3B3A41', needInk: '#DDD5B6', ask: '#EFE6C4' },
    lane: flat('#151A2D', '#C3C9DC'), card: flat('#20273E', '#B9C0D6'), head: c => moon(c.p), scene: hills },
  { id: 'ember', name: 'Ember', mode: 'dark', say: 'A low fire. Only what needs you glows. For tired eyes.', pal: ['#E0A070', '#D9B66A', '#D98468', '#B9AA78', '#C99A8A', '#A9A08A', '#D49A9A', '#C4B090'],
    v: { top: '#1A1310', topInk: '#D9B795', bg: '#1A1310', ink: '#D9B795', panel: '#251A15', panelInk: '#E0BF9E', accent: '#F0A063', accentInk: '#1A1310', need: '#7A3417', needInk: '#FFE3C4', ask: '#FFE3C4' },
    lane: flat('#1A1310', '#D9B795'), card: c => ({ bg: EMBER[c.kind], ink: c.kind === 'done' ? '#B9AC9F' : '#DDBB9A' }), scene: coals },
  { id: 'gatework', name: 'Gatework', mode: 'light', say: 'Lanes are canal locks. A gate lifts when the next lane has room.', pal: ['#B0452D', '#0E6F78', '#8A5A00', '#3E6B2E', '#6A4A9C', '#2A5FA8', '#A3386B', '#5A5A2E'],
    v: { top: '#F7A58B', topInk: '#4A1509', bg: '#F7A58B', ink: '#4A1509', panel: '#FFF4EC', panelInk: '#4A1509', accent: '#4A1509', accentInk: '#FFF4EC', need: '#FFD85E', needInk: '#4A1509', ask: '#7C1A06' },
    lane: flat('#F7A58B', '#4A1509'), card: flat('#FFF4EC', '#4A1509') },
  { id: 'the-pass', name: 'The Pass', mode: 'light', say: 'Kitchen tickets on a rail. Paper color is the project.', pal: ['#FFFFFF', '#FBE98B', '#F6C1C6', '#BFE3D0', '#CFDCF5', '#F6D3A8', '#E2D3F2', '#DCE6A6'],
    v: { top: '#C9D1D4', topInk: '#15191B', bg: '#C9D1D4', ink: '#15191B', panel: '#FFFFFF', panelInk: '#15191B', accent: '#B3121B', accentInk: '#FFFFFF', need: '#FFFFFF', needInk: '#15191B', ask: '#FFFFFF', askBg: '#B3121B' },
    lane: c => c.kind === 'user' ? { bg: '#B3121B', ink: '#FFFFFF' } : { bg: '#4E5A60', ink: '#FFFFFF' }, card: (c, pc) => ({ bg: pc, ink: '#15191B' }) },
  { id: 'quiet', name: 'Quiet', mode: 'light', say: 'The classic board, made with care.', pal: ['#C4472F', '#2F6DB5', '#A8690F', '#4F7331', '#7A4FB0', '#0F7C86', '#B03A74', '#66702A'],
    v: { top: '#FFFFFF', topInk: '#1A211E', bg: '#FFFFFF', ink: '#1A211E', panel: '#FFFFFF', panelInk: '#1A211E', accent: '#0E6B4C', accentInk: '#FFFFFF', need: '#FFFFFF', needInk: '#1A211E', ask: '#1A211E', askBg: '#FFE08A' },
    lane: flat('#F1F4F2', '#1A211E'), card: flat('#FFFFFF', '#1A211E') },
  { id: 'overworld', name: 'Overworld', mode: 'light', say: 'A game map with your castle gate before the end.', pal: ['#2C6FC9', '#B36A00', '#C9341C', '#1F7A3D', '#7A3FB5', '#0E7C86', '#C02A62', '#6B3A1E'],
    v: { top: '#8FD3F7', topInk: '#14213D', bg: '#8FD3F7', ink: '#14213D', panel: '#FFFFFF', panelInk: '#14213D', accent: '#B3261E', accentInk: '#FFFFFF', need: '#FFD23F', needInk: '#14213D', ask: '#7E150E' },
    lane: c => c.kind === 'user' ? { bg: '#B3261E', ink: '#FFFFFF' } : { bg: '#14213D', ink: '#FFFFFF' }, card: flat('#FFFFFF', '#14213D'), foot: place },
  { id: 'fog', name: 'Fog', mode: 'light', say: 'Work gets clearer as it comes near. For tired eyes.', pal: ['#2F5F7A', '#7A5A1E', '#8A3F2B', '#3F6638', '#5F4A80', '#23666A', '#7F3A5C', '#55602A'],
    v: { top: '#B7C3BD', topInk: '#23312A', bg: '#B7C3BD', ink: '#23312A', panel: '#DDE4DD', panelInk: '#1F2C26', accent: '#2F4A3E', accentInk: '#EDF1EB', need: '#E6C3AC', needInk: '#331A0D', ask: '#331A0D' },
    lane: flat('#B7C3BD', '#23312A'), card: c => ({ bg: mix('#BFCAC4', '#E2E8E1', c.p), ink: mix('#3E4D46', '#1C2922', c.p) }), scene: ridges },
  { id: 'e-paper', name: 'E-Paper', mode: 'light', still: true, say: 'Gray ink, no color and no motion. For tired eyes.', pal: ['#2A2A28'],
    v: { top: '#D3D2CB', topInk: '#2A2A28', bg: '#D3D2CB', ink: '#2A2A28', panel: '#DDDCD5', panelInk: '#2A2A28', accent: '#2A2A28', accentInk: '#DDDCD5', need: '#2A2A28', needInk: '#D3D2CB', ask: '#DDDCD5' },
    lane: flat('#D3D2CB', '#2A2A28'), card: flat('#D3D2CB', '#2A2A28'),
    head: c => { const r = +(3 * c.p ** .7).toFixed(2); return <svg className="dots" width="100%" height="24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<defs><pattern id="dots${c.i}" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M${3 - r} ${3 - r}h${2 * r}v${2 * r}h${-2 * r}z" fill="#2A2A28"/></pattern></defs><rect width="100%" height="24" fill="url(#dots${c.i})"/>` }} />; } }
];
export const colorOf = (theme: Theme, i: number) => theme.pal[i % theme.pal.length];

export const themeOf = (id: string) => T.find(t => t.id === id) || T[0];
export { T as themes };
