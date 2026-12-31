// The boards. A board is one file here, its picture beside it (<id>.svg) and its line below; the first one is a new project's.
//
// What a board says of itself:
//   name, hz       what it is called, its clock's rate                 family, chip   its chip's family (gowin.js) and the chip for the tools
//   loader         openFPGALoader's name for it                       standard(pin)  a pin's I/O standard, where it is not 3.3 V
//   picture        its size; every place below is on it                power          the header's places that feed the breadboard
//   headers        those one wires to, the first filled first: { name, edge, at: its first pin's place, step: to the next, pins: as printed }
//   onboard        what it has on its own pins: { is, pin, name, at }, is: 'clock', 'button', 'led', 'colour' (a WS2812), 'tx', 'rx';
//                  low: 1: lit, or pressed, at 0
// Another family of chips is a file as gowin.js, its tools in engine/tools.js and their package in build.mjs.
import { bitsOf } from '../engine/ports.js';
import tangnano20k from './tangnano20k.js';

const DIR = { led: 'out', colour: 'out', tx: 'out' }, POWER = /^(GND|VCC|VIN|NC|\d+V\d*)$/;
/** A board as the app uses it. A pin is its name on the package ('73'), a power pin its place on the header ('J5-1'). */
export function board(b) {
  const list = b.onboard.map(o => ({ dir: DIR[o.is] || 'in', ...o })), of = is => list.filter(o => o.is === is);
  const header = b.headers.flatMap(h => h.pins.split(',').map((g, i) => { const power = POWER.test(g); return { id: power ? `${h.name}-${i + 1}` : g, g, h: h.name, n: i + 1, power, at: [h.at[0] + i * h.step[0], h.at[1] + i * h.step[1]] }; }));
  const onboard = Object.fromEntries(list.map(o => [o.pin, o])), key = k => (o, i) => Object.assign(o, { key: `${k}${i}` });
  return { ...b, mhz: b.hz / 1e6, header, onboard, leds: of('led').map(key('led')), buttons: of('button').map((o, i) => key('s')(o, i + 1)), clock: of('clock')[0], clocks: of('clock'), tx: of('tx')[0], rx: of('rx')[0], colour: of('colour')[0],
    /** The headers' pins free for the bench (those of the board's own LEDs are not). */
    free: header.filter(p => !p.power && !onboard[p.id]).map(p => p.id) };
}
/** By the name a project keeps: never change one. */
export const BOARDS = {};
/** One more board, by its name. */
export const add = (id, b) => { BOARDS[id] = { ...board(b), id }; };
add('tangnano20k', tangnano20k);
export const FIRST = Object.keys(BOARDS)[0], boardOf = id => BOARDS[id] || BOARDS[FIRST];

/** Which of the board's own pins a port's name asks for, one for each bit; any: or another of them. */
function wanted(name, { clock, mhz, buttons, leds, tx, rx, colour }) {
  const is = (re, l, any) => (new RegExp(re, 'i').test(name) ? { l: l.filter(Boolean).map(o => o.pin), any } : null);
  return is(`^(sys_?|i_?)?(clk|clock)(_?${mhz}m?(hz)?|_i|_in)?$`, [clock]) || buttons.map((o, i) => is(`^(s${i + 1}|btn_?s?${i + 1}|key_?${i + 1}|button${i + 1})$`, [o])).find(Boolean) || is('^(rst|reset|btn|button|key)$', buttons, true)
    || is('^(on_?board_?)?(o_)?leds?(_n)?$', leds) || is('^(uart_?)?tx(d|_o|_pin)?$|^uart_tx.*', [tx]) || is('^(uart_?)?rx(d|_i|_pin)?$|^uart_rx.*', [rx]) || is('^(ws2812b?|rgb_led|ws_?(data|din|led)?|neopixel)$', [colour]);
}
/** The pins with the ports of a design that changed: those kept keep theirs, the new get the board's own by their name (a clock,
 *  a button, the LEDs, the serial port), else the next free one of the header. */
export function assign(ports, before = {}, on = boardOf()) {
  const pins = {}, bits = ports.flatMap(p => bitsOf(p));
  for (const b of bits) if (before[b]) pins[b] = before[b];
  const used = new Set(Object.values(pins)), take = (b, pin) => { if (pin && !used.has(pin)) { pins[b] = pin; used.add(pin); return true; } return false; };
  for (const p of ports) {
    const w = wanted(p.name, on); if (!w?.l.length || bitsOf(p).length > w.l.length || on.onboard[w.l[0]].dir !== (p.dir === 'inout' ? 'out' : p.dir)) continue;
    bitsOf(p).forEach((b, i) => { if (!pins[b]) w.l.slice(i, w.any ? undefined : i + 1).some(x => take(b, x)); });
  }
  for (const b of bits) if (!pins[b]) on.free.some(x => take(b, x));
  return pins;
}
