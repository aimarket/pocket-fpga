// The logic chips, from Silinx's own models of them: for circuits/make.mjs their Verilog, as an FPGA could hold it (no delays; an output let
// go is 'z', which engine/graft.js joins), and for the page parts/chips.json, what is drawn. A new Silinx may bring more: node circuits/make.mjs.
import { PARTS } from '../../Silinx/core/circuit-parts.js';
import { pinPort, verilogDigital } from '../../Silinx/core/circuit-hdl-ics.js';
import { coreText, verilogCoreDigital } from '../../Silinx/core/circuit-hdl-core.js';
import { loadTranslator } from '../../Silinx/core/translate-lazy.js';

// (left out: analog switches, which join two wires either way)
const wanted = ([, d]) => d.kind === 'ic' && !d.pins.some(p => p.dir === 'sw');
const isOut = p => p.dir === 'out' || p.dir === 'oc';
const GATE = { nand: x => `~(${x.join(' & ')})`, and: x => `(${x.join(' & ')})`, or: x => `(${x.join(' | ')})`, nor: x => `~(${x.join(' | ')})`, xor: x => `(${x.join(' ^ ')})`, xnor: x => `~(${x.join(' ^ ')})`, not: x => `~${x[0]}`, buf: x => x[0],
  aoi: (x, t) => { let k = 0; return `~(${t.map(n => `(${x.slice(k, (k += n)).join(' & ')})`).join(' | ')})`; } };

/** The one-shots, whose pulse a real one's resistor and capacitor time, and a slider here: each half's `on`, whose rise starts it; `clr`, at 0 its end;
 *  `once`: not started again before its end; `rest`: what is needed before another start. */
const two = f => [1, 2].map(f), RISE = two(k => ({ on: `clr${k}_n & ~a${k}_n & b${k}`, clr: `clr${k}_n` })), CMOS = two(k => ({ on: `up${k} | ~dn${k}`, clr: `clr${k}_n` }));
const SHOTS = { 74121: [{ on: '(~a1 | ~a2) & b', once: 1 }], 74221: RISE.map((s, i) => ({ ...s, once: 1, rest: `clr${i + 1}_n & (a${i + 1}_n | ~b${i + 1})` })), 74122: [{ on: 'clr_n & (~a1 | ~a2) & b1 & b2', clr: 'clr_n' }], 74123: RISE, '74HC123': RISE, '74AHCT123': RISE, 4098: CMOS, 4528: CMOS, 4538: CMOS };
function oneShot(id, d, shots) {
  const io = d.pins.filter(p => p.dir === 'in' || p.dir === 'out');
  return [`module ${id}(input _clk, input [${shots.length * 32 - 1}:0] _ctl, ${io.map(p => `${p.dir}put ${pinPort(p)}`).join(', ')});`, ...shots.flatMap(({ on, clr, once, rest }, i) => { const k = i + 1; return [
    `  reg [31:0] n${k} = 0; reg was${k} = 1, may${k} = 1; wire on${k} = ${on}; assign q${k} = n${k} != 0, q${k}_n = n${k} == 0;`, `  always @(posedge _clk) begin`, `    was${k} <= on${k}; may${k} <= ${rest ? `(on${k} & ~was${k}) ? 1'b0 : (${rest}) | may${k}` : "1'b1"};`,
    `    if (${clr ? `~${clr}` : "1'b0"}) n${k} <= 0; else if (on${k} & ~was${k} & may${k}${once ? ` & n${k} == 0` : ''}) n${k} <= _ctl[${i * 32} +: 32]; else if (n${k} != 0) n${k} <= n${k} - 1;`, '  end']; }), 'endmodule', ''].join('\n');
}
function verilog(id, d) {
  if (d.pulse) { if (!SHOTS[id.slice(1).toUpperCase()]) throw new Error(`${id}: a one-shot of its own`); return oneShot(id, d, SHOTS[id.slice(1).toUpperCase()]); }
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
const KINDS = [['One-shots', /monostable/i], ['Memories and FIFOs', /ram|rom|register file|fifo|memory/i], ['Counters', /count|divide/i], ['Shift registers', /shift/i], ['Displays and decoders', /decod|7-seg|seven|bcd|display|demultiplex|encod/i], ['Selectors', /select|multiplex|data sel/i], ['Arithmetic', /add|compar|alu|parity|multipl|arith|look-ahead|carry|magnitude/i], ['Flip-flops and latches', /flip|latch|regist/i], ['Buffers', /buffer|driver|transceiver|bus/i], ['Gates', /./]];
export async function chips() {
  await loadTranslator();
  return Object.entries(PARTS).filter(wanted).map(([k, d]) => {
    const id = `c${k}`.toLowerCase(), half = d.dip / 2, name = p => p.name.normalize('NFD'), at = n => (n <= half ? ['L', n - 1] : ['R', d.dip - n]);
    const pins = d.pins.map(p => [p.dir === 'nc' ? '' : pinPort(p), name(p), ...at(p.n), p.dir === 'oc' ? 'out' : p.io ? 'io' : p.dir]);
    return { id, verilog: verilog(id, d), data: { id, n: d.chip, title: d.title, group: KINDS.find(([, re]) => re.test(d.title))[0], cmos: d.family === 'cmos' ? 1 : 0, rows: half, pins, ...(d.pulse && { shots: d.pulse.units.length }) } };
  });
}
