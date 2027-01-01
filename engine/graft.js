// The bench's circuits put in the design's netlist: a chip, a sensor or a keypad is a small netlist of its own (circuits/netlists.json, made
// from Verilog by circuits/make.mjs), joined to the design's pins and to the other parts' legs, so that each answers within the cycle it is asked in.
import { splitPads } from '../../Silinx/core/compiled-inout.js';

/** Bit i of a net of n bits, of what gives other than n: a voltage is 12 bits, a level one; a voltage read as a level is its highest bit. */
const as = (l, i, n) => (l.length === n ? l[i] : l.length === 1 ? l[0] : l[l.length - 1]);
const bin = v => (typeof v === 'number' ? v.toString(2).padStart(32, '0') : v);
const maxBit = mod => { let m = 2; const see = b => { if (typeof b === 'number' && b > m) m = b; }; Object.values(mod.ports).forEach(p => p.bits.forEach(see)); Object.values(mod.cells).forEach(c => Object.values(c.connections).forEach(l => l.forEach(see))); Object.values(mod.netnames).forEach(n => n.bits.forEach(see)); return m; };

/** The net each leg is on, 'id.leg' -> its name: the design's port bit at that pin ('led[0]'), else ':' and the pin, or the leg the others go
 *  to. links: 'id.leg' -> a pin, or '#id.leg', another part's leg, or a rail, '=1' or '=0'. Legs on nothing have none. */
export function netsOf(parts, links, pinBit, legsOf) {
  const keys = new Set(parts.flatMap(p => legsOf(p).map(l => `${p.id}.${l}`))), aimed = new Set(Object.values(links).filter(v => v[0] === '#').map(v => v.slice(1))), out = {};
  for (const key of keys) {
    if (!links[key] && !aimed.has(key)) continue;
    let k = key, to = null; for (let n = 0; n < 99; n++) { const v = links[k]; if (!v) break; if (v[0] !== '#') { to = v; break; } if (!keys.has(v.slice(1))) break; k = v.slice(1); }
    out[key] = to === null ? `:${k}` : to[0] === '=' ? to : pinBit[to] ?? `:${to}`;
  }
  return out;
}

/** The module `mod` with the bench's circuits in it. ports: the design's port bits { name: [direction, its net's bit] } (as Yosys gave them);
 *  circuits: [{ id, net (netlists.json's), legs: { leg: net name }, floats: what its inputs read on nothing }]; names: every net a part is on;
 *  fingers: those a finger drives; clock: the design's port bit at the board's clock; loops: true: loops of logic
 *  through the circuits are cut (unloop). Gives { mod, clock (the port's name), nets: { name: { dir, bits: its level, hand: the bits the outside sets, driven } },
 *  outs: { id: { an output for the screen: its bits } }, clashes: [names of the design's outputs a chip drives too] }. */
export function graft(module, { ports, circuits, names, fingers, clock, hz, loops = false }) {
  const { mod } = splitPads(module), m = { ...mod, ports: { ...mod.ports }, cells: { ...mod.cells }, netnames: { ...mod.netnames } }, nets = {}, outs = {}, clashes = []; let top = 1 + maxBit(mod);
  const fresh = n => Array.from({ length: n }, () => top++), one = p => p.bits;
  const cell = (id, type, params, con, out = 'Y') => { m.cells[`:${id}`] = { hide_name: 1, type, parameters: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, bin(v)])), attributes: {}, port_directions: Object.fromEntries(Object.keys(con).map(k => [k, k === out ? 'output' : 'input'])), connections: con }; };
  for (const [name, [dir, bit, port, i]] of Object.entries(ports)) nets[name] = { dir, bits: [bit], hand: dir === 'out' ? null : [one(m.ports[port])[i]], driven: dir !== 'in' };
  for (const v of ['0', '1']) if (names.has(`=${v}`)) nets[`=${v}`] = { dir: 'out', bits: Array(12).fill(v), hand: null, driven: true };
  let main = clock && nets[clock]?.dir === 'in' ? ports[clock] : null; if (main && main[3]) main = null;   // (a clock in a list of inputs: the engine knows a port's first alone)
  if (!main) { m.ports['clk:'] = { direction: 'input', bits: fresh(1) }; main = ['in', m.ports['clk:'].bits[0], 'clk:']; }

  // who drives each net
  const drivers = new Map(), wide = new Map(), rest = new Map();
  for (const c of circuits) for (const [leg, p] of Object.entries(c.net.ports)) { const n = c.legs[leg]; if (!n) continue; wide.set(n, Math.max(wide.get(n) || 1, p.b.length)); if (p.d === 'i') { rest.set(n, c.floats); continue; } if (nets[n]?.dir === 'out') { clashes.push(n); continue; } if (!drivers.has(n)) drivers.set(n, []); drivers.get(n).push({ c, leg, p, open: p.open }); }
  for (const n of names) {
    const of = drivers.get(n);
    if (!nets[n]) { const bits = fresh(wide.get(n) || 1); nets[n] = { dir: 'net', bits, hand: of ? null : bits, driven: !!of || fingers.has(n), rest: rest.get(n) ?? 1 }; if (!of) m.ports[`:${n}`] = { direction: 'input', bits }; }
    const net = nets[n]; if (fingers.has(n)) net.driven = true; if (!of) continue;
    net.driven = true; net.to = net.dir === 'net' ? net.bits : net.hand; net.hand = null; net.rest = 1;
    if (fingers.has(n)) { net.hand = fresh(net.to.length); m.ports[`:${n}`] = { direction: 'input', bits: net.hand }; }
  }

  // each circuit's cells, its inputs the nets themselves
  const gives = new Map();
  for (const c of circuits) {
    let base = 0; const at = new Map(), map = b => { if (typeof b !== 'number') return b; if (at.has(b)) return at.get(b); if (base + b >= top) top = base + b + 1; return base + b; }, set = (p, l) => p.b.forEach((b, i) => { if (typeof b === 'number') at.set(b, l(i)); });
    for (const [leg, p] of Object.entries(c.net.ports)) if (p.d !== 'o') set(p, leg === '_clk' ? () => main[1] : leg === '_hz' ? i => String(hz >>> i & 1) : leg === '_ctl' ? (l => { m.ports[`ctl:${c.id}`] = { direction: 'input', bits: l }; return i => l[i]; })(fresh(p.b.length)) : i => (nets[c.legs[leg]] ? as(nets[c.legs[leg]].bits, i, p.b.length) : String(+c.floats)));
    base = top;
    c.net.cells.forEach(([type, params, con, outs], i) => { m.cells[`:${c.id}:${i}`] = { hide_name: 1, type, parameters: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, k === 'MEMID' ? `\\:${c.id}:${i}` : bin(v)])), attributes: {}, port_directions: Object.fromEntries(Object.keys(con).map(k => [k, outs.includes(k) ? 'output' : 'input'])), connections: Object.fromEntries(Object.entries(con).map(([k, l]) => [k, l.map(map)])) }; });
    if (c.net.ones) m.netnames[`:${c.id}`] = { hide_name: 1, bits: c.net.ones.map(map), attributes: { init: '1'.repeat(c.net.ones.length) } };
    for (const [leg, p] of Object.entries(c.net.ports)) if (p.d !== 'i') { if (/^s_/.test(leg)) (outs[c.id] ||= {})[leg.slice(2)] = p.b.map(map); else gives.set(`${c.id}.${leg}`, { v: (p.o || p.b).map(map), e: p.e?.map(map) }); }
  }

  // each net's level: what drives it; an open wire is low while any pulls it low, a shared one is what the one switched on says
  let k = 0; const gone = new Set();
  for (const [n, of] of drivers) {
    const net = nets[n], open = net.dir === 'inout' || !!net.hand || of.some(d => d.open);
    const all = net.to.map((_, i) => of.flatMap(({ c, leg }) => { const g = gives.get(`${c.id}.${leg}`), n = net.to.length, v = as(g.v, i, n), e = g.e ? as(g.e, i, n) : '1'; if (e === '1') return [v]; const y = fresh(1); cell(`j${k++}`, '$mux', { WIDTH: 1 }, { A: [open ? '1' : '0'], B: [v], S: [e], Y: y }); return y; }).concat(net.hand ? [as(net.hand, i, net.to.length)] : []));
    // (one alone: the whole at once, which a voltage is quicker as)
    if (all.every(l => l.length === 1)) cell(`j${k++}`, '$pos', { A_SIGNED: 0, A_WIDTH: all.length, Y_WIDTH: all.length }, { A: all.flat(), Y: net.to });
    else all.forEach((l, i) => cell(`j${k++}`, open ? '$reduce_and' : '$reduce_or', { A_SIGNED: 0, A_WIDTH: l.length, Y_WIDTH: 1 }, { A: l, Y: [net.to[i]] }));
    for (const to of net.to) gone.add(to);
  }
  // (the design's inputs a circuit drives are the outside's no more: what is left of their ports, inputs of their own)
  for (const [p, port] of Object.entries(m.ports)) if (port.direction === 'input' && port.bits.some(b => gone.has(b))) { delete m.ports[p]; const left = port.bits.filter(b => !gone.has(b)); if (left.length) m.ports[`${p}:rest`] = { direction: 'input', bits: left }; }
  while (loops && unloop(m, (d, i) => { const q = fresh(1); cell(`late${i}`, '$dff', { CLK_POLARITY: 1, WIDTH: 1 }, { CLK: [main[1]], D: [d], Q: q }, 'Q'); return q[0]; }));
  return { mod: m, clock: main[2], nets, outs, clashes: [...new Set(clashes)] };
}

/** A loop of logic that goes through a circuit of the bench's (a latch made of gates, two buses that face each other) cut by one register: a
 *  clock late there, as a real one is late. True: one was found and cut. A loop within the design alone is left, for the engine to refuse. */
function unloop(m, late) {
  const by = new Map(), out = (c, k) => (c.port_directions?.[k] ?? (k === 'Y' ? 'output' : 'input')) === 'output', logic = Object.entries(m.cells).filter(([, c]) => !/ff|latch/.test(c.type) && !(c.type.startsWith('$mem') && /1/.test(c.parameters.RD_CLK_ENABLE)));
  for (const [n, c] of logic) for (const [k, l] of Object.entries(c.connections)) if (out(c, k)) for (const b of l) if (typeof b === 'number') by.set(b, n);
  const seen = new Map(), reads = n => Object.entries(m.cells[n].connections).filter(([k]) => !out(m.cells[n], k)).flatMap(([, l]) => l).filter(b => by.has(b));
  for (const [first] of logic) {
    if (seen.has(first)) continue; const way = [{ n: first, l: reads(first), i: 0 }]; seen.set(first, 1);
    while (way.length) {
      const f = way[way.length - 1]; if (f.i === f.l.length) { seen.set(f.n, 2); way.pop(); continue; }
      const b = f.l[f.i++], d = by.get(b), s = seen.get(d); if (!s) { seen.set(d, 1); way.push({ n: d, l: reads(d), i: 0 }); continue; } if (s === 2) continue;
      const ring = way.slice(way.findIndex(x => x.n === d)), at = ring.find((x, i) => x.n[0] === ':' || (ring[i + 1] || ring[0]).n[0] === ':'); if (!at) continue;
      const bit = at.l[at.i - 1], q = late(bit, Object.keys(m.cells).length), c = m.cells[at.n]; m.cells[at.n] = { ...c, connections: Object.fromEntries(Object.entries(c.connections).map(([k, l]) => [k, out(c, k) ? l : l.map(x => (x === bit ? q : x))])) }; return true;
    }
  }
  return false;
}
