# The demo video: the real app (dist/web) in a drawn phone, driven by touch, each frame kept with its time. python3 demo/record.py → dist/demo.mp4
import asyncio, base64, functools, http.server, os, shutil, subprocess, tempfile, threading
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/dist/demo.mp4'
# Pong's player: where the ball will come down, from two looks at the emulated screen, and which button brings the paddle there.
SEE = """() => { const c = document.querySelector('#gparts canvas'); if (!c?.width) return null; const { data: d, width: w } = c.getContext('2d').getImageData(0, 0, 640, 480), at = (x, y) => (y * w + x) * 4; let ball = null, p = null;
  for (let y = 0; y < 440 && !ball; y += 7) for (let x = 0; x < 640; x += 7) { const i = at(x, y); if (d[i] > 150 && d[i + 1] > 150 && d[i + 2] < 90) { ball = [x, y]; break; } } for (let x = 0; x < 640; x += 3) { const i = at(x, 449); if (d[i] > 150 && d[i + 2] > 150) { p = x + 45; break; } }
  const was = globalThis.seen; if (!ball || p === null) return null; if (!was || Math.abs(ball[1] - was[1]) > 20) { const v = was && [Math.sign(ball[0] - was[0]), Math.sign(ball[1] - was[1])]; globalThis.seen = ball; globalThis.goes = v; } const v = globalThis.goes; if (!v || v[1] <= 0) return null;
  let x = ball[0] + v[0] * (430 - ball[1]); if (x > 620) x = 1240 - x; if (x < 6) x = 12 - x; const off = x + 7 - p; return Math.abs(off) < 22 ? null : off < 0 ? 'left' : 'right'; }"""
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p): p = p.split('?')[0]; return f'{ROOT}/dist/web/{p[5:]}' if p.startswith('/app/') and '..' not in p else f'{ROOT}/demo/stage.html'
    def log_message(s, *a): pass
async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); tmp = tempfile.mkdtemp(); shots = []; fast = []; errs = []; speeds = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={'width': 540, 'height': 960}, device_scale_factor=2, has_touch=True, color_scheme='light'); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)[:300])); c.set_default_timeout(8000)
        await g.goto(f'http://127.0.0.1:{srv.server_port}/'); f = next(x for x in g.frames if '/app/' in x.url); await f.wait_for_function('globalThis.fpga?.B?.top && fpga.warm()', timeout=60000); cdp = await c.new_cdp_session(g); pos = [270, 700]
        async def frame(m): shots.append((m['metadata']['timestamp'], base64.b64decode(m['data']))); await cdp.send('Page.screencastFrameAck', {'sessionId': m['sessionId']})
        cdp.on('Page.screencastFrame', lambda m: asyncio.ensure_future(frame(m)))
        ms = g.wait_for_timeout; ev = f.evaluate
        async def say(t, s=''): await g.evaluate("() => document.querySelector('#say').classList.add('off')"); await ms(230); await g.evaluate("([t,s]) => { const e = document.querySelector('#say'); e.children[0].textContent = t; e.children[1].textContent = s; e.classList.remove('off'); }", [t, s])
        async def move(x, y, t=320): await g.evaluate("([a,b,x,y,t]) => { const d = document.querySelector('#dot'); d.style.opacity = 1; return d.animate([{ transform: `translate(${a}px,${b}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: t, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => 0); }", [*pos, x, y, t]); pos[:] = [x, y]
        async def press(on): await g.evaluate("on => document.querySelector('#dot').classList.toggle('down', on)", on); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart' if on else 'touchEnd', 'touchPoints': [{'x': pos[0], 'y': pos[1]}] if on else []})
        async def away(): await g.evaluate("() => { document.querySelector('#dot').style.opacity = 0; }")
        async def to(sel): b = await f.locator(sel).first.bounding_box(); await move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        async def tap(sel, after=350, hold=90): await to(sel); await press(True); await ms(hold); await press(False); await ms(after)
        async def tapat(x, y, after=350): await move(x, y); await press(True); await ms(90); await press(False); await ms(after)
        async def drag(a, b, t=600, hold=0):
            await move(*a); await press(True)
            for i in range(1, 25): x, y = a[0] + (b[0] - a[0]) * i / 24, a[1] + (b[1] - a[1]) * i / 24; await g.evaluate("([x,y]) => { document.querySelector('#dot').getAnimations().forEach(a => a.cancel()); document.querySelector('#dot').style.transform = `translate(${x}px,${y}px)`; }", [x, y]); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]}); await ms(t / 24)
            await ms(hold); pos[:] = b; await press(False)
        async def ask(t):
            await away()
            for k in range(1, len(t) + 1): await f.locator('#askq').fill(t[:k]); await ms(110)
            await ms(250); await tap('#askf button', 500)
        async def pace(): speeds.append(round(await ev('fpga.R.f?.speed ?? 0'), 2))
        await cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 93, 'maxWidth': 1080, 'maxHeight': 1920}); await ms(2300); await g.evaluate("() => document.querySelector('#card').classList.add('off')"); await ms(500)
        # the running light, on its bench
        await say('The running light', 'LEDs on a breadboard, wired to a Tang Nano 20K'); await ms(1700)
        await say('The last LED has no wire yet', 'Drag one from its leg to a pin'); await ms(500); q = await g.locator('iframe').bounding_box(); at = lambda p: [q['x'] + p[0], q['y'] + p[1]]
        leg = await ev("() => { const r = document.querySelector('#glegs .loose').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"); await drag(at(leg), at(await ev("fpga.pinAt(fpga.B.pins['ext[7]'])")), 1300, 500); assert await ev("!!fpga.B.links['8.A']"); await ms(900)
        await say('Run', 'The design itself runs, at its real speed'); await tap('#run', 200); await f.wait_for_function('fpga.R.on && fpga.R.f'); await away(); await ms(1900); await drag((120, 640), (120, 482)); await away(); await ms(2400); await pace()
        await say('Hold S1: it runs faster'); await to('#deck [data-hold=s1]'); await press(True); await ms(2600); await press(False); await ms(500)
        hit = "t => { const p = fpga.B.parts.find(p => p.type === t), e = document.querySelector(`[data-part=\"${p.id}\"]`) || document.querySelector(`#gparts > :nth-child(${fpga.B.parts.indexOf(p) + 1})`), r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"
        async def part(t): x, y = await ev(hit, t); q = await g.locator('iframe').bounding_box(); return q['x'] + x, q['y'] + y
        await say('Flip the switch: it waits'); await tapat(*await part('switch'), 1700); await tapat(*await part('switch'), 700); await say('Press the button: all on'); await move(*await part('button')); await press(True); await ms(1300); lit = await ev("fpga.B.parts.filter(p => p.type === 'led' && fpga.R.f.l[p.id + '.A'] === 1).length"); assert lit == 8, lit; await press(False); await away(); await ms(700); await pace()
        # its code, changed while it runs
        await tap('[data-t=code]', 300); await say('Change the code while it runs', 'The strip below is the bench, live'); await away(); await ms(1500)
        await ev("() => { const e = document.querySelector('#src'), i = e.value.indexOf('2_700_000') + 9; e.focus(); e.setSelectionRange(i, i); }"); await ms(500); await tap('[data-key=back]', 500); await away(); await say('Ten times faster', 'The bench follows by itself'); await ms(2600); await pace(); await ev('goBack()'); await tap('#undo', 900)
        # files and folders
        await say('Files and folders', 'They slide in over the code'); await tap('#folders', 700); await tap('#tree [data-act=newdir]', 450); await ask('rtl'); await tap('#trees [aria-label="More for top.v"]', 500); await tap('[data-act=fmove]', 500); await tap('[data-act=moveto][data-v=rtl]', 900); await tap('#trees .on button', 500); await away()
        # the waves, the build
        await tap('[data-t=waves]', 300); await say('Every signal, as it runs', 'Drag and pinch, like a map'); await away(); await ms(1500); q = await f.locator('#wv').bounding_box(); y = q['y'] + q['height'] / 2; await drag((q['x'] + 130, y), (q['x'] + 330, y)); await ms(300); await tap('[data-act=win]', 500); await tap('[data-act=win]', 900); await away(); await ms(600)
        await tap('[data-t=build]', 300); await say('Build the file for the real board', 'Yosys and nextpnr, inside the app (sped up)'); await tap('[data-act=build]', 900); await away(); t0 = shots[-1][0]; await f.wait_for_function('fpga.make.file()', timeout=60000); t1 = shots[-1][0]; fast.append((t0, t1)); await ms(300); await say('Ready to load', 'A .fs file for the Tang Nano 20K'); await ms(2300)
        # another idea
        await tap('[data-t=bench]', 300); await say('More ideas to start from'); await tap('#proj', 900); await tap('[data-act=new][data-v=pong]', 300); await f.wait_for_function("fpga.B.top && !fpga.B.wires"); await ms(500); await tap('#run', 200); await f.wait_for_function('fpga.R.on && fpga.R.f'); await away(); await say('Pong on a VGA screen', 'The design draws every pixel'); await drag((90, 660), (90, 545)); held = None
        end = asyncio.get_event_loop().time() + 8
        while asyncio.get_event_loop().time() < end:   # (the ball and the paddle read off the screen, the buttons held as a player would)
            want = await ev(SEE)
            if want != held:
                if held: await press(False)
                if want: k = await f.locator('#deck [data-hold]').nth(0 if want == 'left' else 1).bounding_box(); await move(k['x'] + k['width'] / 2, k['y'] + k['height'] / 2, 90); await press(True)
                held = want
            await ms(35)
        if held: await press(False)
        await away(); await pace()
        await g.evaluate("() => { const c = document.querySelector('#card'); c.children[1].innerHTML = 'Verilog, a bench, waves and a build.<br>All of it offline.'; c.classList.remove('off'); }"); await ms(2600); await cdp.send('Page.stopScreencast'); await ms(200); await b.close()
    srv.shutdown(); shots.sort(key=lambda s: s[0]); lst = open(f'{tmp}/l.txt', 'w'); total = 0
    for i, (t, d) in enumerate(shots):
        open(f'{tmp}/{i}.jpg', 'wb').write(d); dt = (shots[i + 1][0] - t) if i + 1 < len(shots) else 0.5
        for a, z in fast:
            if a <= t < z: dt *= min(1, 3 / (z - a))   # (the build in about three seconds)
        total += dt; lst.write(f"file '{i}.jpg'\nduration {dt:.5f}\n")
    lst.close(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-vf', 'fps=30,scale=1080:1920:flags=lanczos:out_range=tv,format=yuv420p', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart', OUT], check=True); shutil.rmtree(tmp)
    print(f'{OUT}: {total:.0f} s, {len(shots)} frames, build took {fast[0][1] - fast[0][0]:.1f} s, emulation speeds {speeds}, page errors: {errs or "none"}')
asyncio.run(main())
