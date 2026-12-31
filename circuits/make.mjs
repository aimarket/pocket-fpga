// circuits/netlists.json: every circuit here (its Verilog, one module a file) and every chip of chips.mjs as the engine takes it, made by the
// app's own Yosys. node circuits/make.mjs [name…: those alone]. tests/circuits.test.mjs says when one is out of date.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto';
import { splitPads } from '../../Silinx/core/compiled-inout.js';
import { netlist } from '../engine/compile.js';
import { yosys } from '../tests/lib.mjs';
import { chips } from './chips.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), file = `${here}/netlists.json`;
/** [[name, its Verilog]…] */
export const verilogs = list => [...fs.readdirSync(here).filter(f => f.endsWith('.v')).sort().map(f => [f.slice(0, -2), fs.readFileSync(`${here}/${f}`, 'utf8')]), ...list.map(c => [c.id, c.verilog])];
export const mark = text => createHash('sha256').update(`2${text}`).digest('hex').slice(0, 12);

/** A module's netlist, small: { ports: { name: { d: 'i', 'o' or 'io', b: its bits, o, e: what it drives and when, open } }, cells: [[type, params, connections, outputs]…], ones: the bits that start at 1 }. */
export async function circuit(name, text) {
  const nl = await netlist([{ name: `${name}.v`, text }], name, yosys); const bad = nl.warnings.filter(w => !/latch inferred|logic loop|omplex async reset|Async reset value/.test(w)); if (bad.length) throw new Error(bad.join('; '));
  const { mod, pads } = splitPads(nl.json.modules[nl.top]), at = new Map(), same = new Map(), num = c => { const b = same.get(c) ?? c; if (typeof b !== 'number') return b === 'x' || b === 'z' ? '0' : b; if (!at.has(b)) at.set(b, at.size); return at.get(b); }, gone = new Set();
  const ports = {}; for (const [n, p] of Object.entries(mod.ports)) if (!n.includes(':')) ports[n] = { d: p.direction === 'input' ? 'i' : 'o', b: p.bits };
  for (const { name: n, dir, en } of pads) {
    const p = ports[n]; if (dir === 'inout') { p.d = 'io'; p.o = mod.ports[`${n}:out`].bits; } p.e = en;
    p.o = (p.o || p.b).map((b, i) => { const m = Object.entries(mod.cells).find(([, c]) => c.type === '$mux' && c.connections.Y[0] === b && c.connections.A[0] === '0' && c.connections.S[0] === en[i]); if (!m) return b; gone.add(m[0]); return m[1].connections.B[0]; });
    if (p.o.every(b => b === '0')) p.open = 1;
    // (what it reads of its own pin is the net's level, which the graft works out with what it drives itself)
    if (dir === 'inout') p.b.forEach(b => { const m = Object.entries(mod.cells).find(([, c]) => c.type === '$mux' && c.connections.A[0] === b && c.connections.A.length === 1); if (m) { gone.add(m[0]); same.set(m[1].connections.Y[0], b); } });
  }
  for (const p of Object.values(ports)) for (const k of ['b', 'o', 'e']) if (p[k]) p[k] = p[k].map(num);
  const blank = p => { if (/^x+$/.test(p.INIT || '')) delete p.INIT; return p; };   // (a memory that starts empty)
  const small = v => (typeof v === 'string' && /^[01]{32}$/.test(v) && v[0] === '0' ? parseInt(v, 2) : v);
  const cells = Object.entries(mod.cells).filter(([n]) => !gone.has(n)).map(([, c]) => { const io = c.port_directions || {}, outs = Object.keys(c.connections).filter(k => (io[k] ?? (k === 'Y' || k === 'Q' ? 'output' : 'input')) === 'output'); return [c.type, Object.fromEntries(Object.entries(blank(c.parameters)).map(([k, v]) => [k, small(v)])), Object.fromEntries(Object.entries(c.connections).map(([k, l]) => [k, l.map(num)])), outs]; });
  // (the bits of its registers that start at 1)
  const ones = [...new Set(Object.values(mod.netnames).flatMap(n => { const v = n.attributes?.init; return typeof v === 'string' ? n.bits.filter((b, i) => typeof b === 'number' && v[v.length - 1 - i] === '1') : v ? n.bits.filter((b, i) => v >>> i & 1) : []; }))].filter(b => at.has(same.get(b) ?? b)).map(num);
  return { ports, cells, ...(ones.length && { ones }) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2), had = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, all = {}, list = await chips(); let n = 0;
  for (const [name, text] of verilogs(list)) { const m = mark(text); if (had[name]?.mark === m && !only.includes(name)) { all[name] = had[name]; continue; } try { all[name] = { mark: m, ...await circuit(name, text) }; n++; } catch (e) { console.error(`${name}: ${e.message}`); process.exitCode = 1; } }
  fs.writeFileSync(`${here}/../parts/chips.json`, `[\n${list.map(c => JSON.stringify(c.data)).join(',\n')}\n]\n`);
  fs.writeFileSync(file, `{\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`); console.log(`${n} made, ${Object.keys(all).length} in all, ${(fs.statSync(file).size / 1e3).toFixed(0)} KB`);
  process.exit();
}
