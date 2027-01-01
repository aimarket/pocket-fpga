import { legs, names, word } from './kit.js';
const P = {
  name: 'SD card', group: 'Memory', rows: 5, wide: 1, legs: legs('L', ['CS', 'SCK', 'MOSI', 'MISO'], 0), dir: { CS: 'out', SCK: 'out', MOSI: 'out', MISO: 'in' }, hint: 'On SPI: it keeps blocks 0 to 63 while the design runs', pull: () => true,
  icon: '<path d="M6 3h9l4 4v14H6zM10 3v4M13 3v4"/>', circuit: () => 'sdcard',
  bus({ one }) { one('CS', /(^|_)(n?cs_?n?|ss_?n?)$/i, 'out'); one('SCK', /(^|_)s?cl?k$/i, 'out'); one('MOSI', /(^|_)(mosi|sdo|cmd|di)$/i, 'out'); one('MISO', /(^|_)(miso|sdi|dat0?|do)$/i, 'in'); },
  svg: (p, { y, gnd, pwr, body }) => [pwr(y) + gnd(y + 88), `${body('#1b4f8f')}${names(P, y)}<path d="M172 ${y - 4}h70l24 22v80h-94z" fill="#22262a"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${180 + i * 13}" y="${y + 1}" width="8" height="17" fill="#e3b23c"/>`).join('')}${word(219, y + 52, 'SD card', 17)}${word(219, y + 76, 'Off', 13, '#ffd23f', 'class="val"')}`],
  paint(el, v) { if (v) el.querySelector('.val').textContent = v.op ? `${['', 'Read', 'Wrote', 'No room:'][v.op]} ${v.blk}` : ['Off', 'Idle', 'Ready'][v.st]; },
};
export default P;
