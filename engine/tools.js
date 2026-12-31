// The heavy tools, in workers of their own: role yosys (kept warm, serves ports), role build (Silinx's flow to the .fs, its Yosys the other's).
import { runYosysOnce } from '../../Silinx/packages/silinx-fpga/src/synth-open-yosys.js';
import { runFlow } from '../../Silinx/packages/silinx-fpga/src/open-flow-core.js';
import { flowFrontEnd } from '../../Silinx/core/synth-front.js';
import { backendOf, bitDbXc7, dbFileNames, dbFilesFrom, ecp5Io, gowinIo, ice40Io, loadDevice, machxo2Io, makeBitDb, nexusIo, nextpnrIo, xc7DbAs, xc7DbPart } from '../../Silinx/packages/silinx-fpga/src/index.js';
import { boardOf } from '../boards/index.js';
import { carryIns } from './carry.js';
import { filled, sources } from '../languages/index.js';

/** How a family's place and route is run, by the folder of its tools (families.js, `tools`); Silinx's flow asks for it by a name of its own. */
const RUN = {
  gowin: (load, tar) => { const io = gowinIo(load, tar); return { ...io, pack: (routed, ...more) => io.pack(carryIns(routed), ...more) }; }, ice40: ice40Io, ecp5: ecp5Io, machxo2: machxo2Io, nexus: nexusIo,
  spartan3e: load => nextpnrIo(load), xc7: load => nextpnrIo(load, 'runNextpnrHimbaechelXilinx'),
};
const json = async (f, need = true) => { const r = await fetch(at(f)); if (!r.ok) { if (need) throw new Error(`${f} is not in the app`); return null; } return new Response(f.endsWith('.gz') ? r.body.pipeThrough(new DecompressionStream('gzip')) : r.body).json(); };
/** Silinx's own data of a Xilinx chip: its description and its bits. */
const DATA = {
  spartan3e: async ({ device, pkg }, part, dir) => { const d = loadDevice(await json(`${dir}/devices/${part}.json.gz`)), files = {}; for (const [k, f] of Object.entries(dbFileNames(device, pkg))) files[k] = await json(`${dir}/bitdb/${f}`, false); const db = makeBitDb(dbFilesFrom(files, pkg), d, part); return { device: () => d, bitDb: () => db }; },
  xc7: async (chip, part, dir) => { const db = bitDbXc7(xc7DbAs(await json(`${dir}/bitdb/xc7/${xc7DbPart(part)}.json.gz`), part)); return { bitDb: () => db }; },
};
const SEVEN = ['artix7', 'spartan7', 'zynq'], STEPS = ['synth', 'translate', 'map', 'par', 'trce', 'bitgen'];

const at = p => new URL(p, self.location.href).href;
let mod = null, turn = Promise.resolve(); const load = () => (mod ||= import(at('tools/yosys/bundle.js')));
const serve = port => { port.onmessage = ({ data: m }) => { turn = turn.then(async () => { try { const { runYosys } = await load(); port.postMessage({ id: m.id, files: await runYosysOnce(runYosys, m.args, m.files, line => port.postMessage({ id: m.id, line })) }); } catch (e) { port.postMessage({ id: m.id, error: e?.message || String(e) }); } }); }; };
async function build({ top, files, board, cst, port, version }) {
  const { family, chip } = boardOf(board); let n = 0; const waiting = new Map(), store = {};
  port.onmessage = ({ data: m }) => { const w = waiting.get(m.id); if (!w) return; if (m.line !== undefined) { w.onLine?.(m.line); return; } waiting.delete(m.id); if (m.error !== undefined) w.no(new Error(m.error)); else w.ok(m.files); };
  const yosys = (args, files, onLine) => new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, onLine }); port.postMessage({ id, args, files }); });
  const dir = `tools/${family.tools}`, part = `${chip.device}${chip.pkg}${chip.speed || ''}`, fam = SEVEN.includes(family.id) ? 'artix7' : family.id, steps = backendOf(fam).steps?.map(x => x.id); self.CHIP = family.database(chip);
  const nextpnr = RUN[family.tools](async () => ({ ...await import(at(`${dir}/gen/bundle.js`)), version }), async p => { const f = ['all', self.CHIP][/\.(\d+)\.tar$/.exec(p)?.[1]]; return f ? new Uint8Array(await (await fetch(at(`${dir}/gen/${f}.tar`))).arrayBuffer()) : null; });
  const r = await runFlow({ top, part, device: chip.device, pkg: chip.pkg, speed: chip.speed || '', family: fam, seed: 1, effort: 1, engine: 'nextpnr', startupClk: 'JtagClk', steps: STEPS.filter(x => !steps || steps.includes(x)) },
    { log: line => self.postMessage({ line }), sources: () => sources(filled(files)), frontEnd: flowFrontEnd, ucf: cst, ...await DATA[family.tools]?.(chip, part, dir), yosys, nextpnr: { [SEVEN.includes(family.id) ? 'xc7' : family.id]: nextpnr }, write: (k, d) => { store[k] = d; return k; }, read: k => store[k] ?? null, save: () => {} });
  if (!r.ok) throw new Error([r.error?.message || r.error || 'The build failed', ...(r.error?.details || r.error?.lines || [])].join('\n'));
  const made = store[`${top}.${family.ext}`]; return { fs: family.ext === 'fs' && typeof made !== 'string' ? new TextDecoder().decode(made) : made, report: r.report, timing: String(store['open/timing.txt'] || '') };
}
self.onmessage = async ({ data: m }) => {
  if (m.serve) { serve(m.serve); return; }
  if (m.warm) { turn = turn.then(async () => { try { const { runYosys } = await load(); await runYosysOnce(runYosys, ['-q', '-p', 'read_verilog a.v; prep; write_json a.json'], { 'a.v': 'module a(input b, output c); assign c = b; endmodule' }, () => {}); self.postMessage({ warm: true }); } catch (e) { self.postMessage({ warm: false, error: e?.message || String(e) }); } }); return; }
  try { self.postMessage({ done: await build(m) }); } catch (e) { self.postMessage({ error: e?.message || String(e) }); }
};
