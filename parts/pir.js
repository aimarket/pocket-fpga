import { word } from './kit.js';
export default {
  name: 'Motion sensor', group: 'Sensors', rows: 4, legs: { OUT: ['', 1] }, dir: 'in', hint: 'HC-SR501: 1 while someone moves and 3 s after', low: ['Holds on', 'Single'],
  icon: '<path d="M4 16a8 8 0 0 1 16 0zM8 16V9M12 16V8M16 16V9"/>',
  circuit: () => 'pir', ctl: (p, s) => (s ? 1 : 0) | (p.low ? 2 : 0), press: (s, down) => (down ? 1 : 0), deck: (p, sig) => [['p', 'Move', sig('OUT') || 'not wired']],
  svg(p, { x, y, dir, gnd, pwr }, st) { const l = dir > 0 ? x - 12 : x - 54, c = l + 33; return [pwr(y) + gnd(y + 44), `<rect x="${l}" y="${y - 10}" width="66" height="84" rx="5" fill="#2f6f4a"/><circle cx="${c}" cy="${y + 26}" r="27" fill="${st ? '#fff3c4' : '#f1f3f4'}" stroke="${st ? '#ffc400' : '#b9bfc4'}" stroke-width="${st ? 4 : 2}"/><path d="M${c - 18} ${y + 18}h36M${c - 18} ${y + 34}h36M${c - 9} ${y + 5}v42M${c + 9} ${y + 5}v42" stroke="#0002" stroke-width="2"/>${word(c, y + 69, st ? 'moving' : 'still', 13)}`]; },
};
