// The Tang Nano 20K and the bench's parts, as both the screens and the engine know them. A pin is its number on the package
// ('73'); a power pin its place on the header ('J5-1').
export const CLOCK = 27e6;
export const J5 = '5V,GND,76,80,42,41,56,54,51,48,55,49,86,79,GND,3V3,72,71,53,52'.split(',');
export const J6 = '73,74,75,85,77,15,16,27,28,25,26,29,30,31,17,20,19,18,3V3,GND'.split(',');
const isPin = g => /^\d+$/.test(g);
/** The headers' places: { id, g: what is printed, h: the header, n: 1 to 20 }. */
export const HEADER = [['J5', J5], ['J6', J6]].flatMap(([h, l]) => l.map((g, i) => ({ id: isPin(g) ? g : `${h}-${i + 1}`, g, h, n: i + 1 })));
export const LEDS = ['15', '16', '17', '18', '19', '20'];
/** What the board itself has on its pins: dir, the design's side. */
export const ONBOARD = { 4: { name: '27 MHz clock', dir: 'in' }, 88: { name: 'Button S1', dir: 'in' }, 87: { name: 'Button S2', dir: 'in' }, 69: { name: 'Serial out (TX)', dir: 'out' }, 70: { name: 'Serial in (RX)', dir: 'in' }, 79: { name: 'Colour LED (WS2812)', dir: 'out' },
  ...Object.fromEntries(LEDS.map((p, i) => [p, { name: `LED${i}`, dir: 'out' }])) };
/** The header's pins free for the bench (the board's LEDs' and its colour LED's are not). */
export const FREE = [...J6, ...J5].filter(g => isPin(g) && !ONBOARD[g]);
export const ALLPINS = [...Object.keys(ONBOARD), ...FREE];

const L = (side, names, at = 0) => Object.fromEntries(names.map((n, i) => [n, [side, at + i]]));
const R4 = ['R1', 'R2', 'R3', 'R4'], C4 = ['C1', 'C2', 'C3', 'C4'], N8 = [0, 1, 2, 3, 4, 5, 6, 7];
/** The parts: rows on the breadboard; wide: across its middle; legs: { name: [side ('' its own), row] }; dir: the design drives them
 *  ('out') or reads them ('in'), each leg's or all's; a probe goes on 'any'. */
export const PARTS = {
  led: { name: 'LED', rows: 2, legs: { A: ['', 0] }, dir: 'out', light: 1 },
  rgb: { name: 'RGB LED', rows: 4, legs: L('', ['R', 'G', 'B']), dir: 'out', light: 1 },
  bar: { name: 'LED bar', rows: 8, wide: 1, legs: L('L', N8), dir: 'out', light: 1 },
  strip: { name: 'Colour strip', rows: 2, wide: 1, legs: { DIN: ['L', 0] }, dir: 'out' },
  matrix: { name: 'LED matrix', rows: 8, wide: 1, legs: { ...L('L', N8.map(i => `ROW${i}`)), ...L('R', N8.map(i => `COL${i}`)) }, dir: 'out' },
  button: { name: 'Button', rows: 3, legs: { Y: ['', 2] }, dir: 'in' },
  switch: { name: 'Slide switch', rows: 3, legs: { Y: ['', 1] }, dir: 'in' },
  dip: { name: 'DIP switch', rows: 8, wide: 1, legs: L('L', N8), dir: 'in' },
  keypad: { name: 'Keypad', rows: 9, wide: 1, legs: { ...L('L', R4, 1), ...L('R', C4, 1) }, dir: { ...Object.fromEntries(R4.map(k => [k, 'in'])), ...Object.fromEntries(C4.map(k => [k, 'out'])) } },
  encoder: { name: 'Knob', rows: 4, legs: L('', ['A', 'B', 'SW']), dir: 'in' },
  seg7: { name: '7-segment digit', rows: 5, wide: 1, legs: { ...L('L', ['a', 'b', 'c', 'd']), ...L('R', ['e', 'f', 'g', 'dp']) }, dir: 'out', light: 1 },
  seg4: { name: '4-digit display', rows: 8, wide: 1, legs: { ...L('L', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp']), ...L('R', ['D1', 'D2', 'D3', 'D4'], 2) }, dir: 'out' },
  lcd: { name: 'Text display', rows: 6, wide: 1, legs: { ...L('L', ['RS', 'E'], 1), ...L('R', ['D4', 'D5', 'D6', 'D7'], 1) }, dir: 'out' },
  oled: { name: 'OLED screen', rows: 6, wide: 1, legs: L('L', ['SCL', 'SDA'], 2), dir: 'out' },
  vga: { name: 'VGA monitor', rows: 8, wide: 1, legs: { ...L('L', ['HS', 'VS', 'R1', 'R0']), ...L('R', ['G1', 'G0', 'B1', 'B0']) }, dir: 'out' },
  buzzer: { name: 'Buzzer', rows: 3, legs: { A: ['', 0] }, dir: 'out' },
  servo: { name: 'Servo', rows: 4, legs: { SIG: ['', 1] }, dir: 'out' },
  scope: { name: 'Oscilloscope', rows: 8, wide: 1, legs: { CH1: ['L', 7], CH2: ['R', 7] }, dir: 'any' },
};
export const legDir = (type, leg) => { const d = PARTS[type].dir; return typeof d === 'string' ? d : d[leg]; };

/** A port's bits, as they are written in the code: 'clk', or 'led[5]' … 'led[0]' (lowest first). */
export const bitsOf = p => (p.w === 1 && !p.vec ? [p.name] : Array.from({ length: p.w }, (_, i) => `${p.name}[${(p.lsb || 0) + i}]`));
export const baseOf = bit => bit.replace(/\[\d+\]$/, '');
export const activeLow = name => /^n?(rst|reset|cs|key|btn)_?n$|^nrst$|_(n|l|b)$/i.test(name);

const NAMED = [[/^(sys_?|i_?)?(clk|clock)(_?27m?(hz)?|_i|_in)?$/i, ['4']], [/^(s1|btn_?s?1|key_?1|button1)$/i, ['88']], [/^(s2|btn_?s?2|key_?2|button2)$/i, ['87']], [/^(rst|reset|btn|button|key)$/i, ['88', '87']],
  [/^(on_?board_?)?(o_)?leds?(_n)?$/i, LEDS], [/^(uart_?)?tx(d|_o|_pin)?$|^uart_tx.*/i, ['69']], [/^(uart_?)?rx(d|_i|_pin)?$|^uart_rx.*/i, ['70']], [/^(ws2812b?|rgb_led|ws_?(data|din|led)?|neopixel)$/i, ['79']]];
/** The pins with the ports of a design that changed: those kept keep theirs, the new get the board's own by their name (a clock,
 *  a button, the LEDs, the serial port), else the next free one of the header. */
export function assign(ports, before = {}) {
  const pins = {}, bits = ports.flatMap(p => bitsOf(p).map(b => ({ b, p })));
  for (const { b } of bits) if (before[b]) pins[b] = before[b];
  const used = new Set(Object.values(pins)), take = (b, pin) => { if (pin && !used.has(pin)) { pins[b] = pin; used.add(pin); return true; } return false; };
  for (const p of ports) { const m = NAMED.find(([re]) => re.test(p.name)); if (!m || bitsOf(p).length > m[1].length) continue; if (ONBOARD[m[1][0]].dir !== (p.dir === 'inout' ? 'out' : p.dir)) continue; bitsOf(p).forEach((b, i) => { if (!pins[b]) m[1].slice(i, m[1].length > 2 ? i + 1 : undefined).some(x => take(b, x)); }); }
  for (const { b } of bits) if (!pins[b]) FREE.some(x => take(b, x));
  return pins;
}

/** The constraints file: each bit its pin, 3.3 V, an input its pull. */
export function cst(ports, pins, pulls = {}) {
  const out = ['// Tang Nano 20K, written by Pocket FPGA bench'];
  for (const p of ports) for (const b of bitsOf(p)) if (pins[b]) {
    const pull = p.dir === 'in' && pins[b] !== '4' ? ` PULL_MODE=${pulls[b] ?? activeLow(p.name) ? 'UP' : 'DOWN'}` : p.dir === 'inout' ? ' PULL_MODE=UP' : '';
    out.push(`IO_LOC "${b}" ${pins[b]};`, `IO_PORT "${b}" IO_TYPE=LVCMOS33${pull};`);
  }
  return `${out.join('\n')}\n`;
}
export const KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
