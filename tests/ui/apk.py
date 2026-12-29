# The pages inside the APK, answered as Main.java answers them (its own list of types, its 404s): python3 tests/ui/apk.py 8792, then URL=http://127.0.0.1:8792/index.html
import http.server, re, sys, zipfile
src = open('android/src/io/pocketfpga/bench/Main.java').read(); T = re.search(r'TYPES = Map\.of\((.*?)\);', src).group(1); L = re.findall(r'"([^"]*)"', T); TYPES = dict(zip(L[::2], L[1::2])); Z = zipfile.ZipFile('dist/pocket-fpga-bench.apk')
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        p = s.path.split('?')[0]; t = TYPES.get(p.rsplit('.', 1)[-1])
        try: d = Z.open('assets/web' + p).read() if t and '..' not in p else None
        except KeyError: d = None
        s.send_response(200 if d is not None else 404); s.send_header('Content-Type', t or 'text/plain'); s.end_headers(); s.wfile.write(d or b'')
    def log_message(s, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
