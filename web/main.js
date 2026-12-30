// The app: its projects, the engine's workers, the run, and what every button does.
import * as st from './state.js';
import * as bench from './bench.js';
import * as code from './code.js';
import * as waves from './waves.js';
import * as make from './make.js';
import * as scope from './scope.js';
import { dark, paint } from './parts.js';
import { SAMPLES } from './samples.js';
import { PARTS } from '../engine/board.js';
import { TIMEBASES } from '../../Silinx/core/scope.js';
const { $, $$, B: _, R, S, app, buzz, esc, phone, touch } = st, B = () => st.B, legs = p => Object.keys(PARTS[p.type].legs);

// ---- the workers: one checks, one runs, one is Yosys
function worker(url) {
  const w = new Worker(url, { type: 'module' }), wait = new Map(); let n = 0;
  w.onmessage = ({ data: m }) => { const q = wait.get(m.id); if (!q) return; wait.delete(m.id); if (m.error !== undefined) q.no(new Error(m.error)); else q.ok(m.ok); };
  w.onerror = e => { for (const q of wait.values()) q.no(new Error(e.message || 'The engine stopped')); wait.clear(); };
  return { w, ask: (what, args = {}, move = []) => new Promise((ok, no) => { const id = ++n; wait.set(id, { ok, no }); w.postMessage({ id, do: what, ...args }, move); }), end: () => w.terminate() };
}
const checker = worker('bench.js'), runner = worker('bench.js'), yosys = new Worker('tools.js', { type: 'module' }); let warm = false;
const serve = port => yosys.postMessage({ serve: port }, [port]);
{ const c = new MessageChannel(); serve(c.port1); runner.w.postMessage({ do: 'yosys', port: c.port2 }, [c.port2]); }
yosys.onmessage = ({ data: m }) => { if ('warm' in m) { warm = true; if (!m.warm) console.error(m.error); chrome(); } };
app.engine = (what, args) => runner.ask(what, args);

// ---- the checks as one types
const errors = () => (B().diags || []).filter(d => d.severity === 'error');
let ct = 0, seq = 0;
async function check() {
  clearTimeout(ct); ct = 0; const b = B(), n = ++seq; let r; try { r = await checker.ask('check', { files: b.files, prefer: b.prefer }); } catch (e) { r = { diags: [{ file: b.files[0].name, line: 1, severity: 'error', message: e.message }], ports: [], benches: [] }; }
  if (n !== seq || b !== B()) return; b.diags = r.diags; b.benches = r.benches; b.tops = r.tops; let moved = false;
  if (!errors().length && r.top) { b.top = r.top; moved = rename(b, r.ports) || moved; moved = st.setPorts(r.ports) || moved; if (b.wires) { for (const [k, bit] of Object.entries(b.wires)) if (b.pins[bit]) b.links[k] = b.pins[bit]; delete b.wires; moved = true; } } else if (!errors().length) { b.top = null; }
  if (moved) { touch(); bench.draw(); } code.diagnosed(); chrome(); fresh();
}
app.check = now => { if (now) return check(); clearTimeout(ct); ct = setTimeout(check, 160); };
/** A port with another name in place of one that is gone: it keeps its pins. */
function rename(b, ports) { const gone = b.ports.filter(p => !ports.some(q => q.name === p.name)), news = ports.filter(q => !b.ports.some(p => p.name === q.name)); let did = false; for (const q of news) { const i = gone.findIndex(p => p.dir === q.dir && p.w === q.w); if (i < 0) continue; const [p] = gone.splice(i, 1); for (const [k, pin] of Object.entries(b.pins)) if (k === p.name || k.startsWith(`${p.name}[`)) { b.pins[q.name + k.slice(p.name.length)] = pin; delete b.pins[k]; did = true; } } return did; }

// ---- the run
const text = () => JSON.stringify([B().top, B().files.map(f => f.text)]);
const wiring = () => { const b = B(); return { pins: b.pins, parts: b.parts, links: b.links, baud: b.baud || 115200, state: b.state, signals: b.signals }; };
let again = 0;
async function start(quiet) {
  if (R.starting) return; if (ct) await check(); const b = B();
  if (errors().length) { app.problem(); return; } if (!b.top) { app.toast('Write a module with ports first'); return; }
  R.starting = true; if (!quiet) bench.unselect(); chrome(); const src = text();
  try {
    const info = await app.engine('start', { design: { files: b.files, top: b.top, ports: b.ports }, bench: wiring() }); if (b !== B()) return;
    Object.assign(R, { on: true, info, f: null, s: {}, last: {}, tx: '', src, test: null }); if (!quiet) { waves.fresh('run'); app.done('run'); buzz(15); } if (S.tab === 'waves') waves.enter(); t0 = performance.now(); if (!looping) loop();
  } catch (e) { if (quiet) app.toast(e.message.split('\n')[0]); else { stop(); app.sheet(`<h2>This cannot run here</h2><p>${esc(e.message.split('\n')[0])}</p>${/no model of|port named/.test(e.message) ? '<p>The bench runs plain Verilog and Gowin’s PLL. Other blocks of Gowin’s own only work on the real board.</p>' : ''}`); } } finally { R.starting = false; bench.deck(); code.refresh(); chrome(); if (!quiet) bench.draw(); }
}
function stop() { if (R.on) app.engine('look', { on: true }).catch(() => {}); R.on = false; clearTimeout(again); for (const p of B().parts) if (!/switch|dip/.test(p.type)) delete B().state[p.id]; delete B().state.s1; delete B().state.s2; dark(); hush(); bench.draw(); code.refresh(); chrome(); if (S.tab === 'waves') waves.enter(); }
/** The code changed and reads well while it runs: run it anew. */
function fresh() { clearTimeout(again); if (R.on && !errors().length && B().top && R.src !== text()) again = setTimeout(() => R.on && start(true), 500); }
app.rewire = async force => { if (!R.info || !(R.on || force)) return; try { const i = await app.engine('wire', { bench: wiring() }); if (i) R.info = i; } catch (e) { app.toast(e.message); } };
app.input = (part, v) => { if (R.on) runner.w.postMessage({ do: 'set', part, v }); }; app.turn = (part, d) => { if (R.on) runner.w.postMessage({ do: 'turn', part, d }); };
let looping = false, t0 = 0, said = 0;
function loop() {
  if (!R.on) { looping = false; return; } looping = true;
  requestAnimationFrame(async t => {
    if (!R.on) { looping = false; return; } const dt = Math.min(100, Math.max(1, t - t0)); t0 = t;
    try { const f = await app.engine('tick', { dt, waves: waves.following() }); if (f && R.on) { R.f = f; if (f.d.tx) { R.tx = (R.tx + f.d.tx).slice(-4000); term(); } const { tx, ...d } = f.d; f.d = d; Object.assign(R.last, d); paint(f); scope.got(f.s); sound(); waves.got(f.waves); if (t - said > 500) { said = t; pill(); } } } catch (e) { stop(); app.toast(e.message); return; }
    loop();
  });
}

// ---- the sound
let ac = null, tone = null; function sound() {
  const hz = S.sound ? Math.max(0, ...B().parts.filter(p => p.type === 'buzzer').map(p => R.last[p.id] || 0)) : 0; if (!hz && !tone) return; ac ||= new AudioContext(); if (!tone) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); tone = { o, g }; }
  if (hz) tone.o.frequency.setTargetAtTime(hz, ac.currentTime, 0.002); tone.g.gain.setTargetAtTime(hz ? 0.05 : 0, ac.currentTime, 0.006);
}
function hush() { tone?.o.stop(); tone = null; }

// ---- what frames the screens
function pill() { const p = $('#pill'), n = errors().length, w = (B().diags || []).length - n, s = R.f?.speed ?? 1; p.className = n ? 'bad' : w && !R.on ? 'warn' : ''; p.textContent = R.starting ? (warm ? 'Starting' : 'Warming up') : n ? `${n} problem${n > 1 ? 's' : ''}` : R.on ? (s > 0.95 ? 'Running live' : `Running at ${Math.max(1, Math.round(s * 100))}%`) : w ? `${w} warning${w > 1 ? 's' : ''}` : warm ? 'No problems' : 'Warming up'; }
const onTest = () => S.tab === 'code' && !R.on && (B().benches || []).find(b => b.file === code.file().name);
function chrome() {
  if (!B()) return; $('#pname').textContent = B().name; pill(); const r = $('#run'); r.classList.toggle('stop', R.on); r.classList.toggle('busy', R.starting); r.lastElementChild.textContent = R.on ? 'Stop' : onTest() ? 'Test' : 'Run';
  for (const b of $$('nav [data-t]')) b.classList.toggle('on', b.dataset.t === S.tab); for (const b of $$('#seg button')) b.classList.toggle('on', b.dataset.v === S.view); $('#undo').disabled = !(S.tab === 'code' ? code.canUndo() : undo.length);
}
app.chrome = chrome; app.place = bench.place; app.problem = code.problem; app.run = () => { if (R.on) stop(); else { const t = onTest(); if (t) test(t.name); else start(); } };
let tt = 0; app.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1600 + m.length * 28); };
let shown = 0; app.sheet = html => { const s = $('#sheet'); if (s.hidden) shown = performance.now(); $('#toast').classList.remove('show'); s.innerHTML = html; s.hidden = $('#shade').hidden = false; s.scrollTop = 0; }; const closeSheet = app.closeSheet = () => { $('#sheet').hidden = $('#shade').hidden = true; $('#sheet').innerHTML = ''; };
app.tab = t => { code.away(); const was = S.tab; S.tab = t; for (const s of ['code', 'bench', 'waves', 'build']) $(`#${s}`).hidden = s !== t; if (was === 'waves' && t !== 'waves') waves.leave(); chrome(); touch(); if (t === 'bench') { bench.size(); bench.deck(); scope.paint(); } if (t === 'waves') waves.enter(); if (t === 'build') make.draw(); if (t === 'code') { code.open(); code.refresh(); } };
app.view = v => { S.view = v; $('#pinlist').hidden = v !== 'pins'; $('#cv').style.visibility = v === 'pins' ? 'hidden' : ''; $('#low').hidden = $('#fit').hidden = v === 'pins'; if (v === 'pins') bench.pinlist(); chrome(); };
app.done = k => { if (!S.done[k]) { S.done[k] = true; touch(); } };

// ---- undo, on the bench
let undo = []; const keepOf = b => JSON.stringify({ pins: b.pins, parts: b.parts, links: b.links });
app.remember = () => { undo.push(keepOf(B())); if (undo.length > 100) undo.shift(); chrome(); };
function back() { if (S.tab === 'code') { code.undo(); return; } const u = undo.pop(); if (!u) { app.toast('Nothing to undo'); return; } const x = JSON.parse(u); for (const k of Object.keys(x.pins)) if (!st.allBits().some(q => q.b === k)) delete x.pins[k]; for (const { b } of st.allBits()) if (!x.pins[b] && B().pins[b]) x.pins[b] = B().pins[b]; Object.assign(B(), x); bench.unselect(); touch(); bench.draw(); buzz(8); app.rewire(); chrome(); }

// ---- the projects
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), free = n => { const l = st.list().map(b => b.name); if (!l.includes(n)) return n; for (let i = 2; ; i++) if (!l.includes(`${n} ${i}`)) return `${n} ${i}`; };
const blank = () => ({ id: uid(), at: Date.now(), ports: [], pins: {}, parts: [], links: {}, state: {} });
const ofSample = k => { const s = SAMPLES[k]; return { ...blank(), name: free(s.name), files: s.files.map(([name, t]) => ({ name, text: t })), parts: structuredClone(s.parts), wires: { ...s.wires } }; };
/** A project from a file: only what one has, each of the right kind. */
function clean(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.files) || !x.files.length) throw new Error('That is not a project of this app'); const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), strs = o => Object.fromEntries(Object.entries(obj(o)).filter(([, v]) => typeof v === 'string')), num = v => Number.isInteger(v);
  const parts = (Array.isArray(x.parts) ? x.parts : []).filter(p => p && Object.hasOwn(PARTS, p.type) && num(p.id) && num(p.row) && /^[LRC]$/.test(p.side)).map(p => ({ id: p.id, type: p.type, row: p.row, side: p.side, ...(p.type === 'led' && { color: ['red', 'yellow', 'green', 'blue', 'white'].includes(p.color) ? p.color : 'red' }), ...(p.low && { low: true }), ...(p.type === 'scope' && { ...(TIMEBASES.includes(p.tdiv) && { tdiv: p.tdiv }), ...(['normal', 'single'].includes(p.mode) && { mode: p.mode }), ...(p.edge === 'fall' && { edge: 'fall' }), ...(p.src === 2 && { src: 2 }) }) }));
  return { ...blank(), name: free(String(x.name || 'Project').slice(0, 60)), files: x.files.map((f, i) => ({ name: String(f?.name || `file${i}.v`).slice(0, 60), text: String(f?.text ?? '') })), parts, pins: strs(x.pins), links: strs(x.links), ...(num(x.baud) && { baud: x.baud }) };
}
function openP(b) {
  if (R.on) stop(); if (B()) st.flush(); b.state ||= {}; for (const p of b.parts) if (!/switch|dip/.test(p.type)) delete b.state[p.id]; delete b.state.s1; delete b.state.s2; st.setB(b); S.cur = b.id; undo = []; Object.assign(R, { on: false, f: null, info: null, s: {}, test: null, last: {}, tx: '' }); scope.close(); app.engine('drop').catch(() => {}); bench.unselect(); bench.home(); waves.fresh('run'); code.open(0); bench.draw(); app.view(S.view); make.opened(); if (S.tab === 'build') make.draw(); st.flush(); chrome(); return check();
}
const ago = t => { const m = (Date.now() - t) / 60000; return m < 2 ? 'just now' : m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function projects() { st.flush(); app.sheet(`<h2>Your ideas</h2>${st.list().map(b => `<div class="li"><button class="grow" data-act="open" data-v="${b.id}"><b>${esc(b.name)}</b><small>${b.id === B().id ? 'open now' : ago(b.at)}, ${b.parts.length ? `${b.parts.length} part${b.parts.length > 1 ? 's' : ''}` : 'no parts'}</small></button><button class="use" data-act="more" data-v="${b.id}" aria-label="More for ${esc(b.name)}">More</button></div>`).join('')}<h3>Start something</h3><div class="two2">${Object.entries(SAMPLES).map(([k, s]) => `<button data-act="new" data-v="${k}"><b>${s.name}</b><small>${s.hint}</small></button>`).join('')}</div><button class="big soft" data-act="import">Open a file</button>`); }
const bye = id => { st.erase(id); make.forget(id); };
function more(id) { const b = st.read(id); app.sheet(`<h2>${esc(b.name)}</h2>${[['rename', 'Rename'], ['dup', 'Make a copy'], ['shareproj', 'Share the project'], ['del', 'Delete']].map(([a, n]) => `<button class="li ${a === 'del' ? 'red' : ''}" data-act="${a}" data-v="${id}"><span><b>${n}</b></span></button>`).join('')}`); }
let answer = null; function ask(head, value, button, then, note = '') { app.sheet(`<h2>${esc(head)}</h2>${note ? `<p>${esc(note)}</p>` : ''}<form id="askf"><input id="askq" value="${esc(value)}" aria-label="${esc(head)}" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="big">${button}</button></form>`); answer = then; const q = $('#askq'); q.focus(); q.select(); }
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'askf') { const v = $('#askq').value.trim(); if (v) { closeSheet(); answer(v); } } else if (e.target.id === 'termf') { const q = $('#termq'); if (!R.on) { app.toast('Press Run first'); return; } app.engine('type', { text: `${q.value}\n` }).then(ok => { if (!ok) app.toast('No signal listens on pin 70'); }); q.value = ''; } });

// ---- files out and in
function send(name, t, mime = 'text/plain') { if (phone) { phone.share(name, mime, t); return; } const f = new File([t], name, { type: mime }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } }
const pack = b => { const { id, at, diags, benches, tops, state, ...x } = b; return JSON.stringify({ app: 'pocket-fpga', ...x }, null, 1); }, slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'design';
$('#pickfile').addEventListener('change', async e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; closeSheet();
  try { const got = await Promise.all(fs.map(async f => { if (f.size > 2e6) throw new Error(`${f.name} is too large`); return { name: f.name, text: await f.text() }; })), p = got.find(f => /^\s*\{/.test(f.text)); let b; if (p) { let x; try { x = JSON.parse(p.text); } catch { throw new Error(`${p.name} cannot be read`); } b = clean(x); } else { const v = got.filter(f => /\bmodule\b/.test(f.text)).map(f => ({ ...f, name: /\.s?vh?$/i.test(f.name) ? f.name : `${f.name.replace(/\.\w+$/, '')}.v` })); if (!v.length) throw new Error('Pick Verilog files, or a project shared from this app'); b = { ...blank(), name: free(v[0].name.replace(/\.\w+$/, '')), files: v }; } await openP(b); app.toast(`${b.name} is open`); } catch (x) { app.toast(x.message); }
});

// ---- the serial terminal, the test benches
function term() { const o = $('#termo'); if (o) { const end = o.scrollHeight - o.scrollTop - o.clientHeight < 40; o.textContent = R.tx; if (end) o.scrollTop = o.scrollHeight; } }
const BAUD = [9600, 57600, 115200, 1000000];
function serial() { const tx = st.portAt('69'), rx = st.portAt('70'); app.sheet(`<h2>Serial terminal</h2><p>${tx ? `Hears <code>${esc(tx)}</code>` : 'Nothing talks on pin 69'}${rx ? `, talks to <code>${esc(rx)}</code>` : ''}.</p><pre id="termo"></pre><form id="termf"><input id="termq" aria-label="Text to send" placeholder="Type and send" autocapitalize="off" autocomplete="off" spellcheck="false" ${rx ? '' : 'disabled'}><button ${rx ? '' : 'disabled'}>Send</button></form><div class="chips">${BAUD.map(b => `<button class="chip ${b === (B().baud || 115200) ? 'on' : ''}" data-act="baud" data-v="${b}">${b.toLocaleString('en')}</button>`).join('')}</div>`); term(); }
let tester = null;
async function test(name) {
  if (ct) await check(); if (errors().length) { app.problem(); return; } const b = B(); tester?.end(); const w = tester = worker('bench.js'); app.sheet(`<h2>${esc(name)}</h2><p>Running the test</p><button class="big soft" data-act="close">Stop</button>`);
  try { const r = await w.ask('test', { files: b.files, top: name }); if (tester !== w || b !== B()) return; R.test = r; waves.fresh('test'); if (!$('#sheet').hidden) app.sheet(`<h2>${esc(name)}</h2><p>${r.stopped ? esc(r.stopped) : `Finished at ${waves.fmt(r.end / 1000)}`}</p><pre>${r.log.slice(-200).map(l => `<span class="${/err|warn|fatal/.test(l.kind) ? 'bad' : ''}">${esc(l.text)}</span>`).join('\n') || 'It printed nothing.'}</pre><button class="big" data-act="testwaves">See the waves</button>`); } catch (e) { if (tester === w) app.sheet(`<h2>The test stopped</h2><p>${esc(e.message)}</p>`); } finally { w.end(); if (tester === w) tester = null; }
}

// ---- the parts to add
const ICON = { led: '<path d="M12 3a6 6 0 016 6v6H6V9a6 6 0 016-6zM9 15v6M15 15v5"/>', rgb: '<path d="M12 3a6 6 0 016 6v6H6V9a6 6 0 016-6zM8 15v6M12 15v6M16 15v5"/>', bar: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 6h6M9 10h6M9 14h6M9 18h6"/>', strip: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 12h.1M10 12h.1M14 12h.1M18 12h.1" stroke-width="3.5"/>', matrix: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.1M12 8h.1M16 8h.1M8 12h.1M12 12h.1M16 12h.1M8 16h.1M12 16h.1M16 16h.1" stroke-width="3"/>', button: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="4"/>', switch: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M12 7v10"/>', dip: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9v3M11 12v3M15 9v3M18 12v3"/>', keypad: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9.3 4v16M14.6 4v16M4 9.3h16M4 14.6h16"/>', encoder: '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-4"/>', seg7: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 6h6v12H9zM9 12h6"/>', seg4: '<rect x="1" y="6" width="22" height="12" rx="2"/><path d="M5 9v6M10 9v6M15 9v6M19 9v6"/>', lcd: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h8M6 14h5"/>', oled: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15l3-5 3 3 4-5"/>', vga: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', buzzer: '<circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="1.5"/><path d="M20 8q3 4 0 8"/>', scope: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="M5 14h3V9h4v5h4V9h3"/>', servo: '<rect x="6" y="8" width="12" height="13" rx="2"/><path d="M12 12L18 3"/>' };
const GROUPS = [['Lights', ['led', 'rgb', 'bar', 'strip', 'matrix']], ['Inputs', ['button', 'switch', 'dip', 'keypad', 'encoder']], ['Displays', ['seg7', 'seg4', 'lcd', 'oled', 'vga']], ['Sound and motion', ['buzzer', 'servo']], ['Measuring', ['scope']]];
const partsSheet = () => app.sheet(`<h2>Add a part</h2>${GROUPS.map(([h, l]) => `<h3>${h}</h3><div class="grid">${l.map(t => `<button data-act="addpart" data-v="${t}"><svg viewBox="0 0 24 24">${ICON[t]}</svg>${PARTS[t].name}</button>`).join('')}</div>`).join('')}`);

// ---- the menu
const TRY = [['run', 'Press Run', 'Then flip the switch, or hold S1.'], ['wire', 'Wire a part', 'Drag from a red ring to a gold pin, or tap the ring.'], ['part', 'Add a part', 'It lands on the board and offers a signal.'], ['wave', 'Look at one clock tick', 'In Waves: pinch, or One tick.']];
const set = (a, n, v, now) => `<div class="li"><span><b>${n}</b></span><div class="chips tight">${v.map(([k, t]) => `<button class="chip ${k === now ? 'on' : ''}" data-act="${a}" data-v="${k}">${t}</button>`).join('')}</div></div>`;
const menu = () => app.sheet(`<h2>Menu</h2><button class="li" data-act="serial"><span><b>Serial terminal</b><small>Pins 69 and 70</small></span></button><button class="li" data-act="shareproj" data-v="${B().id}"><span><b>Share this project</b><small>Opens again in this app</small></span></button><button class="li" data-act="sharev"><span><b>Share the Verilog</b><small>${esc(code.file().name)}</small></span></button><button class="li" data-act="sharecst"><span><b>Share the pin list</b><small>The .cst file for Gowin’s tools</small></span></button>
  ${set('sound', 'Sound', [['1', 'On'], ['', 'Off']], S.sound ? '1' : '')}${set('theme', 'Colours', [['', 'Phone’s'], ['light', 'Light'], ['dark', 'Dark']], S.theme || '')}${set('kbd', 'Keys', [['own', 'Verilog'], ['sys', 'Phone’s']], S.keys)}
  <h3>First steps</h3><ol>${TRY.map(([k, a, b]) => `<li class="${S.done[k] ? 'ok' : ''}"><div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ol><button class="li" data-act="about"><span><b>About and licences</b><small>Version ${VERSION}, built ${BUILT}</small></span></button>`);
const theme = () => { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; phone?.bars(S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); waves.repaint(); };

// ---- the buttons
const redraw = () => { touch(); bench.draw(); app.rewire(); }, sel = () => bench.selected();
const ACT = {
  tab: d => app.tab(d.t), run: () => app.run(), view: d => app.view(d.v), projects, menu, serial, problem: () => (R.on ? app.toast(R.f && R.f.speed < 0.95 ? 'The phone cannot keep up with the board’s 27 MHz: time runs slower' : 'As fast as the real board, 27 MHz') : code.problem()), undo: back, close: () => { tester?.end(); tester = null; closeSheet(); }, parts: partsSheet, fit: bench.home,
  addpart: d => bench.addPart(d.v), link: d => { const x = bench.curLeg(); closeSheet(); bench.connect(x, B().pins[d.v]); }, unlink: () => { const x = bench.curLeg(); closeSheet(); app.remember(); delete B().links[x.key]; app.toast('Disconnected'); redraw(); },
  newport: async d => { const x = bench.curLeg(); closeSheet(); const n = code.addPort(d.v); if (!n) return; await check(); if (B().pins[n]) bench.connect(x, B().pins[n]); },
  pin: d => bench.pinSheet(d.v), assign: d => { bench.moveSignal(d.v, d.p); bench.pinSheet(d.p); }, pick: d => bench.pickPin(d.v), setpin: d => { closeSheet(); bench.moveSignal(d.n, d.v); },
  color: d => { app.remember(); sel().color = d.v; redraw(); }, low: d => { app.remember(); sel().low = !!+d.v; redraw(); }, bus: () => bench.wireBus(sel()), wiresel: () => { const p = sel(), l = legs(p)[0]; bench.legSheet({ p, l, key: `${p.id}.${l}` }); },
  delpart: () => { const p = sel(); app.remember(); B().parts = B().parts.filter(q => q !== p); for (const k of Object.keys(B().links)) if (k.startsWith(`${p.id}.`)) delete B().links[k]; delete B().state[p.id]; app.toast(`${st.title(p)} removed`); bench.unselect(); redraw(); },
  seecode: () => code.seeIn(legs(sel()).map(l => st.sigOf(sel(), l)).find(Boolean).replace(/\[.*/, '')), fix: code.fix,
  scopen: () => { const p = sel(); bench.unselect(); bench.draw(); scope.show(p.id); }, scoff: scope.close, sctime: d => scope.time(+d.v), scmode: scope.mode, scedge: scope.edge, scagain: scope.again,
  build: () => make.start(serve), stopbuild: make.stop, sharefs: () => send(make.name(), make.file()), savefs: () => { phone.save(make.name(), make.file()); },
  wprev: () => waves.jump(-1), wnext: () => waves.jump(1), win: () => waves.zoom(0.4), wout: () => waves.zoom(2.5), wall: waves.all, wtick: waves.tick, wlive: waves.followLive, signals: waves.signals, signal: d => waves.toggle(d.v), testwaves: () => { closeSheet(); app.tab('waves'); },
  file: d => { if (code.file() === B().files[d.v]) fileSheet(+d.v); else { code.open(+d.v); } }, newfile: () => ask('New file', 'new.v', 'Add', n => { n = vname(n); if (!n) return; B().files.push({ name: n, text: `module ${n.replace(/\.\w+$/, '').replace(/\W/g, '_')} (\n  input wire clk\n);\n\nendmodule\n` }); touch(); code.open(B().files.length - 1); check(); }),
  fren: d => ask('Rename the file', B().files[d.v].name, 'Rename', n => { n = vname(n, B().files[d.v]); if (!n) return; B().files[d.v].name = n; touch(); code.open(+d.v); check(); }), fdel: d => { const [f] = B().files.splice(+d.v, 1); closeSheet(); touch(); code.open(0); check(); app.toast(`${f.name} deleted`); },
  totop: d => { closeSheet(); B().prefer = d.v; touch(); check().then(() => app.toast(`${B().top} is on the board`)); },
  open: d => { closeSheet(); if (d.v !== B().id) openP(st.read(d.v)); }, more: d => more(d.v), new: d => { closeSheet(); openP(ofSample(d.v)); }, import: () => $('#pickfile').click(),
  rename: d => ask('Rename', st.read(d.v).name, 'Rename', n => { const b = d.v === B().id ? B() : st.read(d.v); b.name = n.slice(0, 60); st.write(b); chrome(); projects(); }), dup: d => { const b = st.read(d.v); closeSheet(); openP({ ...b, id: uid(), at: Date.now(), name: free(b.name) }); }, shareproj: d => { st.flush(); const b = st.read(d.v); send(`${slug(b.name)}.fpga.json`, pack(b), 'application/json'); },
  del: d => { const b = st.read(d.v); app.sheet(`<h2>Delete ${esc(b.name)}?</h2><p>Its code and its bench are gone for good.</p><button class="big danger" data-act="delyes" data-v="${d.v}">Delete</button><button class="big soft" data-act="projects">Keep it</button>`); }, delyes: d => { closeSheet(); if (d.v === B().id) { const o = st.list().find(b => b.id !== d.v); st.setB(null); bye(d.v); openP(o || ofSample('knight')); } else bye(d.v); app.toast('Deleted'); },
  sharev: () => send(code.file().name, code.file().text), sharecst: () => send(`${slug(B().name)}.cst`, make.constraints()), sound: d => { S.sound = !!d.v; if (!S.sound) hush(); touch(); menu(); }, theme: d => { S.theme = d.v; touch(); theme(); menu(); }, kbd: d => { S.keys = d.v; touch(); code.keys(); menu(); }, baud: d => { B().baud = +d.v; touch(); app.rewire(); serial(); },
  about: () => app.sheet('<h2>Pocket FPGA bench</h2><p>Made for one person’s own use, on the engines of Silinx (Pedro Maló, AGPL-3.0). It is free software under the same licence, with no warranty.</p><p>The build uses Yosys and nextpnr as packaged by YoWASP, and Project Apicula. The letters are Barlow and Inconsolata (SIL Open Font License).</p><p>Not made by, nor tied to, Sipeed or Gowin.</p><p>Nothing here uses the network.</p>'),
};
const vname = (n, self) => { n = n.replace(/[^\w.-]/g, '_'); if (!/\.s?v$/i.test(n)) n += '.v'; if (B().files.some(f => f !== self && f.name.toLowerCase() === n.toLowerCase())) { app.toast('There is a file by that name'); return null; } return n; };
const fileSheet = i => { const f = B().files[i]; app.sheet(`<h2>${esc(f.name)}</h2><button class="li" data-act="fren" data-v="${i}"><span><b>Rename</b></span></button><button class="li" data-act="sharev"><span><b>Share</b></span></button>${(B().tops || []).filter(t => t.file === f.name && t.name !== B().top).map(t => `<button class="li" data-act="totop" data-v="${esc(t.name)}"><span><b>Put ${esc(t.name)} on the board</b><small>now ${esc(B().top)}</small></span></button>`).join('')}${B().files.length > 1 ? `<button class="li red" data-act="fdel" data-v="${i}"><span><b>Delete</b></span></button>` : ''}`); };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; if (b.closest('#sheet,#shade') && performance.now() - shown < 320) return; ACT[b.dataset.act](b.dataset); });   // (not the click that follows the tap that opened the sheet)
$('#phone').addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-hold]'); if (!b) return; e.preventDefault(); const k = b.dataset.hold; b.setPointerCapture(e.pointerId); bench.hold(k, true); const off = () => { b.removeEventListener('pointerup', off); b.removeEventListener('pointercancel', off); bench.hold(k, false); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); });
$('#phone').addEventListener('contextmenu', e => { if (!e.target.closest('textarea,input,pre')) e.preventDefault(); });
/** Android's back: true when there was something to go back from. */
globalThis.goBack = () => { if (!$('#sheet').hidden) { ACT.close(); return true; } if (document.activeElement === $('#src')) { code.away(); return true; } if (sel()) { bench.unselect(); bench.draw(); return true; } if (S.tab === 'bench' && S.view === 'bench' && scope.close()) return true; if (S.tab === 'bench' && S.view === 'pins') { app.view('bench'); return true; } if (S.tab !== 'bench') { app.tab('bench'); return true; } return false; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') globalThis.goBack(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { st.flush(); hush(); } }); addEventListener('pagehide', st.flush); addEventListener('resize', () => { if (S.tab === 'waves') waves.draw(); });
new ResizeObserver(() => { bench.size(); if (S.tab === 'waves') waves.draw(); }).observe($('main')); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
globalThis.fpga = { S, R, PARTS, get B() { return B(); }, warm: () => warm, make, pinAt: bench.pinAt, waves: waves.state };   // (for tests/ui)

addEventListener('error', e => app.toast(`Something went wrong: ${e.message}`)); addEventListener('unhandledrejection', e => app.toast(`Something went wrong: ${e.reason?.message || e.reason}`));
st.loadS(); code.keys(); bench.boot(); theme(); const list = st.list(); openP(list.find(b => b.id === S.cur) || list[0] || ofSample('knight')); app.tab(S.tab); setTimeout(() => yosys.postMessage({ warm: true }), 200); document.fonts?.ready.then(waves.repaint);
