// The languages a design is written in. A language is one file here and its line below; the first one is what a file is taken for when its
// name does not say. A project may mix them, if Silinx reads them (`hdl`).
//
// What a language says of itself:
//   name, hdl      what it is called, and Silinx's name for it          ext, ends      a new file's ending; those of its files
//   reads          what a file of its has in it                         file(name)     a new file's text
//   words, system  its own words, and those offered after a first letter such as $
//   fold           true: capitals make no difference in it              token          a line's (comment)|(text)|(number)|(word)|(& < >)
//   comment        a comment to the line's end                          opens          a line after which the next is set in
//   whole          a line that needs no ; after it: there "expected ';'" is offered a fix (left out: never)
//   symbols, snippets       the keys over the keyboard: signs, and [what is written on it, the text, | where the caret goes]
//   given(name), declares   where a signal gets its value; a line that only declares one
//   port(text, top, dir, name, first)       the text with one more port, 'input' or 'output'; null: that module is not there
//   units(text), uses(text), includes(text)  the modules a file has, those it uses, the files it includes (web/import.js)
//   wants(text), fill(text, find, names)     the files its code reads as it is made (a memory's words), and the text with them written in it (left out: none)
import verilog from './verilog.js';

export const LANGUAGES = [verilog];
export const langOf = file => LANGUAGES.find(l => l.ends.test(file)) || LANGUAGES[0], known = file => LANGUAGES.some(l => l.ends.test(file));
/** The languages' names, as said on the screens; and that of a file in one that is not read here, or nothing. */
export const names = LANGUAGES.map(l => l.name).join(' and '), foreign = file => (known(file) ? undefined : Object.entries({ VHDL: /\.vhdl?$/i }).find(([, r]) => r.test(file))?.[0]);
/** What a memory is filled from: kept with the code, read by it, but no code itself. */
export const isData = file => /\.(hex|mem|mi|dat|data|txt|bin|rom|init|ini|list|lst)$/i.test(file);
const base = n => n.slice(n.lastIndexOf('/') + 1).toLowerCase(), code = files => files.filter(f => !isData(f.name));
/** A project's file by the name the code gives it: that path's, else the one so called in any folder. */
export const named = (files, name) => files.find(f => f.name === name) || files.find(f => base(f.name) === base(name));
/** The files as Silinx takes them. */
export const sources = files => code(files).map(f => ({ path: f.name, text: f.text, lang: langOf(f.name).hdl, role: 'design' }));
/** The files their code reads and the project has not: [{ file, line, name, sure }]. */
export const missing = files => code(files).flatMap(f => (langOf(f.name).wants?.(f.text) || []).filter(w => (w.sure || isData(w.name)) && !named(files, w.name)).map(w => ({ file: f.name, ...w })));
/** The files as they are run and built: the memories' words written in the code. */
export function filled(files) {
  const data = files.filter(f => isData(f.name)); if (!data.length) return files;
  const find = n => named(data, n)?.text, names = [...new Set(code(files).flatMap(f => (langOf(f.name).wants?.(f.text) || []).map(w => w.name)))].filter(n => find(n) !== undefined);
  return code(files).map(f => ({ ...f, text: langOf(f.name).fill?.(f.text, find, names) ?? f.text }));
}
