// dist/web: the page and the workers bundled, the tools trimmed to the Tang Nano 20K's. node build.mjs [--tools: the tools again]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import esbuild from 'esbuild';
const out = 'dist/web', Y = 'node_modules/@yowasp/yosys/gen', N = 'node_modules/@yowasp/nextpnr-himbaechel-gowin';
fs.mkdirSync(`${out}/fonts`, { recursive: true });
const common = { bundle: true, minify: true, legalComments: 'none', target: 'chrome120', logLevel: 'warning', external: ['node:*', 'fs', 'fs/promises', 'path', 'url', 'worker_threads'] };
await esbuild.build({ ...common, entryPoints: { bench: 'engine/worker.js', tools: 'engine/tools.js' }, outdir: out, format: 'esm', supported: { 'dynamic-import': true } });
await esbuild.build({ ...common, entryPoints: { app: 'web/main.js' }, outdir: out, format: 'esm', define: { NEXTPNR: JSON.stringify(JSON.parse(fs.readFileSync(`${N}/package.json`)).version), BUILT: JSON.stringify(new Date().toISOString().slice(0, 10)), VERSION: JSON.stringify(JSON.parse(fs.readFileSync('package.json')).version) } });
for (const f of ['index.html', 'app.css', 'board.svg']) fs.copyFileSync(`web/${f}`, `${out}/${f}`);
for (const f of fs.readdirSync('web/fonts')) fs.copyFileSync(`web/fonts/${f}`, `${out}/fonts/${f}`);
if (process.argv.includes('--tools') || !fs.existsSync(`${out}/tools/nextpnr/bundle.js`)) {
  const tmp = fs.mkdtempSync('dist/tar-'), run = (...a) => execFileSync(a[0], a.slice(1), { stdio: ['ignore', 'pipe', 'inherit'] });
  const tools = `${out}/tools`; fs.rmSync(tools, { recursive: true, force: true }); fs.mkdirSync(`${tools}/yosys`, { recursive: true }); fs.mkdirSync(`${tools}/nextpnr`, { recursive: true });
  for (const f of fs.readdirSync(Y)) if (!f.endsWith('.tar')) fs.copyFileSync(`${Y}/${f}`, `${tools}/yosys/${f}`);
  // Yosys's files: its own and the Gowin's
  fs.mkdirSync(`${tmp}/y`); run('tar', 'xf', `${Y}/yosys-resources.0.tar`, '-C', `${tmp}/y`); for (const d of fs.readdirSync(`${tmp}/y`, { withFileTypes: true })) if (d.isDirectory() && !['gowin', 'include', 'choices'].includes(d.name)) fs.rmSync(`${tmp}/y/${d.name}`, { recursive: true });
  run('tar', 'cf', `${tools}/yosys/yosys-resources.0.tar`, '--format=ustar', '-C', `${tmp}/y`, ...fs.readdirSync(`${tmp}/y`));
  // nextpnr's: the GW2A-18C's chip database, and Apicula's of it alone in its wheel
  const parts = fs.readdirSync(`${N}/gen`).filter(f => f.endsWith('.tar')).sort(); fs.writeFileSync(`${tmp}/all.tar`, Buffer.concat(parts.map(f => fs.readFileSync(`${N}/gen/${f}`)))); fs.mkdirSync(`${tmp}/n`);
  run('tar', 'xf', `${tmp}/all.tar`, '-C', `${tmp}/n`); for (const f of fs.readdirSync(`${tmp}/n/himbaechel/gowin`)) if (f !== 'chipdb-GW2A-18C.bin') fs.rmSync(`${tmp}/n/himbaechel/gowin/${f}`);
  const wheel = fs.readdirSync(`${tmp}/n/python`)[0], w = path.resolve(`${tmp}/n/python/${wheel}`), names = run('unzip', '-Z1', w).toString().trim().split('\n').filter(n => n !== 'apycula/GW2A-18C.msgpack.xz'); run('zip', '-q', '-d', w, ...names);
  run('tar', 'cf', `${tools}/nextpnr/nextpnr-himbaechel-gowin-resources.0.tar`, '--format=ustar', '-C', `${tmp}/n`, 'himbaechel', 'python');
  for (const f of fs.readdirSync(`${N}/gen`)) if (f.endsWith('.wasm')) fs.copyFileSync(`${N}/gen/${f}`, `${tools}/nextpnr/${f}`);
  const js = fs.readFileSync(`${N}/gen/bundle.js`, 'utf8'), one = js.replace(/^\s*chunks\.push\(await fetch4\(new URL\("\.\/nextpnr-himbaechel-gowin-resources\.[1-9]\.tar".*\n/gm, ''); if (one === js) throw new Error('nextpnr’s bundle is not as expected'); fs.writeFileSync(`${tools}/nextpnr/bundle.js`, one);
  fs.rmSync(tmp, { recursive: true });
}
const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${d}/${e.name}`) : fs.statSync(`${d}/${e.name}`).size), 0);
console.log(`dist/web: ${(size(out) / 1e6).toFixed(0)} MB, the page ${(fs.statSync(`${out}/app.js`).size / 1e3).toFixed(0)} KB, the bench ${(fs.statSync(`${out}/bench.js`).size / 1e6).toFixed(1)} MB, the tools' worker ${(fs.statSync(`${out}/tools.js`).size / 1e6).toFixed(1)} MB`);
