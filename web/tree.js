// The project's files and folders, in a drawer that slides over the code; and what can be done to each.
import { $, B, app, esc, touch } from './state.js';
import { base, dirOf, dirsOf, dropDir, join, keep, moveDir, place, tidy, within } from './paths.js';
import { isData, known, langOf } from '../languages/index.js';
import * as code from './code.js';
const shut = new Set(), key = d => `${B.id}:${d}`, isOpen = () => $('#code').classList.contains('tree'); let moving = null;   // (the folded folders; what is being moved: a file, or a folder's path)
const FOLDER = '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>', FILE = '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v4h4"/></svg>', DOTS = '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg>';

function set(on) { $('#code').classList.toggle('tree', on); $('#tree').inert = !on; $('#folders')?.setAttribute('aria-expanded', on); app.tree(); }
/** Closes the drawer: true when it was open. */
export const close = () => { const was = isOpen(); if (was) set(false); return was; };
function rows(dir, deep, bad) {
  const li = (kind, v, name, icon, cls) => `<div class="tr ${cls}" style="--d:${deep}"><button data-act="${kind}" data-v="${esc(v)}"${kind === 'fold' ? ` aria-expanded="${!shut.has(key(v))}"` : ''}>${icon}<span>${esc(name)}</span></button><button data-act="${kind}more" data-v="${esc(v)}" aria-label="More for ${esc(name)}">${DOTS}</button></div>`;
  const files = B.files.map((f, i) => ({ i, f, n: base(f.name) })).filter(x => dirOf(x.f.name) === dir).sort((a, b) => a.n.localeCompare(b.n, 'en', { numeric: true }));
  return dirsOf(B).filter(d => dirOf(d) === dir).map(d => { const off = shut.has(key(d)); return li('fold', d, base(d), `<svg class="v" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4"/></svg>${FOLDER}`, `${off ? 'off' : ''} ${off && within(B, d).some(f => bad.has(f.name)) ? 'bad' : ''}`) + (off ? '' : rows(d, deep + 1, bad) || `<p style="--d:${deep + 1}">Empty</p>`); }).join('')
    + files.map(({ i, f, n }) => li('file', i, n, FILE, `${f === code.file() ? 'on' : ''} ${bad.has(f.name) ? 'bad' : ''}`)).join('');
}
app.tree = () => { if (!isOpen()) return; const l = $('#trees'), y = l.scrollTop; l.innerHTML = rows('', 0, new Set(code.errs().filter(d => d.severity === 'error').map(d => d.file))); l.scrollTop = y; };

/** The name for what was typed in a folder, or null with the reason said. */
function named(dir, typed, self, ext) { let n = tidy(typed, true); if (!n) { app.toast('That is not a name'); return null; } if (ext && !known(n) && !isData(n)) n += ext; return free(join(dir, n), self); }
function free(n, self) { const r = place(B, n, self); if (r.no) app.toast(r.no); return r.name || null; }
/** After a change of names or places: the open file stays open. */
const changed = open => { touch(); code.open(Math.max(0, B.files.indexOf(open))); app.tree(); app.check(true); };
function moveTo(dir) { app.closeSheet(); const open = code.file(), whole = typeof moving === 'string', n = free(join(dir, base(whole ? moving : moving.name)), moving); if (!n) return; keep(B); if (whole) moveDir(B, moving, n); else moving.name = n; shut.delete(key(dir)); changed(open); }
function moveSheet(what) {
  moving = what; const whole = typeof what === 'string', from = whole ? what : what.name, to = ['', ...dirsOf(B)].filter(d => d !== dirOf(from) && !(whole && `${d}/`.startsWith(`${from}/`)));
  app.sheet(`<h2>Move ${esc(base(from))} to</h2>${to.map(d => `<button class="li" data-act="moveto" data-v="${esc(d)}"><span><b>${esc(d) || 'No folder'}</b></span></button>`).join('')}<button class="li" data-act="movenew"><span><b>New folder…</b></span></button>`);
}
const item = (act, v, name, small = '', red) => `<button class="li ${red ? 'red' : ''}" data-act="${act}" data-v="${esc(v)}"><span><b>${name}</b>${small && `<small>${small}</small>`}</span></button>`, where = d => (d ? ` in ${d}` : '');
function fileSheet(i) { const f = B.files[i]; app.sheet(`<h2>${esc(f.name)}</h2>${item('fren', i, 'Rename')}${item('fmove', i, 'Move to a folder')}${item('sharev', i, 'Share')}${(B.tops || []).filter(t => t.file === f.name && t.name !== B.top).map(t => item('totop', t.name, `Put ${esc(t.name)} on the board`, `now ${esc(B.top)}`)).join('')}${B.files.length > 1 ? item('fdel', i, 'Delete', '', true) : ''}`); }

export const acts = {
  tree: () => { code.away(); for (let d = dirOf(code.file().name); d; d = dirOf(d)) shut.delete(key(d)); set(!isOpen()); $('#trees .on')?.scrollIntoView({ block: 'nearest' }); },
  file: d => { const f = B.files[d.v], other = f !== code.file(); if (!close() && !other) fileSheet(+d.v); else if (other) code.open(+d.v); }, filemore: d => fileSheet(+d.v),
  fold: d => { const k = key(d.v); if (!shut.delete(k)) shut.add(k); app.tree(); },
  foldmore: d => app.sheet(`<h2>${esc(d.v)}</h2>${item('newfile', d.v, 'New file here')}${item('newdir', d.v, 'New folder here')}${item('dren', d.v, 'Rename')}${item('dmove', d.v, 'Move')}${within(B, d.v).length < B.files.length ? item('ddel', d.v, 'Delete', '', true) : ''}`),
  newfile: d => { const at = d.v ?? dirOf(code.file().name), ext = code.lang().ext; app.ask(`New file${where(at)}`, `new${ext}`, 'Add', t => { const n = named(at, t, null, ext); if (!n) return; keep(B); B.files.push({ name: n, text: isData(n) ? '' : langOf(n).file(base(n).replace(/\.\w+$/, '').replace(/\W/g, '_')) }); touch(); close(); code.open(B.files.length - 1); app.check(true); }); },
  newdir: d => app.ask(`New folder${where(d.v)}`, '', 'Add', t => { const n = named(d.v, t); if (!n) return; keep(B); (B.dirs ||= []).push(n); shut.delete(key(d.v)); touch(); app.tree(); }),
  fren: d => { const f = B.files[d.v]; app.ask('Rename the file', base(f.name), 'Rename', t => { const n = named(dirOf(f.name), t, f, langOf(f.name).ext), open = code.file(); if (!n) return; keep(B); f.name = n; changed(open); }); },
  dren: d => app.ask('Rename the folder', base(d.v), 'Rename', t => { const n = named(dirOf(d.v), t, d.v), open = code.file(); if (!n) return; moveDir(B, d.v, n); changed(open); }),
  fmove: d => moveSheet(B.files[d.v]), dmove: d => moveSheet(d.v), moveto: d => moveTo(d.v), movenew: () => app.ask('New folder', '', 'Move', t => { const n = tidy(t, true); if (n) moveTo(n); else app.toast('That is not a name'); }),
  fdel: d => { const open = code.file(); keep(B); const [f] = B.files.splice(+d.v, 1); app.closeSheet(); changed(open); app.toast(`${base(f.name)} deleted`); },
  ddel: d => { const n = within(B, d.v).length; if (!n) { acts.ddelyes(d); return; } app.sheet(`<h2>Delete ${esc(d.v)}?</h2><p>${n > 1 ? `The ${n} files in it are` : 'The file in it is'} gone for good.</p><button class="big danger" data-act="ddelyes" data-v="${esc(d.v)}">Delete</button><button class="big soft" data-act="close">Keep it</button>`); },
  ddelyes: d => { const open = code.file(); app.closeSheet(); dropDir(B, d.v); changed(open); app.toast(`${base(d.v)} deleted`); },
};
