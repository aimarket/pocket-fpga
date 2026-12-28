// The heavy tools, in workers of their own: role yosys (kept warm, serves ports), role build (Silinx's flow to the .fs, its Yosys the other's).
import { runYosysOnce } from '../../Silinx/packages/silinx-fpga/src/synth-open-yosys.js';
import { runFlow } from '../../Silinx/packages/silinx-fpga/src/open-flow-core.js';
import { flowFrontEnd } from '../../Silinx/core/synth-front.js';
import { gowinIo } from '../../Silinx/packages/silinx-fpga/src/nextpnr-gowin-io.js';

const at = p => new URL(p, self.location.href).href;
let mod = null, turn = Promise.resolve(); const load = () => (mod ||= import(at('tools/yosys/bundle.js')));
const serve = port => { port.onmessage = ({ data: m }) => { turn = turn.then(async () => { try { const { runYosys } = await load(); port.postMessage({ id: m.id, files: await runYosysOnce(runYosys, m.args, m.files, line => port.postMessage({ id: m.id, line })) }); } catch (e) { port.postMessage({ id: m.id, error: e?.message || String(e) }); } }); }; };
async function build({ top, files, cst, port, version }) {
  let n = 0; const waiting = new Map(), store = {};
  port.onmessage = ({ data: m }) => { const w = waiting.get(m.id); if (!w) return; if (m.line !== undefined) { w.onLine?.(m.line); return; } waiting.delete(m.id); if (m.error !== undefined) w.no(new Error(m.error)); else w.ok(m.files); };
  const yosys = (args, files, onLine) => new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, onLine }); port.postMessage({ id, args, files }); });
  const nextpnr = gowinIo(async () => ({ ...await import(at('tools/nextpnr/bundle.js')), version }), async p => { const r = await fetch(at(`tools/nextpnr/${p.split('/').pop()}`)); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; });
  const r = await runFlow({ top, part: 'gw2ar-18c-qn88-8', device: 'gw2ar-18c', pkg: 'qn88', speed: '-8', family: 'gowin', steps: ['synth', 'translate', 'map', 'par', 'trce', 'bitgen'] },
    { log: line => self.postMessage({ line }), sources: () => files.map(f => ({ path: f.name, lang: 'verilog', text: f.text })), frontEnd: flowFrontEnd, ucf: cst, yosys, nextpnr: { gowin: nextpnr }, write: (k, d) => { store[k] = d; return k; }, read: k => store[k] ?? null, save: () => {} });
  if (!r.ok) throw new Error([r.error?.message || r.error || 'The build failed', ...(r.error?.details || r.error?.lines || [])].join('\n'));
  const fs = store[`${top}.fs`]; return { fs: typeof fs === 'string' ? fs : new TextDecoder().decode(fs), report: r.report, timing: String(store['open/timing.txt'] || '') };
}
self.onmessage = async ({ data: m }) => {
  if (m.serve) { serve(m.serve); return; }
  if (m.warm) { turn = turn.then(async () => { try { const { runYosys } = await load(); await runYosysOnce(runYosys, ['-q', '-p', 'read_verilog a.v; prep; write_json a.json'], { 'a.v': 'module a(input b, output c); assign c = b; endmodule' }, () => {}); self.postMessage({ warm: true }); } catch (e) { self.postMessage({ warm: false, error: e?.message || String(e) }); } }); return; }
  try { self.postMessage({ done: await build(m) }); } catch (e) { self.postMessage({ error: e?.message || String(e) }); }
};
