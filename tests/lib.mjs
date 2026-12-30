import { runYosysOnce } from '../../Silinx/packages/silinx-fpga/src/synth-open-yosys.js';
import { runYosys } from '../node_modules/@yowasp/yosys/gen/bundle.js';
import { check } from '../engine/compile.js';
import { assign, boardOf } from '../boards/index.js';
import { Runner } from '../engine/runner.js';
const err = console.error; console.error = (...a) => (/yowasp/.test(String(a[0])) ? 0 : err(...a));
export const yosys = (a, f, l) => runYosysOnce(runYosys, a, f, l);
/** A design's text on a bench: parts [{ id, type, … }], wires { 'id.leg': port bit }. */
export async function bench(text, parts = [], wires = {}, more = {}) {
  const files = [{ name: more.name || 'top.v', text }], c = check(files); const errs = c.diags.filter(d => d.severity === 'error'); if (errs.length) throw new Error(JSON.stringify(errs));
  const pins = more.pins || assign(c.ports, {}, boardOf(more.board)), links = Object.fromEntries(Object.entries(wires).map(([k, b]) => [k, pins[b]]));
  const r = await Runner.start({ files, top: c.top, ports: c.ports }, { pins, parts, links, ...more }, yosys);
  return Object.assign(r, { check: c, pins, run(ms) { let f; const d = {}; for (let t = 0; t < ms; t += 10) { this.rate = 1e9; f = this.tick(10, 1e9); Object.assign(d, f.d); if (f.vga) d.vga = f.vga; } return { ...f, d }; } });
}
