import { legs, screen } from './kit.js';
import { createSsd1306 } from '../../Silinx/core/circuit-oled.js';
// The OLED on I²C (address 0x3C): starts, bytes, stops read from its two wires.
function listen() {
  const chip = createSsd1306(); let scl = 1, sda = 1, n = -1, byte = 0, first = true, mine = false, dirty = true;
  return { edge(leg, v) {
    if (leg === 'SDA') { if (scl && v !== sda) { if (!v) { n = 0; byte = 0; first = true; mine = false; } else n = -1; } sda = v; return; }
    if (v && !scl && n >= 0) { if (n < 8) byte = byte << 1 | sda; if (++n === 9) { if (first) { mine = byte === 0x78; if (mine) chip.start(); first = false; } else if (mine) { chip.write(byte); dirty = true; } n = 0; byte = 0; } }
    scl = v; },
    state() { if (!dirty) return undefined; dirty = false; return chip.state().rows; } };
}
export default {
  name: 'OLED screen', group: 'Displays', rows: 6, wide: 1, legs: legs('L', ['SCL', 'SDA'], 2), dir: 'out', circuit: () => 'i2cack', ctl: () => 0x3C,
  icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15l3-5 3 3 4-5"/>',
  bus({ one }) { one('SCL', /scl|sck/i, 'out'); one('SDA', /sda/i, 'out'); },
  watch: (p, w) => w.listen(listen),
  svg: (p, { y, gnd, pwr, body }) => [gnd(y) + pwr(y + 22), `${body('#123a6b', 5)}<rect x="116" y="${y + 6}" width="158" height="92" rx="3" fill="#050607"/>${screen(p.id, 119, y + 12, 152, 76, 128, 64)}`],
  paint(el, v) { if (!v) return; const c = el.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 128, 64); c.fillStyle = '#bfe6ff'; v.forEach((r, y) => { for (let a = r.indexOf('1'); a >= 0;) { let b = r.indexOf('0', a); if (b < 0) b = 128; c.fillRect(a, y, b - a, 1); a = r.indexOf('1', b); } }); },
};
