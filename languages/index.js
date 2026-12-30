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
import verilog from './verilog.js';

export const LANGUAGES = [verilog];
export const langOf = file => LANGUAGES.find(l => l.ends.test(file)) || LANGUAGES[0], known = file => LANGUAGES.some(l => l.ends.test(file));
/** The files as Silinx takes them. */
export const sources = files => files.map(f => ({ path: f.name, text: f.text, lang: langOf(f.name).hdl, role: 'design' }));
