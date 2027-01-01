import { legs, screen } from './kit.js';
/** The signals of a monitor with n wires for each colour, by their names: a port's highest bits to the highest wires. */
const colours = n => ({ one, take, ports, out }) => {
  const high = (c, w) => Array.from({ length: Math.min(w, n) }, (_, i) => c + (n - Math.min(w, n) + i)), port = re => ports.find(z => z.dir === 'out' && re.test(z.name));
  one('HS', /^(vga_?)?(h_?s|hsync)/i, 'out'); one('VS', /^(vga_?)?(v_?s|vsync)/i, 'out');
  for (const [c, re] of [['R', /^(vga_?)?(r|red)$/i], ['G', /^(vga_?)?(g|green)$/i], ['B', /^(vga_?)?(b|blue)$/i]]) { const q = port(re); if (q) take(q, [...Array(Math.max(0, q.w - n)), ...high(c, q.w)]); }
  const q = port(/rgb/i), w = q && Math.max(1, Math.floor(q.w / 3)); if (q && !out[`R${n - 1}`]) take(q, ['B', 'G', 'R'].flatMap(c => [...Array(Math.max(0, w - n)), ...high(c, w)]));
};
const vga = {
  name: 'VGA monitor', group: 'Displays', panel: 'monitor', rows: 8, wide: 1, legs: { ...legs('L', ['HS', 'VS', 'R1', 'R0']), ...legs('R', ['G1', 'G0', 'B1', 'B0']) }, dir: 'out',
  icon: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  bus: colours(2),
  watch: (p, w) => w.video('HS', 'VS', [['R1', 'R0'], ['G1', 'G0'], ['B1', 'B0']]),
  svg: (p, { y, h }) => [`<path d="M182 ${y + h - 6}h26l5 18h-36z" fill="#2a2e32"/>`, `<rect x="110" y="${y - 14}" width="170" height="${h - 6}" rx="7" fill="#202428"/><rect x="117" y="${y - 7}" width="156" height="117" fill="#000"/><text x="195" y="${y + 56}" font-size="13" text-anchor="middle" fill="#6d747b">No signal</text>${screen(p.id, 117, y - 7, 156, 117, 640, 480)}`],
  paint(el, px) { if (!px || !el.querySelector('canvas')) return; el.querySelector('canvas').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), 640, 480), 0, 0); el.querySelector('text')?.remove(); },
};
export default vga;
/** A board's own socket for a monitor: up to 4 wires for each colour, its picture on the large screen only. */
const C = ['R', 'G', 'B'], deep = c => [3, 2, 1, 0].map(i => c + i);
export const vgaport = {
  ...vga, hidden: true, group: '', legs: { HS: ['L', 0], VS: ['L', 1], ...Object.fromEntries(C.flatMap(deep).map((l, i) => [l, ['R', i]])) },
  bus: colours(4),
  watch: (p, w) => w.video('HS', 'VS', C.map(deep)),
};
