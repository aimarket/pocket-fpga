// The boards. The first is a new project's: a file here, tangnano20k.js, its picture beside it. The others are more.json and pictures/, made
// from Silinx's by make.mjs; one it does not know is a file as the first and an add() below.
//
// What a board says of itself:
//   name, hz       what it is called, its clock's rate                 family, chip   its chip's family (families.js) and the chip for the tools
//   loader         openFPGALoader's name for it                        standard, odd  its pins' voltage standard; { pin: another }
//   picture        its size; every place below is on it                power          the header's places that feed the breadboard, where it has any
//   headers        those one wires to, the first filled first: { name, edge, at: its first pin's place, step: to the next, pins: as printed },
//                  or { name: [[pin, or '' for a supply, what is printed, its number there, x, y]…] }
//   onboard        what it has on its own pins: { is, pin, name, at, w, h }, is: 'clock', 'button', 'switch', 'led', 'colour' (a WS2812), 'tx',
//                  'rx', 'part' (of a part or a digit below); low: 1: lit, or pressed, at 0
//   digits         its displays' digits: { box, segs: a to g and the point's pins, low, sel: the pin that enables it, selLow }
//   parts          the parts (parts/) it has: { id, type, name, at, w: how wide there, links: { leg: pin } }
//   names          its makers' own names for its pins, { name: [pin…] }: a port so named gets them
import { bitsOf } from '../engine/ports.js';
import { fit } from '../parts/fit.js';
import { FAMILIES } from './families.js';
import MORE from './more.json' with { type: 'json' };
import tangnano20k from './tangnano20k.js';

const DIR = { led: 'out', colour: 'out', tx: 'out' }, POWER = /^(GND|VCC|VIN|NC|\d+V\d*)$/;
/** A board as the app uses it. A pin is its name on the package ('73'), a power pin its place on the header ('J5-1'). */
export function board(b) {
  const list = b.onboard.map(o => ({ dir: DIR[o.is] || 'in', ...o })), of = is => list.filter(o => o.is === is), names = b.names || {};
  const header = Array.isArray(b.headers) ? b.headers.flatMap(h => h.pins.split(',').map((g, i) => { const power = POWER.test(g); return { id: power ? `${h.name}-${i + 1}` : g, g, h: h.name, n: i + 1, power, at: [h.at[0] + i * h.step[0], h.at[1] + i * h.step[1]] }; }))
    : Object.entries(b.headers).flatMap(([h, l]) => l.map(([pin, g, n, ...at]) => ({ id: pin || `${h}-${n}`, g, h, n, power: !pin, at })));
  const onboard = {}; for (const o of list) onboard[o.pin] ||= o; const key = k => (o, i) => Object.assign(o, { key: `${k}${i}`, label: o.name.replace(/^Button /, '') });
  const leds = of('led').map(key('led')), buttons = of('button').map((o, i) => key('s')(o, i + 1)), switches = of('switch').map(key('w')), pins = l => l.map(o => o.pin), first = (re, l) => { const n = Object.keys(names).find(x => re.test(x) && names[x].some(p => l.some(o => o.pin === p))); return n ? names[n].filter(p => l.some(o => o.pin === p)) : pins(l); };
  const family = FAMILIES[b.family] || b.family; return { digits: [], parts: [], ...b, family, no: family.no || family.lacks?.(b.chip) || '', names, mhz: b.hz / 1e6, header, headers: [...new Set(header.map(p => p.h))].map(name => ({ name, edge: Array.isArray(b.headers) && b.headers.find(h => h.name === name).edge })), onboard, leds, buttons, switches,
    lights: first(/^led(_n)?$/, leds), keys: first(/^btn(_n)?$/, buttons), levers: pins(switches), clock: of('clock')[0], clocks: of('clock'), tx: of('tx')[0], rx: of('rx')[0], colour: of('colour')[0],
    standardOf: pin => b.odd?.[pin] || b.standard || 'LVCMOS33',
    /** The headers' pins free for the bench (those of the board's own parts are not). */
    free: header.filter(p => !p.power && !onboard[p.id]).map(p => p.id) };
}
/** By the name a project keeps: never change one. */
export const BOARDS = {};
/** One more board, by its name. */
export const add = (id, b) => { BOARDS[id] = { ...board(b), id }; };
add('tangnano20k', { ...tangnano20k, maker: 'Sipeed' }); for (const [id, b] of Object.entries(MORE)) add(id, b);
export const FIRST = Object.keys(BOARDS)[0], boardOf = id => BOARDS[id] || BOARDS[FIRST];

const PART = /sync|rgb|vga|clk|sck|scl|sda|mosi|miso|^cs|_cs|tx|rx|pwm|buzz|servo|lcd|oled|seg|dig|^an$|^col|^row|echo|trig|step|data/i;   // (a signal for something wired, not for a switch or an LED)
/** Which of the board's own pins a port's name asks for, one for each bit; any: or another of them. */
function wanted(name, { clock, mhz, buttons, keys, lights, levers, digits, names, tx, rx, colour }) {
  const own = Object.keys(names).find(n => n === name.toLowerCase()), one = o => (o ? [o.pin] : []), is = (re, l, any) => (new RegExp(re, 'i').test(name) ? { l, any } : null);
  return (own && { l: names[own] }) || is(`^(sys_?|i_?|m)?(clk|clock)(_?${mhz}m?(hz)?|_i|_in)?$`, one(clock)) || buttons.map((o, i) => is(`^(s${i + 1}(_n)?|btn_?s?${i + 1}|key_?${i + 1}|button${i + 1})$`, one(o))).find(Boolean) || is('^(rst|reset|btn|button|key)s?(_?n)?$', keys, true)
    || is('^(on_?board_?)?(o_)?leds?(_n)?$', lights) || is('^(i_)?(sw|switch|switches|dip)(_n)?$', levers) || (digits.length && !names.seg && is('^(seg|hex|segments?|display)(_n)?$', digits[0].segs)) || is('^(uart_?)?tx(d|_o|_pin)?$|^uart_tx.*', one(tx)) || is('^(uart_?)?rx(d|_i|_pin)?$|^uart_rx.*', one(rx)) || is('^(ws2812b?|rgb_led|ws_?(data|din|led)?|neopixel)$', one(colour));
}
/** The pins with the ports of a design that changed: those kept keep theirs, the new get the board's own by their name (a clock,
 *  a button, the LEDs, the serial port, a display), else, where the board has switches, those and its LEDs, else the next free one of
 *  its headers. bench: the bits meant for the bench's parts, those get a header's. */
export function assign(ports, before = {}, on = boardOf(), bench = new Set()) {
  const pins = {}, bits = ports.flatMap(p => bitsOf(p)), dirOf = p => (p.dir === 'inout' ? 'out' : p.dir), fits = (p, pin) => !on.onboard[pin] || on.onboard[pin].dir === dirOf(p);
  for (const b of bits) if (before[b]) pins[b] = before[b];
  const used = new Set(Object.values(pins)), take = (b, pin) => { if (pin && !used.has(pin)) { pins[b] = pin; used.add(pin); return true; } return false; }, rest = ports.filter(p => !bitsOf(p).some(b => bench.has(b)));
  for (const p of ports) {
    const w = wanted(p.name, on); if (!w?.l.length || !fits(p, w.l[0])) continue;
    bitsOf(p).forEach((b, i) => { if (!pins[b] && !bench.has(b)) w.l.slice(i, w.any ? undefined : i + 1).some(x => take(b, x)); });
  }
  for (const q of on.parts) if (q.type !== 'encoder') { const m = fit(q.type, rest.filter(p => !bitsOf(p).some(b => pins[b])), undefined, false)?.map; if (m && Object.keys(q.links).slice(0, 2).every(l => m[l])) for (const [l, b] of Object.entries(m)) if (!pins[b]) take(b, q.links[l]); }
  if (on.levers.length) for (const p of rest) if (!PART.test(p.name)) { const l = (p.dir === 'in' ? [...on.levers, ...on.keys] : p.dir === 'out' ? on.lights : []).filter(x => !used.has(x)), b = bitsOf(p).filter(x => !pins[x]); if (b.length === bitsOf(p).length && b.length <= l.length) b.forEach((x, i) => take(x, l[i])); }
  for (const b of bits) if (!pins[b]) on.free.some(x => take(b, x));
  // (a board with too few, or no headers: whatever of its own is left)
  for (const p of ports) for (const b of bitsOf(p)) if (!pins[b]) (p.dir === 'in' ? [...on.levers, ...on.keys] : on.lights).some(x => take(b, x));
  return pins;
}
