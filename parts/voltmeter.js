import { word } from './kit.js';
export default {
  name: 'Voltmeter', group: 'Measuring', rows: 3, wide: 1, legs: { V: ['L', 1] }, dir: 'any', wire: () => '#f08a1d', hint: 'The mean voltage: a pin that flickers reads between 0 and 3.3 V',
  icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9l4 7 4-7"/>',
  volts: ['V'], circuit: () => 'voltmeter', floats: 0,
  svg: (p, { y, gnd, body }) => [gnd(y + 44), `${body('#e0a800', 8)}<rect x="128" y="${y - 3}" width="140" height="50" rx="5" fill="#b8c7a5"/>${word(198, y + 33, '– V', 34, '#1c2a06', 'class="val"')}`],
  paint(el, v) { if (v) el.querySelector('.val').textContent = `${(v.v / 4095 * 3.3).toFixed(2)} V`; },
};
