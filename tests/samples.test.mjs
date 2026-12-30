// Every idea the app offers: checked clean, run on its bench, doing what it says.
import test from 'node:test'; import assert from 'node:assert/strict'; import esbuild from 'esbuild';
import { check } from '../engine/compile.js'; import { assign, boardOf } from '../boards/index.js'; import { bitsOf } from '../engine/ports.js'; import { PARTS } from '../parts/index.js'; import { Runner } from '../engine/runner.js'; import { runTest } from '../engine/testbench.js'; import { yosys } from './lib.mjs';
const { outputFiles: [o] } = await esbuild.build({ entryPoints: ['web/samples.js'], bundle: true, write: false, format: 'esm', loader: { '.v': 'text' } });
const { SAMPLES } = await import(`data:text/javascript;base64,${Buffer.from(o.text).toString('base64')}`);
const { free: FREE, onboard: ONBOARD } = boardOf();
async function start(k) {
  const s = SAMPLES[k], files = s.files.map(([name, text]) => ({ name, text })), c = check(files); assert.deepEqual(c.diags, [], k); const pins = assign(c.ports), bits = c.ports.flatMap(bitsOf);
  for (const [w, b] of Object.entries(s.wires)) { const [id, leg] = w.split('.'), p = s.parts.find(q => String(q.id) === id); assert.ok(leg in PARTS[p.type].legs && bits.includes(b), `${k}: ${w} ${b}`); }
  const links = Object.fromEntries(Object.entries(s.wires).map(([w, b]) => [w, pins[b]])), r = await Runner.start({ files, top: c.top, ports: c.ports }, { pins, parts: s.parts, links, baud: 115200, state: {} }, yosys); assert.deepEqual(r.warnings, [], k);
  return Object.assign(r, { pinOf: pins, for: ms => { let f; const d = {}; for (let t = 0; t < ms; t += 10) { r.rate = 1e9; f = r.tick(10, 1e9); for (const [q, v] of Object.entries(f.d)) d[q] = q === 'tx' ? (d.tx || '') + v : v; if (f.vga) d.vga = f.vga; } return { ...f, d }; } });
}
test('blank: on and off', async () => { const r = await start('blank'); assert.equal(r.pinOf.clk, '4'); assert.equal(r.pinOf['led_n[0]'], '15'); assert.equal(r.for(100).l.led0, 0); assert.equal(r.for(600).l.led0, 1); assert.equal(r.for(10).l.led1, 0); });
test('knight and count', async () => { const r = await start('knight'); assert.ok(Object.values(r.pinOf).every(p => ONBOARD[p] || FREE.includes(p))); r.set(11, 0, 1); assert.equal(r.for(20).l['7.A'], 1); const c = await start('count'); assert.equal(c.for(1100).l['1.g'], 1); assert.equal(c.for(10).l['1.c'], 0); });
test('keypad: a key and its digit', async () => { const r = await start('keypad'); r.for(20); r.set(2, 0, 1 << 5); let f = r.for(30); r.set(2, 0, 0); f = r.for(20); assert.equal('abcdefg'.split('').map(l => f.l[`1.${l}`]).join(''), '1011011'); r.set(2, 0, 1 << 15); f = r.for(30); assert.equal('abcdefg'.split('').map(l => f.l[`1.${l}`]).join(''), '0111101'); });
test('pong: the ball and the paddle that moves', async () => { const r = await start('pong'), find = px => { const l = []; for (let x = 0; x < 640; x++) if (px[448 * 640 + x] >>> 0 === 0xFFFFFFFF) l.push(x); return [l[0], l.length]; }; let f = r.for(100); const [a, w] = find(f.d.vga.px); assert.equal(w, 90); r.set(2, 0, 1); f = r.for(300); assert.ok(find(f.d.vga.px)[0] < a - 40); });
test('tune, hello, shout, rainbow', async () => {
  const t = await start('tune'), hz = t.for(400).d[1]; assert.ok(Math.abs(hz - 261.6) < 2, hz);
  const h = (await start('hello')).for(250); assert.deepEqual(h.d[1].lines.map(l => l.trim()), ['Hello', 'from Verilog']);
  const s = await start('shout'); s.for(10); s.type('hi Bob, 5!\n'); assert.equal(s.for(40).d.tx, 'HI BOB, 5!\n');
  const w = await start('rainbow'); const [a] = w.for(50).d.ws; const [b] = w.for(2000).d.ws; assert.ok(a.reduce((x, y) => x + y) === 31 && b.reduce((x, y) => x + y) === 31 && a.join() !== b.join(), `${a} ${b}`);
});
test('the test bench, right and wrong; the jumps from change to change', async () => {
  const files = SAMPLES.bench.files.map(([name, text]) => ({ name, text })), c = check(files); assert.deepEqual(c.diags, []); assert.deepEqual(c.benches, [{ name: 'counter_tb', file: 'counter_tb.v' }]); assert.equal(c.top, 'counter'); const one = check([{ name: 'all.v', text: files.map(f => f.text).join('\n') }]); assert.deepEqual([one.diags, one.top, one.benches[0].name], [[], 'counter', 'counter_tb']);
  let r = runTest(files, 'counter_tb'); assert.match(r.log.map(l => l.text).join('\n'), /All right/); assert.equal(r.stopped, null); files[0].text = files[0].text.replace('q == 9', 'q == 8'); r = runTest(files, 'counter_tb'); assert.match(r.log.map(l => l.text).join('\n'), /16 wrong|\d+ wrong/);
  const k = await start('knight'); k.for(500); const P = 2700000; assert.equal(k.jump('pos', 0, 1), P); assert.equal(k.jump('pos', P, 1), 2 * P); assert.equal(k.jump('pos', 2 * P + 5, -1), 2 * P); assert.equal(k.jump('pos', P, -1), null); assert.equal(k.jump('cnt', P + 7, 1), P + 8); assert.equal(k.jump('cnt', P + 7, -1), P + 6); assert.equal(k.jump('s1', 9, 1), null); assert.equal(k.jump('tick', P + 100, -1), P);
});
