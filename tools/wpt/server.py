#!/usr/bin/env python3
"""Minimal WPT-style static server (tooling only, §2.1).

Serves a WPT checkout over http://127.0.0.1 with the conventions the
reftest runner needs:
- `.headers` sidecar files (one `Name: value` per line) are appended
  to the response.
- `?pipe=` query pipes: `sub` (variable substitution), `status(N)`.
  `trickle(...)` is accepted and ignored (documented subset).
- `.sub.` in the filename enables substitution without a pipe query.
Substitution variables (subset): {{host}}, {{ports[http][0]}},
{{ports[https][0]}}, {{headers[Name]}}, {{GET[name]}}, {{path}}.
HTTPS is not served (documented; reftest execution uses http).
"""
import mimetypes
import os
import re
import threading
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def substitute(text, handler, query, path):
    headers = handler.headers
    port = handler.server.server_address[1]
    ports = getattr(handler.server, "wpt_ports", (port, port))

    def repl(match):
        expr = match.group(1).strip()
        if expr == "host" or expr == "hosts[][]":
            return "127.0.0.1"
        if expr == "ports[http][0]" or expr == "ports[https][0]":
            return str(ports[0])
        if expr == "ports[http][1]":
            return str(ports[1])
        if expr == "path":
            return path
        m = re.match(r"headers\[([^\]]+)\]", expr)
        if m:
            return headers.get(m.group(1), "")
        m = re.match(r"GET\[([^\]]+)\]", expr)
        if m:
            return query.get(m.group(1), [""])[0]
        return match.group(0)

    return re.sub(r"\{\{([^}]+)\}\}", repl, text)


class _Handler(BaseHTTPRequestHandler):
    server_version = "RaitonWPT/1.0"

    def log_message(self, *args):
        pass

    def do_GET(self):
        self._serve(body=True)

    def do_HEAD(self):
        self._serve(body=False)

    def _serve(self, body):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)
        query = urllib.parse.parse_qs(parsed.query)
        root = self.server.wpt_root
        fs_path = os.path.normpath(os.path.join(root, path.lstrip("/")))
        if not fs_path.startswith(os.path.abspath(root)) or not os.path.isfile(fs_path):
            self.send_response(404)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        pipes = []
        if "pipe" in query:
            pipes = query["pipe"][0].split("|")
        is_sub = ".sub." in os.path.basename(fs_path) or "sub" in pipes
        status = 200
        for pipe in pipes:
            m = re.match(r"status\((\d+)\)", pipe)
            if m:
                status = int(m.group(1))
        with open(fs_path, "rb") as fh:
            data = fh.read()
        if is_sub:
            text = data.decode("utf-8", "surrogateescape")
            text = substitute(text, self, query, path)
            data = text.encode("utf-8", "surrogateescape")
        extra_headers = []
        headers_path = fs_path + ".headers"
        if os.path.isfile(headers_path):
            with open(headers_path, encoding="utf-8", errors="replace") as fh:
                for line in fh:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if ":" in line:
                        name, value = line.split(":", 1)
                        extra_headers.append((name.strip(), value.strip()))
        content_type, _ = mimetypes.guess_type(fs_path)
        if content_type is None:
            content_type = "text/html" if fs_path.endswith((".html", ".htm", ".xhtml")) else "application/octet-stream"
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        for name, value in extra_headers:
            self.send_header(name, value)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if body:
            self.wfile.write(data)


class WPTServer:
    def __init__(self, root):
        self.root = os.path.abspath(root)
        self._httpd = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
        self._remote_httpd = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
        self._httpd.wpt_root = self.root
        self._remote_httpd.wpt_root = self.root
        ports = (self._httpd.server_address[1], self._remote_httpd.server_address[1])
        self._httpd.wpt_ports = ports
        self._remote_httpd.wpt_ports = ports
        self._thread = None
        self._remote_thread = None

    @property
    def port(self):
        return self._httpd.server_address[1]

    @property
    def remote_port(self):
        return self._remote_httpd.server_address[1]

    @property
    def base_url(self):
        return f"http://127.0.0.1:{self.port}"

    def start(self):
        self._thread = threading.Thread(target=self._httpd.serve_forever, daemon=True)
        self._remote_thread = threading.Thread(target=self._remote_httpd.serve_forever, daemon=True)
        self._thread.start()
        self._remote_thread.start()
        return self

    def stop(self):
        self._httpd.shutdown()
        self._httpd.server_close()
        self._remote_httpd.shutdown()
        self._remote_httpd.server_close()
        if self._thread is not None:
            self._thread.join(timeout=5)
        if self._remote_thread is not None:
            self._remote_thread.join(timeout=5)

    def __enter__(self):
        return self.start()

    def __exit__(self, *exc):
        self.stop()
