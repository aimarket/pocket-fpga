// What every screen shares: the app's state S, the open project B, the run R, and small helpers. The screens call each other through `app`.
import { FREE, PARTS, assign, bitsOf, legDir } from '../engine/board.js';
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const app = {};
export const S = { tab: 'bench', view: 'bench', cur: null, keys: 'own', sound: true, done: {} };
export let B = null;
export const setB = b => { B = b; };
/** on: running; starting; f: the last frame; info: what the engine said of the design; test: a test bench's result. */
export const R = { on: false, starting: false, f: null, info: null, test: null };
export const phone = globalThis.Phone || null;   // (the Android app's own functions, none in a browser)
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* not here */ } };

// ---- the bench's questions
export const COL = { red: ['#ff3b30', '#7c2320'], yellow: ['#ffc400', '#80691c'], green: ['#25d366', '#1d5c35'], blue: ['#3d9bff', '#1f4a7d'], white: ['#ffffff', '#a7adb3'] };
export const title = p => (p.type === 'led' ? `${p.color[0].toUpperCase()}${p.color.slice(1)} LED` : PARTS[p.type].name);
export const lower = s => s.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
export const portAt = pin => (pin ? Object.keys(B.pins).find(k => B.pins[k] === pin) : undefined);
export const sigOf = (p, leg) => portAt(B.links[`${p.id}.${leg}`]);
export const allBits = () => B.ports.flatMap(p => bitsOf(p).map(b => ({ b, dir: p.dir })));
export const bitDir = b => B.ports.find(p => bitsOf(p).includes(b))?.dir;
/** Can that leg go with that port: a part the design drives with an output, one it reads with an input, an open wire with either; a probe with any but the clock. */
export const agree = (type, leg, b) => { const d = bitDir(b), l = legDir(type, leg); return l === 'any' ? !!b && b !== clock() : !b || d === 'inout' || d === l; };
export const legsAll = () => B.parts.flatMap(p => Object.keys(PARTS[p.type].legs).map(l => ({ p, l, key: `${p.id}.${l}` })));
export const clock = () => portAt('4');
export const onBench = pin => FREE.includes(pin);
export const printed = pin => (pin ? `Pin ${pin}` : 'No pin');
/** The ports of the code as they are now: the pins follow. */
export function setPorts(ports) { if (JSON.stringify(ports) === JSON.stringify(B.ports)) return false; B.ports = ports; B.pins = assign(ports, B.pins); return true; }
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
