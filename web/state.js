// What every screen shares: the app's state S, the open project B, the run R, and small helpers. The screens call each other through `app`.
import { assign, boardOf } from '../boards/index.js';
import { PARTS, legDir } from '../parts/index.js';
import { bitsOf } from '../engine/ports.js';
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const app = {};
export const S = { tab: 'bench', view: 'bench', cur: null, keys: 'own', sound: true };
export let B = null;
export const setB = b => { B = b; };
/** The open project's board. */
export const board = () => boardOf(B?.board);
/** on: running; starting; f: the last frame; info: what the engine said of the design; test: a test bench's result. */
export const R = { on: false, starting: false, f: null, info: null, test: null };
export const phone = globalThis.Phone || null;   // (the Android app's own functions, none in a browser)
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* not here */ } };

// ---- the bench's questions
export const title = p => PARTS[p.type].title?.(p) ?? PARTS[p.type].name;
export const lower = s => s.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
export const portAt = pin => (pin ? Object.keys(B.pins).find(k => B.pins[k] === pin) : undefined);
/** Where a leg's wire ends, through the other parts' legs it goes to: a pin, a rail ('=0', '=1'), another leg ('#id.leg'); none: undefined. */
export const endOf = key => { let k = key; for (let n = 0; n < 99; n++) { const v = B.links[k]; if (!v) break; if (v[0] !== '#') return v; k = v.slice(1); } return k === key ? undefined : `#${k}`; };
export const pinOf = key => { const e = endOf(key); return e && !/^[#=]/.test(e) ? e : undefined; };
export const sigOf = (p, leg) => portAt(pinOf(`${p.id}.${leg}`));
export const labelOf = (p, leg) => PARTS[p.type].label?.(leg) ?? leg;
export const legAt = key => { const i = key.indexOf('.'), p = B.parts.find(q => String(q.id) === key.slice(0, i)), l = key.slice(i + 1); return p && l in PARTS[p.type].legs ? { p, l, key } : null; };
/** Can two parts' legs be joined: not when both drive. */
/** A wire's name: its signal's, else the leg it comes from (':3.OUT', engine/graft.js) or the pin. */
export const netName = n => { if (n[0] !== ':') return n; const x = legAt(n.slice(1)); return x ? `${title(x.p)} ${labelOf(x.p, x.l)}` : printed(n.slice(1)); };
export const joins = (a, b) => a.key !== b.key && !(legDir(a.p.type, a.l) === 'in' && legDir(b.p.type, b.l) === 'in');
/** A leg's own wire taken off: what drives keeps the legs that go to it. */
export const unlink = x => { if (legDir(x.p.type, x.l) === 'in' && B.links[x.key]) delete B.links[x.key]; else cut(x.key); };
/** Taken off: the legs that went to this one go where it went, else to the first of them. */
export function cut(key) {
  const to = B.links[key]; delete B.links[key]; let first = to; const l = Object.keys(B.links).filter(k => B.links[k] === `#${key}`);
  for (const k of l) { if (first) B.links[k] = first; else delete B.links[k]; first ||= `#${k}`; }
}
export const allBits = () => B.ports.flatMap(p => bitsOf(p).map(b => ({ b, dir: p.dir })));
export const bitDir = b => B.ports.find(p => bitsOf(p).includes(b))?.dir;
/** Can that leg go with that port: a part the design drives with an output, one it reads with an input, an open wire with either; a probe with any but the clock. */
export const agree = (type, leg, b) => { const d = bitDir(b), l = legDir(type, leg); return l === 'any' ? !!b && b !== clock() : !b || d === 'inout' || l === 'io' || d === l; };
export const legsAll = () => B.parts.flatMap(p => Object.keys(PARTS[p.type].legs).map(l => ({ p, l, key: `${p.id}.${l}` })));
export const clock = () => portAt(board().clock?.pin);
export const onBench = pin => board().free.includes(pin);
/** A pin as the board has it printed: 'pin 73', 'JA1', 'LED0'. */
export const where = pin => { const h = board().header.find(p => p.id === pin), g = h?.g ?? board().onboard[pin]?.label ?? pin; return /^\d+$/.test(g) || (!h && !board().onboard[pin]) ? `pin ${g}` : g; }, printed = pin => (pin ? where(pin).replace(/^p/, 'P') : 'No pin');
/** A part of the bench's, or the board's own, by its name. */
export const partOf = id => B.parts.find(q => String(q.id) === String(id)) || board().parts.find(q => q.id === id);
/** The ports of the code as they are now: the pins follow (given: those a pin file brought in says, for ports yet to come too). */
export function setPorts(ports) { if (JSON.stringify(ports) === JSON.stringify(B.ports)) return false; B.ports = ports; B.pins = assign(ports, { ...Object.fromEntries(Object.entries(B.given || {}).filter(([, p]) => !portAt(p))), ...B.pins }, board(), new Set(Object.values(B.wires || {}))); return true; }
export const freeBits = (type, leg) => { const used = new Set(Object.values(B.links)); return allBits().filter(x => agree(type, leg, x.b) && B.pins[x.b] && onBench(B.pins[x.b]) && !used.has(B.pins[x.b])).map(x => x.b); };

// ---- kept on the phone
const K = 'fpga:';
export const list = () => Object.keys(localStorage).filter(k => k.startsWith(`${K}p:`)).map(k => { try { return JSON.parse(localStorage[k]); } catch { return null; } }).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0));
export const read = id => { try { return JSON.parse(localStorage[`${K}p:${id}`]); } catch { return null; } };
export function write(b) { try { localStorage[`${K}p:${b.id}`] = JSON.stringify(b); return true; } catch { app.toast?.('No room left on the phone to save this'); return false; } }
export const erase = id => localStorage.removeItem(`${K}p:${id}`);
let t = 0; export const flush = () => { clearTimeout(t); t = 0; if (B) write(B); localStorage[`${K}s`] = JSON.stringify(S); };
export const touch = () => { if (B) B.at = Date.now(); if (!t) t = setTimeout(flush, 300); };
export function loadS() { try { Object.assign(S, JSON.parse(localStorage[`${K}s`] || '{}')); } catch { /* as new */ } }
// The last build of each project, too large for the above.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('fpga', 1); r.onupgradeneeded = () => r.result.createObjectStore('fs'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const io = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const q = f(d.transaction('fs', mode).objectStore('fs')); q.onsuccess = () => { ok(q.result); d.close(); }; q.onerror = () => no(q.error); }); };
export const keepBuild = (id, v) => io('readwrite', s => s.put(v, id)).catch(() => {}), readBuild = id => io('readonly', s => s.get(id)).catch(() => null), dropBuild = id => io('readwrite', s => s.delete(id)).catch(() => {});
