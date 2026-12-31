# The demo video: the real app (dist/web) in a drawn phone, driven by touch, each frame kept with its time. python3 demo/record.py → dist/demo.mp4; with short: dist/demo-short.mp4, half a minute; with clips: demo/*.gif, a feature each, for the README
import asyncio, base64, http.server, os, shutil, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SHORT = 'short' in sys.argv; CLIPS = 'clips' in sys.argv; OUT = f'{ROOT}/dist/demo{"-short" if SHORT else ""}.mp4'
# Pong's player: where the ball will come down, from two looks at the emulated screen, and which button brings the paddle there.
SEE = """() => { const c = document.querySelector('#gparts canvas'); if (!c?.width) return null; const { data: d, width: w } = c.getContext('2d').getImageData(0, 0, 640, 480), at = (x, y) => (y * w + x) * 4; let ball = null, p = null;
  for (let y = 0; y < 440 && !ball; y += 7) for (let x = 0; x < 640; x += 7) { const i = at(x, y); if (d[i] > 150 && d[i + 1] > 150 && d[i + 2] < 90) { ball = [x, y]; break; } } for (let x = 0; x < 640; x += 3) { const i = at(x, 449); if (d[i] > 150 && d[i + 2] > 150) { p = x + 45; break; } }
  const was = globalThis.seen; if (!ball || p === null) return null; if (!was || Math.abs(ball[1] - was[1]) > 20) { const v = was && [Math.sign(ball[0] - was[0]), Math.sign(ball[1] - was[1])]; globalThis.seen = ball; globalThis.goes = v; } const v = globalThis.goes; if (!v || v[1] <= 0) return null;
  let x = ball[0] + v[0] * (430 - ball[1]); if (x > 620) x = 1240 - x; if (x < 6) x = 12 - x; const off = x + 7 - p; return Math.abs(off) < 22 ? null : off < 0 ? 'left' : 'right'; }"""
YELLOW, RED, GREEN, CREAM = '#ffc21a', '#ff5a3c', '#23c16b', '#f4efe4'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p):
        p = p.split('?')[0]
        for at, to in (('/app/', 'dist/web'), ('/barlow/', 'node_modules/@fontsource/barlow/files')):
            if p.startswith(at) and '..' not in p: return f'{ROOT}/{to}/{p[len(at):]}'
        return f'{ROOT}/demo/stage.html'
    def log_message(s, *a): pass
async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); tmp = tempfile.mkdtemp(); shots = []; fast = []; cuts = []; errs = []; speeds = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={'width': 540, 'height': 960}, device_scale_factor=2, has_touch=True, color_scheme='light'); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)[:300])); c.set_default_timeout(8000)
        await g.goto(f'http://127.0.0.1:{srv.server_port}/'); f = next(x for x in g.frames if '/app/' in x.url); await f.wait_for_function('globalThis.fpga?.B?.top && fpga.warm()', timeout=60000); cdp = await c.new_cdp_session(g); pos = [270, 700]
        async def frame(m): shots.append((m['metadata']['timestamp'], base64.b64decode(m['data']))); await cdp.send('Page.screencastFrameAck', {'sessionId': m['sessionId']})
        cdp.on('Page.screencastFrame', lambda m: asyncio.ensure_future(frame(m)))
        ms = g.wait_for_timeout; ev = f.evaluate
        # a colour spreads from the finger behind the phone; over: over it too, what changes under it not seen
        async def wash(c, over=False): await g.evaluate("([c, x, y, over]) => { const w = document.querySelector('#wash'); w.classList.toggle('over', over); w.style.background = c; return w.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(1150px at ${x}px ${y}px)` }], { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).finished.then(a => { document.body.style.background = c; if (!over) a.cancel(); }); }", [c, *pos, over])
        async def bare(): await g.evaluate("() => { const w = document.querySelector('#wash'); w.getAnimations().forEach(a => a.cancel()); w.classList.remove('over'); }")
        async def look(k): await g.evaluate("k => { document.body.className = k; }", k); await ms(60)
        async def say(t, s='', c=None):
            if c: asyncio.ensure_future(wash(c))
            await g.evaluate("() => document.querySelector('#say').classList.add('off')"); await ms(230); await g.evaluate("([t,s]) => { const e = document.querySelector('#say'); e.children[0].textContent = t; e.children[1].textContent = s; e.classList.remove('off'); }", [t, s])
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
        # the first frame is the video's thumbnail: the bench close by, all its lights on; they run, and a colour takes it to where the story starts
        await ev("() => { fpga.B.links['8.A'] = fpga.B.pins['ext[7]']; document.querySelector('#run').click(); }"); await f.wait_for_function('fpga.R.on && fpga.R.f'); await ev("y => document.querySelector('#cv').dispatchEvent(new WheelEvent('wheel', { deltaY: y, bubbles: true, cancelable: true }))", 100); await to('#deck [data-hold=p11]'); await press(True); await away(); await ms(400); await look('hero'); await ms(500)
        await cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 93, 'maxWidth': 1080, 'maxHeight': 1920}); await ms(700 if SHORT else 1200); await press(False); await ms(800 if SHORT else 1600)
        await wash(RED, True); a = shots[-1][0]; await look('away'); await ev("() => { delete fpga.B.links['8.A']; document.querySelector('#run').click(); document.querySelector('[data-t=code]').click(); document.querySelector('[data-t=bench]').click(); document.querySelector('#fit').click(); }"); await ms(500); await bare(); await ms(100); fast.append((a, shots[-1][0], 0)); await look(''); await ms(250)
        now = lambda: shots[-1][0]
        async def wire(t):
            q = await g.locator('iframe').bounding_box(); at = lambda p: [q['x'] + p[0], q['y'] + p[1]]; leg = await ev("() => { const r = document.querySelector('#glegs .loose').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
            await drag(at(leg), at(await ev("fpga.pinAt(fpga.B.pins['ext[7]'])")), t, 400); assert await ev("!!fpga.B.links['8.A']")
        async def allon(t): await move(*await part('button')); await press(True); await ms(t); lit = await ev("fpga.B.parts.filter(p => p.type === 'led' && fpga.R.f.l[p.id + '.A'] === 1).length"); assert lit == 8, lit; await press(False)
        async def play(s):   # (the ball and the paddle read off the screen, the buttons held as a player would)
            held = None; end = asyncio.get_event_loop().time() + s
            while asyncio.get_event_loop().time() < end:
                want = await ev(SEE)
                if want != held:
                    if held: await press(False)
                    if want: k = await f.locator('#deck [data-hold]').nth(0 if want == 'left' else 1).bounding_box(); await move(k['x'] + k['width'] / 2, k['y'] + k['height'] / 2, 90); await press(True)
                    held = want
                await ms(35)
            if held: await press(False)
        hit = "t => { const p = fpga.B.parts.find(p => p.type === t), r = document.querySelector(`[data-part=\"${p.id}\"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"
        async def part(t): x, y = await ev(hit, t); q = await g.locator('iframe').bounding_box(); return q['x'] + x, q['y'] + y
        async def short():
            await say('Wire it by touch', 'An LED to a pin of the FPGA board'); await ms(500); await wire(1000); await ms(700)
            await tap('#run', 100); await say('Run it', 'Real Verilog, at its real speed', GREEN); await f.wait_for_function('fpga.R.on && fpga.R.f'); await drag((120, 640), (120, 482), 450); await away(); await ms(1400); await pace(); await allon(900); await ms(300)
            await tap('[data-t=code]', 150); await say('Change the code as it runs', 'The strip below is the bench, live', YELLOW); await away(); await ms(900); await ev("() => { const e = document.querySelector('#src'), i = e.value.indexOf('2_700_000') + 9; e.focus(); e.setSelectionRange(i, i); }"); await ms(500); await tap('[data-key=back]', 300); await away(); await say('Ten times faster', 'The bench follows by itself'); await ms(1500); await pace(); await ev('goBack()')
            await tap('[data-t=waves]', 100); await say('See every signal', c=CREAM); await away(); await ms(1500)
            await tap('[data-t=build]', 200); await say('Build it for the real board', 'Yosys and nextpnr, in the app (sped up)', RED); await tap('[data-act=build]', 500); await away(); a = now(); await f.wait_for_function('fpga.make.file()', timeout=60000); fast.append((a, now(), 1.3)); await ms(1300)
            a = now(); await f.locator('[data-t=bench]').tap(); await f.locator('#proj').tap(); await ms(450); await f.locator('[data-act=new][data-v=pong]').tap(); await f.wait_for_function('fpga.B.top && !fpga.B.wires'); await ms(300); await f.locator('#run').tap(); await f.wait_for_function('fpga.R.on && fpga.R.f'); await drag((90, 660), (90, 545), 200); await away(); await ms(300); fast.append((a, now(), 0))
            await say('Even Pong', 'The design draws every pixel', GREEN); await play(4); await away(); await pace()
        async def clip(name, c, scene):
            await away(); await g.evaluate("c => { document.body.style.background = c; }", c); await ms(450); a = now(); await scene(); await away(); await ms(600); cuts.append((name, a, now()))
        async def sample(k): await f.locator('[data-t=bench]').tap(); await f.locator('#proj').tap(); await ms(450); await f.locator(f'[data-act=new][data-v={k}]').tap(); await f.wait_for_function('fpga.B.top && !fpga.B.wires'); await ms(400)
        async def run(): await f.locator('#run').tap(); await f.wait_for_function('fpga.R.on && fpga.R.f'); await ms(500)
        async def clips():
            async def c_wire(): await wire(1400); await ms(900)
            await clip('wire', RED, c_wire)
            await run(); await drag((120, 640), (120, 482), 450)
            async def c_run(): await ms(1300); await to('#deck [data-hold=s1]'); await press(True); await ms(1200); await press(False); await ms(200); await allon(900)
            await clip('run', GREEN, c_run)
            await f.locator('[data-t=code]').tap(); await ev("() => { const e = document.querySelector('#src'), i = e.value.indexOf('2_700_000') + 9; e.focus(); e.setSelectionRange(i, i); }"); await ms(300)
            async def c_code(): await ms(1300); await tap('[data-key=back]', 300); await away(); await ms(2300)
            await clip('code', YELLOW, c_code); await ev('goBack()'); await f.locator('#undo').tap()
            async def c_files(): await tap('#folders', 500); await tap('#tree [data-act=newdir]', 400); await ask('rtl'); await tap('#trees [aria-label="More for top.v"]', 450); await tap('[data-act=fmove]', 450); await tap('[data-act=moveto][data-v=rtl]', 1100)
            await clip('files', CREAM, c_files); await ev('goBack()'); await f.locator('[data-t=waves]').tap()
            async def c_waves(): await ms(1000); await tap('[data-act=win]', 400); await tap('[data-act=win]', 500); q = await f.locator('#wv').bounding_box(); y = q['y'] + q['height'] / 2; await drag((q['x'] + 110, y), (q['x'] + 320, y), 700); await ms(300)
            await clip('waves', GREEN, c_waves); await f.locator('[data-t=build]').tap()
            async def c_build(): await tap('[data-act=build]', 500); await away(); a = now(); await f.wait_for_function('fpga.make.file()', timeout=60000); fast.append((a, now(), 2.5)); await ms(1500)
            await clip('build', RED, c_build); await sample('breathe'); await run()
            async def c_scope(): await ms(3600)
            await clip('scope', YELLOW, c_scope); await sample('count')
            async def c_part(): await tap('#add', 900); await tap('[data-act=addpart][data-v=bar]', 1500)
            await clip('part', RED, c_part); await sample('pong'); await run(); await drag((90, 660), (90, 545), 200)
            async def c_pong(): await play(5)
            await clip('pong', GREEN, c_pong)
        async def full():
            # the running light, on its bench
            await say('The running light', 'LEDs on a breadboard, wired to a Tang Nano 20K'); await ms(1700)
            await say('The last LED has no wire yet', 'Drag one from its leg to a pin'); await ms(500); await wire(1300); await ms(900)
            await say('Run', 'The design itself runs, at its real speed', GREEN); await tap('#run', 200); await f.wait_for_function('fpga.R.on && fpga.R.f'); await away(); await ms(1900); await drag((120, 640), (120, 482)); await away(); await ms(2400); await pace()
            await say('Hold S1: it runs faster'); await to('#deck [data-hold=s1]'); await press(True); await ms(2600); await press(False); await ms(500)
            await say('Flip the switch: it waits'); await tapat(*await part('switch'), 1700); await tapat(*await part('switch'), 700); await say('Press the button: all on'); await allon(1300); await away(); await ms(700); await pace()
            # its code, changed while it runs
            await tap('[data-t=code]', 300); await say('Change the code as it runs', 'The strip below is the bench, live', YELLOW); await away(); await ms(1500)
            await ev("() => { const e = document.querySelector('#src'), i = e.value.indexOf('2_700_000') + 9; e.focus(); e.setSelectionRange(i, i); }"); await ms(500); await tap('[data-key=back]', 500); await away(); await say('Ten times faster', 'The bench follows by itself'); await ms(2600); await pace(); await ev('goBack()'); await tap('#undo', 900)
            # files and folders
            await say('Files and folders', 'They slide in over the code', CREAM); await tap('#folders', 700); await tap('#tree [data-act=newdir]', 450); await ask('rtl'); await tap('#trees [aria-label="More for top.v"]', 500); await tap('[data-act=fmove]', 500); await tap('[data-act=moveto][data-v=rtl]', 900); await tap('#trees .on button', 500); await away()
            # the waves, the build
            await tap('[data-t=waves]', 300); await say('Every signal, as it runs', 'Drag and pinch, like a map', GREEN); await away(); await ms(1500); q = await f.locator('#wv').bounding_box(); y = q['y'] + q['height'] / 2; await drag((q['x'] + 130, y), (q['x'] + 330, y)); await ms(300); await tap('[data-act=win]', 500); await tap('[data-act=win]', 900); await away(); await ms(600)
            await tap('[data-t=build]', 300); await say('Build the file for the real board', 'Yosys and nextpnr, inside the app (sped up)', RED); await tap('[data-act=build]', 900); await away(); t0 = now(); await f.wait_for_function('fpga.make.file()', timeout=60000); fast.append((t0, now(), 3)); await ms(300); await say('Ready to load', 'A .fs file for the Tang Nano 20K'); await ms(2300)
            # an example project
            await tap('[data-t=bench]', 300); await say('Example projects, ready to run', c=YELLOW); await tap('#proj', 900); await tap('[data-act=new][data-v=pong]', 300); await f.wait_for_function("fpga.B.top && !fpga.B.wires"); await ms(500); await tap('#run', 200); await f.wait_for_function('fpga.R.on && fpga.R.f'); await away(); await say('Pong on a VGA screen', 'The design draws every pixel', GREEN); await drag((90, 660), (90, 545)); await play(8)
            await away(); await pace()
        await (clips if CLIPS else short if SHORT else full)()
        await wash(YELLOW, True); a = shots[-1][0]; await g.evaluate("() => { const [b, s, m] = document.querySelector('#head').children; b.innerHTML = 'Pocket<br>FPGA bench'; s.textContent = 'Verilog on a phone, offline.'; m.textContent = 'Built on Silinx, Yosys and nextpnr'; }"); await look('hero'); await ms(200); await bare(); await ms(100); fast.append((a, shots[-1][0], 0)); await ms(1600 if SHORT else 3000); await cdp.send('Page.stopScreencast'); await ms(200); await b.close()
    srv.shutdown(); shots.sort(key=lambda s: s[0])
    def film(some, out, how, last=0.5):   # (those frames, each for as long as it was seen)
        total = 0; at = tempfile.mkdtemp(dir=tmp); lst = open(f'{at}/l.txt', 'w')
        for i, (t, d) in enumerate(some):
            dt = (some[i + 1][0] - t) if i + 1 < len(some) else last
            for a, z, s in fast:
                if a <= t < z: dt *= min(1, s / (z - a))   # (the build in a few seconds; what opens Pong, not at all)
            if not dt: continue
            open(f'{at}/{i}.jpg', 'wb').write(d); total += dt; lst.write(f"file '{i}.jpg'\nduration {dt:.5f}\n")
        lst.close(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{at}/l.txt', *how, out], check=True); return total
    if CLIPS:
        def gif(cut):   # (the phone alone, small enough for a page of nine)
            name, a, z = cut; out = f'{ROOT}/demo/{name}.gif'; n = film([s for s in shots if a <= s[0] <= z], out, ['-filter_complex', 'fps=12.5,crop=iw*5/6:ih*41/48:iw/12:ih/8,scale=300:-1:flags=lanczos,split[x][y];[x]palettegen=max_colors=96:stats_mode=diff[p];[y][p]paletteuse=dither=none:diff_mode=rectangle'], 1.2); return f'{name}.gif: {n:.1f} s, {os.path.getsize(out) / 1e3:.0f} KB'
        with ThreadPoolExecutor(4) as pool: print(*pool.map(gif, cuts), sep='\n')
    else:
        total = film(shots, OUT, ['-vf', 'fps=30,scale=1080:1920:flags=lanczos:out_range=tv,format=yuv420p', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart']); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OUT, '-frames:v', '1', OUT.replace('.mp4', '-cover.png')], check=True); print(f'{OUT}: {total:.0f} s')
    shutil.rmtree(tmp); print(f'{len(shots)} frames, build took {max(z - a for a, z, s in fast):.1f} s, emulation speeds {speeds}, page errors: {errs or "none"}')
asyncio.run(main())
