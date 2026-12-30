import { LIGHTS, SEG, digit, legs, lights, resistor, small } from './kit.js';
export default {
  name: '7-segment digit', group: 'Displays', rows: 5, wide: 1, legs: { ...legs('L', ['a', 'b', 'c', 'd']), ...legs('R', ['e', 'f', 'g', 'dp']) }, dir: 'out', low: LIGHTS,
  icon: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 6h6v12H9zM9 12h6"/>',
  bus({ bus, one }) { bus(/^(seg|hex|digit|disp|cath)/i, SEG, 'out'); one('dp', /^dp$/i, 'out'); },
  watch: lights,
  svg: (p, { y, h, lv }) => [p.low ? `<path d="M313 ${y + 88}H335" stroke="#d9251d" stroke-width="3"/>` : resistor(307, 357, y + 88), `<rect x="117" y="${y - 14}" width="156" height="${h + 28}" rx="6" fill="#1c1716"/>${digit(170, y - 2, 50, 92, lv)}`],
  mini: p => `<svg viewBox="0 0 26 40">${small(`${p.id}.`, 0)}</svg>`,
};
