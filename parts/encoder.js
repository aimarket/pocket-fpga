import { legs } from './kit.js';
export default {
  name: 'Knob', group: 'Inputs', rows: 4, legs: legs('', ['A', 'B', 'SW']), dir: 'in', fresh: () => ({ turn: 0 }), pull: () => true,
  icon: '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-4"/>',
  bus({ one }) { one('A', /^((enc|rot|knob)_?)?(a|clk|dt_a)$/i, 'in'); one('B', /^((enc|rot|knob)_?)?(b|dt)$/i, 'in'); one('SW', /^((enc|rot|knob)_?)?(sw|btn|press)$/i, 'in'); },
  press: (s, down) => (down ? 1 : 0), drive(p, s, w) { w.set('SW', !s); if (w.idle) { w.set('A', 1); w.set('B', 1); } },
  // (a step: its two contacts closed one after the other, 2 ms apart)
  steps: d => { const [a, b] = d > 0 ? ['A', 'B'] : ['B', 'A']; return [[0, a, 0], [0.002, b, 0], [0.004, a, 1], [0.006, b, 1]]; },
  deck: () => [['-', '↺', 'left'], ['p', 'Knob', 'press'], ['+', '↻', 'right']],
  svg(p, { x, y, dir, gnd }, st) {
    const bx = x + 20 * dir, by = y + 33, a = ((p.turn || 0) * 18 - 90) * Math.PI / 180;
    return [gnd(y + 66), `<rect x="${bx - 30}" y="${by - 36}" width="60" height="72" rx="6" fill="#2f6f4a"/><circle cx="${bx}" cy="${by}" r="27" fill="${st ? '#1b63b3' : '#202428'}" stroke="#7d8287" stroke-width="2.5"/><path d="M${bx + Math.cos(a) * 11} ${by + Math.sin(a) * 11}L${bx + Math.cos(a) * 23} ${by + Math.sin(a) * 23}" stroke="#fff" stroke-width="4"/>`];
  },
};
