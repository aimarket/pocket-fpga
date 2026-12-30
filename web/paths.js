// Folders: a file's name carries them (rtl/adder.v). One with nothing in it is kept in the project's `dirs`. b: a project.
export const base = n => n.slice(n.lastIndexOf('/') + 1), dirOf = n => n.slice(0, Math.max(0, n.lastIndexOf('/'))), join = (d, n) => (d ? `${d}/${n}` : n);
const low = s => s.toLowerCase(), inside = (n, d) => n === d || n.startsWith(`${d}/`);
/** A path without empty, . or .. steps; typed: with only the characters every tool takes. */
export const tidy = (n, typed) => String(n).split('/').map(s => (typed ? s.trim().replace(/[^\w.-]/g, '_') : s.trim())).filter(s => !/^\.*$/.test(s)).join('/');
/** Every folder of the project, those above others too. */
export const dirsOf = b => { const all = new Set(); for (let d of [...b.files.map(f => dirOf(f.name)), ...(b.dirs || [])]) for (; d; d = dirOf(d)) all.add(d); return [...all].sort((x, y) => x.localeCompare(y, 'en', { numeric: true })); };
/** A file's short name, or all of it where another has the same. */
export const label = (b, n) => (b.files.filter(f => base(f.name) === base(n)).length > 1 ? n : base(n));
/** Where a file or folder called n would go, in the folders there are (RTL is rtl): { name }, or { no } with what is in its way. self: the file or folder that moves there. */
export function place(b, n, self) {
  const dirs = dirsOf(b), up = dirOf(n) && dirOf(n).split('/').reduce((p, s) => { const d = join(p, s); return dirs.find(x => low(x) === low(d)) ?? d; }, ''), name = join(up, base(n)), others = b.files.filter(f => f !== self), k = low(name);
  if (others.some(f => low(f.name) === k)) return { no: 'There is a file by that name' }; if (dirs.some(d => d !== self && low(d) === k)) return { no: 'There is a folder by that name' };
  const f = others.find(f => inside(k, low(f.name))); return f ? { no: `${base(f.name)} is a file, not a folder` } : { name };
}
/** Before files leave their folders: the folders stay, though empty. */
export const keep = b => { const d = dirsOf(b); if (d.length) b.dirs = d; };
export function moveDir(b, from, to) { const at = n => (inside(n, from) ? to + n.slice(from.length) : n); keep(b); for (const f of b.files) f.name = at(f.name); b.dirs = b.dirs.map(at); }
export function dropDir(b, dir) { keep(b); b.files = b.files.filter(f => !inside(f.name, dir)); b.dirs = b.dirs.filter(d => !inside(d, dir)); }
export const within = (b, dir) => b.files.filter(f => inside(f.name, dir));
