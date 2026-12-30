import { legs, screen } from './kit.js';
export default {
  name: 'VGA monitor', group: 'Displays', rows: 8, wide: 1, legs: { ...legs('L', ['HS', 'VS', 'R1', 'R0']), ...legs('R', ['G1', 'G0', 'B1', 'B0']) }, dir: 'out',
  icon: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  bus({ one, take, ports, out }) {
    one('HS', /^(vga_?)?(h_?s|hsync)/i, 'out'); one('VS', /^(vga_?)?(v_?s|vsync)/i, 'out');
    for (const [l, re] of [['R', /^(vga_?)?(r|red)$/i], ['G', /^(vga_?)?(g|green)$/i], ['B', /^(vga_?)?(b|blue)$/i]]) { const q = ports.find(z => z.dir === 'out' && re.test(z.name)); if (q) take(q, [...Array(Math.max(0, q.w - 2)), ...(q.w > 1 ? [`${l}0`] : []), `${l}1`]); }
    const q = ports.find(z => z.dir === 'out' && /rgb/i.test(z.name)); if (q && !out.R1) take(q, q.w >= 6 ? ['B0', 'B1', 'G0', 'G1', 'R0', 'R1'] : ['B1', 'G1', 'R1']);
  },
  watch: (p, w) => w.video('HS', 'VS', [['R1', 'R0'], ['G1', 'G0'], ['B1', 'B0']]),
  svg: (p, { y, h }) => [`<path d="M182 ${y + h - 6}h26l5 18h-36z" fill="#2a2e32"/>`, `<rect x="110" y="${y - 14}" width="170" height="${h - 6}" rx="7" fill="#202428"/><rect x="117" y="${y - 7}" width="156" height="117" fill="#000"/><text x="195" y="${y + 56}" font-size="13" text-anchor="middle" fill="#6d747b">No signal</text>${screen(p.id, 117, y - 7, 156, 117, 640, 480)}`],
  paint(el, px) { if (!px) return; el.querySelector('canvas').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), 640, 480), 0, 0); el.querySelector('text')?.remove(); },
};
