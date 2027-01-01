from lib import app
import json
with app() as a:
    a.ready(); g = a.g
    # each kind added on an empty bench, moved to its place, drawn, selected, removed
    a.sample('blank'); kinds = a.ev("Object.keys(fpga.PARTS).filter(k => !fpga.PARTS[k].chip && !fpga.PARTS[k].hidden)"); assert len(kinds) >= 18, len(kinds)
    for i, k in enumerate(kinds):
        a.tap('#add'); a.ms(360); (a.shot('p0') if not i else None); a.tap(f'[data-act=addpart][data-v={k}]'); a.ms(120); assert a.ev("fpga.B.parts.at(-1).type") == k, k
        a.ev("goBack()"); a.ms(30); a.ev("goBack()"); assert a.ev("document.querySelector('#add').hidden") is False
        if k in ('keypad', 'vga', 'servo'): a.shot(f'p_{k}'); 
        if a.ev("fpga.B.parts.reduce((n,p)=>n+fpga.PARTS[p.type].rows*(fpga.PARTS[p.type].wide?2:1),0)") > 44: a.ev("while (fpga.B.parts.length) { fpga.B.parts.pop(); } fpga.B.links = {}")
    # a part needing a signal the code lacks: the port added to the code and wired
    a.sample('blank'); a.tap('#add'); a.ms(360); a.tap('[data-act=addpart][data-v=button]'); a.ms(400); a.shot('p1'); a.tap('[data-act=newport]'); a.wait("fpga.B.links['1.Y']"); assert a.ev("fpga.B.files[0].text.includes('input wire in0')"); assert a.ev("fpga.B.diags.filter(d=>d.severity==='error').length") == 0; a.shot('p2')
    # the samples, running: the keypad's display, the monitor, the text display, the serial terminal, the sound, the board's colour LED
    a.sample('keypad'); a.run(); a.ms(300); x, y = a.ev("(()=>{const r=[...document.querySelectorAll('#gparts text')].find(t=>t.textContent==='6').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); a.touch('touchStart', (x, y)); a.ms(200); a.shot('p3'); a.touch('touchEnd'); a.ms(200); assert a.ev("'abcdefg'.split('').map(l=>fpga.R.f.l['1.'+l]).join('')") == '1011111'
    a.sample('pong'); a.run(); a.ms(700); a.shot('p4'); px = a.ev("(()=>{const c=document.querySelector('[data-cv]');const d=c.getContext('2d').getImageData(0,0,640,480).data;return [...d.slice(4*(100*640+30),4*(100*640+30)+4)]})()"); assert px == [0, 0, 255, 255], px
    a.sample('hello'); a.run(); a.wait("fpga.R.last[1]?.lines?.[1].includes('Verilog')"); a.ms(100); a.shot('p5')
    a.sample('shout'); a.run(); a.tap('[data-act=serial]'); a.ms(300); g.locator('#termq').fill('hello, park'); a.tap('#termf button'); a.wait("document.querySelector('#termo').textContent.includes('HELLO, PARK')"); a.shot('p6'); a.ev("goBack()")
    a.sample('tune'); a.run(); a.wait("fpga.R.last[1] > 250"); a.ms(100); a.shot('p7'); a.sample('rainbow'); a.run(); a.wait("fpga.R.last.ws"); a.ms(200); a.shot('p8'); a.sample('count'); a.run(); a.ms(700); a.shot('p9')
print('parts ok')
