// What is brought in from outside, loose files or a zip as GitHub makes them, sorted into a project: its code, the files that code reads, its pins,
// its board. Nothing here touches the page (that is web/bring.js); Silinx reads the zip and each maker's pin file.
import { browserCodec, readZip } from '../../Silinx/core/zip.js';
import { CCF } from '../../Silinx/packages/silinx-fpga/src/ccf.js';
import { UCF } from '../../Silinx/packages/silinx-fpga/src/constraints.js';
import { CST } from '../../Silinx/packages/silinx-fpga/src/cst.js';
import { LPF } from '../../Silinx/packages/silinx-fpga/src/lpf.js';
import { PCF } from '../../Silinx/packages/silinx-fpga/src/pcf.js';
import { PDC } from '../../Silinx/packages/silinx-fpga/src/pdc.js';
import { QSF } from '../../Silinx/packages/silinx-fpga/src/qsf.js';
import { XDC } from '../../Silinx/packages/silinx-fpga/src/xdc.js';
import { BOARDS } from '../boards/index.js';
import { LANGUAGES, foreign, isData, known, langOf, missing, named } from '../languages/index.js';
import { base, dirOf } from './paths.js';

const READERS = { ccf: CCF, cst: CST, lpf: LPF, pcf: PCF, pdc: PDC, qsf: QSF, ucf: UCF, xdc: XDC };
const MB = 1e6, MOST = 1.5 * MB;   // (of code in one project: the page keeps five of text in all)
const ext = n => (/\.(\w+)$/.exec(base(n)) || [])[1]?.toLowerCase() || '', low = s => s.toLowerCase(), norm = s => low(s).replace(/[^a-z0-9]/g, '');
const OUTPUT = /(^|\/)(\.[^/]+|__MACOSX|node_modules|obj_dir|impl|build)\//, HINT = /(^|\/)(readme[^/]*|makefile[^/]*|[^/]+\.(gprj|mk|tcl|core|toml|xpr|qpf|yml|sh))$/i;
const text = d => { const t = new TextDecoder().decode(d); return t.includes('\0') ? null : t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); };

/** The files given, [{ name, data: bytes }], as one set: { name, files: [{ name, text }], pins: the same of pin files, hints: text that may name the
 *  board, silinx: its project's description, left: [names left out], zip: true when they came in one }. */
export async function open(given) {
  const all = [], left = []; let name = '', zip = false;
  for (const g of given) {
    if (g.data[0] !== 0x50 || g.data[1] !== 0x4b) { all.push({ path: g.name, data: g.data }); continue; }
    zip = true; name ||= g.name.replace(/\.zip$/i, '').replace(/[-_](main|master)$/i, '');
    all.push(...await readZip(g.data, browserCodec(), { maxEntry: 2 * MB, maxTotal: 40 * MB, maxFiles: 5000, onEntry: ({ path, size, symlink }) => { const p = path.replace(/\\/g, '/'); if (OUTPUT.test(p)) return 'made by a tool'; if (symlink || size > 2 * MB || !(known(p) || isData(p) || READERS[ext(p)] || HINT.test(p) || /^(inc|h|vinc|def)$/.test(ext(p)) || base(p) === 'silinx.json')) { left.push(p); return 'not needed'; } return null; } }));
  }
  const set = { name, files: [], pins: [], hints: '', silinx: null, left, zip };
  for (const { path, data } of all) {
    const n = path.replace(/\\/g, '/').split('/').filter(s => s && !/^\.+$/.test(s)).join('/'), t = data.length > 2 * MB ? null : text(data);
    if (t === null) left.push(n); else if (base(n) === 'silinx.json') { try { const j = JSON.parse(t); if (!set.silinx || n.length < set.silinx.at.length) set.silinx = { ...j, at: n }; } catch { left.push(n); } }
    else if (READERS[ext(n)]) set.pins.push({ name: n, text: t }); else if (HINT.test(n)) set.hints += `\n${t.slice(0, 2e4)}`; else { const l = !zip && !known(n) && !foreign(n) && LANGUAGES.find(l => l.reads.test(t)); set.files.push({ name: l ? n.replace(/(\.\w+)?$/, l.ext) : n, text: t }); }   // (picked by hand: code whatever it is called)
  }
  return set;
}

const of = (f, what) => langOf(f.name)[what]?.(f.text) || [], units = f => of(f, 'units'), code = set => set.files.filter(f => known(f.name));
const under = (n, d) => !d || n.startsWith(`${d}/`), part = (set, dir, at) => ({ ...set, dir, left: set.left.filter(at), files: set.files.filter(f => at(f.name)), all: set.all || set.files, pins: set.pins.some(f => at(f.name)) ? set.pins.filter(f => at(f.name)) : set.pins });
/** Several designs in one set (a name of a module twice, or too much for one project): the folders to choose from, [{ dir, n: how many files, set }]; one design: null. */
export function designs(set) {
  const l = code(set), seen = new Set(), twice = l.some(f => units(f).some(m => seen.has(m) || !seen.add(m))); if (!twice && l.reduce((n, f) => n + f.text.length, 0) < MOST) return null;
  for (let at = ''; ;) {
    const here = l.filter(f => dirOf(f.name) === at), subs = [...new Set(l.filter(f => under(f.name, at) && dirOf(f.name) !== at).map(f => f.name.slice(at ? at.length + 1 : 0).split('/')[0]))].map(s => (at ? `${at}/${s}` : s));
    if (!here.length && subs.length === 1) { [at] = subs; continue; }
    const out = [...(here.length ? [{ dir: at, set: part(set, at, n => dirOf(n) === at) }] : []), ...subs.map(d => ({ dir: d, set: part(set, d, n => under(n, d)) }))].map(o => ({ ...o, n: code(o.set).length }));
    return out.length > 1 ? out.sort((a, b) => a.dir.localeCompare(b.dir, 'en', { numeric: true })) : null;
  }
}

/** A pin file's pins: { signal's bit: pin }. A line its reader refuses costs only that line. */
export function pinsOf({ name, text: t }) {
  const r = READERS[ext(name)], read = s => Object.entries(r.read(s).assignments || {}), out = {}; let l; try { l = read(t); } catch { l = t.split('\n').flatMap(s => { try { return read(s); } catch { return []; } }); }
  for (const [n, a] of l) if (a.loc) out[n.replace(/<(\d+)>$/, '[$1]').replace(/\((\d+)\)$/, '[$1]')] = a.loc; return out;
}
/** A pin as the board has it named. */
const onBoard = (b, loc) => [loc, loc.toUpperCase(), `PIN_${loc.toUpperCase()}`].find(p => b.onboard[p] || b.header.some(h => h.id === p));
const SAYS = { clock: /cl(oc)?k|osc|xtal/i, led: /led|light/i, button: /btn|button|key|rst|reset|^s\d/i, switch: /sw|dip/i, tx: /tx/i, rx: /rx/i };
/** The boards a set may be for (named in its files' names or words, by its name, its loader's or its id, but not where that is a plain word its name adds
 *  Board to; or told by its pins), the likeliest first: { sure: its id when there is no doubt, list: [{ id, file: the pin file for it, pins }] }. */
export function boardsFor(set) {
  const said = norm(`${set.name} ${[...(set.all || set.files), ...set.pins].map(f => f.name).join(' ')} ${set.hints} ${set.pins.map(f => f.text.slice(0, 2e3)).join(' ')}`), calls = b => [b.name, b.loader || '', ...(norm(b.name) === `${norm(b.id)}board` ? [] : [b.id])].map(norm).filter(s => s.length > 4 && !/generic/.test(s)), told = (s, b) => calls(b).some(c => s.includes(c)), all = Object.values(BOARDS);
  const own = set.silinx && all.find(b => b.id === set.silinx.board?.replace(/-vga$/, '')), files = set.pins.map(f => ({ f, pins: pinsOf(f) })).filter(x => Object.keys(x.pins).length), list = [];
  for (const b of own ? [own] : all) {
    let best = null;
    for (const { f, pins } of files) if (b.family.pinsExt === ext(f.name)) {
      const l = Object.entries(pins).map(([n, loc]) => [n, onBoard(b, loc)]), is = l.map(([n, p]) => (SAYS[b.onboard[p]?.is] ? [b.onboard[p].is, SAYS[b.onboard[p].is].test(n)] : [])), clock = is.some(([k, ok]) => k === 'clock' && ok), score = (told(norm(base(f.name)), b) ? 4 : 0) + (clock ? 3 : 0) + Math.min(2, is.filter(([k, ok]) => k !== 'clock' && ok).length) - Math.min(2, is.filter(([, ok]) => ok === false).length) - l.filter(([, p]) => !p).length / l.length;
      if (!best || score > best.score) best = { id: b.id, file: f.name, score, pins };
    }
    if (best) list.push({ ...best, score: best.score + (told(said, b) ? 2 : 0) }); else if (own || (!files.length && told(said, b))) list.push({ id: b.id, score: 2, pins: {} });
  }
  list.sort((a, b) => b.score - a.score); const [a, b] = list; return { sure: own?.id || (a && (!b || (a.score >= 3 && a.score - b.score >= 1.5)) ? a.id : null), list: files.length || own || list.length === 1 ? list : [] };
}

/** The project a set makes: { name, files, dirs, missing: [{ file, line, name }], left: [names], foreign: those left that are in a language not read here }. */
export function sorted(set) {
  const l = code(set), keep = new Set(l), pool = [...set.files, ...(set.all || [])];
  // (what the code reads: a memory's words, a piece of code called otherwise than code; and a module it uses that one file alone of the other folders has)
  const homes = new Map(); if (set.all) for (const f of set.all) if (known(f.name)) for (const m of units(f)) homes.set(m, homes.has(m) ? null : f);
  for (let n = -1; n !== keep.size;) { n = keep.size; const have = new Set([...keep].filter(f => !isData(f.name)).flatMap(units)); for (const f of [...keep]) if (!isData(f.name)) for (const m of of(f, 'uses')) if (!have.has(m) && homes.get(m)) keep.add(homes.get(m));
    for (const f of [...keep]) if (!isData(f.name)) for (const w of [...of(f, 'wants').map(x => x.name), ...of(f, 'includes')]) { const x = !named([...keep], w) && named(pool, w); if (x) keep.add(x); } }
  if (!l.length) return { files: [], missing: [], foreign: [...set.files.map(f => f.name), ...set.left].filter(foreign), left: set.left };
  const got = [...keep]; if (got.reduce((n, f) => n + f.text.length, 0) > MOST) throw new Error('That is more code than this app keeps in one project');
  // the folders they all stand in are not kept: 'project-main/src/top.v' is 'top.v' when all is in src
  let top = dirOf(got[0].name); while (top && !got.every(f => under(f.name, top))) top = dirOf(top); const cut = n => (top ? n.slice(top.length + 1) : n), files = got.map(f => ({ name: cut(f.name), text: f.text })), out = [...set.files.filter(f => !keep.has(f)).map(f => f.name), ...set.left];
  const wants = files.filter(f => !isData(f.name)).flatMap(f => of(f, 'includes').filter(n => !named(files, n)).map(name => ({ file: f.name, name, sure: true })));
  return { name: set.silinx?.name || (set.zip ? base(set.dir || '') || set.name || base(top) : base(l[0].name).replace(/\.\w+$/, '')), files, missing: [...wants, ...missing(files)].filter((w, i, a) => a.findIndex(x => x.name === w.name) === i), foreign: out.filter(foreign), left: out.filter(n => !foreign(n)) };
}
/** The module for the board: the one whose ports the pin file names, best of all; pins: all that file gives, as the board names them. */
export function placed(tops, { id, pins }, bitsOf, prefer) {
  const b = BOARDS[id], hits = t => t.ports.flatMap(bitsOf).filter(n => pins[n]).length, top = tops.find(t => t.name === prefer) || [...tops].sort((x, y) => hits(y) - hits(x) || (y.name === 'top') - (x.name === 'top'))[0], bits = top ? top.ports.flatMap(bitsOf) : [];
  return { top, bits, pins: Object.fromEntries(Object.entries(pins).map(([n, p]) => [n, onBoard(b, p) || p.toUpperCase()])) };
}
