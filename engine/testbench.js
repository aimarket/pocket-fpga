// A test bench run by Silinx's event-driven simulator: its messages and its waves (in ps).
import { compile, elaborate } from '../../Silinx/core/compile.js';
import { withPrimitives } from './compile.js';
import { filled } from '../languages/index.js';
import { Simulator } from '../../Silinx/packages/silinx-hdl/src/simulator.js';
import * as V from '../../Silinx/packages/silinx-hdl/src/values.js';

export function runTest(files, top, { wall = 8000 } = {}) {
  const lib = compile(withPrimitives(filled(files))), design = elaborate(lib, top), bad = [...lib.errors, ...design.diags].find(d => d.severity === 'error');
  if (bad) throw new Error(`Line ${bad.line}: ${bad.message}`);
  const sim = new Simulator(design, { maxWaveEvents: 400000 }), t0 = performance.now(); let stopped = null;
  while (!sim.finished) { const before = sim.now; sim.run(sim.now + 1e6, { maxSteps: 2e5 }); if (sim.nextEventTime() == null) break; if (performance.now() - t0 > wall) { stopped = `Stopped after ${wall / 1000} s: no $finish yet`; break; } if (sim.now === before && sim.nextEventTime() > before + 1e6) sim.run(sim.nextEventTime()); }
  const rows = [], seen = new Set(), end = Math.max(1, sim.now);
  const value = (v, w) => { if (v === undefined || typeof v !== 'object') return Number(v); const s = V.toBin(v); return /[xz]/i.test(s) || w > 32 ? s : parseInt(s, 2); };
  const add = (inst, at) => { for (const s of [...inst.ports.map(p => Object.assign(p.sig, { shown: p.name })), ...inst.signals]) { if (!s?.wave || seen.has(s) || !s.t?.w || V.isSvType(s.t) || s.t.kind === 'real') continue; seen.add(s); const e = []; s.wave.t.forEach((t, i) => e.push(t, value(s.wave.v[i], s.t.w))); rows.push({ name: at + (s.shown || s.name), w: s.t.w, e }); } for (const c of inst.children) if (rows.length < 60) add(c, `${at}${c.name}.`); };
  add(design.top, '');
  return { log: sim.log.map(l => ({ kind: l.kind || 'print', text: l.text ?? String(l) })), end, rows, stopped, ms: performance.now() - t0 };
}
