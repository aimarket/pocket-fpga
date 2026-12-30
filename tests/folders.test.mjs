// Folders: where files go, what is refused, and a design spread over them checked and run.
import test from 'node:test'; import assert from 'node:assert/strict';
import { dirsOf, dropDir, keep, label, moveDir, place, tidy, within } from '../web/paths.js'; import { check } from '../engine/compile.js'; import { Runner } from '../engine/runner.js'; import { yosys } from './lib.mjs';
const proj = (...n) => ({ files: n.map(name => ({ name, text: '' })) }), names = b => b.files.map(f => f.name);

test('names: tidied, short where they can be', () => {
  assert.equal(tidy(' rtl // my cpu/../alu.v ', true), 'rtl/my_cpu/alu.v'); assert.equal(tidy('/../.', true), ''); assert.equal(tidy('a b/my (1).v'), 'a b/my (1).v');
  const b = proj('top.v', 'a/x.v', 'b/x.v', 'b/c/y.v'); assert.deepEqual(names(b).map(n => label(b, n)), ['top.v', 'a/x.v', 'b/x.v', 'y.v']); assert.deepEqual(dirsOf({ ...b, dirs: ['sim/old'] }), ['a', 'b', 'b/c', 'sim', 'sim/old']);
});
test('what is in the way is said; the folders there are keep their letters', () => {
  const b = proj('top.v', 'rtl/add.v');
  assert.deepEqual(place(b, 'RTL/sub.v'), { name: 'rtl/sub.v' }); assert.deepEqual(place(b, 'RTL/New/x.v'), { name: 'rtl/New/x.v' }); assert.match(place(b, 'rtl/ADD.v').no, /file by that name/); assert.match(place(b, 'Rtl').no, /folder by that name/); assert.match(place(b, 'top.v/x.v').no, /top\.v is a file/); assert.match(place(b, 'top.v').no, /file by/);
  assert.deepEqual(place(b, 'rtl/Add.v', b.files[1]), { name: 'rtl/Add.v' }); assert.deepEqual(place(b, 'RTL', 'rtl'), { name: 'RTL' });
});
test('folders moved, renamed and deleted with what is in them; an emptied one stays', () => {
  const b = proj('top.v', 'rtl/add.v', 'rtl/alu/x.v', 'rtl2/y.v'); moveDir(b, 'rtl', 'src/rtl'); assert.deepEqual(names(b), ['top.v', 'src/rtl/add.v', 'src/rtl/alu/x.v', 'rtl2/y.v']); assert.deepEqual(dirsOf(b), ['rtl2', 'src', 'src/rtl', 'src/rtl/alu']);
  keep(b); b.files[2].name = 'x.v'; assert.ok(dirsOf(b).includes('src/rtl/alu')); assert.equal(within(b, 'src').length, 1); dropDir(b, 'src'); assert.deepEqual(names(b), ['top.v', 'x.v', 'rtl2/y.v']); assert.deepEqual(dirsOf(b), ['rtl2']);
  const c = proj('rtl/a.v'); moveDir(c, 'rtl', 'rtl/in'); assert.deepEqual(names(c), ['rtl/in/a.v']);
});
test('a design in folders: checked and run with no warning, an include found from each way it is written', async () => {
  for (const inc of ['step.vh', 'inc/step.vh', '../inc/step.vh']) {
    const files = [{ name: 'rtl/top.v', text: 'module top(input clk, output [5:0] led); count u(.clk(clk), .q(led)); endmodule\n' }, { name: 'rtl/lib/count.v', text: `\`include "${inc.replace('../', '../../')}"\nmodule count(input clk, output reg [5:0] q); initial q = 0; always @(posedge clk) q <= q + \`STEP; endmodule\n` }, { name: 'inc/step.vh', text: "`define STEP 6'd3\n" }], c = check(files);
    assert.deepEqual(c.diags, [], inc); assert.equal(c.top, 'top'); const r = await Runner.start({ files, top: c.top, ports: c.ports }, { pins: {}, parts: [], links: {}, state: {} }, yosys); assert.deepEqual(r.warnings, [], inc); r.tick(1, 1e9);
  }
  const bad = check([{ name: 'rtl/top.v', text: 'module top(input a, output b); assign b = a endmodule' }]); assert.equal(bad.diags[0].file, 'rtl/top.v');
});
