// Verilog and SystemVerilog, which Silinx's front end reads as one.
const READ = /\$readmem([hb])\s*\(\s*("(?:[^"\\\n]|\\.)*"|[^,;()]+?)\s*,\s*([\w.$]+)\s*(?:,\s*([^,;()]+?)\s*)?(?:,[^;()]+)?\)\s*;/g;
/** A memory file's words: [address, true where the file says it (@), as written in the code]. */
function words(text, kind) {
  let at = 0, said = false; const out = [];
  for (const w of text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').split(/\s+/)) if (w[0] === '@') { at = parseInt(w.slice(1), 16); said = true; } else if (w) { const d = w.replace(/_/g, ''); if (!(kind === 'h' ? /^[\da-f]*[\da-fxz]$/i : /^[01xz]+$/i).test(d)) throw new Error(`${w.slice(0, 20)} is not a number`); out.push([at++, said, `${d.length * (kind === 'h' ? 4 : 1)}'${kind}${d}`]); }
  return out;
}
/** Where a memory counts from, by its declaration: a number, or how to work it out. */
function lowest(text, mem) { const m = new RegExp(`(?:^|[^\\w$.])${mem.replace(/[$.]/g, '\\$&')}\\s*\\[([^\\]:]+):([^\\]]+)\\]`).exec(text), [a, b] = m ? [m[1].trim(), m[2].trim()] : ['0', '0']; return a === '0' || b === '0' ? 0 : /^\d+$/.test(a + b) ? Math.min(a, b) : `((${a})<(${b})?(${a}):(${b}))`; }
export default {
  name: 'Verilog', hdl: 'verilog', ext: '.v', ends: /\.s?vh?$/i, reads: /\bmodule\b/,
  words: 'module endmodule input output inout wire reg logic integer genvar localparam parameter assign always initial posedge negedge begin end if else case casez endcase default for while repeat generate endgenerate function endfunction task endtask signed or and not always_ff always_comb'.split(' '),
  system: ['$display', '$finish', '$signed', '$clog2', '$readmemh', '$time', '$dumpvars', '$random'],
  token: /(\/\*.*?(?:\*\/|$)|\/\/.*)|("(?:[^"\\]|\\.)*"?)|(\d*'s?[bodhBODH][\da-fA-F_xXzZ?]+|\b\d[\d_]*(?:\.\d+)?\b)|([$`]?[A-Za-z_]\w*)|([&<>])/g,
  comment: /\/\/.*/g, opens: /(\bbegin(\s*:\s*\w+)?|\()\s*$/, whole: /[;,({]$|\b(begin|end|else)$/,
  symbols: [';', '<=', '=', '(', ')', '[', ']', ':', "'", ',', '{', '}', '&', '|', '^', '~', '!', '?', '@', '+', '-', '<', '>', '//', '$', '"'],
  snippets: [['always @', 'always @(posedge clk) begin\n    |\n  end'], ['if', 'if (|) begin\n    end'], ['assign', 'assign | = ;'], ['reg', 'reg [7:0] | = 0;'], ['wire', 'wire [7:0] |;'], ['case', 'case (|)\n      default: ;\n    endcase'], ['begin end', 'begin\n      |\n    end'], ['output', 'output wire |'], ['input', 'input  wire |']],
  file: name => `module ${name} (\n  input wire clk\n);\n\nendmodule\n`,
  /** The modules a file has; those it uses, and the files it includes. */
  units: text => [...text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '').matchAll(/^\s*(?:macro)?module\s+(\w+)/gm)].map(m => m[1]),
  uses: text => [...text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '').matchAll(/\b(\w+)\s+(?:#\s*\(|\w+\s*(?:\[[^\]]*\]\s*)?\()/g)].map(m => m[1]),
  includes: text => [...text.matchAll(/^\s*`include\s+"([^"]+)"/gm)].map(m => m[1]),
  /** The files named in it that it reads as it is made: { name, line, sure: said where it is read, not in a parameter }. */
  wants(text) { const at = i => text.slice(0, i).split('\n').length, bare = text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, c => c.replace(/[^\n]/g, ' ')), sure = [...bare.matchAll(READ)].filter(m => m[2][0] === '"').map(m => ({ name: m[2].slice(1, -1), line: at(m.index), sure: true })); return [...sure, ...[...bare.matchAll(/"([^"\\\n]+)"/g)].filter(m => !sure.some(s => s.name === m[1])).map(m => ({ name: m[1], line: at(m.index), sure: false }))]; },
  /** The text with what it reads from files written out in it, on the same lines: no tool here opens a file. find(name): a file's text; names: those named anywhere. */
  fill(text, find, names) {
    return text.replace(READ, (all, kind, what, mem, start) => {
      const low = start || lowest(text, mem), fill = f => `begin ${words(find(f), kind).map(([a, said, w]) => `${mem}[${said || low === 0 ? a : typeof low === 'number' ? low + a : `${low}+${a}`}]=${w};`).join('')} end`, end = '\n'.repeat(all.split('\n').length - 1);
      if (what[0] === '"') { const f = what.slice(1, -1); return find(f) === undefined ? all : fill(f) + end; }
      return names.length ? `begin ${names.map((n, i) => `${i ? 'else ' : ''}if (${what} == "${n}") ${fill(n)}`).join(' ')} end${end}` : all;
    });
  },
  given: name => new RegExp(`\\b${name}\\b[^=]*<?=[^=]`), declares: /^\s*(input|output|inout)\b/,
  port(text, top, dir, name, first) {
    const m = new RegExp(`(\\bmodule\\s+${top}\\b[^;]*?)(\\s*)\\)\\s*;`).exec(text); if (!m) return null;
    const head = m[1].replace(/(\s*\/\/[^\n]*)?$/, c => `${first ? '' : ','}${c}`); return `${text.slice(0, m.index)}${head}\n  ${dir} wire ${name}\n);${text.slice(m.index + m[0].length)}`;
  },
};
