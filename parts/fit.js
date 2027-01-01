// Which of a design's signals go to a part's legs, as the part asks for them by the ports' names and widths (its `bus`): { leg: bit } and what to
// call them, or null. For it: bus(a port's name, the legs its bits go to from the lowest, dir, any: the only port that wide will do), one(leg, a
// bit's name, dir), take(port, legs). free(port): may it be taken; any: false for only what is named so.
import { baseOf, bitsOf } from '../engine/ports.js';
import { PARTS } from './index.js';
export function fit(type, ports, free = () => true, loose = true) {
  const legs = Object.keys(PARTS[type].legs), out = {}, names = []; if (legs.length < 2) return null;
  const bus = (re, ls, dir, any = true) => { const ok = ports.filter(q => q.dir === dir && q.w >= ls.length && !names.includes(q.name) && free(q)), q = ok.find(z => re.test(z.name)) || (any && loose && ok.length === 1 ? ok[0] : null); if (q) { names.push(q.name); ls.forEach((l, i) => { out[l] = bitsOf(q)[i]; }); } };
  const one = (l, re, dir) => { for (const q of ports) if (q.dir === dir || q.dir === 'inout') for (const b of bitsOf(q)) if (re.test(b) && !out[l]) { out[l] = b; names.push(baseOf(b)); } };
  const take = (q, ls) => { names.push(q.name); const b = bitsOf(q); ls.forEach((l, i) => { if (l && b[i]) out[l] = b[i]; }); };
  PARTS[type].bus?.({ bus, one, take, ports, out, legs });
  return names.length ? { map: out, names: [...new Set(names)] } : null;
}
