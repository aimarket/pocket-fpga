export default {
  name: 'Slide switch', group: 'Inputs', rows: 3, legs: { Y: ['', 1] }, dir: 'in', low: ['On is 1', 'On is 0'], stays: true,
  icon: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M12 7v10"/>',
  press: (s, down) => (down ? (s ? 0 : 1) : s), drive: (p, s, w) => w.set('Y', !!s !== !!p.low), pull: p => p.low,
  deck: (p, sig) => [['p', 'Switch', sig('Y') || 'not wired']],
  svg(p, { x, y, dir, gnd, pwr }, st) {
    const bx = x + 14 * dir, by = y + 22;
    return [pwr(y) + gnd(y + 44), `<rect x="${bx - 17}" y="${by - 32}" width="34" height="64" rx="5" fill="#c9ccd0" stroke="#7d8287"/><rect x="${bx - 9}" y="${by - 23}" width="18" height="46" rx="3" fill="#3a3f44"/><rect x="${bx - 9}" y="${st ? by - 23 : by}" width="18" height="23" rx="3" fill="${st ? '#ffc400' : '#f4f4f4'}"/>`];
  },
};
