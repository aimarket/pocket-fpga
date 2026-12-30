// VHDL, for tests/extend.mjs: a whole language in a file.
export default {
  name: 'VHDL', hdl: 'vhdl', ext: '.vhd', ends: /\.vhdl?$/i, reads: /\bentity\s+\w+\s+is\b/i, fold: true,
  words: 'library use entity is port generic map in out inout buffer end architecture of begin signal variable constant type subtype array record process if then elsif else case when others for loop while generate wait until after component function procedure return downto to and or not xor nand nor xnor mod rem sll srl rising_edge falling_edge std_logic std_logic_vector unsigned signed integer natural boolean all'.split(' '),
  system: [], token: /(\/\*.*?(?:\*\/|$)|--.*)|("(?:[^"]|"")*"?|'[^']')|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|([&<>])/g,
  comment: /--.*/g, opens: /(\b(begin|then|else|loop|is|generate|process\s*\([^)]*\))|=>|\()\s*$/i,
  symbols: [';', '<=', '=>', ':=', '(', ')', "'", ':', ',', '"', '=', '/=', '&', '+', '-', '*', '<', '>', '--', '|'],
  snippets: [['process', 'process (clk) begin\n    if rising_edge(clk) then\n      |\n    end if;\n  end process;'], ['if', 'if | then\n    end if;'], ['signal', 'signal | : std_logic := \'0\';'], ['vector', 'std_logic_vector(7 downto 0)|'], ['case', 'case | is\n      when others => null;\n    end case;']],
  file: name => `library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity ${name} is\n  port (\n    clk : in std_logic\n  );\nend entity;\n\narchitecture rtl of ${name} is\nbegin\nend architecture;\n`,
  given: name => new RegExp(`\\b${name}\\b[^=]*<=`, 'i'), declares: /:\s*(in|out|inout|buffer)\b/i,
  port(text, top, dir, name, first) {
    const m = new RegExp(`\\bentity\\s+${top}\\s+is\\b[\\s\\S]*?\\bport\\s*\\(`, 'i').exec(text); if (!m) return null; let i = m.index + m[0].length;
    for (let n = 1; i < text.length; i++) { if (text.startsWith('--', i)) { while (i < text.length && text[i] !== '\n') i++; } else if (text[i] === '(') n++; else if (text[i] === ')' && !--n) break; }
    const head = text.slice(0, i).trimEnd(), end = /[^\n]*$/.exec(head)[0], note = /\s*--.*$/.exec(end)?.[0] || '', body = head.slice(0, head.length - note.length);
    return `${body}${first ? '' : ';'}${note}\n    ${name} : ${dir === 'output' ? 'out' : 'in'} std_logic\n  ${text.slice(i)}`;
  },
};
