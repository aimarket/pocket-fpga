// The carry in of a Gowin's sum: only the faulty cell is changed, and only when its own carry in is open.
import test from 'node:test'; import assert from 'node:assert/strict';
import { carryIns } from '../engine/carry.js';
const alu = (lut, net, cin = []) => ({ type: 'ALU', parameters: { RAW_ALU_LUT: lut, CIN_NETTYPE: net }, connections: { CIN: cin } }), BAD = '0101000001011010';
test('the carry of the signal alone, the other cells as they are', () => {
  const cells = { bad: alu(`0000${BAD}`, 'LOGIC'), wired: alu(BAD, 'LOGIC', [5]), low: alu(BAD, 'GND'), other: alu('0110000001101010', 'LOGIC'), lut: { type: 'LUT4', parameters: { INIT: BAD }, connections: {} } };
  const out = carryIns(JSON.stringify({ modules: { top: { cells } } })).modules.top.cells; assert.equal(out.bad.parameters.RAW_ALU_LUT, '00000000000000001010'); delete out.bad; delete cells.bad; assert.deepEqual(out, cells);
});
