import { word } from './kit.js';
const FAR = 401, say = v => (v === FAR ? 'nothing' : `${v} cm`);
export default {
  name: 'Range sensor', group: 'Sensors', rows: 5, legs: { TRIG: ['', 1], ECHO: ['', 2] }, dir: { TRIG: 'out', ECHO: 'in' },
  hint: 'HC-SR04: 10 µs on TRIG, then ECHO is high 58 µs for each centimetre', dial: [{ name: 'Distance', min: 2, max: FAR, step: 1, start: 100, say }],
  icon: '<circle cx="7" cy="12" r="4"/><circle cx="17" cy="12" r="4"/><path d="M3 5h18v14H3z"/>',
  bus({ one }) { one('TRIG', /(^|_)trig(ger)?$/i, 'out'); one('ECHO', /(^|_)echo$/i, 'in'); },
  circuit: () => 'sonar', floats: 0, ctl: (p, [cm]) => (cm === FAR ? 38000 : Math.round(cm * 58.309)),
  svg(p, { x, y, dir, gnd, pwr }, [cm] = [100]) { const l = dir > 0 ? x - 12 : x - 54, c = l + 33; return [pwr(y) + gnd(y + 66), `<rect x="${l}" y="${y - 10}" width="66" height="108" rx="5" fill="#1b63b3"/>${[14, 74].map(d => `<circle cx="${c}" cy="${y + d}" r="19" fill="#c9ccd0"/><circle cx="${c}" cy="${y + d}" r="14" fill="#3a3f44"/>`).join('')}${word(c, y + 49, say(cm), 14)}`]; },
};
