export default {
  name: 'Logic probe', group: 'Measuring', rows: 2, legs: { IN: ['', 0] }, dir: 'any', wire: () => '#e2569b', hint: 'Red on 1, green on 0, both when it changes',
  icon: '<path d="M4 20l7-7M10 9l5 5 5-5-5-5z"/>',
  watch: (p, w) => { w.light('hi', 'IN', 0); w.light('lo', 'IN', 1); },
  svg: (p, { x, y, dir, lv }) => ['', `<rect x="${x - 8}" y="${y - 12}" width="16" height="24" rx="5" fill="#3a3f44"/><rect x="${dir > 0 ? x + 4 : x - 60}" y="${y - 15}" width="56" height="30" rx="9" fill="#22262a"/>${[['hi', '#ff3b30', 18], ['lo', '#25d366', 42]].map(([k, c, d]) => `<circle cx="${x + d * dir}" cy="${y}" r="8" fill="#4a5056"/><circle class="lit" style="fill:${c}" data-lv="${lv(k)}" cx="${x + d * dir}" cy="${y}" r="8"/>`).join('')}`],
};
