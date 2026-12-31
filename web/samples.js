// The ideas to start from: their files, their parts, and wires by the names in the code. Free to reuse with no conditions: samples/LICENSE (0BSD).
import blank from './samples/blank.v'; import knight from './samples/knight.v'; import count from './samples/count.v'; import keypad from './samples/keypad.v'; import pong from './samples/pong.v'; import shout from './samples/shout.v';
import hello from './samples/hello.v'; import tune from './samples/tune.v'; import breathe from './samples/breathe.v'; import rainbow from './samples/rainbow.v'; import counter from './samples/counter.v'; import counterTb from './samples/counter_tb.v';
const COLORS = ['red', 'yellow', 'green', 'blue', 'white'], bus = (id, legs, name) => Object.fromEntries(legs.map((l, i) => [`${id}.${l}`, `${name}[${i}]`])), SEG = 'a,b,c,d,e,f,g'.split(',');
const buttons = row => [{ id: 11, type: 'button', row, side: 'R' }, { id: 12, type: 'switch', row, side: 'L' }], hold = { '11.Y': 'all', '12.Y': 'hold' };
export const SAMPLES = {
  blank: { name: 'New idea', hint: 'One LED blinks, the rest is yours', files: [['top.v', blank]], parts: [], wires: {} },
  knight: { name: 'Running light', hint: 'LEDs, a button and a switch', files: [['top.v', knight]], parts: [...Array.from({ length: 8 }, (_, i) => ({ id: i + 1, type: 'led', color: COLORS[i % 5], row: 2 + (i >> 1) * 3, side: i & 1 ? 'R' : 'L' })), ...buttons(15)], wires: { ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`${i + 1}.A`, `ext[${i}]`])), ...hold } },
  count: { name: 'Counter', hint: 'A 7-segment display', files: [['top.v', count]], parts: [{ id: 1, type: 'seg7', row: 2, side: 'C' }, ...buttons(12)], wires: { ...bus(1, SEG, 'seg'), ...hold } },
  keypad: { name: 'Keypad', hint: 'Keys scanned, the last one shown', files: [['top.v', keypad]], parts: [{ id: 1, type: 'seg7', row: 2, side: 'C' }, { id: 2, type: 'keypad', row: 12, side: 'C' }], wires: { ...bus(1, SEG, 'seg'), ...bus(2, ['R1', 'R2', 'R3', 'R4'], 'row'), ...bus(2, ['C1', 'C2', 'C3', 'C4'], 'col') } },
  pong: { name: 'Pong', hint: 'A monitor and two buttons', least: 20e6, files: [['top.v', pong]], parts: [{ id: 1, type: 'vga', row: 2, side: 'C' }, { id: 2, type: 'button', row: 11, side: 'L' }, { id: 3, type: 'button', row: 11, side: 'R' }], wires: { '1.HS': 'hsync', '1.VS': 'vsync', '1.R1': 'rgb[2]', '1.G1': 'rgb[1]', '1.B1': 'rgb[0]', '2.Y': 'left', '3.Y': 'right' } },
  breathe: { name: 'Breathing light', hint: 'Seen on an oscilloscope', files: [['top.v', breathe]], parts: [{ id: 1, type: 'scope', row: 2, side: 'C' }, { id: 2, type: 'led', color: 'yellow', row: 12, side: 'L' }, { id: 3, type: 'led', color: 'blue', row: 12, side: 'R' }], wires: { '1.CH1': 'glow', '1.CH2': 'back', '2.A': 'glow', '3.A': 'back' } },
  tune: { name: 'Tune', hint: 'A buzzer you can hear', files: [['top.v', tune]], parts: [{ id: 1, type: 'buzzer', row: 3, side: 'L' }], wires: { '1.A': 'buzz' } },
  hello: { name: 'Hello', hint: 'Text on an LCD', files: [['top.v', hello]], parts: [{ id: 1, type: 'lcd', row: 2, side: 'C' }], wires: { '1.RS': 'lcd_rs', '1.E': 'lcd_e', ...bus(1, ['D4', 'D5', 'D6', 'D7'], 'lcd_d') } },
  shout: { name: 'Shout', hint: 'Talks back in the serial terminal', files: [['top.v', shout]], parts: [], wires: {} },
  rainbow: { name: 'Rainbow', hint: 'The colour LED on the board', needs: 'colour', files: [['top.v', rainbow]], parts: [], wires: {} },
  bench: { name: 'Test bench', hint: 'A counter checked by a simulation', files: [['counter.v', counter], ['counter_tb.v', counterTb]], parts: [], wires: {} },
};
/** The ideas a board can run: one may need a clock quick enough, or something the board has. */
export const ideas = on => Object.entries(SAMPLES).filter(([, s]) => on.hz >= (s.least || 0) && (!s.needs || on[s.needs]));
/** An idea's text for a board: written for one of 27 MHz, its buttons 1 when pressed and its LEDs lit at 0, the rest is said in it. */
export function ported(text, on) {
  let more = '', s = text.replace(/27_000_000/g, on.hz.toLocaleString('en').replace(/,/g, '_')).replace(/27 MHz/g, `${on.mhz} MHz`);
  if (on.leds.length && !on.leds.find(o => o.pin === on.lights[0]).low) s = s.replace(/output (wire|reg) +(\[5:0\]) led_n( = [^,\s]+)?(,?).*\n/, (_, kind, w, at = '', end) => { more += `  ${kind} ${w} led_n${at};\n  assign led = ~led_n;  // this board's LEDs light at 1\n\n`; return `output wire [5:0] led${end}  // on the board, 1 is lit\n`; });
  if (on.buttons[0]?.low) { const l = []; s = s.replace(/(input +wire +)(s[12])(,?)/g, (_, a, n, end) => { l.push(n); return `${a}${n}_n${end}`; }); if (l.length) more = `  wire ${l.map(n => `${n} = ~${n}_n`).join(', ')};  // this board's buttons are 0 when pressed\n\n${more}`; }
  return more ? s.replace(/^\);\n/m, `);\n${more}`) : s;
}
/** The parts and the wires of an idea on a board: not a monitor where the board has a socket for one, nor any where there is no header. */
export const benchOf = (s, on) => { const out = on.free.length ? s.parts.filter(p => !on.parts.some(q => q.type.startsWith(p.type))) : [], ids = out.map(p => String(p.id)); return { parts: structuredClone(out), wires: Object.fromEntries(Object.entries(s.wires).filter(([k]) => ids.includes(k.split('.')[0]))) }; };
