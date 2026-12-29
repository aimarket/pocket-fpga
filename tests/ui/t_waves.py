from lib import app
with app() as a:
    a.ready(); g = a.g; a.tap('[data-t=waves]'); a.ms(150); a.shot('w0'); assert g.locator('#wempty').is_visible(); a.run(); a.ms(900); a.shot('w1'); W = lambda: a.ev("(()=>{const w=fpga.waves();return {t0:w.t0,len:w.len,cur:w.cur,row:w.row,exact:w.d?.exact,follow:w.follow}})()")
    assert W()['follow']; a.tap('#run'); a.ms(300)
    # to the last step of pos, then one tick: every clock seen exactly
    rows = a.ev("fpga.waves().d.rows.map(r=>r.name)"); x, y = a.ev("(()=>{const r=document.querySelector('#wv').getBoundingClientRect();return [r.x+200,r.y]})()"); rh = max(46, min(62, (g.locator('#wv').bounding_box()['height'] - 26) / (len(rows) + 1))); i = rows.index('pos') + 1; g.touchscreen.tap(x, y + 26 + rh * i + 30); a.ms(200); assert W()['row'] == i, W()
    for _ in range(2): a.tap('[data-act=wprev]'); a.ms(200)
    c = W()['cur']; assert c % 2700000 == 0 and c > 0, c; a.tap('[data-act=wtick]'); a.ms(350); w = W(); assert w['exact'] and w['len'] == 8, w; a.shot('w2'); d = a.ev("Object.fromEntries(fpga.waves().d.rows.map(r=>[r.name,r.e]))"); k = d['cnt']; v = dict(zip(k[::2], k[1::2])); assert v[c] == 0 and v[c - 1] == 2699999 and v[c + 1] == 1, k
    a.tap('[data-act=wnext]'); a.ms(300); assert W()['cur'] == c + 2700000 or 'No later' in g.locator('#toast').text_content()
    # pinched out, dragged, the whole run, the signals chosen
    b = g.locator('#wv').bounding_box(); my = b['y'] + 150; a.touch('touchStart', (100, my), (300, my)); [(a.touch('touchMove', (100 + 8 * j, my), (300 - 8 * j, my)), a.ms(12)) for j in range(1, 11)]; a.touch('touchEnd'); a.ms(300); assert W()['len'] > 20, W(); t = W()['t0']; a.drag((300, my), (150, my)); a.ms(200); assert W()['t0'] > t; a.tap('[data-act=wall]'); a.ms(300); a.shot('w3'); assert W()['t0'] == 0
    a.tap('[data-act=signals]'); a.ms(400); a.shot('w4'); a.tap('[data-act=signal][data-v=s1]'); a.ms(400); a.ev("goBack()"); a.ms(400); assert 's1' not in a.ev("fpga.waves().d.rows.map(r=>r.name)"); a.shot('w5')
    a.run(); a.ms(300); assert W()['follow']; assert a.ev("fpga.R.info.shown.includes('s1')") is False
print('waves ok')
