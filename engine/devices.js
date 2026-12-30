// What listens to a pin: fed its changes in time order, edge(leg, level, cycle), it tells its state. These the boards have too; the others
// are each with its part (parts/).
import { UartDecoder, serialText } from '../../Silinx/core/uart.js';

/** A chain of n WS2812s: [r, g, b] each, shown after a low of 50 µs or more. */
export function ws2812(n, hz) {
  const NS = 1e9 / hz; let rise = null, fall = 0, level = 0, bits = [], shown = Array.from({ length: n }, () => [0, 0, 0]), fresh = false;
  const latch = () => { if (bits.length >= 24) { for (let k = 0; k < n && bits.length >= k * 24 + 24; k++) { const by = j => bits.slice(k * 24 + j * 8, k * 24 + j * 8 + 8).reduce((v, b) => v << 1 | b, 0); shown[k] = [by(1), by(0), by(2)]; } fresh = true; } bits = []; };
  return { edge(_, v, c) { if (v === level) return; level = v; if (v) { if ((c - fall) * NS >= 50000) latch(); rise = c; } else { if (rise != null && bits.length < n * 24) bits.push((c - rise) * NS < 600 ? 0 : 1); fall = c; } },
    state(c) { if (!level && bits.length && (c - fall) * NS >= 50000) latch(); const f = fresh; fresh = false; return f ? shown.map(x => [...x]) : undefined; } };
}
/** The serial port's reader: feed, then text(cycle) what came since. */
export function serial(baud, hz) {
  const d = new UartDecoder(hz / baud); let prev = -1;
  return { edge: (_, v, c) => d.feed([c, v]), state(c) { d.flush(c); const b = d.bytes(); if (!b.length) return undefined; const t = serialText(b, prev); prev = t.prev; return t.text; } };
}
