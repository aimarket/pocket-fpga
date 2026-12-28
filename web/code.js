// The code: the project's files, an editor made of coloured lines under a clear text area, keys made for Verilog.
import { $, B, R, S, app, buzz, esc, touch } from './state.js';
import { peek } from './bench.js';
const src = $('#src'), LH = 24, KW = 'module endmodule input output inout wire reg logic integer genvar localparam parameter assign always initial posedge negedge begin end if else case casez endcase default for while repeat generate endgenerate function endfunction task endtask signed or and not always_ff always_comb'.split(' '), KWS = new Set(KW);
const TOK = /(\/\*.*?(?:\*\/|$)|\/\/.*)|("(?:[^"\\]|\\.)*"?)|(\d*'s?[bodhBODH][\da-fA-F_xXzZ?]+|\b\d[\d_]*(?:\.\d+)?\b)|([$`]?[A-Za-z_]\w*)|([&<>])/g;
let cur = 0, lines = [], html = [], inC = [], go = -1, shift = false, num = false, past = [], ahead = [], typing = false;
export const errs = () => B.diags || [];
const errors = () => errs().filter(d => d.severity === 'error');
export const file = () => B.files[cur] || B.files[0], isBench = f => /\binitial\b/.test(f.text) && /module\s+\w+\s*(\(\s*\))?\s*;/.test(f.text);

// ---- colour, line by line: only the lines that changed are made again
function paint(l, open) {
  let pre = ''; if (open) { const e = l.indexOf('*/'); if (e < 0) return [`<span class="c">${esc(l)}</span>`, true]; pre = `<span class="c">${esc(l.slice(0, e + 2))}</span>`; l = l.slice(e + 2); }
  let last = false; const s = l.replace(TOK, (m, c, q, n, w, x) => { if (c) last = c.startsWith('/*') && !c.endsWith('*/'); return c ? `<span class="c">${esc(c)}</span>` : q ? `<span class="n">${esc(q)}</span>` : n ? `<span class="n">${esc(n)}</span>` : w ? (KWS.has(w) ? `<span class="k">${w}</span>` : /^[$`]/.test(w) ? `<span class="y">${esc(w)}</span>` : w) : esc(x); }); return [pre + s, last];
}
function show() {
  const ls = src.value.split('\n'), hl = $('#hl'), at = caretLine(), bad = new Map(errs().filter(d => d.file === file().name).reverse().map(d => [d.line - 1, d.severity])); let open = false;
  ls.forEach((l, i) => {
    let h = html[i]; if (lines[i] !== l || inC[i] !== open || h === undefined) { const [t, o] = paint(l, open); h = t; inC[i] = open; html[i] = h; inC.next ||= []; inC.next[i] = o; } open = inC.next[i];
    const cls = i === go ? 'go' : bad.has(i) && !(typing && i === at) ? (bad.get(i) === 'error' ? 'bad' : 'warn') : ''; let el = hl.children[i]; if (!el) { el = document.createElement('div'); hl.append(el); }
    if (el.h !== h) { el.innerHTML = h || ' '; el.h = h; } if (el.className !== cls) el.className = cls;
  });
  while (hl.children.length > ls.length) hl.lastChild.remove(); if (lines.length !== ls.length) $('#nums').textContent = ls.map((_, i) => i + 1).join('\n'); lines = ls; html.length = inC.length = ls.length; if (inC.next) inC.next.length = ls.length;
}
const caretLine = () => src.value.slice(0, src.selectionStart).split('\n').length - 1;
/** The text changed: kept, coloured, checked. */
function edited() { file().text = src.value; go = -1; show(); touch(); suggest(); chromeCode(); app.check(); }
/** The open file on the screen (n: another one). */
export function open(n = cur) { cur = Math.min(n, B.files.length - 1); lines = []; html = []; inC = []; $('#hl').innerHTML = ''; past = []; ahead = []; src.value = file().text; show(); tabs(); chromeCode(); app.chrome(); }
export function diagnosed() { if (S.tab === 'code') show(); chromeCode(); }
function tabs() { const t = $('#files'); t.innerHTML = B.files.map((f, i) => `<button data-act="file" data-v="${i}" class="${i === cur ? 'on' : ''}">${esc(f.name)}</button>`).join('') + '<button data-act="newfile" aria-label="Add a file">＋</button>'; t.querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }

// A missing ; shows up where the next word stands: found on the line it belongs to.
function fixOf(d) {
  if (!d || !/expected ';'/.test(d.message)) return null; const f = B.files.find(x => x.name === d.file); if (!f) return null; const ls = f.text.split('\n');
  for (let i = d.line - 1; i >= Math.max(0, d.line - 6); i--) { const t = ls[i].replace(/\/\/.*/, '').trimEnd(); if (i === d.line - 1 && !/after/.test(d.message)) continue; if (t.trim()) return /[;,({]$|\b(begin|end|else)$/.test(t) ? null : { i, file: f }; } return null;
}
export function fix() { const x = fixOf(errors()[0]); if (!x) return; const n = B.files.indexOf(x.file); if (n !== cur) open(n); remember(); const ls = src.value.split('\n'); ls[x.i] = ls[x.i].replace(/(\s*\/\/.*)?$/, m => `;${m}`); src.value = ls.join('\n'); edited(); buzz(10); }
export function chromeCode() {
  const d = errors()[0], bar = $('#errbar'), x = fixOf(d), line = x ? x.i + 1 : d?.line, here = d?.file === file().name; bar.hidden = !d || (typing && here && Math.abs(caretLine() - line + 1) <= 1);
  if (d) bar.innerHTML = `<span>${here ? '' : `${esc(d.file)}, `}Line ${line}: ${esc(x ? 'a ; is missing at the end' : d.message)}</span>${x ? '<button data-act="fix">Fix it</button>' : '<button data-act="problem">Show</button>'}`;
  const g = $('.sug .go'); if (g) { g.classList.toggle('stop', R.on); g.innerHTML = R.on ? '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'; }
}
export function problem() { const d = errors()[0] || errs()[0]; if (!d) { app.toast('No problems found'); return; } if (S.tab !== 'code') app.tab('code'); const n = B.files.findIndex(f => f.name === d.file); if (n >= 0 && n !== cur) open(n); toLine(d.line - 1); if (d.severity !== 'error') app.toast(d.message); }
export const toLine = i => { $('#edwrap').scrollTop = Math.max(0, i * LH - 90); $('#edwrap').scrollLeft = 0; };
/** Where a signal gets its value, or is read. */
export function seeIn(name) { app.tab('code'); const at = (f, re) => f.text.split('\n').findIndex(q => re.test(q.replace(/\/\/.*/, '')) && !/^\s*(input|output|inout)\b/.test(q)); for (const re of [new RegExp(`\\b${name}\\b[^=]*<?=[^=]`), new RegExp(`\\b${name}\\b`)]) for (const f of B.files) { const i = at(f, re); if (i >= 0) { open(B.files.indexOf(f)); go = i; show(); toLine(i); return; } } }
/** A port added at the end of the top module's list. */
export function addPort(dir) {
  const f = B.files.find(x => new RegExp(`\\bmodule\\s+${B.top || 'top'}\\b`).test(x.text)); if (!f) { app.toast('Write a module first'); return; }
  const m = new RegExp(`(\\bmodule\\s+${B.top || 'top'}\\b[^;]*?)(\\s*)\\)\\s*;`).exec(f.text); if (!m) return; const base = dir === 'output' ? 'out' : 'in', used = new Set(B.ports.map(p => p.name)); let n = 0; while (used.has(`${base}${n}`)) n++;
  const head = m[1].replace(/(\s*\/\/[^\n]*)?$/, c => `${B.ports.length ? ',' : ''}${c}`), name = `${base}${n}`; f.text = `${f.text.slice(0, m.index)}${head}\n  ${dir} wire ${name}\n);${f.text.slice(m.index + m[0].length)}`; touch(); app.check(true); app.toast(`${name} added to the code`);
}

// ---- typing
function remember() { past.push([src.value, src.selectionStart]); if (past.length > 300) past.shift(); ahead = []; app.chrome(); }
export function undo() { const h = past.pop(); if (!h) { app.toast('Nothing to undo'); return; } ahead.push([src.value, src.selectionStart]); src.value = h[0]; src.selectionStart = src.selectionEnd = h[1]; edited(); app.chrome(); }
export const canUndo = () => past.length > 0;
function caretView() { const b = src.value.slice(0, src.selectionStart).split('\n'), y = 8 + (b.length - 1) * LH, w = $('#edwrap'), x = b[b.length - 1].length * 7.05 + 40; if (y < w.scrollTop + 30) w.scrollTop = y - 60; else if (y > w.scrollTop + w.clientHeight - 60) w.scrollTop = y - w.clientHeight + 90; if (x > w.scrollLeft + w.clientWidth - 40) w.scrollLeft = x - w.clientWidth + 80; else if (x < w.scrollLeft + 60) w.scrollLeft = Math.max(0, x - 80); }
function put(t, back = 0, cut = 0) { const a = src.selectionStart, b = src.selectionEnd; remember(); src.setRangeText(t, Math.max(0, a - cut), b, 'end'); if (back) src.selectionStart = src.selectionEnd = src.selectionStart - back; edited(); caretView(); }
src.addEventListener('beforeinput', remember); src.addEventListener('input', () => { edited(); caretView(); });
src.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); put('  '); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); } });
src.addEventListener('focus', () => { typing = true; $('#kb').hidden = false; $('nav').hidden = true; $('#phone').classList.add('typing'); keyboard(); setTimeout(caretView, 60); });
src.addEventListener('blur', () => { typing = false; $('#kb').hidden = true; $('nav').hidden = false; $('#phone').classList.remove('typing'); show(); chromeCode(); });
document.addEventListener('selectionchange', () => { if (document.activeElement === src) { suggest(); chromeCode(); } });
const SNIP = [['always @', 'always @(posedge clk) begin\n    |\n  end'], ['if', 'if (|) begin\n    end'], ['assign', 'assign | = ;'], ['reg', 'reg [7:0] | = 0;'], ['wire', 'wire [7:0] |;'], ['case', 'case (|)\n      default: ;\n    endcase'], ['begin end', 'begin\n      |\n    end'], ['output', 'output wire |'], ['input', 'input  wire |']];
const word = () => (/[$`]?[A-Za-z_]\w*$/.exec(src.value.slice(0, src.selectionStart)) || [''])[0];
let shown = '';
function suggest() {
  const el = $('#sg'); if (!el) return; const w = word(); let h = SNIP.map(([l], i) => `<button data-snip="${i}">${esc(l)}</button>`).join('');
  if (w) { const seen = {}; for (const f of B.files) for (const x of f.text.replace(/\/\/.*/g, '').match(/\b[A-Za-z_]\w*\b/g) || []) if (!KWS.has(x)) seen[x] = (seen[x] || 0) + 1; const ids = Object.keys(seen).filter(x => x !== w || seen[x] > 1).sort((a, b) => seen[b] - seen[a]), sys = ['$display', '$finish', '$signed', '$clog2', '$readmemh', '$time', '$dumpvars', '$random'], m = [...new Set([...ids, ...KW, ...(w[0] === '$' ? sys : [])])].filter(x => x !== w && x.toLowerCase().startsWith(w.toLowerCase())).slice(0, 8); if (m.length) h = m.map(x => `<button data-word="${esc(x)}">${esc(x)}</button>`).join(''); }
  if (h !== shown || !el.firstChild) { el.innerHTML = h; el.scrollLeft = 0; shown = h; }
}
const bk = '<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6"/></svg>';
function keyboard() {
  const own = S.keys === 'own', k = c => `<button data-k="${esc(c)}">${esc(shift ? c.toUpperCase() : c)}</button>`, r = num ? ['1234567890', '+-*/%<>=!', '&|^~?#"'] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  $('#kb').innerHTML = `<div class="sug"><button class="hide" data-key="hide" aria-label="Hide keys"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div id="sg"></div><button class="go" data-key="run" aria-label="Run or stop"></button></div><div class="sym">${[';', '<=', '=', '(', ')', '[', ']', ':', "'", ',', '{', '}', '&', '|', '^', '~', '!', '?', '@', '+', '-', '<', '>', '//', '$', '"'].map(c => `<button data-k="${esc(c)}">${esc(c)}</button>`).join('')}<button data-key="sys" class="wide">${own ? 'Use phone keyboard' : 'Use these keys'}</button></div>${own ? `<div class="row">${[...r[0]].map(k).join('')}</div><div class="row mid">${[...r[1]].map(k).join('')}</div><div class="row"><button class="w" data-key="shift" aria-label="Shift">${num ? '' : `<svg viewBox="0 0 24 24" ${shift ? 'style="fill:currentColor"' : ''}><path d="M12 4l8 9h-4v6H8v-6H4z"/></svg>`}</button>${[...r[2]].map(k).join('')}<button class="w" data-key="back" aria-label="Delete">${bk}</button></div><div class="row"><button class="w" data-key="num">${num ? 'abc' : '123'}</button><button data-k="_">_</button><button class="sp" data-key="space">slide to move the cursor</button><button data-k=".">.</button><button class="w" data-key="enter" aria-label="New line"><svg viewBox="0 0 24 24"><path d="M19 6v7H6M10 9l-4 4 4 4"/></svg></button></div>` : ''}`;
  shown = ''; suggest(); chromeCode();
}
let rep = 0; const stopRep = () => clearTimeout(rep);
$('#kb').addEventListener('mousedown', e => e.preventDefault());
$('#kb').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.closest('.sym,#sg')) return; e.preventDefault(); key(b, e); });   // (the strips scroll: theirs act on click)
$('#kb').addEventListener('click', e => { const b = e.target.closest('.sym button,#sg button'); if (b) key(b, e); });
function backspace() { const a = src.selectionStart, z = src.selectionEnd; if (a !== z) put(''); else if (a) { const s = /(^|\n)( +)$/.exec(src.value.slice(0, a)); put('', 0, s && s[2].length % 2 === 0 ? 2 : 1); } }
function key(b, e) {
  const d = b.dataset; src.focus({ preventScroll: true }); buzz(4);
  if (d.k) { put(shift ? d.k.toUpperCase() : d.k); if (shift) { shift = false; keyboard(); } return; }
  if (d.word) { put(d.word, 0, word().length); return; }
  if (d.snip) { const t = SNIP[d.snip][1], i = t.indexOf('|'); put(t.replace('|', ''), t.length - 1 - i); return; }
  if (d.key === 'back') { backspace(); const again = () => { backspace(); rep = setTimeout(again, 55); }; stopRep(); rep = setTimeout(again, 420); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, stopRep, { once: true }); return; }
  if (d.key === 'enter') { const l = src.value.slice(0, src.selectionStart).split('\n').pop(), ind = /^ */.exec(l)[0]; put(`\n${ind}${/(\bbegin(\s*:\s*\w+)?|\()\s*$/.test(l) ? '  ' : ''}`); return; }
  if (d.key === 'space') { let x0 = e.clientX, moved = false; b.setPointerCapture(e.pointerId); const mv = q => { const n = Math.trunc((q.clientX - x0) / 9); if (n) { moved = true; x0 += n * 9; const c = Math.min(src.value.length, Math.max(0, src.selectionStart + n)); src.setSelectionRange(c, c); caretView(); } }, end = q => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); if (!moved && q.type === 'pointerup') put(' '); }; b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); return; }
  if (d.key === 'shift') { if (!num) shift = !shift; keyboard(); } else if (d.key === 'num') { num = !num; shift = false; keyboard(); } else if (d.key === 'sys') { S.keys = S.keys === 'own' ? 'sys' : 'own'; touch(); keys(); src.blur(); setTimeout(() => src.focus(), 60); } else if (d.key === 'hide') src.blur(); else if (d.key === 'run') app.run();
}
export const keys = () => { src.inputMode = S.keys === 'own' ? 'none' : 'text'; };
export const away = () => { if (document.activeElement === src) src.blur(); };
export const refresh = () => { peek(); chromeCode(); };
