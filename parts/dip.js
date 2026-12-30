import { N8, RP, legs } from './kit.js';
export default {
  name: 'DIP switch', group: 'Inputs', rows: 8, wide: 1, legs: legs('L', N8), dir: 'in', low: ['On is 1', 'On is 0'], stays: true,
  icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9v3M11 12v3M15 9v3M18 12v3"/>',
  bus: ({ bus, legs: l }) => bus(/^(sw|dip|in|data|val)/i, l, 'in'),
  at: (x, y) => { const i = Math.round(y / RP); return i >= 0 && i < 8 ? i : -1; }, press: (s, down, i) => (down ? s ^ 1 << i : s),
  drive(p, s, w) { for (const i of N8) w.set(i, !!(s >> i & 1) !== !!p.low); }, pull: p => p.low,
  svg: (p, { y, pwr, body }, st) => [`<path d="M307 ${y}V${y + 154}" stroke="#d9251d" stroke-width="3"/>${pwr(y)}`, `${body('#b3261e')}${N8.map(i => { const on = st >> i & 1, yy = y + i * RP; return `<text x="128" y="${yy + 5}" font-size="13" text-anchor="middle" fill="#fff">${i}</text><rect x="146" y="${yy - 8}" width="108" height="16" rx="3" fill="#4a0f0b"/><rect x="${on ? 200 : 146}" y="${yy - 8}" width="54" height="16" rx="3" fill="${on ? '#ffc400' : '#f4f4f4'}"/>`; }).join('')}`],
};
