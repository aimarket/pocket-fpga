// What the parts share: their legs written short, the lights, and the strokes they are drawn with (SVG as text: no page needed, the engine
// reads these files too).
/** Legs one under the other on a side ('L', 'R', '' the part's own): { name: [side, row] }. */
export const legs = (side, names, at = 0) => Object.fromEntries(names.map((n, i) => [n, [side, at + i]]));
export const N8 = [0, 1, 2, 3, 4, 5, 6, 7], SEG = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], LIGHTS = ['Lights on 1', 'Lights on 0'];
/** A part whose every leg is a light of its own. */
export const lights = (p, w) => { for (const l of Object.keys(w.legs)) w.light(l, l, p.low); };

export const RP = 22;   // (from a row of holes to the next)
export const COL = { red: ['#ff3b30', '#7c2320'], yellow: ['#ffc400', '#80691c'], green: ['#25d366', '#1d5c35'], blue: ['#3d9bff', '#1f4a7d'], white: ['#ffffff', '#a7adb3'] };
// (a gradient's currentColor is its own, not that of what it fills: each light has one)
export const glow = (id, x, y, r, c = '#fff', more = '') => `<radialGradient id="gl${id}" style="color:${c}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="currentColor" stop-opacity=".75"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient><circle class="led-g" ${more} cx="${x}" cy="${y}" r="${r}" fill="url(#gl${id})"/>`;
export const tint = (id, c) => { const g = document.getElementById(`gl${id}`); if (g) g.style.color = c; };
/** How bright a light on for that share of the time looks; a colour [r, g, b] as its brightness and its hue. */
export const seen = d => (d <= 0 ? 0 : d >= 1 ? 1 : Math.round(d ** 0.45 * 20) / 20);
export const hue = ([r, g, b]) => { const m = Math.max(r, g, b); return [m / 255, m ? `rgb(${r * 255 / m | 0},${g * 255 / m | 0},${b * 255 / m | 0})` : '']; };

export const segPoly = (x, y, w, h, t = 7) => { const m = y + h / 2, q = t / 2, e = h / 2 - 2 * t + 1; return { a: `M${x + 3} ${y}h${w - 6}l-${t - 1} ${t}h${2 * t - 2 - w + 6}z`, d: `M${x + 3} ${y + h}h${w - 6}l-${t - 1} -${t}h${2 * t - 2 - w + 6}z`, g: `M${x + t - 2} ${m}l4 -${q}h${w - 2 * t - 4}l4 ${q}l-4 ${q}h-${w - 2 * t - 4}z`,
  f: `M${x} ${y + 3}l${t} ${t - 1}v${e}l-${t - 2} 4z`, b: `M${x + w} ${y + 3}l-${t} ${t - 1}v${e}l${t - 2} 4z`, e: `M${x} ${y + h - 3}l${t} -${t - 1}v-${e}l-${t - 2} -4z`, c: `M${x + w} ${y + h - 3}l-${t} -${t - 1}v-${e}l${t - 2} -4z` }; };
export const digit = (x, y, w, h, key, t = 7) => { const P = segPoly(x, y, w, h, t); return Object.keys(P).map(l => `<path class="off" d="${P[l]}"/><path class="lit" data-lv="${key(l)}" d="${P[l]}"/>`).join('') + `<circle class="off" cx="${x + w + t}" cy="${y + h - t / 2}" r="${t / 2 + 0.5}"/><circle class="lit" data-lv="${key('dp')}" cx="${x + w + t}" cy="${y + h - t / 2}" r="${t / 2 + 0.5}"/>`; };
/** A digit on the strip over the keys. */
export const small = (key, x) => { const P = segPoly(3, 2, 18, 34, 4); return Object.keys(P).map(l => `<path class="lit" d="${P[l]}" transform="translate(${x} 0)" data-lv="${key}${l}"/>`).join(''); };
export const resistor = (x1, x2, y) => { const m = (x1 + x2) / 2; return `<path d="M${x1} ${y}H${x2}" stroke="#b9b9b9" stroke-width="2.4"/><rect x="${m - 12}" y="${y - 5}" width="24" height="10" rx="4.5" fill="#d9b98a"/><path d="M${m - 6} ${y - 5}v10M${m} ${y - 5}v10M${m + 6} ${y - 5}v10" stroke="#8a4b20" stroke-width="2.4" stroke-linecap="butt"/>`; };
export const screen = (id, x, y, w, h, W, H, how = 'pixelated') => `<foreignObject x="${x}" y="${y}" width="${w}" height="${h}"><canvas xmlns="http://www.w3.org/1999/xhtml" data-cv="${id}" width="${W}" height="${H}" style="width:100%;height:100%;display:block;image-rendering:${how}"></canvas></foreignObject>`;

/** What a part is drawn with, its first leg at height y: x, where its body starts beside its legs, and dir, away from them; h, its height; lv(leg),
 *  a light's key; gnd, pwr and res: a wire to ground, to 3.3 V, a resistor to ground, at a height; body: the box of a wide part. */
export function pen(p, y, rows) {
  const L = p.side === 'L', cx = L ? 83 : 307, rail = L ? 33 : 357, vcc = L ? 55 : 335, h = (rows - 1) * RP;
  return { y, h, cx, x: L ? 127 : 263, dir: L ? 1 : -1, lv: l => `${p.id}.${l}`,
    gnd: yy => `<path d="M${cx} ${yy}H${rail}" stroke="#222" stroke-width="3"/>`, pwr: yy => `<path d="M${cx} ${yy}H${vcc}" stroke="#d9251d" stroke-width="3"/>`, res: yy => resistor(cx, rail, yy),
    body: (c, r = 6) => `<rect x="112" y="${y - 13}" width="166" height="${h + 26}" rx="${r}" fill="${c}"/>` };
}

/** A slider's values from a list; a name for a rate. */
export const from = (list, start, name, say) => ({ name, min: 0, max: list.length - 1, step: 1, start: list.indexOf(start), say: i => say(list[i]) });
export const hertz = f => (f >= 1e6 ? `${f / 1e6} MHz` : f >= 1e3 ? `${f / 1e3} kHz` : `${f} Hz`);
export const word = (x, y, s, size = 15, fill = '#fff', more = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${fill}" ${more}>${s}</text>`;
/** The names of a wide part's legs, on it. */
export const names = (P, y, fill = '#fff', label = l => l) => Object.entries(P.legs).map(([l, [s, r]]) => `<text x="${s === 'L' ? 118 : 272}" y="${y + r * RP + 5}" font-size="12.5" text-anchor="${s === 'L' ? 'start' : 'end'}" fill="${fill}">${label(l)}</text>`).join('');
