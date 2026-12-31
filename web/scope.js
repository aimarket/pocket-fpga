// The oscilloscope as one sees it: small on its part, and large at the bench's foot with its knobs. There a finger drawn across measures
// the time between two places (it catches the edges near it), and two fingers change the time base.
import { $, B, R, S, app, buzz, esc, netName, touch } from './state.js';
import { DIVS, TIMEBASES, measureText } from '../../Silinx/core/scope.js';
import { BOTH, HIGH, MODES, NONE } from '../engine/scope.js';
import { PROBE } from '../parts/scope.js';
const INK = Object.values(PROBE), secs = x => measureText({ period: x }).period, hertz = x => measureText({ frequency: x }).frequency;
let open = null, marks = null, pinch = null; const pts = new Map(), part = () => B?.parts.find(p => p.id === open && p.type === 'scope');
export const isOpen = () => !!part();

/** A screen drawn w by h: its squares, each probe on a half of it (one alone, on the whole), the edge it starts at. */
function picture(c, w, h, s, lw) {
  c.fillStyle = '#0a1118'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff1f'; c.lineWidth = Math.max(1, lw / 2); c.beginPath(); for (let i = 1; i < DIVS; i++) { c.moveTo(i * w / DIVS, 0); c.lineTo(i * w / DIVS, h); } c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  const on = (s?.ch || []).map((x, k) => ({ x, k })).filter(y => y.x), H = h / Math.max(1, on.length); if (s?.at) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s.at * w - 3 * lw, 0); c.lineTo(s.at * w + 3 * lw, 0); c.lineTo(s.at * w, 4.5 * lw); c.fill(); }
  on.forEach(({ x: { e, v: volts }, k }, i) => {
    const hi = i * H + H * 0.2, lo = i * H + H * 0.84, V = z => lo - z * (lo - hi), y = v => (v === HIGH ? hi : lo); c.strokeStyle = c.fillStyle = INK[k]; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); let pen = false;
    if (volts) { for (let j = 0; j < volts.length; j += 3) { const a = volts[j] * w, l = volts[j + 1], u = volts[j + 2]; if (l === null) { pen = false; continue; } if (pen) c.lineTo(a, V(l)); else c.moveTo(a, V(l)); if (u !== l) c.lineTo(a, V(u)); pen = true; } c.stroke(); return; }
    for (let j = 0; j < e.length; j += 2) {
      const a = e[j] * w, b = j + 2 < e.length ? e[j + 2] * w : w, v = e[j + 1]; if (v === NONE) { pen = false; continue; }
      if (v === BOTH) { c.globalAlpha = 0.6; c.fillRect(a, hi, Math.max(b - a, lw / 2), lo - hi); c.globalAlpha = 1; pen = false; continue; }
      if (pen) c.lineTo(a, y(v)); else c.moveTo(a, y(v)); c.lineTo(b, y(v)); pen = true;
    } c.stroke();
  });
}
/** Every scope's screen drawn again, from what the engine said last. */
export function paint() {
  if (S.tab !== 'bench' || !B) return;
  for (const p of B.parts) if (p.type === 'scope') { const el = $(`[data-cv="${p.id}"]`); if (el) picture(el.getContext('2d'), el.width, el.height, R.s?.[p.id], 4); }
  const p = part(), box = $('#scope'); if (box.hidden === !!p) { box.hidden = !p; app.place(); } if (!p) return;
  const s = R.s?.[p.id], cv = $('#sc'), w = cv.clientWidth, h = cv.clientHeight, dpr = devicePixelRatio || 1; if (!w) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); picture(c, w, h, s, 2); c.font = '600 14px Barlow,sans-serif'; c.textAlign = 'center';
  const say = (t, x, y) => { const n = c.measureText(t).width / 2 + 9, q = Math.min(w - n - 2, Math.max(n + 2, x)); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(q - n, y, 2 * n, 24, 7); c.fill(); c.fillStyle = '#0a1118'; c.fillText(t, q, y + 17); };
  if (marks && s) { const [a, b] = marks.map(x => x * w), d = Math.abs(marks[1] - marks[0]) * (s.b - s.a); c.fillStyle = '#ffffff26'; c.fillRect(Math.min(a, b), 0, Math.abs(b - a), h); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); for (const x of [a, b]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); if (d) say(`${secs(d)}, ${hertz(1 / d)}`, (a + b) / 2, h / 2 - 12); }
  else { const why = !s || !s.ch.some(Boolean) ? (Object.keys(B.links).some(k => k.startsWith(`${p.id}.CH`)) ? (s ? '' : 'Press Run') : 'Wire a probe to a pin first') : s.wait ? 'Waiting for an edge' : ''; if (why) say(why, w / 2, h / 2 - 12); }
  const text = (q, t) => { const el = $(q); if (el.innerHTML !== t) el.innerHTML = t; }, d = p.tdiv || s?.tdiv || 1e-3;
  text('#sch', ['CH1', 'CH2'].map((n, k) => { const x = s?.ch[k], m = x?.m; return x ? `<span style="color:${INK[k]}"><b>${esc(netName(x.name))}</b>${m?.max !== undefined && x.v ? (m.max - m.min > 0.02 ? `${m.min.toFixed(1)} to ${m.max.toFixed(1)} V${m.frequency ? `, ${hertz(m.frequency)}` : ''}` : `${(m.mean ?? 0).toFixed(2)} V`) : m?.frequency ? `${hertz(m.frequency)}${m.duty ? `, high ${Math.round(m.duty)} %` : ''}` : m ? `steady ${m.level}` : ''}</span>` : ''; }).join('') || '<span>Oscilloscope</span>');
  text('#sct', `${secs(d)}<small>${p.tdiv ? 'a square' : 'auto'}</small>`); text('#scm', { auto: 'Auto<small>always on</small>', normal: 'Normal<small>on an edge</small>', single: 'Single<small>first edge</small>' }[p.mode || 'auto']);
  text('#sce', `CH${p.src === 2 ? 2 : 1} ${p.edge === 'fall' ? '↓' : '↑'}<small>starts at</small>`); $('#sca').hidden = !s?.held; $('#sce').hidden = !!s?.held;
}
export function show(id) { open = id; marks = null; paint(); }
export const close = () => { if (!isOpen()) return false; show(null); return true; };

function set(change, arm) {
  const p = part(); if (!p) return; Object.assign(p, change); if (!p.tdiv) delete p.tdiv; buzz(6); touch(); paint();
  if (R.info) app.engine('scope', { part: p.id, set: p, arm, live: R.on }).then(s => { if (s) { (R.s ||= {})[p.id] = s; paint(); } }).catch(() => {});
}
/** The time base a step shorter or longer; 0: its own again. */
function time(d) { const p = part(), at = TIMEBASES.indexOf(p.tdiv || R.s?.[p.id]?.tdiv || 1e-3); marks = null; set({ tdiv: d ? TIMEBASES[Math.min(TIMEBASES.length - 1, Math.max(0, at + d))] : undefined }); }
const mode = () => set({ mode: MODES[(MODES.indexOf(part().mode || 'auto') + 1) % 3] }), again = () => { marks = null; set({}, true); };
function edge() { const p = part(), both = ['CH1', 'CH2'].every(l => B.links[`${p.id}.${l}`]); if (p.edge !== 'fall') set({ edge: 'fall' }); else set({ edge: 'rise', src: both && p.src !== 2 ? 2 : 1 }); }

export const acts = { scoff: close, sctime: d => time(+d.v), scmode: mode, scedge: edge, scagain: again };

const cv = $('#sc'), at = e => { const r = cv.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
function caught(x) { let best = x, d = 14 / cv.clientWidth; for (const c of R.s?.[open]?.ch || []) if (c) for (let i = 2; i < c.e.length; i += 2) { const q = Math.abs(c.e[i] - x); if (q < d && c.e[i + 1] < BOTH) { d = q; best = c.e[i]; } } return best; }
const apart = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { pinch = apart(); marks = null; } else if (pts.size === 1) { const x = caught(at(e)); marks = [x, x]; } paint(); });
cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pinch && pts.size === 2) { const r = apart() / pinch; if (r > 1.45 || r < 0.7) { pinch = apart(); time(r > 1 ? -1 : 1); } } else if (marks && !pinch) { const x = caught(at(e)); if (x !== marks[1] && x !== at(e)) buzz(4); marks[1] = x; paint(); } });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { pts.delete(e.pointerId); if (!pts.size) { pinch = null; if (marks && marks[0] === marks[1]) marks = null; paint(); } });
