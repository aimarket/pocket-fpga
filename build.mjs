// dist/web: the page and the workers bundled, the tools trimmed to the chips of the boards (boards/). node build.mjs [--tools: the tools again]
import fs from 'node:fs'; import esbuild from 'esbuild'; import { BOARDS } from './boards/index.js';
const out = 'dist/web', Y = 'node_modules/@yowasp/yosys/gen', boards = Object.values(BOARDS), [{ family }] = boards, N = `node_modules/${family.nextpnr}`, chips = [...new Set(boards.map(b => family.database(b.chip.database)))].sort();
if (boards.some(b => b.family !== family)) throw new Error('Another family of chips: its place and route is to be packed here too');
fs.mkdirSync(`${out}/fonts`, { recursive: true });
const common = { bundle: true, minify: true, legalComments: 'none', target: 'chrome100', logLevel: 'warning', external: ['node:*', 'fs', 'fs/promises', 'path', 'url', 'worker_threads'] };
await esbuild.build({ ...common, entryPoints: { bench: 'engine/worker.js', tools: 'engine/tools.js' }, outdir: out, format: 'esm', supported: { 'dynamic-import': true } });
await esbuild.build({ ...common, loader: { '.v': 'text' }, entryPoints: { app: 'web/main.js' }, outdir: out, format: 'esm', define: { NEXTPNR: JSON.stringify(JSON.parse(fs.readFileSync(`${N}/package.json`)).version), BUILT: JSON.stringify(new Date().toISOString().slice(0, 10)), VERSION: JSON.stringify(JSON.parse(fs.readFileSync('package.json')).version) } });
fs.copyFileSync('web/index.html', `${out}/index.html`); for (const b of boards) fs.copyFileSync(`boards/${b.id}.svg`, `${out}/${b.id}.svg`);
// light-dark(a,b) as variables, for the phones' older browsers
{ const pairs = [], css = fs.readFileSync('web/app.css', 'utf8').replace(/light-dark\(([^,()]+),([^()]+)\)/g, (_, a, b) => { let i = pairs.findIndex(p => p[0] === a && p[1] === b); if (i < 0) i = pairs.push([a, b]) - 1; return `var(--p${i})`; }), side = k => pairs.map((p, i) => `--p${i}:${p[k]}`).join(';');
  if (css.includes('light-dark')) throw new Error('a light-dark() is left'); fs.writeFileSync(`${out}/app.css`, `:root{${side(0)}}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${side(1)}}}:root[data-theme=dark]{${side(1)}}\n${css}`); }
// the terms of all it holds, read in the app under About
{ const terms = fs.readFileSync('THIRD-PARTY-NOTICES.md', 'utf8'); for (const p of ['@yowasp/yosys', family.nextpnr]) { const v = `${p} ${JSON.parse(fs.readFileSync(`node_modules/${p}/package.json`)).version}`; if (!terms.includes(v)) throw new Error(`THIRD-PARTY-NOTICES.md does not know ${v}: see what it holds and where its source is`); }
  fs.writeFileSync(`${out}/licences.txt`, [fs.readFileSync('NOTICE.md', 'utf8'), terms, fs.readFileSync('LICENSE', 'utf8')].join('\n\n')); }
for (const f of fs.readdirSync('web/fonts')) fs.copyFileSync(`web/fonts/${f}`, `${out}/fonts/${f}`);
const packed = `${out}/../chips.txt`;   // (the chips the tools there are for)
if (process.argv.includes('--tools') || !fs.existsSync(packed) || fs.readFileSync(packed, 'utf8') !== chips.join()) {
  const tools = `${out}/tools`; fs.rmSync(tools, { recursive: true, force: true }); fs.mkdirSync(`${tools}/yosys`, { recursive: true }); fs.mkdirSync(`${tools}/nextpnr`, { recursive: true });
  // the entries of an archive one wants, as they are (its headers and blocks copied)
  const pick = (tar, want) => { const keep = []; for (let at = 0; at + 512 <= tar.length && tar[at];) { const str = (o, n) => tar.toString('latin1', at + o, at + o + n).replace(/\0.*/s, ''), size = parseInt(str(124, 12), 8) || 0, end = at + 512 + Math.ceil(size / 512) * 512, name = str(345, 155) ? `${str(345, 155)}/${str(0, 100)}` : str(0, 100); if (want(name)) keep.push(tar.subarray(at, end)); at = end; } return Buffer.concat([...keep, Buffer.alloc(1024)]); };
  for (const f of fs.readdirSync(Y)) if (!f.endsWith('.tar')) fs.copyFileSync(`${Y}/${f}`, `${tools}/yosys/${f}`);
  // Yosys's files: its own and the family's
  fs.writeFileSync(`${tools}/yosys/yosys-resources.0.tar`, pick(fs.readFileSync(`${Y}/yosys-resources.0.tar`), n => !n.includes('/') ? /\.v$/.test(n) || [family.id, 'include', 'choices'].includes(n) : [family.id, 'include', 'choices'].includes(n.split('/')[0])));
  // nextpnr's: the boards' chip databases, and Apicula
  const parts = fs.readdirSync(`${N}/gen`).filter(f => f.endsWith('.tar')).sort();
  fs.writeFileSync(`${tools}/nextpnr/nextpnr-himbaechel-gowin-resources.0.tar`, pick(Buffer.concat(parts.map(f => fs.readFileSync(`${N}/gen/${f}`))), n => !/chipdb-/.test(n) || chips.some(c => n.endsWith(`/${c}`))));
  for (const f of fs.readdirSync(`${N}/gen`)) if (f.endsWith('.wasm')) fs.copyFileSync(`${N}/gen/${f}`, `${tools}/nextpnr/${f}`);
  const js = fs.readFileSync(`${N}/gen/bundle.js`, 'utf8'), one = js.replace(/^\s*chunks\.push\(await fetch4\(new URL\("\.\/nextpnr-himbaechel-gowin-resources\.[1-9]\.tar".*\n/gm, ''); if (one === js) throw new Error('nextpnr’s bundle is not as expected'); fs.writeFileSync(`${tools}/nextpnr/bundle.js`, one);
  fs.writeFileSync(packed, chips.join());
}
const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${d}/${e.name}`) : fs.statSync(`${d}/${e.name}`).size), 0);
console.log(`dist/web: ${(size(out) / 1e6).toFixed(0)} MB, the page ${(fs.statSync(`${out}/app.js`).size / 1e3).toFixed(0)} KB, the bench ${(fs.statSync(`${out}/bench.js`).size / 1e6).toFixed(1)} MB, the tools' worker ${(fs.statSync(`${out}/tools.js`).size / 1e6).toFixed(1)} MB`);
