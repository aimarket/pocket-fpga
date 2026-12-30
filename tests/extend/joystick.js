// A part no one needs, for tests/extend.mjs: two levers' switches, a light, a sound, and a setting of its own.
import { N8, glow, legs } from './kit.js';
export default {
  name: 'Joystick', group: 'Trials', rows: 4, wide: 1, legs: { ...legs('L', ['UP', 'DOWN']), ...legs('R', ['LAMP', 'BZ']) }, dir: { UP: 'in', DOWN: 'in', LAMP: 'out', BZ: 'out' }, low: ['Pushed is 1', 'Pushed is 0'], tone: true,
  icon: '<path d="M12 3v12M5 19h14"/>', fresh: n => ({ grip: n ? 'long' : 'short' }), keep: p => ({ grip: p.grip === 'long' ? 'long' : 'short' }), title: p => `Joystick, ${p.grip}`, wire: (p, l) => (l === 'LAMP' ? '#ff00ff' : undefined),
  bus({ one }) { one('UP', /^up$/i, 'in'); one('DOWN', /^down$/i, 'in'); one('LAMP', /^lamp$/i, 'out'); one('BZ', /^beep$/i, 'out'); }, pull: p => p.low,
  at: (x, y) => (y < -12 || y > 80 ? -1 : x < 195 ? 0 : 1), press: (s, down, i) => (down ? s | 1 << i : s & ~(1 << i)), drive(p, s, w) { w.set('UP', !!(s & 1) !== !!p.low); w.set('DOWN', !!(s & 2) !== !!p.low); },
  watch(p, w) { w.light('LAMP', 'LAMP'); w.listen(hz => { let n = 0; return { edge(leg, v) { if (leg === 'BZ' && v) n++; }, state(c) { return c > hz / 100 ? n : 0; } }; }); },
  deck: (p, sig) => [['p', 'Up', sig('UP') || 'not wired']], dot: p => `<i data-lv="${p.id}.LAMP" style="--c:#ff00ff"></i>`,
  svg: (p, { y, lv, body }, st) => ['', `${body('#3a434b')}<g data-lv="${lv('LAMP')}">${glow(p.id, 195, y + 40, 30, '#ff00ff')}</g>${N8.slice(0, 2).map(i => `<circle class="lever" cx="${150 + i * 90}" cy="${y + 30}" r="16" fill="${st >> i & 1 ? '#ffc400' : '#fff'}"/>`).join('')}<text class="beeps" x="195" y="${y + 70}" text-anchor="middle" fill="#fff"></text>`],
  paint(el, v, level) { if (v !== undefined) el.querySelector('.beeps').textContent = `${v} ${level('LAMP')}`; },
};
