# The logic chips by finger: found by name, placed, a leg joined to another part's leg, to a rail and to a pin, then run.
from lib import app
B = "Object.fromEntries(Object.entries(fpga.B.links))"
with app() as a:
    a.ready(); a.sample('breathe'); a.tap('[data-act=tab][data-t=bench]') if a.g.locator('[data-act=tab][data-t=bench]').count() else None
    a.tap('#add'); a.ms(300); a.g.locator('.find').fill('hex inverter'); a.ms(150)
    names = a.ev("[...document.querySelectorAll('[data-say]:not([hidden]) b')].map(e => e.textContent)"); assert 'SN74LS04' in names and len(names) < 12, names; a.shot('chips-search')
    a.tap('[data-act=addpart][data-v=c7404]'); a.ms(400); a.shot('chips-placed'); chip = a.ev("fpga.B.parts.at(-1)"); assert chip['type'] == 'c7404', chip
    a.ev('fpga.select(0)'); a.ms(100)
    leg = lambda i, l: tuple(a.ev("([i, l]) => fpga.legXY(i, l)", [i, l]))
    led = a.ev("fpga.B.parts.find(p => p.type === 'led').id"); cid = chip['id']; was = a.ev(B)
    # the light's leg, from the code's signal, to the inverter's output; the inverter's input to that signal
    a.drag(leg(led, 'A'), leg(cid, 'y1'), hold=120); a.ms(200); a.shot('chips-joined'); assert a.ev(B)[f'{led}.A'] == f'#{cid}.y1', a.ev(B)
    a.ev("([i, v]) => { fpga.connect(i, 'a1', v); }", [cid, was[f'{led}.A']]); a.ms(150); assert a.ev(B)[f'{cid}.a1'] == was[f'{led}.A']
    # another input held at ground by its sheet, and let go
    x, y = leg(cid, 'a2'); a.touch('touchStart', (x, y)); a.touch('touchEnd'); a.ms(400); a.shot('chips-sheet'); a.tap('[data-act=tie][data-v="=0"]'); a.ms(300); assert a.ev(B)[f'{cid}.a2'] == '=0'
    a.shot('chips-tied'); a.run(); a.ms(600); lv = a.ev(f"fpga.R.f.l['{led}.A']"); assert lv is not None; a.shot('chips-run')
    # inverted: as bright as the other light, on the signal itself, is dark
    other = a.ev("fpga.B.parts.filter(p => p.type === 'led')[1].id"); a.ev("([i, v]) => fpga.connect(i, 'A', v)", [other, was[f'{led}.A']]); a.ms(300)
    for _ in range(8): x, y = a.ev(f"(() => {{ const l = fpga.R.f.l; return [l['{led}.A'], l['{other}.A']]; }})()"); assert abs(x + y - 1) < 0.01, (x, y); a.ms(90)
    # the chip taken away: the light has no wire left, and nothing is broken
    a.tap('#run'); a.ms(200); a.ev("i => fpga.select(i)", cid); a.tap('[data-act=delpart]'); a.ms(300); assert all(str(cid) + '.' not in k + v for k, v in a.ev(B).items()), a.ev(B)
print('chips ok')
