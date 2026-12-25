"""Shared helpers for the checks: a local web server for the repo and a headless Chrome with software WebGL."""
import os, shutil, threading, http.server, functools
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME_ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

def chrome_path():
    for p in ('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'):
        if os.path.exists(p): return p
    return None  # fall back to Playwright's bundled Chromium

def launch(p):
    kw = {'args': CHROME_ARGS}
    if chrome_path(): kw['executable_path'] = chrome_path()
    return p.chromium.launch(**kw)

class _Quiet(http.server.SimpleHTTPRequestHandler):
    extra_headers = {}
    def end_headers(self):
        for k, v in self.extra_headers.items(): self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a): pass

def serve(directory, port, headers=None):
    H = type('H', (_Quiet,), {'extra_headers': headers or {}})
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=directory))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv
