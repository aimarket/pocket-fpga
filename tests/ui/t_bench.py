from lib import app
with app() as a:
    a.ready(); g = a.g; leg = lambda k: a.ev("k => { const [id,l]=k.split('.'); const c=[...document.querySelectorAll('#glegs circle')]; const i=fpga.B.parts.flatMap(p=>Object.keys(fpga.PARTS[p.type].legs).map(l=>p.id+'.'+l)).indexOf(k); const r=c[i].getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]; }", k)
    pin = lambda p: a.ev("p => fpga.pinAt(p)", p)
    # a wire by drag: from the loose leg of LED 8 to pin ext[7] is on
    assert a.ev("fpga.B.links['8.A']") is None; a.ms(100); p7 = a.ev("fpga.B.pins['ext[7]']"); A = leg('8.A'); P = pin(p7)
    a.touch('touchStart', A); [(a.touch('touchMove', (A[0] + (P[0] - A[0]) * i / 14, A[1] + (P[1] - A[1]) * i / 14)), a.ms(12)) for i in range(1, 15)]; a.ms(80); a.shot('b1'); assert g.locator('#lt').text_content() == f'Pin {p7}  ext[7]', g.locator('#lt').text_content(); a.touch('touchEnd'); a.ms(100)
    assert a.ev("fpga.B.links['8.A']") == p7
    # undone, then by the sheet
    a.tap('#undo'); assert a.ev("fpga.B.links['8.A']") is None; x, y = leg('8.A'); g.touchscreen.tap(x, y); a.ms(420); a.shot('b2'); a.tap('.big[data-act=link]'); assert a.ev("fpga.B.links['8.A']") == p7
    # running: the switch pauses, the button lights all, from the deck and on the part itself
    a.run(); a.ms(500); a.shot('b3'); x, y = a.at('[data-hold=p11]'); a.touch('touchStart', (x, y)); a.ms(250); n = a.ev("fpga.B.parts.filter(p=>p.type==='led'&&fpga.R.f.l[p.id+'.A']===1).length"); a.shot('b4'); a.touch('touchEnd'); assert n == 8, n
    a.tap('[data-hold=p12]'); a.ms(200); p0 = a.ev("JSON.stringify(fpga.R.f.l)"); a.ms(400); assert a.ev("JSON.stringify(fpga.R.f.l)") == p0; assert a.ev("fpga.B.state[12]") == 1; a.tap('[data-hold=p12]'); a.ms(400); assert a.ev("JSON.stringify(fpga.R.f.l)") != p0
    # rewired while it runs, the design goes on
    c = a.ev("fpga.R.f.cycle"); x, y = leg('1.A'); q = pin(p7); a.drag((x, y), q, hold=60); a.ms(300); assert a.ev("fpga.B.links['1.A']") == p7 and a.ev("fpga.R.f.cycle") > c; assert a.ev("'1.A' in fpga.R.f.l")
    # panned, pinched, double-tapped, home
    a.drag((330, 500), (330, 250)); a.ms(500); t = a.ev("document.querySelector('#world').style.transform"); assert 'scale' in t; a.shot('b5')
    a.touch('touchStart', (150, 400), (240, 400)); [(a.touch('touchMove', (150 - 6 * i, 400), (240 + 6 * i, 400)), a.ms(12)) for i in range(1, 12)]; a.touch('touchEnd'); a.ms(300); k = float(a.ev("document.querySelector('#world').style.transform").split('scale(')[1][:-1]); assert k > 1.8, k; a.shot('b6'); a.tap('#fit')
    # selected: moved, coloured, removed, back
    b = a.ev("(()=>{const r=document.querySelector('[data-lv=\"3.A\"] circle:nth-of-type(2)').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); g.touchscreen.tap(*b); a.ms(150); a.shot('b7'); a.tap('[data-act=color][data-v=blue]'); assert a.ev("fpga.B.parts[2].color") == 'blue'; a.tap('[data-act=delpart]'); assert a.ev("fpga.B.parts.length") == 9; a.tap('#undo'); assert a.ev("fpga.B.parts.length") == 10
    # the pins' list: moved, swapped, onto the board's own
    a.tap('[data-act=view][data-v=pins]'); a.ms(200); a.shot('b8'); was = a.ev("fpga.B.pins['ext[0]']"); a.tap('[data-act=pick][data-v="ext[0]"]'); a.ms(400); a.shot('b9'); a.tap(f'[data-act=setpin][data-v="{p7}"]'); a.ms(200); assert a.ev("[fpga.B.pins['ext[0]'], fpga.B.pins['ext[7]']]") == [p7, was]
    a.ev("goBack()"); assert a.ev("fpga.S.view") == 'bench'; a.ms(300); assert a.ev("fpga.R.on && fpga.R.f.cycle > 0"); a.tap('#run'); assert not a.ev("fpga.R.on")
    # kept: the same after a reload
    b4 = a.ev("JSON.stringify([fpga.B.pins, fpga.B.links, fpga.B.parts])"); a.ms(400); g.reload(); a.wait("fpga.B && fpga.B.top"); assert a.ev("JSON.stringify([fpga.B.pins, fpga.B.links, fpga.B.parts])") == b4
print('bench ok')
