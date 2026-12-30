// The user's Verilog as a running design: Silinx's front end, Yosys at word level, Silinx's compiled engine, and on top
// of its code a recorder (the waves) and the whole state's save and load (the replay of a moment).
import { compile, elaborate } from '../../Silinx/core/compile.js';
import { implRoots, topCandidates } from '../../Silinx/packages/silinx-hdl/src/elaborate.js';
import { netlistOf, compileNetlist, CompileError } from '../../Silinx/core/compiled-sim.js';
import { HELPERS, PIECE, SHORT, WIDE } from '../../Silinx/core/compiled-helpers.js';
import { hdlCheck } from '../../Silinx/core/hdl-check.js';

import { primitiveSources } from '../../Silinx/packages/silinx-hdl/src/unisim.js';

export { CompileError };
const sourcesOf = files => files.map(f => ({ path: f.name, text: f.text, lang: 'verilog', role: 'design' }));

/** The files as Silinx reads them, with the models of Gowin's own blocks they use (a PLL's). */
export const withPrimitives = files => { const s = sourcesOf(files); return [...primitiveSources(s), ...s]; };

/** The files checked: { diags: [{ file, line, severity, message }], top, ports: [{ name, dir, w }], benches: [module…], tops: the modules
 *  that can go on the board }; prefer: the one asked for. */
export function check(files, prefer) {
  const sources = withPrimitives(files), diags = [], seen = new Set(), lib = compile(sources);
  const mine = name => files.some(f => f.name === lib.modules.get(name.toLowerCase())?.file), tops = names => names.filter(mine).flatMap(name => { try { const { top } = elaborate(lib, name); return [{ name, file: top.file || lib.modules.get(name.toLowerCase())?.file, ports: top.ports.map(p => ({ name: p.name, dir: p.dir, w: p.sig?.t?.w ?? 1, lsb: Math.min(p.sig?.t?.left ?? 0, p.sig?.t?.right ?? 0) })) }]; } catch { return []; /* its diagnostics say why */ } });
  // (a test bench is not the design, what it tests may be)
  const alone = tops(topCandidates(lib)).filter(t => !t.ports.length), withPorts = tops(implRoots(lib, { visible: n => mine(n) && !alone.some(t => t.name === n) })).filter(t => t.ports.length);
  const top = withPorts.find(t => t.name === prefer) || withPorts.find(t => t.name === 'top') || withPorts[0] || null, benches = alone.map(t => ({ name: t.name, file: t.file }));
  // (a test bench's file is checked for errors alone: its clock is made by logic)
  for (const f of files) for (const d of hdlCheck({ path: f.name, sources, lint: !benches.some(b => b.file === f.name) }).diags) {
    const k = `${d.file}:${d.line}:${d.message}`;
    if (!seen.has(k)) { seen.add(k); diags.push({ file: d.file || f.name, line: d.line || 1, severity: d.severity, message: d.message }); }
  }
  return { diags, top: top?.name || null, ports: top?.ports || [], benches, tops: withPorts.map(t => ({ name: t.name, file: t.file })) };
}

/** The design's word-level netlist (run: Yosys). */
export async function netlist(files, top, run) {
  const lib = compile(withPrimitives(files)), bad = lib.errors.find(e => e.severity === 'error');
  if (bad) throw new CompileError(`Line ${bad.line}: ${bad.message}`);
  const design = elaborate(lib, top), err = design.diags.find(d => d.severity === 'error');
  if (err) throw new CompileError(`Line ${err.line}: ${err.message}`);
  return netlistOf(design, { run });
}

const bin = (v, n) => v.toString(2).padStart(n, '0');
/** A keypad's contacts put in the netlist (its lines answer within the cycle, however fast the design scans): ins and outs, the
 *  bits of its lines the design reads and drives; keys: ins.length x outs.length bits of a new input `name`. */
export function addKeypad(json, top, name, ins, outs, pullUp) {
  const mod = json.modules[top];
  let next = 1 + maxBit(mod);
  const fresh = n => Array.from({ length: n }, () => next++);
  const cell = (id, type, params, con) => { mod.cells[`${name}_${id}`] = { hide_name: 1, type, parameters: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, bin(v, 32)])), attributes: {}, port_directions: Object.fromEntries(Object.keys(con).map(k => [k, k === 'Y' ? 'output' : 'input'])), connections: con }; };
  const keys = fresh(ins.length * outs.length), n = outs.length;
  mod.ports[name] = { direction: 'input', bits: keys };
  let lines = outs;
  if (pullUp) { lines = fresh(n); cell('n', '$not', { A_SIGNED: 0, A_WIDTH: n, Y_WIDTH: n }, { A: outs, Y: lines }); }
  ins.forEach((bit, i) => {
    const a = fresh(n), o = pullUp ? fresh(1) : [bit];
    cell(`a${i}`, '$and', { A_SIGNED: 0, B_SIGNED: 0, A_WIDTH: n, B_WIDTH: n, Y_WIDTH: n }, { A: lines, B: keys.slice(i * n, i * n + n), Y: a });
    cell(`o${i}`, '$reduce_or', { A_SIGNED: 0, A_WIDTH: n, Y_WIDTH: 1 }, { A: a, Y: o });
    if (pullUp) cell(`v${i}`, '$logic_not', { A_SIGNED: 0, A_WIDTH: 1, Y_WIDTH: 1 }, { A: o, Y: [bit] });
  });
  // (the lines it drives are inputs of the outside no more: what is left of their ports, inputs of their own)
  const driven = new Set(ins);
  for (const [p, port] of Object.entries(mod.ports)) if (port.direction === 'input' && port.bits.some(b => driven.has(b))) {
    delete mod.ports[p]; const left = port.bits.filter(b => !driven.has(b)); if (left.length) mod.ports[`${p}_rest`] = { direction: 'input', bits: left };
  }
}
function maxBit(mod) { let m = 2; const see = b => { if (typeof b === 'number' && b > m) m = b; }; Object.values(mod.ports).forEach(p => p.bits.forEach(see)); Object.values(mod.cells).forEach(c => Object.values(c.connections).forEach(l => l.forEach(see))); Object.values(mod.netnames).forEach(n => n.bits.forEach(see)); return m; }

/** The netlist compiled: { model }, its code's state saved and loaded whole (inst.snap(), inst.load()); with `watch`, the parts'
 *  levels, pairs, pins and screen (compileNetlist's), and `tracks` ([variable index…]) recorded: every change of each, up to
 *  a budget between two takes; `probes` ([[net bit] or an open wire's [its level, driven]…]): an oscilloscope's, inst.probes(). */
export function build(json, top, { watch = null, tracks = [], probes = [] } = {}) {
  const ears = watch?.pins || [], pins = [...ears, ...probes.flat()], rec = tracks.length > 0;
  const input = Object.values(json.modules[top].ports).find(p => p.direction === 'input' && p.bits.length)?.bits[0];
  const w = watch || rec || probes.length ? { ...watch, pins: rec && input != null ? [...pins, input] : pins } : null;
  const model = compileNetlist(json, { top, watch: w });
  let code = model.code;
  if (probes.length) {
    // (each change: in the burst while it lasts, and among the first three of its slice; none is looked at before cycle PA)
    const test = i => `\\{ const t = ([^\\n]*?); if \\(t !== q${i}\\) \\{ PT\\.push\\(UB \\+ cy, ${i}, t\\); q${i} = t; \\} \\}`; let i = ears.length, hits = 0; const at = [];
    probes.forEach((p, k) => {
      at.push(i); code = code.replace(new RegExp(p.map((_, j) => test(i + j)).join('\\n'), 'g'), (_, a, b) => { hits++; return `{ const t = ${p.length > 1 ? `(${b}) ? (${a}) : 1` : a}; if (t !== q${at[k]}) { q${at[k]} = t; if (UB + cy >= PA[${k}]) seen(${k}, UB + cy, t); } }`; }); i += p.length;
    });
    if (hits !== 2 * probes.length) throw new CompileError('the oscilloscope found no place in the design’s code');
    const n = probes.length, all = f => probes.map((_, k) => f(k)).join(', ');
    code = code.replace('function run(n) {', () => `const PB = new Int32Array(${n}), PC = new Int32Array(${n}), PN = new Float64Array(${n}), PW = new Float64Array(${n}), PA = new Float64Array(${n}), PX = [${all(() => '[]')}], PS = [${all(() => '[]')}];\nfunction seen(k, c, t) { if (PB[k] > 0) { PB[k]--; PX[k].push(c, t); } if (c >= PN[k]) { PN[k] = c + PW[k]; PC[k] = 3; } if (PC[k] > 0) { PC[k]--; PS[k].push(c, t); } PA[k] = PB[k] > 0 || PC[k] > 0 ? 0 : PN[k]; }\nfunction run(n) {`)
      // (what each gave since the last take; a burst that ran out, or a fresh start, begins again with the level there)
      .replace(/^return \{ run,/m, () => `function probes(budget, slices, fresh) { return [${all(k => `Q${at[k]}`)}].map((v, k) => { const r = { e: PX[k].splice(0), full: PB[k] === 0, s: PS[k].splice(0), v }; if (fresh || r.full) PX[k].push(UB, v); PB[k] = budget; PW[k] = slices[k]; PA[k] = 0; if (fresh) PN[k] = 0; return r; }); }\nreturn { probes, run,`);
  }
  if (rec && input != null) {
    const mark = new RegExp(`\\{ const t = [^\\n]*?; if \\(t !== q${pins.length}\\) \\{ PT\\.push\\(UB \\+ cy, ${pins.length}, t\\); q${pins.length} = t; \\} \\}`, 'g');
    let hits = 0;
    code = code.replace(mark, () => { hits++; const one = tracks.map((v, i) => `if (first || v${v} !== r${i}) { r${i} = v${v}; if (B[${i}] > 0) { B[${i}]--; T${i}.push(UB + cy, r${i}); } }`).join('\n');
      // (one test for all, those of up to 32 bits: most cycles change none)
      return `if (first ${tracks.map((v, i) => (model.vars[v].kind === 'b' ? `|| v${v} !== r${i}` : '')).join(' ')} || (${tracks.map((v, i) => (model.vars[v].kind === 'b' ? '0' : `(v${v} ^ r${i})`)).join(' | ')}) !== 0) { ${one}\nfirst = false; }`; });
    if (hits !== 2) throw new CompileError('the recorder found no place in the design’s code');
    const list = f => tracks.map((_, i) => f(i)).join(', ');
    code = code.replace('function run(n) {', () => `const B = new Int32Array(${tracks.length}); let FIRST = true, ${list(i => `R${i} = 0`)};\nconst ${list(i => `T${i} = []`)};\nfunction run(n) {\nlet ${list(i => `r${i} = ${model.vars[tracks[i]].kind === 'b' ? `R${i}` : model.vars[tracks[i]].w < 32 ? `R${i} | 0` : `+R${i}`}`)}, first = FIRST; FIRST = false;`)
      .replace(/^(\s*)UB \+= cy;/m, (m, s) => `${s}${tracks.map((_, i) => `R${i} = r${i};`).join(' ')}\n${m}`);
    // (a track that ran out of its budget starts again with its value at the next run)
    code = code.replace(/^return \{ (?=(probes, )?run,)/m, () => `function record(budget, all) { const out = [${list(i => `{ e: T${i}.splice(0), full: B[${i}] === 0 }`)}]; ${tracks.map((v, i) => `if (all || B[${i}] === 0) { ${model.vars[v].kind === 'b' ? `R${i} = undefined;` : `R${i} = ~R${i};`} } B[${i}] = budget;`).join(' ')} if (all) FIRST = true; return out; }\nreturn { record, `);
  }
  const names = /function vals\(\) \{ return \[([^\]]*)\]/.exec(code)[1], more = [...code.matchAll(/^let (P\d+)\b/gm)].map(m => m[1]), all = [names, ...more].filter(Boolean).join(', ');
  const ub = /^let UB = 0;/m.test(code);
  code = code.replace(/^return \{ /m, () => `function snap() { return [${all}]; }\nfunction load(a, cycle) { [${all}] = a; ${ub ? 'UB = cycle;' : ''} }\nreturn { snap, load, `);
  return Object.assign(model, { source: { json, top }, make: new Function('H', code), code, tracks });
}

/** A running instance: run(n) in pieces V8 optimizes well, and what the engine gives. */
export function instance(model) {
  const inst = model.make({ ...HELPERS, Error: CompileError }), piece = model.vars.length > WIDE ? SHORT : PIECE;
  inst.go = n => { for (; n > piece; n -= piece) inst.run(piece); inst.run(n); };
  inst.run(0);
  return inst;
}
