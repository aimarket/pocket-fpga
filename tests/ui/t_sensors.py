# The sensors by finger: their sliders under the bench while the design runs, on the part itself, and in its bar; a voltage on the scope.
from lib import app
with app() as a:
    a.ready(); a.sample('dimmer'); pot = a.ev("fpga.B.parts.find(p => PARTS_dial(p))?.id".replace('PARTS_dial(p)', "p.type === 'pot'")); led = a.ev("fpga.B.parts.find(p => p.type === 'led').id"); part = f'[data-part="{pot}"]'
    assert a.ev(f"fpga.B.links['2.A0']") == f'#{pot}.OUT', a.ev('fpga.B.links')
    a.run(); a.ms(700); lit = lambda: a.ev(f"fpga.R.f.l['{led}.A']"); assert abs(lit() - 0.5) < 0.03, lit(); s = a.g.locator('#deck input[type=range]'); assert s.count() == 1
    # by the slider
    b = s.bounding_box(); y = b['y'] + b['height'] / 2; a.drag((b['x'] + b['width'] / 2, y), (b['x'] + b['width'] * 0.9, y)); a.ms(500); v = a.ev(f'fpga.B.state[{pot}][0]'); assert 85 < v < 97, v; assert abs(lit() - v / 100) < 0.03, (lit(), v)
    assert a.g.locator('#deck .dial b').text_content() == f'{v} %' and f'{v} %' in a.g.locator(part).text_content(); a.shot('sensors-slider')
    # on the part
    a.ev(f"fpga.look ? fpga.look({pot}) : 0"); x, y = a.ev(f"fpga.legXY({pot}, 'OUT')"); a.ms(100)
    if y < 480: a.drag((x - 45, y + 20), (x - 155, y + 22)); a.ms(500); w = a.ev(f'fpga.B.state[{pot}][0]'); assert 35 < v - w < 65, (v, w); assert abs(lit() - w / 100) < 0.03; v = w
    a.tap('#run'); a.ms(300); assert a.ev(f'fpga.B.state[{pot}][0]') == v
    # in its bar, stopped; kept
    a.ev(f'fpga.select({pot})'); a.ms(200); s = a.g.locator('#selbar input[type=range]'); s.evaluate("e => { e.value = 20; e.dispatchEvent(new Event('input', { bubbles: true })); }"); a.shot('sensors-bar'); assert a.ev(f'fpga.B.state[{pot}][0]') == 20 and '20 %' in a.g.locator('#selbar').text_content()
    a.ev('fpga.select(0)'); a.ms(600); a.g.reload(); a.wait('globalThis.fpga && fpga.B && fpga.B.top'); a.ready(); a.run(); a.ms(700); assert abs(lit() - 0.2) < 0.03, lit(); a.tap('#run'); a.ms(200)
    # the picker has them; two sliders of one part
    a.tap('#add'); a.ms(300); t = a.g.locator('#sheet').text_content(); assert all(n in t for n in ('Sensors', 'Voltages', 'Measuring', 'Range sensor', 'Function generator', 'SD card', 'Stepper motor')), t; a.shot('sensors-picker'); a.tap('[data-act=addpart][data-v=fgen]'); a.ms(400); t = a.g.locator('#sheet').text_content(); assert 'Voltages' in t and t.index('ADC A0') < t.index('LED bar'), t; a.shot('sensors-leg'); a.ev('goBack()'); a.ms(300); assert a.g.locator('#selbar input[type=range]').count() == 2; a.shot('sensors-fgen'); a.tap('[data-act=delpart]')
    # voltages on the scope: said in volts
    a.sample('wave'); a.run(); a.ms(2500); a.tap('[data-act=tab][data-t=bench]') if a.g.locator('[data-act=tab][data-t=bench]').count() else None; a.ev("fpga.select(1)"); a.ms(200); a.tap('[data-act=scopen]'); a.ms(1500); t = a.g.locator('#sch').text_content(); a.shot('sensors-scope'); assert ' V' in t and 'Hz' in t and 'DAC VOUTA' in t, t
    # a voltmeter on the DAC, from its sheet
    a.ev('goBack()'); a.tap('#run'); a.ms(300); a.ev('fpga.select(0)'); a.ms(200); a.tap('#add'); a.ms(300); a.tap('[data-act=addpart][data-v=voltmeter]'); a.ms(400); a.shot('sensors-probe'); a.tap('[data-act=join][data-v="2.VOUTB"]'); a.ms(300); vm = a.ev('fpga.B.parts.at(-1).id'); assert a.ev(f"fpga.B.links['{vm}.V']") == '#2.VOUTB'; a.ev('fpga.select(0)'); a.run(); a.ms(1500); v = a.ev(f"document.querySelector('[data-part=\"{vm}\"] .val').textContent"); assert v.endswith(' V') and 1.2 < float(v[:-2]) < 2.1, v; a.shot('sensors-volts')
print('sensors ok')
