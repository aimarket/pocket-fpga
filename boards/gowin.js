// The Gowin's chips: what their boards share. Their tools (Yosys, nextpnr, Apicula) are run by engine/tools.js and packed by build.mjs.
import { activeLow, bitsOf } from '../engine/ports.js';
export default {
  id: 'gowin', ext: 'fs', pinsExt: 'cst', pinsFor: 'Gowin’s tools',
  /** The npm package of its place and route, and the chip database of a board's chip in it. */
  nextpnr: '@yowasp/nextpnr-himbaechel-gowin', database: chip => `chipdb-${chip}.bin`,
  /** What the build's report counts, as the screen names it. */
  counts: { LUT4: 'Logic (LUT4)', DFF: 'Registers', BSRAM: 'Memory blocks', IOB: 'Pins', ALU: 'Adders', RAM16SDP4: 'Small memories', MULTADDALU: 'Multipliers' },
  /** Said when a design uses a block of the chip's own the bench has no model of. */
  blocks: 'The bench runs plain code and Gowin’s PLL. Other blocks of Gowin’s own only work on the real board.',
  /** The constraints file: each bit its pin and its voltage, an input its pull. */
  constraints(board, ports, pins, pulls = {}) {
    const out = [`// ${board.name}, written by Pocket FPGA bench`];
    for (const p of ports) for (const b of bitsOf(p)) if (pins[b]) {
      const pull = p.dir === 'in' && pins[b] !== board.clock?.pin ? ` PULL_MODE=${pulls[b] ?? activeLow(p.name) ? 'UP' : 'DOWN'}` : p.dir === 'inout' ? ' PULL_MODE=UP' : '';
      out.push(`IO_LOC "${b}" ${pins[b]};`, `IO_PORT "${b}" IO_TYPE=${board.standard?.(pins[b]) || 'LVCMOS33'}${pull};`);
    }
    return `${out.join('\n')}\n`;
  },
};
