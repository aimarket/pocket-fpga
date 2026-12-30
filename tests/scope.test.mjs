// The oscilloscope: what it measures and shows against what the design is known to do, and against the waves.
import test from 'node:test'; import assert from 'node:assert/strict'; import { bench } from './lib.mjs';
import { BOTH, HIGH, LOW, PX } from '../engine/scope.js';
const near = (a, b, r = 1e-3) => assert.ok(Math.abs(a - b) <= Math.abs(b) * r, `${a}, not ${b}`), scope = (more = {}) => [{ id: 1, type: 'scope', ...more }], show = (r, more, arm) => r.scope(1, more, arm, false);
/** Its edges in seconds, from a trace on the screen. */
const edges = (s, k) => { const l = []; for (let i = 2; i < s.ch[k].e.length; i += 2) if (s.ch[k].e[i + 1] < 2) l.push([s.a + s.ch[k].e[i] * (s.b - s.a), s.ch[k].e[i + 1]]); return l; };
const SRC = `module top(input clk, input s1, output reg pwm, output fast, output reg tick, output mid, output one, output but, output slow);
  reg [14:0] p = 0; reg [26:0] c = 0; reg [21:0] d = 0; initial begin pwm = 0; tick = 0; end
  always @(posedge clk) begin c <= c + 1; p <= p == 26999 ? 0 : p + 1; pwm <= p < 6750; d <= d == 2699999 ? 0 : d + 1; tick <= d == 2699999; end
  assign fast = c[0]; assign mid = c[3]; assign one = 1; assign but = s1; assign slow = c[24]; endmodule`;

test('a 1 kHz PWM measured, its time base found, its edge where it says', async () => {
  const r = await bench(SRC, scope(), { '1.CH1': 'pwm', '1.CH2': 'fast' }); assert.deepEqual(r.warnings, []); r.run(300); const s = show(r, {});
  near(s.ch[0].m.frequency, 1000); near(s.ch[0].m.duty, 25); near(s.ch[1].m.frequency, 13.5e6); near(s.ch[1].m.duty, 50);
  assert.equal(s.auto, true); assert.equal(s.tdiv, 5e-4); assert.equal(s.at, 0.1);
  const e = edges(s, 0), up = e.find(x => x[1] === HIGH)[0]; near(up - s.a, 5e-4, 1e-2); near(e.find(x => x[1] === LOW && x[0] > up)[0] - up, 2.5e-4, 1e-2);
  assert.ok(s.ch[1].e.includes(BOTH) && s.ch[1].e.length <= 4, 'too fast to tell at this time base'); const f = show(r, { edge: 'fall' }); near(edges(f, 0).find(x => x[1] === LOW)[0] - f.a, 5e-4, 1e-2);
});
test('signals up to half the clock shown tick by tick', async () => {
  const r = await bench(SRC, scope({ tdiv: 5e-8 }), { '1.CH1': 'fast', '1.CH2': 'mid' }); const f = r.run(200), s = f.s[1]; const e = edges(s, 0);
  assert.ok(e.length >= 12, `${e.length} edges`); for (let i = 1; i < e.length; i++) { near(e[i][0] - e[i - 1][0], 1 / 27e6, 1e-2); assert.equal(e[i][1], 1 - e[i - 1][1]); } near(s.ch[1].m.frequency, 27e6 / 16);
});
test('a slow edge with a fast signal beside it: that moment run again, as the waves say', async () => {
  const r = await bench(SRC, scope({ tdiv: 2e-7 }), { '1.CH1': 'tick', '1.CH2': 'mid' }); r.run(450); const s = show(r, { tdiv: 2e-7 }); assert.equal(s.at, 0.1);
  const a = Math.round(s.a * 27e6), w = r.waves(a, Math.round(s.b * 27e6)), of = n => w.rows.find(x => x.name === n).e; assert.equal(w.exact, true);
  for (const [k, n] of [[0, 'tick'], [1, 'mid']]) { const got = edges(s, k).map(([t, v]) => [Math.round(t * 27e6), v]), want = []; for (let i = 2; i < of(n).length; i += 2) want.push([of(n)[i], of(n)[i + 1]]); assert.ok(want.length); assert.deepEqual(got.filter(x => x[0] > a + 1 && x[0] < w.b - 1), want.filter(x => x[0] > a + 1 && x[0] < w.b - 1), n); }
});
test('normal waits, single holds its first, a button and a constant', async () => {
  const r = await bench(SRC, scope({ mode: 'normal', tdiv: 2e-3 }), { '1.CH1': 'but', '1.CH2': 'one' }); let s = r.run(50).s[1]; assert.equal(s.wait, true); r.set('s1', 0, 1); r.run(3); r.set('s1', 0, 0); s = r.run(40).s[1]; assert.equal(s.at, 0.1); near(edges(s, 0)[1][0] - edges(s, 0)[0][0], 0.01, 0.05); assert.deepEqual(s.ch[1].e, [0, HIGH]);
  assert.equal(r.run(500).s[1].a, s.a, 'the last one stays'); s = show(r, { mode: 'single', tdiv: 2e-3 }); assert.equal(s.wait, true); r.set('s1', 0, 1); const one = r.run(30).s[1]; assert.equal(one.held, true); r.set('s1', 0, 0); r.run(30); r.set('s1', 0, 1); assert.equal(r.run(30).s[1].a, one.a);
  // (wired again by itself, to go faster: what a hand set stays)
  r.wire(r.bench, false); assert.equal(show(r, r.bench.parts[0]).a, one.a); assert.equal(r.run(30).s[1].held, true);
  near(show(r, { mode: 'single', tdiv: 2e-4 }).trig, one.trig); assert.equal(show(r, { mode: 'single', tdiv: 2e-3 }, true).wait, true);
});
test('slow screens: rolled, the same as before a rewiring; every column whole', async () => {
  const r = await bench(SRC, scope({ tdiv: 0.2 }), { '1.CH1': 'slow', '1.CH2': 'pwm' }); let s = r.run(1000).s[1]; assert.equal(s.a, 0); near(s.b, 2); const n = edges(s, 0).length; assert.equal(n, 1); near(edges(s, 0)[0][0], 2 ** 24 / 27e6, 1e-2);
  near(s.ch[1].m.frequency, 1000); const e = s.ch[1].e; assert.ok(e.includes(BOTH)); assert.ok(e.length < 2.5 * PX);
  r.wire({ ...r.bench, parts: [...r.bench.parts, { id: 2, type: 'led' }], links: { ...r.bench.links, '2.A': r.pins.pwm } }); s = r.run(1000).s[1]; assert.deepEqual(edges(s, 0).map(x => x[1]), [HIGH, LOW, HIGH]);
  r.wire({ ...r.bench, links: { '1.CH1': r.pins.pwm } }); s = r.run(20).s[1]; assert.equal(s.ch[0].name, 'pwm'); assert.equal(s.ch[1], null);
});
test('what it measures is how the signal is now', async () => {
  const r = await bench('module top(input clk, input s1, output reg q); reg [9:0] c = 0; always @(posedge clk) begin c <= c == 999 ? 0 : c + 1; q <= c < (s1 ? 800 : 200); end endmodule', scope(), { '1.CH1': 'q' }); r.run(1000); near(show(r, {}).ch[0].m.duty, 20); r.set('s1', 0, 1); r.run(100); near(show(r, {}).ch[0].m.duty, 80);
});
test('an open wire: low while the design holds it, else its pull-up', async () => {
  const r = await bench('module top(input clk, inout sda); reg [9:0] c = 0; always @(posedge clk) c <= c == 999 ? 0 : c + 1; assign sda = c < 300 ? 1\'b0 : 1\'bz; endmodule', scope(), { '1.CH1': 'sda' }); r.run(100); const m = show(r, {}).ch[0].m; near(m.frequency, 27000); near(m.duty, 70);
});
