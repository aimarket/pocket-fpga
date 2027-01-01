// circuits/netlists.json is what circuits/*.v and circuits/chips.mjs say now; else: node circuits/make.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { chips } from '../circuits/chips.mjs'; import { mark, verilogs } from '../circuits/make.mjs'; import { PARTS } from '../parts/index.js';
const read = f => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url)));
test('every circuit is made, of its text as it is; every part finds its own, with its legs', async () => {
  const list = await chips(), made = read('circuits/netlists.json'), want = verilogs(list); assert.deepEqual(want.filter(([n, t]) => made[n]?.mark !== mark(t)).map(([n]) => n), []); assert.equal(Object.keys(made).length, want.length); assert.deepEqual(read('parts/chips.json'), list.map(c => JSON.parse(JSON.stringify(c.data))));
  for (const [id, P] of Object.entries(PARTS)) { const n = P.circuit?.({ type: id }); if (!n) continue; const ports = made[n]?.ports; assert.ok(ports, `${id}: ${n}`); assert.deepEqual(Object.keys(ports).filter(k => !/^_|^s_/.test(k)).sort(), Object.keys(P.legs).sort(), id); assert.deepEqual(Object.keys(P.legs).filter(l => ports[l].b.length > 1).sort(), [...(P.volts || [])].sort(), id); assert.equal('_ctl' in ports, !!P.ctl, `${id}: _ctl`); }
});
