# The app in a phone-sized Chromium, by touch. The page is dist/web on 127.0.0.1 (python3 -m http.server --bind 127.0.0.1 8791 -d dist/web), or URL.
import os
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
U = os.environ.get('URL', 'http://127.0.0.1:8791/index.html'); SHOTS = os.environ.get('SHOTS', '/tmp')
class App:
    def __init__(s, g, cdp): s.g = g; s.cdp = cdp
    def touch(s, kind, *pts): s.cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    def drag(s, a, b, n=12, hold=0):
        s.touch('touchStart', a)
        for i in range(1, n + 1): s.touch('touchMove', (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)); s.g.wait_for_timeout(12)
        if hold: s.g.wait_for_timeout(hold)
        s.touch('touchEnd')
    def tap(s, sel, **k): s.g.locator(sel).first.tap(**k)
    def ev(s, js, *a): return s.g.evaluate(js, *a)
    def wait(s, js, ms=15000): return s.g.wait_for_function(js, timeout=ms)
    def ms(s, n): s.g.wait_for_timeout(n)
    def shot(s, n): s.g.screenshot(path=f'{SHOTS}/{n}.png')
    def ready(s): s.wait('fpga.warm()', 60000)
    def sample(s, k): s.tap('#proj'); s.ms(400); s.tap(f'[data-act=new][data-v={k}]'); s.wait('fpga.B.top || fpga.B.benches?.length'); s.ms(150)
    def run(s): s.tap('#run'); s.wait('fpga.R.on && fpga.R.f')
    def at(s, sel): b = s.g.locator(sel).first.bounding_box(); return (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
@contextmanager
def app(w=390, h=760, dark=False, slow=1, scale=2, reduced=False):
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, has_touch=True, is_mobile=True, color_scheme='dark' if dark else 'light', reduced_motion='reduce' if reduced else 'no-preference')
        c.set_default_timeout(6000); g = c.new_page(); g.on('pageerror', lambda e: errs.append((e.stack or str(e))[:600])); g.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None); out = []; g.on('request', lambda r: out.append(r.url) if not r.url.startswith((U.rsplit('/', 1)[0], 'blob:', 'data:')) else None)
        try:
            cdp = c.new_cdp_session(g)
            if slow > 1: cdp.send('Emulation.setCPUThrottlingRate', {'rate': slow})
            g.goto(U, wait_until='load', timeout=20000); g.wait_for_function('globalThis.fpga && fpga.B && fpga.B.top'); yield App(g, cdp)
        finally:
            print('errors:', errs or 'none', '| asked of the network:', out or 'nothing'); b.close()
