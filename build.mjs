// dist/web: the page and the workers bundled, the tools trimmed to the chips of the boards (boards/). node build.mjs [--tools: the tools again]
import fs from 'node:fs'; import path from 'node:path'; import esbuild from 'esbuild'; import { BOARDS } from './boards/index.js'; import { PACKS } from './boards/packs.mjs';
const out = 'dist/web', Y = 'node_modules/@yowasp/yosys/gen', DATA = '../Silinx/packages/silinx-fpga', all = Object.values(BOARDS);
// what is packed: { a folder of tools: [{ key: its chip database's name, chip }] }, of the boards the phone builds for
const wanted = {}; for (const { no, family, chip } of all) if (!no) { const l = wanted[family.tools] ||= [], key = family.database(chip), id = JSON.stringify([key, chip]); if (!l.some(x => x.id === id)) l.push({ id, key, chip }); }
const versionOf = p => JSON.parse(fs.readFileSync(`node_modules/${p}/package.json`)).version;
fs.mkdirSync(`${out}/fonts`, { recursive: true });
const common = { bundle: true, minify: true, legalComments: 'none', target: 'chrome100', logLevel: 'warning', external: ['node:*', 'fs', 'fs/promises', 'path', 'url', 'worker_threads'] };
await esbuild.build({ ...common, entryPoints: { bench: 'engine/worker.js', tools: 'engine/tools.js' }, outdir: out, format: 'esm', supported: { 'dynamic-import': true } });
await esbuild.build({ ...common, loader: { '.v': 'text' }, entryPoints: { app: 'web/main.js' }, outdir: out, format: 'esm', define: { NEXTPNR: JSON.stringify(Object.fromEntries(Object.keys(wanted).map(k => [k, versionOf(PACKS[k].npm)]))), BUILT: JSON.stringify(new Date().toISOString().slice(0, 10)), VERSION: JSON.stringify(JSON.parse(fs.readFileSync('package.json')).version) } });
fs.copyFileSync('web/index.html', `${out}/index.html`); for (const b of all) fs.copyFileSync([`boards/${b.id}.svg`, `boards/pictures/${b.id}.svg`].find(f => fs.existsSync(f)), `${out}/${b.id}.svg`);
// light-dark(a,b) as variables, for the phones' older browsers
{ const pairs = [], css = fs.readFileSync('web/app.css', 'utf8').replace(/light-dark\(([^,()]+),([^()]+)\)/g, (_, a, b) => { let i = pairs.findIndex(p => p[0] === a && p[1] === b); if (i < 0) i = pairs.push([a, b]) - 1; return `var(--p${i})`; }), side = k => pairs.map((p, i) => `--p${i}:${p[k]}`).join(';');
  if (css.includes('light-dark')) throw new Error('a light-dark() is left'); fs.writeFileSync(`${out}/app.css`, `:root{${side(0)}}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${side(1)}}}:root[data-theme=dark]{${side(1)}}\n${css}`); }
// the terms of all it holds, read in the app under About
{ const terms = fs.readFileSync('THIRD-PARTY-NOTICES.md', 'utf8'); for (const p of ['@yowasp/yosys', ...Object.keys(wanted).map(k => PACKS[k].npm)]) { const v = `${p} ${versionOf(p)}`; if (!terms.includes(v)) throw new Error(`THIRD-PARTY-NOTICES.md does not know ${v}: see what it holds and where its source is`); }
  fs.writeFileSync(`${out}/licences.txt`, [fs.readFileSync('NOTICE.md', 'utf8'), terms, fs.readFileSync('LICENSE', 'utf8')].join('\n\n')); }
for (const f of fs.readdirSync('web/fonts')) fs.copyFileSync(`web/fonts/${f}`, `${out}/fonts/${f}`);
const packed = `${out}/../chips.txt`, is = JSON.stringify([wanted, fs.readFileSync('boards/packs.mjs', 'utf8'), Object.keys(wanted).map(k => versionOf(PACKS[k].npm)), versionOf('@yowasp/yosys')]);   // (the chips the tools there are for)
if (process.argv.includes('--tools') || !fs.existsSync(packed) || fs.readFileSync(packed, 'utf8') !== is) {
  const tools = `${out}/tools`; fs.rmSync(tools, { recursive: true, force: true }); fs.mkdirSync(`${tools}/yosys`, { recursive: true });
  // the entries of an archive one wants, as they are (its headers and blocks copied)
  const pick = (tar, want) => { const keep = []; for (let at = 0; at + 512 <= tar.length && tar[at];) { const str = (o, n) => tar.toString('latin1', at + o, at + o + n).replace(/\0.*/s, ''), size = parseInt(str(124, 12), 8) || 0, end = at + 512 + Math.ceil(size / 512) * 512, name = str(345, 155) ? `${str(345, 155)}/${str(0, 100)}` : str(0, 100); if (want(name, tar[at + 156] === 53)) keep.push(tar.subarray(at, end)); at = end; } return Buffer.concat(keep); }, END = Buffer.alloc(1024);
  for (const f of fs.readdirSync(Y)) if (!f.endsWith('.tar')) fs.copyFileSync(`${Y}/${f}`, `${tools}/yosys/${f}`);
  // Yosys's files: its own and the families'
  const dirs = ['gowin', 'ice40', 'ecp5', 'lattice', 'nexus', 'xilinx', 'include', 'choices']; fs.writeFileSync(`${tools}/yosys/yosys-resources.0.tar`, Buffer.concat([pick(fs.readFileSync(`${Y}/yosys-resources.0.tar`), n => (/^[^/]*\.v$/.test(n) || dirs.includes(n.split('/')[0]))), END]));
  // each family's place and route: its programs, what all its chips need (all.tar) and each chip's database (<its name>.tar), one of these fetched by a build
  for (const [k, chips] of Object.entries(wanted)) {
    const { npm, all: every, of, no, data } = PACKS[k], from = `node_modules/${npm}`, to = `${tools}/${k}`; fs.mkdirSync(`${to}/gen`, { recursive: true });
    for (const f of fs.readdirSync(`${from}/gen`)) if ((f.endsWith('.wasm') && !no?.test(f)) || (!of && f.endsWith('.tar'))) fs.copyFileSync(`${from}/gen/${f}`, `${to}/gen/${f}`);
    let js = fs.readFileSync(`${from}/gen/bundle.js`, 'utf8'); if (no) js = js.replace(/^\s*"([\w-]+\.core\d?\.wasm)": await fetch\d?\(new URL\(.*\n/gm, (l, f) => (no.test(f) ? '' : l));
    if (of) {
      const tar = Buffer.concat(fs.readdirSync(`${from}/gen`).filter(f => f.endsWith('.tar')).sort().map(f => fs.readFileSync(`${from}/gen/${f}`)));
      let n = 0; js = js.replace(/^(\s*chunks\.push\(await fetch\d?\(new URL\()"\.\/[\w-]+-resources\.\d+\.tar"(, import\.meta\.url\).*\n)/gm, (_, a, b) => (n++ ? '' : `${a}"./all.tar"${b}${a}\`./\${self.CHIP}.tar\`${b}`)); if (!n) throw new Error(`${npm}: its bundle is not as expected`);
      fs.writeFileSync(`${to}/gen/all.tar`, pick(tar, (x, folder) => folder || every.test(x))); for (const key of new Set(chips.map(c => c.key))) { const l = of(key), t = pick(tar, x => l.some(y => x.includes(y))); for (const y of l) if (!t.includes(y.split('/')[1])) throw new Error(`${npm} has no ${y}`); fs.writeFileSync(`${to}/gen/${key}.tar`, Buffer.concat([t, END])); }
    } else { fs.mkdirSync(`${to}/chipdb`, { recursive: true }); for (const { key } of chips) fs.copyFileSync(`${from}/chipdb/chipdb-${key}.bin.gz`, `${to}/chipdb/chipdb-${key}.bin.gz`); }
    fs.writeFileSync(`${to}/gen/bundle.js`, js);
    if (data) for (const { key, chip } of chips) for (const f of data(key, chip)) if (fs.existsSync(`${DATA}/${f}`)) { fs.mkdirSync(path.dirname(`${to}/${f}`), { recursive: true }); fs.copyFileSync(`${DATA}/${f}`, `${to}/${f}`); }
  }
  fs.writeFileSync(packed, is);
}
const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${d}/${e.name}`) : fs.statSync(`${d}/${e.name}`).size), 0);
console.log(`dist/web: ${(size(out) / 1e6).toFixed(0)} MB, the page ${(fs.statSync(`${out}/app.js`).size / 1e3).toFixed(0)} KB, the bench ${(fs.statSync(`${out}/bench.js`).size / 1e6).toFixed(1)} MB, the tools' worker ${(fs.statSync(`${out}/tools.js`).size / 1e6).toFixed(1)} MB`);
// (the app serves only the kinds of files Main.java lists: none of another kind goes in)
{ const types = /TYPES = Map\.of\((.*?)\);/.exec(fs.readFileSync('android/src/io/pocketfpga/bench/Main.java', 'utf8'))[1].match(/"[^"]*"/g).filter((_, i) => i % 2 === 0).map(t => t.slice(1, -1));
  const other = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !types.includes(f.name.split('.').pop())).map(f => f.name); if (other.length) throw new Error(`Main.java's TYPES has not the kind of ${other.slice(0, 5).join(', ')}`); }
