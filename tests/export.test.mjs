// The zip for Silinx: described as Silinx itself describes a new project on that board, read by its own code, and the same project when it comes back here.
import test from 'node:test'; import assert from 'node:assert/strict'; import zlib from 'node:zlib';
import { readZip } from '../../Silinx/core/zip.js'; import { boardsDevice, newProjectJson, projectJsonText } from '../../Silinx/core/project-defaults.js'; import { parseDescription } from '../../Silinx/core/project-json.js';
import { BOARDS, assign } from '../boards/index.js'; import { check } from '../engine/compile.js'; import { bitsOf } from '../engine/ports.js'; import { boardsFor, open, placed, sorted } from '../web/import.js'; import { forSilinx, zipName } from '../web/export.js';
const files = [{ name: 'top.v', text: '`include "inc/w.vh"\nmodule top(input clk, output reg [`W-1:0] led); reg [7:0] m [0:3]; reg [1:0] a = 0; initial $readmemh("rom.hex", m); always @(posedge clk) begin a <= a + 1; led <= m[a]; end endmodule\n' }, { name: 'inc/w.vh', text: '`define W 4\n' }, { name: 'rom.hex', text: '1 2 3 4\n' }, { name: 'tb.v', text: 'module tb; reg c = 0; wire [3:0] l; top t(c, l); initial #5 $finish; endmodule\n' }];
const codec = { inflate: async d => new Uint8Array(zlib.inflateRawSync(d)) }, c = check(files), text = d => new TextDecoder().decode(d);

test('every board: Silinx’s own description of it, its files all there; brought back, the same board, pins and code', async () => {
  for (const on of Object.values(BOARDS)) {
    const pins = assign(c.ports, {}, on), b = { name: 'My Lights', files, top: 'top', benches: c.benches, pins }, bytes = await forSilinx(b, on, on.family.constraints(on, c.ports, pins, {})), z = await readZip(bytes, codec), j = parseDescription(text(z.find(f => f.path === 'silinx.json').data));   // (as it opens it: version 1, that every Silinx reads and its own examples have, brought up to its own)
    const { constraints, files: _, top, simTop, ...want } = JSON.parse(projectJsonText('My Lights', newProjectJson('My Lights', { device: boardsDevice(on.id), board: on.id }))), { files: l, preferredLanguage, constraints: at, top: t, simTop: s, profile, ...got } = j; assert.deepEqual(got, want, on.id); assert.equal(profile, 'fpga'); assert.equal(at.split('.').pop(), constraints.split('.').pop(), on.id); assert.deepEqual([t, s, preferredLanguage], ['top', 'tb', 'verilog']);
    assert.deepEqual(l.map(f => [f.path, f.lang, f.role]), [['src/top.v', 'verilog', 'design'], ['src/inc/w.vh', 'verilog', 'design'], ['src/tb.v', 'verilog', 'sim']]); for (const p of [...l.map(f => f.path), at, 'src/rom.hex']) assert.ok(z.some(f => f.path === p), p);
    const set = await open([{ name: 'my-lights.zip', data: bytes }]), p = sorted(set), w = boardsFor(set); assert.equal(w.sure, on.id); assert.deepEqual([p.name, p.files.map(f => f.name).sort(), p.left], ['My Lights', files.map(f => f.name).sort(), []]); assert.deepEqual(placed(c.tops, w.list[0], bitsOf, 'top').pins, pins, on.id);
  }
});
test('its name, and a project with no top module yet', async () => {
  assert.deepEqual(['My Lights', '¿?', 'a/b: c', '..'].map(zipName), ['My-Lights.zip', 'project.zip', 'b-c.zip', 'project.zip']); const on = BOARDS.tangnano20k, z = await readZip(await forSilinx({ name: 'x', files: [{ name: 'a.v', text: '' }] }, on, ''), codec); assert.deepEqual(z.map(f => f.path), ['silinx.json', 'src/a.v', 'constraints/top.cst']);
});
