// Parts that are circuits, joined to the design and to each other: a leg to a pin, to a rail, to another part's leg.
import test from 'node:test'; import assert from 'node:assert/strict';
import { bench } from './lib.mjs'; import { netsOf } from '../engine/graft.js';
const levels = (f, ids) => ids.map(i => f.l[`${i}.A`]).join('');

test('the nets the wires make', () => {
  const parts = [{ id: 1 }, { id: 2 }, { id: 3 }], legs = () => ['A', 'B'], n = l => netsOf(parts, l, { 27: 'led[0]' }, legs);
  assert.deepEqual(n({ '1.A': '27', '2.A': '#1.A', '3.A': '#2.A' }), { '1.A': 'led[0]', '2.A': 'led[0]', '3.A': 'led[0]' }); assert.deepEqual(n({ '1.A': '30', '2.A': '30' }), { '1.A': ':30', '2.A': ':30' });
  assert.deepEqual(n({ '1.A': '#2.B', '3.B': '=1' }), { '1.A': ':2.B', '2.B': ':2.B', '3.B': '=1' }); assert.deepEqual(n({ '1.A': '#9.A' }), { '1.A': ':1.A' });   // (a part that is gone)
  assert.ok(n({ '1.A': '#2.A', '2.A': '#1.A' })['1.A']);   // (a ring ends)
});
test('a 74LS595 the design shifts into: its outputs on lights, a tied enable, the state kept when a light is added', async () => {
  const parts = [{ id: 1, type: 'c74595' }, ...[2, 3, 4, 5, 6, 7, 8, 9].map(id => ({ id, type: 'led' }))], outs = ['qa', 'qb', 'qc', 'qd', 'qe', 'qf', 'qg', 'qh'];
  const text = `module top(input clk, output ser, output reg sck, output reg rck); reg [7:0] d = 8'b1010_0011; reg [4:0] n = 0; reg [3:0] t = 0; initial begin sck = 0; rck = 0; end assign ser = d[7];
    always @(posedge clk) begin t <= t + 1; if (t == 0 && n < 17) begin if (n == 16) begin rck <= 1; n <= 17; end else begin sck <= ~sck; if (sck) d <= {d[6:0], 1'b0}; n <= n + 1; end end end endmodule`;
  const r = await bench(text, parts, { '1.ser': 'ser', '1.srclk': 'sck', '1.rclk': 'rck' }), tie = more => r.wire({ ...r.bench, links: { ...r.bench.links, ...more } });
  const wires = Object.fromEntries(outs.map((q, i) => [`${i + 2}.A`, `#1.${q}`])); let f;
  tie({ ...wires, '1.oe_n': '=0' }); assert.equal(r.cycle, 0); r.run(10); f = r.run(10); assert.equal(levels(f, [2, 3, 4, 5, 6, 7, 8, 9]), '11000101');   // (the last bit in is QA's)
  tie({ '1.oe_n': '=1' }); assert.equal(levels(r.run(10), [2, 3, 4, 5, 6, 7, 8, 9]), '00000000');   // (let go: dark)
  tie({ '1.oe_n': '=0' }); r.run(10); const at = r.cycle; r.wire({ ...r.bench, parts: [...parts, { id: 10, type: 'led' }], links: { ...r.bench.links, '10.A': '#1.qa' } }); assert.equal(r.cycle, at); assert.equal(levels(r.run(10), [2, 10]), '11');
  assert.deepEqual(r.warnings, []);
});
test('chips and buttons with nothing of the code between them; a latch of two gates; a chip read by the design', async () => {
  const text = 'module top(input clk, input q, output reg [3:0] n); initial n = 0; reg p = 0; always @(posedge clk) begin p <= q; if (q & ~p) n <= n + 1; end endmodule';
  // two NANDs crossed over: S and R buttons (0 when pressed), Q on a light and into the design
  const r = await bench(text, [{ id: 1, type: 'c7400' }, { id: 2, type: 'button', low: true }, { id: 3, type: 'button', low: true }, { id: 4, type: 'led' }], { '1.y1': 'q' });
  r.wire({ ...r.bench, links: { ...r.bench.links, '2.Y': '#1.a1', '1.b1': '#1.y2', '1.a2': '#1.y1', '3.Y': '#1.b2', '4.A': '#1.y1' } });
  const tap = i => { r.set(i, 0, 1); r.run(10); r.set(i, 0, 0); return r.run(10).l['4.A']; }; r.run(10);
  assert.equal(tap(3), 0); assert.equal(tap(2), 1); assert.equal(tap(2), 1); assert.equal(tap(3), 0); assert.equal(tap(2), 1);
  assert.equal(r.waves(r.cycle - 5, r.cycle).rows.find(x => x.name === 'n').e.at(-1), 2);
});
test('two that pull one wire low: the design, a 7401, a light on it', async () => {
  const text = 'module top(input clk, input off, output seen, inout w); assign w = off ? 1\'bz : 1\'b0; assign seen = w; endmodule';
  const r = await bench(text, [{ id: 1, type: 'c7401' }, { id: 2, type: 'switch' }, { id: 3, type: 'switch' }, { id: 4, type: 'led' }], { '1.y1': 'w', '2.Y': 'off', '4.A': 'seen' });
  r.wire({ ...r.bench, links: { ...r.bench.links, '3.Y': '#1.a1', '1.b1': '=1' } }); const l = (a, b) => { r.set(2, 0, a); r.set(3, 0, b); return r.run(10).l['4.A']; };
  assert.deepEqual([l(0, 0), l(0, 1), l(1, 0), l(1, 1)], [0, 0, 1, 0]);
});
