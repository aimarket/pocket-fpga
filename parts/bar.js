import { LIGHTS, N8, RP, legs, lights, resistor } from './kit.js';
export default {
  name: 'LED bar', group: 'Lights', rows: 8, wide: 1, legs: legs('L', N8), dir: 'out', low: LIGHTS,
  icon: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 6h6M9 10h6M9 14h6M9 18h6"/>',
  bus: ({ bus, legs: l }) => bus(/^(ext|bar|led|out)/i, l, 'out'),
  watch: lights,
  svg: (p, { y, h, lv, pwr }) => [`<path d="M307 ${y}V${y + 154}" stroke="#222" stroke-width="3"/>${p.low ? pwr(y + 154) : resistor(307, 357, y + 154)}`, `<rect x="140" y="${y - 12}" width="110" height="${h + 24}" rx="5" fill="#1c1c1e"/>${N8.map(i => `<rect class="off" x="152" y="${y - 7 + i * RP}" width="86" height="14" rx="2"/><rect class="lit" data-lv="${lv(i)}" x="152" y="${y - 7 + i * RP}" width="86" height="14" rx="2"/>`).join('')}`],
};
