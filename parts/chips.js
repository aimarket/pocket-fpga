// The logic chips, a part each: what they are and their pins from chips.json, what they do from circuits/ (both made by circuits/make.mjs).
import LIST from './chips.json' with { type: 'json' };
import { RP, from } from './kit.js';
const plain = s => s.normalize('NFD').replace(/\u0305/g, ''), E = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** A pin's name as the chip's drawings have it, a line over what is active at 0. */
const barred = s => s.split('/').map(w => (w.includes('\u0305') ? `<tspan text-decoration="overline">${E(plain(w))}</tspan>` : E(w))).join('/');
/** How long a one-shot's pulse is, in seconds: what a real one's resistor and capacitor set. */
const LONG = [-5, -4, -3, -2, -1, 0].flatMap(e => [1, 2, 5].map(d => +(d * 10 ** e).toPrecision(1))), long = s => (s >= 1 ? `${s} s` : s >= 1e-3 ? `${Math.round(s * 1e3)} ms` : `${Math.round(s * 1e6)} µs`);
function chip(c) {
  const io = c.pins.filter(p => !/^(vcc|gnd|nc)$/.test(p[4])), of = f => Object.fromEntries(io.map(p => [p[0], f(p)])), names = of(p => p[1]);
  return {
    name: c.n, hint: c.title, group: c.group, chip: true, rows: c.rows, wide: 1, legs: of(p => [p[2], p[3]]), dir: of(p => ({ in: 'out', out: 'in', io: 'io' })[p[4]]), label: l => names[l],
    icon: '<rect x="7" y="3" width="10" height="18" rx="1.5"/><path d="M3 7h4M3 12h4M3 17h4M17 7h4M17 12h4M17 17h4M10.5 3a1.5 1.5 0 0 0 3 0"/>', circuit: () => c.id, floats: c.cmos ? 0 : 1, ...(c.shots && { dial: Array.from({ length: c.shots }, (_, i) => from(LONG, 0.1, c.shots > 1 ? `Pulse ${i + 1}` : 'Pulse', long)), ctl: (p, s, hz) => s.reduce((a, v, i) => a | BigInt(Math.max(1, Math.round(LONG[v] * hz))) << BigInt(32 * i), 0n) }), pull: () => true,
    svg: (p, { y, h }) => [c.pins.filter(q => q[4] === 'vcc' || q[4] === 'gnd').map(q => { const g = q[4] === 'gnd', L = q[2] === 'L'; return `<path d="M${L ? 83 : 307} ${y + q[3] * RP}H${L ? (g ? 33 : 55) : g ? 357 : 335}" stroke="${g ? '#222' : '#d9251d'}" stroke-width="3"/>`; }).join(''),
      `${c.pins.map(q => `<path d="M${q[2] === 'L' ? '83' : '277'} ${y + q[3] * RP}h30" stroke="#b9bec4" stroke-width="7"/>`).join('')}<rect x="112" y="${y - 13}" width="166" height="${h + 26}" rx="5" fill="#2a2c30"/><path d="M185 ${y - 13}a10 10 0 0 0 20 0" fill="#15171a"/><circle cx="121" cy="${y - 5}" r="2.4" fill="#15171a"/>
       ${c.pins.map(q => `<text x="${q[2] === 'L' ? 118 : 272}" y="${y + q[3] * RP + 4.5}" font-size="12.5" text-anchor="${q[2] === 'L' ? 'start' : 'end'}" fill="${/in|out|io/.test(q[4]) ? '#e9ecef' : '#7f868d'}">${barred(q[1])}</text>`).join('')}<text transform="translate(195 ${y + h / 2}) rotate(90)" font-size="15" text-anchor="middle" dominant-baseline="central" fill="#aeb4ba">${c.n}</text>`],
  };
}
export const CHIPS = Object.fromEntries(LIST.map(c => [c.id, chip(c)]));
