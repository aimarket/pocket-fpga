// The app with a part, a board and a language more, each its file and its line of an index, nothing else touched: made in a folder of its own.
// node tests/extend.mjs FOLDER    (then tests/ui/t_extend.py on FOLDER/app/dist/web)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const here = path.resolve(import.meta.dirname, '..'), to = path.resolve(process.argv[2], 'app'); fs.mkdirSync(to, { recursive: true });
for (const f of ['parts', 'boards', 'circuits', 'languages', 'engine', 'web', 'tests', 'android/src', 'build.mjs', 'package.json', 'LICENSE', 'NOTICE.md', 'THIRD-PARTY-NOTICES.md']) fs.cpSync(`${here}/${f}`, `${to}/${f}`, { recursive: true });
for (const [a, b] of [[`${here}/node_modules`, `${to}/node_modules`], [path.resolve(here, '../Silinx'), path.resolve(to, '../Silinx')]]) if (!fs.existsSync(b)) fs.symlinkSync(a, b);
const line = (f, a, b) => { const t = fs.readFileSync(`${to}/${f}`, 'utf8'); if (t.split(a).length !== 2) throw new Error(`${f}: no place for ${b}`); fs.writeFileSync(`${to}/${f}`, t.replace(a, b)); };
fs.copyFileSync(`${here}/tests/extend/joystick.js`, `${to}/parts/joystick.js`); line('parts/index.js', '\n/** By the name', "import joystick from './joystick.js';\n\n/** By the name"); line('parts/index.js', ' scope, ', ' joystick, scope, ');
for (const e of ['js', 'svg']) fs.copyFileSync(`${here}/tests/extend/nano9k.${e}`, `${to}/boards/nano9k.${e}`); line('boards/index.js', "\nconst DIR", "import nano9k from './nano9k.js';\n\nconst DIR"); line('boards/index.js', "add('tangnano20k', { ...tangnano20k, maker: 'Sipeed' });", "add('tangnano20k', { ...tangnano20k, maker: 'Sipeed' }); add('nano9k', { ...nano9k, maker: 'Sipeed' });");
fs.copyFileSync(`${here}/tests/extend/vhdl.js`, `${to}/languages/vhdl.js`); line('languages/index.js', "import verilog from './verilog.js';\n", "import verilog from './verilog.js';\nimport vhdl from './vhdl.js';\n"); line('languages/index.js', '[verilog]', '[verilog, vhdl]');
console.log(execFileSync('node', ['build.mjs'], { cwd: to, encoding: 'utf8' }).trim());
