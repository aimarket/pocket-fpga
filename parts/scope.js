// The oscilloscope as a part of the bench. Its traces are engine/scope.js's, its large screen web/scope.js.
import { screen } from './kit.js';
import { TIMEBASES } from '../../Silinx/core/scope.js';
import { scope } from '../engine/scope.js';
/** The probes' colours, on the bench and on the screens. */
export const PROBE = { CH1: '#ffd23f', CH2: '#5cdcff' };
export default {
  name: 'Oscilloscope', group: 'Measuring', rows: 8, wide: 1, legs: { CH1: ['L', 7], CH2: ['R', 7] }, dir: 'any', panel: 'scope', wire: (p, l) => PROBE[l],
  icon: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="M5 14h3V9h4v5h4V9h3"/>',
  keep: p => ({ ...(TIMEBASES.includes(p.tdiv) && { tdiv: p.tdiv }), ...(['normal', 'single'].includes(p.mode) && { mode: p.mode }), ...(p.edge === 'fall' && { edge: 'fall' }), ...(p.src === 2 && { src: 2 }) }),
  watch: (p, w) => w.probe(scope),
  svg: (p, { y, body }) => ['', `${body('#dfe2dc', 9)}<rect x="119" y="${y - 5}" width="152" height="102" rx="5" fill="#20272e"/>${screen(p.id, 123, y - 1, 144, 94, 288, 188, 'auto')}${[143, 169, 195, 221, 247].map((x, i) => (i === 2 ? `<rect x="181" y="${y + 107}" width="28" height="18" rx="4" fill="#2f6fc0"/>` : `<circle cx="${x}" cy="${y + 116}" r="9.5" fill="#3a434b"/><path d="M${x} ${y + 116}v-7" stroke="#fff" stroke-width="2.4"/>`)).join('')}${[['CH1', 142], ['CH2', 248]].map(([n, x]) => `<circle cx="${x}" cy="${y + 149}" r="12" fill="#b9bfc4" stroke="${PROBE[n]}" stroke-width="4"/><circle cx="${x}" cy="${y + 149}" r="4" fill="#3a434b"/>`).join('')}${[[1, 166], [2, 224]].map(([n, x]) => `<text x="${x}" y="${y + 154}" font-size="14" text-anchor="middle" fill="#3a434b">${n}</text>`).join('')}`],
};
