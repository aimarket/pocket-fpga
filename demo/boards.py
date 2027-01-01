# demo/boards.jpg, for the README: every board of the app, as it is drawn there. After node build.mjs; needs Playwright (Chromium).
import asyncio, json, os, subprocess
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOARDS = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { BOARDS } from './boards/index.js'; console.log(JSON.stringify(Object.values(BOARDS).map(b => [b.id, b.name])))"], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
STYLE = 'body{margin:0;width:1280px;font:600 14px Barlow,sans-serif;color:#0f1419;background:#fff;text-align:center}main{display:grid;grid-template-columns:repeat(8,1fr);gap:24px 18px;padding:26px}div{height:100px;display:flex;align-items:center;justify-content:center;margin-bottom:8px}img{max-width:100%;max-height:100px}'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); g = await b.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1.5); page = f'{ROOT}/dist/web/_boards.html'
        open(page, 'w').write(f'<!doctype html><style>@font-face{{font-family:Barlow;src:url(fonts/barlow-latin-600-normal.woff2)}}{STYLE}</style><main>' + ''.join(f'<section><div><img src="{i}.svg"></div>{n}</section>' for i, n in BOARDS) + '</main>')
        try: await g.goto('file://' + page); await g.evaluate('Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])'); await g.locator('main').screenshot(path=f'{ROOT}/demo/boards.jpg', type='jpeg', quality=82)
        finally: os.remove(page)
        await b.close(); print(len(BOARDS), 'boards,', os.path.getsize(f'{ROOT}/demo/boards.jpg') // 1000, 'KB')
asyncio.run(main())
