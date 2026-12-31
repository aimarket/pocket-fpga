// node boards/make.mjs: the boards Silinx knows (their chips, their pins, where everything is, their drawings), taken from ../Silinx into
// more.json and pictures/. Run again when Silinx's boards change; what it writes is kept in git, so building the app needs none of this.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import esbuild from 'esbuild';
const here = path.dirname(fileURLToPath(import.meta.url)), S = path.resolve(here, '../../Silinx'), r1 = x => Math.round(x * 10) / 10;

// Silinx's drawings are page modules that name each other from the server's root: bundled for Node, its core left where it is
const src = fs.readFileSync(`${S}/web/js/circuit-draw-board.js`, 'utf8'), lazy = src.slice(src.indexOf('const LAZY = {'), src.indexOf('// (the processor boards')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'boards-'));
const made = await esbuild.build({ stdin: { contents: `${lazy.replace('const LAZY', 'export const ART')}
  ART.basys2 = () => import('./emulator-basys2.js').then(m => [m.basys2Art, m.basys2Places]); ART.nexys2 = () => import('./emulator-nexys2.js').then(m => [m.nexys2Art, m.nexys2Places]);`, resolveDir: `${S}/web/js` },
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', plugins: [{ name: 'root', setup(b) { b.onResolve({ filter: /^\/(core|packages)\// }, a => ({ path: pathToFileURL(S + a.path).href, external: true })); b.onResolve({ filter: /^\/js\// }, a => ({ path: `${S}/web${a.path}` })); } }] });
fs.writeFileSync(`${tmp}/art.mjs`, made.outputFiles[0].text); const { ART } = await import(pathToFileURL(`${tmp}/art.mjs`).href); fs.rmSync(tmp, { recursive: true });
const { BOARDS } = await import(`${S}/core/boards.js`), { BOARD_ART, BOARD_PARTS, loadBoardIo } = await import(`${S}/core/circuit-boards.js`); await loadBoardIo(); const { TANG4K_P6, TANG4K_P7, tang4kStandard } = await import(`${S}/core/boards-tangnano9k.js`);

const COLOUR = { red: '#ff4a3d', green: '#3dff6a', blue: '#4aa8ff', yellow: '#ffd21f', orange: '#ff8c1a' };
/** The headers Silinx draws and gives no places: name, the k-th of its signals, its pins' places by their number. */
const DRAWN = {
  'mimas-v2': { P6: 91, P7: 247, P8: 402, P9: 557, at: (x, n) => [x + 10.5 + (5 - (n - 1 >> 1)) * 19.05, n % 2 ? 457 : 476] },
  'elbert-v2': { P4: 343, P2: 496, P6: 648, P1: 801, at: (x, n) => [x - (n - 1 >> 1) * 18.74, n % 2 ? 544 : 562.74] },
};
const text = (x, y, t, dark) => `<text x="${r1(x)}" y="${r1(y)}" font-family="Arial" font-weight="bold" font-size="8" text-anchor="middle" fill="${dark ? '#141414' : '#e8edf7'}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
const all = {}; fs.rmSync(`${here}/pictures`, { recursive: true, force: true }); fs.mkdirSync(`${here}/pictures`);
for (const b of BOARDS) {
  // (the Tang Nano 20K has a file of its own; a -vga one is the same board with a module on it; one is not drawn)
  if (/-vga$/.test(b.id) || b.id === 'tangnano20k' || !ART[b.id]) continue;
  const [draw, places] = await ART[b.id](), art = BOARD_ART[b.id], part = BOARD_PARTS.find(p => p.type === `fpga-${b.id}`), res = n => b.resources.find(r => r.name === n), xy = p => [r1(art.pin1[0] + p.dx * art.pitch), r1(art.pin1[1] + p.dy * art.pitch)], low = r => !!r?.extra?.activeLow || /_n$|resetn$/.test(r?.name || '');
  const by = new Map(), std = {}, count = {}; for (const r of b.resources) r.pins.forEach((p, k) => { if (p && !by.has(p)) by.set(p, r); const s = r.pinIostandards?.[p] || r.iostandard; if (p && s) { std[p] ||= s; count[s] = (count[s] || 0) + 1; } });
  if (b.id === 'tangnano4k') for (const p of [...TANG4K_P6, ...TANG4K_P7]) if (/^\d+$/.test(p)) std[p] = tang4kStandard(p);   // (each bank its own voltage, the pins no resource names too)
  const usual = Object.entries(count).sort((a, c) => c[1] - a[1])[0]?.[0];

  // what is on the board, at its place
  const onboard = [], digits = [], parts = [], silk = [], of = new Set(), order = r => b.resources.indexOf(r) * 100, put = (is, r, k, more) => { const pin = r?.pins[k]; if (r) of.add(r.name); if (pin && !onboard.some(o => o.pin === pin && o.is === is)) onboard.push({ i: order(r) + k, is, pin, name: `${r.name.toUpperCase()}${r.pins.length > 1 ? k : ''}`, ...(is !== 'led' || !low(r) ? {} : { low: 1 }), ...((is === 'button' || is === 'switch') && low(r) ? { low: 1 } : {}), ...more }); };
  for (const r of b.resources) if (r.group === 'Clock' && r.dir === 'in' && !/sma|aux/.test(r.name)) put('clock', r, 0, { name: r.label.replace(/\s*\(.*/, ''), hz: r.extra?.period ? Math.round(1e5 / parseFloat(r.extra.period)) * 1e4 : undefined });
  const find = (q, l) => { const name = q.res ?? q.part?.replace(/\d+$/, ''); return l.map(res).find(r => r && r.name === name) || res(name) || l.map(res).find(r => r?.pins[q.k]); };
  const hex = b.resources.filter(r => /^hex\d$/.test(r.name)), seg = res('seg'), an = res('an'), seg1 = res('seg_d1'), an1 = res('an_d1');
  for (const q of places(b)) {
    const at = [r1(q.x), r1(q.y + (q.h || 0) / 2)], size = { at, w: r1(q.w || 0), h: r1(q.h || 0) };
    if (q.kind === 'led') { const r = find(q, ['led', 'led_n']); put('led', r, q.k, { ...size, color: COLOUR[q.colour] || COLOUR.green }); }
    else if (q.kind === 'btn') put('button', find(q, ['btn', 'btn_n']), q.k, { ...size, look: q.look || 'grey' });
    else if (q.kind === 'sw') put('switch', find(q, ['sw', 'sw_n', 'dip', 'dip_n']), q.k, size);
    else if (q.kind === 'ws2812') put('colour', res(q.res), q.k, { at });
    else if (q.kind === 'silk') silk.push(text(q.x, q.y + 7, q.text, q.ink));
    else if (q.kind === 'power') silk.push(q.flat ? `<rect x="${r1(q.x + (q.dx || 0) - 31)}" y="${r1(q.y)}" width="62" height="20" rx="2" fill="#111"/><rect x="${r1(q.x + (q.dx || 0) + (q.onLeft ? -29 : 2))}" y="${r1(q.y + 2)}" width="26" height="16" rx="1" fill="#5a5a5a"/>` : q.round ? `<circle cx="${r1(q.x)}" cy="${r1(q.y + 13)}" r="13" fill="#c8302a"/>` : `<rect x="${r1(q.x - 8)}" y="${r1(q.y)}" width="16" height="36" rx="2" fill="#111"/><rect x="${r1(q.x - 7)}" y="${r1(q.y + 2)}" width="14" height="15" rx="1" fill="#5a5a5a"/>`);
    else if (q.kind === 'digit') {
      // (each digit its own wires, or all the same and one enabled at a time)
      const w = q.w ?? 36, h = q.h ?? 56, box = [r1(q.x - w / 2), r1(q.y), w, h], own = hex.find(r => r.name === `hex${q.k}`), second = !own && an1 && q.k >= an.pins.length, [s, d, a, k] = second ? [seg1, res('dp_d1'), an1, q.k - an.pins.length] : [own || seg, res('dp'), an, q.k];
      if (own) digits.push({ box, segs: own.pins.slice(0, 8), low: low(own) ? 1 : 0 }); else if (s && a?.pins[k]) digits.push({ box, segs: [...s.pins.slice(0, 7), ...(d ? d.pins : [])], low: low(s) ? 1 : 0, sel: a.pins[k], selLow: low(a) ? 1 : 0 });
    }
    else if (q.kind === 'lcd') { const d = res('lcd_d') || res('lcd_db'), D = d.pins.slice(-4), w = q.cellW * 16, h = q.cellH * 2; parts.push({ id: 'lcd', type: 'lcdport', name: 'Text display', at: [r1(q.x), r1(q.y + h / 2)], w: r1(w), links: { RS: res('lcd_rs').pins[0], E: res('lcd_e').pins[0], D4: D[0], D5: D[1], D6: D[2], D7: D[3], ...(d.pins.length === 8 && Object.fromEntries(d.pins.slice(0, 4).map((p, i) => [`D${i}`, p]))) } }); }
    else if (q.kind === 'knob') parts.push({ id: 'knob', type: 'encoder', name: 'Knob', at: [r1(q.x), r1(q.y + q.r)], w: q.r * 2, links: { A: res('rot_a').pins[0], B: res('rot_b').pins[0], SW: res('rot_center').pins[0] } });
  }
  for (const [is, re] of [['tx', /^(uart_tx|tx|rs232_(dce_)?txd?)$/], ['rx', /^(uart_rx|rx|rs232_(dce_)?rxd?)$/]]) { const r = b.resources.find(x => re.test(x.name) && x.pins.length === 1); if (r) put(is, r, 0, { name: is === 'tx' ? 'Serial out (TX)' : 'Serial in (RX)' }); }
  const [hs, vs, R, G, B] = ['hsync', 'vsync', 'red', 'green', 'blue'].map(n => res(`vga_${n}`)?.pins);
  if (hs && vs && R) { const place = R && part?.pins.find(p => p.onboard && [...R, ...G, ...B, ...hs, ...vs].includes(p.loc)); parts.push({ id: 'vga', type: 'vgaport', name: 'Monitor (VGA)', ...(place && { at: xy(place) }), links: { HS: hs[0], VS: vs[0], ...Object.fromEntries([['R', R], ['G', G], ['B', B]].flatMap(([c, l]) => l.slice(-4).reverse().map((p, i) => [`${c}${3 - i}`, p]))) } }); }
  const ps2 = ['clk', 'data'].map(n => (res(`ps2_${n}`) || res(`ps2_kbd_${n}`))?.pins[0]); if (ps2[0] && ps2[1]) { const place = part?.pins.find(p => p.onboard && ps2.includes(p.loc)); parts.push({ id: 'ps2', type: 'keyboardport', name: 'Keyboard (PS/2)', ...(place && { at: xy(place) }), links: { CLK: ps2[0], DATA: ps2[1] } }); }
  for (const p of parts) for (const [l, pin] of Object.entries(p.links)) if (!onboard.some(o => o.pin === pin)) onboard.push({ is: 'part', pin, name: `${p.name}, ${l}`, dir: /^(encoder|keyboardport)$/.test(p.type) ? 'in' : 'out' });
  for (const [r, l] of digits.flatMap((d, i) => [...d.segs.map((p, k) => [p, `Display, ${'abcdefg.'[k]}`]), ...(d.sel ? [[d.sel, `Display, digit ${i}`]] : [])])) if (!onboard.some(o => o.pin === r)) onboard.push({ is: 'part', pin: r, name: l, dir: 'out' });

  // its headers: { name: [[package pin, or nothing, what is printed, its number there, x, y]…] }
  const taken = new Set(), pins = [], headers = {}, add = (g, at, h, n, power) => { const id = power ? `${h || 'Pins'}-${n}` : g.id; if (taken.has(id)) return; taken.add(id); pins.push({ id, g: power || g.g, power, at }); (headers[h || 'Pins'] ||= []).push([power ? '' : id, power || g.g, n, ...at]); };
  for (const p of part?.pins || []) { if (p.onboard) continue; const h = String(p.conn ?? '').replace(/\W+/g, ''), n = +(p.no ?? p.n); if (p.loc) add({ id: p.loc, g: p.name }, xy(p), h, n); else if (/gnd|vcc/.test(p.dir)) add(null, xy(p), h, n, p.name); }
  const drawn = DRAWN[b.id]; if (drawn) for (const r of b.resources) { const h = r.name.replace(/^io_/, '').toUpperCase(); if (/^io_p\d$/.test(r.name) && drawn[h]) { r.pins.forEach((p, k) => add({ id: p, g: `${h}-${k + 1}` }, drawn.at(drawn[h], k + 1).map(r1), h, k + 1)); for (const [n, g] of [[9, 'GND'], [10, 'GND'], [11, '3V3'], [12, '3V3']]) add(null, drawn.at(drawn[h], n).map(r1), h, n, g); } }
  const lowest = re => pins.filter(p => p.power && re.test(p.g)).sort((a, c) => c.at[1] - a.at[1])[0]?.id, vcc = lowest(/^3V3/) || lowest(/^(2V5|5V|V)/), gnd = lowest(/^GND/);

  const main = onboard.find(o => o.is === 'clock'), odd = Object.fromEntries(Object.entries(std).filter(([p, s]) => s !== usual && (taken.has(p) || onboard.some(o => o.pin === p))));
  all[b.id] = { name: b.name.replace(/^(\/ |1BitSquared |Gadget Factory |Numato |Digilent |Terasic |Radiona |Lattice |Sipeed |Cologne Chip |Xilinx |RealDigital |TUL |tinyVision\.ai |GsD |STEP )+/, '').replace(/ \(.*/, ''), maker: b.vendor, family: b.device.family, chip: { device: b.device.part, pkg: b.device.package, speed: String(b.device.speed || '') }, hz: main.hz, slowClock: b.resources.some(r => r.pins[0] === main.pin && r.clockDedicatedRoute === false) ? 1 : undefined, loader: b.programmer?.tools?.openFPGALoader?.board,
    picture: { w: art.w, h: art.h }, headers, power: vcc && gnd ? { vcc, gnd } : undefined, standard: usual, odd: Object.keys(odd).length ? odd : undefined, onboard: onboard.sort((a, c) => (a.i ?? 1e9) - (c.i ?? 1e9)).map(({ i, ...o }) => o), digits: digits.length ? digits : undefined, parts: parts.length ? parts : undefined,
    names: Object.fromEntries(b.resources.filter(r => of.has(r.name) || /Pmod|Headers|Expansion|Shield|Arduino/.test(r.group) || (digits.length && /^(seg|dp|an|hex\d)/.test(r.name)) || parts.some(p => r.name.startsWith(p.id === 'knob' ? 'rot_' : `${p.id}_`))).map(r => [r.name, r.pins])) };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${art.w} ${art.h}" width="${art.w}" height="${art.h}">${draw(b).replace(/ class="[^"]*"/g, '').replace(/>\s+</g, '><').trim()}${silk.join('')}</svg>`;
  fs.writeFileSync(`${here}/pictures/${b.id}.svg`, `${svg}\n`);
}
fs.writeFileSync(`${here}/more.json`, `{\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(all).length} boards, ${Math.round(fs.statSync(`${here}/more.json`).size / 1e3)} KB, their pictures ${Math.round(fs.readdirSync(`${here}/pictures`).reduce((n, f) => n + fs.statSync(`${here}/pictures/${f}`).size, 0) / 1e3)} KB`);
