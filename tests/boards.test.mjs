// The boards: all there, their pins and their places right, the ideas to start from working on each, and what they have of their own.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import esbuild from 'esbuild';
import { BOARDS, FIRST, assign, boardOf } from '../boards/index.js'; import { FAMILIES } from '../boards/families.js'; import { PARTS } from '../parts/index.js'; import { check } from '../engine/compile.js'; import { Runner } from '../engine/runner.js'; import { bitsOf } from '../engine/ports.js'; import { bench, yosys } from './lib.mjs';
const { outputFiles: [o] } = await esbuild.build({ entryPoints: ['web/samples.js'], bundle: true, write: false, format: 'esm', loader: { '.v': 'text' } }), { SAMPLES, benchOf, ideas, ported } = await import(`data:text/javascript;base64,${Buffer.from(o.text).toString('base64')}`);
const all = Object.values(BOARDS), P = (name, dir, w = 1) => ({ name, dir, w, ...(w > 1 && { vec: true }) });

test('46 more boards, each whole', () => {
  assert.equal(all.length, 47); assert.equal(FIRST, 'tangnano20k');
  for (const b of all) {
    assert.ok(b.name && b.maker && b.hz >= 8e6 && b.clock && FAMILIES[b.family.id] === b.family && b.picture.w && b.chip.device && b.chip.pkg, b.id); assert.ok(fs.existsSync(`boards/${b.id}.svg`) || fs.existsSync(`boards/pictures/${b.id}.svg`), b.id);
    const ids = b.header.map(p => p.id), inside = ([x, y]) => x >= 0 && x <= b.picture.w && y >= 0 && y <= b.picture.h; assert.equal(new Set(ids).size, ids.length, b.id); if (b.free.length) assert.ok(ids.includes(b.power.vcc) && ids.includes(b.power.gnd), b.id);
    for (const p of [...b.header, ...b.leds, ...b.buttons, ...b.switches, ...b.parts.filter(p => p.at)]) assert.ok(inside(p.at), `${b.id} ${p.id || p.name} ${p.at}`); for (const d of b.digits) assert.ok(inside(d.box) && d.segs.length >= 7 && d.segs.every(Boolean), b.id);
    for (const p of b.parts) { assert.ok(PARTS[p.type], p.type); for (const [l, pin] of Object.entries(p.links)) assert.ok(l in PARTS[p.type].legs && pin, `${b.id} ${p.id}.${l}`); }
    const svg = fs.readFileSync(fs.existsSync(`boards/${b.id}.svg`) ? `boards/${b.id}.svg` : `boards/pictures/${b.id}.svg`, 'utf8'); assert.ok(!/undefined|NaN|<script|href="http/.test(svg), b.id);
  }
  // (as their makers' files say: one of each kind looked up)
  const pin = (id, n) => { const b = BOARDS[id], x = b.onboard[Object.keys(b.onboard).find(k => b.onboard[k].name === n)]; return x?.pin; };
  assert.deepEqual([pin('basys3', 'LED0'), pin('basys3', 'SW15'), pin('basys3', 'BTN0'), BOARDS.basys3.clock.pin, pin('icebreaker', 'BTN_N'), pin('ulx3s', 'LED7'), pin('de10-lite', 'LED9'), pin('tangnano9k', 'LED_N0')], ['U16', 'R2', 'U18', 'W5', '10', 'H3', 'PIN_B11', '10']);
});
test('a design’s signals on each board: its clock, its LEDs, no pin twice; the pins for its maker’s tools', () => {
  const ports = [P('clk', 'in'), P('led', 'out', 4), P('btn', 'in'), P('sw', 'in', 2), P('hsync', 'out'), P('vsync', 'out'), P('rgb', 'out', 3), P('scl', 'out'), P('sda', 'inout')];
  for (const b of all) {
    const m = assign(ports, {}, b), l = Object.values(m); assert.equal(new Set(l).size, l.length, b.id); assert.equal(m.clk, b.clock.pin, b.id); if (b.leds.length) assert.equal(b.onboard[m['led[0]']].is, 'led', b.id); if (b.switches.length) assert.equal(b.onboard[m['sw[0]']].is, 'switch', b.id); if (b.buttons.length) assert.equal(b.onboard[m.btn].is, 'button', b.id);
    if (b.free.length) for (const n of ['scl', 'sda']) assert.ok(b.free.includes(m[n]), `${b.id} ${n}`); if (b.parts.some(p => p.id === 'vga')) assert.equal(m.hsync, b.parts.find(p => p.id === 'vga').links.HS, b.id);
    const text = b.family.constraints(b, ports, m); for (const x of ports.flatMap(bitsOf)) if (m[x]) { assert.ok(text.includes(m[x]), `${b.id} ${x}`); assert.ok(text.includes(x) || text.includes(x.replace('[', '<').replace(']', '>')), `${b.id} ${x}`); } assert.ok(!/undefined|NaN/.test(text), b.id);
  }
});
const on = async (k, id) => { const b = boardOf(id), s = SAMPLES[k], files = s.files.map(([name, t]) => ({ name, text: ported(t, b) })), c = check(files); assert.deepEqual(c.diags, [], `${k} on ${id}`); const { parts, wires } = benchOf(s, b), pins = assign(c.ports, {}, b, new Set(Object.values(wires))), links = Object.fromEntries(Object.entries(wires).map(([w, x]) => [w, pins[x]]));
  for (const [w, pin] of Object.entries(links)) assert.ok(b.free.includes(pin), `${k} on ${id}: ${w} on ${pin}`);
  const r = await Runner.start({ files, top: c.top, ports: c.ports }, { board: id, pins, parts, links, baud: 115200, state: {} }, yosys); assert.deepEqual(r.warnings, [], `${k} on ${id}`);
  return Object.assign(r, { for: ms => { let f; const d = {}, l = {}; for (let t = 0; t < ms; t += 10) { r.rate = 1e9; f = r.tick(10, 1e9); for (const [q, v] of Object.entries(f.d)) d[q] = q === 'tx' ? (d.tx || '') + v : v; for (const [q, v] of Object.entries(f.l)) if (v > 0) l[q] = Math.max(l[q] || 0, v); if (f.vga) d.vga = f.vga; } return { ...f, d, lit: l }; } }); };
test('the first idea blinks on every board', async () => {
  for (const b of all) { const r = await on('blank', b.id), half = 2 ** 24 / b.hz * 1000, lamp = b.lights[0] && b.leds.find(o => o.pin === b.lights[0]).key; if (!lamp) continue; const a = r.for(half * 0.9).lit, c = r.for(half * 0.6).lit; assert.ok(!a[lamp] && c[lamp] === 1 && Object.keys(c).length === 1, `${b.id} ${JSON.stringify([a, c])}`); }
});
test('all ideas on boards of every kind', async () => {
  for (const id of ['basys3', 'icebreaker', 'de10-nano', 'cora-z7', 'tangnano9k', 'cmod-s6']) {
    const b = boardOf(id), l = ideas(b).map(([k]) => k); assert.equal(l.includes('pong'), b.hz >= 20e6); assert.equal(l.includes('rainbow'), false);
    const k = await on('knight', id); assert.ok(Object.keys(k.for(900).lit).length >= Math.min(4, b.lights.length), id); if (b.buttons.length) { const at = k.for(10); k.set('s1', 0, 1); k.for(300); k.set('s1', 0, 0); assert.ok(at); }
    if (!b.free.length) continue; const t = await on('tune', id), hz = t.for(300).d[1]; assert.ok(Math.abs(hz - 261.6) < 2, `${id} ${hz}`);
    assert.deepEqual((await on('hello', id)).for(250).d[1].lines.map(x => x.trim()), ['Hello', 'from Verilog'], id); const c = await on('count', id); assert.equal(c.for(700).lit['1.b'], 1, id);
    if (b.tx) { const s = await on('shout', id); s.for(10); s.type('one after the other, 40 letters or so!\n'); assert.equal(s.for(40).d.tx, 'ONE AFTER THE OTHER, 40 LETTERS OR SO!\n', id); }
  }
});
test('a board’s own monitor, digits, switches, display and knob', async () => {
  for (const id of ['basys3', 'de1-soc', 's3-starter', 'nexys2']) { const r = await on('pong', id), f = r.for(60); assert.equal(f.d.vga.id, 'vga', id); const px = f.d.vga.px, white = []; for (let x = 0; x < 640; x++) if (px[448 * 640 + x] >>> 0 === 0xFFFFFFFF) white.push(x); assert.equal(white.length, 90, id); }
  // four digits taking turns, 1 2 3 4, and the point of one of them; what a switch and a button do
  const four = 'module top(input clk, input [3:0] sw, input btn, output reg [6:0] seg, output dp, output [3:0] an, output [1:0] led);\n  reg [13:0] n = 0; always @(posedge clk) n <= n + 1;\n  assign an = ~(4\'d1 << n[13:12]); assign dp = n[13:12] != 2;\n  always @* case (n[13:12]) 0: seg = ~7\'h66; 1: seg = ~7\'h4F; 2: seg = ~7\'h5B; default: seg = ~7\'h06; endcase\n  assign led = {btn, sw[3] ^ sw[0]};\nendmodule';
  const r = await bench(four, [], {}, { board: 'basys3' }), B3 = BOARDS.basys3, x = B3.digits.map(d => B3.names.an.indexOf(d.sel)); assert.deepEqual(x, [3, 2, 1, 0]); let f = r.run(20); const read = i => 'abcdefg'.split('').reduce((a, s, k) => a | (f.l[`dg${i}.${s}`] > 0.2 ? 1 << k : 0), 0); assert.deepEqual([0, 1, 2, 3].map(read), [0x06, 0x5B, 0x4F, 0x66]); assert.deepEqual([0, 1, 2, 3].map(i => f.l[`dg${i}.dp`] > 0.2), [false, true, false, false]);
  assert.deepEqual([f.l.led0, f.l.led1], [0, 0]); r.set('w3', 0, 1); r.set('s1', 0, 1); f = r.run(20); assert.deepEqual([f.l.led0, f.l.led1], [1, 1]); r.set('w0', 0, 1); assert.equal(r.run(20).l.led0, 0);
  // each digit its own wires, lit at 0; buttons 0 when pressed
  const h = await bench('module top(input clk, input btn, output [7:0] hex0, output led); assign hex0 = 8\'h24; assign led = btn; endmodule', [], {}, { board: 'de10-lite' }); f = h.run(20); const at = BOARDS['de10-lite'].digits.findIndex(d => d.segs[0] === BOARDS['de10-lite'].names.hex0[0]); assert.deepEqual('a,b,c,d,e,f,g,dp'.split(',').map(s => f.l[`dg${at}.${s}`]), [1, 1, 0, 1, 1, 0, 1, 1]); assert.equal(f.l.led0, 1); h.set('s1', 0, 1); assert.equal(h.run(20).l.led0, 0);
  // the Spartan-3E board's text display and its knob
  const lcd = SAMPLES.hello.files[0][1], b = boardOf('s3e-starter'), c = check([{ name: 'top.v', text: ported(lcd, b) }]), g = await bench(ported(lcd, b), [], {}, { board: 's3e-starter' }); assert.ok(c.top); assert.deepEqual(g.run(250).d.lcd.lines.map(s => s.trim()), ['Hello', 'from Verilog']);
  const k = await bench('module top(input clk, input rot_a, input rot_b, input rot_center, output reg [7:0] led = 0); reg [1:0] p = 3; always @(posedge clk) begin p <= {rot_a, rot_b}; if (p == 3 && {rot_a, rot_b} == 1) led <= led + 1; if (p == 3 && {rot_a, rot_b} == 2) led <= led - 1; if (!rot_center) led <= 8\'hF0; end endmodule', [], {}, { board: 's3e-starter' }); k.run(20); for (let i = 0; i < 3; i++) k.turn('knob', 1); f = k.run(100); assert.deepEqual([0, 1, 2].map(i => f.l[`led${i}`]), [1, 1, 0]); k.set('knob', 0, 1); assert.equal(k.run(20).l.led7, 1);
});
