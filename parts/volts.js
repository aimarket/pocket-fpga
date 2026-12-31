// What gives a voltage a finger sets: a potentiometer, a light sensor and a thermistor, each with its resistor. Read them through the ADC, or
// against another with the comparator; a pin of the board's reads 1 over half the supply.
import { word } from './kit.js';
const volts = v => Math.round(4095 * v), kind = (name, hint, icon, d, of, draw) => ({
  name, group: name === 'Potentiometer' ? 'Inputs' : 'Sensors', rows: 4, legs: { OUT: ['', 1] }, dir: 'in', volts: ['OUT'], hint, icon, dial: [d], circuit: () => 'level', ctl: (p, [v]) => volts(of(v)),
  svg(p, { x, y, dir, gnd, pwr }, [v] = [d.start]) { const l = dir > 0 ? x - 12 : x - 54, c = l + 33; return [pwr(y) + gnd(y + 44), `<rect x="${l}" y="${y - 10}" width="66" height="84" rx="5" fill="#2a4d7f"/>${draw(c, y + 24, v)}${word(c, y + 68, d.say(v), 14)}`]; } });
export const pot = kind('Potentiometer', 'A voltage from 0 to 3.3 V: read it through the ADC', '<circle cx="12" cy="12" r="8"/><path d="M12 12V6M4 20l2-2M20 20l-2-2"/>', { name: 'Turned', min: 0, max: 100, step: 1, start: 50, say: v => `${v} %` }, v => v / 100,
  (c, y, v) => { const a = (v * 2.7 - 225) * Math.PI / 180; return `<circle cx="${c}" cy="${y}" r="26" fill="#d9dcdf"/><circle cx="${c}" cy="${y}" r="17" fill="#3a3f44"/><path d="M${c} ${y}L${c + 24 * Math.cos(a)} ${y + 24 * Math.sin(a)}" stroke="#e8342b" stroke-width="5"/>`; });
// (its resistance falls with the light: over a resistor to ground, the brighter the higher)
export const ldr = kind('Light sensor', 'A voltage, higher in the light: read it through the ADC', '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', { name: 'Light', min: 0, max: 100, step: 1, start: 40, say: v => `${v} %` }, v => v / (v + 25),
  (c, y, v) => `<circle cx="${c}" cy="${y}" r="25" fill="hsl(48 90% ${30 + v * 0.55}%)" stroke="#b9bfc4" stroke-width="3"/><path d="M${c - 14} ${y - 12}h24v8h-20v8h20v8h-24" fill="none" stroke="#8a3b1c" stroke-width="3"/>`);
// (10 kΩ at 25 °C, B 3950, over 10 kΩ: the warmer the higher)
export const thermistor = kind('Thermistor', 'A voltage, higher when warm: read it through the ADC', '<path d="M3 17h4L17 7h4M6 6h12v12H6z"/>', { name: 'Temperature', min: -20, max: 100, step: 1, start: 25, say: v => `${v} °C` }, v => 1 / (1 + Math.exp(3950 * (1 / (v + 273.15) - 1 / 298.15))),
  (c, y, v) => `<path d="M${c - 8} ${y + 24}V${y}M${c + 8} ${y + 24}V${y}" stroke="#d9dcdf" stroke-width="3"/><circle cx="${c}" cy="${y - 4}" r="19" fill="hsl(${210 - Math.max(0, v + 20) * 1.75} 70% 45%)"/>`);
