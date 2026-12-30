// A second board for tests/extend.mjs: Sipeed's Tang Nano 9K, its pins as Silinx has them (core/boards-tangnano9k.js), its places made up.
import gowin from './gowin.js';
const LOW18 = ['3', '4', '10', '11', '13', '14', '15', '16', '79', '80', '81', '82', '83', '84', '85', '86'];
export default {
  name: 'Tang Nano 9K', family: gowin, hz: 27e6, loader: 'tangnano9k', standard: pin => (LOW18.includes(pin) ? 'LVCMOS18' : 'LVCMOS33'),
  chip: { device: 'gw1nr-9c', pkg: 'qn88', speed: '-6', database: 'GW1N-9C' }, picture: { w: 700, h: 260 },
  headers: [{ name: 'J6', edge: 'bottom', at: [40, 240], step: [36, 0], pins: '25,26,27,28,29,30,33,34,40,35,41,42,51,53,54,3V3,GND' }, { name: 'J7', edge: 'top', at: [40, 20], step: [36, 0], pins: '63,86,85,84,83,82,81,80,79,77,76,75' }],
  power: { vcc: 'J6-16', gnd: 'J6-17' },
  onboard: [{ is: 'clock', pin: '52', name: '27 MHz clock' }, { is: 'button', pin: '4', name: 'Button S1', low: 1, at: [60, 200] }, { is: 'button', pin: '3', name: 'Button S2', low: 1, at: [60, 60] },
    ...['10', '11', '13', '14', '15', '16'].map((pin, i) => ({ is: 'led', pin, name: `LED${i + 1}`, low: 1, at: [200 + i * 30, 130], color: '#ff5a2e' })), { is: 'tx', pin: '17', name: 'Serial out (TX)' }, { is: 'rx', pin: '18', name: 'Serial in (RX)' }],
};
