// The parts that listen to their wires: each is fed its legs' changes in time order, edge(leg, level, cycle), and tells its
// state; those with a protocol through Silinx's own models.
import { createLcd } from '../../Silinx/core/circuit-lcd.js';
import { createSsd1306 } from '../../Silinx/core/circuit-oled.js';
import { createServo } from '../../Silinx/core/circuit-servo.js';
import { UartDecoder, serialText } from '../../Silinx/core/uart.js';
import { CLOCK } from './board.js';
const NS = 1e9 / CLOCK;

// A chain of n WS2812s: [r, g, b] each, shown after a low of 50 µs or more.
export function strip(n) {
  let rise = null, fall = 0, level = 0, bits = [], shown = Array.from({ length: n }, () => [0, 0, 0]), fresh = false;
  const latch = () => { if (bits.length >= 24) { for (let k = 0; k < n && bits.length >= k * 24 + 24; k++) { const by = j => bits.slice(k * 24 + j * 8, k * 24 + j * 8 + 8).reduce((v, b) => v << 1 | b, 0); shown[k] = [by(1), by(0), by(2)]; } fresh = true; } bits = []; };
  return { edge(_, v, c) { if (v === level) return; level = v; if (v) { if ((c - fall) * NS >= 50000) latch(); rise = c; } else { if (rise != null && bits.length < n * 24) bits.push((c - rise) * NS < 600 ? 0 : 1); fall = c; } },
    state(c) { if (!level && bits.length && (c - fall) * NS >= 50000) latch(); const f = fresh; fresh = false; return f ? shown.map(x => [...x]) : undefined; } };
}
// The LCD in 4-bit mode: a write on each falling edge of E.
function lcd() {
  const chip = createLcd(), w = { RS: 0, E: 0, D4: 0, D5: 0, D6: 0, D7: 0 }; let last = '';
  return { edge(leg, v) { if (leg === 'E' && w.E && !v) chip.write(w.RS, w.D7 << 7 | w.D6 << 6 | w.D5 << 5 | w.D4 << 4); w[leg] = v; },
    state() { const s = chip.state(), k = JSON.stringify(s); if (k === last) return undefined; last = k; return s; } };
}
// The OLED on I²C (address 0x3C): starts, bytes, stops read from its two wires.
function oled() {
  const chip = createSsd1306(); let scl = 1, sda = 1, n = -1, byte = 0, first = true, mine = false, dirty = true;
  return { edge(leg, v) {
    if (leg === 'SDA') { if (scl && v !== sda) { if (!v) { n = 0; byte = 0; first = true; mine = false; } else n = -1; } sda = v; return; }
    if (v && !scl && n >= 0) { if (n < 8) byte = byte << 1 | sda; if (++n === 9) { if (first) { mine = byte === 0x78; if (mine) chip.start(); first = false; } else if (mine) { chip.write(byte); dirty = true; } n = 0; byte = 0; } }
    scl = v; },
    state() { if (!dirty) return undefined; dirty = false; return chip.state().rows; } };
}
function servo() { const m = createServo(); return { edge: (_, v, c) => m.edge(String(v), c * NS), state: c => m.state(c * NS).angle }; }
// The buzzer: its tone from the time between rises, or its own when driven steadily.
function buzzer() {
  let level = 0, rise = -1e12, per = 0, last = 0;
  return { edge(_, v, c) { if (v === level) return; level = v; last = c; if (v) { per = c - rise; rise = c; } },
    state(c) { if (per && c - last < Math.max(CLOCK / 50, 2 * per) && per < CLOCK / 15) return Math.round(CLOCK / per); return level ? 2300 : 0; } };
}
const MAKE = { strip: () => strip(8), lcd, oled, servo, buzzer };
export const listens = type => type in MAKE;
export const listener = type => MAKE[type]();

/** The serial port's reader: feed, then text(cycle) what came since. */
export function serial(baud) {
  const d = new UartDecoder(CLOCK / baud); let prev = -1;
  return { edge: (_, v, c) => d.feed([c, v]), state(c) { d.flush(c); const b = d.bytes(); if (!b.length) return undefined; const t = serialText(b, prev); prev = t.prev; return t.text; } };
}
