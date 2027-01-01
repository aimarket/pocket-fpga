# Import: a zip as GitHub makes them, one of several designs, a board to choose, a missing file joined later; what the phone hands over; and Export, brought back in.
import io, json, zipfile
from lib import app
TOP = 'module top(input clk, input btn, output [5:0] led);\n  wire [5:0] v; count u(.clk(clk), .v(v)); assign led = btn ? 6\'d0 : ~v;\nendmodule\n'
COUNT = '`include "../inc/defs.vh"\nmodule count(input clk, output [5:0] v);\n  reg [1:0] n = 0; reg [7:0] m [0:3]; reg [7:0] q = 0; initial $readmemh("rom.hex", m);\n  always @(posedge clk) begin n <= n + 1; q <= m[n]; end assign v = q[`W-1:0];\nendmodule\n'
CST = 'IO_LOC "clk" 52;\nIO_PORT "clk" IO_TYPE=LVCMOS33;\nIO_LOC "btn" 3;\n' + ''.join(f'IO_LOC "led[{i}]" {p};\n' for i, p in enumerate([10, 11, 13, 14]))
FILES = {'README.md': '# Blink', 'src/top.v': TOP, 'src/rtl/count.v': COUNT, 'src/inc/defs.vh': '`define W 6\n', 'src/rom.hex': '3f 2a 15 00\n', 'src/old.vhd': 'entity old is end;', 'pins.cst': CST, 'photo.png': 'x\0y'}
def zipped(files, root=''):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
        for n, t in files.items(): z.writestr(root + n, t)
    return b.getvalue()
with app() as a:
    a.ready(); g = a.g; text = lambda s='#sheet': a.ev("s => document.querySelector(s).innerText", s)
    def give(*l): g.locator('#pickfile').set_input_files([{'name': n, 'mimeType': 'application/octet-stream', 'buffer': d if isinstance(d, bytes) else d.encode()} for n, d in l])
    def sheet(t): a.wait(f"document.querySelector('#sheet h2')?.textContent.includes({json.dumps(t)})"); a.ms(400)
    # a zip: its folders, its board, its pins, its memory; what stayed behind is said; it runs
    a.tap('#proj'); a.ms(400); assert 'Saved on this phone' in text()
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    c.value.set_files({'name': 'blink-main.zip', 'mimeType': 'application/zip', 'buffer': zipped(FILES, 'blink-main/')}); sheet('blink is in'); a.shot('i1'); t = text()
    assert '4 files, on the Tang Nano 9K.' in t and '6 of 8 signals have the pins of pins.cst. The others got theirs by name' in t and 'old.vhd' in t and 'VHDL' in t, t; assert a.ev("[fpga.B.board, fpga.B.top, fpga.B.pins.clk, fpga.B.pins['led[3]']]") == ['tangnano9k', 'top', '52', '14']; assert a.ev("fpga.B.diags") == []
    small = a.ev("[...document.querySelectorAll('#sheet button')].filter(b => b.getBoundingClientRect().height < 40).map(b => b.innerText)"); assert small == [], small
    a.tap('[data-act=seein]'); a.ms(200); assert a.ev("fpga.B.files.map(f => f.name)") == ['top.v', 'rtl/count.v', 'inc/defs.vh', 'rom.hex']; a.shot('i2'); a.tap('[data-t=bench]'); a.run(); a.ms(400); a.tap('#run'); a.ms(200)
    # the pins the file gives a signal the code has later
    a.ev("fpga.B.files[0].text = fpga.B.files[0].text.replace('output [5:0] led', 'output extra, output [5:0] led')"); a.tap('[data-t=code]'); a.wait("fpga.B.ports.length === 4 || fpga.B.ports.length === 3")
    # out, for Silinx, and in again: the same
    a.tap('[data-t=bench]'); a.tap('[data-act=menu]'); a.ms(400); a.shot('i3'); a.tap('[data-act=export]'); a.ms(400); a.shot('i4'); assert 'Import Project' in text()
    with g.expect_download() as d: a.tap('[data-act=sharezip]')
    z = zipfile.ZipFile(d.value.path()); assert d.value.suggested_filename == 'blink.zip' and sorted(z.namelist()) == ['constraints/top.cst', 'silinx.json', 'src/inc/defs.vh', 'src/rom.hex', 'src/rtl/count.v', 'src/top.v'], z.namelist(); pins = a.ev("fpga.B.pins"); a.ev('goBack()')
    give(('blink.zip', open(d.value.path(), 'rb').read())); sheet('blink 2 is in'); assert a.ev("fpga.B.pins") == pins and a.ev("fpga.B.board") == 'tangnano9k'; assert 'All 8 signals' in text() or a.ev("fpga.B.ports.length") == 4, text(); a.ev('goBack()')
    # several designs in one: which; closed without an answer, nothing is brought in
    many = {**{f'ex/{d}/{n}': t for d in ('uart', 'lights') for n, t in {'top.v': TOP, 'count.v': COUNT.replace('../inc/', ''), 'defs.vh': '`define W 6', 'x.cst': CST}.items()}}
    n = a.ev("Object.keys(localStorage).length"); give(('many.zip', zipped(many))); sheet('Which design?'); a.shot('i5'); a.ev('goBack()'); a.ms(200); assert a.ev("Object.keys(localStorage).length") == n and a.ev('fpga.B.name') == 'blink 2'
    give(('many.zip', zipped(many))); sheet('Which design?'); a.tap('#sheet .li:has-text("lights")'); sheet('lights is in'); t = text(); a.shot('i6'); assert 'Missing: rom.hex. It cannot run without.' in t, t; a.tap('[data-act=seebad]'); a.ms(300); assert 'rom.hex is not in the project' in text('#errbar'), text('#errbar'); a.shot('i7')
    # the file it lacked, on its own: it joins
    give(('rom.hex', '01 02 03 04')); sheet('Add to lights?'); a.shot('i8'); a.tap('#sheet .big'); a.wait("fpga.B.files.length === 4 && !fpga.B.diags.length && fpga.B.top"); a.tap('[data-t=bench]'); a.run(); a.ms(300); a.tap('#run'); a.ms(200)
    # a pin file on its own: the signals move; one of another maker's is refused
    give(('new.cst', CST.replace('"btn" 3', '"btn" 25'))); sheet('Add to lights?'); a.tap('#sheet .big'); a.wait("fpga.B.pins.btn === '25'"); a.ms(200); give(('a.pcf', 'set_io clk 35')); a.ms(300); assert 'takes a .cst pin file' in text('#toast')
    # a board that cannot be told: the likely ones with their pictures
    give(('p.zip', zipped({'top.v': 'module top(input a, output [1:0] led); assign led = {a, ~a}; endmodule', 'a.xdc': 'set_property PACKAGE_PIN M14 [get_ports {led[0]}]\n'}))); sheet('Which board is it for?'); a.ms(400); a.shot('i9'); t = text(); assert 'None of these: use the Tang Nano 9K' in t, t; a.tap('#sheet [data-act=choose][data-v=zybo-z7]'); sheet('p is in'); assert a.ev("[fpga.B.board, fpga.B.pins['led[0]']]") == ['zybo-z7', 'M14'], a.ev("fpga.B.pins")
    a.ev('goBack()')
    # what cannot come in says why
    for l, why in [([('x.vhd', 'entity x is end;')], 'VHDL'), ([('x.zip', zipped({'a.txt': 'hello'}))], 'no Verilog'), ([('x.zip', b'PK\x03\x04junk')], 'cannot be read'), ([('x.v', 'a' * 2100000)], 'too large'), ([('silinx.json', '{"name": "x", "files": []}')], 'no Verilog')]:
        give(*l); a.ms(500); assert why in text('#toast'), (why, text('#toast')); assert a.ev('fpga.B.name') == 'p' and a.ev("document.querySelector('#sheet').hidden")
    # handed over by the phone ("Open with", "Share"; android/…/Main.java): as the app starts, and while it is open; each only once
    g.route('**/in/*', lambda r: r.fulfill(status=200 if r.request.url.endswith(('/in/0', '/in/1')) else 404, body=zipped(FILES, 'blink-main/') if r.request.url.endswith('/in/0') else TOP))
    g.add_init_script('''globalThis.handed = [{ name: 'sent.zip', size: 900 }]; globalThis.Phone = { given: () => { const l = globalThis.handed; globalThis.handed = []; return JSON.stringify(l); }, bars() {}, awake() {}, share(...a) { globalThis.shared = a; }, save(...a) { globalThis.saved = a; } };''')
    g.reload(); a.wait("globalThis.fpga?.B?.top"); sheet('sent is in'); a.ev('goBack()'); a.ev("takeGiven()"); a.ms(300); assert a.ev("document.querySelector('#sheet').hidden"); a.ev("globalThis.handed = [{ name: 'old.zip', size: 9 }, { name: 'gone.v', size: 9 }, { name: 'gone2.v', size: 9 }]; takeGiven()"); a.ms(400); assert 'gone2.v cannot be opened' in text('#toast'), text('#toast')
    a.tap('[data-act=menu]'); a.ms(400); a.tap('[data-act=export]'); a.ms(400); a.shot('i10'); a.tap('[data-act=savezip]'); a.wait("globalThis.saved"); s = a.ev("globalThis.saved"); import base64; assert s[0] == 'sent.zip' and s[2] is True and 'src/top.v' in zipfile.ZipFile(io.BytesIO(base64.b64decode(s[1]))).namelist()
print('import ok')
