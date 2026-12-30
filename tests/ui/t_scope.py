from lib import app
import json
with app() as a:
    a.ready(); g = a.g; txt = lambda s: g.locator(s).inner_text().replace('\n', ' '); SC = 'fpga.R.s[1]'
    box = lambda s: g.locator(s).bounding_box()
    # the sample: its screen lives on the bench, a tap opens it large; what it measures
    a.sample('breathe'); a.run(); a.wait(f"{SC}?.ch[0]?.m?.frequency"); a.ms(500); a.shot('s1'); assert g.locator('#scope').is_hidden()
    x, y = a.at('[data-cv="1"]'); g.touchscreen.tap(x, y); a.ms(400); assert g.locator('#scope').is_visible(); f = a.ev(f"{SC}.ch[0].m.frequency"); assert abs(f - 27e6 / 16384) < 2, f; a.wait("document.querySelector('#sch').innerText.includes('1.65 kHz')"); a.shot('s2')
    # the bench still answers under it, and scrolls clear of it
    b = box('#sc'); assert b['y'] > 300; a.touch('touchStart', a.at('#deck [data-hold=s1]')); a.ms(300); d1 = a.ev(f"{SC}.ch[0].m.duty"); a.ms(500); d2 = a.ev(f"{SC}.ch[0].m.duty"); a.touch('touchEnd'); assert abs(d1 - d2) < 0.2, (d1, d2); w = a.ev(f"(() => {{ const s = {SC}, e = s.ch[0].e; let h = 0; for (let i = 0; i < e.length; i += 2) if (e[i + 1] === 1) h += (e[i + 2] ?? 1) - e[i]; return h * 100; }})()"); assert abs(w - d2) < 20, (w, d2)
    # its knobs: the time base by hand, by two fingers, its own again; the edge; the ways to start
    d = a.ev(f"{SC}.tdiv"); a.tap('[data-act=sctime][data-v="-1"]'); a.wait(f"{SC}.tdiv < {d}"); assert 'a square' in txt('#sct'); t = a.ev(f"{SC}.tdiv"); m = (b['x'] + b['width'] / 2, b['y'] + 70)
    a.touch('touchStart', (m[0] - 30, m[1]), (m[0] + 30, m[1])); [(a.touch('touchMove', (m[0] - 30 - 4 * i, m[1]), (m[0] + 30 + 4 * i, m[1])), a.ms(12)) for i in range(1, 14)]; a.touch('touchEnd'); a.wait(f"{SC}.tdiv < {t}"); a.shot('s3')
    a.tap('[data-act=sctime][data-v="0"]'); a.wait(f"{SC}.auto"); assert 'auto' in txt('#sct'); a.tap('#sce'); assert 'CH1 ↓' in txt('#sce'); a.tap('#sce'); assert 'CH2 ↑' in txt('#sce'), txt('#sce'); a.tap('#sce'); a.tap('#sce'); assert 'CH1 ↑' in txt('#sce')
    # one shot kept, a finger across it measures a period, edge to edge; another taken; stopped, it stays and is looked at closer
    a.tap('#scm'); a.tap('#scm'); a.wait(f"{SC}.held"); assert g.locator('#sca').is_visible(); s = a.ev(SC); e = s['ch'][0]['e']; ups = [e[i] for i in range(2, len(e), 2) if e[i + 1] == 1]; assert len(ups) > 1, e
    X = lambda q: b['x'] + q * b['width']; a.touch('touchStart', (X(ups[0]) + 4, m[1])); [(a.touch('touchMove', (X(ups[0]) + (X(ups[1]) - X(ups[0]) - 5) * i / 9, m[1])), a.ms(12)) for i in range(1, 10)]; a.ms(80); a.shot('s4'); a.touch('touchEnd')
    assert abs((ups[1] - ups[0]) * (s['b'] - s['a']) - 16384 / 27e6) < 4e-6; at = s['trig']; a.tap('#sca'); a.wait(f"{SC}.held && {SC}.trig > {at}")
    a.tap('#run'); a.ms(300); tr = a.ev(f"{SC}.trig"); d = a.ev(f"{SC}.tdiv"); a.tap('[data-act=sctime][data-v="-1"]'); a.wait(f"{SC}.tdiv < {d}"); assert abs(a.ev(f"{SC}.trig") - tr) < 1e-9; assert a.ev(f"{SC}.ch[0].e.length") >= 4; a.shot('s5')
    a.ev("goBack()"); assert g.locator('#scope').is_hidden(); assert a.ev("fpga.B.parts[0].mode") == 'single'
    # one added by hand on the running light: its probe dropped on a pin that has a signal; a slow signal rolls
    a.sample('knight'); a.tap('#add'); a.ms(360); g.locator('[data-act=addpart][data-v=scope]').scroll_into_view_if_needed(); a.shot('s6'); a.tap('[data-act=addpart][data-v=scope]'); a.ms(400); a.shot('s7'); assert 'What should CH1 show?' in txt('#sheet h2'); a.ev("goBack()"); a.ev("goBack()")
    i = a.ev("fpga.B.parts.at(-1).id"); leg = lambda l: a.ev(f"""(() => {{ const k = fpga.B.parts.flatMap(p => Object.keys(fpga.PARTS[p.type].legs).map(l => p.id + '.' + l)).indexOf('{i}.{l}'), r = document.querySelectorAll('#glegs circle')[k].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }})()"""); pin = a.ev("fpga.B.pins['ext[0]']")
    a.ev("fpga.B.parts.at(-1).row"); L = leg('CH1'); print('leg at', L, 'pin', pin); links = a.ev("JSON.stringify(fpga.B.links)"); pins = a.ev("JSON.stringify(fpga.B.pins)")
    g.touchscreen.tap(*L); a.ms(450); a.tap('#sheet [data-act=link][data-v="ext[0]"]'); a.ms(200); assert a.ev(f"fpga.B.links['{i}.CH1']") == pin; assert a.ev("JSON.stringify(fpga.B.pins)") == pins; a.shot('s8')
    a.ev("goBack()"); a.run(); a.ms(2600); s = a.ev(f"fpga.R.s[{i}]"); assert s['b'] - s['a'] >= 1 and s['ch'][1] is None and s['ch'][0]['name'] == 'ext[0]', s; a.ev(f"document.querySelector('[data-cv=\"{i}\"]')") ; a.shot('s9')
    # kept with the project, and only what is sound is taken from a file
    a.tap('#run'); a.ev(f"fpga.B.parts.at(-1).tdiv = 0.5"); a.sample('blank'); p = json.dumps({'app': 'pocket-fpga', 'name': 'x', 'files': [{'name': 'top.v', 'text': 'module top(input clk, output reg q); always @(posedge clk) q <= ~q; endmodule'}], 'parts': [{'id': 1, 'type': 'scope', 'row': 2, 'side': 'C', 'tdiv': 0.5, 'mode': 'evil', 'edge': 'fall', 'src': 9}, {'id': 2, 'type': 'scope', 'row': 12, 'side': 'C', 'tdiv': 3}], 'pins': {}, 'links': {}})
    g.locator('#pickfile').set_input_files({'name': 'x.fpga.json', 'mimeType': 'application/json', 'buffer': p.encode()}); a.wait("fpga.B.name === 'x'"); assert a.ev("JSON.stringify(fpga.B.parts.map(({tdiv, mode, edge, src}) => ({tdiv, mode, edge, src})))") == '[{"tdiv":0.5,"edge":"fall"},{}]'
print('scope ok')
