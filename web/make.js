// The Build screen: the design made into the file its board loads, by the tools of its chip's family (engine/tools.js), in a worker of its own; the last one of each project kept.
import { $, B, S, allBits, app, board, buzz, dropBuild, esc, keepBuild, phone, pinOf, readBuild } from './state.js';
import { boardOf } from '../boards/index.js';
import { isData, langOf } from '../languages/index.js';
import { PARTS } from '../parts/index.js';
import { activeLow } from '../engine/ports.js';
const STEPS = [/^$/, /STEP synth/, /STEP par/, /STEP bitgen/], ext = (b = B) => boardOf(b.board).family.ext, said = () => [`Check the ${[...new Set(design().filter(f => !isData(f.name)).map(f => langOf(f.name).name))].join(' and ')}`, 'Synthesize', 'Place and route', `Write the .${ext()} file`];
let on = null, last = null, of = null;   // on: { b: its project, step, w: its worker, t0, log }; last: the open project's last build
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'design';
export const name = (b = B) => `${slug(b.name)}.${ext(b)}`;
const design = () => B.files.filter(f => !(B.benches || []).some(b => b.file === f.name));
/** The inputs held up on the real board: what is pressed to 0. */
function pulls() { const up = {}; for (const p of B.parts) for (const k of Object.keys(B.links)) if (k.startsWith(`${p.id}.`) && PARTS[p.type].pull?.(p)) { const pin = pinOf(k), b = allBits().find(x => B.pins[x.b] === pin); if (b?.dir === 'in') up[b.b] = true; } for (const p of B.ports) if (activeLow(p.name)) for (const x of allBits()) if (x.b.replace(/\[.*/, '') === p.name) up[x.b] = true; return up; }
export const constraints = () => board().family.constraints(board(), B.ports, B.pins, pulls());
const sig = () => JSON.stringify([B.top, design().map(f => [f.name, f.text]), constraints()]);
export async function opened() { of = B.id; last = null; const r = await readBuild(of); if (of === B.id) { last = r || null; if (S.tab === 'build') draw(); } }
const pct = u => (u.total ? Math.max(u.used ? 1 : 0, Math.round(u.used / u.total * 100)) : 0);
const secs = ms => (ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round(ms % 60000 / 1000)} s`);
export function draw() {
  const busy = on, mine = on?.b.id === B.id, d = !mine && last, old = d && d.sig !== sig(), el = $('#build'), { mhz, loader, family: { counts }, name: bn } = board();
  const { slow } = board().family, no = board().no; if (no) { el.innerHTML = `<h2>Runs here, can’t build its file</h2><p>The ${esc(bn)} works on the bench, but this app cannot make the file the real one loads. ${esc(no)}</p><p>To build it on a computer, share the code and the pin list there.</p><button class="big" data-act="sharev">Share the code</button><button class="big soft" data-act="sharecst">Share the pin list</button>`; return; }
  const steps = i0 => said().map((n, i) => `<div class="step ${i < i0 ? 'ok' : i === i0 ? 'now' : ''}"><i></i>${n}</div>`).join('');
  if (mine) { el.innerHTML = `<h2>Building</h2><p>Look around meanwhile, but keep the app open.</p>${steps(on.step)}<p id="bsec"></p><button class="big soft" data-act="stopbuild">Stop</button>`; seconds(); return; }
  if (d?.error) { el.innerHTML = `<h2>The build stopped</h2><p>${esc(d.error.split('\n')[0])}</p>${d.error.includes('\n') ? `<pre>${esc(d.error.split('\n').slice(1, 12).join('\n'))}</pre>` : ''}<button class="big" data-act="build" ${busy ? 'disabled' : ''}>Build again</button>`; return; }
  const f = d?.report?.par?.fmax?.[0]?.achieved ?? d?.report?.timing?.maxFreqMHz;
  el.innerHTML = d ? `<h2>${old ? 'Out of date' : `${esc(name())} is ready`}</h2><p>${old ? 'The code or the pins changed since this build.' : `Built in ${secs(d.ms)}. On a computer: ${loader ? `<code>openFPGALoader -b ${loader} ${esc(name())}</code>` : 'Silinx, or the program of the board’s maker, loads it.'}`}</p>
    ${f ? `<div class="fact"><b>${Math.round(f)} MHz</b><span>${f >= mhz ? `at most. The board runs at ${mhz}, so it is fast enough.` : `at most, but the board runs at ${mhz}: it may misbehave.`}</span></div>` : ''}
    <div class="use2">${(d.report?.map?.utilization || []).filter(u => counts[u.name] && u.used).map(u => `<div><b>${counts[u.name]}</b><span>${u.used.toLocaleString('en')}${u.total ? ` of ${u.total.toLocaleString('en')}` : ''}</span></div>${u.total ? `<u style="--w:${pct(u)}%"></u>` : ''}`).join('')}</div>
    ${old ? '' : `<button class="big" data-act="sharefs">Share the .${ext()} file</button>${phone ? '<button class="big soft" data-act="savefs">Save to Downloads</button>' : ''}`}<button class="big ${old ? '' : 'soft'}" data-act="build" ${busy ? 'disabled' : ''}>Build again</button>`
    : `<h2>Build for the real board</h2><p>Makes the .${ext()} file the ${bn} loads. Running a design on the bench does not need it.${slow ? ' This chip’s tools are slow: count on some minutes, more for a large design.' : ''}</p>${steps(-1)}<button class="big" data-act="build" ${busy ? 'disabled' : ''}>${busy ? `Busy with ${esc(on.b.name)}` : 'Build'}</button>`;
}
let clock = 0; function seconds() { const e = $('#bsec'); clearTimeout(clock); if (!on || !e) return; e.textContent = secs(performance.now() - on.t0); clock = setTimeout(seconds, 1000); }
export async function start(serve) {
  if (on) return; await app.check(true); if ((B.diags || []).some(d => d.severity === 'error')) { app.problem(); app.toast('Fix this first, then build'); return; } if (!B.top) { app.toast('There is no module with ports to build'); return; }
  const lost = allBits().find(x => !B.pins[x.b]); if (lost) { app.tab('bench'); app.view('pins'); app.toast(`${lost.b} has no pin: the board is full`); return; }
  const w = new Worker('tools.js', { type: 'module' }), ch = new MessageChannel(), job = on = { b: B, step: 0, w, t0: performance.now(), sig: sig(), log: [] }; serve(ch.port1); phone?.awake(true); draw();
  const end = async r => { if (on !== job) return; on = null; w.terminate(); phone?.awake(false); const rec = { sig: job.sig, at: Date.now(), ms: performance.now() - job.t0, ...r }; await keepBuild(job.b.id, rec); if (job.b.id === B.id) last = rec; buzz(30); if (S.tab === 'build') draw(); else app.toast(r.error ? `${job.b.name}: the build stopped` : `${name(job.b)} is ready`); };
  w.onmessage = ({ data: m }) => { if (m.line !== undefined) { job.log.push(m.line); const i = STEPS.findIndex(re => re.test(m.line)); if (i > job.step) { job.step = i; if (S.tab === 'build') draw(); } } else if (m.done) end(m.done); else if (m.error) end({ error: m.error }); };
  w.onerror = e => end({ error: `The tools stopped: ${e.message || 'out of memory, perhaps'}` });
  w.postMessage({ top: B.top, files: design(), board: board().id, cst: constraints(), port: ch.port2, version: NEXTPNR[board().family.tools] }, [ch.port2]);
}
export function stop() { if (!on) return; on.w.terminate(); on = null; phone?.awake(false); draw(); app.toast('Build stopped'); }
export const file = () => last?.fs;
export const forget = id => dropBuild(id);
export const busy = () => !!on;
