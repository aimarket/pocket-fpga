// The waves of the run (in cycles) or of a test bench (in ps): drawn from what the engine sends, moved and pinched on what is there while the next comes.
import { $, B, R, S, app, board, buzz, esc, touch } from './state.js';
const cv = $('#wv'), W = { t0: 0, len: 40e6, cur: 0, row: 0, follow: true, d: null, kind: 'run' };
const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden'; document.body.append(probe);
let pal = null; const color = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
export const repaint = () => { pal = null; if (S.tab === 'waves') draw(); };
const unit = () => (W.kind === 'run' ? 1e9 / board().hz : 1e-3);   // (ns)
const end = () => (W.kind === 'run' ? R.f?.cycle || 0 : R.test?.end || 0);
export const fmt = ns => { const a = Math.abs(ns); return a >= 1e9 ? `${(ns / 1e9).toFixed(3)} s` : a >= 1e6 ? `${(ns / 1e6).toFixed(a < 1e8 ? 2 : 1)} ms` : a >= 1e3 ? `${(ns / 1e3).toFixed(a < 1e5 ? 2 : 1)} µs` : `${a < 100 && a % 1 ? ns.toFixed(1) : Math.round(ns)} ns`; };
const rows = () => (W.kind === 'run' ? [...(W.d?.clock ? [{ name: W.d.clock, w: 1, clk: true, e: [] }] : []), ...(W.d?.rows || [])] : R.test?.rows || []);
const idx = (e, t) => { let a = 0, b = e.length / 2 - 1; while (a < b) { const m = (a + b + 1) >> 1; if (e[m * 2] <= t) a = m; else b = m - 1; } return a * 2; };
const FM = ['dec', 'hex', 'bin', 'signed'], bits = (v, w) => (typeof v === 'string' ? v : v.toString(2).padStart(w, '0'));
export function text(r, v) {
  if (v === null || v === undefined) return '…'; if (r.w === 1) return String(v); const f = B.fmts?.[r.name] || (r.w > 32 || (r.w > 5 && /^(led|ext|seg|dig|an|row|col|sel)/i.test(r.name)) ? 'bin' : 'dec'), b = bits(v, r.w);
  if (/[xz]/i.test(b)) return /^x+$/i.test(b) ? 'x' : /^z+$/i.test(b) ? 'z' : b; if (f === 'bin') return b; if (f === 'hex') return (typeof v === 'string' ? BigInt(`0b${v}`) : v).toString(16).toUpperCase().padStart(Math.ceil(r.w / 4), '0'); const n = BigInt(`0b${b}`); return String(f === 'signed' && b[0] === '1' ? n - (1n << BigInt(r.w)) : n);
}
const val = (r, t) => { if (r.clk) return +(t % 1 < 0.5); const e = r.e; return e.length && t >= e[0] - 1 ? e[idx(e, t) + 1] : undefined; };
const RH = () => Math.max(46, Math.min(62, (cv.clientHeight - 26) / Math.max(1, rows().length))); let sy = 0;
const label = r => (r.w > 1 ? `${r.name}[${r.w - 1}:0]` : r.name);

export function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, dpr = devicePixelRatio || 1; if (!w || !h) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const E = end(), live = R.on && W.follow && W.kind === 'run'; if (live) { W.t0 = Math.max(0, E - W.len); W.cur = E; }
  const c = cv.getContext('2d'), p = pal ||= Object.fromEntries(['--ink', '--dim', '--line', '--soft', '--kw', '--red', '--bg'].map(k => [k, color(k)])), L = rows(), X = t => (t - W.t0) / W.len * w, rh = RH(), th = rh - 28, t1 = W.t0 + W.len, u = unit();
  sy = Math.max(0, Math.min(sy, L.length * rh + 26 - h)); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.lineJoin = 'round';
  const span = W.len * u, mag = 10 ** Math.floor(Math.log10(span / 3)), step = ([1, 2, 5, 10].map(m => m * mag).find(m => span / m <= 4.5) || mag * 10) / u, near = span < 2e4, ax = [];
  for (let t = Math.ceil(W.t0 / step - 1e-9) * step; t < t1; t += step) { ax.push(t); c.strokeStyle = p['--line']; c.lineWidth = 1; c.beginPath(); c.moveTo(X(t), 22); c.lineTo(X(t), h); c.stroke(); }
  c.save(); c.beginPath(); c.rect(0, 24, w, h); c.clip();
  L.forEach((r, i) => {
    const y = 26 + i * rh - sy, hi = y + 22, lo = hi + th; if (lo < 20 || y > h) return; if (i === W.row) { c.fillStyle = p['--soft']; c.fillRect(0, y, w, rh - 2); }
    c.save(); const x0 = Math.max(0, X(0)), x1 = Math.min(w, X(E)); c.beginPath(); c.rect(x0, y, Math.max(0, x1 - x0), rh); c.clip(); c.lineWidth = 2; c.strokeStyle = c.fillStyle = p['--kw'];
    const busy = (a, b) => { c.fillStyle = p['--kw']; c.globalAlpha = 0.28; c.fillRect(a, hi, Math.max(1.5, b - a), th); c.globalAlpha = 1; };
    if (r.clk) { const q = w / W.len; if (q < 4) busy(0, w); else { c.beginPath(); for (let n = Math.floor(W.t0); n < t1; n++) { const a = X(n); c.moveTo(a, lo); c.lineTo(a, hi); c.lineTo(a + q / 2, hi); c.lineTo(a + q / 2, lo); c.lineTo(a + q, lo); } c.stroke(); } }
    else if (r.e.length) {
      const e = r.e; let k = idx(e, W.t0); if (r.w === 1) c.beginPath(); let bx = -1;
      for (; k < e.length && e[k] < t1; k += 2) {
        const a = Math.max(-4, X(e[k])), b = Math.min(w + 4, k + 2 < e.length ? X(e[k + 2]) : x1), v = e[k + 1], nv = e[k + 3];
        if (v === null || /^[xz]+$/i.test(v)) { if (r.w === 1) { c.stroke(); } if (v === null) busy(a, b); else { c.fillStyle = p['--red']; c.globalAlpha = 0.3; c.fillRect(a, hi, Math.max(1, b - a), th); c.globalAlpha = 1; } if (r.w === 1) c.beginPath(); continue; }
        if (r.w === 1) { const yy = +v ? hi : lo; c.moveTo(a, yy); c.lineTo(Math.max(b, a + 0.5), yy); if (nv === 0 || nv === 1 || nv === '0' || nv === '1') c.lineTo(b, +nv ? hi : lo); }
        else if (b - a < 3) { if (a > bx + 1.5) { c.globalAlpha = 0.6; c.fillStyle = p['--kw']; c.fillRect(a, hi, Math.max(1.5, b - a), th); c.globalAlpha = 1; bx = b; } }
        else { const q = Math.min(4, (b - a) / 2); c.beginPath(); c.moveTo(a, hi + th / 2); c.lineTo(a + q, hi); c.lineTo(b - q, hi); c.lineTo(b, hi + th / 2); c.lineTo(b - q, lo); c.lineTo(a + q, lo); c.closePath(); c.stroke(); if (b - a > 16) { c.font = '500 13px Barlow, sans-serif'; const s = text(r, v); if (c.measureText(s).width + 10 < b - Math.max(0, a)) { c.fillStyle = p['--ink']; c.fillText(s, Math.max(0, a) + 6, hi + th / 2 + 5); } } }
      }
      if (r.w === 1) c.stroke();
    }
    c.restore(); c.font = '600 14px Barlow, sans-serif'; c.fillStyle = p['--ink']; c.fillText(label(r), 10, y + 16); c.font = '700 15px Inconsolata, monospace'; c.fillStyle = p['--red']; c.textAlign = 'right'; let s = text(r, val(r, W.cur)); while (s.length > 6 && c.measureText(s).width > w - 60 - r.name.length * 8) s = `…${s.slice(-(s.length - 3))}`; c.fillText(s, w - 10, y + 16); c.textAlign = 'left';
  });
  const x = X(W.cur); if (x >= -1 && x <= w + 1) { c.strokeStyle = p['--red']; c.lineWidth = 2; c.beginPath(); c.moveTo(Math.min(w - 1, x), 24); c.lineTo(Math.min(w - 1, x), h); c.stroke(); } c.restore();
  c.font = '500 13px Barlow, sans-serif'; c.fillStyle = p['--dim']; for (const t of ax) { const s = near ? `+${fmt((t - Math.max(0, Math.ceil(W.t0 / step) * step)) * u)}` : fmt(t * u), a = X(t) + 4; if (a + c.measureText(s).width < w) c.fillText(s, a, 15); }
  $('#wt').innerHTML = L.length ? `${fmt(W.cur * u)}<small>${esc(label(L[Math.min(W.row, L.length - 1)]))}, ${fmt(span)} across</small>` : ''; $('#wlive').classList.toggle('on', live); $('#wempty').hidden = L.length > 0;
}
// ---- what the engine sends
let asked = false, again = false;
/** What the frames of the run bring along: the last moments, while they are followed. */
export const following = () => (S.tab === 'waves' && W.follow && W.kind === 'run' ? { len: W.len, px: cv.clientWidth || 390 } : null);
export function got(d) { if (d) W.d = d; if (S.tab === 'waves') draw(); }
async function ask() {
  if (W.kind !== 'run' || (R.on && W.follow)) return; if (asked) { again = true; return; } asked = true; const m = W.len * 0.5;
  try { const d = await app.engine('waves', { a: Math.max(0, W.t0 - m), b: W.t0 + W.len + m, px: (cv.clientWidth || 390) * 2 }); if (d) { W.d = d; draw(); } } catch { /* the run is gone */ } asked = false; if (again) { again = false; ask(); }
}
const view = () => { W.len = Math.min(Math.max(end(), 100) * 1.2 + 10, Math.max(W.kind === 'run' ? 3 : 100, W.len)); W.t0 = Math.min(end() - W.len * 0.2, Math.max(-W.len * 0.05, W.t0)); draw(); ask(); };
export function enter() { if (W.kind === 'run' && R.info) app.engine('look', { on: true }).then(ask, () => {}); draw(); }
export const leave = () => { if (R.info) app.engine('look', { on: false }).catch(() => {}); };
export function fresh(kind) { W.kind = kind; W.row = 0; sy = 0; if (kind === 'run') { W.follow = true; W.d = null; W.t0 = 0; W.cur = 0; W.len = 54e6; } else { W.follow = false; W.t0 = 0; W.len = end() * 1.02; W.cur = 0; } if (S.tab === 'waves') draw(); }
export const state = () => W;
export function zoom(f, t = W.cur) { if (t < W.t0 || t > W.t0 + W.len) t = W.t0 + W.len / 2; const q = (t - W.t0) / W.len; W.follow = false; W.len *= f; W.len = Math.max(W.kind === 'run' ? 3 : 100, W.len); W.t0 = t - q * W.len; if (W.kind === 'run' && W.len < 100 / 3) app.done('wave'); view(); }
export async function jump(d) {
  const r = rows()[W.row]; if (!r) return; W.follow = false; let t = null;
  if (r.clk) t = Math.floor(W.cur + 1e-6) + (d > 0 ? 1 : W.cur % 1 > 1e-6 ? 0 : -1);
  else if (W.kind === 'run') t = await app.engine('jump', { name: r.name, at: Math.round(W.cur), d }).catch(() => null);
  else { const e = r.e, k = idx(e, W.cur); t = d > 0 ? e[k + 2] : e[k] < W.cur ? e[k] : e[k - 2]; }
  if (t === null || t === undefined) { app.toast(d > 0 ? 'No later change' : 'No earlier change'); return; } W.cur = Math.max(0, t); if (W.cur < W.t0 || W.cur > W.t0 + W.len) W.t0 = W.cur - W.len / 2; buzz(6); view();
}
export function tick() { if (!rows().length) return; W.follow = false; W.len = W.kind === 'run' ? 8 : Math.max(100, end() / 200); W.cur = Math.round(W.cur); W.t0 = W.cur - W.len / 2; app.done('wave'); view(); }
export function all() { W.follow = false; W.len = Math.max(end(), 1) * 1.04; W.t0 = 0; view(); }
export function followLive() { if (!R.on) { app.toast('Press Run first'); return; } if (W.kind !== 'run') fresh('run'); W.len = Math.max(W.len, 13.5e6); W.follow = true; draw(); }
export function signals() {
  if (W.kind !== 'run' || !R.info) { app.toast(W.kind === 'run' ? 'Press Run first' : 'A test shows all its signals'); return; } const on = new Set(R.info.shown);
  app.sheet(`<h2>Signals to show</h2><p>Up to 16. The clock is always there.</p>${R.info.signals.map(s => `<button class="li" data-act="signal" data-v="${esc(s.name)}"><i class="tick ${on.has(s.name) ? 'on' : ''}"></i><span><code>${esc(s.w > 1 ? `${s.name}[${s.w - 1}:0]` : s.name)}</code></span></button>`).join('')}`);
}
export async function toggle(name) { const s = new Set(R.info.shown); if (s.has(name)) { if (s.size === 1) return; s.delete(name); } else if (s.size >= 16) { app.toast('16 at most: take one off first'); return; } else s.add(name); B.signals = R.info.signals.map(x => x.name).filter(n => s.has(n)); touch(); R.info.shown = B.signals; signals(); await app.rewire(true); W.d = null; ask(); }

// ---- fingers
const fp = new Map(); let g = null; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); fp.set(e.pointerId, x); const xs = [...fp.values()]; g = xs.length > 1 ? { d: Math.max(20, Math.abs(xs[0] - xs[1])), len: W.len, t: W.t0 + (xs[0] + xs[1]) / 2 / cv.clientWidth * W.len } : { x, y, t0: W.t0, sy, at: e.timeStamp }; });
cv.addEventListener('pointermove', e => { if (!fp.has(e.pointerId) || !g) return; const [x, y] = pos(e); fp.set(e.pointerId, x); const xs = [...fp.values()], w = cv.clientWidth; if (g.d && xs.length > 1) { W.follow = false; W.len = g.len * g.d / Math.max(20, Math.abs(xs[0] - xs[1])); W.len = Math.max(W.kind === 'run' ? 3 : 100, W.len); W.t0 = g.t - (xs[0] + xs[1]) / 2 / w * W.len; g.on = true; view(); } else if (!g.d && (g.on || Math.hypot(x - g.x, y - g.y) > 7)) { if (!g.on) { g.on = true; g.up = Math.abs(y - g.y) > Math.abs(x - g.x); if (!g.up) W.follow = false; } if (g.up) { sy = g.sy - (y - g.y); draw(); } else { W.t0 = g.t0 - (x - g.x) / w * W.len; view(); } } });
const up = e => { fp.delete(e.pointerId); if (g && !g.on && !g.d && e.type === 'pointerup') { const n = rows().length, i = Math.floor((g.y - 26 + sy) / RH()), r = rows()[i]; if (i >= 0 && i < n) { if (i === W.row && r.w > 1 && g.y - 26 + sy - i * RH() < 24) { B.fmts ||= {}; const f = B.fmts[r.name] || 'dec', nx = FM[(FM.indexOf(f) + 1) % FM.length]; B.fmts[r.name] = nx; touch(); app.toast({ dec: 'Decimal', hex: 'Hexadecimal', bin: 'Binary', signed: 'Signed' }[nx]); } W.row = i; } if (!(R.on && W.follow && W.kind === 'run')) W.cur = Math.max(0, Math.min(end(), W.t0 + g.x / cv.clientWidth * W.len)); draw(); } if (!fp.size) g = null; else if (g?.d) g = { x: [...fp.values()][0], y: 0, t0: W.t0, on: true }; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY / 300), W.t0 + pos(e)[0] / cv.clientWidth * W.len); }, { passive: false });
