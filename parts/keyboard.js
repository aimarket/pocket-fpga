// A keyboard on PS/2: each key's number as it goes down, F0 and its number as it comes up, eleven bits a byte on the keyboard's own clock. The
// design only listens: what it would tell the keyboard (its lights, its repeat) is not heard.
/** Its keys as drawn, row by row: [what is on it, its number (E0 before it when over 255), how wide]. */
export const KEYS = ['1:16 2:1E 3:26 4:25 5:2E 6:36 7:3D 8:3E 9:46 0:45', 'Q:15 W:1D E:24 R:2D T:2C Y:35 U:3C I:43 O:44 P:4D', 'A:1C S:1B D:23 F:2B G:34 H:33 J:3B K:42 L:4B', '⇧:12:1.5 Z:1A X:22 C:21 V:2A B:32 N:31 M:3A ⌫:66:1.5', 'Esc:76:1.3 ←:E06B ↑:E075 ↓:E072 →:E074 space:29:2.6 ⏎:5A:1.5']
  .map(r => r.split(' ').map(k => { const [t, c, w = 1] = k.split(':'); return [t, parseInt(c, 16), +w]; }));
export const sent = (code, down) => [...(code > 255 ? [0xE0] : []), ...(down ? [] : [0xF0]), code & 255];
const BIT = 80e-6, bits = b => { const l = [0, 1, 2, 3, 4, 5, 6, 7].map(i => b >> i & 1); return [0, ...l, 1 ^ l.reduce((a, x) => a ^ x), 1]; };
const keyboard = {
  name: 'Keyboard', group: 'Inputs', rows: 4, wide: 1, legs: { CLK: ['L', 1], DATA: ['L', 2] }, dir: 'in', panel: 'keys', hint: 'PS/2: tap it for its keys', pull: () => true,
  icon: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.5M10 10h.5M14 10h.5M18 10h.5M8 14h8"/>',
  bus({ one }) { one('CLK', /^(ps2|kb|kbd|key)_?c(lk)?$/i, 'in'); one('DATA', /^(ps2|kb|kbd|key)_?d(ata?)?$/i, 'in'); },
  drive(p, s, w) { if (w.idle) { w.set('CLK', 1); w.set('DATA', 1); } },
  steps: bytes => bytes.flatMap((b, i) => bits(b).flatMap((v, n) => { const t = i * 1.2e-3 + n * BIT; return [[t, 'DATA', v], [t + BIT / 4, 'CLK', 0], [t + BIT * 3 / 4, 'CLK', 1]]; })),
  deck: () => [['m', 'Keys', 'keyboard']],
  svg: (p, { y, gnd, pwr, body }) => [pwr(y) + gnd(y + 66), `${body('#3a3f44', 8)}${[0, 1, 2, 3].map(r => Array.from({ length: r === 3 ? 1 : 9 - r % 2 }, (_, i) => `<rect x="${r === 3 ? 158 : 122 + r % 2 * 8 + i * 16.4}" y="${y - 5 + r * 19}" width="${r === 3 ? 74 : 13}" height="15" rx="2.5" fill="#e9ecee"/>`).join('')).join('')}`],
};
export default keyboard;
/** A board's own socket for one. */
export const keyboardport = { ...keyboard, hidden: true };
