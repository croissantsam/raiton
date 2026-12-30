#!/usr/bin/env python3
"""Unit tests for the WPT runner tooling (manifest parsing + server).

Run: python3 tools/wpt/test_runner.py
"""
import os
import sys
import tempfile
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import manifest as manifest_mod
import server as server_mod
import run_testharness as th_mod
import run_refs as refs_mod


FIXTURE = {
    "version": 9,
    "url_base": "/",
    "items": {
        "reftest": {
            "css": {
                "css-syntax": {
                    "a.html": ["hash1", [None, [["/css/css-syntax/a-ref.html", "=="]], {}]],
                    "b.html": ["hash2", [None, [["/css/css-syntax/b-ref.html", "!="]], {"timeout": "long"}]],
                }
            }
        },
        "testharness": {
            "css": {
                "css-syntax": {
                    "c.html": ["hash3", [None, {}]],
                    "d.window.js": ["hash5", [None, {}]],
                }
            }
        },
        "support": {
            "css": {
                "css-syntax": {
                    "support.css": ["hash4", []],
                }
            }
        },
    },
}


class ManifestTest(unittest.TestCase):
    def test_tree_walk(self):
        items = list(manifest_mod.iter_items(FIXTURE))
        paths = sorted((t, p) for t, p, _ in items)
        self.assertEqual(
            paths,
            [
                ("reftest", "css/css-syntax/a.html"),
                ("reftest", "css/css-syntax/b.html"),
                ("support", "css/css-syntax/support.css"),
                ("testharness", "css/css-syntax/c.html"),
                ("testharness", "css/css-syntax/d.window.js"),
            ],
        )

    def test_links_and_url(self):
        entries = {p: e for _, p, e in manifest_mod.iter_items(FIXTURE)}
        self.assertEqual(
            manifest_mod.entry_reftest_links(entries["css/css-syntax/a.html"]),
            [("/css/css-syntax/a-ref.html", "==")],
        )
        self.assertEqual(
            manifest_mod.entry_url(entries["css/css-syntax/a.html"], "css/css-syntax/a.html"),
            "css/css-syntax/a.html",
        )
        self.assertEqual(manifest_mod.entry_extras(entries["css/css-syntax/b.html"]), {"timeout": "long"})

    def test_inventory_counts(self):
        inv = manifest_mod.inventory(FIXTURE, "css/css-syntax/")
        self.assertEqual(inv["total"], 5)
        self.assertEqual(inv["by_type"], {"reftest": 2, "support": 1, "testharness": 2})


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = self.tmp.name
        with open(os.path.join(root, "hello.html"), "w") as fh:
            fh.write("hello wpt")
        with open(os.path.join(root, "hello.html.headers"), "w") as fh:
            fh.write("X-Test: abc\n")
        with open(os.path.join(root, "sub.sub.html"), "w") as fh:
            fh.write("host={{host}} q={{GET[q]}}")
        with open(os.path.join(root, "pipe.html"), "w") as fh:
            fh.write("p={{ports[http][0]}}")
        self.server = server_mod.WPTServer(root).start()

    def tearDown(self):
        self.server.stop()
        self.tmp.cleanup()

    def fetch(self, path):
        with urllib.request.urlopen(self.server.base_url + path, timeout=5) as resp:
            return resp.status, resp.headers, resp.read().decode()

    def test_plain_and_headers_sidecar(self):
        status, headers, body = self.fetch("/hello.html")
        self.assertEqual(status, 200)
        self.assertEqual(body, "hello wpt")
        self.assertEqual(headers.get("X-Test"), "abc")

    def test_sub_file_substitution(self):
        _, _, body = self.fetch("/sub.sub.html?q=xyz")
        self.assertEqual(body, "host=127.0.0.1 q=xyz")

    def test_pipe_sub_and_status(self):
        _, _, body = self.fetch("/pipe.html?pipe=sub")
        self.assertEqual(body, f"p={self.server.port}")
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self.fetch("/hello.html?pipe=status(404)")
        self.assertEqual(ctx.exception.code, 404)

    def test_missing_is_404(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self.fetch("/nope.html")
        self.assertEqual(ctx.exception.code, 404)



class TestharnessHelpersTest(unittest.TestCase):
    def test_parse_html_scripts(self):
        html = (
            '<script src="/resources/testharness.js"></script>'
            '<script type="application/json">{"a": 1}</script>'
            '<script type="text/javascript">test(function(){}, "x");</script>'
        )
        scripts = th_mod.parse_html_scripts(html)
        self.assertEqual([s["src"] for s in scripts], ["/resources/testharness.js", None, None])
        self.assertEqual([s["type"] for s in scripts], ["", "application/json", "text/javascript"])
        self.assertIn("test(function", scripts[2]["text"])

    def test_extract_sources_and_idl(self):
        with tempfile.TemporaryDirectory() as root:
            html_path = os.path.join(root, "t.html")
            idl_path = os.path.join(root, "thing.idl")
            with open(idl_path, "w") as fh:
                fh.write("interface Thing {\n  readonly attribute unsigned long length;\n};\n")
            with open(html_path, "w") as fh:
                fh.write(
                    '<script src="/resources/testharness.js"></script>'
                    '<script src="/resources/idlharness.js"></script>'
                    '<script>idl_test([], ["thing.idl"]);</script>'
                )
            sources, idl_map = th_mod.extract_sources(html_path, root, th_mod.HARNESS_DIR)
            self.assertEqual(len(sources), 3)
            self.assertIn("idl_test", sources[2])
            self.assertIn("interface Thing", idl_map["thing.idl"])
            program = th_mod.build_program(sources, idl_map, th_mod.HARNESS_DIR)
            self.assertIn("__wpt_run();", program)
            self.assertIn("function test(func, name, props)", program)

    def test_js_meta_and_wrappers(self):
        meta = th_mod.parse_js_meta(
            "// META: global=window,dedicatedworker\n// META: script=/resources/a.js\n// META: variant=?1\n")
        self.assertEqual(meta["global"], ["window", "dedicatedworker"])
        self.assertEqual(meta["script"], ["/resources/a.js"])
        self.assertEqual(meta["variant"], ["?1"])
        with tempfile.TemporaryDirectory() as root:
            win = os.path.join(root, "t.window.js")
            with open(win, "w") as fh:
                fh.write("test(() => {}, 'x');\n")
            sources, idl_map = th_mod.extract_js_sources(win, root, th_mod.HARNESS_DIR)
            self.assertEqual(len(sources), 1)
            self.assertEqual(idl_map, {})
            anyjs = os.path.join(root, "t.any.js")
            with open(anyjs, "w") as fh:
                fh.write("// META: global=worker\ntest(() => {}, 'x');\n")
            with self.assertRaises(th_mod.RunnerError) as ctx:
                th_mod.extract_js_sources(anyjs, root, th_mod.HARNESS_DIR)
            self.assertIn("outside", str(ctx.exception))
            with open(anyjs, "w") as fh:
                fh.write("// META: global=window\n// META: variant=?1\ntest(() => {}, 'x');\n")
            with self.assertRaises(th_mod.RunnerError):
                th_mod.extract_js_sources(anyjs, root, th_mod.HARNESS_DIR)

    def test_select_files_includes_js_wrappers(self):
        with tempfile.TemporaryDirectory() as root:
            for name in ("a.html", "b.window.js", "c.any.js", "a-ref.html", "notes.js"):
                with open(os.path.join(root, name), "w") as fh:
                    fh.write("")
            self.assertEqual(
                th_mod.select_files(root, "", None, 0),
                ["a.html", "b.window.js", "c.any.js"],
            )

    def test_classify_report(self):
        passed = th_mod.classify_report({"tests": [{"name": "a", "status": "pass", "message": ""}], "assertions": 2})
        self.assertEqual((passed["status"], passed["tests"][0]["status"], passed["assertions"]), ("PASS", "PASS", 2))
        failed = th_mod.classify_report({"tests": [
            {"name": "a", "status": "fail", "message": "bad"},
            {"name": "b", "status": "pending", "message": ""},
        ]})
        self.assertEqual(failed["status"], "FAIL")
        self.assertEqual([t["status"] for t in failed["tests"]], ["FAIL", "TIMEOUT"])
        pending = th_mod.classify_report({"tests": [{"name": "a", "status": "pending", "message": ""}]})
        self.assertEqual((pending["status"], pending["tests"][0]["status"]), ("TIMEOUT", "TIMEOUT"))
        empty = th_mod.classify_report({"tests": []})
        self.assertEqual(empty["status"], "NOTRUN")


if __name__ == "__main__":
    unittest.main(verbosity=2)


class PixelCompareTest(unittest.TestCase):
    def test_ppm_equal_and_diff(self):
        a = "P3\n2 1\n255\n10 20 30 40 50 60\n"
        b = "P3\n2 1\n255\n10 20 30 40 51 60\n"
        self.assertTrue(refs_mod.pixels_equal(a, a, 0)[0])
        self.assertFalse(refs_mod.pixels_equal(a, b, 0)[0])
        equal, info = refs_mod.pixels_equal(a, b, 1)
        self.assertTrue(equal)
        self.assertEqual(info["max_channel_diff"], 1)
        self.assertEqual(info["percent_equal"], 100.0)

    def test_ppm_dimension_and_invalid(self):
        a = "P3\n2 1\n255\n0 0 0 0 0 0\n"
        b = "P3\n1 2\n255\n0 0 0 0 0 0\n"
        self.assertFalse(refs_mod.pixels_equal(a, b, 255)[0])
        self.assertIsNone(refs_mod.parse_ppm("P6\n1 1\n255\n"))
        self.assertIsNone(refs_mod.parse_ppm("P3\n2 1\n255\n0 0\n"))
        equal, info = refs_mod.pixels_equal(a, a, 0)
        self.assertTrue(equal)
        self.assertEqual(info["total_pixels"], 2 * 600)
