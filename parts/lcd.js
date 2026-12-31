import { legs } from './kit.js';
import { createLcd } from '../../Silinx/core/circuit-lcd.js';
const DATA = ['D4', 'D5', 'D6', 'D7'], ALL = ['D0', 'D1', 'D2', 'D3', ...DATA];
// The LCD: a write on each falling edge of E, of 4 bits, or of 8 where they are wired and the design asks for them.
function listen() {
  const chip = createLcd(), w = { RS: 0, E: 0 }; let last = '';
  return { edge(leg, v) { if (leg === 'E' && w.E && !v) chip.write(w.RS, ALL.reduce((a, l, i) => a | (w[l] || 0) << i, 0)); w[leg] = v; },
    state() { const s = chip.state(), k = JSON.stringify(s); if (k === last) return undefined; last = k; return s; } };
}
const lcd = {
  name: 'Text display', group: 'Displays', rows: 6, wide: 1, legs: { ...legs('L', ['RS', 'E'], 1), ...legs('R', DATA, 1) }, dir: 'out',
  icon: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h8M6 14h5"/>',
  bus({ bus, one }) { one('RS', /rs$/i, 'out'); one('E', /(^|_)(e|en)$/i, 'out'); bus(/^(lcd_?)?(d|db|data)/i, DATA, 'out', false); },
  watch: (p, w) => w.listen(listen),
  svg: (p, { y, gnd, pwr, body }) => [gnd(y + 110) + pwr(y), `${body('#1d6b3c', 4)}<rect x="118" y="${y + 14}" width="154" height="68" rx="4" fill="#111"/><rect x="123" y="${y + 21}" width="144" height="54" rx="2" fill="#9fc23a" class="lcdbg"/><g class="mono"></g>`],
  paint(el, v) {
    if (!v) return; const g = el.querySelector('.mono'), b = g.previousElementSibling, y = +b.getAttribute('y'); b.style.opacity = v.on ? 1 : 0.45;
    g.innerHTML = v.lines.map((t, r) => [...t].map((c, i) => (c === ' ' ? '' : `<text x="${127.7 + i * 9}" y="${y + 22 + r * 23}" text-anchor="middle">${c === '<' ? '&lt;' : c === '&' ? '&amp;' : c}</text>`)).join('')).join('') + (v.cursor ? `<rect x="${123.7 + v.cursor.col * 9}" y="${y + 25 + v.cursor.row * 23}" width="8" height="2" fill="#1c2a06"/>` : '');
  },
};
export default lcd;
/** A board's own, its lower 4 data wires there too. */
export const lcdport = { ...lcd, hidden: true, group: '', svg: (p, k) => lcd.svg(p, { ...k, body: () => '' }), legs: { ...lcd.legs, ...legs('L', ['D0', 'D1', 'D2'], 3), D3: ['R', 5] } };
