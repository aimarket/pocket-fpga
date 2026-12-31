# Other boards, by touch: found by name, their own monitor, digits, switches, display and knob: URL=…/index.html python3 tests/ui/t_boards.py
from lib import app
FOUR = '''module top(input clk, input [3:0] sw, input btn, output reg [6:0] seg, output [3:0] an, output [1:0] led);
  reg [15:0] n = 0; always @(posedge clk) n <= n + 1;
  assign an = ~(4'd1 << n[15:14]);
  always @* case (n[15:14]) 0: seg = ~7'h66; 1: seg = ~7'h4F; 2: seg = ~7'h5B; default: seg = ~7'h06; endcase
  assign led = {btn, ^sw};
endmodule'''
KNOB = '''module top(input clk, input rot_a, input rot_b, output reg [7:0] led = 0);
  reg [1:0] p = 3; always @(posedge clk) begin p <= {rot_a, rot_b}; if (p == 3 && {rot_a, rot_b} == 1) led <= led + 1; if (p == 3 && {rot_a, rot_b} == 2) led <= led - 1; end
endmodule'''
def pick(a, name, id):
    a.tap('#proj'); a.ms(400); a.tap('[data-act=boards]'); a.ms(400); a.g.locator('.find').fill(name); a.ms(150); seen = a.ev("[...document.querySelectorAll('.boards button')].filter(b => b.offsetParent).map(b => b.dataset.v)"); assert id in seen and len(seen) < 6, seen
    a.shot(f'pick-{id}'); a.tap(f'[data-act=board][data-v="{id}"]'); a.ms(400); a.tap('[data-act=toboard]'); a.wait(f"fpga.B.board === '{id}'"); a.ms(300)
def code(a, name, t): a.g.locator('#pickfile').set_input_files({'name': f'{name}.v', 'mimeType': 'text/plain', 'buffer': t.encode()}); a.wait(f"fpga.B.name === '{name}' && fpga.B.top === 'top'"); d = a.ev("fpga.B.diags.map(d => d.severity + d.line + d.message)"); assert d == [], d; a.tap('[data-t=bench]'); a.ms(300)
own = lambda a, key: a.ev("k => fpga.pinAt(k)", key)
with app() as a:
    a.ready(); assert a.ev("Object.keys(document.querySelectorAll('.boards button')).length") == 0
    # the picker holds them all, each with its picture
    a.tap('#proj'); a.ms(400); a.tap('[data-act=boards]'); a.ms(500); assert a.ev("document.querySelectorAll('.boards button').length") == 47; a.shot('boards'); a.ev("goBack()"); a.ms(300)
    # a game on the Basys 3's own socket: the monitor opens by itself, closes, opens from the deck
    pick(a, 'basys', 'basys3'); a.sample('pong'); assert a.ev("fpga.B.parts.length") == 2, a.ev("fpga.B.parts.map(p => p.type)"); a.run(); a.wait("!document.querySelector('#monitor').hidden", 20000); a.ms(700); a.shot('pong')
    lit = a.ev("() => { const c = document.querySelector('#mon'), d = c.getContext('2d').getImageData(0, 0, 640, 480).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 200) n++; return n; }"); assert lit > 800, lit
    a.tap('[data-act=monoff]'); a.ms(200); assert a.ev("document.querySelector('#monitor').hidden"); a.tap('#deck button:has-text("Screen")'); a.ms(300); assert not a.ev("document.querySelector('#monitor').hidden"); a.tap('[data-act=monoff]'); a.tap('#run'); a.ms(200)
    # its four digits taking turns, its switches flipped on the board and on the deck, its button
    code(a, 'four', FOUR); a.run(); a.ms(600); a.shot('digits'); f = a.ev("fpga.R.f.l"); assert all(f[f'dg{i}.{s}'] > .1 for i, s in ((0, 'b'), (1, 'a'), (2, 'g'), (3, 'f'))) and f['dg0.a'] == 0, f
    assert f['led0'] == 0; a.tap('#deck button:has-text("SW3")'); a.wait("fpga.R.f.l.led0 === 1"); a.tap('#deck button:has-text("SW3")'); a.wait("fpga.R.f.l.led0 === 0")
    x, y = own(a, 'w0'); a.g.touchscreen.tap(x, y); a.wait("fpga.R.f.l.led0 === 1"); a.shot('switch'); x, y = own(a, 's1'); a.touch('touchStart', (x, y)); a.wait("fpga.R.f.l.led1 === 1"); a.touch('touchEnd'); a.wait("fpga.R.f.l.led1 === 0"); a.tap('#run'); a.ms(200)
    # the Spartan-3E board's display and its knob
    pick(a, 'spartan 3e', 's3e-starter'); a.sample('hello'); a.run(); a.wait("fpga.R.f.d.lcd?.lines?.[1]?.includes('Verilog') || fpga.R.last?.lcd?.lines?.[1]?.includes('Verilog')", 15000); a.ms(200); a.shot('lcd'); assert a.ev("[...document.querySelectorAll('[data-part=lcd] .mono text')].map(e => e.textContent).join('')") == 'HellofromVerilog'; a.tap('#run'); a.ms(200)
    code(a, 'knob', KNOB); a.run(); a.ms(300); a.shot('knob'); names = a.ev("[...document.querySelectorAll('#deck button')].map(b => b.innerText)"); right = [n for n in names if 'right' in n.lower() or '+' in n or 'Turn' in n]; print(names); assert right, names
    mark = "document.querySelector('#fixed [data-part=knob] path').getAttribute('d')"; was = a.ev(mark)
    for _ in range(2): a.g.locator('#deck button').filter(has_text=right[-1].split('\n')[0]).last.tap(); a.ms(250)
    a.wait("fpga.R.f.l.led1 === 1 && fpga.R.f.l.led0 === 0")
    assert a.ev(mark) != was
    # a light for a signal that is on the board's own LED: it moves to a pin of a header; and a wired signal keeps its wire on another board
    pick(a, 'basys', 'basys3'); a.sample('blank'); assert a.ev("fpga.B.pins['led[0]']") == 'U16'; a.tap('#add'); a.ms(350); a.tap('[data-act=addpart][data-v=led]'); a.ms(450); a.shot('ownled'); a.tap('[data-act=link][data-v="led[0]"]'); a.ms(300)
    at = a.ev("fpga.B.pins['led[0]']"); assert at != 'U16' and list(a.ev("fpga.B.links").values()) == [at], at; a.tap('#undo'); a.ms(200); assert a.ev("[fpga.B.pins['led[0]'], Object.keys(fpga.B.links).length]") == ['U16', 0]
    a.ev("goBack()"); a.ms(300); a.tap('#add'); a.ms(350); a.tap('[data-act=addpart][data-v=led]'); a.ms(450); a.tap('[data-act=link][data-v="led[0]"]'); a.ms(300)
    pick(a, 'nexys a7', 'nexys-a7'); at = a.ev("fpga.B.pins['led[0]']"); assert list(a.ev("fpga.B.links").values()) == [at] and a.ev("fpga.B.pins['led[1]']") == 'K15', a.ev("fpga.B.pins"); a.shot('moved')
    # bench only: said on the Build screen, the pins still there to share
    pick(a, 'de10-lite', 'de10-lite'); a.tap('[data-t=build]'); a.ms(200); t = a.ev("document.querySelector('#build').innerText"); assert 'Runs here, can’t build its file' in t and 'Quartus' in t, t; a.shot('benchonly')
