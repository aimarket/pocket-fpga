import { check } from '../engine/compile.js'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { bench } from './lib.mjs';
const src = n => fs.readFileSync(new URL(n, import.meta.url), 'utf8');

test('knight rider: LEDs in turn, the switch holds, the waves from the log and again', async () => {
  const parts = [0, 1, 2].map(i => ({ id: i + 1, type: 'led', color: 'red' })).concat({ id: 5, type: 'switch' });
  const r = await bench(src('../web/samples/knight.v'), parts, { '1.A': 'ext[0]', '2.A': 'ext[1]', '3.A': 'ext[2]', '5.Y': 'hold' });
  assert.deepEqual(r.check.diags, []); assert.deepEqual(r.warnings, []);
  let f = r.run(50); assert.equal(f.l['1.A'], 1); assert.equal(f.l['2.A'], 0); assert.equal(f.l.led0, 1); assert.equal(f.l.led1, 0);
  f = r.run(100); assert.equal(f.l['1.A'], 0); assert.equal(f.l['2.A'], 1);
  r.set(5, 0, 1); f = r.run(500); assert.equal(f.l['2.A'], 1); r.set(5, 0, 0);
  f = r.run(300); const w = r.waves(0, r.cycle), pos = w.rows.find(x => x.name === 'pos').e;
  assert.equal(w.exact, false); assert.deepEqual(pos.slice(0, 4), [0, 0, 2700000, 1]);
  const z = r.waves(2700000 - 3, 2700000 + 3), get = n => z.rows.find(x => x.name === n).e;
  assert.equal(z.exact, true); assert.deepEqual(get('pos'), [2699997, 0, 2700000, 1]); assert.deepEqual(get('tick'), [2699997, 0, 2699999, 1, 2700000, 0]);
  assert.deepEqual(get('cnt'), [2699997, 2699997, 2699998, 2699998, 2699999, 2699999, 2700000, 0, 2700001, 1, 2700002, 2]);
  // rewired while it runs: it goes on
  const before = r.cycle; r.wire({ ...r.bench, parts: [...parts, { id: 6, type: 'led' }], links: { ...r.bench.links, '6.A': r.pins['ext[3]'] } }); assert.equal(r.cycle, before);
  f = r.run(10); assert.ok(Object.values(f.l).filter(v => v === 1).length >= 1); assert.ok('6.A' in f.l);
});

test('keypad scanned, serial both ways, the colour LED', async () => {
  const r = await bench(`module top(input clk, output reg [3:0] col, input [3:0] row, output reg [7:0] key, output uart_tx, input uart_rx, output reg ws2812);
    reg [15:0] t = 0; always @(posedge clk) begin t <= t + 1; if (&t[11:0]) col <= ~(4'b1 << t[13:12]); if (t[11:0] == 2000 && row != 4'hF) key <= {row, col}; end
    initial begin col = 4'hF; key = 0; ws2812 = 0; end
    assign uart_tx = uart_rx;
    reg [5:0] n = 0; reg [4:0] b = 0; reg [11:0] gap = 0; wire [23:0] grb = 24'h2040FF;
    always @(posedge clk) if (gap != 0) begin gap <= gap - 1; ws2812 <= 0; end else begin ws2812 <= n < (grb[23-b] ? 21 : 10); if (n == 33) begin n <= 0; if (b == 23) begin b <= 0; gap <= 2000; end else b <= b + 1; end else n <= n + 1; end
  endmodule`, [{ id: 1, type: 'keypad' }], Object.fromEntries([1, 2, 3, 4].flatMap(i => [[`1.R${i}`, `row[${i - 1}]`], [`1.C${i}`, `col[${i - 1}]`]])));
  r.run(20); assert.equal(r.inst.vals().length, r.model.vars.length); r.set(1, 0, 1 << 6);   // key 6: row 2, column 3
  r.type('Hi\n'); const f = r.run(30); const key = r.waves(r.cycle - 5, r.cycle).rows.find(x => x.name === 'key').e.at(-1);
  assert.equal(key.toString(2).padStart(8, '0'), '11011011'); assert.equal(f.d.tx, 'Hi\n'); assert.deepEqual(f.d.ws, [[0x40, 0x20, 0xFF]]);
});

test('a multiplexed display, the monitor, the buzzer, the servo, the knob', async () => {
  const r = await bench(`module top(input clk, input a, input b, output [6:0] seg, output [3:0] dig, output hs, output vs, output [2:0] rgb, output bz, output sv, output reg [7:0] pos);
    reg [19:0] t = 0; always @(posedge clk) t <= t + 1; assign dig = ~(4'b1 << t[14:13]); assign seg = 7'h01 << t[14:13];
    reg [9:0] x = 0, y = 0; always @(posedge clk) if (x == 799) begin x <= 0; y <= y == 524 ? 0 : y + 1; end else x <= x + 1;
    assign hs = ~(x >= 656 && x < 752), vs = ~(y >= 490 && y < 492), rgb = x < 640 && y < 480 ? (x < 320 ? 3'b100 : 3'b001) : 0;
    reg [15:0] c = 0; always @(posedge clk) c <= c == 30681 ? 0 : c + 1; assign bz = c < 15000;
    reg [19:0] p = 0; always @(posedge clk) p <= p == 539999 ? 0 : p + 1; assign sv = p < 54000;
    reg [1:0] oa = 3; initial pos = 0; always @(posedge clk) begin oa <= {oa[0], a}; if (oa == 2'b10) pos <= b ? pos + 1 : pos - 1; end
  endmodule`, [{ id: 1, type: 'seg4' }, { id: 2, type: 'vga' }, { id: 3, type: 'buzzer' }, { id: 4, type: 'servo' }, { id: 5, type: 'encoder' }],
    { ...Object.fromEntries('abcdefg'.split('').map((l, i) => [`1.${l}`, `seg[${i}]`])), ...Object.fromEntries([0, 1, 2, 3].map(i => [`1.D${i + 1}`, `dig[${i}]`])), '2.HS': 'hs', '2.VS': 'vs', '2.R1': 'rgb[2]', '2.G1': 'rgb[1]', '2.B1': 'rgb[0]', '3.A': 'bz', '4.SIG': 'sv', '5.A': 'a', '5.B': 'b' }, { signals: ['pos'] });
  const f = r.run(600); assert.ok(Math.abs(f.l['1.D1.a'] - 0.25) < 0.03); assert.equal(f.l['1.D1.b'], 0); assert.ok(Math.abs(f.l['1.D2.b'] - 0.25) < 0.03);
  assert.equal(f.d[3], 880); assert.equal(f.d[4], 135); const px = f.d.vga.px; assert.equal(px[100 * 640 + 100] >>> 0, 0xFF0000FF); assert.equal(px[100 * 640 + 500] >>> 0, 0xFFFF0000);
  r.turn(5, 1); r.turn(5, 1); r.turn(5, 1); r.turn(5, -1); r.run(60); assert.equal(r.waves(r.cycle - 2, r.cycle).rows.find(x => x.name === 'pos').e.at(-1), 2);
});

test('an OLED on two open wires, a text display, memories and a second clock: replayed as it ran', async () => {
  const text = `module top(input clk, input s1, output reg scl, inout sda, output reg rs, output reg e, output reg [3:0] d, output reg slow, output reg [7:0] q, output [39:0] wide, output reg nack);
    // I2C: start, 3C, 00, 8D 14 AF 20 00, stop; start, 3C, 40, FF x n
    reg [7:0] rom [0:15]; initial begin rom[0]=8'h78; rom[1]=8'h00; rom[2]=8'h8D; rom[3]=8'h14; rom[4]=8'hAF; rom[5]=8'h20; rom[6]=8'h00; rom[7]=8'h78; rom[8]=8'h40; scl=1; rs=0; e=0; d=0; slow=0; q=0; end
    reg [6:0] div = 0; reg [1:0] ph = 0; reg [3:0] bn = 0; reg [11:0] by = 0; reg [1:0] st = 0; reg o = 1; assign sda = o ? 1'bz : 1'b0; initial nack = 0;
    wire [7:0] cur = by < 9 ? rom[by[3:0]] : 8'hFF;
    always @(posedge clk) begin div <= div + 1; if (&div) begin ph <= ph + 1;
      case (st) 0: case (ph) 0: begin o <= 1; scl <= 1; end 1: o <= 0; 2: scl <= 0; 3: begin st <= 1; bn <= 0; end endcase
      1: case (ph) 0: o <= bn == 8 ? 1 : cur[7-bn]; 1: scl <= 1; 2: begin if (bn == 8 && sda) nack <= 1; scl <= 0; end 3: if (bn == 8) begin bn <= 0; by <= by + 1; if (by == 6) st <= 2; else if (by == 700) st <= 3; end else bn <= bn + 1; endcase
      2: case (ph) 0: o <= 0; 1: scl <= 1; 2: o <= 1; 3: st <= 0; endcase default: ; endcase end end
    // the text display, 4 bits: 3 3 3 2, 28, 0C, 01, then "Hi"
    reg [23:0] w = 0; reg [5:0] k = 0; reg [4:0] nib; always @* case (k) 0,1,2: nib = 5'h03; 3: nib = 5'h02; 4: nib = 5'h02; 5: nib = 5'h08; 6: nib = 5'h00; 7: nib = 5'h0C; 8: nib = 5'h00; 9: nib = 5'h01; 10: nib = 5'h14; 11: nib = 5'h18; 12: nib = 5'h16; default: nib = 5'h19; endcase
    always @(posedge clk) begin w <= w == 60000 ? 0 : w + 1; if (k < 14) begin {rs, d} <= nib; e <= w > 100 && w < 2000; if (w == 60000) k <= k + 1; end else e <= 0; end
    reg [15:0] mem [0:255]; reg [7:0] a = 0; reg [15:0] r = 0; reg [39:0] l = 1; reg [7:0] n = 0; assign wide = l;
    always @(posedge clk) begin a <= a + 1; r <= mem[a]; mem[a] <= r + a; q <= r[7:0] ^ n; l <= {l[38:0], l[39] ^ l[2]}; if (a == 0) slow <= ~slow; end
    always @(posedge slow or posedge s1) if (s1) n <= 0; else n <= n + 1;
  endmodule`;
  const r = await bench(text, [{ id: 1, type: 'oled' }, { id: 2, type: 'lcd' }], { '1.SCL': 'scl', '1.SDA': 'sda', '2.RS': 'rs', '2.E': 'e', '2.D4': 'd[0]', '2.D5': 'd[1]', '2.D6': 'd[2]', '2.D7': 'd[3]' }, { signals: ['q', 'wide', 'n', 'nack', 'slow'] });
  const f = r.run(250); assert.equal(f.d[2].lines[0].trim(), 'Hi'); assert.equal(f.d[1].length, 64); assert.equal(f.d[1].join('').split('1').length - 1, 692 * 8);
  r.set('s1', 0, 1); r.run(20); r.set('s1', 0, 0); r.run(30);
  // the last cycles as they ran against the same run again
  const names = ['q', 'wide', 'n', 'nack', 'slow'], live = names.map(n => { const b = r.lean.nets.get(n), s = r.lean.src.get(b?.[0]); if (!s) throw new Error(`${n}: ${b}`); return r.inst.vals()[s[0]]; });
  const at = r.cycle; r.run(10); const w = r.waves(at - 50, at + 1), end = n => w.rows.find(x => x.name === n)?.e.at(-1);
  assert.equal(end('nack'), 0); assert.equal(end('n'), live[2]); assert.equal(end('slow'), live[4]); assert.equal(end('q'), live[0]); assert.equal(end('wide'), live[1].toString(2).padStart(40, '0'));
  // the slow signals of the whole run: from the record
  const all = r.waves(0, r.cycle), nn = all.rows.find(x => x.name === 'n'); assert.equal(all.exact, false); assert.ok(nn.e.length > 20 && nn.e.length <= 1700);
});

test('too slow to record: off, then filled in when looked at', async () => {
  const r = await bench(src('../web/samples/knight.v')); r.run(600); r.speed = 0.5; r.run(10); assert.equal(r.recording, false); assert.equal(r.inst.record, undefined); r.run(1000); r.speed = 1; r.rate = 2e4;
  r.look(true); assert.equal(r.recording, true); r.run(200); const e = r.waves(0, r.cycle).rows.find(x => x.name === 'pos').e, at = c => { let v; for (let i = 0; i < e.length && e[i] <= c; i += 2) v = e[i + 1]; return v; };
  assert.equal(at(1000), 0); assert.equal(at(2700000 * 5 + 9), 5); assert.equal(at(2700000 * 10 + 9), null); assert.equal(at(2700000 * 15 + 9), 1); assert.equal(at(2700000 * 17 + 9), 3);
});

test('a PLL runs at its rate; what cannot run says why', async () => {
  const r = await bench(`module top(input clk, output reg [7:0] q); wire p; rPLL #(.FCLKIN("27"), .DEVICE("GW2AR-18C"), .IDIV_SEL(0), .FBDIV_SEL(3), .ODIV_SEL(8)) u(.CLKIN(clk), .CLKOUT(p), .RESET(1'b0), .RESET_P(1'b0), .CLKFB(1'b0), .FBDSEL(6'b0), .IDSEL(6'b0), .ODSEL(6'b0), .PSDA(4'b0), .DUTYDA(4'b0), .FDLY(4'b0));
    reg [24:0] n = 0; initial q = 0; always @(posedge p) begin n <= n + 1; if (n == 9999) q <= q + 1; end endmodule`, [], {}, { signals: ['n', 'q'] });
  assert.deepEqual(r.check.diags, []); r.run(20); const w = r.waves(r.cycle - 10, r.cycle), n = w.rows.find(x => x.name === 'n').e.filter((_, i) => i & 1); assert.ok(n.slice(1).every((v, i) => v - n[i] === 4), n.join()); const t = r.jump('q', 0, 1); assert.ok(Math.abs(t - 2500) < 20, t);
  await assert.rejects(bench('module top(input clk, output q); wire k; OSC u(.OSCOUT(k)); assign q = k; endmodule'), /no model of OSC/);
});
test('a module named in capitals is a top like another', () => { const c = check([{ name: 'TOP.v', text: 'module TOP(input A, output Y); Inv u(.A(A), .Y(Y)); endmodule\nmodule Inv(input A, output Y); assign Y = ~A; endmodule\n' }]); assert.deepEqual([c.top, c.ports.map(p => p.name), c.tops.map(t => t.name), c.diags], ['TOP', ['A', 'Y'], ['TOP'], []]); });
