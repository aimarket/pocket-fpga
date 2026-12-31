// The keyboard's keys, at the bench's foot: of a keyboard on the bench, or of the one in the board's own socket.
import { $, B, R, S, app, board, buzz, esc } from './state.js';
import { KEYS, sent } from '../parts/keyboard.js';
let open = null; const down = new Map(), here = () => [...(B?.parts || []), ...board().parts].some(p => p.id === open);
export const isOpen = () => open !== null && here();
export function paint() { if (S.tab !== 'bench' || !B) return; const box = $('#keys'), on = isOpen(); if (box.hidden === on) { box.hidden = !on; app.place(); } }
export function show(id) { open = id; paint(); }
export const close = () => { if (!isOpen()) return false; show(null); return true; };
export const acts = { keysoff: close };
$('#keyrows').innerHTML = KEYS.map(r => `<div>${r.map(([t, c, w]) => `<button data-scan="${c}" style="flex:${w}">${esc(t)}</button>`).join('')}</div>`).join('');
const say = (el, on) => { el.classList.toggle('on', on); app.turn(open, sent(+el.dataset.scan, on)); };
$('#keyrows').addEventListener('pointerdown', e => { const k = e.target.closest('[data-scan]'); if (!k || [...down.values()].includes(k)) return; if (!R.on) { app.toast('Press Run first'); return; } k.setPointerCapture(e.pointerId); down.set(e.pointerId, k); buzz(8); say(k, true); });
for (const t of ['pointerup', 'pointercancel']) $('#keyrows').addEventListener(t, e => { const k = down.get(e.pointerId); if (k) { down.delete(e.pointerId); say(k, false); } });
