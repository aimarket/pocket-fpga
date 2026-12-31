import { legs } from './kit.js';
const R = ['R1', 'R2', 'R3', 'R4'], C = ['C1', 'C2', 'C3', 'C4'], KEYS = '123A456B789C*0#D'.split('');
const box = (y, i) => [118 + (i % 4) * 39.5, y + (i >> 2) * 46, 35, 40];
export default {
  name: 'Keypad', group: 'Inputs', rows: 9, wide: 1, legs: { ...legs('L', R, 1), ...legs('R', C, 1) }, dir: { R1: 'in', R2: 'in', R3: 'in', R4: 'in', C1: 'out', C2: 'out', C3: 'out', C4: 'out' },
  icon: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9.3 4v16M14.6 4v16M4 9.3h16M4 14.6h16"/>',
  bus({ bus }) { bus(/row/i, R, 'in', false); bus(/col/i, C, 'out', false); },
  circuit: () => 'keypad', ctl: (p, s) => s | (p.high ? 65536 : 0), pull: p => !p.high,
  at(x, y) { for (let i = 0; i < 16; i++) { const [a, b, w, h] = box(-4, i); if (x >= a - 2 && x <= a + w + 2 && y >= b - 3 && y <= b + h + 3) return i; } return -1; },
  press: (s, down, i) => (down ? s | 1 << i : s & ~(1 << i)),
  svg: (p, { y, body }, st) => ['', `${body('#22262a', 10)}${KEYS.map((k, i) => { const [a, b, w, hh] = box(y - 4, i), on = st >> i & 1; return `<rect x="${a}" y="${b}" width="${w}" height="${hh}" rx="6" fill="${on ? '#ffc400' : i % 4 === 3 || i > 11 && i !== 13 ? '#c23b32' : '#3f7fd0'}"/><text x="${a + w / 2}" y="${b + 27}" font-size="20" text-anchor="middle" fill="${on ? '#0f151b' : '#fff'}">${k}</text>`; }).join('')}`],
};
