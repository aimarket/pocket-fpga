import { LIGHTS, SEG, digit, legs, small } from './kit.js';
const D = ['D1', 'D2', 'D3', 'D4'];
export default {
  name: '4-digit display', group: 'Displays', rows: 8, wide: 1, legs: { ...legs('L', [...SEG, 'dp']), ...legs('R', D, 2) }, dir: 'out', low: LIGHTS,
  icon: '<rect x="1" y="6" width="22" height="12" rx="2"/><path d="M5 9v6M10 9v6M15 9v6M19 9v6"/>',
  bus({ bus, one }) { bus(/^(seg|hex|disp|cath)/i, SEG, 'out', false); bus(/^(dig|an|sel|com)/i, D, 'out', false); one('dp', /^dp$/i, 'out'); },
  watch(p, w) { for (const d of D) for (const l of [...SEG, 'dp']) w.pair(`${d}.${l}`, l, p.low, d, !p.dhigh); },
  svg: (p, { y, lv, body }) => ['', `${body('#1c1716')}${D.map((d, i) => `<g data-x="4">${digit(121 + i * 40, y + 38, 24, 76, l => lv(`${d}.${l}`), 5)}</g>`).join('')}`],
  mini: p => `<svg viewBox="0 0 104 40" data-x="4" style="width:94px">${D.map((d, i) => small(`${p.id}.${d}.`, i * 26)).join('')}</svg>`,
};
