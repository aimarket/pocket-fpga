// The parts on the page: each drawn at its place on the breadboard, and lit by the frames of a run. What each looks like is its own (parts/).
import { $, $$, B, R, board } from './state.js';
import { PARTS } from '../parts/index.js';
import { RP, hue, pen, seen, tint } from '../parts/kit.js';

/** A part at row y: [what lies under the wires (its resistor, its supply), the part]. st: how its controls stand. */
export const partSvg = (p, y, st) => PARTS[p.type].svg(p, pen(p, y, PARTS[p.type].rows), st);
export function box(p, y) { const h = (PARTS[p.type].rows - 1) * RP; return PARTS[p.type].wide ? [110, y - 16, 170, h + 32] : [p.side === 'L' ? 106 : 204, y - 14, 80, h + 28]; }

// ---- a frame's lights: only what changed is touched
let els = [], own = [], ws = null;
export function collect() {
  els = $$('[data-lv]').map(el => ({ el, k: el.dataset.lv, x: +(el.dataset.x || el.closest('[data-x]')?.dataset.x || 1), v: -1 })); ws = $('[data-ws]');
  own = [...B.parts, ...board().parts].filter(p => PARTS[p.type].paint).map(p => ({ p, el: $(`[data-part="${p.id}"]`), paint: PARTS[p.type].paint })).filter(x => x.el);
  if (R.on || R.f) { const f = R.f; paint(f && { ...f, d: { ...R.last }, vga: null }); }
}
export function paint(f) {
  const l = R.on && f?.l || {}, d = f?.d || {};
  for (const e of els) { const v = seen((l[e.k] || 0) * e.x); if (v !== e.v) { e.v = v; e.el.style.setProperty('--b', v); } }
  for (const { p, el, paint: show } of own) show(el, f?.vga?.id === p.id ? f.vga.px : d[p.id], k => l[`${p.id}.${k}`] || 0, p);
  if (d.ws && ws) { const [m, x] = hue(d.ws[0]); tint('ws', x); ws.style.opacity = m ? 0.3 + 0.7 * seen(m) : 0; }
}
/** Dark again. */
export const dark = () => { R.last = {}; if (ws) ws.style.opacity = 0; paint({ l: {} }); };
