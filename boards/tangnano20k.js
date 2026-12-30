// Sipeed's Tang Nano 20K. Places are on its picture, tangnano20k.svg.
import gowin from './gowin.js';
export default {
  name: 'Tang Nano 20K', family: gowin, hz: 27e6, loader: 'tangnano20k',
  chip: { device: 'gw2ar-18c', pkg: 'qn88', speed: '-8', database: 'GW2A-18C' },
  picture: { w: 806, h: 340 },
  headers: [
    { name: 'J6', edge: 'bottom', at: [43, 321.2], step: [37.9, 0], pins: '73,74,75,85,77,15,16,27,28,25,26,29,30,31,17,20,19,18,3V3,GND' },
    { name: 'J5', edge: 'top', at: [43, 18], step: [37.9, 0], pins: '5V,GND,76,80,42,41,56,54,51,48,55,49,86,79,GND,3V3,72,71,53,52' },
  ],
  power: { vcc: 'J6-19', gnd: 'J6-20' },
  onboard: [
    { is: 'clock', pin: '4', name: '27 MHz clock' },
    { is: 'button', pin: '88', name: 'Button S1', at: [52, 279] }, { is: 'button', pin: '87', name: 'Button S2', at: [52, 61] },
    ...['15', '16', '17', '18', '19', '20'].map((pin, i) => ({ is: 'led', pin, name: `LED${i}`, low: 1, at: [145 + i * 19.8, 282], color: '#ffb02e' })),
    { is: 'colour', pin: '79', name: 'Colour LED (WS2812)', at: [404.5, 95.5] },
    { is: 'tx', pin: '69', name: 'Serial out (TX)' }, { is: 'rx', pin: '70', name: 'Serial in (RX)' },
  ],
};
