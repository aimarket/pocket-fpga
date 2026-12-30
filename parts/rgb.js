import { LIGHTS, RP, glow, hue, legs, lights, seen, tint } from './kit.js';
export default {
  name: 'RGB LED', group: 'Lights', rows: 4, legs: legs('', ['R', 'G', 'B']), dir: 'out', low: LIGHTS,
  icon: '<path d="M12 3a6 6 0 016 6v6H6V9a6 6 0 016-6zM8 15v6M12 15v6M16 15v5"/>',
  bus({ one, take, ports }) {
    const q = ports.find(z => z.dir === 'out' && z.w === 3 && /rgb|led|col/i.test(z.name)); if (q) { take(q, ['B', 'G', 'R']); return; }
    one('R', /^(r|red|led_r|rgb_r)$/i, 'out'); one('G', /^(g|green|led_g|rgb_g)$/i, 'out'); one('B', /^(b|blue|led_b|rgb_b)$/i, 'out');
  },
  watch: lights,
  svg(p, { x, y, dir, pwr, res }) {
    const bx = x + 26 * dir, by = y + 33;
    return [p.low ? pwr(y + 66) : res(y + 66), `<g>${[0, 1, 2, 3].map(i => `<path d="M${x} ${y + i * RP}L${bx} ${by - 6 + i * 4}" stroke="#aeb2b6" stroke-width="2.2"/>`).join('')}${glow(p.id, bx, by, 48)}<circle cx="${bx}" cy="${by}" r="17" fill="#c9ced3" stroke="#0005" stroke-width="1.5"/><circle class="mix" cx="${bx}" cy="${by}" r="16" fill="#fff" opacity="0"/><path d="M${bx - 9} ${by - 6}a11 11 0 018 -5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.6"/></g>`];
  },
  paint(el, _, level, p) {
    const c = ['R', 'G', 'B'].map(level), k = c.join(); if (k === el.k) return; el.k = k;
    const [m, h] = hue(c.map(x => x * 255)), q = el.querySelector('.mix'); el.firstElementChild.style.setProperty('--b', seen(m)); q.style.fill = h; tint(p.id, h); q.style.opacity = m ? 0.35 + 0.65 * seen(m) : 0;
  },
};
