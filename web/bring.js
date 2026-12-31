// A project brought in: what was picked, or handed over by another app, is sorted (web/import.js) and opened. What cannot be told from it is asked; what it
// lacks, and what stayed behind, is said.
import { B, allBits, app, board, esc, phone, touch } from './state.js';
import { BOARDS, FIRST, assign } from '../boards/index.js';
import { foreign, isData, names as reads } from '../languages/index.js';
import { bitsOf } from '../engine/ports.js';
import * as bench from './bench.js';
import * as kit from './import.js';
import { base } from './paths.js';

let main, next; const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`, some = (l, k = 3) => l.slice(0, k).map(x => `<code>${esc(x)}</code>`).join(', ') + (l.length > k ? ` and ${l.length - k} more` : '');
/** What it needs of the app: { check(files), clean(x), blank(), free(name), openP(b), cards(boards, act) } (web/main.js). */
export const mount = m => { main = m; };
/** A question on a sheet: the answer is what is tapped (data-act="choose"); closed without one, nothing is brought in. */
const choose = html => new Promise(ok => { next = ok; app.sheet(html); }), own = f => !/(^|\/)silinx\.json$/i.test(f.name) && /^\s*\{/.test(new TextDecoder().decode(f.data.subarray(0, 99)));

/** Files, as a page has them: { name, size, arrayBuffer() }. */
export async function take(files) {
  try {
    for (const f of files) if (f.size > (/\.zip$/i.test(f.name) ? 60e6 : 2e6)) throw new Error(`${f.name} is too large`);
    app.closeSheet(); if (files.some(f => f.size > 3e5)) app.toast('Reading it');
    const given = await Promise.all(files.map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))), p = given.find(own);
    if (p) { let x; try { x = JSON.parse(new TextDecoder().decode(p.data)); } catch { throw new Error(`${p.name} cannot be read`); } const b = main.clean(x); await main.openP(b); app.toast(`${b.name} is open`); return; }
    let set; try { set = await kit.open(given); } catch (e) { throw new Error(`This zip cannot be read: ${e.message}`); } await bring(set);
  } catch (e) { app.closeSheet(); app.toast(e.message); }
}

async function bring(set) {
  for (let l; (l = kit.designs(set));) set = l[await choose(`<h2>Which design?</h2><p>${esc(set.dir ? base(set.dir) : set.name || 'This')} holds several designs. Pick one now; import it again for another.</p>${l.map((x, i) => `<button class="li" data-act="choose" data-v="${i}"><span><b>${esc(base(x.dir)) || 'In no folder'}</b><small>${n(x.n, 'file')}</small></span></button>`).join('')}`)].set;
  const p = kit.sorted(set); if (!p.files.length) { if (!set.zip && (set.pins.length || set.files.some(f => isData(f.name)))) return add(set); throw new Error(p.foreign.length ? `That is ${foreign(p.foreign[0])}: this app reads ${reads}` : `There is no ${reads} in it`); }
  const { sure, list } = kit.boardsFor(set), near = list.filter(x => x.score > list[0].score - 3).slice(0, 8), here = board();
  const id = sure || (near.length ? await choose(`<h2>Which board is it for?</h2><p>Its pin file does not say. These are the likeliest.</p><div class="boards">${main.cards(near.map(x => BOARDS[x.id]), 'choose')}</div>${near.some(x => x.id === here.id) ? '' : `<button class="big soft" data-act="choose" data-v="${here.id}">None of these: use the ${esc(here.name)}</button>`}`) : here.id);
  const entry = list.find(x => x.id === id) || { id, pins: {} }, { top, bits, pins } = kit.placed((await main.check(p.files)).tops || [], entry, bitsOf, set.silinx?.top), first = f => (top && f.name === top.file ? 0 : isData(f.name) ? 2 : 1), { board: _, ...blank } = main.blank();
  await main.openP({ ...blank, ...(id !== FIRST && { board: id }), name: main.free(String(p.name || 'Project').slice(0, 60)), files: p.files.sort((a, b) => first(a) - first(b)), ...(top && { prefer: top.name }), ...(entry.file && { given: pins }) });
  if (!set.zip && !entry.file && !p.missing.length && !p.foreign.length && !p.left.length) { app.toast(`${B.name} is open`); return; }
  const bad = (B.diags || []).filter(d => d.severity === 'error'), hit = bits.filter(b => pins[b]).length, rest = bits.length - hit, say = (t, cls = '') => `<p${cls && ` class="${cls}"`}>${t}</p>`;
  app.sheet(`<h2>${esc(B.name)} is in</h2>${say(`${n(p.files.length, 'file')}, on the <b>${esc(board().name)}</b>${list.length ? '' : ', the board you had open: nothing in it names one'}.`)}
    ${!top ? say('No module in it goes on a board by itself.') : entry.file ? say(`${hit === bits.length ? `All ${bits.length} signals have` : `${hit} of ${bits.length} signals have`} the pins of <code>${esc(base(entry.file))}</code>.${rest ? ` ${rest === 1 ? 'The other got its pin' : 'The others got theirs'} by name: look under Bench, Pins.` : ''}`) : say('It came with no pin file, so its signals got pins by their names. Look under Bench, Pins.')}
    ${p.missing.length ? say(`Missing: ${some(p.missing.map(m => m.name))}. ${p.missing.some(m => !m.sure) && !p.missing.some(m => m.sure) ? 'It may be needed to run.' : 'It cannot run without.'} Import that file alone and it joins this project.`, 'warn') : ''}
    ${bad.length > p.missing.length ? say(`${n(bad.length, 'problem')} in the code. The first: ${esc(bad[0].message)}`, 'warn') : ''}
    ${p.foreign.length ? say(`Left out: ${some(p.foreign.map(base))}. That is ${foreign(p.foreign[0])}; this app reads ${reads}.`, bad.length ? 'warn' : '') : ''}
    ${p.left.length ? `<details><summary>Not needed, left out<small>${p.left.length}</small></summary><p>${p.left.slice(0, 200).map(x => esc(x)).join('<br>')}</p></details>` : ''}
    <button class="big" data-act="${bad.length ? 'seebad' : 'seein'}">${bad.length ? 'See the first problem' : 'See the code'}</button><button class="big soft" data-act="boards">Change the board</button>`);
}

/** A pin file or a memory's file on its own: for the open project. */
async function add(set) {
  const data = set.files.filter(f => isData(f.name)), pf = set.pins.find(f => board().family.pinsExt === f.name.split('.').pop().toLowerCase()), names = [...data, ...(pf ? [pf] : [])].map(f => base(f.name));
  if (!names.length) throw new Error(`The ${board().name} takes a .${board().family.pinsExt} pin file`);
  await choose(`<h2>Add to ${esc(B.name)}?</h2><p>${some(names)} ${names.length > 1 ? 'hold' : 'holds'} no code, so ${names.length > 1 ? 'they join' : 'it joins'} the open project.${pf ? ' Its signals move to the pins of that file.' : ''}</p><button class="big" data-act="choose">Add</button><button class="big soft" data-act="close">Cancel</button>`);
  for (const f of data) { const old = B.files.find(o => base(o.name).toLowerCase() === base(f.name).toLowerCase()); if (old) old.text = f.text; else B.files.push({ name: base(f.name), text: f.text }); }
  if (pf) { app.remember(); B.given = kit.placed([], { id: board().id, pins: kit.pinsOf(pf) }, bitsOf).pins; B.pins = assign(B.ports, B.given, board()); }
  touch(); bench.draw(); app.tree(); await app.check(true); app.rewire(); app.toast(pf ? `${allBits().filter(x => B.given[x.b]).length} signals have the pins of ${base(pf.name)}` : `${names[0]} is in ${B.name}`);
}

/** What another app handed over (Android's Open with, Share): asked of the phone, fetched from it. */
export function given() { const l = JSON.parse(phone?.given?.() || '[]'); if (l.length) take(l.map((f, i) => ({ ...f, arrayBuffer: async () => { const r = await fetch(`in/${i}`); if (!r.ok) throw new Error(`${f.name} cannot be opened`); return r.arrayBuffer(); } }))); }
export const acts = { choose: d => { app.closeSheet(); next?.(d.v); next = null; }, seebad: () => { app.closeSheet(); app.problem(); }, seein: () => { app.closeSheet(); app.tab('code'); } };
