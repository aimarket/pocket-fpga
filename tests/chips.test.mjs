// Every logic chip as the bench runs it, against Silinx's own model of it in its event-driven simulator, on the same random inputs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { PARTS } from '../../Silinx/core/circuit-parts.js'; import { icPorts, pinPort, verilogIc } from '../../Silinx/core/circuit-hdl-ics.js'; import { coreText } from '../../Silinx/core/circuit-hdl-core.js';
import NETLISTS from '../circuits/netlists.json' with { type: 'json' };
import { chips } from '../circuits/chips.mjs'; import { graft } from '../engine/graft.js'; import { build, instance } from '../engine/compile.js'; import { runTest } from '../engine/testbench.js';

const STEPS = 150, random = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;
/** A chip alone, its inputs set by hand: { set(pin, v), get(pin) }. */
export function alone(net, ins, all, floats = 1) {
  const ask = loops => { const g = graft({ ports: {}, cells: {}, netnames: {} }, { ports: {}, circuits: [{ id: 1, net, legs: Object.fromEntries(all.map(l => [l, l])), floats }], names: new Set(all), fingers: new Set(ins), clock: null, hz: 27e6, loops }); return [g, build({ modules: { top: g.mod } }, 'top', { clock: g.clock })]; };
  let g, m; try { [g, m] = ask(false); } catch (e) { if (!/loop/.test(e.message)) throw e; [g, m] = ask(true); }
  const inst = instance(m), at = b => m.src.get(b), port = l => m.inputs.find(p => p.name === `:${l}`);
  return { set(l, v) { inst.set(port(l).v, v); inst.run(1); }, get(l) { inst.run(0); const b = g.nets[l].bits[0]; if (typeof b === 'string') return +b; const [v, o] = at(b); return Number(BigInt(inst.vals()[v]) >> BigInt(o) & 1n); }, run: n => inst.run(n) };
}
const list = await chips();
for (const c of list.filter(c => !c.data.shots)) test(`${c.data.n}, ${c.data.title}`, () => {
  const d = PARTS[Object.keys(PARTS).find(k => `c${k}`.toLowerCase() === c.id)]; if (d.pins.some(p => p.io)) return;   // (those with two-way pins: below)
  const ins = d.pins.filter(p => p.dir === 'in').map(pinPort), outs = d.pins.filter(p => p.dir === 'out' || p.dir === 'oc').map(pinPort), rnd = random(12345), steps = [];
  // (all inputs known, then one changed at a time, as fingers do: a clock often)
  const v = Object.fromEntries(ins.map(l => [l, 0])); for (const l of ins) { steps.push([l, 1]); steps.push([l, 0]); } for (let k = 0; k < STEPS; k++) { const l = ins[Math.floor(rnd() * ins.length)]; steps.push([l, v[l] ^= 1]); }
  const L = []; if (d.core) coreText(L, 'dut', d, false); verilogIc(L, 'dut', d);
  const text = `${L.join('\n')}\nmodule tb; reg ${ins.join(', ')}; wire ${outs.join(', ')}; dut u(${icPorts(d).map(p => `.${pinPort(p)}(${p.dir === 'vcc' ? "1'b1" : p.dir === 'gnd' ? "1'b0" : pinPort(p)})`).join(', ')});
  initial begin ${ins.map(l => `${l} = 0;`).join(' ')} #1000; ${steps.map(([l, x]) => `${l} = ${x}; #1000 $display("%b", {${outs.join(', ')}});`).join('\n')} $finish; end endmodule`;
  const r = runTest([{ name: 't.v', text }], 'tb', { wall: 20000 }), said = r.log.map(l => l.text.trim()).filter(t => /^[01xz]+$/.test(t)); assert.equal(said.length, steps.length, r.log.slice(0, 3).map(l => l.text).join());
  const me = alone(NETLISTS[c.id], ins, [...ins, ...outs]), open = outs.map(o => NETLISTS[c.id].ports[o].open); let known = 0;
  steps.forEach(([l, x], k) => { me.set(l, x); me.run(3); outs.forEach((o, i) => { const e = said[k][i], want = e === 'z' ? +!!open[i] : e; if (e === 'x') return; known++; assert.equal(String(me.get(o)), String(want), `${o} after step ${k}: ${l} = ${x} (${steps.slice(Math.max(0, k - 5), k).map(s => s.join('=')).join(' ')})`); }); });
  assert.ok(known > steps.length * outs.length * 0.3, `${known} of ${steps.length * outs.length} known`);
});

test('two-way pins: each side of a 74LS245 is what the other side is told, or let go', () => {
  const pins = NETLISTS.c74245.ports, A = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `a${i}`), B = A.map(l => l.replace('a', 'b'));
  for (const [dir, from, to] of [[1, A, B], [0, B, A]]) { const c = alone(NETLISTS.c74245, ['dir', 'oe_n', ...from], Object.keys(pins)); c.set('dir', dir); c.set('oe_n', 0); for (const x of [0x00, 0xA5, 0x5A, 0xFF]) { from.forEach((l, i) => c.set(l, x >> i & 1)); c.run(4); assert.equal(to.reduce((v, l, i) => v | c.get(l) << i, 0), x, `dir ${dir}`); } c.set('oe_n', 1); c.run(4); assert.deepEqual(to.map(c.get), to.map(() => 0)); }
});
