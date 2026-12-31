// The logic chips, from Silinx's own models of them: for circuits/make.mjs their Verilog, as an FPGA could hold it (no delays; an output let
// go is 'z', which engine/graft.js joins), and for the page parts/chips.json, what is drawn. A new Silinx may bring more: node circuits/make.mjs.
import { PARTS } from '../../Silinx/core/circuit-parts.js';
import { pinPort, verilogDigital } from '../../Silinx/core/circuit-hdl-ics.js';
import { coreText, verilogCoreDigital } from '../../Silinx/core/circuit-hdl-core.js';
import { loadTranslator } from '../../Silinx/core/translate-lazy.js';

// (left out: analog switches, which join two wires either way, and what a resistor and a capacitor time)
const wanted = ([, d]) => d.kind === 'ic' && !d.pulse && !d.pins.some(p => p.dir === 'sw');
const isOut = p => p.dir === 'out' || p.dir === 'oc';
const GATE = { nand: x => `~(${x.join(' & ')})`, and: x => `(${x.join(' & ')})`, or: x => `(${x.join(' | ')})`, nor: x => `~(${x.join(' | ')})`, xor: x => `(${x.join(' ^ ')})`, xnor: x => `~(${x.join(' ^ ')})`, not: x => `~${x[0]}`, buf: x => x[0],
  aoi: (x, t) => { let k = 0; return `~(${t.map(n => `(${x.slice(k, (k += n)).join(' & ')})`).join(' | ')})`; } };

function verilog(id, d) {
  const pin = new Map(d.pins.map(p => [p.n, p])), io = d.pins.filter(p => p.dir === 'in' || isOut(p)), L = [];
  const power = d.pins.filter(p => p.dir === 'vcc' || p.dir === 'gnd').map(p => `  wire ${pinPort(p)} = 1'b${+(p.dir === 'vcc')};`);
  if (d.gates) {
    for (const g of d.gates) {
      if (!GATE[g.fn]) throw new Error(`${id}: a gate '${g.fn}'`);
      const e = GATE[g.fn](g.ins.map(n => pinPort(pin.get(n))), g.terms), y = pinPort(pin.get(g.out)), en = (g.en || []).map(([n, a]) => (a === '1' ? '' : '~') + pinPort(pin.get(n)));
      L.push(`  assign ${y} = ${en.length ? `(${en.join(' & ')}) ? ${e} : 1'bz` : d.oc || pin.get(g.out).dir === 'oc' ? `${e} ? 1'bz : 1'b0` : e};`);
    }
  } else {
    // (a disabled output is 1 in Silinx's own, as an FPGA has none within: here it lets go)
    const tri = d.seq?.threeState, off = tri && Object.fromEntries(tri.outs.map(o => [o, `${tri.active === '0' ? '~' : ''}${tri.enable}`]));
    for (const l of (d.core ? verilogCoreDigital(d, id) : verilogDigital(d)).join('\n').split('\n')) {
      const y = /^\s*assign (\w+) = /.exec(l)?.[1], p = y && io.find(q => pinPort(q) === y), en = off?.[y] || /^\s*assign (\w+) = \(o_\1 \| ~\((.*)\)\) & /.exec(l)?.[2];
      L.push(!p ? l.replace(/===/g, '==') : en ? `  assign ${y} = (${en}) ? o_${y} : 1'bz;` : p.dir === 'oc' ? `  assign ${y} = o_${y} ? 1'bz : 1'b0;` : `  assign ${y} = o_${y};`);
    }
  }
  const core = []; if (d.core) coreText(core, id, d, false);
  // (what is there for simulation alone; every control of a flip-flop used)
  const plain = s => s.replace(/^\s*\/\/ synthesis translate_off[\s\S]*?translate_on.*\n/gm, '').replace(/\bUSE_\w+/g, '1').replace(/\^?\w+ ={2,3} \d+'bx+/g, "1'b0").replace(/\b(\d+)'bx+\b/g, "$1'b0");
  return plain([...core, `module ${id}(${io.map(p => `${p.io ? 'inout' : isOut(p) ? 'output' : 'input'} ${pinPort(p)}`).join(', ')});`, ...power, ...L, 'endmodule', ''].join('\n'));
}

/** What a chip is, for its place in the list. */
const KINDS = [['Memories and FIFOs', /ram|rom|register file|fifo|memory/i], ['Counters', /count|divide/i], ['Shift registers', /shift/i], ['Displays and decoders', /decod|7-seg|seven|bcd|display|demultiplex|encod/i], ['Selectors', /select|multiplex|data sel/i], ['Arithmetic', /add|compar|alu|parity|multipl|arith|look-ahead|carry|magnitude/i], ['Flip-flops and latches', /flip|latch|regist/i], ['Buffers', /buffer|driver|transceiver|bus/i], ['Gates', /./]];
export async function chips() {
  await loadTranslator();
  return Object.entries(PARTS).filter(wanted).map(([k, d]) => {
    const id = `c${k}`.toLowerCase(), half = d.dip / 2, name = p => p.name.normalize('NFD'), at = n => (n <= half ? ['L', n - 1] : ['R', d.dip - n]);
    const pins = d.pins.map(p => [p.dir === 'nc' ? '' : pinPort(p), name(p), ...at(p.n), p.dir === 'oc' ? 'out' : p.io ? 'io' : p.dir]);
    return { id, verilog: verilog(id, d), data: { id, n: d.chip, title: d.title, group: KINDS.find(([, re]) => re.test(d.title))[0], cmos: d.family === 'cmos' ? 1 : 0, rows: half, pins } };
  });
}
