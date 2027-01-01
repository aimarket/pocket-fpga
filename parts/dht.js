// The one-wire sensors of temperature and humidity: the DHT11 in whole degrees, the DHT22 in tenths.
import { word } from './kit.js';
/** The 40 bits it sends, and which of the two it is. */
export const says = (fine, t, h) => { const n = Math.abs(Math.round(t * 10)), b = fine ? [h * 10 >> 8, h * 10 & 255, (t < 0 ? 128 : 0) | n >> 8, n & 255] : [h, 0, t, 0]; b.push(b.reduce((a, x) => a + x, 0) & 255); return b.reduce((a, x) => a << 8n | BigInt(x), fine ? 1n : 0n); };
const dht = (name, color, temp, hum) => {
  const fine = name === 'DHT22', say = v => (fine ? `${v.toFixed(1)} °C` : `${v} °C`);
  return {
    name, group: 'Sensors', rows: 4, legs: { DATA: ['', 1] }, dir: 'io', hint: `Temperature and humidity on one wire: hold it low ${fine ? '1' : '18'} ms, let go`, pull: () => true,
    dial: [{ name: 'Temperature', start: 22, say, ...temp }, { name: 'Humidity', start: 45, step: 1, say: v => `${v} %`, ...hum }],
    icon: '<rect x="5" y="3" width="14" height="14" rx="2"/><path d="M9 17v4M15 17v4M8 7h8M8 10h8M8 13h8"/>', circuit: () => 'dht', ctl: (p, [t, h]) => says(fine, t, h),
    bus({ one }) { one('DATA', /(^|_)(dht\d*|data|dq)$/i, 'inout'); },
    svg(p, { x, y, dir, gnd, pwr }, [t, h] = [22, 45]) { const l = dir > 0 ? x - 12 : x - 54; return [pwr(y) + gnd(y + 66), `<rect x="${l}" y="${y - 10}" width="66" height="86" rx="5" fill="${color}"/>${[0, 1, 2].map(i => `<path d="M${l + 9} ${y + 2 + i * 9}h48" stroke="#0003" stroke-width="4"/>`).join('')}${word(l + 33, y + 45, say(t), 15)}${word(l + 33, y + 65, `${h} %`, 15)}`]; },
  };
};
export const dht11 = dht('DHT11', '#2b7fc4', { min: 0, max: 50, step: 1 }, { min: 20, max: 90 }), dht22 = dht('DHT22', '#7f8a93', { min: -40, max: 80, step: 0.5 }, { min: 0, max: 100 });
