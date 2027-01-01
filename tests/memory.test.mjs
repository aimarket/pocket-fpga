// Memories filled from files ($readmemh): what the code reads is what the file holds, wherever its name is said, on the bench, in a test bench and for the board.
import test from 'node:test'; import assert from 'node:assert/strict';
import { check, netlist } from '../engine/compile.js'; import { runTest } from '../engine/testbench.js'; import { filled, missing } from '../languages/index.js'; import { yosys } from './lib.mjs';
const top = (decl, read, n = 4) => `module top(input clk, output reg [7:0] q);\n  reg [2:0] a = 0; reg [7:0] m ${decl};\n  ${read}\n  always @(posedge clk) begin a <= a + 1; q <= m[a]; end\nendmodule\n`;
/** A memory's words in the netlist, lowest address first (Yosys leaves out the bits that never change: here all do). */
async function memory(files) { const r = await netlist(files, 'top', yosys), l = Object.values((r.json || r).modules).flatMap(m => Object.values(m.cells || {})).filter(x => /^\$mem/.test(x.type)), c = l.find(x => /(^|[\\._])m$/.test(x.parameters.MEMID)) || assert.fail(l.map(x => x.parameters.MEMID).join()), s = c.parameters.INIT, w = parseInt(c.parameters.WIDTH, 2); return s.match(new RegExp(`.{${w}}`, 'g')).reverse().map(b => (/x/.test(b) ? 'x' : parseInt(b, 2))); }
const HEX = { name: 'data/rom.hex', text: '// words\n01 02\n0_3 /* one more */\nff\n' };

test('the name said where it is read, in a parameter, in one given from above; found in any folder', async () => {
  const PAR = 'module rom #(parameter FILE = "none.hex") (input clk, input [2:0] a, output reg [7:0] q);\n  reg [7:0] m [0:3]; initial if (FILE != "") $readmemh(FILE, m);\n  always @(posedge clk) q <= m[a];\nendmodule\n';
  assert.deepEqual(await memory([{ name: 'top.v', text: top('[0:3]', 'initial $readmemh("rom.hex", m);') }, HEX]), [1, 2, 3, 255]);
  assert.deepEqual(await memory([{ name: 'top.v', text: top('[0:3]', 'localparam F = "../data/rom.hex";\n  initial begin $readmemh(F, m); end') }, HEX]), [1, 2, 3, 255]);
  assert.deepEqual(await memory([{ name: 'rom.v', text: PAR }, { name: 'top.v', text: 'module top(input clk, output [7:0] q); reg [2:0] a = 0; always @(posedge clk) a <= a + 1; rom #(.FILE("rom2.hex")) r(.clk(clk), .a(a), .q(q)); endmodule\n' }, HEX, { name: 'rom2.hex', text: '0a f5 3c c3' }]), [10, 245, 60, 195]);
});
test('where it starts, what the file says of addresses, base two, a file longer or shorter than the memory', () => {
  const of = (d, r, t = HEX.text) => runTest([{ name: 't.v', text: `module t; reg [7:0] m ${d}; integer i; initial begin ${r} #1 for (i = 0; i < 5; i = i + 1) $write("%h ", m[i]); $display(""); end endmodule` }, { name: 'rom.hex', text: t }], 't').log.map(l => l.text).join('').trim();
  const R = '$readmemh("rom.hex", m);'; assert.equal(of('[1:4]', R), 'xx 01 02 03 ff'); assert.equal(of('[3:0]', R), '01 02 03 ff xx'); assert.equal(of('[0:4]', R, '@2 07 08'), 'xx xx 07 08 xx'); assert.equal(of('[0:4]', '$readmemh("rom.hex", m, 1, 2);', '05 06'), 'xx 05 06 xx xx');
  assert.equal(of('[0:4]', '$readmemb("rom.hex", m);', '101 0000_0001 11 0'), '05 01 03 00 xx'); assert.equal(of('[0:3]', R, '1 2 3 4 5 6 7 8 9'), '01 02 03 04 xx');
  assert.throws(() => of('[0:3]', R, 'hello'), /hello is not a number/);
});
test('a file that is not there is said, on its line; the lines stay where they are; a data file is not read as code', () => {
  const t = top('[0:3]', '// $readmemh("old.hex", m);\n  initial $readmemh(\n    "rom.hex", m);'), files = [{ name: 'top.v', text: t }], c = check(files);
  assert.deepEqual(c.diags.filter(d => d.severity === 'error'), [{ file: 'top.v', line: 4, severity: 'error', message: 'rom.hex is not in the project' }]); assert.deepEqual(check([...files, HEX]).diags, []);
  assert.equal(filled([...files, HEX])[0].text.split('\n').length, t.split('\n').length); assert.deepEqual(missing([{ name: 'a.v', text: 'module a; parameter F = "x.mem"; initial $display("hi.txt or not"); endmodule' }]).map(m => [m.name, m.sure]), [['x.mem', false]]);
});
test('in a test bench', () => { const r = runTest([{ name: 't.v', text: 'module t; reg [7:0] m [0:3]; initial begin $readmemh("rom.hex", m); #1 $display("%h %h", m[1], m[3]); $finish; end endmodule' }, HEX], 't'); assert.equal(r.log[0].text, '02 ff'); });
