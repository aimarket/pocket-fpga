// Between voltages and bits: Digilent's two modules, a comparator, a resistor with a capacitor, a function generator and a clock source.
import { from, hertz, legs, names, word } from './kit.js';
const wide = (P, draw, fill = '#5c2d82', label) => Object.assign(P, { wide: 1, floats: 0, svg: (p, { y, gnd, pwr, body }, st) => [pwr(y - 0) + gnd(y + (P.rows - 1) * 22), `${body(fill)}${names(P, y, '#fff', label)}${draw(y, st || P.dial?.map(d => d.start))}`] });
export const ad1 = wide({
  name: 'ADC', group: 'Voltages', rows: 5, legs: { ...legs('L', ['CS', 'D0', 'D1', 'SCK']), ...legs('R', ['A0', 'A1'], 1) }, dir: { CS: 'out', SCK: 'out', D0: 'in', D1: 'in', A0: 'out', A1: 'out' },
  hint: 'Pmod AD1: two voltages of 12 bits read by SPI, 16 clocks a reading', icon: '<path d="M3 5h11l7 7-7 7H3zM7 14c1-6 3-6 4-2s2 3 3 0"/>', volts: ['A0', 'A1'], circuit: () => 'pmodad1',
  bus({ one }) { one('CS', /(^|_)(n?cs_?n?|ss_?n?)$/i, 'out'); one('SCK', /(^|_)s?cl?k$/i, 'out'); one('D0', /(^|_)(miso|sdo|sdata|d0)$/i, 'in'); one('D1', /(^|_)d1$/i, 'in'); },
}, y => word(195, y + 40, 'AD1', 24) + word(195, y + 62, 'volts to bits', 12));
export const da2 = wide({
  name: 'DAC', group: 'Voltages', rows: 5, legs: { ...legs('L', ['SYNC', 'DINA', 'DINB', 'SCLK']), ...legs('R', ['VOUTA', 'VOUTB'], 1) }, dir: { SYNC: 'out', SCLK: 'out', DINA: 'out', DINB: 'out', VOUTA: 'in', VOUTB: 'in' },
  hint: 'Pmod DA2: two voltages of 12 bits written by SPI, 16 clocks each', icon: '<path d="M21 5H10l-7 7 7 7h11zM10 14c1-6 3-6 4-2s2 3 3 0"/>', volts: ['VOUTA', 'VOUTB'], circuit: () => 'pmodda2',
  bus({ one }) { one('SYNC', /(^|_)(sync|cs|ss)(_?n)?$/i, 'out'); one('SCLK', /(^|_)s?cl?k$/i, 'out'); one('DINA', /(^|_)(dina?|mosi|sdi)$/i, 'out'); one('DINB', /(^|_)dinb$/i, 'out'); },
}, y => word(195, y + 40, 'DA2', 24) + word(195, y + 62, 'bits to volts', 12), '#2d5c82');
const LM = l => l.replace('P', ' +').replace('N', ' −');
export const compare = wide({
  name: 'Comparator', group: 'Voltages', rows: 3, legs: { ...legs('L', ['OUT1', 'IN1N', 'IN1P']), ...legs('R', ['OUT2', 'IN2N', 'IN2P']) }, dir: { OUT1: 'in', OUT2: 'in', IN1N: 'out', IN1P: 'out', IN2N: 'out', IN2P: 'out' }, pull: () => true, label: LM,
  hint: 'LM393, two: low while + is under −', icon: '<path d="M6 4l13 8-13 8zM8 9h3M8 15h3M9.5 13.5v3"/>', volts: ['IN1N', 'IN1P', 'IN2N', 'IN2P'], circuit: () => 'lm393',
}, y => word(195, y + 27, 'LM393', 14), '#22262a', LM);
const TAU = [[1e-5, '1 kΩ, 10 nF'], [1e-4, '1 kΩ, 100 nF'], [1e-3, '1 kΩ, 1 µF']];
export const rc = wide({
  name: 'RC filter', group: 'Voltages', rows: 3, legs: { IN: ['L', 1], OUT: ['R', 1] }, dir: { IN: 'out', OUT: 'in' }, hint: 'A resistor and a capacitor: makes a voltage of a pin that flickers', dial: [from(TAU, TAU[1], 'Resistor, capacitor', t => t[1])],
  icon: '<path d="M2 8h4l1-3 2 6 2-6 2 6 1-3h8M16 8v5M12 13h8M12 16h8M16 16v5"/>', volts: ['IN', 'OUT'], circuit: () => 'rc',
  /** (2^-k of the way in a cycle, and eighths of it more) */
  ctl(p, [i], hz) { const n = TAU[i][0] * hz, k = Math.ceil(Math.log2(n)); return Math.min(7, Math.round((2 ** k / n - 1) * 8)) << 5 | k; },
}, (y, [i]) => word(195, y + 27, TAU[i][1], 14), '#6a5a3a');
const F = [1, 2, 5].flatMap(d => [0, 1, 2, 3, 4].map(e => d * 10 ** e)).sort((a, b) => a - b), KIND = ['Sine', 'Triangle', 'Sawtooth', 'Square'], WAVE = ['M0 0c7-22 13-22 20 0s13 22 20 0', 'M0 0l10-12 20 24 10-12', 'M0 12L20-12V12L40-12V12', 'M0 12V-10H20V12H40V-10'];
const share = (f, hz) => Math.round(f / hz * 2 ** 32);
export const fgen = wide({
  name: 'Function generator', group: 'Voltages', rows: 4, legs: { OUT: ['R', 1] }, dir: 'in', hint: 'A voltage that swings from 0 to 3.3 V', dial: [from(F, 1e3, 'Frequency', hertz), from(KIND, 'Sine', 'Shape', s => s)],
  icon: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M5 12c2-6 4-6 7 0s5 6 7 0"/>', volts: ['OUT'], circuit: () => 'fgen', ctl: (p, [f, k], hz) => BigInt(share(F[f], hz)) | BigInt(k) << 32n,
}, (y, [f, k]) => `<rect x="122" y="${y - 3}" width="112" height="72" rx="5" fill="#0f151b"/><path transform="translate(158 ${y + 19})" d="${WAVE[k]}" fill="none" stroke="#5cdcff" stroke-width="3"/>${word(178, y + 59, hertz(F[f]), 17)}`, '#8a9299');
const CF = [...F, 1e5, 2e5, 5e5, 1e6];
export const ticker = wide({
  name: 'Clock source', group: 'Inputs', rows: 2, legs: { OUT: ['R', 0] }, dir: 'in', hint: 'A clock of its own, beside the board’s', dial: [from(CF, 1, 'Frequency', hertz)], icon: '<path d="M2 17h4V7h6v10h6V7h4"/>', circuit: () => 'clockgen', ctl: (p, [f], hz) => share(CF[f], hz),
}, (y, [f]) => word(180, y + 17, hertz(CF[f]), 18), '#3a4a3a');
