import { legs, names, word } from './kit.js';
const say = v => `${v.toFixed(1)} °C`;
const P = {
  name: 'Thermometer', group: 'Sensors', rows: 3, wide: 1, legs: { ...legs('L', ['SDA', 'SCL', 'OS']), ...legs('R', ['A0', 'A1', 'A2']) }, dir: { SDA: 'io', SCL: 'out', OS: 'in', A0: 'out', A1: 'out', A2: 'out' },
  hint: 'LM75, I2C at address 0x48', dial: [{ name: 'Temperature', min: -55, max: 125, step: 0.5, start: 25, say }], pull: () => true,
  icon: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',
  bus({ one }) { one('SDA', /sda$/i, 'inout'); one('SCL', /scl$/i, 'out'); one('OS', /(^|_)(os|alert)$/i, 'in'); },
  circuit: () => 'lm75', floats: 0, ctl: (p, [t]) => Math.round(t * 2) & 511,
  svg: (p, { y, gnd, body }, [t] = [25]) => [gnd(y + 44), `${body('#1f4a7d')}${names(P, y)}${word(195, y + 28, say(t), 22)}`],
};
export default P;
