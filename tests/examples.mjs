// Silinx's own examples in Verilog through this engine: read, compiled, run 200 ms, their waves replayed. node tests/examples.mjs
import fs from 'node:fs'; import path from 'node:path'; import { check } from '../engine/compile.js'; import { assign } from '../engine/board.js'; import { Runner } from '../engine/runner.js'; import { yosys } from './lib.mjs';
const root = new URL('../../Silinx/examples/', import.meta.url).pathname, walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])); let bad = 0; console.log = (l => (...a) => (/yowasp/.test(a[0]) ? 0 : l(...a)))(console.log);
for (const ex of fs.readdirSync(root).filter(n => fs.statSync(root + n).isDirectory())) {
  const vs = walk(root + ex).filter(f => /\.s?v$/.test(f)); if (!vs.length) continue; const files = vs.map(f => ({ name: path.relative(root + ex, f), text: fs.readFileSync(f, 'utf8') }));
  try { const c = check(files), e = c.diags.filter(d => d.severity === 'error'); if (e.length || !c.top) { console.log(ex.padEnd(18), vs.length, 'files', c.top, 'errors', e.length, e[0] ? `${e[0].file}:${e[0].line} ${e[0].message}`.slice(0, 120) : ''); if (e.length) bad++; continue; }
    const r = await Runner.start({ files, top: c.top, ports: c.ports }, { pins: assign(c.ports), parts: [], links: {}, state: {} }, yosys); r.rate = 1e9; const t = performance.now(); for (let i = 0; i < 20; i++) r.tick(10, 1e9); const ms = performance.now() - t, w = r.waves(r.cycle - 200, r.cycle); console.log(ex.padEnd(18), String(vs.length).padStart(2), 'files', c.top.padEnd(16), `${(5400 / ms).toFixed(0)} MHz`, 'signals', r.signals.length, 'warnings', r.warnings.length, w.exact ? '' : 'NOT EXACT');
  } catch (e) { bad++; console.log(ex.padEnd(18), 'FAILED', e.message.slice(0, 200)); }
}
process.exit(bad ? 1 : 0);
