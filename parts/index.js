// The bench's parts, in the order they are offered. A part is one file here and its line below: nothing else in the app knows it by name.
//
// What a part says of itself, asked of all:
//   name, group    what it is called, and the heading it is offered under        icon   its picture there (24 x 24, strokes)
//   rows, wide     its height in rows of holes; wide: across the middle          legs   { name: [side: 'L', 'R', or '' its own, row] }
//   dir            'out' the design drives it, 'in' it drives the design, 'io' both ways, 'any' it only listens (a probe); or each leg's: { name: … }
//   volts          the legs that carry a voltage: 12 bits in its circuit, a level elsewhere
//   label(leg)     the leg's name, where the part's own drawing has it     hint   a line on what it is, in the list
//   svg(p, pen, state)     [what lies under the wires, the part itself] as SVG text; pen: kit.js. data-lv="id.key" on what shines with a light
// and only where it has any: its settings, kept with the project
//   low            [text for 1, text for 0]: offers that choice, kept as p.low    colors  true: offers a colour, kept as p.color
//   fresh(n)       those of a new one, the n-th of its kind                       keep(p) those read from a file, checked
//   title(p), wire(p, leg)     its name and its wires' colour, when they follow them
//   pull(p)        true: its legs need a pull-up on the real board
//   bus(find)      which signals fit its legs, by their names: find.bus, find.one, find.take (web/bench.js, busFor)
// what it sees of the design, in the engine (w: engine/runner.js, wire)
//   watch(p, w)    w.light(key, leg, low); w.pair(key, leg, low, leg, low): lit while both are; w.listen(hz => ({ edge(leg, level, cycle),
//                  state(cycle) })): each change of its legs; w.video(hs, vs, colours); w.probe(make): an instrument (engine/scope.js)
//   circuit(p)     its name in circuits/ (a chip, a sensor): Verilog with its legs as ports, put in the design's netlist, so that it answers
//                  at once; ctl(p, state): its input _ctl; floats: what its inputs on nothing read (1, else 0); its outputs s_… come to paint
//   paint(el, v, level, p)     each frame, on the page: v, what its state() gave when it changed; level(key), a light's, 0 to 1
//   tone           true: its state is a sound, in Hz                              panel   its large screen (web/panels.js)
// what a finger does to it: its state is a number, 0 at rest
//   press(state, down, i)      the state after a finger goes down or up; at(x, y): which of its keys (i) is there, -1 none
//   drive(p, state, w)         the state put on its legs: w.set(leg, level)
//   dial           its sliders: [{ name, min, max, step, start, say(v) }…]: its state is then where they are, [v…], kept with the project
//   steps(d)       a knob's turn by one, or what its panel sends: [[seconds, leg, level]…]                 stays   true: the state stays when the run stops
//   deck(p, sig)   its buttons under the bench: [['p' press, '+' or '-' turn; label, small text]…]
//   hidden         true: not offered, a board's own (boards/)
//   dot(p, wired), mini(p)     itself on the strip over the code
import led from './led.js';
import rgb from './rgb.js';
import bar from './bar.js';
import strip from './strip.js';
import matrix from './matrix.js';
import button from './button.js';
import slide from './switch.js';
import dip from './dip.js';
import keypad from './keypad.js';
import keyboard, { keyboardport } from './keyboard.js';
import encoder from './encoder.js';
import seg7 from './seg7.js';
import seg4 from './seg4.js';
import lcd, { lcdport } from './lcd.js';
import oled from './oled.js';
import vga, { vgaport } from './vga.js';
import buzzer from './buzzer.js';
import servo from './servo.js';
import stepper from './stepper.js';
import logicprobe from './probe.js';
import voltmeter from './voltmeter.js';
import scope from './scope.js';
import lm75 from './lm75.js';
import { dht11, dht22 } from './dht.js';
import sonar from './sonar.js';
import pir from './pir.js';
import { ldr, pot, thermistor } from './volts.js';
import { ad1, compare, da2, fgen, rc, ticker } from './analog.js';
import sdcard from './sdcard.js';
import { CHIPS } from './chips.js';

/** By the name a project keeps: never change one. */
export const PARTS = { led, rgb, bar, strip, matrix, button, switch: slide, dip, keypad, keyboard, encoder, seg7, seg4, lcd, oled, vga, buzzer, servo, stepper, logicprobe, voltmeter, scope, lm75, dht11, dht22, sonar, pir, pot, ldr, thermistor, ad1, da2, compare, rc, fgen, ticker, sdcard, vgaport, lcdport, keyboardport, ...CHIPS };
/** A part's state as its file reads it: a number, or where its sliders are, those never moved at their start. */
export const stateOf = (P, s) => (P.dial ? P.dial.map((d, i) => s?.[i] ?? d.start) : s || 0);
export const legDir = (type, leg) => { const d = PARTS[type].dir; return typeof d === 'string' ? d : d[leg]; };
