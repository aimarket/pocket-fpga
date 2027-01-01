// The sensors, the converters, the SD card: each circuit beside Silinx's own model of the part, moved by the same levels; and read by a design.
import test from 'node:test'; import assert from 'node:assert/strict';
import { bench } from './lib.mjs'; import { PARTS } from '../parts/index.js';
import { createI2cPeripheral } from '../../Silinx/core/circuit-i2c.js'; import { createLm75 } from '../../Silinx/core/circuit-lm75.js'; import { createSdSpi, crc16, crc7 } from '../../Silinx/core/circuit-sd.js';
import { createAd7476, createDac121 } from '../../Silinx/core/circuit-pmod.js'; import { dhtAnswer, dhtBytes } from '../../Silinx/core/circuit-dht.js'; import { echoNs } from '../../Silinx/core/circuit-sonar.js';
import { PARTS as THEIRS } from '../../Silinx/core/circuit-parts.js'; import { pinPort } from '../../Silinx/core/circuit-hdl-ics.js'; import { coreText } from '../../Silinx/core/circuit-hdl-core.js'; import { loadTranslator } from '../../Silinx/core/translate-lazy.js'; import { runTest } from '../engine/testbench.js';
const HZ = 27e6;
/** A design whose pins the test itself moves: outs, driven by inputs; ins, read; opens, pulled low by the test or let go. */
async function hand(type, { outs = [], ins = [], opens = [], more = {} }) {
  const text = `module top(input clk${[...outs, ...opens].map(n => `, input t_${n}`).join("")}${ins.map(n => `, input ${n}`).join('')}${outs.map(n => `, output ${n}`).join('')}${opens.map(n => `, inout ${n}`).join('')}, output [${ins.length + opens.length}:0] see);
    ${outs.map(n => `assign ${n} = t_${n};`).join(' ')} ${opens.map(n => `assign ${n} = t_${n} ? 1'bz : 1'b0;`).join(' ')} assign see = {1'b0${[...ins, ...opens].map(n => `, ${n}`).join('')}}; endmodule`;
  const r = await bench(text, [{ id: 1, type }, ...(more.parts || [])], Object.fromEntries([...outs, ...ins, ...opens].map(n => [`1.${n}`, n])));
  if (more.links) r.wire({ ...r.bench, links: { ...r.bench.links, ...more.links } }); assert.deepEqual(r.warnings, []);
  const bits = n => { const l = r.nets[n].bits.map(b => r.lean.src.get(b)), v = r.inst.vals(); return l.reduce((a, [i, o], k) => a + Number(BigInt(v[i]) >> BigInt(o) & 1n) * 2 ** k, 0); };
  return Object.assign(r, { lay(n, v) { r.setBit(`t_${n}`, v); }, at: n => bits(n), wait: us => r.go(Math.round(us * HZ / 1e6)) });
}
/** How long, in us, until the level of a net is v: null, not within `most`. */
const until = (r, n, v, most) => { for (let t = 0; t <= most; t++) { if (r.at(n) === v) return t; r.wait(1); } return null; };

test('the one-shots: started, prolonged and ended as Silinx’s model of each; as long as they are set to', async () => {
  await loadTranslator(); const all = Object.entries(THEIRS).filter(([, d]) => d.pulse); assert.equal(all.length, 9);
  for (const [k, d] of all) {
    const ins = d.pins.filter(p => p.dir === 'in').map(pinPort), outs = d.pins.filter(p => p.dir === 'out').map(pinPort), units = d.pulse.units.length, holds = /hold1/.test(d.core.vhdl); let seed = 4321; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
    const v = Object.fromEntries(ins.map(l => [l, 1])), steps = Array.from({ length: 160 }, () => (rnd(12) ? (l => [l, v[l] ^= 1])(ins[rnd(ins.length)]) : null)), L = []; coreText(L, 'dut', d, false); const core = /module (\w+)/.exec(L.join('\n'))[1], U = Array.from({ length: units }, (_, i) => i + 1);
    const text = `${L.join('\n')}\nmodule tb; reg ${ins.join(', ')}; reg ends; wire ${outs.join(', ')}; ${core} u(${[...ins, ...outs].map(l => `.${l}(${l})`).join(', ')}${U.map(i => `, .done${i}(ends)${holds ? `, .hold${i}(1'b0)` : ''}, .go${i}()`).join('')});
      initial begin ends = 1; ${ins.map(l => `${l} = 1;`).join(' ')} #100 ends = 0; #100; ${steps.map(s => `${s ? `${s[0]} = ${s[1]}; #100;` : 'ends = 1; #100 ends = 0; #100;'} $display("%b", {${outs.join(', ')}});`).join('\n')} $finish; end endmodule`;
    const said = runTest([{ name: 't.v', text }], 'tb', { wall: 20000 }).log.map(l => l.text.trim()).filter(t => /^[01xz]+$/.test(t)); assert.equal(said.length, steps.length, k);
    const id = `c${k}`.toLowerCase(), P = PARTS[id], r = await hand(id, { outs: ins, ins: outs }), long = P.ctl({}, P.dial.map(() => 0), HZ) & 0xffffffffn; assert.equal(Number(long), 270); r.set(1, 0, P.dial.map(() => 9)); for (const l of ins) r.lay(l, 1); r.go(400000);
    // (its pulse 10 ms long, the steps far closer; waited for where the model is told that it ends)
    let highs = 0; steps.forEach((s, n) => { if (s) { r.lay(...s); r.go(6); } else r.go(271000); const got = outs.map(o => r.at(o)).join(''); highs += /1/.test(got); assert.equal(got, said[n], `${k}, step ${n}: ${s}`); }); assert.ok(highs);
  }
});
test('the range sensor: its echo as long as the way there and back; a trigger too short is not seen', async () => {
  const r = await hand('sonar', { outs: ['TRIG'], ins: ['ECHO'] }), pulse = us => { r.lay('TRIG', 1); r.wait(us); r.lay('TRIG', 0); };
  for (const cm of [2, 100, 400, 401]) { r.set(1, 0, [cm]); pulse(12); const w = until(r, 'ECHO', 1, 600), t = until(r, 'ECHO', 0, 40000); assert.ok(Math.abs(w - 460) < 4, `${w}`); assert.ok(Math.abs(t - echoNs(cm) / 1000) < 3, `${cm} cm: ${t} us`); }
  pulse(5); assert.equal(until(r, 'ECHO', 1, 1000), null);
});
test('the DHTs: the bits Silinx’s model sends, at its times; nothing when asked too soon or too briefly', async () => {
  for (const [type, model, hold, rest, vals] of [['dht11', 11, 18.2, 1.05, [[23, 45], [50, 90]]], ['dht22', 22, 1.2, 2.05, [[-10.5, 60], [24.5, 100]]]]) {
    const r = await hand(type, { opens: ['DATA'] }), ask = ms => { r.lay('DATA', 0); r.wait(ms * 1000); r.lay('DATA', 1); r.wait(1); }; r.lay('DATA', 1); r.wait(10);
    ask(hold); assert.equal(until(r, 'DATA', 0, 300), null, 'just powered');
    for (const v of vals) {
      r.set(1, 0, v); r.wait(rest * 1e6); ask(hold); const want = dhtAnswer(dhtBytes(model, ...v), 30000), got = []; let t = 1, l = 1; while (t < 6000) { const x = r.at('DATA'); if (x !== l) { got.push([t, x]); l = x; } r.wait(1); t++; }
      assert.equal(got.length, want.length, `${type}: ${got.length} changes`); want.forEach((w, i) => { const [ns, level] = w; assert.equal(level === 'Z' ? 1 : 0, got[i][1]); assert.ok(Math.abs(ns / 1000 - got[i][0]) < 4, `${type}, change ${i}: ${got[i][0]} us for ${ns / 1000}`); });
    }
    ask(hold); assert.equal(until(r, 'DATA', 0, 300), null, 'too soon'); r.wait(rest * 1e6); ask(hold / 2); assert.equal(until(r, 'DATA', 0, 300), null, 'too short');
  }
});
test('the thermometer: each level of its wires as Silinx’s, through its registers, its limits and both its ways to warn', async () => {
  const r = await hand('lm75', { outs: ['SCL'], ins: ['OS'], opens: ['SDA'], more: { links: { '1.A1': '=1' } } }), chip = createLm75(), them = createI2cPeripheral(0x4a, { onStart: rd => chip.start(rd), onByte: b => chip.write(b), onRead: () => chip.read() }); let scl = 1, sda = 1, n = 0;
  const set = (c, d) => { scl = c; sda = d; r.lay('SCL', c); r.lay('SDA', d); r.go(8); them.feed(String(c), String(d && !them.pulling ? 1 : 0)); const both = d && !them.pulling ? 1 : 0; if (both !== d) them.feed(String(c), String(both)); assert.equal(r.at('SDA'), d && !them.pulling ? 1 : 0, `step ${n++}`); };
  const bit = d => { set(0, sda); set(0, d); set(1, d); const x = r.at('SDA'); set(0, d); return x; }, start = () => { set(0, sda); set(0, 1); set(1, 1); set(1, 0); set(0, 0); }, stop = () => { set(0, 0); set(1, 0); set(1, 1); };
  const send = b => { for (let i = 7; i >= 0; i--) bit(b >> i & 1); return bit(1); }, take = last => { let b = 0; for (let i = 0; i < 8; i++) b = b << 1 | bit(1); bit(last ? 1 : 0); return b; };
  const write = (...l) => { start(); const a = [0x94, ...l].map(send); stop(); return a; }, readTwo = () => { start(); assert.equal(send(0x95), 0); const v = [take(false), take(true)]; stop(); return v; };
  const temp = t => { r.set(1, 0, [t]); r.wait(210000); chip.setTemp(t); };
  set(1, 1); start(); assert.equal(send(0x90), 1, 'another’s address'); stop(); temp(25); assert.deepEqual(readTwo(), [0x19, 0]); temp(-10.5); assert.deepEqual(readTwo(), [0xf5, 0x80]);
  assert.deepEqual(write(3, 0x1e, 0), [0, 0, 0, 0]); assert.deepEqual(readTwo(), [0x1e, 0]); write(2, 0x1c, 0x80); assert.deepEqual(readTwo(), [0x1c, 0x80]); const os = () => [r.at('OS'), chip.osLow() ? 0 : 1];
  for (const t of [30, 30.5, 29, 28]) { temp(t); const [a, b] = os(); assert.equal(a, b, `${t}`); } write(1, 2); write(0);
  for (const t of [35, 27]) { temp(t); assert.deepEqual(os(), [0, 0], `${t}`); readTwo(); assert.deepEqual(os(), [1, 1]); } write(1, 4); temp(40); assert.deepEqual(os(), [1, 1]); temp(20); assert.deepEqual(os(), [0, 0]);
});
test('the ADC and the DAC: bit by bit as Silinx’s, and one read from the other', async () => {
  const parts = [{ id: 2, type: 'pot' }, { id: 3, type: 'thermistor' }], r = await hand('ad1', { outs: ['CS', 'SCK'], ins: ['D0', 'D1'], more: { parts, links: { '1.A0': '#2.OUT', '1.A1': '#3.OUT' } } }), them = [createAd7476(), createAd7476()]; r.lay('CS', 1); r.lay('SCK', 1); r.go(4); them.forEach(m => m.step('1', '1', 0));
  for (const [p, t] of [[0, 25], [100, 100], [37, -20]]) {
    r.set(2, 0, [p]); r.set(3, 0, [t]); r.go(4); const code = [r.at(r.legs[1].A0), r.at(r.legs[1].A1)], got = [0, 0]; if (t === 25) assert.equal(code[1], 2048); assert.equal(code[0], Math.round(4095 * p / 100));
    const step = (cs, sck) => { r.lay('CS', cs); r.lay('SCK', sck); r.go(4); return ['D0', 'D1'].map((d, i) => { const o = them[i].step(String(cs), String(sck), (code[i] + 0.5) * 3.3 / 4096).out; if (o !== 'Z') assert.equal(r.at(d), +o); return o; }); };
    step(0, 1); for (let i = 0; i < 16; i++) { got.forEach((g, k) => { got[k] = g << 1 | r.at(`D${k}`); }); step(0, 0); step(0, 1); } step(1, 1); assert.deepEqual(got, code);
  }
  const d = await hand('da2', { outs: ['SYNC', 'SCLK', 'DINA', 'DINB'], more: { parts: [{ id: 2, type: 'led' }], links: { '2.A': '#1.VOUTA' } } }), dac = [createDac121(), createDac121()], put = (s, c, a, b) => { [['SYNC', s], ['SCLK', c], ['DINA', a], ['DINB', b]].forEach(([n, v]) => d.lay(n, v)); d.go(4); [a, b].forEach((x, i) => dac[i].step(String(s), String(c), String(x))); };
  d.wire({ ...d.bench, links: { ...d.bench.links, '2.A': '#1.VOUTB' } }); d.wire({ ...d.bench, parts: [...d.bench.parts, { id: 3, type: 'voltmeter' }], links: { ...d.bench.links, '3.V': '#1.VOUTA' } }); put(1, 1, 0, 0);
  for (const [a, b, n] of [[0x0abc, 0x0fff, 16], [0x0123, 0x07ff, 9], [0x2fff, 0x0800, 16]]) { put(0, 1, 0, 0); for (let i = 15; i > 15 - n; i--) { put(0, 1, a >> i & 1, b >> i & 1); put(0, 0, a >> i & 1, b >> i & 1); } put(1, 1, 0, 0); const [x, y] = dac.map(m => m.state()); assert.equal(d.at(d.legs[1].VOUTA), x.pd ? 0 : x.code); assert.equal(d.at(d.legs[1].VOUTB), y.pd ? 0 : y.code); assert.equal(Math.round(d.run(10).l['2.A']), y.code >= 2048 ? 1 : 0); }
});
test('the SD card: every bit it says as Silinx’s card does, started, written, read, and asked wrongly', async () => {
  const r = await hand('sdcard', { outs: ['CS', 'SCK', 'MOSI'], ins: ['MISO'] }), them = createSdSpi(); let cs = 1, sck = 0, n = 0;
  const set = (c, m, s) => { cs = s; sck = c; r.lay('CS', s); r.lay('MOSI', m); r.go(2); r.lay('SCK', c); r.go(3); const o = them.edge(String(c), String(m), String(s)); if (o !== 'Z' && r.at('MISO') !== +o) assert.fail(`at change ${n}: ${r.at('MISO')} for ${o}`); n++; };
  const byte = b => { let v = 0; for (let i = 7; i >= 0; i--) { set(0, b >> i & 1, cs); v = v << 1 | r.at('MISO'); set(1, b >> i & 1, cs); } set(0, 1, cs); return v; }, idle = k => { for (let i = 0; i < k; i++) { set(1, 1, 1); set(0, 1, 1); } };
  const cmd = (i, arg = 0, more = 0, bad = 0) => { const l = [64 | i, arg >>> 24, arg >> 16 & 255, arg >> 8 & 255, arg & 255]; set(0, 1, 0); for (const b of [...l, crc7(l) ^ bad]) byte(b); const out = []; for (let k = 0; k < 8 && !out.length; k++) { const b = byte(255); if (b < 128) out.push(b); } for (let k = 0; k < more; k++) out.push(byte(255)); return out; }, end = () => { set(0, 1, 1); idle(8); };
  const say = () => { r.run(10); return r.outs[0].was && JSON.parse(r.outs[0].was); };
  set(0, 1, 1); idle(10); assert.deepEqual(cmd(0), []); end(); idle(80); assert.deepEqual(cmd(0, 0, 0, 2), [9]); assert.deepEqual(cmd(0), [1]); end(); assert.deepEqual(cmd(8, 0x1aa, 4), [1, 0, 0, 1, 0xaa]); assert.deepEqual(cmd(17, 0), [5]); assert.deepEqual(cmd(58, 0, 4), [1, 0x80, 0xff, 0x80, 0]);
  for (const want of [1, 0]) { assert.deepEqual(cmd(55), [1]); assert.deepEqual(cmd(41, 0x40000000), [want]); } end(); assert.equal(say().st, 2); assert.deepEqual(cmd(58, 0, 4), [0, 0xc0, 0xff, 0x80, 0]); assert.deepEqual(cmd(16, 512), [0]); assert.deepEqual(cmd(16, 100), [64]); assert.deepEqual(cmd(13, 0, 1), [0, 0]); assert.deepEqual(cmd(9), [4]); assert.deepEqual(cmd(17, 70000), [32]);
  const data = Uint8Array.from({ length: 512 }, (_, i) => i * 7 + (i >> 5) & 255), c = crc16(data); assert.deepEqual(cmd(24, 5), [0]); for (const b of [255, 0xfe, ...data, c >> 8, c & 255]) byte(b); assert.equal(byte(255) & 31, 5); let busy = 0; while (byte(255) !== 255) busy++; assert.equal(busy, 8); end(); assert.deepEqual(say(), { st: 2, op: 2, blk: 5 });
  for (const [b, want] of [[5, data], [6, new Uint8Array(512)], [4000, new Uint8Array(512)]]) { const l = cmd(17, b, 516); assert.equal(l[0], 0); assert.deepEqual([...l.slice(3, 515)], [...want]); assert.equal(l[515] << 8 | l[516], crc16(want)); end(); assert.deepEqual(say(), { st: 2, op: 1, blk: b }); }
  // (a block past those kept is refused, where Silinx keeps it)
  r.lay('CS', 0); const mine = b => { let v = 0; for (let i = 7; i >= 0; i--) { r.lay('MOSI', b >> i & 1); r.go(2); v = v << 1 | r.at('MISO'); r.lay('SCK', 1); r.go(2); r.lay('SCK', 0); r.go(2); } return v; }; [64 | 24, 0, 0, 1, 0, 1, 255, 255, 0xfe, ...data, 0, 0].forEach(mine); assert.equal(mine(255) & 31, 13); assert.equal(say().op, 3);
});
test('the motion sensor: while someone moves and three seconds more, then blind; single, three seconds whatever they do', async () => {
  const r = await hand('pir', { ins: ['OUT'] }), S = s => r.wait(s * 1e6); r.go(5); assert.equal(r.at('OUT'), 0); r.set(1, 0, 1); S(1); assert.equal(r.at('OUT'), 1); r.set(1, 0, 0); S(2.9); assert.equal(r.at('OUT'), 1); S(0.2); assert.equal(r.at('OUT'), 0); r.set(1, 0, 1); S(1); assert.equal(r.at('OUT'), 0); S(1.6); assert.equal(r.at('OUT'), 1);
}, { timeout: 60000 });
test('the comparator, the filter, the generators and the clock source', async () => {
  const text = 'module top(input clk, input [1:0] q, input half, output reg pwm, output reg [15:0] edges, input tick); reg [3:0] n = 0; reg [1:0] t = 0; initial begin pwm = 0; edges = 0; end always @(posedge clk) begin n <= n + 1; pwm <= n < 4; t <= {t[0], tick}; if (t == 2\'b01) edges <= edges + 1; end endmodule';
  const parts = [{ id: 1, type: 'pot' }, { id: 2, type: 'pot' }, { id: 3, type: 'compare' }, { id: 4, type: 'rc' }, { id: 5, type: 'voltmeter' }, { id: 6, type: 'ticker' }, { id: 7, type: 'fgen' }, { id: 8, type: 'voltmeter' }, { id: 9, type: 'scope' }];
  const r = await bench(text, parts, { '3.OUT1': 'q[0]', '3.OUT2': 'q[1]', '1.OUT': 'half', '4.IN': 'pwm', '6.OUT': 'tick', '8.V': 'pwm' }), see = n => r.waves(r.cycle - 5, r.cycle).rows.find(x => x.name === n).e.at(-1);
  r.wire({ ...r.bench, links: { ...r.bench.links, '3.IN1P': '#1.OUT', '3.IN1N': '#2.OUT', '3.IN2P': '#2.OUT', '3.IN2N': '#1.OUT', '5.V': '#4.OUT', '9.CH1': '#7.OUT', '9.CH2': '#4.OUT' } });
  r.set(6, 0, [PARTS.ticker.dial[0].max]); r.set(1, 0, [60]); r.set(2, 0, [30]); let f = r.run(200); assert.equal(see('q'), 1); assert.equal(see('half'), 1); for (const id of [5, 8]) assert.ok(Math.abs(f.d[id].v - 1024) < 25, `${id}: ${f.d[id].v}`); const e = see('edges'); assert.ok(Math.abs(e - 200000 % 65536) < 700, `${e}`);
  r.set(1, 0, [20]); r.run(10); assert.equal(see('q'), 2); assert.equal(see('half'), 0);
  // (a voltage on the oscilloscope: its swing, its rate)
  for (const shape of [0, 1, 2, 3]) { r.set(7, 0, [9, shape]); f = r.run(300); const [a, b] = f.s[9].ch; assert.ok(a.v.length > 900 && Math.abs(a.m.frequency - 1000) < 5 && a.m.min < 0.02 && a.m.max > 3.28 && Math.abs(a.m.mean - 1.65) < 0.03, JSON.stringify(a.m)); assert.ok(Math.abs(b.m.mean - 0.825) < 0.02, JSON.stringify(b.m)); }
});
