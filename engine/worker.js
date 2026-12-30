// The bench's worker: checks the code as one types (role 'check'), or runs it (role 'run'). Messages: { id, do, …} -> { id, ok | error }; the
// run's frames answer its ticks. Yosys is another worker's, reached through a port given at the start.
import { check } from './compile.js';
import { Runner } from './runner.js';
import { runTest } from './testbench.js';

let yosysPort = null, n = 0; const waiting = new Map();
const yosys = (args, files, onLine) => new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, onLine }); yosysPort.postMessage({ id, args, files }); });
const connect = port => { yosysPort = port; port.onmessage = ({ data: m }) => { const w = waiting.get(m.id); if (!w) return; if (m.line !== undefined) { w.onLine?.(m.line); return; } waiting.delete(m.id); if (m.error !== undefined) w.no(new Error(m.error)); else w.ok(m.files); }; };
let run = null;
const info = () => ({ clock: run.clock, warnings: run.warnings, signals: run.signals.map(s => ({ name: s.name, w: s.w })), shown: run.shown.map(s => s.name) });
const DO = {
  yosys: ({ port }) => connect(port),
  check: ({ files, prefer }) => check(files, prefer),
  start: async ({ design, bench }) => { run = null; run = await Runner.start(design, bench, yosys); return info(); },
  wire: ({ bench }) => { run?.wire(bench); return run && info(); },
  tick: ({ dt, waves }) => { if (!run) return null; const f = run.tick(dt); if (waves) f.waves = run.waves(waves.len ? run.cycle - waves.len : waves.a, waves.len ? run.cycle : waves.b, waves.px); return f; },
  set: ({ part, v }) => run?.set(part, 0, v), turn: ({ part, d }) => run?.turn(part, d), type: ({ text }) => run?.type(text),
  look: ({ on }) => run?.look(on),
  scope: ({ part, set, arm, live }) => run?.scope(part, set, arm, live) ?? null,
  waves: ({ a, b, px }) => run?.waves(a, b, px),
  jump: ({ name, at, d }) => run?.jump(name, at, d) ?? null,
  test: ({ files, top }) => runTest(files, top),
  drop: () => { run = null; },
};
self.onmessage = async ({ data: m }) => {
  try { const ok = await DO[m.do](m); if (m.id) self.postMessage({ id: m.id, ok }, ok?.vga ? [ok.vga.px.buffer] : []); } catch (e) { if (m.id) self.postMessage({ id: m.id, error: e?.message || String(e) }); else console.error(e); }
};
