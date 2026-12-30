import { N8, glow, hue, seen, tint } from './kit.js';
import { ws2812 } from '../engine/devices.js';
export default {
  name: 'Colour strip', group: 'Lights', rows: 2, wide: 1, legs: { DIN: ['L', 0] }, dir: 'out',
  icon: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 12h.1M10 12h.1M14 12h.1M18 12h.1" stroke-width="3.5"/>',
  watch: (p, w) => w.listen(hz => ws2812(8, hz)),
  svg: (p, { y, gnd }) => [gnd(y + 22), `<rect x="112" y="${y - 11}" width="166" height="44" rx="5" fill="#f4f4f1" stroke="#c9c9c2"/><g>${N8.map(i => `${glow(`${p.id}_${i}`, 125 + i * 20, y + 11, 20)}<rect x="${117 + i * 20}" y="${y + 3}" width="16" height="16" rx="2" fill="#e4e4de" stroke="#b5b5ad"/><circle class="dot" cx="${125 + i * 20}" cy="${y + 11}" r="6.5" fill="#d3d3cc"/>`).join('')}</g>`],
  paint(el, v, _, p) { if (!v) return; const d = el.querySelectorAll('.dot'), h = el.querySelectorAll('.led-g'); v.forEach((c, i) => { const [m, x] = hue(c); d[i].style.fill = x; tint(`${p.id}_${i}`, x); h[i].style.opacity = m ? 0.3 + 0.7 * seen(m) : 0; }); },
};
