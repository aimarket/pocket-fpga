// Verilog and SystemVerilog, which Silinx's front end reads as one.
export default {
  name: 'Verilog', hdl: 'verilog', ext: '.v', ends: /\.s?vh?$/i, reads: /\bmodule\b/,
  words: 'module endmodule input output inout wire reg logic integer genvar localparam parameter assign always initial posedge negedge begin end if else case casez endcase default for while repeat generate endgenerate function endfunction task endtask signed or and not always_ff always_comb'.split(' '),
  system: ['$display', '$finish', '$signed', '$clog2', '$readmemh', '$time', '$dumpvars', '$random'],
  token: /(\/\*.*?(?:\*\/|$)|\/\/.*)|("(?:[^"\\]|\\.)*"?)|(\d*'s?[bodhBODH][\da-fA-F_xXzZ?]+|\b\d[\d_]*(?:\.\d+)?\b)|([$`]?[A-Za-z_]\w*)|([&<>])/g,
  comment: /\/\/.*/g, opens: /(\bbegin(\s*:\s*\w+)?|\()\s*$/, whole: /[;,({]$|\b(begin|end|else)$/,
  symbols: [';', '<=', '=', '(', ')', '[', ']', ':', "'", ',', '{', '}', '&', '|', '^', '~', '!', '?', '@', '+', '-', '<', '>', '//', '$', '"'],
  snippets: [['always @', 'always @(posedge clk) begin\n    |\n  end'], ['if', 'if (|) begin\n    end'], ['assign', 'assign | = ;'], ['reg', 'reg [7:0] | = 0;'], ['wire', 'wire [7:0] |;'], ['case', 'case (|)\n      default: ;\n    endcase'], ['begin end', 'begin\n      |\n    end'], ['output', 'output wire |'], ['input', 'input  wire |']],
  file: name => `module ${name} (\n  input wire clk\n);\n\nendmodule\n`,
  given: name => new RegExp(`\\b${name}\\b[^=]*<?=[^=]`), declares: /^\s*(input|output|inout)\b/,
  port(text, top, dir, name, first) {
    const m = new RegExp(`(\\bmodule\\s+${top}\\b[^;]*?)(\\s*)\\)\\s*;`).exec(text); if (!m) return null;
    const head = m[1].replace(/(\s*\/\/[^\n]*)?$/, c => `${first ? '' : ','}${c}`); return `${text.slice(0, m.index)}${head}\n  ${dir} wire ${name}\n);${text.slice(m.index + m[0].length)}`;
  },
};
