import { word } from './kit.js';
import { createStepper } from '../../Silinx/core/circuit-stepper.js';
const IN = ['IN1', 'IN2', 'IN3', 'IN4'], WHY = { jump: 'coils out of order', fast: 'stepped too fast' };
/** The motor turned by its coils; what it could not follow, for a second. */
const listen = hz => {
  const m = createStepper(), ns = 1e9 / hz; let bits = 0, at = -1, last = '';
  const move = () => { if (at >= 0) { m.warnings.length = 0; m.coils(bits, at * ns); if (m.warnings.length) { bad = m.warnings[0].kind; since = at; } } at = -1; }; let bad = '', since = 0;
  // (the coils that change in one cycle are one step)
  return { edge(l, v, c) { if (c !== at) move(); const i = IN.indexOf(l); bits = v ? bits | 1 << i : bits & ~(1 << i); at = c; },
    state(c) { move(); if (bad && c - since > hz) bad = ''; const s = { a: m.state().angle, bad }, k = JSON.stringify(s); if (k === last) return undefined; last = k; return s; } };
};
export default {
  name: 'Stepper motor', group: 'Sound and motion', rows: 5, wide: 1, legs: Object.fromEntries(IN.map((l, i) => [l, ['L', i]])), dir: 'out', hint: '28BYJ-48: 4096 half steps a turn, one each millisecond at most',
  icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 10V3"/>', bus: ({ bus }) => bus(/^(step(per)?|coils?|motor|in|phase)/i, IN, 'out', false),
  watch(p, w) { w.listen(listen); for (const l of IN) w.light(l, l, 0); },
  svg: (p, { y, gnd, pwr, body, lv }) => [pwr(y) + gnd(y + 88), `${body('#2f6f4a')}${IN.map((l, i) => `<text x="118" y="${y + i * 22 + 5}" font-size="12.5" fill="#fff">${i + 1}</text><circle cx="136" cy="${y + i * 22}" r="6" fill="#4a5056"/><circle class="lit" style="fill:#ff3b30" data-lv="${lv(l)}" cx="136" cy="${y + i * 22}" r="6"/>`).join('')}
    <circle cx="214" cy="${y + 36}" r="42" fill="#c9ccd0" stroke="#7d8287" stroke-width="2"/><g data-c="214 ${y + 36}"><circle cx="214" cy="${y + 36}" r="13" fill="#e3b23c"/><path d="M214 ${y + 36}V${y + 2}" stroke="#1c2329" stroke-width="5"/></g>${word(195, y + 95, '', 13, '#ffd23f', 'class="bad"')}`],
  paint(el, v) { if (!v) return; const g = el.querySelector('[data-c]'); g.setAttribute('transform', `rotate(${v.a} ${g.dataset.c})`); el.querySelector('.bad').textContent = WHY[v.bad] || ''; },
};
