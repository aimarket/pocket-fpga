# Under the project's name: the board and its change, one's own projects, the examples; and a change of board undone.
from lib import app
with app() as a:
    a.ready(); g = a.g; text = lambda s: a.ev("s => document.querySelector(s).innerText", s); sheet = lambda: (a.tap('#proj'), a.ms(400))
    assert text('#proj').split('\n') == ['Running light', 'Tang Nano 20K'], text('#proj'); a.shot('p0')
    sheet(); a.shot('p1'); assert a.ev("[...document.querySelectorAll('#sheet h2')].map(e => e.textContent)") == ['My projects', 'Example projects']; assert 'Tang Nano 20K' in text('.bd') and 'Change' in text('.bd')
    assert a.ev("[...document.querySelectorAll('#sheet .li small')].map(e => e.textContent)") == ['Tang Nano 20K, open now']; assert a.ev("[...document.querySelectorAll('.two2 [data-act=new]')].length") >= 15; a.ev("document.querySelector('.two2').scrollIntoView()"); a.ms(100); a.shot('p2')
    small = a.ev("[...document.querySelectorAll('#sheet button')].filter(b => b.getBoundingClientRect().height < 40).map(b => b.innerText)"); assert small == [], small
    # the board changed there: the project moves, its wires after its signals; the menu no longer has it
    keep = "JSON.stringify([fpga.B.board || '', fpga.B.pins, fpga.B.parts, fpga.B.links, fpga.B.files])"; was = a.ev(keep); a.ev("document.querySelector('.bd').scrollIntoView()"); a.tap('.bd'); a.ms(400); assert 'Running light moves to the one you pick' in text('#sheet p'); a.shot('p3')
    a.tap('[data-act=board][data-v=icestick]'); a.wait("fpga.B.board === 'icestick'"); a.ms(300); assert text('#proj').split('\n')[1] == a.ev("document.querySelector('#pboard').textContent") != 'Tang Nano 20K'; assert '12_000_000' in a.ev("fpga.B.files[0].text"); a.shot('p4'); assert a.ev(keep) != was
    a.tap('[data-act=menu]'); a.ms(400); assert not g.locator('#sheet [data-act=boards]').count(); a.ev("goBack()"); a.ms(200)
    # undone: as it was, its code's clock too, and what was typed since stays
    a.tap('#undo'); a.wait("!fpga.B.board && fpga.B.top"); a.ms(300); assert a.ev(keep) == was, (a.ev(keep), was); assert text('#pboard') == 'Tang Nano 20K' and a.ev("document.querySelector('#undo').disabled"); a.run(); a.ms(300); assert a.ev("Object.values(fpga.R.f.l).some(v => v > 0)"); a.tap('#run'); a.ms(200)
    # a new project and an example start on the board of the open one, whichever was picked last
    sheet(); a.tap('.bd'); a.ms(400); a.tap('[data-act=board][data-v=basys3]'); a.wait("fpga.B.board === 'basys3'"); a.ms(300); sheet(); a.tap('[data-act=new][data-v=blank]'); a.wait("fpga.B.name === 'New project' && fpga.B.top"); assert a.ev("fpga.B.board") == 'basys3'; a.sample('count'); assert a.ev("[fpga.B.name, fpga.B.board]") == ['Counter', 'basys3']
    a.ms(200); sheet(); a.shot('p5'); a.tap('.bd'); a.ms(400); a.tap('[data-act=board][data-v=tangnano20k]'); a.wait("!fpga.B.board && fpga.B.top"); a.ms(200); sheet(); a.tap('#sheet .li:has-text("Running light") [data-act=open]'); a.wait("fpga.B.name === 'Running light' && fpga.B.top"); assert text('#pboard') == 'Basys 3'
    a.ms(200); a.sample('tune'); assert a.ev("fpga.B.board") == 'basys3'
print('projects ok')
