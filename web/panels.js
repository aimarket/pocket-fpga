// The large screens at the bench's foot, by the name a part gives (its `panel`). One is a module as scope.js: show(a part's id, or null), isOpen(),
// close() (true: it was open), paint(), and acts, what its buttons do; its place in the page is index.html's.
import { R, board } from './state.js';
import * as scope from './scope.js';
import * as monitor from './monitor.js';
import * as keys from './keys.js';
import { PARTS } from '../parts/index.js';
const PANELS = { scope, monitor, keys }, all = Object.values(PANELS);
export const panelOpen = () => all.some(x => x.isOpen()), closePanels = () => all.filter(x => x.close()).length > 0, paintPanels = () => all.forEach(x => x.paint());
export const openPanel = (p, flip) => { const x = PANELS[PARTS[p.type].panel]; x.show(flip && x.isOpen() ? null : p.id); };
/** What a frame said: of the instruments, { a part's id: its screen }, and of a monitor; the board's own opens with its first picture. */
export function got(f) { if (f?.s) Object.assign(R.s ||= {}, f.s); if (f?.vga) { const first = !R.vga; R.vga = f.vga; const own = first && board().parts.find(p => p.id === f.vga.id); if (own) PANELS[PARTS[own.type].panel].show(own.id); } paintPanels(); }
export const acts = Object.assign({}, ...all.map(x => x.acts));
