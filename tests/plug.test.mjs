// The parts, the boards and the languages: each says all that is asked of it; and nothing outside its file knows one by name.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { PARTS, legDir, stateOf } from '../parts/index.js'; import { RP, pen } from '../parts/kit.js'; import { BOARDS, assign, board, boardOf } from '../boards/index.js'; import { LANGUAGES, known, langOf } from '../languages/index.js'; import { bench } from './lib.mjs';
import esbuild from 'esbuild';
// (those of tests/extend read as if they were in their folders)
const root = new URL('..', import.meta.url).pathname, beside = { name: 'beside', setup(b) { b.onResolve({ filter: /^\.\/(kit|gowin)\.js$/ }, a => ({ path: `${root}${a.path.includes('kit') ? 'parts' : 'boards'}${a.path.slice(1)}` })); } };
const [joystick, nano9k, vhdl] = await Promise.all(['joystick', 'nano9k', 'vhdl'].map(async f => { const r = await esbuild.build({ entryPoints: [`${root}tests/extend/${f}.js`], bundle: true, write: false, format: 'esm', plugins: [beside] }); return (await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)).default; }));
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('each part says what is asked of it, and draws itself', () => {
  for (const [id, k] of Object.entries(PARTS)) {
    assert.ok(k.name && (k.hidden || (k.group && k.icon)) && k.rows > 0 && Object.keys(k.legs).length, id); const p = { id: 7, type: id, row: 3, side: k.wide ? 'C' : 'L', ...k.fresh?.(0) };
    for (const [l, [side, row]] of Object.entries(k.legs)) { assert.ok(['L', 'R', ''].includes(side) && (k.hidden || (row < k.rows && (k.wide ? side : !side))), `${id}.${l}`); assert.match(legDir(id, l), /^(in|out|io|any)$/); if (legDir(id, l) === 'any') assert.ok(k.wire(p, l), `${id}.${l}: a probe has its colour`); }
    for (const low of [false, true]) for (const st of [0, 1]) { const s = k.svg({ ...p, low }, pen(p, RP, k.rows), k.dial ? stateOf(k, st ? k.dial.map(d => d.max) : undefined) : st); assert.equal(s.length, 2, id); assert.ok(!/undefined|NaN/.test(s.join('')), `${id}: ${/.{30}(undefined|NaN).{20}/.exec(s.join(''))?.[0]}`); }
    const drives = Object.keys(k.legs).some(l => legDir(id, l) === 'in'); if (!k.chip) { if (drives) assert.ok(k.press || k.dial || k.circuit || k.steps, id); if (k.press || k.dial) assert.ok(k.drive || k.ctl, id); }
    for (const d of k.dial || []) { assert.ok(d.name && d.step > 0 && d.min <= d.start && d.start <= d.max && (d.max - d.min) % d.step === 0, `${id}: ${d.name}`); for (const v of [d.min, d.start, d.max]) assert.ok(d.say(v) && k.ctl(p, stateOf(k, [v]), 27e6) !== undefined, `${id}: ${d.name} at ${v}`); } if (Object.keys(k.legs).some(l => legDir(id, l) !== 'in')) assert.ok(k.watch || k.circuit, id);
  }
});
test('each board says what is asked of it', () => {
  for (const [id, b] of Object.entries({ ...BOARDS, nano9k: board(nano9k) })) {
    assert.ok(b.name && b.hz && b.family.constraints && b.picture.w && b.clock, id);  const places = b.header.map(p => p.id); assert.equal(new Set(places).size, places.length, id); if (b.free.length) assert.ok(places.includes(b.power.vcc) && places.includes(b.power.gnd), id);
    for (const p of b.header) assert.ok(p.at[0] >= 0 && p.at[0] < b.picture.w && p.at[1] > 0 && p.at[1] < b.picture.h, `${id} ${p.id}`); for (const o of [...b.leds, ...b.buttons, ...(b.colour ? [b.colour] : [])]) assert.equal(o.at.length, 2, `${id} ${o.name}`);
  }
  for (const id of Object.keys(BOARDS)) assert.ok(['', 'pictures/'].some(d => fs.existsSync(new URL(`../boards/${d}${id}.svg`, import.meta.url))), id); assert.equal(boardOf('no such board'), boardOf(undefined));
  const names = 'clk,rst,s2,led,tx,uart_rx,ws2812,data'.split(',').map(name => ({ name, dir: /led|tx|ws/.test(name) ? 'out' : 'in', w: name === 'led' ? 6 : 1 })), pins = b => Object.values(assign(names, {}, b)).join();
  assert.equal(pins(boardOf()), '4,88,87,15,16,17,18,19,20,69,70,79,73'); assert.equal(pins(board(nano9k)), '52,4,3,10,11,13,14,15,16,17,18,25,26');   // (no colour LED there: a pin of the header)
});
test('each language makes files and ports it reads itself', () => {
  for (const l of [...LANGUAGES, vhdl]) {
    const f = l.file('top'); assert.ok(l.reads.test(f) && l.ends.test(`x${l.ext}`) && l.name && l.hdl && l.opens && l.declares && l.given('q'), l.name); const t = l.port(l.port(f, 'top', 'output', 'q', false), 'top', 'input', 'd', false); assert.match(t, /\bq\b[\s\S]*\bd\b/); assert.equal(l.port(f, 'other', 'input', 'x', false), null); for (const [, s] of l.snippets) assert.ok(s.includes('|'), s);
    assert.ok(!l.comment.global || 'a'.replace(l.comment, '') === 'a');
  }
  assert.equal(langOf('x.SV').name, 'Verilog'); assert.equal(langOf('notes').name, 'Verilog'); assert.equal(known('notes.txt'), false);
});
test('one more of each runs: VHDL on another board with a part of one’s own', async () => {
  PARTS.joystick = joystick; BOARDS.nano9k = { ...board(nano9k), id: 'nano9k' }; LANGUAGES.push(vhdl);
  try {
    const text = vhdl.file('top').replace('clk : in std_logic', 'clk : in std_logic;\n    s1, up, down : in std_logic;\n    led : out std_logic_vector(1 downto 0);\n    lamp : out std_logic').replace('begin\nend', "begin\n  led <= '1' & s1;\n  process (clk) begin if rising_edge(clk) then lamp <= up and not down; end if; end process;\nend"), wires = { '1.UP': 'up', '1.DOWN': 'down', '1.LAMP': 'lamp' };
    const r = await bench(text, [{ id: 1, type: 'joystick' }], wires, { board: 'nano9k', name: 'top.vhd' }); assert.deepEqual(r.check.diags, []); assert.deepEqual(r.warnings, []); assert.equal(r.pins.clk, '52'); assert.equal(r.pins['led[0]'], '10');
    let f = r.run(20); assert.deepEqual([f.l.led0, f.l.led1, f.l['1.LAMP']], [0, 0, 0]); r.set('s1', 0, 1); r.set(1, 0, 1); f = r.run(20); assert.deepEqual([f.l.led0, f.l['1.LAMP']], [1, 1]); r.set(1, 0, 3); assert.equal(r.run(20).l['1.LAMP'], 0);   // (its buttons and its LEDs at 0)
  } finally { delete PARTS.joystick; delete BOARDS.nano9k; LANGUAGES.pop(); }
});
test('no part, pin, board or language named outside its own file', () => {
  const files = execFileSync('git', ['ls-files', 'engine', 'web', 'build.mjs'], { encoding: 'utf8' }).split('\n').filter(f => /\.(m?js|html)$/.test(f) && f !== 'web/samples.js');
  const kinds = new RegExp(`['"\`](${Object.keys(PARTS).join('|')})['"\`]`), own = { 'web/scope.js': 'scope', 'web/panels.js': 'scope', 'web/index.html': 'scope' }, pins = new RegExp(`['\`](${Object.keys(boardOf().onboard).join('|')})['\`]|pinBit\\[\\d|27e6|27 MHz|nano ?\\d|GW2A`, 'i');
  const look = (f, text) => { const bad = []; text.split('\n').forEach((l, i) => { const k = kinds.exec(l.replace(/closest\('button'\)/g, '')); if (k && own[f] !== k[1]) bad.push(`${f}:${i + 1} ${k[0]}`); const p = pins.exec(l); if (p) bad.push(`${f}:${i + 1} ${p[0]}`); if (/verilog|vhdl/i.test(l.replace(/\/\/.*/, '')) && !/read_verilog/.test(l)) bad.push(`${f}:${i + 1} a language: ${l.trim().slice(0, 60)}`); }); return bad; };
  assert.equal(look('x.js', "if (p.type === 'led') return;\nconst t = pinBit[79], k = '88';\nname = 'Verilog';").length, 3); assert.deepEqual(files.flatMap(f => look(f, read(f))), []);
});
