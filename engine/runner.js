// A design running on the bench: its parts read and driven, every signal's changes kept for the waves, its state saved now and then
// so that any moment kept can be run again exactly. No worker, no DOM: tests/ runs it in Node.
import { build, CompileError, instance, netlist } from './compile.js';
import { graft, netsOf } from './graft.js';
import CIRCUITS from '../circuits/netlists.json' with { type: 'json' };
import { activeLow, bitsOf } from './ports.js';
import { serial, ws2812 } from './devices.js';
import { BURST } from './scope.js';
import { boardOf } from '../boards/index.js';
import { legDir, PARTS, stateOf } from '../parts/index.js';
import { vgaPixels } from '../../Silinx/core/vga.js';
import { textBytes, uartFrames } from '../../Silinx/core/uart.js';

const SEGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'], KEEP = 300, BUDGET = 40, EVENTS = 40000, BUSY = null, now = () => performance.now();
const partsOf = (bits, src) => { const l = []; bits.forEach((b, i) => { const s = typeof b === 'number' ? src.get(b) : null, p = l[l.length - 1]; if (!s) { if (b === '1') l.push({ one: 1, pos: i, len: 1 }); } else if (p && p.v === s[0] && p.off + p.len === s[1] && p.pos + p.len === i) p.len++; else l.push({ v: s[0], off: s[1], len: 1, pos: i }); }); return l; };

export class Runner {
  /** design: { files, top, ports }; bench: { board, pins, parts, links, baud, state, signals }; yosys: its run(). */
  static async start(design, bench, yosys) {
    const nl = await netlist(design.files, design.top, yosys);
    return new Runner(design, nl, bench);
  }
  constructor(design, nl, bench) {
    this.design = design; this.nl = nl; this.cycle = 0; this.rate = 20000; this.speed = 1; this.values = {}; this.queue = []; this.inputs = []; this.snaps = []; this.logs = new Map(); this.state = bench.state || {};
    this.board = boardOf(bench.board); this.hz = this.board.hz; this.wire(bench);
  }
  /** The bench's wires as they are now: the design goes on where it was, unless its netlist changed (a chip, a keypad). */
  wire(bench, record = this.recording ?? true) {
    this.recording = record;
    const json = structuredClone(this.nl.json), top = this.nl.top, mod = json.modules[top], ports = {}, pinBit = {}, legsOf = p => Object.keys(PARTS[p.type].legs);
    for (const p of this.design.ports) { const nb = mod.ports[p.name]?.bits || []; bitsOf(p).forEach((b, i) => { if (nb[i] !== undefined) ports[b] = [p.dir, nb[i], p.name, i]; }); }
    for (const [b, pin] of Object.entries(bench.pins)) if (b in ports) pinBit[pin] = b;
    // (the board's own parts, a knob, a screen's socket, are parts as the bench's, wired to its pins for good)
    const parts = this.parts = [...bench.parts, ...this.board.parts], links = { ...bench.links }; for (const p of this.board.parts) for (const [l, pin] of Object.entries(p.links)) links[`${p.id}.${l}`] = pin;
    const on = netsOf(parts, links, pinBit, legsOf);
    this.bench = bench; this.legs = Object.fromEntries(parts.map(p => [p.id, Object.fromEntries(legsOf(p).map(l => [l, on[`${p.id}.${l}`]]))]));
    const circuits = [], fingers = new Set(), names = new Set(Object.values(on));
    for (const p of parts) {
      const P = PARTS[p.type], g = this.legs[p.id], name = P.circuit?.(p); if (name) circuits.push({ id: p.id, net: CIRCUITS[name], legs: g, floats: P.floats ?? 1, name });
      if (P.drive) for (const [l, n] of Object.entries(g)) if (n && legDir(p.type, l) === 'in') fingers.add(n);
    }
    // (the board's clock is the design's port on its pin, else one so named that nothing is wired to)
    const clock = this.board.clocks.map(c => pinBit[c.pin]).find(Boolean) || this.design.ports.filter(p => p.dir === 'in' && p.w === 1 && !p.vec && /cl(oc)?k|osc/i.test(p.name) && !names.has(p.name)).map(p => p.name)[0];
    const make = loops => { const g = graft(mod, { ports, circuits, names, fingers, clock, hz: this.hz, loops }); json.modules[top] = g.mod; return [g, build(json, top, { clock: g.clock })]; };
    let g, lean; try { [g, lean] = make(false); } catch (e) { if (!circuits.length || !/loop/.test(e.message)) throw e; [g, lean] = make(true); }
    const sig = JSON.stringify(circuits.map(c => [c.id, c.name, c.legs, Object.values(c.legs).map(n => n && fingers.has(n))])), same = this.lean && sig === this.sig && lean.vars.length === this.lean.vars.length, kept = same ? this.inst.snap() : null, mems = same ? this.inst.mems.map(m => m.slice()) : null, nets = this.nets = g.nets;
    if (this.lean && !same) this.forget();
    this.lean = lean; this.sig = sig; this.warnings = [...this.nl.warnings, ...lean.warnings]; this.clock = g.clock; this.outs = Object.entries(g.outs).map(([id, o]) => ({ id, o: Object.entries(o).map(([k, bits]) => [k, partsOf(bits, lean.src)]), was: '' })); this.clashes = g.clashes;

    // what is listened to: { levels, pairs, pins, vga }, its keys as the screens know them
    const out = n => (n && nets[n]?.driven ? nets[n].bits.at(-1) : undefined);
    const watch = { levels: [], pairs: [], pins: [] }; this.lights = []; this.fixed = []; this.ears = []; this.screen = null; this.devs = {};
    const light = (key, b, low) => { const n = out(b); if (n === undefined) return; if (typeof n === 'string') this.fixed.push([key, +(n === '1') ^ low]); else { this.lights.push({ key, low }); watch.levels.push({ bit: n, on: 1 }); } };
    const both = (key, a, al, b, bl) => { const x = out(a), y = out(b); if (x === undefined || y === undefined) return; if (typeof x === 'string' || typeof y === 'string') return; this.dual.push(key); watch.pairs.push([{ bit: x, on: al ? 0 : 1 }, { bit: y, on: bl ? 0 : 1 }]); };
    const ear = (dev, leg, b) => { const n = out(b); if (n === undefined) return; if (typeof n === 'string') { dev.edge(leg, +(n === '1'), 0); return; } this.ears.push({ dev, leg }); watch.pins.push(n); };
    const had = this.scopes || {}, probe = n => nets[n].bits; this.scopes = {}; this.probed = [];
    this.dual = [];
    const { leds, digits, colour, tx } = this.board, hz = this.hz, listen = (id, make, legs, keep = true) => { const dev = (keep && this.old?.[id]) || make(hz); this.devs[id] = dev; for (const [l, b] of Object.entries(legs)) ear(dev, l, b); };
    leds.forEach(o => light(o.key, pinBit[o.pin], o.low ? 1 : 0));
    digits.forEach((d, i) => d.segs.forEach((pin, k) => { const key = `dg${i}.${SEGS[k]}`; if (d.sel) both(key, pinBit[pin], d.low, pinBit[d.sel], d.selLow); else light(key, pinBit[pin], d.low); }));
    for (const p of parts) {
      const g = this.legs[p.id];
      // (what a part may ask to see of the design: parts/index.js)
      PARTS[p.type].watch?.(p, { legs: g,
        light: (key, l, low) => light(`${p.id}.${key}`, g[l], low ? 1 : 0),
        pair: (key, a, al, b, bl) => both(`${p.id}.${key}`, g[a], al, g[b], bl),
        listen: make => listen(p.id, make, g),
        video: (hs, vs, rgb) => { if (this.screen || typeof out(g[hs]) !== 'number' || typeof out(g[vs]) !== 'number') return; watch.vga = { hs: out(g[hs]), vs: out(g[vs]), rgb: rgb.flatMap(l => { const x = out(g[l[0]]) ?? '0'; return l.map(q => out(g[q]) ?? x).reverse(); }) }; this.screen = p.id; this.depth = rgb.map(l => l.length); },
        probe: make => { const dev = this.scopes[p.id] = had[p.id] || make(hz); dev.set(p); Object.values(g).forEach((n, k) => { const b = n !== this.clock && n; dev.on(k, b || null, b && probe(b).length > 1); if (b) this.probed.push({ dev, k, net: probe(b) }); }); } });
    }
    if (pinBit[colour?.pin]) listen('ws', () => ws2812(1, hz), { DIN: pinBit[colour.pin] });
    if (pinBit[tx?.pin]) listen('tx', () => serial(bench.baud || 115200, hz), { TX: pinBit[tx.pin] }, this.baud === bench.baud);
    this.baud = bench.baud; this.old = this.devs;

    this.pick(bench.signals);
    this.model = build(json, top, { clock: g.clock, watch, tracks: record ? this.tracks : [], probes: this.probed.map(x => x.net) });
    this.inst = instance(this.model); this.replay = this.mirror = null;
    if (kept) { this.inst.load(kept, this.cycle); this.inst.mems.forEach((m, i) => m.set(mems[i])); }
    this.inst.record?.(BUDGET); this.inst.take();

    // the inputs: each net bit's port and place; those nothing drives at rest
    this.where = new Map(); for (const p of lean.inputs) p.bits?.forEach((b, i) => { if (typeof b === 'number') this.where.set(b, [p, i]); });
    this.pinBit = pinBit;
    for (const [n, x] of Object.entries(nets)) if (x.hand && n !== g.clock) this.setBit(n, x.dir === 'inout' ? 1 : x.dir === 'net' || x.rest !== undefined ? x.rest : +(activeLow(ports[n][2]) || pinBit[this.board.rx?.pin] === n));
    for (const p of parts) this.control(p);
    for (const { key } of [...this.board.buttons, ...this.board.switches]) this.set(key, 0, this.state[key] ? 1 : 0);
    this.inst.run(0); this.inst.probes?.(BURST, this.slices(), true); if (!this.snaps.length) this.snapshot();
  }
  forget() { this.cycle = 0; this.snaps = []; this.inputs = []; this.logs = new Map(); this.queue = []; this.values = {}; this.old = this.scopes = null; }

  // ---- the inputs
  put(name, i, v, c = this.cycle) {
    const p = this.lean.inputs.find(q => q.name === name); if (!p) return;
    const old = this.values[name] ?? 0n, nv = v ? old | 1n << BigInt(i) : old & ~(1n << BigInt(i)); if (nv === old && this.values[name] !== undefined) return;
    this.values[name] = nv; const x = p.kind === 'b' ? nv : Number(nv); this.inst.set(p.v, x); this.inputs.push([c, p.v, x]); const g = this.logs.get(p.v); if (g) { g.c.push(c); g.v.push(x); }
  }
  setBit(n, v) { for (const h of this.nets[n]?.hand || []) { const w = this.where.get(h); if (w) this.put(w[0].name, w[1], v); } }
  /** A part's control as its state says: on its legs, or in its circuit. */
  control(p) {
    const P = PARTS[p.type], s = stateOf(P, this.state[p.id]), g = this.legs[p.id], port = P.ctl && this.lean.inputs.find(q => q.name === `ctl:${p.id}`); P.drive?.(p, s, { idle: !this.queue.length, set: (l, v) => { if (g[l]) this.setBit(g[l], v); } });
    if (port) { const v = BigInt(P.ctl(p, s, this.hz)); port.bits.forEach((_, i) => this.put(port.name, i, v >> BigInt(i) & 1n)); }
  }
  /** What a finger does: id (a button or a switch of the board's, 's1', 'w0', or a part's), v its state (on, or a bit for each of its keys), or a knob's step. */
  set(id, _, v) {
    this.state[id] = v; const o = this.board.buttons.find(x => x.key === id) || this.board.switches.find(x => x.key === id);
    if (o) { const b = this.pinBit[o.pin]; if (b) this.setBit(b, !!v !== !!o.low); return; }
    const p = this.parts.find(q => String(q.id) === String(id)); if (p) this.control(p);
  }
  turn(id, d) {
    const p = this.parts.find(q => String(q.id) === String(id)); if (!p) return; const g = this.legs[p.id], t = Math.max(this.cycle, this.queue[this.queue.length - 1]?.[0] ?? 0) + 1;
    for (const [s, l, v] of PARTS[p.type].steps(d)) if (g[l]) this.queue.push([Math.round(t + s * this.hz), g[l], v]);
  }
  type(text) { const b = this.pinBit[this.board.rx?.pin]; if (!b) return false; const t = Math.max(this.cycle, this.queue[this.queue.length - 1]?.[0] ?? 0) + 1; for (const s of uartFrames(textBytes(text), 1e12 / (this.baud || 115200))) this.queue.push([Math.round(t + s.dt * this.hz / 1e12), b, s.level]); return true; }

  // ---- the run
  go(n) {
    const SNAP = this.hz / 10; for (const end = this.cycle + n; this.cycle < end;) {
      while (this.queue.length && this.queue[0][0] <= this.cycle) { const [, b, v] = this.queue.shift(); this.setBit(b, v); }
      const next = Math.min(end, this.queue[0]?.[0] ?? end, this.snaps[this.snaps.length - 1].c + SNAP), k = next - this.cycle; this.inst.go(k); this.cycle = next;
      if (next - this.snaps[this.snaps.length - 1].c >= SNAP) this.snapshot();
    }
  }
  snapshot() {
    const m = this.inst.mems.map(x => x.slice()), size = m.reduce((a, x) => a + (x.byteLength || x.length * 16), 0);
    this.snaps.push({ c: this.cycle, s: this.inst.snap(), m }); const keep = Math.max(20, Math.min(KEEP, Math.floor(6e7 / (size + 1))));
    if (this.snaps.length > keep) { this.snaps.splice(0, this.snaps.length - keep); const c = this.snaps[0].c, i = this.inputs.findIndex(e => e[0] >= c); if (i > 500) this.inputs.splice(0, i); }
  }
  /** dt ms of the board's time, in at most `budget` ms of this machine's: what the screens show. */
  tick(dt, budget = 14) {
    const want = Math.round(Math.min(dt, 100) * this.hz / 1000), n = Math.max(1, Math.min(want, Math.floor(this.rate * budget))), t = now();
    this.go(n); const ms = now() - t; if (ms > 0.2) this.rate += (n / ms - this.rate) * (ms > budget ? 0.6 : 0.2); this.speed += (n / want - this.speed) * 0.1;
    const f = this.frame(n);
    if (this.recording && !this.watched && this.speed < 0.8 && this.cycle > this.hz / 2) { this.wire(this.bench, false); this.lost = this.cycle; }
    return f;
  }
  /** The waves looked at, or not: recorded again when they were not for speed, the last moments run again to fill them in. */
  look(on) {
    this.watched = on; if (!on || this.recording) return; const end = this.cycle, from = Math.max(this.lost, this.snaps[0].c, end - Math.round(this.rate * 700)); this.wire(this.bench, true);
    for (const v of this.tracks) { const g = this.logs.get(v); g.c.push(this.lost); g.v.push(BUSY); }
    const slice = Math.max(20000, Math.ceil((end - from) / 60)); for (let a = from; a < end; a += slice) { const b = Math.min(end, a + slice), l = this.again(a, b, BUDGET); if (l) for (const v of this.tracks) { const g = this.logs.get(v), x = l.get(v); for (let i = 0; i < x.c.length; i++) { g.c.push(x.c[i]); g.v.push(x.v[i]); } } }
  }
  frame(n) {
    const { counts } = this.inst.take(), out = { cycle: this.cycle, speed: this.speed, l: {}, d: {} }, nl = this.lights.length;
    this.lights.forEach((x, i) => { const d = counts[i] / n; out.l[x.key] = +(x.low ? 1 - d : d).toFixed(3); }); for (const [k, v] of this.fixed) out.l[k] = v;
    this.dual.forEach((k, i) => { out.l[k] = +(counts[nl + i] / n).toFixed(3); });
    const p = this.inst.pins?.take?.() || []; for (let i = 0; i < p.length; i += 3) { const e = this.ears[p[i + 1]]; if (e) e.dev.edge(e.leg, p[i + 2], p[i]); }
    for (const [k, d] of Object.entries(this.devs)) { const s = d.state(this.cycle); if (s !== undefined) out.d[k] = s; }
    if (this.outs.length) { const v = this.inst.vals(); for (const x of this.outs) { const s = Object.fromEntries(x.o.map(([k, l]) => [k, l.reduce((a, q) => a + (q.v === undefined ? 1 : Number(BigInt(v[q.v]) >> BigInt(q.off) & (1n << BigInt(q.len)) - 1n)) * 2 ** q.pos, 0)])), j = JSON.stringify(s); if (j !== x.was) { x.was = j; out.d[x.id] = s; } } }
    if (this.screen) { const v = this.inst.vga, f = v.state[16]; if (f !== this.seen) { this.seen = f; out.vga = { id: this.screen, px: vgaPixels(v.fb, this.depth) }; } }
    this.inst.probes?.(BURST, this.slices()).forEach((x, i) => { const { dev, k } = this.probed[i]; dev.feed(k, x, this.cycle); });
    out.s = Object.fromEntries(Object.entries(this.scopes).map(([k, d]) => [k, d.screen((a, b) => this.probe(d, a, b))]));
    this.keep(this.inst.record?.(BUDGET)); return out;
  }

  // ---- the oscilloscopes
  slices() { return this.probed.map(x => x.dev.slice()); }
  /** One set by hand, or armed again: its screen, the design running or not. */
  scope(id, p, arm, live) { const d = this.scopes[id]; if (!d) return null; const l = this.bench.parts, i = l.findIndex(q => String(q.id) === String(id)); l[i] = { ...p, id: l[i].id, type: l[i].type }; d.set(p); if (arm) d.arm(); return d.screen((a, b) => this.probe(d, a, b), live); }
  /** Every change its probes saw from cycle a to b, that moment run again: [[cycle, level…]…], or null (too long ago). */
  probe(dev, a, b) {
    const s = this.before(a); if (!s) return null; const far = this.probed.map(() => 1e12), { json, top, clock } = this.model.source;
    this.mirror ||= instance(build(json, top, { clock, probes: this.probed.map(x => x.net) })); this.rerun(this.mirror, s, a, b, on => { this.mirror.run(0); this.mirror.probes(on ? 1e6 : 0, far, true); });
    return this.mirror.probes(0, far).map(x => x.e).filter((_, i) => this.probed[i].dev === dev);
  }

  // ---- the waves
  /** The signals there are, and those followed (by name, else the ports and the registers). */
  pick(names) {
    const { nets, src } = this.lean, ports = this.design.ports.map(p => p.name).filter(n => n !== this.clock), seen = new Set(), all = [];
    const add = (name, bits = nets.get(name)) => { if (!bits || /[$:]/.test(name)) return; const id = bits.join(); if (seen.has(id) && !ports.includes(name)) return; seen.add(id); all.push({ name, w: bits.length, bits, port: ports.includes(name) }); };
    for (const n of ports) { const p = this.design.ports.find(q => q.name === n); add(n, p.dir === 'inout' ? bitsOf(p).map(b => this.nets[b].bits[0]) : undefined); }
    for (const n of [...nets.keys()].filter(k => k !== this.clock && !ports.includes(k)).sort((a, b) => a.split('.').length - b.split('.').length)) add(n);
    this.signals = all.slice(0, 200);
    const ins = this.signals.filter(s => this.design.ports.find(p => p.name === s.name)?.dir === 'in'), outs = this.signals.filter(s => s.port && !ins.includes(s)), inner = this.signals.filter(s => !s.port && !s.name.includes('.'));
    let on = (names || []).map(n => all.find(s => s.name === n)).filter(Boolean); if (!on.length) on = [...ins.slice(0, 4), ...inner.slice(0, 6), ...outs.slice(0, 5)].slice(0, 12);
    this.shown = on.slice(0, 16).map(s => ({ ...s, parts: partsOf(s.bits, src) }));
    this.tracks = [...new Set(this.shown.flatMap(s => s.parts.map(p => p.v)).filter(v => v !== undefined))];
    // (what changes at almost every cycle fills any record: seen by running that moment again only)
    const t = instance(this.lean), hits = this.tracks.map(() => 0); let prev = t.snap(); for (let i = 0; i < 600; i++) { t.run(1); const s = t.snap(); this.tracks.forEach((v, k) => { if (s[v] !== prev[v]) hits[k]++; }); prev = s; }
    this.fast = new Set(this.tracks.filter((_, k) => hits[k] > 300)); this.tracks = this.tracks.filter(v => !this.fast.has(v));
    // (an input's changes are this runner's own: put() writes them down)
    this.given = new Set(this.lean.inputs.map(p => p.v)); const given = this.tracks.filter(v => this.given.has(v)); this.tracks = this.tracks.filter(v => !this.given.has(v));
    for (const v of [...this.tracks, ...given]) if (!this.logs.has(v)) this.logs.set(v, { c: this.cycle ? [0] : [], v: this.cycle ? [BUSY] : [] });
  }
  keep(rec) {
    if (!rec) return;
    rec.forEach(({ e, full }, i) => {
      const g = this.logs.get(this.tracks[i]); for (let k = 0; k < e.length; k += 2) { g.c.push(e[k]); g.v.push(e[k + 1]); }
      if (full && e.length) { g.c.push(e[e.length - 2]); g.v.push(BUSY); }
      if (g.c.length > EVENTS) { const n = EVENTS / 4; g.c.splice(0, n); g.v.splice(0, n); }
    });
  }
  /** The signals shown from cycle a to b, in at most `px` columns: { clock, a, b, exact, rows: [{ name, w, e: [cycle, value or null (busy)…] }] }, a
   *  value a number, or a text of 0s and 1s over 32 bits. */
  waves(a, b, px = 400) {
    a = Math.max(0, Math.floor(a)); b = Math.min(this.cycle, Math.ceil(b));
    const logs = b - a <= 300000 ? this.again(a, b) : null, get = v => (logs || this.logs).get(v) || { c: [a], v: [BUSY] };
    return { clock: this.clock, a, b, end: this.cycle, exact: !!logs, rows: this.shown.map(s => ({ name: s.name, w: s.w, e: this.compose(s, get, a, b, px) })) };
  }
  /** Where that signal changes next after cycle `at` (d > 0), or last before it: the cycle, or null. */
  jump(name, at, d) {
    const s = this.shown.find(x => x.name === name), end = this.cycle; if (!s) return null;
    const list = (logs, a, b) => (b > a ? this.compose(s, v => logs.get(v) || { c: [0], v: [BUSY] }, a, b, b - a) : [a, BUSY]), pick = e => (e.length < 3 ? null : d > 0 ? e[2] : e[e.length - 2]);
    const kept = d > 0 ? list(this.logs, at, end) : list(this.logs, 0, at); if ((d > 0 ? kept[1] : kept[kept.length - 1]) !== BUSY) return pick(kept);
    for (let w = 4000; w <= 4e6; w *= 4) { const a = d > 0 ? at : Math.max(0, at - w), b = d > 0 ? Math.min(end, at + w) : at, logs = this.again(a, b); if (!logs) return null; const t = pick(list(logs, a, b)); if (t !== null || (d > 0 ? b === end : a === 0)) return t; }
    return null;
  }
  compose(s, get, a, b, px) {
    const live = s.parts.filter(p => p.v !== undefined), base = s.parts.reduce((x, p) => (p.one ? x | 1n << BigInt(p.pos) : x), 0n), ls = live.map(p => get(p.v)), out = [];
    const at = ls.map(l => { let i = 0, j = l.c.length; while (i < j) { const m = (i + j) >> 1; if (l.c[m] <= a) i = m + 1; else j = m; } return i - 1; });
    const val = () => { let x = base; for (let k = 0; k < live.length; k++) { const v = at[k] < 0 ? BUSY : ls[k].v[at[k]], p = live[k]; if (v === BUSY) return BUSY; x |= (BigInt(v) >> BigInt(p.off) & (1n << BigInt(p.len)) - 1n) << BigInt(p.pos); } return s.w > 32 ? x.toString(2).padStart(s.w, '0') : Number(x); };
    const step = (b - a) / px; let last = val(), col = -1, n = 0, open = false; out.push(a, last);
    for (;;) {
      let c = Infinity; for (let k = 0; k < live.length; k++) c = Math.min(c, ls[k].c[at[k] + 1] ?? Infinity); if (c >= b) break;
      for (let k = 0; k < live.length; k++) while (ls[k].c[at[k] + 1] === c) at[k]++;
      const v = val(); if (v === last) continue; last = v;
      const q = Math.floor((c - a) / step); if (q === col) n++; else { col = q; n = 0; }
      if (n >= 3) { if (out[out.length - 1] !== BUSY) out.push(c, BUSY); open = true; } else { open = false; out.push(c, v); }
    }
    if (open) out.push(b, last); return out;
  }
  /** The state kept last before cycle a; an instance run from it to a, then to b, as the inputs went: note(false), then note(true) at a. */
  before(a) { return [...this.snaps].reverse().find(x => x.c <= a); }
  rerun(inst, s, a, b, note) {
    inst.load(s.s, s.c); inst.mems.forEach((m, i) => m.set(s.m[i]));
    let c = s.c, i = this.inputs.findIndex(e => e[0] >= c); if (i < 0) i = this.inputs.length;
    const to = end => { while (c < end) { while (i < this.inputs.length && this.inputs[i][0] <= c) { inst.set(this.inputs[i][1], this.inputs[i][2]); i++; } const n = Math.min(end, this.inputs[i]?.[0] ?? end); inst.go(n - c); c = n; } };
    note(false); to(a); note(true); to(b); inst.run(0);
  }
  /** That moment run again from the state kept before it: every change of every signal shown. */
  again(a, b, budget = 1e6) {
    const s = this.before(a); if (!s || b <= a) return null;
    if (!this.replay) { const vs = [...this.tracks, ...this.fast]; this.replay = { vs, inst: instance(build(this.model.source.json, this.model.source.top, { clock: this.clock, tracks: vs })) }; }
    const { inst, vs } = this.replay; this.rerun(inst, s, a, b, on => inst.record?.(on ? budget : 0, true));
    const rec = inst.record?.(0) || [], logs = new Map(); rec.forEach(({ e, full }, k) => { const g = { c: [], v: [] }; for (let j = 0; j < e.length; j += 2) { g.c.push(j ? e[j] : a); g.v.push(e[j + 1]); } if (full) { g.c.push(e[e.length - 2]); g.v.push(BUSY); } logs.set(vs[k], g); });
    for (const v of this.given) { const g = { c: [a], v: [s.s[v]] }; for (const [t, k, x] of this.inputs) if (k === v && t >= s.c && t < b) { if (t <= a) g.v[0] = x; else { g.c.push(t); g.v.push(x); } } logs.set(v, g); }
    return logs;
  }
}
