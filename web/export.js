// A project as Silinx has it, the program this app's engines come from: a zip that its Import Project takes, on its website as on a computer.
// The description is what Silinx itself writes for that board (tests/export.test.mjs compares them), in its first version, which each Silinx reads. The
// breadboard’s parts have no place in it.
import { browserCodec, createZip } from '../../Silinx/core/zip.js';
import { isData, langOf } from '../languages/index.js';
import { base } from './paths.js';

/** b: the project; on: its board; pins: its pin file's text. The zip's bytes. */
export function forSilinx(b, on, pins) {
  const enc = new TextEncoder(), { device: part, pkg, speed } = on.chip, tests = b.benches || [], constraints = `constraints/${b.top || 'top'}.${on.family.pinsExt}`, all = b.files.map(f => ({ ...f, path: `src/${f.name}` }));
  const json = { name: b.name, version: 1, device: { family: on.family.id, part, package: pkg, speed }, board: on.id, top: b.top || '', simTop: tests[0]?.name || '', files: all.filter(f => !isData(f.name)).map(f => ({ path: f.path, lang: langOf(f.name).hdl, role: tests.some(t => t.file === f.name) ? 'sim' : 'design' })), constraints, stimuli: {}, impl: { optMode: 'Speed', optLevel: 1, startupClk: 'JtagClk' }, preferredLanguage: langOf(b.files.find(f => !isData(f.name)).name).hdl };
  return createZip([['silinx.json', `${JSON.stringify(json, null, 2)}\n`], ...all.map(f => [f.path, f.text]), [constraints, pins]].map(([path, t]) => ({ path, data: enc.encode(t) })), browserCodec());
}
/** The zip's name. */
export const zipName = n => `${base(n).replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '') || 'project'}.zip`;
