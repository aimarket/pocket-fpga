import { createServo } from '../../Silinx/core/circuit-servo.js';
const listen = hz => { const m = createServo(), ns = 1e9 / hz; return { edge: (_, v, c) => m.edge(String(v), c * ns), state: c => m.state(c * ns).angle }; };
export default {
  name: 'Servo', group: 'Sound and motion', rows: 4, legs: { SIG: ['', 1] }, dir: 'out',
  icon: '<rect x="6" y="8" width="12" height="13" rx="2"/><path d="M12 12L18 3"/>',
  watch: (p, w) => w.listen(listen),
  svg(p, { x, y, dir, gnd, pwr }) {
    const bx = x + 22 * dir, by = y + 33;
    return [pwr(y) + gnd(y + 44), `<rect x="${bx - 27}" y="${by - 38}" width="54" height="76" rx="5" fill="#2563b0"/><circle cx="${bx}" cy="${by - 10}" r="17" fill="#1d4f8d"/><g transform="rotate(0 ${bx} ${by - 10})" data-c="${bx} ${by - 10}"><rect x="${bx - 6}" y="${by - 46}" width="12" height="42" rx="6" fill="#f4f4f4"/><circle cx="${bx}" cy="${by - 10}" r="4" fill="#9aa1a8"/></g>`];
  },
  paint(el, v) { if (v === undefined) return; const g = el.querySelector('[data-c]'); g.setAttribute('transform', `rotate(${v - 90} ${g.dataset.c})`); },
};
