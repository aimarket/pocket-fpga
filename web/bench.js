// The bench: the board over an upright breadboard, moved and zoomed by the compositor (a CSS transform of a still picture), wired by finger.
import { $, $$, B, COL, R, S, agree, allBits, app, bitDir, buzz, clock, esc, freeBits, legsAll, lower, onBench, portAt, printed, sigOf, title, touch } from './state.js';
import { FREE, HEADER, ONBOARD, PARTS, baseOf, bitsOf, legDir } from '../engine/board.js';
import { PROBE, RP, box, collect, glow, keyBox, lights, partSvg, segPoly } from './parts.js';
import * as scope from './scope.js';

// ---- geometry (390 units wide)
const BX = 10, BY = 66, BS = 370 / 806, GY = BY + 340 * BS + 60, ROWS = 44, H = GY + 60 + (ROWS - 1) * RP + 40;
const COLX = { L: 83, R: 307 }, rowY = r => GY + 30 + (r - 1) * RP, WIRE = ['#e8342b', '#f08a1d', '#f2cf1f', '#2fae57', '#2b86e8', '#9254d8', '#6d747b', '#e2569b'];
const at0 = (h, n) => [BX + (43 + (n - 1) * 37.9) * BS, BY + (h === 'J5' ? 18 : 321.2) * BS], XY = Object.fromEntries(HEADER.map(p => [p.id, at0(p.h, p.n)]));
const KEYS2 = { s1: [BX + 52 * BS, BY + 279 * BS, 88], s2: [BX + 52 * BS, BY + 61 * BS, 87] };
const boxOf = p => box(p, rowY(p.row)), legXY = (p, l) => { const [s, d] = PARTS[p.type].legs[l]; return [COLX[s || p.side], rowY(p.row + d)]; };
const probes = x => legDir(x.p.type, x.l) === 'any', usable = id => FREE.includes(id), takes = (x, id) => (probes(x) || usable(id)) && okLeg(x, id), st = p => B.state[p.id] || 0;
const fits = (t, row, side, skip) => { const a = PARTS[t]; return row >= 1 && row + a.rows - 1 <= ROWS && !B.parts.some(q => q.id !== skip && (a.wide || PARTS[q.type].wide || q.side === side) && row < q.row + PARTS[q.type].rows && q.row < row + a.rows); };
const roundPath = pts => { let d = `M${pts[0]}`; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, r = Math.min(9, L(a, b) / 2, L(b, c) / 2), m = p => [b[0] + (p[0] - b[0]) * r / L(b, p), b[1] + (p[1] - b[1]) * r / L(b, p)]; d += `L${m(a)}Q${b} ${m(c)}`; } return `${d}L${pts[pts.length - 1]}`; };
function wires() {
  const ls = legsAll().filter(x => XY[B.links[x.key]]).map(x => ({ ...x, a: XY[B.links[x.key]], b: legXY(x.p, x.l) })).sort((x, y) => x.b[1] - y.b[1]), lane = { L: 0, R: 0 }, n = ls.length;
  return ls.map((w, i) => { const s = w.b[0] < 195 ? 'L' : 'R', k = lane[s]++ % 7, lx = s === 'L' ? 76 - k * 3.4 : 314 + k * 3.4, ty = GY - 10 - (n - i) % 10 * 4.4; w.c = w.p.type === 'led' ? COL[w.p.color][0] : probes(w) ? PROBE[w.l] : WIRE[i % 8]; w.d = roundPath([w.a, [w.a[0], ty], [lx, ty], [lx, w.b[1]], w.b]); return w; });
}
function still() {
  const h = 60 + (ROWS - 1) * RP, pat = (id, x) => `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="translate(${x - 11} ${rowY(1) - 11})"><rect x="7.5" y="7.5" width="7" height="7" rx="1.5" fill="#5b5f63"/></pattern>`, field = (id, x, w) => `<rect x="${x - 11}" y="${rowY(1) - 11}" width="${w}" height="${ROWS * RP}" fill="url(#${id})"/>`, [vx, vy] = XY['J6-19'], [gx, gy] = XY['J6-20'];
  $('#world').setAttribute('width', 390); $('#world').setAttribute('height', H); $('#world').setAttribute('viewBox', `0 0 390 ${H}`);
  $('#pats').innerHTML = pat('hl1', 83) + pat('hr1', 219) + pat('rl1', 33) + pat('rr1', 335);
  $('#fixed').innerHTML = `<rect x="${BX + 3}" y="${BY + 5}" width="370" height="${340 * BS}" rx="12" fill="#0003"/><image href="board.svg" x="${BX}" y="${BY}" width="370" height="${340 * BS}"/>
   <rect x="21" y="${GY + 5}" width="354" height="${h}" rx="9" fill="#0003"/><rect x="18" y="${GY}" width="354" height="${h}" rx="9" fill="#f7f6f2"/><rect x="185" y="${GY}" width="20" height="${h}" fill="#dddbd4"/>
   ${field('hl1', 83, 110)}${field('hr1', 219, 110)}${field('rl1', 33, 44)}${field('rr1', 335, 44)}
   <path d="M22 ${GY + 14}v${h - 28}M346 ${GY + 14}v${h - 28}" stroke="#2b6fd0" stroke-width="1.6"/><path d="M66 ${GY + 14}v${h - 28}M324 ${GY + 14}v${h - 28}" stroke="#d9251d" stroke-width="1.6"/>
   ${Array.from({ length: ROWS }, (_, i) => (i % 5 === 4 || !i ? `<text x="195" y="${rowY(i + 1) + 4}" font-size="11" text-anchor="middle" fill="#6b6a64">${i + 1}</text>` : '')).join('')}
   <path d="${roundPath([[vx, vy], [vx, GY - 6], [335, GY - 6], [335, rowY(1)]])}" stroke="#d9251d" stroke-width="3.6"/><path d="${roundPath([[gx, gy], [gx, GY - 14], [357, GY - 14], [357, rowY(1)]])}" stroke="#16181a" stroke-width="3.6"/>
   <path d="M33 ${rowY(ROWS)}V${rowY(ROWS) + 24}H357V${rowY(ROWS)}" stroke="#16181a" stroke-width="3.2"/><path d="M55 ${rowY(ROWS)}V${rowY(ROWS) + 16}H335V${rowY(ROWS)}" stroke="#d9251d" stroke-width="3.2"/>
   ${[0, 1, 2, 3, 4, 5].map(i => { const x = BX + (145 + i * 19.8) * BS, y = BY + 282 * BS; return `<g data-lv="led${i}">${glow(`led${i}`, x, y, 13, '#ffb02e')}<rect class="lit" x="${x - 2.6}" y="${y - 4}" width="5.2" height="8" rx="1" style="fill:#ffb02e"/></g>`; }).join('')}
   ${glow('ws', BX + 404.5 * BS, BY + 95.5 * BS, 22, '#fff', 'data-ws="1"')}<g id="obtn"></g>`;
}
let sel = null, drag = null;
export const selected = () => sel, unselect = () => { sel = null; };
/** The picture made again: after every change of the bench. */
export function draw() {
  $('#bench').classList.toggle('wiring', !!(drag?.leg || drag?.pin));
  const ps = B.parts.map(p => partSvg(p, rowY(p.row), st(p))), ws = wires(), q = drag?.leg || drag?.pin, on = Object.fromEntries(ws.map(w => [w.key, w]));
  $('#gres').innerHTML = ps.map(p => p[0]).join('');
  $('#gparts').innerHTML = B.parts.map((p, i) => `<g ${drag?.move === p ? 'opacity=".6"' : ''}>${ps[i][1]}</g>`).join('') + (sel ? (([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" stroke="#1b63b3" stroke-width="3" stroke-dasharray="7 5"/>`)(boxOf(sel)) : '');
  $('#gwires').innerHTML = ws.map(w => `<g opacity="${q ? 0.35 : sel && sel !== w.p ? 0.25 : 1}"><path class="case" d="${w.d}"/><path class="wire" d="${w.d}" stroke="${w.c}"/></g>`).join('');
  $('#glegs').innerHTML = legsAll().map(x => { const [a, b] = legXY(x.p, x.l), w = on[x.key]; return w ? `<circle cx="${a}" cy="${b}" r="5" fill="${w.c}" stroke="#0008" stroke-width="1.4"/>` : probes(x) ? `<circle class="probe" cx="${a}" cy="${b}" r="7" stroke="${PROBE[x.l]}" ${B.links[x.key] ? `style="fill:${PROBE[x.l]}"` : ''}/>` : `<circle class="loose" cx="${a}" cy="${b}" r="8.5"/>`; }).join('') + (sel && Object.keys(PARTS[sel.type].legs).length > 1 ? Object.keys(PARTS[sel.type].legs).map(l => { const [a, b] = legXY(sel, l), s = PARTS[sel.type].legs[l][0] || sel.side; return `<text x="${a + (s === 'L' ? 11 : -11)}" y="${b + 5}" font-size="12.5" text-anchor="${s === 'L' ? 'start' : 'end'}" class="tag">${l}</text>`; }).join('') : '');
  $('#gpins').innerHTML = HEADER.map(p => { const [x, y] = XY[p.id], w = ws.find(z => B.links[z.key] === p.id); return drag?.leg && takes(drag.leg, p.id) ? `<circle class="tgt" cx="${x}" cy="${y}" r="7.4"/>` : w ? `<circle cx="${x}" cy="${y}" r="5" fill="${w.c}" stroke="#0008" stroke-width="1.4"/>` : ''; }).join('');
  keysUp(); selbar(); deck(); collect(); scope.paint(); if (S.view === 'pins') pinlist();
}
const keysUp = () => { $('#obtn').innerHTML = Object.entries(KEYS2).map(([k, [x, y]]) => `<circle cx="${x}" cy="${y}" r="${B.state[k] ? 6 : 7.5}" fill="${B.state[k] ? '#1b63b3' : '#55595f'}"/>`).join(''); };

// ---- the view
const cv = $('#cv'), V = { x: 0, y: 0, k: 1 }; let cw = 390, ch = 600, g0 = null, tapT = 0, glide = 0; const pts = new Map();
const Z = () => V.k * cw / 390, toW = (x, y) => [(x - V.x) / Z(), (y - V.y) / Z()];
export function place() {
  const z = Z(), W = 390 * z, low = (R.on || sel ? 200 : 90) + (scope.isOpen() ? 250 : 0);
  V.x = W <= cw + 1 ? (cw - W) / 2 : Math.min(40, Math.max(cw - W - 40, V.x)); V.y = Math.min(V.k > 1 ? 40 : 0, Math.max(Math.min(0, ch - H * z - low), V.y));
  $('#world').style.transform = `translate3d(${V.x}px,${V.y}px,0) scale(${z})`;
}
export function size() { const r = cv.getBoundingClientRect(); if (r.width) { cw = r.width; ch = r.height; place(); } }
export const home = () => { V.k = 1; V.x = V.y = 0; place(); };
let calm = 0; const moving = () => { $('#world').classList.add('moving'); clearTimeout(calm); calm = setTimeout(() => $('#world').classList.remove('moving'), 160); };
function show(p) { const y = rowY(p.row) * Z() + V.y, h = PARTS[p.type].rows * RP * Z(); if (y < 80 || y + h > ch - 230) { V.y = Math.max(90, (ch - 230 - h) / 2) - rowY(p.row) * Z(); place(); } }

// ---- the gestures
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const near = (l, x, y, max) => { let b = null, d = max / Z(); for (const it of l) { const h = Math.hypot(it.xy[0] - x, it.xy[1] - y); if (h < d) { d = h; b = it; } } return b; };
const pinHits = f => HEADER.filter(f).map(p => ({ pin: p, xy: XY[p.id] })), legHits = f => legsAll().filter(f).map(x => ({ leg: x, xy: legXY(x.p, x.l) }));
const partAt = (x, y) => [...B.parts].reverse().find(p => { const [a, b, w, h] = boxOf(p); return x >= a && x <= a + w && y >= b && y <= b + h; });
const okLeg = (x, pin) => agree(x.p.type, x.l, portAt(pin));
/** A finger on a control: a button down and up, a switch thrown, a key, a DIP switch's lever, a knob pressed. */
export function press(p, down, i = 0) {
  const s = st(p); let v = s;
  if (p.type === 'switch') { if (!down) return; v = s ? 0 : 1; } else if (p.type === 'dip') { if (!down) return; v = s ^ 1 << i; } else if (p.type === 'keypad') v = down ? s | 1 << i : s & ~(1 << i); else v = down ? 1 : 0;
  if (v === s) return; B.state[p.id] = v; if (down) buzz(10); app.input(p.id, v); if (/switch|dip/.test(p.type)) touch(); draw();
}
export function key(k, v) { if (!!B.state[k] === !!v) return; B.state[k] = v ? 1 : 0; if (v) buzz(10); app.input(k, v ? 1 : 0); keysUp(); deckOn(); }
export function turn(p, d) { p.turn = (p.turn || 0) + d; buzz(6); app.turn(p.id, d); draw(); }
const keyAt = (p, x, y) => { const y0 = rowY(p.row); if (p.type === 'dip') { const i = Math.round((y - y0) / RP); return i >= 0 && i < 8 ? i : -1; } for (let i = 0; i < 16; i++) { const [a, b, w, h] = keyBox(y0 - 4, i); if (x >= a - 2 && x <= a + w + 2 && y >= b - 3 && y <= b + h + 3) return i; } return -1; };
cv.addEventListener('pointerdown', e => {
  cancelAnimationFrame(glide); cv.setPointerCapture(e.pointerId); const [sx, sy] = at(e), [x, y] = toW(sx, sy); pts.set(e.pointerId, [sx, sy]);
  if (pts.size === 2 && !drag?.hold) { const [a, b] = [...pts.values()]; endDrag(true); g0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: V.k, w: toW((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; return; }
  const leg = near(legHits(() => true), x, y, 24), pin = near(pinHits(() => true), x, y, 15), part = partAt(x, y), ob = Object.keys(KEYS2).find(k => Math.hypot(x - KEYS2[k][0], y - KEYS2[k][1]) < 17 / Math.max(1, V.k * 0.8));
  drag = { sx, sy, vx: V.x, vy: V.y, t: e.timeStamp, a: leg || pin || null, part, ob, hist: [] };
  if (R.on && !leg && part && !sel) {
    if (part.type === 'button' || part.type === 'switch') { drag.hold = part; press(part, true); } else if (part.type === 'keypad' || part.type === 'dip') { const i = keyAt(part, x, y); if (i >= 0) { drag.hold = part; drag.i = i; press(part, true, i); } } else if (part.type === 'encoder') { drag.knob = part; drag.ky = sy; }
  }
  if (ob) { drag.hold = ob; key(ob, 1); }
});
cv.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const [sx, sy] = at(e); pts.set(e.pointerId, [sx, sy]);
  if (g0 && pts.size >= 2) { const [a, b] = [...pts.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; V.k = Math.min(4, Math.max(0.6, g0.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / g0.d)); V.x = mx - g0.w[0] * Z(); V.y = my - g0.w[1] * Z(); moving(); place(); return; }
  if (!drag || drag.hold) return;
  if (drag.knob) { if (Math.abs(sy - drag.ky) > 14) { drag.on = true; turn(drag.knob, sy < drag.ky ? 1 : -1); drag.ky += sy < drag.ky ? -14 : 14; } return; }
  if (!drag.on) { if (Math.hypot(sx - drag.sx, sy - drag.sy) < 8) return; drag.on = true;
    if (drag.a?.leg) { drag.leg = drag.a.leg; sel = null; draw(); } else if (drag.a?.pin && usable(drag.a.pin.id)) { drag.pin = drag.a.pin; sel = null; draw(); } else if (drag.part && drag.part === sel) { drag.move = sel; drag.off = toW(drag.sx, drag.sy)[1] - rowY(sel.row); draw(); } }
  drag.at = [sx, sy];
  if (drag.leg || drag.pin) { wireTo(); autopan(); } else if (drag.move) moveTo(sx, sy);
  else { V.x = drag.vx + sx - drag.sx; V.y = drag.vy + sy - drag.sy; drag.hist.push([e.timeStamp, sx, sy]); if (drag.hist.length > 6) drag.hist.shift(); moving(); place(); }
});
let pan = 0;
function autopan() { if (!pan) pan = requestAnimationFrame(function go() { pan = 0; if (!drag?.at || !(drag.leg || drag.pin)) return; const y = drag.at[1], v = y < 90 ? 8 : y > ch - 110 ? -8 : 0; if (v) { const o = V.y; V.y += v; place(); if (V.y !== o) wireTo(); pan = requestAnimationFrame(go); } }); }
function wireTo() {
  const [sx, sy] = drag.at, [x, y] = toW(sx, sy), from = drag.leg ? legXY(drag.leg.p, drag.leg.l) : XY[drag.pin.id], z = Z();
  const hit = drag.leg ? near(pinHits(p => takes(drag.leg, p.id)), x, y, 34) : near(legHits(l => okLeg(l, drag.pin.id)), x, y, 34), id = hit && (hit.pin?.id || hit.leg.key);
  if (id !== drag.last) { drag.last = id; if (id) buzz(8); } drag.hit = hit;
  const e = hit?.xy || [x, y], line = `<path class="case" d="M${from}L${e}"/><path class="wire" d="M${from}L${e}" stroke="#fff"/>${hit ? `<circle class="snap" cx="${e[0]}" cy="${e[1]}" r="8"/>` : ''}`, port = hit && portAt(hit.pin?.id || drag.pin.id);
  $('#gdrag').setAttribute('transform', `translate(${V.x} ${V.y}) scale(${z})`); $('#gdrag').innerHTML = line;
  const lp = $('#loupe'); if (lp.hasAttribute('hidden')) { lp.removeAttribute('hidden'); $('#luse').setAttribute('href', '#worldg'); }
  const m = 2.3 / Math.max(1, V.k * 0.8), cx = Math.min(cw - 74, Math.max(74, sx)), cy = sy > 210 ? sy - 118 : sy + 128, fx = e[0] * z + V.x, fy = e[1] * z + V.y;
  for (const s of ['#lcc', '#lbg', '#lring']) { $(s).setAttribute('cx', cx); $(s).setAttribute('cy', cy); }
  $('#lgo').setAttribute('transform', `translate(${cx + m * (V.x - fx)} ${cy + m * (V.y - fy)}) scale(${m * z})`); $('#ldrag').innerHTML = line;
  const txt = !hit ? (drag.pin ? 'Slide to a part' : 'Slide to a pin') : hit.pin ? `Pin ${hit.pin.g}${port ? `  ${port}` : ''}` : title(hit.leg.p) + (Object.keys(PARTS[hit.leg.p.type].legs).length > 1 ? ` ${hit.leg.l}` : ''), w = txt.length * 8.4 + 24, ty = cy > 108 && sy > 210 ? cy - 86 : cy + 82;
  $('#lt').textContent = txt; $('#lt').setAttribute('x', Math.min(cw - w / 2 - 4, Math.max(w / 2 + 4, cx))); $('#lt').setAttribute('y', ty + 5); $('#ltb').setAttribute('x', Math.min(cw - w - 4, Math.max(4, cx - w / 2))); $('#ltb').setAttribute('y', ty - 15); $('#ltb').setAttribute('width', w);
}
function moveTo(sx, sy) {
  const [x, y] = toW(sx, sy), p = drag.move, row = Math.round((y - drag.off - rowY(1)) / RP) + 1, side = PARTS[p.type].wide ? 'C' : x < 195 ? 'L' : 'R';
  if ((row !== p.row || side !== p.side) && fits(p.type, row, side, p.id)) { if (!drag.saved) { app.remember(); drag.saved = true; } p.row = row; p.side = side; buzz(5); draw(); }
}
function endDrag(cancel) {
  const d = drag; drag = null; $('#gdrag').innerHTML = $('#ldrag').innerHTML = ''; $('#loupe').setAttribute('hidden', ''); $('#luse').removeAttribute('href');
  if (d?.hold) { if (typeof d.hold === 'string') key(d.hold, 0); else press(d.hold, false, d.i); }
  if (!cancel && d?.hit) { if (d.leg) connect(d.leg, d.hit.pin.id); else connect(d.hit.leg, d.pin.id); } else if (d?.leg || d?.pin || d?.move) { draw(); if (d.saved) touch(); }
  return d;
}
const up = e => {
  if (!pts.delete(e.pointerId)) return; if (g0) { if (!pts.size) g0 = null; return; }
  const d = endDrag(e.type === 'pointercancel'); if (!d || d.hold || e.type === 'pointercancel') return;
  if (d.knob) { if (!d.on) { press(d.knob, true); setTimeout(() => press(d.knob, false), 120); } return; }
  if (d.on) { if (!d.leg && !d.pin && !d.move && d.hist.length > 2) fling(d.hist); return; }
  if (R.on && !sel && !d.a?.leg && d.part?.type === 'scope') { scope.show(scope.isOpen() ? null : d.part.id); return; }
  if (d.a?.leg) { sel = d.a.leg.p; draw(); legSheet(d.a.leg); } else if (d.part) { sel = d.part === sel ? null : d.part; draw(); } else if (d.a?.pin) pinSheet(d.a.pin.id);
  else { if (sel) { sel = null; draw(); } if (e.timeStamp - tapT < 320) { const [x, y] = toW(d.sx, d.sy), k = V.k > 1.3 ? 1 : 2.2; ease(k, cw / 2 - x * k * cw / 390, ch / 2 - y * k * cw / 390); } tapT = e.timeStamp; }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = at(e), w = toW(sx, sy); if (e.ctrlKey) { V.k = Math.min(4, Math.max(0.6, V.k * Math.exp(-e.deltaY / 200))); V.x = sx - w[0] * Z(); V.y = sy - w[1] * Z(); } else { V.y -= e.deltaY; V.x -= e.deltaX; } moving(); place(); }, { passive: false });
const calmly = matchMedia('(prefers-reduced-motion: reduce)');
function fling(h) { const [t0, x0, y0] = h[0], [t1, x1, y1] = h[h.length - 1], dt = Math.max(8, t1 - t0); let vx = (x1 - x0) / dt, vy = (y1 - y0) / dt, last = performance.now(); if (calmly.matches || Math.hypot(vx, vy) < 0.25) return; glide = requestAnimationFrame(function go(t) { const d = Math.min(40, Math.max(1, t - last)); last = t; const o = [V.x, V.y]; V.x += vx * d; V.y += vy * d; vx *= 0.996 ** d; vy *= 0.996 ** d; moving(); place(); if (Math.hypot(vx, vy) > 0.03 && (V.x !== o[0] || V.y !== o[1])) glide = requestAnimationFrame(go); }); }
function ease(k, x, y) { const a = { ...V }, t0 = performance.now(), ms = calmly.matches ? 1 : 220; glide = requestAnimationFrame(function go(t) { const q = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - q) ** 3; V.k = a.k + (k - a.k) * e; V.x = a.x + (x - a.x) * e; V.y = a.y + (y - a.y) * e; moving(); place(); if (q < 1) glide = requestAnimationFrame(go); }); }

// ---- wiring
const changed = () => { touch(); draw(); app.rewire(); };
export function connect(x, pin) {
  if (!okLeg(x, pin)) return; app.remember();
  const old = sigOf(x.p, x.l); B.links[x.key] = pin; let msg = '';
  if (!portAt(pin)) { const free = old && !Object.entries(B.links).some(([k, v]) => k !== x.key && v === B.pins[old]) ? old : freeBits(x.p.type, x.l)[0]; if (free) { B.pins[free] = pin; msg = `${free} is now on pin ${pin}`; } else msg = `Pin ${pin} has no signal in the code yet`; }
  else msg = legDir(x.p.type, x.l) === 'in' ? `${title(x.p)} drives ${portAt(pin)}` : `${title(x.p)} shows ${portAt(pin)}`;
  buzz(15); app.done('wire'); app.toast(msg); changed();
}
/** The signals that fit all a part's legs, by its kind and the ports' names and widths: { leg: bit } and what to call them. */
export function busFor(p) {
  const legs = Object.keys(PARTS[p.type].legs); if (legs.length < 2) return null; const ports = B.ports.filter(q => q.name !== clock()), out = {}, names = [];
  const bus = (re, ls, dir, any = true) => { const ok = ports.filter(q => q.dir === dir && q.w >= ls.length && !names.includes(q.name) && bitsOf(q).every(b => onBench(B.pins[b]))), q = ok.find(z => re.test(z.name)) || (any && ok.length === 1 ? ok[0] : null); if (q) { names.push(q.name); ls.forEach((l, i) => { out[l] = bitsOf(q)[i]; }); } };
  const one = (l, re, dir) => { for (const q of ports) if (q.dir === dir || q.dir === 'inout') for (const b of bitsOf(q)) if (re.test(b) && !out[l]) { out[l] = b; names.push(baseOf(b)); } };
  const seg = 'a,b,c,d,e,f,g'.split(',');
  if (p.type === 'seg7') { bus(/^(seg|hex|digit|disp|cath)/i, seg, 'out'); one('dp', /^dp$/i, 'out'); }
  if (p.type === 'seg4') { bus(/^(seg|hex|disp|cath)/i, seg, 'out', false); bus(/^(dig|an|sel|com)/i, ['D1', 'D2', 'D3', 'D4'], 'out', false); one('dp', /^dp$/i, 'out'); }
  if (p.type === 'bar') bus(/^(ext|bar|led|out)/i, legs, 'out');
  if (p.type === 'dip') bus(/^(sw|dip|in|data|val)/i, legs, 'in');
  if (p.type === 'matrix') { bus(/row/i, legs.slice(0, 8), 'out', false); bus(/col/i, legs.slice(8), 'out', false); }
  if (p.type === 'keypad') { bus(/row/i, legs.slice(0, 4), 'in', false); bus(/col/i, legs.slice(4), 'out', false); }
  if (p.type === 'rgb') { const q = ports.find(z => z.dir === 'out' && z.w === 3 && /rgb|led|col/i.test(z.name)); if (q) { names.push(q.name); ['R', 'G', 'B'].forEach((l, i) => { out[l] = bitsOf(q)[2 - i]; }); } else { one('R', /^(r|red|led_r|rgb_r)$/i, 'out'); one('G', /^(g|green|led_g|rgb_g)$/i, 'out'); one('B', /^(b|blue|led_b|rgb_b)$/i, 'out'); } }
  if (p.type === 'encoder') { one('A', /^((enc|rot|knob)_?)?(a|clk|dt_a)$/i, 'in'); one('B', /^((enc|rot|knob)_?)?(b|dt)$/i, 'in'); one('SW', /^((enc|rot|knob)_?)?(sw|btn|press)$/i, 'in'); }
  if (p.type === 'oled') { one('SCL', /scl|sck/i, 'out'); one('SDA', /sda/i, 'out'); }
  if (p.type === 'lcd') { one('RS', /rs$/i, 'out'); one('E', /(^|_)(e|en)$/i, 'out'); bus(/^(lcd_?)?(d|db|data)/i, ['D4', 'D5', 'D6', 'D7'], 'out', false); }
  if (p.type === 'vga') { one('HS', /^(vga_?)?(h_?s|hsync)/i, 'out'); one('VS', /^(vga_?)?(v_?s|vsync)/i, 'out'); const c = [['R', /^(vga_?)?(r|red)$/i], ['G', /^(vga_?)?(g|green)$/i], ['B', /^(vga_?)?(b|blue)$/i]]; for (const [l, re] of c) { const q = ports.find(z => z.dir === 'out' && re.test(z.name)); if (q) { names.push(q.name); const b = bitsOf(q); out[`${l}1`] = b[b.length - 1]; if (b.length > 1) out[`${l}0`] = b[b.length - 2]; } } const q = ports.find(z => z.dir === 'out' && /rgb/i.test(z.name)); if (q && !out.R1) { names.push(q.name); const b = bitsOf(q); (q.w >= 6 ? ['B0', 'B1', 'G0', 'G1', 'R0', 'R1'] : ['B1', 'G1', 'R1']).forEach((l, i) => { if (b[i]) out[l] = b[i]; }); } }
  return names.length ? { map: out, names: [...new Set(names)] } : null;
}
export function wireBus(p) { const b = busFor(p); if (!b) return; app.remember(); let n = 0; for (const [l, bit] of Object.entries(b.map)) if (B.pins[bit] && onBench(B.pins[bit])) { B.links[`${p.id}.${l}`] = B.pins[bit]; n++; } app.done('wire'); buzz(15); app.toast(`${n} wires connected to ${b.names.join(', ')}`); changed(); }
export function addPart(type) {
  let spot = null; for (let r = 2; r <= ROWS && !spot; r++) for (const s of PARTS[type].wide ? ['C'] : ['L', 'R']) if (!spot && fits(type, r, s)) spot = [r, s];
  if (!spot) { app.toast('The breadboard is full'); return; }
  app.remember(); const legs = Object.keys(PARTS[type].legs), p = { id: Math.max(0, ...B.parts.map(q => q.id)) + 1, type, row: spot[0], side: spot[1] };
  if (type === 'led') p.color = Object.keys(COL)[B.parts.filter(q => q.type === 'led').length % 5]; if (type === 'encoder' || type === 'keypad') p.turn = 0;
  B.parts.push(p); sel = p; app.done('part'); app.closeSheet(); show(p); changed();
  if (legs.length === 1 || type === 'scope') legSheet({ p, l: legs[0], key: `${p.id}.${legs[0]}` }); else { const b = busFor(p); if (b && Object.keys(b.map).length >= Math.min(2, legs.length)) wireBus(p); else app.toast('Placed. Drag from a red ring to wire a leg'); }
}
export function moveSignal(n, pin) {
  const other = portAt(pin), was = B.pins[n]; if (other === n) return; app.remember(); B.pins[n] = pin; if (other) { if (was) B.pins[other] = was; else delete B.pins[other]; }
  for (const k of Object.keys(B.links)) if (B.links[k] === was) B.links[k] = pin; else if (B.links[k] === pin && other) { if (was) B.links[k] = was; else delete B.links[k]; }
  buzz(12); app.toast(other ? `${n} and ${other} swapped pins` : `${n} is now on pin ${pin}`); changed();
}

// ---- the sheets
let leg = null; export const curLeg = () => leg;
const users = pin => legsAll().filter(x => B.links[x.key] === pin).map(x => title(x.p)), row = (n, act, on) => { const by = users(B.pins[n]); return `<button class="li" data-act="${act}" data-v="${esc(n)}"><span><code>${esc(n)}</code><small>${by.length ? `now on ${esc([...new Set(by)].join(', '))}` : 'free'}</small></span><em class="use">${on ? 'Connected' : printed(B.pins[n])}</em></button>`; };
export function legSheet(x) {
  if (probes(x)) { probeSheet(x); return; }
  const out = legDir(x.p.type, x.l) === 'out', cur = sigOf(x.p, x.l), free = freeBits(x.p.type, x.l), all = allBits().filter(b => agree(x.p.type, x.l, b.b) && onBench(B.pins[b.b])).map(b => b.b), rest = all.filter(n => !free.includes(n)), many = Object.keys(PARTS[x.p.type].legs).length > 1, name = esc(lower(title(x.p))) + (many ? `, leg ${x.l}` : '');
  app.sheet(`<h2>${out ? 'What should drive' : 'What should'} the ${name}${out ? '?' : ' control?'}</h2><p>You can also drag from its leg to any gold pin.</p>
   ${cur || B.links[x.key] ? `<button class="big" data-act="unlink">Disconnect from ${esc(cur || `pin ${B.links[x.key]}`)}</button>` : free[0] ? `<button class="big" data-act="link" data-v="${esc(free[0])}">Connect to ${esc(free[0])}</button>` : ''}
   ${free.length > (cur ? 0 : 1) ? `<h3>Free signals</h3>${free.slice(cur ? 0 : 1).map(n => row(n, 'link')).join('')}` : ''}${rest.length ? `<h3>Share a signal</h3>${rest.map(n => row(n, 'link', n === cur)).join('')}` : ''}${all.length ? '' : `<p>The code has no ${out ? 'output' : 'input'} for it yet.</p><button class="big" data-act="newport" data-v="${out ? 'output' : 'input'}">Add an ${out ? 'output' : 'input'} to the code</button>`}`);
  leg = x;
}
/** Where a probe goes: on any signal, the board's own too. */
function probeSheet(x) {
  const cur = sigOf(x.p, x.l), l = allBits().map(q => q.b).filter(b => b !== clock() && B.pins[b]);
  app.sheet(`<h2>What should ${x.l} show?</h2><p>A probe only listens. You can also drag it to a pin.</p>${B.links[x.key] ? `<button class="big" data-act="unlink">Take it off ${esc(cur || `pin ${B.links[x.key]}`)}</button>` : ''}${l.map(n => { const o = ONBOARD[B.pins[n]], by = users(B.pins[n]); return `<button class="li" data-act="link" data-v="${esc(n)}"><span><code>${esc(n)}</code><small>${esc(o ? o.name : [...new Set(by)].join(', ') || 'nothing wired')}</small></span><em class="use">${n === cur ? 'Connected' : printed(B.pins[n])}</em></button>`; }).join('') || '<p>The code has no signals yet.</p>'}`);
  leg = x;
}
export function pinSheet(id) {
  const p = HEADER.find(h => h.id === id), i = HEADER.indexOf(p), n = portAt(id), by = [...new Set(users(id))], b = ONBOARD[id], nb = d => (HEADER[i + d]?.h === p.h ? HEADER[i + d] : null);
  app.sheet(`<div class="step3">${[-1, 0, 1].map(d => (d ? (nb(d) ? `<button data-act="pin" data-v="${nb(d).id}">${d < 0 ? '‹ ' : ''}${nb(d).g}${d > 0 ? ' ›' : ''}</button>` : '<i></i>') : `<div>${p.g}<small>${p.h}, pin ${p.n}</small></div>`)).join('')}</div>
   ${!/^\d+$/.test(p.id) ? `<p>${p.g === 'GND' ? 'Ground. Parts are connected to it for you.' : 'Power. Parts are connected to it for you.'}</p>` : b ? `<p>This pin also lights the board's own ${b.name}${n ? `, and carries <code>${esc(n)}</code>` : ''}. The bench leaves it alone.</p>` : `<p>${n ? `Carries <code>${esc(n)}</code>${by.length ? `, wired to ${esc(by.join(', '))}` : ', wired to nothing yet'}.` : 'Free.'}</p><h3>Put a signal here</h3><div class="chips">${allBits().filter(q => q.b !== clock()).map(q => `<button class="chip ${q.b === n ? 'on' : ''}" data-act="assign" data-v="${esc(q.b)}" data-p="${id}"><code>${esc(q.b)}</code></button>`).join('') || 'The code has no ports yet.'}</div>`}`);
}
export function pickPin(n) {
  const dir = bitDir(n), own = Object.entries(ONBOARD).filter(([, o]) => o.dir === (dir === 'inout' ? 'out' : dir)), cell = (id, g, small, ok) => `<button data-act="setpin" data-n="${esc(n)}" data-v="${id}" ${ok ? '' : 'disabled'} class="${portAt(id) === n ? 'on' : ''}">${g}<small>${esc(portAt(id) || small)}</small></button>`;
  app.sheet(`<h2>Pin for <code>${esc(n)}</code></h2><p>Its wires move with it. A used pin swaps.</p>${['J6', 'J5'].map(h => `<h3>${h}, ${h === 'J6' ? 'bottom' : 'top'} edge</h3><div class="pins">${HEADER.filter(p => p.h === h).map(p => cell(p.id, p.g, usable(p.id) ? 'free' : ONBOARD[p.id]?.name || 'power', usable(p.id))).join('')}</div>`).join('')}<h3>On the board itself</h3>${own.map(([id, o]) => `<button class="li" data-act="setpin" data-n="${esc(n)}" data-v="${id}"><span><b>${o.name}</b><small>${esc(portAt(id) || 'free')}</small></span><em class="use">${portAt(id) === n ? 'Connected' : `Pin ${id}`}</em></button>`).join('')}`);
}
export function pinlist() {
  const line = ({ b }) => { const pin = B.pins[b], by = [...new Set(users(pin))], o = ONBOARD[pin]; return `<button class="li" data-act="pick" data-v="${esc(b)}"><span><code>${esc(b)}</code><small>${o ? o.name : by.length ? esc(by.join(', ')) : 'nothing wired'}</small></span><em class="use ${pin ? '' : 'bad'}">${printed(pin)}</em></button>`; }, l = allBits();
  $('#pinlist').innerHTML = l.length ? `<h3>On the bench, tap to change</h3>${l.filter(x => !ONBOARD[B.pins[x.b]]).map(line).join('')}<h3>On the board itself</h3>${l.filter(x => ONBOARD[B.pins[x.b]]).map(line).join('')}` : '<h3>No signals yet</h3><p class="dim">The ports of your module show up here.</p>';
}

// ---- the bars under the bench
const LOW = { led: ['Lights on 1', 'Lights on 0'], rgb: ['Lights on 1', 'Lights on 0'], bar: ['Lights on 1', 'Lights on 0'], seg7: ['Lights on 1', 'Lights on 0'], seg4: ['Lights on 1', 'Lights on 0'], button: ['Pressed is 1', 'Pressed is 0'], switch: ['On is 1', 'On is 0'], dip: ['On is 1', 'On is 0'] };
export function selbar() {
  const b = $('#selbar'); b.hidden = !sel; $('#add').hidden = !!sel; if (!sel) return;
  const legs = Object.keys(PARTS[sel.type].legs), n = legs.filter(l => B.links[`${sel.id}.${l}`]), bus = busFor(sel), first = n.length && sigOf(sel, n[0]), opt = LOW[sel.type];
  const see = sel.type === 'scope' && n.length ? '<button class="pri" data-act="scopen">Open screen</button>' : '';
  b.innerHTML = `<div class="hd"><b>${esc(title(sel))}</b><span>${n.length ? esc(legs.length > 1 ? `${n.length} of ${legs.length} legs wired` : `${first || 'no signal'}, pin ${B.links[`${sel.id}.${n[0]}`]}`) : 'not wired yet'}. Drag to move.</span></div>${sel.type === 'led' ? `<div class="sw">${Object.keys(COL).map(c => `<button data-act="color" data-v="${c}" class="${c === sel.color ? 'on' : ''}" style="--c:${COL[c][0]}" aria-label="${c}"></button>`).join('')}</div>` : ''}${opt ? `<div class="two">${opt.map((t, i) => `<button data-act="low" data-v="${i}" class="${!!sel.low === !!i ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<div class="btns">${see}${legs.length > 1 ? (bus ? '<button class="pri" data-act="bus">Wire it all</button>' : '') : `<button class="pri" data-act="wiresel">${n.length ? 'Rewire' : 'Wire it'}</button>`}${first ? '<button data-act="seecode">See in code</button>' : ''}<button class="del" data-act="delpart">Remove</button></div>`;
}
const deckKeys = () => [...['s1', 's2'].filter(k => portAt(k === 's1' ? '88' : '87')).map(k => [k, k.toUpperCase(), portAt(k === 's1' ? '88' : '87')]), ...B.parts.flatMap(p => (p.type === 'button' || p.type === 'switch' ? [[`p${p.id}`, p.type === 'switch' ? 'Switch' : 'Button', sigOf(p, 'Y') || 'not wired']] : p.type === 'encoder' ? [[`-${p.id}`, '↺', 'left'], [`p${p.id}`, 'Knob', 'press'], [`+${p.id}`, '↻', 'right']] : []))].slice(0, 5);
export function deck() {
  const d = $('#deck'), ks = deckKeys(), serial = R.on && (portAt('69') || portAt('70')), sig = ks.join() + serial; d.hidden = !R.on || !!sel || S.view !== 'bench' || !(ks.length || serial);
  if (d.dataset.sig !== sig) { d.dataset.sig = sig; d.innerHTML = ks.map(([k, a, b]) => `<button data-hold="${k}">${a}<small>${esc(b)}</small></button>`).join('') + (serial ? '<button data-act="serial">Serial<small>terminal</small></button>' : ''); } deckOn();
}
export const deckOn = () => { for (const el of $$('[data-hold]')) { const k = el.dataset.hold; el.classList.toggle('on', !!B.state[k[0] === 'p' ? k.slice(1) : k]); } };
export function hold(k, v) { const p = /^[p+-]/.test(k) && B.parts.find(q => String(q.id) === k.slice(1)); if (!p) key(k, v); else if (k[0] === 'p') press(p, v); else if (v) turn(p, k[0] === '+' ? 1 : -1); }

/** The strip over the keys while a design runs: the board's LEDs and the bench's lights, S1 and S2 at hand. */
export function peek() {
  const k = $('#peek'); k.hidden = !R.on; if (!R.on) return; const seven = B.parts.find(p => p.type === 'seg7'), P = segPoly(3, 2, 18, 34, 4), four = B.parts.find(p => p.type === 'seg4'), dig = (key, x) => Object.keys(P).map(l => `<path class="lit" d="${P[l]}" transform="translate(${x} 0)" data-lv="${key}${l}"/>`).join('');
  k.innerHTML = `<div class="dots">${[0, 1, 2, 3, 4, 5].map(i => `<i class="sq" data-lv="led${i}" style="--c:#ffb02e"></i>`).join('')}</div><div class="dots">${lights()}</div>${seven ? `<svg viewBox="0 0 26 40">${dig(`${seven.id}.`, 0)}</svg>` : ''}${four ? `<svg viewBox="0 0 104 40" data-x="4" style="width:94px">${[0, 1, 2, 3].map(i => dig(`${four.id}.D${i + 1}.`, i * 26)).join('')}</svg>` : ''}<div class="gap"></div>${['s1', 's2'].filter(x => portAt(x === 's1' ? '88' : '87')).map(x => `<button data-hold="${x}">${x.toUpperCase()}</button>`).join('')}`; collect();
}
export const boot = () => still(), pinAt = id => { const r = cv.getBoundingClientRect(), [x, y] = XY[id]; return [r.left + V.x + x * Z(), r.top + V.y + y * Z()]; };
