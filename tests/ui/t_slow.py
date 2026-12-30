# A slow phone's page (its main thread 5 times slower): frames while it runs, while the bench is moved, and the time of a key.
from lib import app
FPS = "ms => new Promise(ok => { const t = []; const f = x => { t.push(x); if (x - t[0] < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); ok({ fps: Math.round(1000 * d.length / (x - t[0])), p95: Math.round(d[Math.floor(d.length * 0.95)]) }); } }; requestAnimationFrame(f); })"
with app(slow=5, scale=3) as a:
    a.ready(); g = a.g; print('still', a.ev(FPS, 700)); a.run(); a.ms(500); r = a.ev(FPS, 1500); print('running', r, 'speed', a.ev("fpga.R.f.speed.toFixed(2)")); assert r['fps'] > 25, r
    a.ev(f"globalThis.m = null; ({FPS})(1500).then(r => globalThis.m = r)")
    a.touch('touchStart', (200, 600))
    for i in range(50): a.touch('touchMove', (200, 600 - (i if i < 25 else 50 - i) * 12)); a.ms(14)
    a.touch('touchEnd'); a.wait('globalThis.m'); r = a.ev('m'); print('moved while it runs', r); assert r['fps'] > 20, r
    a.sample('pong'); a.run(); a.ms(600); print('the monitor', a.ev(FPS, 1200), 'speed', a.ev("fpga.R.f.speed.toFixed(2)"))
    a.sample('breathe'); a.run(); a.ms(500); a.g.touchscreen.tap(*a.at('[data-cv="1"]')); a.ms(500); r = a.ev(FPS, 1200); print('the oscilloscope, large', r, 'speed', a.ev("fpga.R.f.speed.toFixed(2)")); assert a.g.locator('#scope').is_visible() and r['fps'] > 25, r
    a.sample('knight'); a.tap('[data-t=code]'); a.ms(300); print('a key', a.ev("(()=>{const e=document.querySelector('#src');e.focus();e.setSelectionRange(300,300);const t=[];for(let i=0;i<10;i++){const s=performance.now();e.setRangeText('x',e.selectionStart,e.selectionEnd,'end');e.dispatchEvent(new Event('input'));document.querySelector('#hl').offsetHeight;t.push(performance.now()-s)}return Math.round(t.sort((a,b)=>a-b)[5])})()"), 'ms')
print('slow ok')
