// The parts as they look on the breadboard, and how a running frame lights them.
import { COL, R, B, sigOf, $$ } from './state.js';
import { KEYS, PARTS } from '../engine/board.js';
export const RP = 22;
// (a gradient's currentColor is its own, not that of what it fills: each light has one)
export const glow = (id, x, y, r, c = '#fff', more = '') => `<radialGradient id="gl${id}" style="color:${c}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="currentColor" stop-opacity=".75"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient><circle class="led-g" ${more} cx="${x}" cy="${y}" r="${r}" fill="url(#gl${id})"/>`;
const tint = (id, c) => { const g = document.getElementById(`gl${id}`); if (g) g.style.color = c; };
export const segPoly = (x, y, w, h, t = 7) => { const m = y + h / 2, q = t / 2, e = h / 2 - 2 * t + 1; return { a: `M${x + 3} ${y}h${w - 6}l-${t - 1} ${t}h${2 * t - 2 - w + 6}z`, d: `M${x + 3} ${y + h}h${w - 6}l-${t - 1} -${t}h${2 * t - 2 - w + 6}z`, g: `M${x + t - 2} ${m}l4 -${q}h${w - 2 * t - 4}l4 ${q}l-4 ${q}h-${w - 2 * t - 4}z`,
  f: `M${x} ${y + 3}l${t} ${t - 1}v${e}l-${t - 2} 4z`, b: `M${x + w} ${y + 3}l-${t} ${t - 1}v${e}l${t - 2} 4z`, e: `M${x} ${y + h - 3}l${t} -${t - 1}v-${e}l-${t - 2} -4z`, c: `M${x + w} ${y + h - 3}l-${t} -${t - 1}v-${e}l${t - 2} -4z` }; };
const digit = (x, y, w, h, key, t = 7) => { const P = segPoly(x, y, w, h, t); return Object.keys(P).map(l => `<path class="off" d="${P[l]}"/><path class="lit" data-lv="${key(l)}" d="${P[l]}"/>`).join('') + `<circle class="off" cx="${x + w + t}" cy="${y + h - t / 2}" r="${t / 2 + 0.5}"/><circle class="lit" data-lv="${key('dp')}" cx="${x + w + t}" cy="${y + h - t / 2}" r="${t / 2 + 0.5}"/>`; };
/** The oscilloscope's probes, on the bench and on its screen. */
export const PROBE = { CH1: '#ffd23f', CH2: '#5cdcff' };
const resistor = (x1, x2, y) => { const m = (x1 + x2) / 2; return `<path d="M${x1} ${y}H${x2}" stroke="#b9b9b9" stroke-width="2.4"/><rect x="${m - 12}" y="${y - 5}" width="24" height="10" rx="4.5" fill="#d9b98a"/><path d="M${m - 6} ${y - 5}v10M${m} ${y - 5}v10M${m + 6} ${y - 5}v10" stroke="#8a4b20" stroke-width="2.4" stroke-linecap="butt"/>`; };
const screen = (id, x, y, w, h, W, H, how = 'pixelated') => `<foreignObject x="${x}" y="${y}" width="${w}" height="${h}"><canvas xmlns="http://www.w3.org/1999/xhtml" data-cv="${id}" width="${W}" height="${H}" style="width:100%;height:100%;display:block;image-rendering:${how}"></canvas></foreignObject>`;
export const keyBox = (y, i) => [118 + (i % 4) * 39.5, y + (i >> 2) * 46, 35, 40];

/** A part at row y: [what lies under the wires (its resistor, its supply), the part]. st: how its controls stand. */
export function partSvg(p, y, st) {
  const L = p.side === 'L', x = L ? 127 : 263, dir = L ? 1 : -1, rail = L ? 33 : 357, vcc = L ? 55 : 335, cx = L ? 83 : 307, h = (PARTS[p.type].rows - 1) * RP, lv = l => `${p.id}.${l}`;
  const gnd = yy => `<path d="M${cx} ${yy}H${rail}" stroke="#222" stroke-width="3"/>`, pwr = yy => `<path d="M${cx} ${yy}H${vcc}" stroke="#d9251d" stroke-width="3"/>`, body = (c, r = 6) => `<rect x="112" y="${y - 13}" width="166" height="${h + 26}" rx="${r}" fill="${c}"/>`;
  switch (p.type) {
    case 'led': { const [on, off] = COL[p.color], bx = x + 24 * dir, by = y + 11;
      return [p.low ? pwr(y + 22) : resistor(cx, rail, y + 22), `<g data-lv="${lv('A')}" ><path d="M${x} ${y}L${bx} ${by - 4}M${x} ${y + 22}L${bx} ${by + 4}" stroke="#aeb2b6" stroke-width="2.4"/>${glow(p.id, bx, by, 40, on)}<circle cx="${bx}" cy="${by}" r="13.5" fill="${off}" stroke="#0005" stroke-width="1.5"/><circle class="lit" cx="${bx}" cy="${by}" r="13.5" fill="${on}" style="fill:${on}"/><path d="M${bx - 7} ${by - 5}a9 9 0 017 -4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/></g>`]; }
    case 'rgb': { const bx = x + 26 * dir, by = y + 33;
      return [p.low ? pwr(y + 66) : resistor(cx, rail, y + 66), `<g data-rgb="${p.id}">${[0, 1, 2, 3].map(i => `<path d="M${x} ${y + i * RP}L${bx} ${by - 6 + i * 4}" stroke="#aeb2b6" stroke-width="2.2"/>`).join('')}${glow(p.id, bx, by, 48)}<circle cx="${bx}" cy="${by}" r="17" fill="#c9ced3" stroke="#0005" stroke-width="1.5"/><circle class="mix" cx="${bx}" cy="${by}" r="16" fill="#fff" opacity="0"/><path d="M${bx - 9} ${by - 6}a11 11 0 018 -5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.6"/></g>`]; }
    case 'bar': return [`<path d="M307 ${y}V${y + 154}" stroke="#222" stroke-width="3"/>${p.low ? pwr(y + 154) : resistor(307, 357, y + 154)}`, `<rect x="140" y="${y - 12}" width="110" height="${h + 24}" rx="5" fill="#1c1c1e"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect class="off" x="152" y="${y - 7 + i * RP}" width="86" height="14" rx="2"/><rect class="lit" data-lv="${lv(i)}" x="152" y="${y - 7 + i * RP}" width="86" height="14" rx="2"/>`).join('')}`];
    case 'strip': return [gnd(y + 22), `<rect x="112" y="${y - 11}" width="166" height="44" rx="5" fill="#f4f4f1" stroke="#c9c9c2"/><g data-strip="${p.id}">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `${glow(`${p.id}_${i}`, 125 + i * 20, y + 11, 20)}<rect x="${117 + i * 20}" y="${y + 3}" width="16" height="16" rx="2" fill="#e4e4de" stroke="#b5b5ad"/><circle class="dot" cx="${125 + i * 20}" cy="${y + 11}" r="6.5" fill="#d3d3cc"/>`).join('')}</g>`];
    case 'matrix': return ['', `${body('#17181a')}${Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, a = `cx="${125 + c * 20}" cy="${y + r * RP}" r="8"`; return `<circle class="off" ${a}/><circle class="lit" data-lv="${lv(`${r}.${c}`)}" data-x="8" ${a}/>`; }).join('')}`];
    case 'button': { const bx = x + 14 * dir, by = y + 22;
      return [p.low ? gnd(y) : pwr(y), `<rect x="${bx - 24}" y="${by - 24}" width="48" height="48" rx="5" fill="#c9ccd0" stroke="#7d8287"/><circle cx="${bx}" cy="${by}" r="${st ? 14 : 16}" fill="${st ? '#1b63b3' : '#2b2f33'}"/>`]; }
    case 'switch': { const bx = x + 14 * dir, by = y + 22;
      return [pwr(y) + gnd(y + 44), `<rect x="${bx - 17}" y="${by - 32}" width="34" height="64" rx="5" fill="#c9ccd0" stroke="#7d8287"/><rect x="${bx - 9}" y="${by - 23}" width="18" height="46" rx="3" fill="#3a3f44"/><rect x="${bx - 9}" y="${st ? by - 23 : by}" width="18" height="23" rx="3" fill="${st ? '#ffc400' : '#f4f4f4'}"/>`]; }
    case 'dip': return [`<path d="M307 ${y}V${y + 154}" stroke="#d9251d" stroke-width="3"/>${pwr(y)}`, `${body('#b3261e')}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const on = st >> i & 1, yy = y + i * RP; return `<text x="128" y="${yy + 5}" font-size="13" text-anchor="middle" fill="#fff">${i}</text><rect x="146" y="${yy - 8}" width="108" height="16" rx="3" fill="#4a0f0b"/><rect x="${on ? 200 : 146}" y="${yy - 8}" width="54" height="16" rx="3" fill="${on ? '#ffc400' : '#f4f4f4'}"/>`; }).join('')}`];
    case 'keypad': return ['', `${body('#22262a', 10)}${KEYS.map((k, i) => { const [a, b, w, hh] = keyBox(y - 4, i), on = st >> i & 1; return `<rect x="${a}" y="${b}" width="${w}" height="${hh}" rx="6" fill="${on ? '#ffc400' : i % 4 === 3 || i > 11 && i !== 13 ? '#c23b32' : '#3f7fd0'}"/><text x="${a + w / 2}" y="${b + 27}" font-size="20" text-anchor="middle" fill="${on ? '#0f151b' : '#fff'}">${k}</text>`; }).join('')}`];
    case 'encoder': { const bx = x + 20 * dir, by = y + 33, a = ((p.turn || 0) * 18 - 90) * Math.PI / 180;
      return [gnd(y + 66), `<rect x="${bx - 30}" y="${by - 36}" width="60" height="72" rx="6" fill="#2f6f4a"/><circle cx="${bx}" cy="${by}" r="27" fill="${st ? '#1b63b3' : '#202428'}" stroke="#7d8287" stroke-width="2.5"/><path d="M${bx + Math.cos(a) * 11} ${by + Math.sin(a) * 11}L${bx + Math.cos(a) * 23} ${by + Math.sin(a) * 23}" stroke="#fff" stroke-width="4"/>`]; }
    case 'seg7': return [p.low ? `<path d="M313 ${y + 88}H335" stroke="#d9251d" stroke-width="3"/>` : resistor(307, 357, y + 88), `<rect x="117" y="${y - 14}" width="156" height="${h + 28}" rx="6" fill="#1c1716"/>${digit(170, y - 2, 50, 92, lv)}`];
    case 'seg4': return ['', `${body('#1c1716')}${[0, 1, 2, 3].map(i => `<g data-x="4">${digit(121 + i * 40, y + 38, 24, 76, l => lv(`D${i + 1}.${l}`), 5)}</g>`).join('')}`];
    case 'lcd': return [gnd(y + 110) + pwr(y), `${body('#1d6b3c', 4)}<rect x="118" y="${y + 14}" width="154" height="68" rx="4" fill="#111"/><rect x="123" y="${y + 21}" width="144" height="54" rx="2" fill="#9fc23a" class="lcdbg" data-lcd="${p.id}"/><g data-lcdt="${p.id}" class="mono"></g>`];
    case 'oled': return [gnd(y) + pwr(y + 22), `${body('#123a6b', 5)}<rect x="116" y="${y + 6}" width="158" height="92" rx="3" fill="#050607"/>${screen(p.id, 119, y + 12, 152, 76, 128, 64)}`];
    case 'vga': return [`<path d="M182 ${y + h - 6}h26l5 18h-36z" fill="#2a2e32"/>`, `<rect x="110" y="${y - 14}" width="170" height="${h - 6}" rx="7" fill="#202428"/><rect x="117" y="${y - 7}" width="156" height="117" fill="#000"/><text x="195" y="${y + 56}" font-size="13" text-anchor="middle" fill="#6d747b" data-nosig="${p.id}">No signal</text>${screen(p.id, 117, y - 7, 156, 117, 640, 480)}`];
    case 'scope': return ['', `${body('#dfe2dc', 9)}<rect x="119" y="${y - 5}" width="152" height="102" rx="5" fill="#20272e"/>${screen(p.id, 123, y - 1, 144, 94, 288, 188, 'auto')}${[143, 169, 195, 221, 247].map((x, i) => (i === 2 ? `<rect x="181" y="${y + 107}" width="28" height="18" rx="4" fill="#2f6fc0"/>` : `<circle cx="${x}" cy="${y + 116}" r="9.5" fill="#3a434b"/><path d="M${x} ${y + 116}v-7" stroke="#fff" stroke-width="2.4"/>`)).join('')}${[['CH1', 142], ['CH2', 248]].map(([n, x]) => `<circle cx="${x}" cy="${y + 149}" r="12" fill="#b9bfc4" stroke="${PROBE[n]}" stroke-width="4"/><circle cx="${x}" cy="${y + 149}" r="4" fill="#3a434b"/>`).join('')}${[[1, 166], [2, 224]].map(([n, x]) => `<text x="${x}" y="${y + 154}" font-size="14" text-anchor="middle" fill="#3a434b">${n}</text>`).join('')}`];
    case 'buzzer': { const bx = x + 18 * dir, by = y + 22;
      return [gnd(y + 44), `<circle cx="${bx}" cy="${by}" r="25" fill="#17191b"/><circle cx="${bx}" cy="${by}" r="6" fill="#000" stroke="#555"/><path class="arc" data-arc="${p.id}" d="M${bx + 30 * dir} ${by - 12}q${9 * dir} 12 0 24M${bx + 38 * dir} ${by - 19}q${14 * dir} 19 0 38" fill="none" stroke="#1b63b3" stroke-width="4"/>`]; }
    case 'servo': { const bx = x + 22 * dir, by = y + 33;
      return [pwr(y) + gnd(y + 44), `<rect x="${bx - 27}" y="${by - 38}" width="54" height="76" rx="5" fill="#2563b0"/><circle cx="${bx}" cy="${by - 10}" r="17" fill="#1d4f8d"/><g data-servo="${p.id}" transform="rotate(${p.angle ?? 0} ${bx} ${by - 10})" data-c="${bx} ${by - 10}"><rect x="${bx - 6}" y="${by - 46}" width="12" height="42" rx="6" fill="#f4f4f4"/><circle cx="${bx}" cy="${by - 10}" r="4" fill="#9aa1a8"/></g>`]; }
  }
}
export function box(p, y) { const h = (PARTS[p.type].rows - 1) * RP; return PARTS[p.type].wide ? [110, y - 16, 170, h + 32] : [p.side === 'L' ? 106 : 204, y - 14, 80, h + 28]; }

// ---- a frame's lights: only what changed is touched
let els = [], rgbs = [], one = {};
export function collect() {
  els = $$('[data-lv]').map(el => ({ el, k: el.dataset.lv, x: +(el.dataset.x || el.closest('[data-x]')?.dataset.x || 1), v: -1 })); rgbs = $$('[data-rgb]').map(el => ({ el, k: el.dataset.rgb, v: '' })); one = {};
  for (const a of ['cv', 'strip', 'servo', 'arc', 'lcdt', 'nosig', 'ws']) for (const el of $$(`[data-${a}]`)) one[`${a}:${el.dataset[a]}`] = el;
  if (R.on || R.f) { const f = R.f; paint(f && { ...f, d: { ...R.last }, vga: null }); }
}
const seen = d => (d <= 0 ? 0 : d >= 1 ? 1 : Math.round(d ** 0.45 * 20) / 20);
const hue = ([r, g, b]) => { const m = Math.max(r, g, b); return [m / 255, m ? `rgb(${r * 255 / m | 0},${g * 255 / m | 0},${b * 255 / m | 0})` : '']; };
export function paint(f) {
  const l = R.on && f?.l || {};
  for (const e of els) { const v = seen((l[e.k] || 0) * e.x); if (v !== e.v) { e.v = v; e.el.style.setProperty('--b', v); } }
  for (const e of rgbs) { const c = ['R', 'G', 'B'].map(k => l[`${e.k}.${k}`] || 0), k = c.join(); if (k !== e.v) { e.v = k; const [m, h] = hue(c.map(x => x * 255)), q = e.el.querySelector('.mix'); e.el.style.setProperty('--b', seen(m)); q.style.fill = h; tint(e.k, h); q.style.opacity = m ? 0.35 + 0.65 * seen(m) : 0; } }
  if (!f?.d) return;
  for (const [k, v] of Object.entries(f.d)) {
    if (one[`strip:${k}`]) { const g = one[`strip:${k}`], d = g.querySelectorAll('.dot'), h = g.querySelectorAll('.led-g'); v.forEach((c, i) => { const [m, x] = hue(c); d[i].style.fill = x; tint(`${k}_${i}`, x); h[i].style.opacity = m ? 0.3 + 0.7 * seen(m) : 0; }); }
    else if (k === 'ws' && one['ws:1']) { const g = one['ws:1'], [m, x] = hue(v[0]); tint('ws', x); g.style.opacity = m ? 0.3 + 0.7 * seen(m) : 0; }
    else if (one[`servo:${k}`]) { const g = one[`servo:${k}`], [x, y] = g.dataset.c.split(' '); g.setAttribute('transform', `rotate(${v - 90} ${x} ${y})`); }
    else if (one[`arc:${k}`]) one[`arc:${k}`].style.opacity = R.on && v ? 1 : 0;
    else if (one[`lcdt:${k}`]) { const g = one[`lcdt:${k}`], b = g.previousElementSibling, y = +b.getAttribute('y'); b.style.opacity = v.on ? 1 : 0.45; g.innerHTML = v.lines.map((t, r) => [...t].map((c, i) => (c === ' ' ? '' : `<text x="${127.7 + i * 9}" y="${y + 22 + r * 23}" text-anchor="middle">${c === '<' ? '&lt;' : c === '&' ? '&amp;' : c}</text>`)).join('')).join('') + (v.cursor ? `<rect x="${123.7 + v.cursor.col * 9}" y="${y + 25 + v.cursor.row * 23}" width="8" height="2" fill="#1c2a06"/>` : ''); }
    else if (one[`cv:${k}`] && Array.isArray(v)) { const c = one[`cv:${k}`].getContext('2d'); c.clearRect(0, 0, 128, 64); c.fillStyle = '#bfe6ff'; v.forEach((r, y) => { for (let a = r.indexOf('1'); a >= 0;) { let b = r.indexOf('0', a); if (b < 0) b = 128; c.fillRect(a, y, b - a, 1); a = r.indexOf('1', b); } }); }
  }
  if (f.vga && one[`cv:${f.vga.id}`]) { one[`cv:${f.vga.id}`].getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f.vga.px.buffer), 640, 480), 0, 0); one[`nosig:${f.vga.id}`]?.remove(); }
}
/** Dark again. */
export const dark = () => { R.last = {}; for (const k of Object.keys(one)) if (/^(arc|ws):/.test(k)) one[k].style.opacity = 0; for (const g of $$('[data-strip]')) { for (const d of g.querySelectorAll('.dot')) d.style.fill = ''; for (const h of g.querySelectorAll('.led-g')) h.style.opacity = 0; } for (const g of $$('[data-lcdt]')) { g.innerHTML = ''; g.previousElementSibling.style.opacity = 0.45; } for (const c of $$('[data-cv]')) c.getContext('2d').clearRect(0, 0, c.width, c.height); paint({ l: {} }); };
export const lights = () => B.parts.filter(p => p.type === 'led').map(p => `<i data-lv="${p.id}.A" class="${sigOf(p, 'A') ? '' : 'none'}" style="--c:${COL[p.color][0]}"></i>`).join('');
