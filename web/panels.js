// The large screens at the bench's foot, by the name a part gives (its `panel`). One is a module as scope.js: show(a part's id, or null), isOpen(),
// close() (true: it was open), paint(), and acts, what its buttons do; its place in the page is index.html's.
import { R } from './state.js';
import * as scope from './scope.js';
import { PARTS } from '../parts/index.js';
const PANELS = { scope }, all = Object.values(PANELS);
export const panelOpen = () => all.some(x => x.isOpen()), closePanels = () => all.filter(x => x.close()).length > 0, paintPanels = () => all.forEach(x => x.paint());
export const openPanel = (p, flip) => { const x = PANELS[PARTS[p.type].panel]; x.show(flip && x.isOpen() ? null : p.id); };
/** What a frame said of the instruments: { a part's id: its screen }. */
export const got = s => { if (s) Object.assign(R.s ||= {}, s); paintPanels(); };
export const acts = Object.assign({}, ...all.map(x => x.acts));
