from lib import app
with app() as a:
    a.ready(); g = a.g; a.tap('[data-t=code]'); a.ms(200); src = lambda: a.ev("document.querySelector('#src').value"); err = lambda: a.ev("fpga.B.diags.map(d=>d.message)")
    def caret(s, after=True): a.ev("([s,after]) => { const e=document.querySelector('#src'); e.focus(); const i=e.value.indexOf(s)+(after?s.length:0); e.setSelectionRange(i,i); }", [s, after]); a.ms(60)
    def key(*ks):
        for k in ks:
            sel = {'<-': '[data-key=back]', '\n': '[data-key=enter]', ' ': '[data-key=space]', '^': '[data-key=shift]', '123': '[data-key=num]'}.get(k) or (f'.row [data-k="{k}"]' if g.locator(f'.row [data-k="{k}"]').count() else f'.sym [data-k="{k}"]'); a.tap(sel); a.ms(12)
    # typed with the app's own keys: STEP made smaller while it runs, and the bench follows by itself
    a.run(); a.ms(300); x, y = a.at('#hl > div:nth-child(11)'); g.touchscreen.tap(x - 60, y); a.ms(200); assert a.ev("document.querySelector('#kb').hidden") is False; a.shot('c1')
    caret('STEP = HZ / 10'); key('<-'); a.ms(60); a.shot('c2'); a.wait("fpga.R.src.includes('STEP = HZ / 1;') && !fpga.R.starting", 6000); a.ms(300); assert a.ev("fpga.R.on"); assert err() == []; assert a.ev("fpga.R.f.speed") > 0
    # a missing ; said on its line, put back by one tap
    caret('reg        dir = 0;'); key('<-'); a.wait("fpga.B.diags.length === 1"); a.ev("goBack()"); a.ms(200); a.shot('c3'); assert 'Line 16: a ; is missing' in g.locator('#errbar').text_content(); assert a.ev("fpga.R.on"); a.tap('[data-act=fix]'); assert g.locator('#errbar').is_hidden(); a.wait("fpga.B.diags.length === 0"); assert 'reg        dir = 0;' in src()
    # suggestions, snippets, a new line's indent, undo
    caret('dir = 0;'); key('\n'); key('r', 'e', 'g', ' '); assert a.ev("document.querySelector('#src').value.includes('dir = 0;\\n  reg ')"); key('t', 'i'); a.tap('#sg [data-word=tick]'); assert '  reg tick' in src(); key('^', 'x', '123', '2', '123', 'a', ';'); a.ms(300); assert '  reg tickX2a;' in src(), src()[600:700]; a.shot('c4')
    n = 0
    while 'tickX' in src() and n < 40: a.tap('#undo'); n += 1
    while 'dir = 0;\n  r' in src() and n < 60: a.tap('#undo'); n += 1
    a.ms(300); assert err() == [], err()
    # the space bar moves the caret
    caret('module top'); p = a.ev("document.querySelector('#src').selectionStart"); x, y = a.at('[data-key=space]'); a.drag((x, y), (x + 46, y)); assert a.ev("document.querySelector('#src').selectionStart") == p + 5; a.ev("goBack()")
    # a port renamed letter by letter keeps its pins
    pins = a.ev("[0,1,2].map(i=>fpga.B.pins['ext['+i+']'])"); a.ev("(()=>{const e=document.querySelector('#src');e.focus();e.value=e.value.replaceAll('ext','lamp');e.dispatchEvent(new Event('input'))})()"); a.wait("fpga.B.pins['lamp[0]']"); assert a.ev("[0,1,2].map(i=>fpga.B.pins['lamp['+i+']'])") == pins; assert a.ev("fpga.B.pins['ext[0]']") is None
    # files: one more, its module used, renamed, deleted; a test bench run from its file
    a.ev("goBack()"); a.sample('bench'); a.tap('[data-t=code]'); a.tap('[data-act=file][data-v="1"]'); a.ms(150); a.shot('c5'); assert g.locator('#run span').text_content() == 'Test'; a.tap('#run'); a.wait("document.querySelector('#sheet').textContent.includes('All right')"); a.shot('c6'); a.ms(350); a.tap('[data-act=testwaves]'); a.ms(250); a.shot('c7')
    a.tap('[data-t=code]'); a.tap('[data-act=newfile]'); a.ms(350); g.locator('#askq').fill('adder'); a.tap('#askf button'); a.ms(300); assert a.ev("fpga.B.files.map(f=>f.name)") == ['counter.v', 'counter_tb.v', 'adder.v']; assert err() == [], err(); a.shot('c8')
    a.tap('[data-act=file][data-v="2"]'); a.ms(350); a.tap('[data-act=totop]'); a.wait("fpga.B.top === 'adder'"); a.ms(100); assert a.ev("Object.keys(fpga.B.pins).join()") == 'clk'; a.tap('[data-act=file][data-v="2"]'); a.ms(350); a.tap('[data-act=fdel]'); a.ms(100); assert a.ev("fpga.B.files.length") == 2
print('code ok')
