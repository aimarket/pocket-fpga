// The families of chips, by the name a board gives (Silinx's own names): the file with their pins, and what the phone builds for them. A family:
//   ext, counts    the file its board loads, and what the build's report counts, as the screen names it
//   no, lacks(chip)   in place of those, where the phone builds nothing for it, or for that chip: why, said on the Build screen
//   pinsExt, pinsFor, constraints(board, ports, pins, pulls)     the pins as its maker's tools read them: also for a build on a computer
//   tools, database(chip)   the folder of its tools in the app, and the name of a chip's database there (packed by build.mjs as boards/packs.mjs says)
//   blocks         said when a design uses a block of the chip's own the bench has no model of
//   slow           true: a build takes minutes on a phone, said before it starts
// How a family's file is made is engine/tools.js; its tools are packed by build.mjs.
import { activeLow, bitsOf } from '../engine/ports.js';
import gowin from './gowin.js';

/** Each wired bit: its name, its pin, that pin's voltage standard, its pull (an input's as `pulls` says, up where 0 is active). */
function* wired(board, ports, pins, pulls = {}) {
  for (const p of ports) for (const b of bitsOf(p)) if (pins[b]) yield { b, pin: pins[b], std: board.standardOf(pins[b]), clock: pins[b] === board.clock?.pin, pull: p.dir === 'inout' ? 'UP' : p.dir === 'in' && pins[b] !== board.clock?.pin && !board.onboard[pins[b]] ? (pulls[b] ?? activeLow(p.name) ? 'UP' : 'DOWN') : '' };
}
const file = (mark, each, end = () => []) => (board, ports, pins, pulls) => { const l = [...wired(board, ports, pins, pulls)], c = l.find(x => x.clock); return `${[`${mark} ${board.name}, written by Pocket FPGA bench`, ...l.flatMap(each), ...(c ? end(c, board) : [])].join('\n')}\n`; };
const ucf = file('#', ({ b, pin, std, pull }) => `NET "${b.replace('[', '<').replace(']', '>')}" LOC = "${pin}" | IOSTANDARD = ${std}${pull && ` | PULL${pull}`} ;`, ({ b }, { hz, slowClock }) => [...(slowClock ? [`NET "${b}" CLOCK_DEDICATED_ROUTE = FALSE ;`] : []), `NET "${b}" TNM_NET = "${b}" ;`, `TIMESPEC "TS_${b}" = PERIOD "${b}" ${+(1e9 / hz).toFixed(3)} ns HIGH 50% ;`]);
const lpf = file('#', ({ b, pin, std, pull }) => [`LOCATE COMP "${b}" SITE "${pin}";`, `IOBUF PORT "${b}" IO_TYPE=${std}${pull && ` PULLMODE=${pull}`};`], ({ b }, { hz }) => [`FREQUENCY PORT "${b}" ${hz / 1e6} MHZ;`]);
const xdc = file('#', ({ b, pin, std, pull }) => `set_property -dict { PACKAGE_PIN ${pin} IOSTANDARD ${std}${pull && ` PULL${pull} true`} } [get_ports {${b}}]`, ({ b }, { hz }) => { const ns = 1e9 / hz; return [`create_clock -add -name ${b} -period ${ns.toFixed(3)} -waveform {0.000 ${(ns / 2).toFixed(3)}} [get_ports {${b}}]`]; });
const pcf = file('#', ({ b, pin, pull }) => `set_io${pull === 'UP' ? ' -pullup yes' : ''} ${b} ${pin}`, ({ b }, { hz }) => [`set_frequency ${b} ${hz / 1e6}`]);
const pdc = file('#', ({ b, pin, std, pull }) => [`ldc_set_location -site {${pin}} [get_ports {${b}}]`, `ldc_set_port -iobuf {IO_TYPE=${std}${pull && ` PULLMODE=${pull}`}} [get_ports {${b}}]`], ({ b }, { hz }) => [`create_clock -name {${b}} -period ${(1e9 / hz).toFixed(3)} [get_ports {${b}}]`]);
const ccf = file('#', ({ b, pin, pull }) => `NET "${b}" Loc = "${pin}"${pull && ` | PULL${pull}=true`};`);
const qsf = file('#', ({ b, pin, std, pull }) => [`set_location_assignment ${pin} -to ${b}`, `set_instance_assignment -name IO_STANDARD "${std}" -to ${b}`, ...(pull === 'UP' ? [`set_instance_assignment -name WEAK_PULL_UP_RESISTOR ON -to ${b}`] : [])]);

const LATTICE = { TRELLIS_COMB: 'Logic (LUT4)', TRELLIS_FF: 'Registers', TRELLIS_IO: 'Pins', DP16KD: 'Memory blocks', DP8KC: 'Memory blocks', MULT18X18D: 'Multipliers', EHXPLLL: 'Clock multipliers', OXIDE_COMB: 'Logic (LUT4)', OXIDE_FF: 'Registers', SEIO33_CORE: 'Pins', OXIDE_EBR: 'Memory blocks' };
const own = who => `The bench runs plain code. ${who} own blocks (clock multipliers, special memories) only work on the real board.`;
const xilinx = { bench: 'Xilinx’s', pinsFor: 'Xilinx’s tools', blocks: own('Xilinx’s') }, lattice = { pinsFor: 'Lattice’s chips', blocks: own('Lattice’s') }, intel = { pinsExt: 'qsf', pinsFor: 'Quartus', constraints: qsf, blocks: own('Intel’s'), no: 'Only Quartus, Intel’s own program for computers, makes files for this chip.' };
const ISE = 'Only ISE, Xilinx’s own program for computers, makes files for this chip.';
const older = { ...xilinx, tools: 'spartan3e', database: c => c.device, lacks: c => (['xc3s250e-cp132', 'xc3s500e-fg320'].includes(`${c.device}-${c.pkg}`) ? '' : ISE), ext: 'bit', pinsExt: 'ucf', constraints: ucf, slow: true, counts: { 'Number of 4 input LUTs': 'Logic (LUT4)', 'Number of Slice Flip Flops': 'Registers', 'Number of bonded IOBs': 'Pins', 'Number of RAMB16s': 'Memory blocks', 'Number of MULT18X18SIOs': 'Multipliers' } };
const seven = { ...xilinx, tools: 'xc7', database: c => c.device.replace('a35t', 'a50t'), ext: 'bit', pinsExt: 'xdc', constraints: xdc, slow: true, counts: { 'Slice LUTs': 'Logic (LUT6)', 'Slice Registers': 'Registers', 'Bonded IOB': 'Pins', 'Block RAM Tile': 'Memory blocks', DSPs: 'Multipliers' } };
const trellis = { ...lattice, ext: 'bit', pinsExt: 'lpf', constraints: lpf, counts: LATTICE }, machxo = { ...trellis, tools: 'machxo2', database: c => /-(\d+)/.exec(c.device)[1] }, nexus = { ...lattice, tools: 'nexus', database: () => 'LIFCL', ext: 'bit', pinsExt: 'pdc', constraints: pdc, counts: LATTICE };
export const FAMILIES = {
  gowin,
  ice40: { ...lattice, tools: 'ice40', database: c => c.device.slice(-2), ext: 'bin', pinsExt: 'pcf', constraints: pcf, counts: { ICESTORM_LC: 'Logic and registers', SB_IO: 'Pins', ICESTORM_RAM: 'Memory blocks', ICESTORM_DSP: 'Multipliers', ICESTORM_SPRAM: 'Large memories' } },
  ecp5: { ...trellis, tools: 'ecp5', database: c => `${/(\d+)f$/.exec(c.device)[1]}k` }, machxo2: { ...machxo }, machxo3: { ...machxo }, crosslinknx: { ...nexus }, certusnx: { ...nexus },
  spartan3e: { ...older }, spartan3a: { ...older, no: ISE }, spartan3: { ...older, no: ISE }, artix7: { ...seven }, spartan7: { ...seven }, zynq: { ...seven },
  spartan6: { ...xilinx, pinsExt: 'ucf', constraints: ucf, no: 'Placing and routing for this chip takes a computer two minutes and over a gigabyte of memory, too much for a phone.' },
  gatemate: { pinsExt: 'ccf', pinsFor: 'Cologne Chip’s tools', constraints: ccf, blocks: own('Cologne Chip’s'), no: 'Its tools need over two gigabytes of memory even for a small design, too much for a phone.' },
  max10: { ...intel }, cyclone5: { ...intel }, cyclone4e: { ...intel },
};
for (const [id, f] of Object.entries(FAMILIES)) f.id = id;
