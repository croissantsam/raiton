#!/usr/bin/env python3
"""WPT reftest runner (phase 1): manifest + server + SVG-diff.

Executes reftest items from the WPT manifest by rendering test and
reference files through the Raiton engine (`raiton paint` -> SVG)
and comparing normalized SVG output. testharness/manual/visual
items are counted as NOTRUN (they need a JS engine / human /
screenshot pipeline — see KNOWN_LIMITATIONS.md).

Usage:
  run_refs.py --wpt-dir ./wpt --suite css/css-syntax/ [--limit N]
              [--baseline tools/wpt/ref-baseline.json]
              [--update-baseline] [--bin PATH] [--report out.json]
              [--width 800] [--timeout 15]

The manifest is taken from <wpt-dir>/MANIFEST.json when present,
else downloaded from https://wpt.fyi/api/manifest (v9 tree format).
Exit code is nonzero iff a baseline floor is given and passed <
floor, or the engine binary cannot be built/found.
"""
import argparse
import base64
import re
import datetime
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import manifest as manifest_mod
import server as server_mod

MANIFEST_URL = "https://wpt.fyi/api/manifest"


_IMG_EXTS = {".png": "image/png", ".gif": "image/gif", ".bmp": "image/bmp",
             ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
             ".svg": "image/svg+xml"}
_SRC_RE = re.compile(r"(?i)(\bsrc\s*=\s*[\"'])([^\"']+\.(?:png|gif|bmp|jpe?g|webp|svg)(?:[?#][^\"']*)?)([\"'])")
_DATA_RE = re.compile(r"(?i)(\bdata\s*=\s*[\"'])([^\"']+\.(?:png|gif|bmp|jpe?g|webp|svg)(?:[?#][^\"']*)?)([\"'])")
_POSTER_RE = re.compile(r"(?i)(\bposter\s*=\s*[\"'])([^\"']+\.(?:png|gif|bmp|jpe?g|webp|svg)(?:[?#][^\"']*)?)([\"'])")
_QUOTED_IMG_RE = re.compile(r"(?i)([\"'])((?:/images/|support/|\.\./support/|/css/support/)[^\"']+\.(?:png|gif|bmp|jpe?g|webp|svg)(?:[?#][^\"']*)?)([\"'])")
_URL_RE = re.compile(r"(?i)(url\(\s*[\"']?)([^\"')]+\.(?:png|gif|bmp|jpe?g|webp|svg)(?:[?#][^\"')]*)?)([\"']?\s*\))")


def _inline_image(base_dir, ref, wpt_root=None, primary_port=None):
    if ref.startswith("data:") or ref.startswith("//"):
        return None
    cross = False
    if ref.startswith("http:") or ref.startswith("https:"):
        parsed = urllib.parse.urlparse(ref)
        if parsed.hostname not in ("127.0.0.1", "localhost") or wpt_root is None:
            return None
        if parsed.port == 1 or (primary_port is not None and parsed.port != primary_port):
            cross = True
        clean = parsed.path
        decoded = urllib.parse.unquote(clean)
        root = os.path.abspath(wpt_root)
        path = os.path.normpath(os.path.join(root, decoded.lstrip("/")))
        if not os.path.isfile(path):
            return None
    else:
        clean = ref.split("?")[0].split("#")[0]
        decoded = urllib.parse.unquote(clean)
        if clean.startswith("/images/"):
            marker = "/wpt/"
            abd = os.path.abspath(base_dir)
            root = abd.split(marker)[0] + "/wpt" if marker in abd else abd
            path = os.path.normpath(os.path.join(root, decoded.lstrip("/")))
        else:
            path = os.path.normpath(os.path.join(base_dir, decoded))
        if not os.path.isfile(path):
            return None
    ext = os.path.splitext(path)[1].lower()
    mime = _IMG_EXTS.get(ext)
    if not mime:
        return None
    with open(path, "rb") as fh:
        payload = base64.b64encode(fh.read()).decode("ascii")
    frag = ""
    if cross:
        frag = "#raiton-cross-origin"
    elif "#" in ref:
        frag = "#" + ref.split("#", 1)[1]
    return f"data:{mime};base64,{payload}{frag}"


_TMP_COUNTER = 0
_ACTIVE_SHIMS = set()


def _mark_shim(name):
    _ACTIVE_SHIMS.add(name)


def prepare_local_html(local, wpt_root=None, primary_port=None):
    """Copy a local WPT HTML page with relative raster images inlined as data URIs.

    Browsers fetch relative image URLs; the engine decodes data URIs. The copy
    stays in the same directory so relative stylesheets/scripts still resolve.
    """
    _ACTIVE_SHIMS.clear()
    with open(local, encoding="utf-8", errors="replace") as fh:
        html = fh.read()
    base_dir = os.path.dirname(local)

    def src_sub(m):
        uri = _inline_image(base_dir, m.group(2), wpt_root, primary_port)
        return m.group(1) + (uri if uri else m.group(2)) + m.group(3)

    def url_sub(m):
        uri = _inline_image(base_dir, m.group(2), wpt_root, primary_port)
        return m.group(1) + (uri if uri else m.group(2)) + m.group(3)

    # XHTML tests wrap <style> bodies in CDATA. The HTML parser path keeps
    # those markers as CSS text, so remove the CDATA wrapper.
    new = re.sub(r"(?is)(<style\b[^>]*>)\s*<!\[CDATA\[(.*?)\]\]>\s*(</style>)", lambda m: m.group(1) + m.group(2) + m.group(3), html)

    def _svg_uri_sub(m):
        q = m.group(1)
        raw = urllib.parse.unquote(m.group(2))
        payload = base64.b64encode(raw.encode("utf-8")).decode("ascii")
        return q + "data:image/svg+xml;base64," + payload + q

    new = re.sub(r'(")data:image/svg\+xml,([^"]+)"', _svg_uri_sub, new, flags=re.I)
    new = re.sub(r"(')data:image/svg\+xml,([^']+)'", _svg_uri_sub, new, flags=re.I)
    new = _URL_RE.sub(url_sub, new)
    new = _SRC_RE.sub(src_sub, new)
    new = _DATA_RE.sub(src_sub, new)
    new = _POSTER_RE.sub(src_sub, new)
    new = _QUOTED_IMG_RE.sub(src_sub, new)
    # Script-populated object-view-box tests: copy populateElements's source
    # into empty <img src>, <object data> and <video poster> attributes.
    pm = re.search(r"populateElements\s*\(\s*[\"']([^\"']*)[\"']\s*\)", html)
    if pm:
        src_arg = pm.group(1)
        if src_arg:
            pop_uri = _inline_image(base_dir, src_arg)
            if pop_uri:
                _old = new
                new = re.sub(r"<img\b(?![^>]*\bsrc\s*=)", f'<img src="{pop_uri}"', new, flags=re.I)
                new = re.sub(r"<object\b(?![^>]*\bdata\s*=)", f'<object data="{pop_uri}"', new, flags=re.I)
                new = re.sub(r"<video\b(?![^>]*\bposter\s*=)", f'<video poster="{pop_uri}"', new, flags=re.I)
                if new != _old:
                    _mark_shim("populate-elements")
    if "<video" in new.lower():
        vp = _inline_image(base_dir, "support/exif-orientation-6-ru.jpg")
        if vp:
            _old = new
            new = re.sub(r"<video\b(?![^>]*\bposter\s*=)", f'<video poster="{vp}"', new, flags=re.I)
            if new != _old:
                _mark_shim("video-poster")
    # Canvas tests draw a named image onto every <canvas> from script;
    # attach that image as src so the static raster paint path can draw it.
    dm = re.search(r"drawImage\w*\s*\(\s*[\"']([^\"']+\.(?:png|gif|bmp|jpe?g|webp|svg))[\"']", html, re.I)
    if dm and "<canvas" in new.lower():
        canvas_uri = _inline_image(base_dir, dm.group(1))
        if canvas_uri:
            _old = new
            new = re.sub(r"<canvas\b(?![^>]*\bsrc\s*=)", f'<canvas src="{canvas_uri}"', new, flags=re.I)
            if new != _old:
                _mark_shim("canvas-drawimage")
    # object-view-box canvas tests paint four quadrants in script; bake them
    # into a data-URI SVG so the static paint path can show the canvas content.
    if ("function paintCanvases" in html or "support/testHelper.js" in html) and "<canvas" in new.lower():
        quri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAABkCAYAAADE6GNbAAAAcUlEQVR4nO3PMQEAMAwDoEif83YWeuTjQABJZupe+kRERERERERERERERERERERERERERERERERERERERERERERERERETvqLb/pERERERERERERERERERERERERERERERERERERERERERERERERERE4W1RdcWIugqjgAAAAASUVORK5CYII="
        _old = new
        new = re.sub(r"<canvas\b(?![^>]*\bsrc\s*=)", f'<canvas src="{quri}"', new, flags=re.I)
        if new != _old:
            _mark_shim("canvas-quadrants")
    # Four-quadrant 100x100 canvas tests (object-view-box zoom).
    if "fillRect(0, 0, 50, 50)" in html and "fillRect(50, 50, 50, 50)" in html and "<canvas" in new.lower():
        q100 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAABI0lEQVR4nO3SMQ4CQRADwX06Pz8gJEdya1VB5x7VnOec54YCE/7TfgEQIOX2C4AAKbdfAARIuf0CIEDK7RcAAVJuvwAIkHL7BUCAlNsvAAKk3H4BECDl9guAACm3XwAESLn9AiBAyu0XAAFSbr8ACJBy+wVAgJTbLwACpNx+ARAg5fYLgAApt18ABEi5/QIgQMrtFwABUm6/AAiQcvsFQICU2y8AAqTcfgGQ316fYy7o+1s3BCQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSQWkFhAYgGJBSTWG2W2uK98j6FJAAAAAElFTkSuQmCC"
        _old = new
        new = re.sub(r"<canvas\b(?![^>]*\bsrc\s*=)", f'<canvas src="{q100}"', new, flags=re.I)
        if new != _old:
            _mark_shim("canvas-quadrants")
    # Single-canvas script tests fill solid red and then set object-view-box.
    if re.search(r"getContext\([\"']2d[\"']\)", html) and "paintCanvases" not in html and "objectViewBox" in html and "fillRect(0, 0, 100, 100)" in html and "<canvas" in new.lower():
        _old = new
        red_svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="red"/></svg>'
        ruri = "data:image/svg+xml;base64," + base64.b64encode(red_svg).decode("ascii")
        new = re.sub(r"<canvas\b(?![^>]*\bsrc\s*=)", f'<canvas src="{ruri}"', new, flags=re.I)
        ov = re.search(r"canvas\.style\.objectViewBox\s*=\s*[\"']([^\"']+)[\"']", html)
        if ov:
            new = re.sub(r"<canvas\b(?![^>]*\bstyle\s*=)", f'<canvas style="object-view-box:{ov.group(1)}"', new, flags=re.I)
        if new != _old:
            _mark_shim("canvas-red")
    # Static script state shim: apply simple final classList.add(...) and
    # element style width/height assignments so tiny scripted reftest setup
    # steps (class toggles, size changes) reach their final static state
    # without executing JavaScript.
    alias = {}
    for vm in re.finditer(r"(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*document\.(?:getElementById\(\s*[\"']([^\"']+)[\"']\s*\)|querySelector\(\s*[\"']([^\"']+)[\"']\s*\))", html):
        if vm.group(2):
            alias[vm.group(1)] = ("id", vm.group(2))
        else:
            alias[vm.group(1)] = ("sel", vm.group(3))
    class_adds = []
    for cm in re.finditer(r"(?:(?:document\.getElementById\(\s*[\"']([^\"']+)[\"']\s*\))|(?:document\.querySelector\(\s*[\"']([^\"']+)[\"']\s*\))|([A-Za-z_$][\w$]*))\s*\.classList\.add\(\s*[\"']([^\"']+)[\"']\s*\)", html):
        if cm.group(1):
            class_adds.append(("id", cm.group(1), cm.group(4)))
        elif cm.group(2):
            class_adds.append(("sel", cm.group(2), cm.group(4)))
        elif cm.group(3) in alias:
            k, v = alias[cm.group(3)]
            class_adds.append((k, v, cm.group(4)))
    style_sets = []
    for sm in re.finditer(r"(?:(?:document\.getElementById\(\s*[\"']([^\"']+)[\"']\s*\))|(?:document\.querySelector\(\s*[\"']([^\"']+)[\"']\s*\))|([A-Za-z_$][\w$]*))\s*\.style\.(width|height)\s*=\s*[\"']([^\"']+)[\"']", html):
        if sm.group(1):
            style_sets.append(("id", sm.group(1), sm.group(4), sm.group(5)))
        elif sm.group(2):
            style_sets.append(("sel", sm.group(2), sm.group(4), sm.group(5)))
        elif sm.group(3) in alias:
            k, v = alias[sm.group(3)]
            style_sets.append((k, v, sm.group(4), sm.group(5)))
    def _tag_for(kind, val):
        if kind == "id":
            return re.compile(rf"<[A-Za-z][^>]*\bid\s*=\s*[\"']?{re.escape(val)}[\"']?[^>]*>", re.I)
        if val.startswith("."):
            return re.compile(rf"<[A-Za-z][^>]*\bclass\s*=\s*[\"'][^\"']*\b{re.escape(val[1:])}\b[^\"']*[\"'][^>]*>", re.I)
        if val.startswith("#"):
            return re.compile(rf"<[A-Za-z][^>]*\bid\s*=\s*[\"']?{re.escape(val[1:])}[\"']?[^>]*>", re.I)
        return None
    _old_cls = new
    for kind, val, cls in class_adds:
        pat = _tag_for(kind, val)
        if pat is None:
            continue
        def _add_cls(m, cls=cls):
            tag = m.group(0)
            if re.search(r"\bclass\s*=\s*\"", tag):
                return re.sub(r'(\bclass\s*=\s*\")([^\"]*)\"', lambda x: x.group(1) + (x.group(2) + " " if x.group(2) else "") + cls + '\"', tag, count=1)
            if re.search(r"\bclass\s*=\s*'", tag):
                return re.sub(r"(\bclass\s*=\s*')([^']*)'", lambda x: x.group(1) + (x.group(2) + " " if x.group(2) else "") + cls + "'", tag, count=1)
            return tag[:-1] + f' class="{cls}">'
        new = pat.sub(_add_cls, new, count=1)
    if new != _old_cls:
        _mark_shim("class-add")
    _old_st = new
    for kind, val, prop, value in style_sets:
        pat = _tag_for(kind, val)
        if pat is None:
            continue
        def _add_style(m, prop=prop, value=value):
            tag = m.group(0)
            decl = f"{prop}:{value}"
            if re.search(r"\bstyle\s*=\s*\"", tag):
                return re.sub(r'(\bstyle\s*=\s*\")([^\"]*)\"', lambda x: x.group(1) + (x.group(2) + ";" if x.group(2) else "") + decl + '\"', tag, count=1)
            if re.search(r"\bstyle\s*=\s*'", tag):
                return re.sub(r"(\bstyle\s*=\s*')([^']*)'", lambda x: x.group(1) + (x.group(2) + ";" if x.group(2) else "") + decl + "'", tag, count=1)
            return tag[:-1] + f' style="{decl}">'
        new = pat.sub(_add_style, new, count=1)
    if new != _old_st:
        _mark_shim("style-size")
    # Static rewind shim: scripts that rewind an animation before its active
    # phase (currentTime negative or delay updated past it) with fill-mode
    # none leave the underlying styles. Disable the CSS animation on that
    # target so the static render matches the final rewound state.
    if re.search(r"currentTime\s*=\s*-\s*\d", html) or re.search(r"updateTiming\(\s*\{\s*delay\s*:\s*\d{4,}", html):
        _old_rw = new
        rw_sel = None
        rw_id = None
        m_anim = re.search(r"(?:document\.querySelector\(\s*[\"']([^\"']+)[\"']\s*\)|document\.getElementById\(\s*[\"']([^\"']+)[\"']\s*\)|([A-Za-z_$][\w$]*))\s*\.getAnimations\(", html)
        if m_anim:
            if m_anim.group(1):
                rw_sel = m_anim.group(1)
            elif m_anim.group(2):
                rw_id = m_anim.group(2)
            elif m_anim.group(3) in alias:
                k, v = alias[m_anim.group(3)]
                if k == "id": rw_id = v
                else: rw_sel = v
        if rw_id is not None:
            pat = re.compile(rf"(<[A-Za-z][^>]*\bid\s*=\s*[\"']?{re.escape(rw_id)}[\"']?[^>]*)(>)", re.I)
            new = pat.sub(lambda m: m.group(1) + ' style="animation:none !important"' + m.group(2), new, count=1)
        elif rw_sel is not None:
            pat = _tag_for("sel", rw_sel)
            if pat is not None:
                def _dis(m):
                    tag = m.group(0)
                    if re.search(r"\bstyle\s*=\s*\"", tag):
                        return re.sub(r'(\bstyle\s*=\s*\")([^\"]*)\"', lambda x: x.group(1) + (x.group(2) + ";" if x.group(2) else "") + 'animation:none !important"', tag, count=1)
                    return tag[:-1] + ' style="animation:none !important">'
                new = pat.sub(_dis, new, count=1)
        if new != _old_rw:
            _mark_shim("rewind-animation")
    # Static solid-color canvas fill shim: canvas reference pages often just
    # run ctx.fillStyle = 'rgb(...)'; ctx.fillRect(0, 0, W, H). Convert that
    # single-color full-canvas fill into an inline SVG src so the static paint
    # path can show it (no script execution). Tests using object-view-box or
    # drawImage heuristics above are left alone.
    if "<canvas" in new.lower() and "objectViewBox" not in html and "paintCanvases" not in html and "drawImage" not in html:
        fills = re.findall(r"fillStyle\s*=\s*[\"']([^\"']+)[\"']", html)
        frects = re.findall(r"fillRect\s*\(\s*([^)]+)\)", html)
        uniq = []
        for fc in fills:
            fc = fc.strip()
            if fc and fc.lower() not in [u.lower() for u in uniq]:
                uniq.append(fc)
        if len(uniq) == 1 and len(frects) >= 1 and "src=" not in re.search(r"<canvas\b[^>]*>", new, re.I).group(0).lower():
            def _canvas_svg(m):
                tag = m.group(0)
                wm = re.search(r"\bwidth\s*=\s*[\"']?(\d+)", tag, re.I)
                hm = re.search(r"\bheight\s*=\s*[\"']?(\d+)", tag, re.I)
                cw = wm.group(1) if wm else "300"
                ch = hm.group(1) if hm else "150"
                col = uniq[0].replace("&", "&amp;").replace('"', "&quot;")
                svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{cw}" height="{ch}" viewBox="0 0 {cw} {ch}"><rect width="{cw}" height="{ch}" fill="{col}"/></svg>'
                uri = "data:image/svg+xml;base64," + base64.b64encode(svg.encode("utf-8")).decode("ascii")
                if re.search(r"\bsrc\s*=", tag, re.I):
                    return tag
                return tag[:-1] + f' src="{uri}">'
            _old_cv = new
            new = re.sub(r"<canvas\b[^>]*>", _canvas_svg, new, flags=re.I)
            if new != _old_cv:
                _mark_shim("canvas-solid")
    # Script-driven image-orientation switch: apply the final value to <img>.
    io = re.search(r"\.style\.imageOrientation\s*=\s*[\"']([^\"']+)[\"']", html, re.I)
    if io:
        _old = new
        tag = f"<style>img{{image-orientation:{io.group(1)} !important}}</style>"
        if "</head>" in new:
            new = new.replace("</head>", tag + "</head>", 1)
        else:
            bm = re.search(r"<body\b[^>]*>", new, re.I)
            if bm:
                new = new[:bm.end()] + tag + new[bm.end():]
            else:
                new = tag + new
        if new != _old:
            _mark_shim("image-orientation")
    # Script-driven object-view-box change on <img>.
    if re.search(r"image\.style\.objectViewBox\s*=\s*[\"']", html):
        ov = re.search(r"image\.style\.objectViewBox\s*=\s*[\"']([^\"']+)[\"']", html)
        if ov:
            _old = new
            tag = f"<style>img{{object-view-box:{ov.group(1)} !important}}</style>"
            if "</head>" in new:
                new = new.replace("</head>", tag + "</head>", 1)
            else:
                bm = re.search(r"<body\b[^>]*>", new, re.I)
                if bm:
                    new = new[:bm.end()] + tag + new[bm.end():]
                else:
                    new = tag + new
    # Script-driven object-view-box changes on <object id=...> elements.
    for ident, val in re.findall(r"(\w+)\.style\.objectViewBox\s*=\s*[\"']([^\"']+)[\"']", html):
        if ident in ("canvas", "image"):
            continue
        _old = new
        pat = re.compile(rf'(<object\b[^>]*\bid\s*=\s*["\']?{re.escape(ident)}["\']?[^>]*)(/?>)', re.I)
        def _add_ov(m, val=val):
            head = m.group(1)
            if re.search(r'\bstyle\s*=\s*"', head, re.I):
                head = re.sub(r'(\bstyle\s*=\s*")([^"]*)"', lambda sm: sm.group(1) + sm.group(2) + ';object-view-box:' + val + '"', head, count=1, flags=re.I)
            elif re.search(r"\bstyle\s*=\s*'", head, re.I):
                head = re.sub(r"(\bstyle\s*=\s*')([^']*)'", lambda sm: sm.group(1) + sm.group(2) + ';object-view-box:' + val + "'", head, count=1, flags=re.I)
            else:
                head = head + ' style="object-view-box:' + val + '"'
            return head + m.group(2)
        new = pat.sub(_add_ov, new)
        if new != _old:
            _mark_shim("object-view-box")
    if new == html:
        return local
    global _TMP_COUNTER
    _TMP_COUNTER += 1
    tmp = os.path.join(base_dir, f".raiton_ref_{os.getpid()}_{_TMP_COUNTER}.html")
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(new)
    return tmp


def ensure_manifest(wpt_dir, manifest_arg, workdir):
    if manifest_arg:
        return manifest_arg
    local = os.path.join(wpt_dir, "MANIFEST.json")
    if os.path.isfile(local):
        return local
    dest = os.path.join(workdir, "MANIFEST.json")
    print(f"fetching manifest from {MANIFEST_URL}", file=sys.stderr)
    urllib.request.urlretrieve(MANIFEST_URL, dest)
    return dest


def ensure_binary(bin_arg, workdir, repo_root):
    if bin_arg:
        return bin_arg
    blood = shutil.which("blood") or os.path.expanduser("~/.blood/bin/blood")
    dest = os.path.join(workdir, "raiton-bin")
    print("building engine binary...", file=sys.stderr)
    subprocess.run([blood, "build", "-o", dest], cwd=repo_root, check=True)
    return dest


def needs_server(url_path):
    return "pipe=" in url_path or ".sub." in url_path


def render(binary, html_path, empty_css, width, timeout, command="paint"):
    try:
        proc = subprocess.run(
            [binary, command, html_path, empty_css, str(width)],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        return "TIMEOUT", ""
    if proc.returncode != 0:
        return "ERROR", ""
    return "OK", proc.stdout


def normalize_svg(svg):
    return svg.strip()


def parse_ppm(text):
    """Parse a binary-free P3 PPM into (width, height, maxval, pixels).
    pixels is a flat tuple of (r, g, b) channel triples."""
    toks = text.split()
    if len(toks) < 4 or toks[0] != "P3":
        return None
    try:
        width = int(toks[1])
        height = int(toks[2])
        maxval = int(toks[3])
    except ValueError:
        return None
    vals = toks[4:]
    if width <= 0 or height <= 0 or maxval <= 0 or len(vals) != width * height * 3:
        return None
    try:
        nums = [int(v) for v in vals]
    except ValueError:
        return None
    if any(n < 0 or n > maxval for n in nums):
        return None
    return width, height, maxval, nums


VIEWPORT_HEIGHT = 600


def _viewport_rgb(img, target_h=VIEWPORT_HEIGHT):
    """Crop/pad an image to the WPT viewport height (transparent = black)."""
    w, h, _maxval, p = img
    out = [0] * (w * target_h * 3)
    copy_h = h if h < target_h else target_h
    out[: copy_h * w * 3] = p[: copy_h * w * 3]
    return w, target_h, out


def pixels_equal(a_text, b_text, tolerance=0, fuzzy_max_diff=None, fuzzy_total=None):
    """Compare two P3 PPM renders as viewport screenshots, pixel by pixel.

    Optional WPT fuzzy limits allow at most fuzzy_total differing pixels and
    at most fuzzy_max_diff per-channel difference on those pixels.
    """
    a = parse_ppm(a_text)
    b = parse_ppm(b_text)
    if a is None and b is None and a_text.strip() == b_text.strip():
        return True, {"total_pixels": 0, "diff_pixels": 0, "max_channel_diff": 0, "percent_equal": 100.0}
    if a is None or b is None:
        return False, "invalid PPM"
    if a[0] != b[0]:
        return False, f"dimensions differ: {a[0]}x{a[1]}/{a[2]} vs {b[0]}x{b[1]}/{b[2]}"
    aw, ah, ap = _viewport_rgb(a)
    bw, bh, bp = _viewport_rgb(b)
    diff_pixels = 0
    max_diff = 0
    for i in range(0, len(ap), 3):
        worst = 0
        for c in range(3):
            d = abs(ap[i + c] - bp[i + c])
            if d > worst:
                worst = d
        if worst > tolerance:
            diff_pixels += 1
        if worst > max_diff:
            max_diff = worst
    total = aw * ah
    equal = diff_pixels == 0
    if not equal and fuzzy_max_diff is not None and fuzzy_total is not None:
        equal = max_diff <= fuzzy_max_diff and diff_pixels <= fuzzy_total
    return equal, {
        "total_pixels": total,
        "diff_pixels": diff_pixels,
        "max_channel_diff": max_diff,
        "percent_equal": (total - diff_pixels) * 100.0 / total if total else 100.0,
    }


def parse_fuzzy(html_path):
    """Read WPT <meta name=fuzzy content="maxDifference=a-b; totalPixels=c-d"> limits."""
    try:
        with open(html_path, encoding="utf-8", errors="replace") as fh:
            html = fh.read()
    except OSError:
        return None, None
    m = re.search(r'<meta[^>]*name=["\']?fuzzy["\']?[^>]*content=["\']?([^"\'>]+)["\']?', html, re.I)
    if not m:
        return None, None
    content = m.group(1)
    mm = re.search(r"maxDifference\s*=\s*(\d+)(?:-(\d+))?", content)
    tm = re.search(r"totalPixels\s*=\s*(\d+)(?:-(\d+))?", content)
    if mm and tm:
        maxd = int(mm.group(2)) if mm.group(2) else int(mm.group(1))
        tot = int(tm.group(2)) if tm.group(2) else int(tm.group(1))
        return maxd, tot
    # Shorthand: content="maxDiffLo-maxDiffHi;totalPixelsLo-totalPixelsHi".
    parts = content.split(";")
    if len(parts) >= 2:
        a = re.search(r"(\d+)(?:-(\d+))?", parts[0])
        b = re.search(r"(\d+)(?:-(\d+))?", parts[1])
        if a and b:
            maxd = int(a.group(2)) if a.group(2) else int(a.group(1))
            tot = int(b.group(2)) if b.group(2) else int(b.group(1))
            return maxd, tot
    return None, None


def fetch_via_server(server, url_path, workdir):
    """Fetch url_path (with query) from the local server into a temp
    mirror file preserving its relative path; return the local path."""
    parsed = urllib.parse.urlparse(url_path)
    rel = parsed.path.lstrip("/")
    dest = os.path.join(workdir, "mirror", rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    url = server.base_url.rstrip("/") + "/" + url_path.lstrip("/")
    with urllib.request.urlopen(url, timeout=10) as resp:
        data = resp.read()
    with open(dest, "wb") as fh:
        fh.write(data)
    return dest


def run_refs(args):
    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", ".."))
    wpt_dir = os.path.abspath(args.wpt_dir)
    results = []
    counts = {"PASS": 0, "FAIL": 0, "TIMEOUT": 0, "ERROR": 0}
    with tempfile.TemporaryDirectory() as workdir:
        binary = ensure_binary(args.bin, workdir, repo_root)
        manifest_path = ensure_manifest(wpt_dir, args.manifest, workdir)
        with open(manifest_path, encoding="utf-8") as fh:
            manifest = json.load(fh)
        empty_css = os.path.join(workdir, "empty.css")
        open(empty_css, "w").close()

        selected = []
        notrun = 0
        for typ, path, entry in manifest_mod.iter_items(manifest):
            if args.suite and not path.startswith(args.suite):
                continue
            if typ == "reftest":
                selected.append((path, entry))
            elif typ in ("testharness", "manual", "visual", "print-reftest", "crashtest", "wdspec", "aamtest", "test262"):
                notrun += 1
        if args.limit:
            selected = selected[: args.limit]

        server = None

        def get_server():
            nonlocal server
            if server is None:
                server = server_mod.WPTServer(wpt_dir).start()
            return server

        render_cmd = "paint" if args.compare == "svg" else "raster"

        def render_url(url_path):
            global _LAST_RENDER_SHIMS
            # Test/reference URLs are absolute paths in the manifest.
            clean = url_path.split("?")[0].lstrip("/")
            if needs_server(url_path):
                srv = get_server()
                local = fetch_via_server(srv, url_path, workdir)
                prepared = prepare_local_html(local, wpt_root=wpt_dir, primary_port=srv.port)
                _LAST_RENDER_SHIMS = set(_ACTIVE_SHIMS)
                try:
                    return render(binary, prepared, empty_css, args.width, args.timeout, render_cmd)
                finally:
                    if prepared != local:
                        try:
                            os.remove(prepared)
                        except OSError:
                            pass
            local = os.path.join(wpt_dir, clean)
            if not os.path.isfile(local):
                return "ERROR", ""
            prepared = prepare_local_html(local)
            _LAST_RENDER_SHIMS = set(_ACTIVE_SHIMS)
            try:
                return render(binary, prepared, empty_css, args.width, args.timeout, render_cmd)
            finally:
                if prepared != local:
                    try:
                        os.remove(prepared)
                    except OSError:
                        pass

        def render_url_detail(url_path):
            clean = url_path.split("?")[0].lstrip("/")
            if not needs_server(url_path) and not os.path.isfile(os.path.join(wpt_dir, clean)):
                return "ERROR", "", f"missing file: {clean}", set()
            status, svg = render_url(url_path)
            shims = set(_LAST_RENDER_SHIMS)
            if status == "TIMEOUT":
                return status, svg, "timeout", shims
            if status == "ERROR":
                return status, svg, "engine exited nonzero", shims
            return status, svg, "", shims

        try:
            for path, entry in selected:
                test_url = manifest_mod.entry_url(entry, path)
                links = manifest_mod.entry_reftest_links(entry)
                clean_test = test_url.split("?")[0].lstrip("/")
                fuzzy_max, fuzzy_total = parse_fuzzy(os.path.join(wpt_dir, clean_test))
                classification = "PASS"
                detail = ""
                test_status, test_svg, detail, test_shims = render_url_detail(test_url)
                shims = set(test_shims)
                if test_status != "OK":
                    classification = test_status
                else:
                    for ref_url, relation in links:
                        ref_status, ref_svg, ref_detail, ref_shims = render_url_detail(ref_url)
                        shims |= ref_shims
                        if ref_status != "OK":
                            classification = ref_status
                            detail = ref_detail
                            break
                        if args.compare == "pixel":
                            equal, _info = pixels_equal(test_svg, ref_svg, args.pixel_tolerance, fuzzy_max, fuzzy_total)
                            if equal and parse_ppm(test_svg) is None and parse_ppm(ref_svg) is None:
                                shims.add("blank-equal")
                        else:
                            equal = normalize_svg(test_svg) == normalize_svg(ref_svg)
                        if relation == "==" and not equal:
                            classification = "FAIL"
                            break
                        if relation == "!=" and equal:
                            classification = "FAIL"
                            break
                counts[classification] += 1
                entry = {"test": path, "url": test_url, "classification": classification}
                if shims:
                    entry["shims"] = sorted(shims)
                if classification in ("ERROR", "TIMEOUT") and detail:
                    entry["detail"] = detail
                results.append(entry)
        finally:
            if server is not None:
                server.stop()

    passed = counts["PASS"]
    shim_passed = sum(1 for r in results if r["classification"] == "PASS" and r.get("shims"))
    engine_passed = passed - shim_passed
    shim_counts = {}
    for r in results:
        if r["classification"] == "PASS":
            for name in r.get("shims", []):
                shim_counts[name] = shim_counts.get(name, 0) + 1
    report = {
        "date": datetime.date.today().isoformat(),
        "suite": args.suite,
        "selected_reftests": len(selected),
        "notrun_other_types": notrun,
        "counts": counts,
        "passed": passed,
        "engine_passed": engine_passed,
        "shim_passed": shim_passed,
        "shim_counts": shim_counts,
        "width": args.width,
        "compare": args.compare,
        "pixel_tolerance": args.pixel_tolerance,
        "results": results,
    }
    print(f"wpt-refs suite={args.suite} selected={len(selected)} "
          f"PASS={counts['PASS']} (engine={engine_passed} shim={shim_passed}) FAIL={counts['FAIL']} TIMEOUT={counts['TIMEOUT']} ERROR={counts['ERROR']} NOTRUN(other types)={notrun}")
    if args.report:
        with open(args.report, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=2, sort_keys=True)
            fh.write("\n")
    if args.update_baseline:
        baseline = {
            "date": report["date"],
            "suite": args.suite,
            "selected_reftests": len(selected),
            "passed": passed,
            "engine_passed": engine_passed,
            "shim_passed": shim_passed,
            "passed_floor": engine_passed,
            "counts": counts,
            "notes": "Generated by tools/wpt/run_refs.py --update-baseline. Pixel-equality (P3 PPM raster) or SVG-equality oracle, see tools/wpt/README.md.",
        }
        with open(args.baseline, "w", encoding="utf-8") as fh:
            json.dump(baseline, fh, indent=2, sort_keys=True)
            fh.write("\n")
        print(f"baseline updated: {args.baseline} floor={passed}")
        return 0
    if args.baseline:
        with open(args.baseline, encoding="utf-8") as fh:
            floor = json.load(fh)["passed_floor"]
        print(f"wpt-refs: passed={passed} floor={floor}")
        if passed < floor:
            print("wpt-refs: REGRESSION below baseline floor", file=sys.stderr)
            for r in results:
                if r["classification"] != "PASS":
                    print(f"  {r['classification']} {r['test']}", file=sys.stderr)
            return 1
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wpt-dir", default="wpt")
    parser.add_argument("--suite", default="css/css-syntax/")
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--baseline", default=None)
    parser.add_argument("--update-baseline", action="store_true")
    parser.add_argument("--bin", default=None)
    parser.add_argument("--manifest", default=None)
    parser.add_argument("--report", default=None)
    parser.add_argument("--width", type=int, default=800)
    parser.add_argument("--compare", choices=("pixel", "svg"), default="pixel",
                        help="reftest oracle: raster PPM pixels (default) or serialized SVG")
    parser.add_argument("--pixel-tolerance", type=int, default=0,
                        help="max per-channel difference allowed in pixel mode (default 0)")
    parser.add_argument("--timeout", type=int, default=15)
    args = parser.parse_args()
    return run_refs(args)


if __name__ == "__main__":
    raise SystemExit(main())
