export default {
  name: 'Button', group: 'Inputs', rows: 3, legs: { Y: ['', 2] }, dir: 'in', low: ['Pressed is 1', 'Pressed is 0'],
  icon: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="4"/>',
  press: (s, down) => (down ? 1 : 0), drive: (p, s, w) => w.set('Y', !!s !== !!p.low), pull: p => p.low,
  deck: (p, sig) => [['p', 'Button', sig('Y') || 'not wired']],
  svg(p, { x, y, dir, gnd, pwr }, st) {
    const bx = x + 14 * dir, by = y + 22;
    return [p.low ? gnd(y) : pwr(y), `<rect x="${bx - 24}" y="${by - 24}" width="48" height="48" rx="5" fill="#c9ccd0" stroke="#7d8287"/><circle cx="${bx}" cy="${by}" r="${st ? 14 : 16}" fill="${st ? '#1b63b3' : '#2b2f33'}"/>`];
  },
};
