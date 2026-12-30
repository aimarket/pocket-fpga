# The drawer of files and folders: opened, folded; files and folders added, moved, renamed, deleted; run and built from folders.
from lib import app
import json, os, tempfile
with app() as a:
    a.ready(); g = a.g; a.tap('[data-t=code]'); names = lambda: a.ev("fpga.B.files.map(f=>f.name)"); tree = lambda: a.ev("[...document.querySelectorAll('#trees .tr span')].map(e=>e.textContent)"); is_open = lambda: a.ev("!document.querySelector('#tree').inert"); err = lambda: a.ev("fpga.B.diags.map(d=>d.message)"); toast = lambda: g.locator('#toast').text_content()
    def ask(t): a.ms(350); g.locator('#askq').fill(t); a.tap('#askf button'); a.ms(300)
    def more(n): a.tap(f'#trees [aria-label="More for {n}"]'); a.ms(350)
    def row(n): a.tap(f'#trees .tr:has(span:text-is("{n}")) button'); a.ms(260)
    assert not is_open(); b = g.locator('#files button').first.bounding_box(); assert b['x'] == 0 and b['width'] >= 44; a.shot('t1'); a.tap('#folders'); a.ms(300); assert is_open(); assert tree() == ['top.v']; a.shot('t2')
    # it slides in from the left, code still to be seen; closed by its button, by the code beside it, by Android's back, by another screen
    d = g.locator('#tree').bounding_box(); assert d['x'] == 0 and 250 < d['width'] < 340, d; a.tap('#folders'); a.ms(300); assert not is_open(); a.tap('#folders'); a.ms(300); g.touchscreen.tap(370, 300); a.ms(300); assert not is_open(); a.tap('#folders'); a.ms(300); assert a.ev("goBack()") and not is_open() and a.ev("fpga.S.tab") == 'code'; a.tap('#folders'); a.ms(300); a.tap('[data-t=bench]'); a.tap('[data-t=code]'); assert not is_open()
    # a folder, a file in it that opens at once; one by its path
    a.tap('#folders'); a.ms(300); a.tap('#tree [data-act=newdir]'); ask('rtl'); assert tree() == ['rtl', 'top.v'] and 'Empty' in g.locator('#trees').text_content(); more('rtl'); a.shot('t3'); a.tap('#sheet [data-act=newfile]'); a.ms(350); assert 'New file in rtl' in g.locator('#sheet h2').text_content(); ask('adder'); assert names() == ['top.v', 'rtl/adder.v'] and not is_open(); assert g.locator('#files .on').text_content() == 'adder.v' and 'module adder' in a.ev("document.querySelector('#src').value")
    a.tap('#files [data-act=newfile]'); a.ms(350); assert 'New file in rtl' in g.locator('#sheet h2').text_content(); ask('cpu/alu.v'); a.tap('#folders'); a.ms(300); a.tap('#tree [data-act=newfile]'); ask('sim/top_tb.v'); assert names() == ['top.v', 'rtl/adder.v', 'rtl/cpu/alu.v', 'sim/top_tb.v'], names(); a.wait("fpga.B.diags && !fpga.B.diags.length")
    a.tap('#folders'); a.ms(300); assert tree() == ['rtl', 'cpu', 'alu.v', 'adder.v', 'sim', 'top_tb.v', 'top.v'], tree(); a.shot('t4'); row('rtl'); assert tree() == ['rtl', 'sim', 'top_tb.v', 'top.v']; row('rtl'); row('adder.v'); assert not is_open() and g.locator('#files .on').text_content() == 'adder.v'
    # what is refused: the same name, nothing, a file as a folder
    a.tap('#folders'); a.ms(300); n = names()
    for t, why in [('top', 'a file by that name'), ('..', 'not a name'), ('top.v/x', 'is a file, not a folder')]: a.tap('#tree [data-act=newfile]'); ask(t); assert why in toast(), toast()
    a.tap('#tree [data-act=newdir]'); ask('RTL'); assert 'a folder by that name' in toast(); assert names() == n
    # moved: the bench goes on, what was typed can still be undone, the folder left empty stays
    row('top.v'); pins = a.ev("JSON.stringify(fpga.B.pins)"); a.ev("(()=>{const e=document.querySelector('#src');e.focus();e.setSelectionRange(0,0)})()"); a.ms(100); a.tap('[data-key=enter]'); a.ms(300); assert a.ev("fpga.B.files[0].text").startswith('\n'); a.ev("goBack()"); a.ms(200); a.run(); a.tap('#folders'); a.ms(300); more('top.v'); a.shot('t5'); a.tap('[data-act=fmove]'); a.shot('t6'); a.tap('[data-act=moveto][data-v=rtl]'); a.ms(500); assert 'rtl/top.v' in names() and is_open(); assert a.ev("fpga.R.on") and err() == [] and a.ev("JSON.stringify(fpga.B.pins)") == pins; a.tap('#run'); a.tap('#undo'); a.ms(300); assert not a.ev("fpga.B.files[0].text").startswith('\n')
    more('alu.v'); a.tap('[data-act=fmove]'); a.tap('[data-act=movenew]'); ask('inc'); assert 'inc/alu.v' in names() and 'cpu' in tree(); more('rtl'); a.tap('[data-act=dren]'); ask('src'); assert names() == ['src/top.v', 'src/adder.v', 'inc/alu.v', 'sim/top_tb.v'], names(); more('inc'); a.tap('[data-act=dmove]'); assert g.locator('[data-act=moveto][data-v=inc]').count() == 0; a.tap('[data-act=moveto][data-v=src]'); a.ms(400); assert 'src/inc/alu.v' in names(); a.wait("fpga.B.top === 'top'")
    # an error marks its file, and the folded folder it is in; two files of one name show where they are
    a.ev("(()=>{fpga.B.files[1].text='module adder(input a output b); endmodule'})()"); more('sim'); a.tap('[data-act=dren]'); ask('test'); a.wait("fpga.B.diags.length > 0"); a.ms(100); assert g.locator('#trees .bad span').all_text_contents() == ['adder.v']; a.shot('t7'); row('src'); assert g.locator('#trees .bad span').all_text_contents() == ['src']; a.tap('#tree [data-act=newfile]'); ask('adder'); assert {'src/adder.v', 'adder.v'} <= set(g.locator('#files button').all_text_contents()); a.tap('#folders'); a.ms(300)
    # deleted: a file, a folder after a question, never the last file; kept through a reload
    more('adder.v'); a.tap('[data-act=fdel]'); a.ms(300); more('test'); a.tap('[data-act=ddel]'); a.shot('t8'); assert 'gone for good' in g.locator('#sheet').text_content(); a.tap('[data-act=ddelyes]'); a.ms(300); assert 'test/top_tb.v' not in names(); n = names(); a.tap('#tree [data-act=newdir]'); ask('docs'); a.ms(400); g.reload(); a.wait("fpga.B?.diags"); a.tap('#folders'); a.ms(300); assert names() == n and 'docs' in tree() and 'cpu' in tree(), tree()
    more('src'); assert g.locator('#sheet [data-act=ddel]').count() == 0; a.ev("goBack()"); more('docs'); a.tap('[data-act=ddel]'); a.ms(200); assert 'docs' not in tree() and g.locator('#sheet').is_hidden()
    # shared and opened again with its folders; an unsafe path made safe
    a.ev("goBack()"); a.tap('[data-act=menu]'); a.ms(350)
    with g.expect_download() as d: a.tap('#sheet [data-act=sharev]')
    assert '/' not in d.value.suggested_filename and '_' not in d.value.suggested_filename, d.value.suggested_filename
    with g.expect_download() as d: a.tap('#sheet [data-act=shareproj]')
    x = json.load(open(d.value.path())); assert [f['name'] for f in x['files']] == n; f = os.path.join(tempfile.mkdtemp(), 'x.json'); x['files'] = [{'name': '../../inc/step.vh', 'text': "`define STEP 3\n"}, {'name': 'rtl/top.v', 'text': "`include \"../inc/step.vh\"\nmodule top(input clk, output reg [5:0] led); initial led = 0; always @(posedge clk) led <= led + `STEP; endmodule\n"}]; x['dirs'] = ['<img src=x onerror=alert(1)>', '..', 3]; json.dump(x, open(f, 'w')); a.ev("goBack()"); a.tap('#proj'); a.ms(400)
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    c.value.set_files(f); a.wait("fpga.B.files.length === 2 && fpga.B.top"); assert names() == ['inc/step.vh', 'rtl/top.v'] and err() == []; a.tap('#folders'); a.ms(300); assert '<img src=x onerror=alert(1)>' in tree(); assert g.locator('#trees img').count() == 0
    # and the .fs made of it
    a.tap('[data-t=build]'); a.tap('[data-act=build]'); a.wait("fpga.make.file()", 60000); assert len(a.ev("fpga.make.file()")) == 4618782
print('tree ok')
