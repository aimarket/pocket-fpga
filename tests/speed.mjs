import fs from 'node:fs'; import { bench } from './lib.mjs';
const parts = [0, 1, 2, 3, 4, 5].map(i => ({ id: i + 1, type: 'led' }));
for (const signals of [undefined, ['s1']]) { const r = await bench(fs.readFileSync(new URL('knight.v', import.meta.url), 'utf8'), parts, Object.fromEntries(parts.map((p, i) => [`${p.id}.A`, `ext[${i}]`])), { signals });
  r.run(500); let t = performance.now(); r.run(2000); console.log(`${r.tracks.length} signals recorded: ${(54e6 / (performance.now() - t) / 1000).toFixed(0)} MHz`); t = performance.now(); r.replay = null; r.waves(r.cycle - 1e5, r.cycle); console.log(`a moment again, first: ${(performance.now() - t).toFixed(0)} ms`); t = performance.now(); r.waves(r.cycle - 9e5, r.cycle - 8e5); console.log(`again: ${(performance.now() - t).toFixed(0)} ms`); }
