// The oscilloscope: two probes on the design's pins, its screen and what it measures, on Silinx's traces. Each probe's changes are kept
// twice: every one, in a burst each frame (a fast signal's fills it long before the next: a gap follows), and the first few in each
// small slice of the screen, so that a slow screen has all one could see of any signal. A quick screen that falls in a gap (a slow
// edge shown with a fast signal) is run again from the runner's kept states: replay(a, b), from cycle a to b.
import { DIVS, TIMEBASES, createTrace, measure } from '../../Silinx/core/scope.js';
import { CLOCK } from './board.js';
/** The changes kept in a burst, the columns of a screen; what a trace shows: low, high, both (too fast to tell), nothing. */
export const BURST = 4000, PX = 360, LOW = 0, HIGH = 1, BOTH = 2, NONE = 3;
export const MODES = ['auto', 'normal', 'single'];
const VOLTS = 3.3, SLOW = 0.005, CY = 1 / CLOCK, RUN_AGAIN = 250, now = () => performance.now();
const probe = () => ({ name: null, ex: createTrace({ step: true, keep: 12000 }), co: createTrace({ step: true, keep: 40000 }), gaps: [], a: 0, m: null });

export function scope() {
  let ch = [probe(), probe()], st = {}, t = 0, fit = 0.1, n = 0, last = null, held = null, armed = 0, ran = -1e9;
  const on = () => ch.filter(c => c.name), src = () => (ch[st.src === 2 ? 1 : 0].name ? ch[st.src === 2 ? 1 : 0] : on()[0]);
  const tdiv = () => st.tdiv || fit;
  // the gap that keeps [a, b] from being whole, if any
  const gap = (c, a, b) => { if (c.torn < b) return [c.torn, Infinity]; for (let i = c.gaps.length - 1; i >= 0; i--) if (c.gaps[i][0] < b && c.gaps[i][1] > a) return c.gaps[i]; return null; };
  const broken = (a, b) => on().map(c => gap(c, a, b)).filter(Boolean).sort((x, y) => x[0] - y[0])[0];
  function edge(tr, limit) {
    const v = st.edge === 'fall' ? 0 : VOLTS, w = VOLTS - v; let i = tr.t.length - 1, lo = 0; if (i > 0 && tr.t[i] > limit) { while (lo < i) { const m = (lo + i) >> 1; if (tr.t[m] > limit) i = m; else lo = m + 1; } i--; }
    for (; i > 0; i--) if (tr.v[i] === v && tr.v[i - 1] === w) return tr.t[i]; return null;
  }
  /** Each probe measured on its last screen, or when nothing repeats there on its last four seconds (its last whole stretch, of either). */
  function gauge(span) {
    for (const c of on()) { const { ex } = c, of = back => { const a = Math.max(c.a, c.b - back, ex.t[Math.max(0, ex.t.length - 2000)] ?? 0); return measure(ex, a, Math.max(a, c.b)); }; let m = of(span); if (!m.period || m.duty === null) m = of(Math.max(span, 4)); c.m = { frequency: m.frequency, period: m.period, duty: m.duty, level: ex.v[ex.v.length - 1] ? 1 : 0 }; }
    // its own time base: some periods of what it starts at, a second a screen when nothing repeats
    const P = (src()?.m || on().find(c => c.m?.period)?.m)?.period; if (!P) fit = 0.1; else if (fit * DIVS < 2 * P || fit * DIVS > 12 * P) fit = TIMEBASES.find(x => x >= P * 0.3) || 1;
  }
  /** What is shown from a to b: { a, b, tr: each probe's trace, null a gap }. */
  function shown(a, b, replay) {
    if (b - a >= SLOW) return on().map(c => c.co);
    if (!broken(a, b) && on().every(c => c.ex.t[0] <= Math.max(a, 0) + CY)) return on().map(c => c.ex);
    if (a < 0) return on().map(c => c.ex); const r = replay(Math.floor(a * CLOCK), Math.min(Math.round(t * CLOCK), Math.ceil(b * CLOCK))); return r && r.map(e => { const tr = createTrace({ step: true, keep: 1e6 }); for (let i = 0; i < e.length; i += 2) tr.add(e[i] * CY, e[i + 1] * VOLTS); return tr; });
  }
  return {
    set(p) { const was = st; st = { tdiv: p.tdiv, mode: p.mode || 'auto', edge: p.edge, src: p.src }; if (was.mode !== st.mode || was.edge !== st.edge || was.src !== st.src) { armed = t; held = null; last = null; } },
    /** A probe put on a signal (null: on none): another one's is forgotten. */
    on(k, name) { if (ch[k].name === name) return; ch[k] = probe(); ch[k].name = name; ch[k].a = ch[k].b = t; last = null; },
    arm() { armed = t; held = null; last = null; },
    /** The slice of its slow trace, in cycles. */
    slice: () => Math.round(Math.max(tdiv() * DIVS, SLOW) * CLOCK / PX / 2),
    /** What a frame gave to cycle `end`: e, its burst [cycle, level…], full when it ran out; s, its slices' changes; v, its level now. */
    feed(k, { e, full, s, v }, end) {
      const c = ch[k], { ex, co } = c; t = end * CY;
      if (c.torn !== undefined && e.length) { c.gaps.push([c.torn, e[0] * CY]); c.a = e[0] * CY; c.torn = undefined; }
      for (let i = 0; i < e.length; i += 2) ex.add(e[i] * CY, e[i + 1] * VOLTS);
      if (full) { c.b = c.torn = e[e.length - 2] * CY; ex.add(c.b + CY / 2, NaN); } else c.b = t;
      while (c.gaps.length && c.gaps[0][1] < ex.t[0]) c.gaps.shift();
      // (each change is to the other level: the same twice had others between, unwritten)
      const put = (x, y) => { const i = co.v.length - 1; if (i >= 0 && co.v[i] === y) co.add(co.t[i] + CY / 2, VOLTS - y); co.add(x, y); };
      if (!co.t.length && e.length) put(e[0] * CY, e[1] * VOLTS); for (let i = 0; i < s.length; i += 2) put(s[i] * CY, s[i + 1] * VOLTS);
      const i = co.v.length - 1; if (co.v[i] !== v * VOLTS) co.add(co.t[i] + CY / 2, v * VOLTS);
    },
    /** Its screen now: { tdiv, auto, a, b (s), at: where its edge is, 0 to 1, wait, held, ch: [{ name, e: [x, what…], m } or null] }; live: the
     *  design runs (what must be run again, then, four times a second at most). */
    screen(replay, live = true) {
      const d = tdiv(), span = d * DIVS, s = src(); if (!s) return { tdiv: d, auto: !st.tdiv, a: 0, b: span, at: null, ch: [null, null] };
      if (!(n++ % 12) || !live) gauge(span);
      if (held && held.tdiv === d) return held;
      const roll = st.mode === 'auto' && span >= 1, tr = span >= SLOW ? s.co : s.ex; let trig = held ? held.trig : null, a = 0;
      if (!held && !roll) {
        // the last edge with a whole screen around it, else the last there is
        for (let i = 0, limit = t - span * 0.9; i < 8; i++) { const x = edge(tr, limit); if (x === null) break; trig ??= x; const g = span < SLOW && broken(x - span * 0.1, x + span * 0.9); if (!g) { trig = x; break; } limit = Math.min(x, g[0]) - span * 0.9; }
        if (trig !== null && (st.mode === 'auto' ? t - trig > Math.max(0.25, 2 * span) : st.mode === 'single' && trig < armed)) trig = null;
        if (trig === null && st.mode !== 'auto') return { tdiv: d, auto: !st.tdiv, a: 0, b: span, at: null, wait: true, ch: ch.map(c => c.name && { name: c.name, e: [], m: c.m }) };
      }
      if (trig !== null) a = trig - span * 0.1; else { let end = t; if (span < SLOW) for (let i = 0; i < 4; i++) { const g = broken(end - span, end); if (!g) break; end = g[0]; } if (span < SLOW && broken(end - span, end)) end = t; a = roll ? Math.max(0, t - span) : Math.max(0, end - span); }
      if (last && last.a === a && last.tdiv === d && last.whole) { ch.forEach((c, i) => { if (last.ch[i]) last.ch[i].m = c.m; }); return last; }
      const b = a + span, whole = b <= t + CY; let trs = shown(a, b, (x, y) => { if (live && now() - ran < RUN_AGAIN) return null; ran = now(); return replay(x, y); });
      if (!trs) { if (last && last.tdiv === d) return last; trs = on().map(c => c.ex); }
      const out = { tdiv: d, auto: !st.tdiv, a, b, trig, at: trig === null ? null : 0.1, whole, ch: ch.map(c => { if (!c.name) return null; return { name: c.name, e: line(trs[on().indexOf(c)], a, b, Math.min(b, t)), m: c.m }; }) };
      last = out; if (st.mode === 'single') held = Object.assign(out, { held: true }); return out;
    },
  };
}

/** A trace from a to b (nothing after `end`) in PX columns, as [x, what…]: x from 0 to 1, a column with more than two changes both. */
export function line(tr, a, b, end = b) {
  const { t, v } = tr.window(a, b), out = [], lvl = x => (Number.isNaN(x) ? BOTH : x > 1 ? HIGH : LOW);
  const put = (x, c) => { if (out[out.length - 2] === x) out.length -= 2; if (out[out.length - 1] !== c) out.push(x, c); }, X = x => Math.max(0, (x - a) / (b - a));
  const from = t[0] <= a ? 1 : 0; put(0, from ? lvl(v[0]) : NONE);
  for (let i = from; i < t.length;) {
    if (t[i] > end) break; const q = Math.floor(X(t[i]) * PX); let j = i; while (j < t.length && t[j] <= end && Math.floor(X(t[j]) * PX) === q) j++;
    if (j - i > 2) { put(q / PX, BOTH); put((q + 1) / PX, lvl(v[j - 1])); } else for (; i < j; i++) put(X(t[i]), lvl(v[i])); i = j;
  }
  if (end < b) put(X(end), NONE); return out;
}
