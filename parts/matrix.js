import { N8, RP, legs } from './kit.js';
export default {
  name: 'LED matrix', group: 'Lights', rows: 8, wide: 1, legs: { ...legs('L', N8.map(i => `ROW${i}`)), ...legs('R', N8.map(i => `COL${i}`)) }, dir: 'out',
  icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.1M12 8h.1M16 8h.1M8 12h.1M12 12h.1M16 12h.1M8 16h.1M12 16h.1M16 16h.1" stroke-width="3"/>',
  bus({ bus, legs: l }) { bus(/row/i, l.slice(0, 8), 'out', false); bus(/col/i, l.slice(8), 'out', false); },
  watch(p, w) { for (const r of N8) for (const c of N8) w.pair(`${r}.${c}`, `ROW${r}`, p.low, `COL${c}`, !p.chigh); },
  svg: (p, { y, lv, body }) => ['', `${body('#17181a')}${Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, a = `cx="${125 + c * 20}" cy="${y + r * RP}" r="8"`; return `<circle class="off" ${a}/><circle class="lit" data-lv="${lv(`${r}.${c}`)}" data-x="8" ${a}/>`; }).join('')}`],
};
