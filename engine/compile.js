// The user's design as a running one: Silinx's front end, Yosys at word level, Silinx's compiled engine, and on top
// of its code a recorder (the waves) and the whole state's save and load (the replay of a moment).
import { compile, elaborate } from '../../Silinx/core/compile.js';
import { implRoots, topCandidates } from '../../Silinx/packages/silinx-hdl/src/elaborate.js';
import { netlistOf, compileNetlist, CompileError } from '../../Silinx/core/compiled-sim.js';
import { HELPERS, PIECE, SHORT, WIDE } from '../../Silinx/core/compiled-helpers.js';
import { hdlCheck } from '../../Silinx/core/hdl-check.js';
import { filled, isData, missing, sources } from '../languages/index.js';
import { primitiveSources } from '../../Silinx/packages/silinx-hdl/src/unisim.js';

export { CompileError };

/** The files as Silinx reads them, with the models of Gowin's own blocks they use (a PLL's). */
export const withPrimitives = files => { const s = sources(files); return [...primitiveSources(s), ...s]; };

/** The files checked: { diags: [{ file, line, severity, message }], top, ports: [{ name, dir, w }], benches: [module…], tops: the modules
 *  that can go on the board, each with its ports }; prefer: the one asked for. */
export function check(files, prefer) {
  const all = withPrimitives(files), diags = [], seen = new Set(), lib = compile(all);
  // (a Verilog module is kept by its name as written, a VHDL one in small letters)
  const fileOf = name => (lib.modules.get(name) || lib.modules.get(name.toLowerCase()))?.file, mine = name => files.some(f => f.name === fileOf(name)), tops = names => names.filter(mine).flatMap(name => { try { const { top } = elaborate(lib, name); return [{ name, file: top.file || fileOf(name), ports: top.ports.map(p => ({ name: p.name, dir: p.dir, w: p.sig?.t?.w ?? 1, lsb: Math.min(p.sig?.t?.left ?? 0, p.sig?.t?.right ?? 0) })) }]; } catch { return []; /* its diagnostics say why */ } });
  // (a test bench is not the design, what it tests may be)
  const alone = tops(topCandidates(lib)).filter(t => !t.ports.length), withPorts = tops(implRoots(lib, { visible: n => mine(n) && !alone.some(t => t.name === n) })).filter(t => t.ports.length);
  const top = withPorts.find(t => t.name === prefer) || withPorts.find(t => t.name === 'top') || withPorts[0] || null, benches = alone.map(t => ({ name: t.name, file: t.file }));
  // (a test bench's file is checked for errors alone: its clock is made by logic)
  for (const { file, line, name, sure } of missing(files)) diags.push({ file, line, severity: sure ? 'error' : 'warning', message: `${name} is not in the project` });
  for (const f of files) if (!isData(f.name)) for (const d of hdlCheck({ path: f.name, sources: all, lint: !benches.some(b => b.file === f.name) }).diags) {
    const k = `${d.file}:${d.line}:${d.message}`;
    if (!seen.has(k)) { seen.add(k); diags.push({ file: d.file || f.name, line: d.line || 1, severity: d.severity, message: d.message }); }
  }
  // (a file that is no Verilog at all may have thousands)
  return { diags: diags.sort((a, b) => (b.severity === 'error') - (a.severity === 'error')).slice(0, 200), top: top?.name || null, ports: top?.ports || [], benches, tops: withPorts.map(t => ({ name: t.name, file: t.file, ports: t.ports })) };
}

/** The design's word-level netlist (run: Yosys). */
export async function netlist(files, top, run) {
  const lib = compile(withPrimitives(filled(files))), bad = lib.errors.find(e => e.severity === 'error');
  if (bad) throw new CompileError(`Line ${bad.line}: ${bad.message}`);
  const design = elaborate(lib, top), err = design.diags.find(d => d.severity === 'error');
  if (err) throw new CompileError(`Line ${err.line}: ${err.message}`);
  return netlistOf(design, { run });
}

const STEP = 16;   // (of 4095)
/** Bits as one number: a stretch of a variable's as they lie, others added up. */
function sum(bits) {
  const at = bits.map(x => /^\(*(v\d+)(?: >>> (\d+))?\)*(?: & 1\)*)?$/.exec(x)), from = +(at[0]?.[2] || 0);
  return bits.length > 1 && at.every((m, i) => m && m[1] === at[0][1] && +(m[2] || 0) === from + i) ? `(${at[0][1]} >>> ${from}) & ${2 ** bits.length - 1}` : bits.map((x, i) => (i ? `(${x}) * ${2 ** i}` : `(${x})`)).join(' + ');
}
/** The netlist compiled: { model }, its code's state saved and loaded whole (inst.snap(), inst.load()); with `watch`, the parts'
 *  levels, pairs, pins and screen (compileNetlist's), and `tracks` ([variable index…]) recorded: every change of each, up to
 *  a budget between two takes; `probes` ([[net bit]…]): an oscilloscope's, inst.probes(). */
export function build(json, top, { clock = null, watch = null, tracks = [], probes = [] } = {}) {
  const ears = watch?.pins || [], pins = [...ears, ...probes.flat()], rec = tracks.length > 0;
  const input = Object.values(json.modules[top].ports).find(p => p.direction === 'input' && p.bits.length)?.bits[0];
  const w = watch || rec || probes.length ? { ...watch, pins: rec && input != null ? [...pins, input] : pins } : null;
  const model = compileNetlist(json, { top, clock, watch: w });
  let code = model.code;
  if (probes.length) {
    // (each change, a voltage's of 13 mV or more: in the burst while it lasts, and among the first three of its slice; none is looked at before cycle PA)
    const test = i => `\\{ const t = ([^\\n]*?); if \\(t !== q${i}\\) \\{ PT\\.push\\(UB \\+ cy, ${i}, t\\); q${i} = t; \\} \\}`; let i = ears.length, hits = 0; const at = [];
    probes.forEach((p, k) => {
      at.push(i); code = code.replace(new RegExp(p.map((_, j) => test(i + j)).join('\\n'), 'g'), (...m) => { hits++; return `{ const t = ${sum(m.slice(1, 1 + p.length))}; if (${p.length > 1 ? `Math.abs(t - q${at[k]}) >= ${STEP}` : `t !== q${at[k]}`}) { q${at[k]} = t; if (UB + cy >= PA[${k}]) seen(${k}, UB + cy, t); } }`; }); i += p.length;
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
  return Object.assign(model, { source: { json, top, clock }, make: new Function('H', code), code, tracks });
}

/** A running instance: run(n) in pieces V8 optimizes well, and what the engine gives. */
export function instance(model) {
  const inst = model.make({ ...HELPERS, Error: CompileError }), piece = model.vars.length > WIDE ? SHORT : PIECE;
  inst.go = n => { for (; n > piece; n -= piece) inst.run(piece); inst.run(n); };
  inst.run(0);
  return inst;
}
