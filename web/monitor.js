// The monitor as one sees it, large at the bench's foot: of a monitor on the bench, or of the board's own socket. A frame is the engine's, kept in R.vga.
import { $, B, R, S, app, board } from './state.js';
let open = null, shown = null;
export const isOpen = () => open !== null && [...(B?.parts || []), ...board().parts].some(p => p.id === open);
export function paint() {
  if (S.tab !== 'bench' || !B) return; const box = $('#monitor'), on = isOpen(); if (box.hidden === on) { box.hidden = !on; app.place(); }
  const f = R.vga; if (!on || shown === (f?.px || null)) return; shown = f?.px || null; const c = $('#mon').getContext('2d');
  if (shown && f.id === open) c.putImageData(new ImageData(new Uint8ClampedArray(shown.buffer), 640, 480), 0, 0);
  else { c.fillStyle = '#000'; c.fillRect(0, 0, 640, 480); }
}
export function show(id) { open = id; shown = undefined; paint(); }
export const close = () => { if (!isOpen()) return false; show(null); return true; };
export const acts = { monoff: close };
