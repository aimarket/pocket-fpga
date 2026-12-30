import { COL, LIGHTS, glow, lights } from './kit.js';
const COLORS = Object.keys(COL);
export default {
  name: 'LED', group: 'Lights', rows: 2, legs: { A: ['', 0] }, dir: 'out', low: LIGHTS, colors: true,
  icon: '<path d="M12 3a6 6 0 016 6v6H6V9a6 6 0 016-6zM9 15v6M15 15v5"/>',
  title: p => `${p.color[0].toUpperCase()}${p.color.slice(1)} LED`, wire: p => COL[p.color][0],
  fresh: n => ({ color: COLORS[n % 5] }), keep: p => ({ color: COLORS.includes(p.color) ? p.color : 'red' }),
  watch: lights,
  svg(p, { x, y, dir, lv, pwr, res }) {
    const [on, off] = COL[p.color], bx = x + 24 * dir, by = y + 11;
    return [p.low ? pwr(y + 22) : res(y + 22), `<g data-lv="${lv('A')}" ><path d="M${x} ${y}L${bx} ${by - 4}M${x} ${y + 22}L${bx} ${by + 4}" stroke="#aeb2b6" stroke-width="2.4"/>${glow(p.id, bx, by, 40, on)}<circle cx="${bx}" cy="${by}" r="13.5" fill="${off}" stroke="#0005" stroke-width="1.5"/><circle class="lit" cx="${bx}" cy="${by}" r="13.5" fill="${on}" style="fill:${on}"/><path d="M${bx - 7} ${by - 5}a9 9 0 017 -4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/></g>`];
  },
  dot: (p, wired) => `<i data-lv="${p.id}.A" class="${wired('A') ? '' : 'none'}" style="--c:${COL[p.color][0]}"></i>`,
};
