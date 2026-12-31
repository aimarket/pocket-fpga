// The bench: the board over an upright breadboard, moved and zoomed by the compositor (a CSS transform of a still picture), wired by finger.
import { $, $$, B, R, S, agree, allBits, app, bitDir, board, buzz, clock, cut, endOf, esc, freeBits, joins, labelOf, legAt, legsAll, lower, onBench, pinOf, portAt, partOf, printed, sigOf, title, touch, where } from './state.js';
import { FIRST, assign, boardOf } from '../boards/index.js';
import { PARTS, legDir, stateOf } from '../parts/index.js';
import { COL, RP, digit, glow, pen } from '../parts/kit.js';
import { bitsOf } from '../engine/ports.js';
import { fit } from '../parts/fit.js';
import { box, collect, partSvg } from './parts.js';
import { openPanel, paintPanels, panelOpen } from './panels.js';

// ---- geometry (390 units wide): the board across the top, the breadboard under it
const BX = 10, BY = 66, ROWS = 63; let on = null, BS = 1, BH = 0, GY = 0, H = 0, XY = {}, KEYS = {};   // (the board there, its scale and its height, where its pins and its buttons are)
const onto = ([x, y]) => [BX + x * BS, BY + y * BS];
const COLX = { L: 83, R: 307 }, rowY = r => GY + 30 + (r - 1) * RP, WIRE = ['#e8342b', '#f08a1d', '#f2cf1f', '#2fae57', '#2b86e8', '#9254d8', '#6d747b', '#e2569b'];
/** The open project's board put on the bench. */
export function mount() {
  const b = board(); if (b === on) return; on = b; BS = 370 / b.picture.w; BH = b.picture.h * BS; GY = BY + BH + 60; H = GY + 60 + (ROWS - 1) * RP + 40;
  XY = Object.fromEntries(b.header.map(p => [p.id, onto(p.at)])); KEYS = Object.fromEntries([...b.buttons, ...b.switches].map(o => [o.key, { o, xy: onto(o.at), lever: b.switches.includes(o) }])); cv.setAttribute('aria-label', `Breadboard bench with the ${b.name}`); still();
}
const boxOf = p => box(p, rowY(p.row)), legXY = (p, l) => { const [s, d] = PARTS[p.type].legs[l]; return [COLX[s || p.side], rowY(p.row + d)]; };
const probes = x => legDir(x.p.type, x.l) === 'any', takes = (x, id) => (probes(x) || onBench(id)) && okLeg(x, id), st = p => stateOf(PARTS[p.type], B.state[p.id]);
const fits = (t, row, side, skip) => { const a = PARTS[t]; return row >= 1 && row + a.rows - 1 <= ROWS && !B.parts.some(q => q.id !== skip && (a.wide || PARTS[q.type].wide || q.side === side) && row < q.row + PARTS[q.type].rows && q.row < row + a.rows); };
const roundPath = pts => { let d = `M${pts[0]}`; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, r = Math.min(9, L(a, b) / 2, L(b, c) / 2), m = p => [b[0] + (p[0] - b[0]) * r / L(b, p), b[1] + (p[1] - b[1]) * r / L(b, p)]; d += `L${m(a)}Q${b} ${m(c)}`; } return `${d}L${pts[pts.length - 1]}`; };
function wires() {
  const all = legsAll(), color = (w, i) => { w.c = PARTS[w.p.type].wire?.(w.p, w.l) ?? WIRE[i % 8]; return w; };
  // (from part to part: out to the lane beside the legs, along it, across between two rows where the other leg is on the other side; to a rail, straight)
  const over = all.filter(x => B.links[x.key]?.[0] === '#' && legAt(B.links[x.key].slice(1))).map((x, i) => { const a = legXY(x.p, x.l), o = legAt(B.links[x.key].slice(1)), b = legXY(o.p, o.l), lx = q => (q[0] < 195 ? 74 - i % 6 * 3.6 : 316 + i % 6 * 3.6), my = Math.round(((a[1] + b[1]) / 2 - rowY(1)) / RP) * RP + rowY(1) + RP / 2; return color({ ...x, d: roundPath(lx(a) === lx(b) ? [a, [lx(a), a[1]], [lx(a), b[1]], b] : [a, [lx(a), a[1]], [lx(a), my], [lx(b), my], [lx(b), b[1]], b]) }, i + 3); });
  const rails = all.filter(x => /^=/.test(B.links[x.key])).map(x => { const a = legXY(x.p, x.l), up = B.links[x.key] === '=1'; return { ...x, c: up ? '#d9251d' : '#222', d: `M${a}H${a[0] < 195 ? (up ? 55 : 33) : up ? 335 : 357}` }; });
  const ls = all.filter(x => XY[B.links[x.key]]).map(x => ({ ...x, a: XY[B.links[x.key]], b: legXY(x.p, x.l) })).sort((x, y) => x.b[1] - y.b[1]), lane = { L: 0, R: 0 }, n = ls.length;
  return [...rails, ...over, ...ls.map((w, i) => { const s = w.b[0] < 195 ? 'L' : 'R', k = lane[s]++ % 7, lx = s === 'L' ? 76 - k * 3.4 : 314 + k * 3.4, ty = GY - 10 - (n - i) % 10 * 4.4; w.d = roundPath([w.a, [w.a[0], ty], [lx, ty], [lx, w.b[1]], w.b]); return color(w, i); })];
}
function still() {
  const h = 60 + (ROWS - 1) * RP, pat = (id, x) => `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="translate(${x - 11} ${rowY(1) - 11})"><rect x="7.5" y="7.5" width="7" height="7" rx="1.5" fill="#5b5f63"/></pattern>`, field = (id, x, w) => `<rect x="${x - 11}" y="${rowY(1) - 11}" width="${w}" height="${ROWS * RP}" fill="url(#${id})"/>`, [vx, vy] = XY[on.power?.vcc] || [], [gx, gy] = XY[on.power?.gnd] || [], k = BS;
  $('#world').setAttribute('width', 390); $('#world').setAttribute('height', H); $('#world').setAttribute('viewBox', `0 0 390 ${H}`);
  $('#pats').innerHTML = pat('hl1', 83) + pat('hr1', 219) + pat('rl1', 33) + pat('rr1', 335);
  $('#fixed').innerHTML = `<image href="${on.id}.svg" x="${BX}" y="${BY}" width="370" height="${BH}"/>
   <rect x="21" y="${GY + 5}" width="354" height="${h}" rx="9" fill="#0003"/><rect x="18" y="${GY}" width="354" height="${h}" rx="9" fill="#f7f6f2"/><rect x="185" y="${GY}" width="20" height="${h}" fill="#dddbd4"/>
   ${field('hl1', 83, 110)}${field('hr1', 219, 110)}${field('rl1', 33, 44)}${field('rr1', 335, 44)}
   <path d="M22 ${GY + 14}v${h - 28}M346 ${GY + 14}v${h - 28}" stroke="#2b6fd0" stroke-width="1.6"/><path d="M66 ${GY + 14}v${h - 28}M324 ${GY + 14}v${h - 28}" stroke="#d9251d" stroke-width="1.6"/>
   ${Array.from({ length: ROWS }, (_, i) => (i % 5 === 4 || !i ? `<text x="195" y="${rowY(i + 1) + 4}" font-size="11" text-anchor="middle" fill="#6b6a64">${i + 1}</text>` : '')).join('')}
   ${vx ? `<path d="${roundPath([[vx, vy], [vx, GY - 6], [335, GY - 6], [335, rowY(1)]])}" stroke="#d9251d" stroke-width="3.6"/><path d="${roundPath([[gx, gy], [gx, GY - 14], [357, GY - 14], [357, rowY(1)]])}" stroke="#16181a" stroke-width="3.6"/>` : ''}
   <path d="M33 ${rowY(ROWS)}V${rowY(ROWS) + 24}H357V${rowY(ROWS)}" stroke="#16181a" stroke-width="3.2"/><path d="M55 ${rowY(ROWS)}V${rowY(ROWS) + 16}H335V${rowY(ROWS)}" stroke="#d9251d" stroke-width="3.2"/>
   ${on.leds.map(o => { const [x, y] = onto(o.at), w = o.w * k || 5.2, h = o.h * k || 8; return `${o.w ? `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1" fill="#20382a" stroke="#0a0a0a" stroke-width=".6"/>` : ''}<g data-lv="${o.key}">${glow(o.key, x, y, Math.min(13, Math.max(7, w * 2.2)), o.color)}<rect class="lit" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1" style="fill:${o.color}"/></g>`; }).join('')}
   ${on.digits.map((d, i) => { const [x, y] = onto(d.box), w = d.box[2] * k, h = d.box[3] * k; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="#1c1716"/><g data-x="${d.sel ? on.digits.filter(e => e.segs[0] === d.segs[0]).length : 1}" transform="translate(${x + w * 0.12} ${y + h * 0.1}) scale(${w / 62} ${h / 95})">${digit(0, 0, 40, 76, l => `dg${i}.${l}`, 8)}</g>`; }).join('')}
   ${on.parts.map(own).join('')}
   ${on.colour ? glow('ws', ...onto(on.colour.at), 22, '#fff', 'data-ws="1"') : ''}<g id="obtn"></g>`;
}
/** One of the board's own parts, drawn as the bench's, in its place. */
function own(p) {
  if (!p.w || !p.at) return ''; const P = PARTS[p.type], [x, y] = onto(p.at), q = { ...p, side: P.wide ? 'C' : 'L' }, mid = P.wide ? 195 : 147, w = P.wide ? 144 : 54, s = p.w * BS / w;
  return `<g data-part="${p.id}" transform="translate(${x} ${y}) scale(${s}) translate(${-mid} ${-(P.wide ? 48 : 33)})">${P.svg(q, pen(q, 0, P.rows), 0)[1]}</g>`;
}
let sel = null, drag = null;
export const selected = () => sel, unselect = () => { sel = null; };
/** What a red ring is, said once: over the first part with no wire at all (a leg left free on purpose, as a display's point, is not one), while nothing
 *  else goes on. A tap on it is a tap on the ring. */
let tip = null; function hint(wired) {
  const x = !R.on && !sel && !drag && legsAll().find(o => !PARTS[o.p.type].chip && !probes(o) && !Object.keys(PARTS[o.p.type].legs).some(l => wired[`${o.p.id}.${l}`])); tip = null; if (!x) return '';
  const [a, b] = legXY(x.p, x.l), w = 170, l = Math.min(384 - w, Math.max(6, a - w / 2)), t = b - 44; tip = { leg: x, xy: [a, b], in: (u, v) => u >= l && u <= l + w && v >= t && v <= t + 26 };
  return `<g class="tip"><path d="M${a - 6} ${t + 25}h12l-6 7z"/><rect x="${l}" y="${t}" width="${w}" height="26" rx="8"/><text x="${l + w / 2}" y="${t + 18}" text-anchor="middle">Not wired, tap to connect</text></g>`;
}
/** The picture made again: after every change of the bench. */
export function draw() {
  $('#bench').classList.toggle('wiring', !!(drag?.leg || drag?.pin));
  const ps = B.parts.map(p => partSvg(p, rowY(p.row), st(p))), ws = wires(), q = drag?.leg || drag?.pin, wired = Object.fromEntries(ws.map(w => [w.key, w])); for (const w of ws) if (B.links[w.key][0] === '#') wired[B.links[w.key].slice(1)] ||= w;
  $('#gres').innerHTML = ps.map(p => p[0]).join('');
  $('#gparts').innerHTML = B.parts.map((p, i) => `<g data-part="${p.id}" ${drag?.move === p ? 'opacity=".6"' : ''}>${ps[i][1]}</g>`).join('') + (sel ? (([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" stroke="#1b63b3" stroke-width="3" stroke-dasharray="7 5"/>`)(boxOf(sel)) : '');
  $('#gwires').innerHTML = ws.map(w => `<g opacity="${q ? 0.35 : sel && sel !== w.p ? 0.25 : 1}"><path class="case" d="${w.d}"/><path class="wire" d="${w.d}" stroke="${w.c}"/></g>`).join('');
  $('#glegs').innerHTML = legsAll().map(x => { const [a, b] = legXY(x.p, x.l), w = wired[x.key]; return w ? `<circle cx="${a}" cy="${b}" r="5" fill="${w.c}" stroke="#0008" stroke-width="1.4"/>` : probes(x) ? `<circle class="probe" cx="${a}" cy="${b}" r="7" stroke="${PARTS[x.p.type].wire(x.p, x.l)}" ${B.links[x.key] ? `style="fill:${PARTS[x.p.type].wire(x.p, x.l)}"` : ''}/>` : `<circle class="${!PARTS[x.p.type].chip ? 'loose' : x.p === sel ? 'loose calm' : 'idle'}" cx="${a}" cy="${b}" r="${PARTS[x.p.type].chip ? 6 : 8.5}"/>`; }).join('') + (drag?.leg ? legsAll().filter(x => x.p !== drag.leg.p && joins(drag.leg, x)).map(x => { const [a, b] = legXY(x.p, x.l); return `<circle class="tgt leg" cx="${a}" cy="${b}" r="8"/>`; }).join('') : '') + (sel && !PARTS[sel.type].label && Object.keys(PARTS[sel.type].legs).length > 1 ? Object.keys(PARTS[sel.type].legs).map(l => { const [a, b] = legXY(sel, l), s = PARTS[sel.type].legs[l][0] || sel.side; return `<text x="${a + (s === 'L' ? 11 : -11)}" y="${b + 5}" font-size="12.5" text-anchor="${s === 'L' ? 'start' : 'end'}" class="tag">${l}</text>`; }).join('') : '') + hint(wired);
  $('#gpins').innerHTML = on.header.map(p => { const [x, y] = XY[p.id], w = ws.find(z => B.links[z.key] === p.id); return drag?.leg && takes(drag.leg, p.id) ? `<circle class="tgt" cx="${x}" cy="${y}" r="7.4"/>` : w ? `<circle cx="${x}" cy="${y}" r="5" fill="${w.c}" stroke="#0008" stroke-width="1.4"/>` : ''; }).join('');
  keysUp(); selbar(); deck(); collect(); paintPanels(); if (S.view === 'pins') pinlist();
}
const CAP = { dark: ['#1a1a1a', '#5a5f66'], grey: ['#c9ccd1', '#2a2a2a'], white: ['#1d1d1d', '#f0f0ee'], red: ['#c9ccd1', '#c8302a'], blue: ['#3a3c3e', '#2f6fd6'] };
const keysUp = () => { $('#obtn').innerHTML = Object.entries(KEYS).map(([k, { o, xy: [x, y], lever }]) => {
  const s = B.state[k], w = o.w * BS, h = o.h * BS, box = c => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1.5" fill="${c}"/>`;
  if (!o.w) return `<circle cx="${x}" cy="${y}" r="${s ? 6 : 7.5}" fill="${s ? '#1b63b3' : '#55595f'}"/>`; if (!lever) { const [a, b] = CAP[o.look] || CAP.grey; return `${box(a)}<circle cx="${x}" cy="${y}" r="${Math.min(w, h) * (s ? 0.36 : 0.3)}" fill="${s ? '#1b63b3' : b}"/>`; }
  // (a lever: up, or to the left where it lies, is on)
  const up = h >= w, q = 0.42; return `${box('#111')}<rect x="${up ? x - w * 0.36 : x - w / 2 + w * (s ? 0.06 : 0.52)}" y="${up ? y - h / 2 + h * (s ? 0.06 : 0.52) : y - h * 0.36}" width="${up ? w * 0.72 : w * q}" height="${up ? h * q : h * 0.72}" rx="1" fill="${s ? '#ffc400' : '#d8dbe0'}"/>`;
}).join(''); };

// ---- the view
const cv = $('#cv'), V = { x: 0, y: 0, k: 1 }; let cw = 390, ch = 600, g0 = null, tapT = 0, glide = 0; const pts = new Map();
const Z = () => V.k * cw / 390, toW = (x, y) => [(x - V.x) / Z(), (y - V.y) / Z()];
export function place() {
  const z = Z(), W = 390 * z, low = (R.on || sel ? 200 : 90) + (panelOpen() ? 250 : 0);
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
const pinHits = f => on.header.filter(f).map(p => ({ pin: p, xy: XY[p.id] })), legHits = f => legsAll().filter(f).map(x => ({ leg: x, xy: legXY(x.p, x.l) }));
const partAt = (x, y) => [...B.parts].reverse().find(p => { const [a, b, w, h] = boxOf(p); return x >= a && x <= a + w && y >= b && y <= b + h; });
const okLeg = (x, pin) => agree(x.p.type, x.l, portAt(pin));
/** A finger on a control: a button down and up, a switch thrown, a key, a DIP switch's lever, a knob pressed. */
export function press(p, down, i = 0) {
  const s = st(p), v = PARTS[p.type].press(s, down, i);
  if (v === s) return; B.state[p.id] = v; if (down) buzz(10); app.input(p.id, v); if (PARTS[p.type].stays) touch(); draw();
}
export function key(k, v) { if (!!B.state[k] === !!v) return; B.state[k] = v ? 1 : 0; if (v) buzz(10); app.input(k, v ? 1 : 0); keysUp(); deckOn(); }
/** A slider of a part's moved: what it senses, what it gives. Only the part is drawn again, and what says the value. */
export function dial(p, i, v) {
  const s = [...st(p)], d = PARTS[p.type].dial[i]; if (s[i] === v) return; s[i] = v; B.state[p.id] = s; app.input(p.id, s); touch();
  for (const el of $$(`[data-dial="${p.id}.${i}"]`)) { if (+el.value !== v) el.value = v; el.previousElementSibling.lastElementChild.textContent = d.say(v); }
  const g = $(`#gparts [data-part="${p.id}"]`); if (g) { g.innerHTML = partSvg(p, rowY(p.row), s)[1]; collect(); }
}
export function turn(p, d) { p.turn = (p.turn || 0) + d; buzz(6); app.turn(p.id, d); draw(); const mine = on.parts.includes(p) && $(`#fixed [data-part="${p.id}"]`); if (mine) mine.outerHTML = own(p); }
cv.addEventListener('pointerdown', e => {
  cancelAnimationFrame(glide); cv.setPointerCapture(e.pointerId); const [sx, sy] = at(e), [x, y] = toW(sx, sy); pts.set(e.pointerId, [sx, sy]);
  if (pts.size === 2 && !drag?.hold) { const [a, b] = [...pts.values()]; endDrag(true); g0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: V.k, w: toW((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; return; }
  const leg = (tip?.in(x, y) && tip) || near(legHits(() => true), x, y, 24), keys = Object.entries(KEYS).map(([key, o]) => ({ key, ...o })), board = leg === tip && tip ? null : near([...pinHits(() => true), ...keys], x, y, 18), pin = board?.pin && board, ob = board?.key, part = (!board && !leg && on.parts.find(p => p.at && Math.hypot(x - onto(p.at)[0], y - onto(p.at)[1]) < Math.max(14, (p.w || 40) * BS / 2))) || partAt(x, y);
  drag = { sx, sy, vx: V.x, vy: V.y, t: e.timeStamp, a: ob ? null : leg || pin || null, part, ob, hist: [] };
  if (R.on && !leg && part && !sel) {
    const k = PARTS[part.type]; if (k.steps && !k.panel) { drag.knob = part; drag.ky = sy; } else if (k.dial) { drag.dial = part; drag.from = st(part)[0]; } else if (k.press) { const i = k.at?.(x, y - rowY(part.row)) ?? 0; if (i >= 0) { drag.hold = part; drag.i = i; press(part, true, i); } }
  }
  if (ob && !KEYS[ob].lever) { drag.hold = ob; key(ob, 1); }
});
cv.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const [sx, sy] = at(e); pts.set(e.pointerId, [sx, sy]);
  if (g0 && pts.size >= 2) { const [a, b] = [...pts.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; V.k = Math.min(8, Math.max(0.6, g0.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / g0.d)); V.x = mx - g0.w[0] * Z(); V.y = my - g0.w[1] * Z(); moving(); place(); return; }
  if (!drag || drag.hold) return;
  if (drag.knob) { if (Math.abs(sy - drag.ky) > 14) { drag.on = true; turn(drag.knob, sy < drag.ky ? 1 : -1); drag.ky += sy < drag.ky ? -14 : 14; } return; }
  if (drag.dial) { const [{ min, max, step }] = PARTS[drag.dial.type].dial, v = drag.from + (sx - drag.sx) / 220 * (max - min); if (Math.abs(sx - drag.sx) > 6) drag.on = true; if (drag.on) dial(drag.dial, 0, Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step))); return; }
  if (!drag.on) { if (Math.hypot(sx - drag.sx, sy - drag.sy) < 8) return; drag.on = true;
    drag.ob = null; if (drag.a?.leg) { drag.leg = drag.a.leg; sel = null; draw(); } else if (drag.a?.pin && onBench(drag.a.pin.id)) { drag.pin = drag.a.pin; sel = null; draw(); } else if (drag.part && drag.part === sel) { drag.move = sel; drag.off = toW(drag.sx, drag.sy)[1] - rowY(sel.row); draw(); } }
  drag.at = [sx, sy];
  if (drag.leg || drag.pin) { wireTo(); autopan(); } else if (drag.move) moveTo(sx, sy);
  else { V.x = drag.vx + sx - drag.sx; V.y = drag.vy + sy - drag.sy; drag.hist.push([e.timeStamp, sx, sy]); if (drag.hist.length > 6) drag.hist.shift(); moving(); place(); }
});
let pan = 0;
function autopan() { if (!pan) pan = requestAnimationFrame(function go() { pan = 0; if (!drag?.at || !(drag.leg || drag.pin)) return; const y = drag.at[1], v = y < 90 ? 8 : y > ch - 110 ? -8 : 0; if (v) { const o = V.y; V.y += v; place(); if (V.y !== o) wireTo(); pan = requestAnimationFrame(go); } }); }
/** The breadboard's own rails: a leg let go on one is held at that level. */
function rail(x, px, py) { if (legDir(x.p.type, x.l) === 'in' || probes(x) || py < rowY(1) - 8 || py > rowY(ROWS) + 8) return null; const r = [[33, '=0'], [55, '=1'], [335, '=1'], [357, '=0']].find(([a]) => Math.abs(px - a) < 11); return r && { rail: r[1], xy: [r[0], py] }; }
const aim = h => h.rail || h.pin?.id || `#${h.leg.key}`, whose = x => title(x.p) + (Object.keys(PARTS[x.p.type].legs).length > 1 ? ` ${labelOf(x.p, x.l)}` : '');
function wireTo() {
  const [sx, sy] = drag.at, [x, y] = toW(sx, sy), from = drag.leg ? legXY(drag.leg.p, drag.leg.l) : XY[drag.pin.id], z = Z();
  const hit = drag.leg ? near([...pinHits(p => takes(drag.leg, p.id)), ...legHits(l => joins(drag.leg, l))], x, y, y < GY ? 34 : 20) || rail(drag.leg, x, y) : near(legHits(l => okLeg(l, drag.pin.id)), x, y, 34), id = hit && aim(hit);
  if (id !== drag.last) { drag.last = id; if (id) buzz(8); } drag.hit = hit;
  const e = hit?.xy || [x, y], line = `<path class="case" d="M${from}L${e}"/><path class="wire" d="M${from}L${e}" stroke="#fff"/>${hit ? `<circle class="snap" cx="${e[0]}" cy="${e[1]}" r="8"/>` : ''}`, port = hit?.pin && portAt(hit.pin.id);
  $('#gdrag').setAttribute('transform', `translate(${V.x} ${V.y}) scale(${z})`); $('#gdrag').innerHTML = line;
  const lp = $('#loupe'); if (lp.hasAttribute('hidden')) { lp.removeAttribute('hidden'); $('#luse').setAttribute('href', '#worldg'); }
  const m = 2.3 / Math.max(1, V.k * 0.8), cx = Math.min(cw - 74, Math.max(74, sx)), cy = sy > 210 ? sy - 118 : sy + 128, fx = e[0] * z + V.x, fy = e[1] * z + V.y;
  for (const s of ['#lcc', '#lbg', '#lring']) { $(s).setAttribute('cx', cx); $(s).setAttribute('cy', cy); }
  $('#lgo').setAttribute('transform', `translate(${cx + m * (V.x - fx)} ${cy + m * (V.y - fy)}) scale(${m * z})`); $('#ldrag').innerHTML = line;
  const txt = !hit ? (drag.pin ? 'Slide to a part' : 'Slide to a pin') : hit.rail ? RAIL[hit.rail] : hit.pin ? `${printed(hit.pin.id)}${port ? `  ${port}` : ''}` : whose(hit.leg), w = txt.length * 8.4 + 24, ty = cy > 108 && sy > 210 ? cy - 86 : cy + 82;
  $('#lt').textContent = txt; $('#lt').setAttribute('x', Math.min(cw - w / 2 - 4, Math.max(w / 2 + 4, cx))); $('#lt').setAttribute('y', ty + 5); $('#ltb').setAttribute('x', Math.min(cw - w - 4, Math.max(4, cx - w / 2))); $('#ltb').setAttribute('y', ty - 15); $('#ltb').setAttribute('width', w);
}
function moveTo(sx, sy) {
  const [x, y] = toW(sx, sy), p = drag.move, row = Math.round((y - drag.off - rowY(1)) / RP) + 1, side = PARTS[p.type].wide ? 'C' : x < 195 ? 'L' : 'R';
  if ((row !== p.row || side !== p.side) && fits(p.type, row, side, p.id)) { if (!drag.saved) { app.remember(); drag.saved = true; } p.row = row; p.side = side; buzz(5); draw(); }
}
function endDrag(cancel) {
  const d = drag; drag = null; $('#gdrag').innerHTML = $('#ldrag').innerHTML = ''; $('#loupe').setAttribute('hidden', ''); $('#luse').removeAttribute('href');
  if (d?.hold) { if (typeof d.hold === 'string') key(d.hold, 0); else press(d.hold, false, d.i); }
  if (!cancel && d?.hit) { if (d.leg) connect(d.leg, aim(d.hit)); else connect(d.hit.leg, d.pin.id); } else if (d?.leg || d?.pin || d?.move) { draw(); if (d.saved) touch(); }
  return d;
}
const up = e => {
  if (!pts.delete(e.pointerId)) return; if (g0) { if (!pts.size) g0 = null; return; }
  const d = endDrag(e.type === 'pointercancel'); if (!d || d.hold || e.type === 'pointercancel') return;
  if (d.knob) { if (!d.on) { press(d.knob, true); setTimeout(() => press(d.knob, false), 120); } return; }
  if (d.on) { if (!d.leg && !d.pin && !d.move && d.hist.length > 2) fling(d.hist); return; }
  if (d.ob) { key(d.ob, !B.state[d.ob]); touch(); return; }
  if (!d.a && on.parts.includes(d.part)) { if (PARTS[d.part.type].panel) openPanel(d.part, true); else app.toast(R.on ? on.parts.find(p => p === d.part).name : 'Press Run first'); return; }
  if (R.on && !sel && !d.a?.leg && PARTS[d.part?.type]?.panel) { openPanel(d.part, true); return; }
  if (d.a?.leg) { sel = d.a.leg.p; draw(); legSheet(d.a.leg); } else if (d.part) { sel = d.part === sel ? null : d.part; draw(); } else if (d.a?.pin) pinSheet(d.a.pin.id);
  else { if (sel) { sel = null; draw(); } if (e.timeStamp - tapT < 320) { const [x, y] = toW(d.sx, d.sy), k = V.k > 1.3 ? 1 : 2.2; ease(k, cw / 2 - x * k * cw / 390, ch / 2 - y * k * cw / 390); } tapT = e.timeStamp; }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = at(e), w = toW(sx, sy); if (e.ctrlKey) { V.k = Math.min(8, Math.max(0.6, V.k * Math.exp(-e.deltaY / 200))); V.x = sx - w[0] * Z(); V.y = sy - w[1] * Z(); } else { V.y -= e.deltaY; V.x -= e.deltaX; } moving(); place(); }, { passive: false });
const calmly = matchMedia('(prefers-reduced-motion: reduce)');
function fling(h) { const [t0, x0, y0] = h[0], [t1, x1, y1] = h[h.length - 1], dt = Math.max(8, t1 - t0); let vx = (x1 - x0) / dt, vy = (y1 - y0) / dt, last = performance.now(); if (calmly.matches || Math.hypot(vx, vy) < 0.25) return; glide = requestAnimationFrame(function go(t) { const d = Math.min(40, Math.max(1, t - last)); last = t; const o = [V.x, V.y]; V.x += vx * d; V.y += vy * d; vx *= 0.996 ** d; vy *= 0.996 ** d; moving(); place(); if (Math.hypot(vx, vy) > 0.03 && (V.x !== o[0] || V.y !== o[1])) glide = requestAnimationFrame(go); }); }
function ease(k, x, y) { const a = { ...V }, t0 = performance.now(), ms = calmly.matches ? 1 : 220; glide = requestAnimationFrame(function go(t) { const q = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - q) ** 3; V.k = a.k + (k - a.k) * e; V.x = a.x + (x - a.x) * e; V.y = a.y + (y - a.y) * e; moving(); place(); if (q < 1) glide = requestAnimationFrame(go); }); }

// ---- wiring
const changed = () => { touch(); draw(); app.rewire(); };
const RAIL = { '=0': 'Ground, always 0', '=1': '3.3 V, always 1' };
/** A leg joined to a pin, to a rail, or to another part's leg ('#id.leg'). */
export function connect(x, pin) {
  if (pin[0] === '#') { join(x, legAt(pin.slice(1))); return; }
  if (pin[0] !== '=' && !okLeg(x, pin)) return; app.remember();
  if (pin[0] === '=') { cut(x.key); B.links[x.key] = pin; buzz(15); app.toast(`${whose(x)}: ${RAIL[pin]}`); changed(); return; }
  const old = sigOf(x.p, x.l); if (legDir(x.p.type, x.l) !== 'in') cut(x.key); B.links[x.key] = pin; let msg = '';
  if (!portAt(pin)) { const free = old && !Object.entries(B.links).some(([k, v]) => k !== x.key && v === B.pins[old]) ? old : freeBits(x.p.type, x.l)[0]; if (free) { B.pins[free] = pin; msg = `${free} is now on ${where(pin)}`; } else msg = `${printed(pin)} has no signal in the code yet`; }
  else msg = legDir(x.p.type, x.l) === 'in' ? `${title(x.p)} drives ${portAt(pin)}` : `${title(x.p)} shows ${portAt(pin)}`;
  buzz(15); app.toast(msg); changed();
}
/** A leg on a signal: one that is on something of the board's own moves to a free pin of a header first. */
export function link(x, n) {
  const at = B.pins[n]; if (probes(x) || onBench(at)) { connect(x, at); return; }
  const to = on.free.find(p => !portAt(p) && !users(p).length); if (!to) { app.toast('No pin of the headers is free'); return; }
  app.remember(); cut(x.key); B.pins[n] = to; B.links[x.key] = to; buzz(15); app.toast(`${n} left the board’s ${on.onboard[at]?.name || where(at)} for ${where(to)}`); changed();
}
function join(a, b) {
  if (!b || !joins(a, b)) return; const ends = [endOf(a.key) ?? `#${a.key}`, endOf(b.key) ?? `#${b.key}`]; if (ends[0] === ends[1]) { app.toast('They are joined already'); return; } app.remember();
  // (a probe's wire is its own; else the leg that has none yet gets it; else the one that listens moves: also when what it listens to is another's to drive)
  const gives = o => legDir(o.p.type, o.l) === 'in', driven = o => { const e = endOf(o.key) ?? `#${o.key}`; return bitDir(portAt(e)) === 'out' || e[0] === '=' || legsAll().some(z => gives(z) && (endOf(z.key) ?? `#${z.key}`) === e); }, [d, o] = gives(a) ? [a, b] : [b, a];
  const [x, y] = probes(a) ? [a, b] : probes(b) ? [b, a] : gives(d) && driven(o) ? [o, d] : !B.links[d.key] ? [d, o] : [o, d]; if (B.links[x.key]) cut(x.key); B.links[x.key] = `#${y.key}`;
  buzz(15); app.toast(`${whose(a)} joined to ${whose(b)}`); changed();
}
/** The signals that fit all a part's legs: { map: { leg: bit }, names } or null (parts/fit.js). */
export const busFor = p => fit(p.type, B.ports.filter(q => q.name !== clock()), q => bitsOf(q).every(b => onBench(B.pins[b])));
export function wireBus(p) { const b = busFor(p); if (!b) return; app.remember(); let n = 0; for (const [l, bit] of Object.entries(b.map)) if (B.pins[bit] && onBench(B.pins[bit])) { B.links[`${p.id}.${l}`] = B.pins[bit]; n++; } buzz(15); app.toast(`${n} wires connected to ${b.names.join(', ')}`); changed(); }
export function addPart(type) {
  let spot = null; for (let r = 2; r <= ROWS && !spot; r++) for (const s of PARTS[type].wide ? ['C'] : ['L', 'R']) if (!spot && fits(type, r, s)) spot = [r, s];
  if (!spot) { app.toast('The breadboard is full'); return; }
  app.remember(); const legs = Object.keys(PARTS[type].legs), p = { id: Math.max(0, ...B.parts.map(q => q.id)) + 1, type, row: spot[0], side: spot[1] };
  Object.assign(p, PARTS[type].fresh?.(B.parts.filter(q => q.type === type).length));
  B.parts.push(p); sel = p; app.closeSheet(); show(p); changed();
  if (legs.length === 1 || legDir(type, legs[0]) === 'any') legSheet({ p, l: legs[0], key: `${p.id}.${legs[0]}` }); else { const b = busFor(p); if (b && Object.keys(b.map).length >= Math.min(2, legs.length)) wireBus(p); else app.toast('Placed. Drag from a red ring to wire a leg'); }
}
export function moveSignal(n, pin) {
  const other = portAt(pin), was = B.pins[n]; if (other === n) return; app.remember(); B.pins[n] = pin; if (other) { if (was) B.pins[other] = was; else delete B.pins[other]; }
  for (const k of Object.keys(B.links)) if (B.links[k] === was) B.links[k] = pin; else if (B.links[k] === pin && other) { if (was) B.links[k] = was; else delete B.links[k]; }
  buzz(12); app.toast(other ? `${n} and ${other} swapped pins` : `${n} is now on ${where(pin)}`); changed();
}

/** The project on another board: its signals on that one's pins by their names, its wires after them. */
export function toBoard(id) {
  const { hz } = board(), all = Object.entries(B.links), by = all.filter(([, v]) => !/^[#=]/.test(v)).map(([k, pin]) => [k, portAt(pin)]); delete B.given; if (id === FIRST) delete B.board; else B.board = id; B.pins = assign(B.ports, {}, boardOf(id), new Set(by.map(([, n]) => n).filter(n => n && n !== clock()))); B.links = Object.fromEntries(all.filter(([, v]) => /^[#=]/.test(v)));
  // (a clock's rate said in the code, as the examples do, follows the board)
  const said = `${hz}`.replace(/\B(?=(\d{3})+$)/g, '_'), now = `${boardOf(id).hz}`.replace(/\B(?=(\d{3})+$)/g, '_'); for (const f of B.files) f.text = f.text.replace(new RegExp(`(\\b(?:HZ|CLK_HZ|CLK_FREQ)\\s*=\\s*)(${said}|${hz})\\b`, 'g'), `$1${now}`).replace(`// ${hz / 1e6} MHz`, `// ${boardOf(id).mhz} MHz`);
  for (const [k, n] of by) if (n && (onBench(B.pins[n]) || probes(legsAll().find(x => x.key === k)))) B.links[k] = B.pins[n];
}

// ---- the sheets
/** What a wire goes to, in words. */
const goes = v => (v[0] === '=' ? RAIL[v] : v[0] === '#' ? (legAt(v.slice(1)) ? whose(legAt(v.slice(1))) : 'nothing') : portAt(v) || where(v));
let leg = null; export const curLeg = () => leg;
const users = pin => (pin ? legsAll().filter(x => pinOf(x.key) === pin).map(x => title(x.p)) : []), row = (n, act, on) => { const by = users(B.pins[n]); return `<button class="li" data-act="${act}" data-v="${esc(n)}"><span><code>${esc(n)}</code><small>${by.length ? `now on ${esc([...new Set(by)].join(', '))}` : 'free'}</small></span><em class="use">${on ? 'Connected' : printed(B.pins[n])}</em></button>`; };
const volt = o => PARTS[o.p.type].volts?.includes(o.l), list = (h, l) => (l.length ? `<h3>${h}</h3>${l.slice(0, 80).map(o => `<button class="li" data-act="join" data-v="${esc(o.key)}"><span>${esc(whose(o))}</span>${sigOf(o.p, o.l) ? `<em class="use">${esc(sigOf(o.p, o.l))}</em>` : ''}</button>`).join('')}` : '');
export function legSheet(x) {
  if (probes(x)) { probeSheet(x); return; }
  const out = legDir(x.p.type, x.l) === 'out', cur = sigOf(x.p, x.l), free = freeBits(x.p.type, x.l), all = allBits().filter(b => agree(x.p.type, x.l, b.b) && onBench(B.pins[b.b])).map(b => b.b), rest = all.filter(n => !free.includes(n)), mine = allBits().map(q => q.b).filter(n => n !== clock() && B.pins[n] && !onBench(B.pins[n]) && agree(x.p.type, x.l, n)), many = Object.keys(PARTS[x.p.type].legs).length > 1, name = esc(lower(title(x.p))) + (many ? `, leg ${labelOf(x.p, x.l)}` : ''), root = legsAll().find(o => B.links[o.key] === `#${x.key}`), at = B.links[x.key] || (root && `#${root.key}`), say = o => legDir(o.p.type, o.l), others = legsAll().filter(o => o.p !== x.p && say(o) !== 'any' && joins(x, o)).sort((a, b) => (say(b) === 'in') - (say(a) === 'in'));
  const kin = volt(x) ? others.filter(volt) : [];
  app.sheet(`<h2>${legDir(x.p.type, x.l) === 'io' ? 'What is joined to' : out ? 'What should drive' : 'What should'} the ${name}${out ? '?' : legDir(x.p.type, x.l) === 'io' ? '?' : ' control?'}</h2><p>You can also drag from its leg to a pin${others.length ? ', or to another part’s leg' : ''}.</p>
   ${at ? `<button class="big" data-act="unlink">Disconnect from ${esc(goes(at))}</button>` : free[0] ? `<button class="big" data-act="link" data-v="${esc(free[0])}">Connect to ${esc(free[0])}</button>` : ''}
   ${list('Voltages', kin)}${free.length > (cur ? 0 : 1) ? `<h3>Free signals</h3>${free.slice(cur ? 0 : 1).map(n => row(n, 'link')).join('')}` : ''}${rest.length ? `<h3>Share a signal</h3>${rest.map(n => row(n, 'link', n === cur)).join('')}` : ''}${mine.length && on.free.length ? `<h3>On the board itself, moved to a pin here</h3>${mine.map(n => `<button class="li" data-act="link" data-v="${esc(n)}"><span><code>${esc(n)}</code><small>now on its ${esc(on.onboard[B.pins[n]]?.name || printed(B.pins[n]))}</small></span></button>`).join('')}` : ''}${PARTS[x.p.type].circuit && legDir(x.p.type, x.l) !== 'in' ? '<h3>Hold it at a level</h3><div class="two"><button data-act="tie" data-v="=1">3.3 V, 1</button><button data-act="tie" data-v="=0">Ground, 0</button></div>' : ''}${list('Another part', others.filter(o => !kin.includes(o)))}${all.length || others.length || mine.length ? '' : `<p>The code has no ${out ? 'output' : 'input'} for it yet.</p><button class="big" data-act="newport" data-v="${out ? 'output' : 'input'}">Add an ${out ? 'output' : 'input'} to the code</button>`}`);
  leg = x;
}
/** Where a probe goes: on any signal, the board's own too. */
function probeSheet(x) {
  const cur = sigOf(x.p, x.l), l = allBits().map(q => q.b).filter(b => b !== clock() && B.pins[b]), others = legsAll().filter(o => o.p !== x.p && legDir(o.p.type, o.l) === 'in');
  app.sheet(`<h2>What should ${Object.keys(PARTS[x.p.type].legs).length > 1 ? x.l : `the ${esc(lower(title(x.p)))}`} show?</h2><p>A probe only listens. You can also drag it to a pin.</p>${B.links[x.key] ? `<button class="big" data-act="unlink">Take it off ${esc(goes(B.links[x.key]))}</button>` : ''}${list('Voltages', others.filter(volt))}${l.map(n => { const o = on.onboard[B.pins[n]], by = users(B.pins[n]); return `<button class="li" data-act="link" data-v="${esc(n)}"><span><code>${esc(n)}</code><small>${esc(o ? o.name : [...new Set(by)].join(', ') || 'nothing wired')}</small></span><em class="use">${n === cur ? 'Connected' : printed(B.pins[n])}</em></button>`; }).join('') || '<p>The code has no signals yet.</p>'}${list('Another part', others.filter(o => !volt(o)))}`);
  leg = x;
}
export function pinSheet(id) {
  const l = on.header, p = l.find(h => h.id === id), i = l.indexOf(p), n = portAt(id), by = [...new Set(users(id))], b = on.onboard[id], nb = d => (l[i + d]?.h === p.h ? l[i + d] : null);
  app.sheet(`<div class="step3">${[-1, 0, 1].map(d => (d ? (nb(d) ? `<button data-act="pin" data-v="${nb(d).id}">${d < 0 ? '‹ ' : ''}${nb(d).g}${d > 0 ? ' ›' : ''}</button>` : '<i></i>') : `<div>${p.g}<small>${p.h}, pin ${p.n}</small></div>`)).join('')}</div>
   ${p.power ? `<p>${p.g === 'GND' ? 'Ground. Parts are connected to it for you.' : 'Power. Parts are connected to it for you.'}</p>` : b ? `<p>This pin also lights the board's own ${b.name}${n ? `, and carries <code>${esc(n)}</code>` : ''}. The bench leaves it alone.</p>` : `<p>${n ? `Carries <code>${esc(n)}</code>${by.length ? `, wired to ${esc(by.join(', '))}` : ', wired to nothing yet'}.` : 'Free.'}</p><h3>Put a signal here</h3><div class="chips">${allBits().filter(q => q.b !== clock()).map(q => `<button class="chip ${q.b === n ? 'on' : ''}" data-act="assign" data-v="${esc(q.b)}" data-p="${id}"><code>${esc(q.b)}</code></button>`).join('') || 'The code has no ports yet.'}</div>`}`);
}
export function pickPin(n) {
  const dir = bitDir(n), own = Object.entries(on.onboard).filter(([, o]) => o.dir === (dir === 'inout' ? 'out' : dir)), cell = (id, g, small, ok) => `<button data-act="setpin" data-n="${esc(n)}" data-v="${id}" ${ok ? '' : 'disabled'} class="${portAt(id) === n ? 'on' : ''}">${g}<small>${esc(portAt(id) || small)}</small></button>`;
  app.sheet(`<h2>Pin for <code>${esc(n)}</code></h2><p>Its wires move with it. A used pin swaps.</p>${on.headers.map(h => `<h3>${h.name}${h.edge ? `, ${h.edge} edge` : ''}</h3><div class="pins">${on.header.filter(p => p.h === h.name).map(p => cell(p.id, p.g, onBench(p.id) ? 'free' : on.onboard[p.id]?.name || 'power', onBench(p.id))).join('')}</div>`).join('')}<h3>On the board itself</h3>${own.map(([id, o]) => `<button class="li" data-act="setpin" data-n="${esc(n)}" data-v="${id}"><span><b>${o.name}</b><small>${esc(portAt(id) || 'free')}</small></span><em class="use">${portAt(id) === n ? 'Connected' : printed(id)}</em></button>`).join('')}`);
}
export function pinlist() {
  const line = ({ b }) => { const pin = B.pins[b], by = [...new Set(users(pin))], o = on.onboard[pin]; return `<button class="li" data-act="pick" data-v="${esc(b)}"><span><code>${esc(b)}</code><small>${o ? o.name : by.length ? esc(by.join(', ')) : 'nothing wired'}</small></span><em class="use ${pin ? '' : 'bad'}">${printed(pin)}</em></button>`; }, l = allBits();
  $('#pinlist').innerHTML = l.length ? `<h3>On the bench, tap to change</h3>${l.filter(x => !on.onboard[B.pins[x.b]]).map(line).join('')}<h3>On the board itself</h3>${l.filter(x => on.onboard[B.pins[x.b]]).map(line).join('')}` : '<h3>No signals yet</h3><p class="dim">The ports of your module show up here.</p>';
}

// ---- the bars under the bench
export function selbar() {
  const b = $('#selbar'); b.hidden = !sel; $('#add').hidden = !!sel; if (!sel) return;
  const legs = Object.keys(PARTS[sel.type].legs), to = l => B.links[`${sel.id}.${l}`] || Object.keys(B.links).filter(k => B.links[k] === `#${sel.id}.${l}`).map(k => `#${k}`)[0], n = legs.filter(to), bus = busFor(sel), first = n.length && sigOf(sel, n[0]), { low: opt, colors, panel } = PARTS[sel.type];
  const see = panel && n.length ? '<button class="pri" data-act="scopen">Open screen</button>' : '';
  b.innerHTML = `<div class="hd"><b>${esc(title(sel))}</b><span>${PARTS[sel.type].hint ? `${esc(PARTS[sel.type].hint)}. ` : ''}${n.length ? esc(legs.length > 1 ? `${n.length} of ${legs.length} legs wired` : goes(to(n[0]))) : PARTS[sel.type].hint ? 'Not wired yet' : 'not wired yet'}. Drag to move.</span></div>${colors ? `<div class="sw">${Object.keys(COL).map(c => `<button data-act="color" data-v="${c}" class="${c === sel.color ? 'on' : ''}" style="--c:${COL[c][0]}" aria-label="${c}"></button>`).join('')}</div>` : ''}${opt ? `<div class="two">${opt.map((t, i) => `<button data-act="low" data-v="${i}" class="${!!sel.low === !!i ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}${PARTS[sel.type].dial ? `<div class="dials">${dialsOf(sel)}</div>` : ''}<div class="btns">${see}${legs.length > 1 ? (bus ? '<button class="pri" data-act="bus">Wire it all</button>' : '') : `<button class="pri" data-act="wiresel">${n.length ? 'Rewire' : 'Wire it'}</button>`}${first ? '<button data-act="seecode">See in code</button>' : ''}<button class="del" data-act="delpart">Remove</button></div>`;
}
const held = (l = on.buttons) => l.filter(o => portAt(o.pin));   // (the board's buttons the design reads)
const deckKeys = () => [...held().map(o => [o.key, o.label, portAt(o.pin)]), ...B.parts.flatMap(keysOf), ...on.parts.filter(p => Object.values(p.links).some(portAt)).flatMap(p => (PARTS[p.type].panel && !PARTS[p.type].deck ? [[`m${p.id}`, 'Screen', p.name]] : keysOf(p))), ...held(on.switches).map(o => [o.key, o.label, portAt(o.pin)])];
const keysOf = p => (PARTS[p.type].deck?.(p, l => (p.links ? portAt(p.links[l]) : sigOf(p, l))) || []).map(([k, a, b]) => [`${k}${p.id}`, a, b]);
const alike = p => { const l = B.parts.filter(q => q.type === p.type); return l.length > 1 ? ` ${l.indexOf(p) + 1}` : ''; };
const dialsOf = p => (PARTS[p.type].dial || []).map((d, i, all) => { const v = st(p)[i], name = (all.length > 1 ? d.name : title(p)) + alike(p); return `<label class="dial"><span>${esc(name)}<b>${esc(d.say(v))}</b></span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}" data-dial="${p.id}.${i}" aria-label="${esc(`${name}, ${d.name}`)}"></label>`; }).join('');
addEventListener('input', e => { const [id, i] = e.target.dataset?.dial?.split('.') || [], p = id && partOf(id); if (p) dial(p, +i, +e.target.value); });
export function deck() {
  const d = $('#deck'), ks = deckKeys().filter(([k]) => k[0] !== 'm' || !panelOpen()), turns = B.parts.filter(p => PARTS[p.type].dial), serial = R.on && (portAt(on.tx?.pin) || portAt(on.rx?.pin)), sig = ks.join() + serial + turns.map(p => p.id + p.type); d.hidden = !R.on || !!sel || S.view !== 'bench' || !(ks.length || serial || turns.length);
  if (d.dataset.sig !== sig) { d.dataset.sig = sig; d.innerHTML = ks.map(([k, a, b]) => `<button data-hold="${k}">${a}<small>${esc(b)}</small></button>`).join('') + turns.map(dialsOf).join('') + (serial ? '<button data-act="serial">Serial<small>terminal</small></button>' : ''); } deckOn();
}
export const deckOn = () => { for (const el of $$('[data-hold]')) { const k = el.dataset.hold; el.classList.toggle('on', !!B.state[/^p/.test(k) ? k.slice(1) : k]); } };
export function hold(k, v) { const p = /^[p+m-]/.test(k) && partOf(k.slice(1)); if (!p) { if (!KEYS[k]?.lever) key(k, v); else if (v) { key(k, !B.state[k]); touch(); } } else if (k[0] === 'm') { if (v) openPanel(p, true); } else if (k[0] === 'p') press(p, v); else if (v) turn(p, k[0] === '+' ? 1 : -1); }

/** The strip over the keys while a design runs: the board's LEDs and the bench's lights, the board's buttons at hand. */
export function peek() {
  const k = $('#peek'); k.hidden = !R.on; if (!R.on) return; const mini = Object.keys(PARTS).filter(t => PARTS[t].mini).map(t => { const p = B.parts.find(q => q.type === t); return p ? PARTS[t].mini(p) : ''; });
  k.innerHTML = `<div class="dots">${held(on.leds).map(o => `<i class="sq" data-lv="${o.key}" style="--c:${o.color}"></i>`).join('')}</div><div class="dots">${B.parts.map(p => PARTS[p.type].dot?.(p, l => sigOf(p, l)) || '').join('')}</div>${mini.join('')}<div class="gap"></div>${held().slice(0, 4).map(o => `<button data-hold="${o.key}">${o.label}</button>`).join('')}`; collect();
}
export const legOn = (id, l) => { const r = cv.getBoundingClientRect(), [x, y] = legXY(legAt(`${id}.${l}`).p, l); return [r.left + V.x + x * Z(), r.top + V.y + y * Z()]; }, select = id => { sel = legsAll().find(x => String(x.p.id) === String(id))?.p || null; draw(); };
export const pinAt = id => { const r = cv.getBoundingClientRect(), [x, y] = XY[id] || KEYS[id].xy; return [r.left + V.x + x * Z(), r.top + V.y + y * Z()]; };
