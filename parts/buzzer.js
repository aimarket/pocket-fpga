// The buzzer: its tone from the time between rises, or its own when driven steadily.
function listen(hz) {
  let level = 0, rise = -1e12, per = 0, last = 0;
  return { edge(_, v, c) { if (v === level) return; level = v; last = c; if (v) { per = c - rise; rise = c; } },
    state(c) { if (per && c - last < Math.max(hz / 50, 2 * per) && per < hz / 15) return Math.round(hz / per); return level ? 2300 : 0; } };
}
export default {
  name: 'Buzzer', group: 'Sound and motion', rows: 3, legs: { A: ['', 0] }, dir: 'out', tone: true,
  icon: '<circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="1.5"/><path d="M20 8q3 4 0 8"/>',
  watch: (p, w) => w.listen(listen),
  svg(p, { x, y, dir, gnd }) {
    const bx = x + 18 * dir, by = y + 22;
    return [gnd(y + 44), `<circle cx="${bx}" cy="${by}" r="25" fill="#17191b"/><circle cx="${bx}" cy="${by}" r="6" fill="#000" stroke="#555"/><path class="arc" d="M${bx + 30 * dir} ${by - 12}q${9 * dir} 12 0 24M${bx + 38 * dir} ${by - 19}q${14 * dir} 19 0 38" fill="none" stroke="#1b63b3" stroke-width="4"/>`];
  },
  paint(el, v) { if (v !== undefined) el.querySelector('.arc').style.opacity = v ? 1 : 0; },
};
