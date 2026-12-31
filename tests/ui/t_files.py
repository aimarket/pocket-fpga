from lib import app
import json, tempfile, os
with app() as a:
    a.ready(); g = a.g; a.tap('[data-t=build]'); a.ms(150); a.shot('f0'); a.tap('[data-act=build]'); a.ms(700); a.shot('f1')
    # meanwhile: the bench runs while it builds
    a.tap('[data-t=bench]'); a.run(); a.ms(300); assert a.ev("fpga.make.busy()"); a.tap('#run'); a.wait("!fpga.make.busy()", 60000); a.tap('[data-t=build]'); a.ms(200); a.shot('f2'); assert 'is ready' in g.locator('#build h2').text_content(), g.locator('#build').text_content()
    with g.expect_download() as d: a.tap('[data-act=sharefs]')
    t = open(d.value.path()).read(); assert d.value.suggested_filename == 'running_light.fs' and len(t) == 4618782 and '\n' in t, (d.value.suggested_filename, len(t))
    # out of date after a change; kept through a reload
    a.ms(200); g.reload(); a.wait("fpga.B?.top"); a.wait("document.querySelector('#build h2')?.textContent.includes('is ready')"); a.ev("(()=>{fpga.B.files[0].text=fpga.B.files[0].text.replace('HZ / 10','HZ / 11')})()"); a.tap('[data-t=bench]'); a.tap('[data-t=build]'); assert g.locator('#build h2').text_content() == 'Out of date'
    # the project out, and in again; renamed, copied, deleted
    a.tap('[data-act=menu]'); a.ms(400); a.shot('f3')
    with g.expect_download() as d: a.tap('#sheet [data-act=shareproj]')
    p = d.value.path(); x = json.load(open(p)); assert x['app'] == 'pocket-fpga' and len(x['parts']) == 10 and 'state' not in x; a.ev("goBack()"); a.tap('#proj'); a.ms(400); a.shot('f4')
    f = os.path.join(tempfile.mkdtemp(), 'x.json'); open(f, 'w').write(json.dumps(x))
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    c.value.set_files(f); a.wait("fpga.B.name === 'Running light 2' && fpga.B.top"); assert a.ev("Object.keys(fpga.B.links).length") == 9
    v = os.path.join(os.path.dirname(f), 'and2.v'); open(v, 'w').write('module and2(input a, input b, output y); assign y = a & b; endmodule'); a.tap('#proj'); a.ms(400)
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    c.value.set_files(v); a.wait("fpga.B.name === 'and2' && fpga.B.top === 'and2'"); assert a.ev("Object.keys(fpga.B.pins).length") == 3
    j = os.path.join(os.path.dirname(f), 'bad.json'); open(j, 'w').write('{"files": 3, "name": "<img src=x onerror=alert(1)>"}'); a.tap('#proj'); a.ms(400)
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    c.value.set_files(j); a.ms(300); assert 'not a project' in g.locator('#toast').text_content()
    a.tap('#proj'); a.ms(400); i = a.ev("fpga.B.id"); a.tap(f'[data-act=more][data-v={i}]'); a.tap('[data-act=rename]'); g.locator('#askq').fill('Gate <b>'); a.tap('#askf button'); a.ms(400); assert g.locator('#pname').text_content() == 'Gate <b>'; a.tap(f'[data-act=more][data-v={i}]'); a.shot('f5'); a.tap('[data-act=del]'); a.tap('[data-act=delyes]'); a.ms(200); assert a.ev("fpga.B.name") != 'Gate <b>'; assert a.ev("Object.keys(localStorage).length") == 3, a.ev("Object.keys(localStorage)")
    # a project for a board this app lacks is refused, not opened wrong
    a.tap('#proj'); a.ms(400)
    with g.expect_file_chooser() as c: a.tap('[data-act=import]')
    open(j, 'w').write(json.dumps({**x, 'board': 'nano9k'})); c.value.set_files(j); a.ms(300); assert 'for a board this app does not have' in g.locator('#toast').text_content()
print('files ok')
