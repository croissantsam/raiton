#!/usr/bin/env node
// Test262 conformance comparison: Node.js (V8) vs Raiton on the same tests.
// Usage: node test262/run.js [--suite DIR] [--raiton PATH] [--out FILE]
// Requires a test262 checkout (test262/suite). See test262/README.md.

var fs = require("fs");
var os = require("os");
var path = require("path");
var cp = require("child_process");

var here = __dirname;
var root = path.resolve(here, "..");
var suite = process.env.TEST262_SUITE || path.join(here, "suite");
var raitonBin = process.env.RAITON_BIN || path.join(root, "raiton");
var outFile = path.join(root, "benchmarks", "javascript", "TEST262_RESULTS.md");

// Explicit subset: core arithmetic and comparison expression directories.
// These exercise the interpreter fast paths (numeric binary ops, string
// concatenation, comparisons) and keep a full comparison fast on one machine.
var SUBSET_DIRS = [
  "test/language/expressions/addition",
  "test/language/expressions/subtraction",
  "test/language/expressions/multiplication",
  "test/language/expressions/division",
  "test/language/expressions/modulus",
  "test/language/expressions/strict-equals",
  "test/language/expressions/less-than"
];
// Base Test262 harness includes loaded for every test before metadata includes.
var BASE_INCLUDES = ["assert.js", "sta.js"];
// Flags outside this harness scope; such tests are skipped and counted.
var SKIP_FLAGS = ["async", "module", "raw"];

for (var a = 2; a < process.argv.length; a++) {
  if (process.argv[a] === "--suite" && a + 1 < process.argv.length) {
    suite = process.argv[++a];
  } else if (process.argv[a] === "--raiton" && a + 1 < process.argv.length) {
    raitonBin = process.argv[++a];
  } else if (process.argv[a] === "--out" && a + 1 < process.argv.length) {
    outFile = process.argv[++a];
  }
}

if (!fs.existsSync(suite)) {
  console.error("error: test262 suite not found at " + suite);
  console.error("run: sh test262/run.sh (it fetches the sparse checkout)");
  process.exit(2);
}
if (!fs.existsSync(raitonBin)) {
  console.error("error: Raiton binary not found at " + raitonBin + " (run blood build)");
  process.exit(2);
}

function walk(dir, out) {
  var entries = fs.readdirSync(dir, { withFileTypes: true }).sort(function (x, y) {
    return x.name < y.name ? -1 : x.name > y.name ? 1 : 0;
  });
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    var p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile() && e.name.endsWith(".js")) out.push(p);
  }
}

function parseMeta(src) {
  var meta = { includes: [], flags: [], features: [], negative: null };
  var m = src.match(/\/\*---([\s\S]*?)---\*\//);
  if (!m) return meta;
  var text = m[1];
  var lines = text.split(/\r?\n/);
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var inc = line.match(/^\s*includes:\s*\[(.*)\]\s*$/);
    if (inc) {
      var parts = inc[1].split(",");
      for (var j = 0; j < parts.length; j++) {
        var name = parts[j].trim().replace(/^["']|["']$/g, "");
        if (name) meta.includes.push(name);
      }
    }
    var fl = line.match(/^\s*flags:\s*\[(.*)\]\s*$/);
    if (fl) {
      var fp = fl[1].split(",");
      for (var k = 0; k < fp.length; k++) {
        var f = fp[k].trim().replace(/^["']|["']$/g, "");
        if (f) meta.flags.push(f);
      }
    }
    var ft = line.match(/^\s*features:\s*\[(.*)\]\s*$/);
    if (ft) {
      var fts = ft[1].split(",");
      for (var q = 0; q < fts.length; q++) {
        var feat = fts[q].trim().replace(/^["']|["']$/g, "");
        if (feat) meta.features.push(feat);
      }
    }
  }
  var neg = text.match(/^\s*negative:\s*([\s\S]*?)(?=^\s*[a-zA-Z]+:\s|$)/m);
  if (neg) {
    var nt = neg[1];
    var phase = (nt.match(/phase:\s*(\w+)/) || [])[1] || "runtime";
    var type = (nt.match(/type:\s*(\w+)/) || [])[1] || "";
    meta.negative = { phase: phase, type: type };
  }
  return meta;
}

function harnessText(meta) {
  var names = BASE_INCLUDES.slice();
  for (var i = 0; i < meta.includes.length; i++) {
    if (names.indexOf(meta.includes[i]) === -1) names.push(meta.includes[i]);
  }
  var parts = [];
  for (var j = 0; j < names.length; j++) {
    var p = path.join(suite, "harness", names[j]);
    if (!fs.existsSync(p)) return { error: "missing harness include " + names[j] };
    parts.push(fs.readFileSync(p, "utf8"));
  }
  return { text: parts.join("\n") + "\n", names: names };
}

function runEngine(cmd, args, timeoutMs) {
  var start = process.hrtime.bigint();
  var res = cp.spawnSync(cmd, args, {
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: 16 * 1024 * 1024
  });
  var end = process.hrtime.bigint();
  return {
    ms: Number(end - start) / 1e6,
    status: res.status,
    timedOut: !!res.error && res.error.code === "ETIMEDOUT",
    stdout: res.stdout || "",
    stderr: res.stderr || "",
    error: res.error || null
  };
}

function classifyFailure(res, negative) {
  if (res.timedOut) return "timeout";
  var msg = (res.stderr || "") + "\n" + (res.stdout || "");
  if (!negative) {
    if (/SyntaxError|syntax error|Unexpected token|parse error|expected .*found|invalid token/i.test(msg)) {
      return "parse failure";
    }
    if (/Unsupported|not supported|not implemented/i.test(msg)) return "unsupported feature";
    return "runtime failure";
  }
  return "wrong error " + (negative.type || "for negative test");
}

function checkOutcome(res, negative) {
  if (res.error && res.error.code !== "ETIMEDOUT") return { ok: false, reason: "spawn error" };
  if (res.timedOut) return { ok: false, reason: "timeout" };
  if (!negative) {
    if (res.status === 0) return { ok: true, reason: "" };
    return { ok: false, reason: classifyFailure(res, null) };
  }
  var msg = (res.stderr || "") + "\n" + (res.stdout || "");
  if (res.status === 0) {
    return { ok: false, reason: "expected " + negative.type + " (" + negative.phase + "), no error thrown" };
  }
  if (negative.type && msg.indexOf(negative.type) === -1) {
    return { ok: false, reason: "expected " + negative.type + ", got other error" };
  }
  return { ok: true, reason: "" };
}

var files = [];
for (var d = 0; d < SUBSET_DIRS.length; d++) {
  var dir = path.join(suite, SUBSET_DIRS[d]);
  if (!fs.existsSync(dir)) {
    console.error("error: missing subset directory " + SUBSET_DIRS[d]);
    process.exit(2);
  }
  walk(dir, files);
}

var cases = [];
var skipped = [];
for (var fi = 0; fi < files.length; fi++) {
  var full = files[fi];
  var rel = path.relative(suite, full);
  var src = fs.readFileSync(full, "utf8");
  var meta = parseMeta(src);
  var skip = false;
  for (var sf = 0; sf < SKIP_FLAGS.length; sf++) {
    if (meta.flags.indexOf(SKIP_FLAGS[sf]) !== -1) skip = true;
  }
  if (skip) {
    skipped.push({ file: rel, reason: "flag " + meta.flags.join(",") });
    continue;
  }
  var h = harnessText(meta);
  if (h.error) {
    cases.push({ file: rel, variant: "harness", code: "", negative: null, harnessError: h.error, includes: meta.includes });
    continue;
  }
  var strictOnly = meta.flags.indexOf("onlyStrict") !== -1;
  var noStrict = meta.flags.indexOf("noStrict") !== -1;
  var variants = [];
  if (strictOnly) variants.push("strict");
  else if (noStrict) variants.push("sloppy");
  else variants.push("sloppy", "strict");
  for (var vi = 0; vi < variants.length; vi++) {
    var variant = variants[vi];
    var prefix = variant === "strict" ? "\"use strict\";\n" : "";
    cases.push({
      file: rel,
      variant: variant,
      code: h.text + prefix + src,
      negative: meta.negative,
      includes: meta.includes,
      harnessNames: h.names
    });
  }
}

var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "raiton-test262-"));
var engines = [
  { name: "Node.js (V8)", cmd: "node", args: [], bin: process.execPath, binArgs: [] },
  { name: "Raiton", cmd: raitonBin, args: ["js"], bin: raitonBin, binArgs: ["js"] }
];

function runSuite(engine) {
  var passed = 0;
  var failures = [];
  var reasons = {};
  var start = process.hrtime.bigint();
  for (var i = 0; i < cases.length; i++) {
    var c = cases[i];
    if (c.harnessError) {
      failures.push({ file: c.file, variant: c.variant, reason: c.harnessError });
      reasons[c.harnessError] = (reasons[c.harnessError] || 0) + 1;
      continue;
    }
    var tmp = path.join(tmpDir, "case-" + i + ".js");
    fs.writeFileSync(tmp, c.code);
    var res;
    if (engine.name.indexOf("Node") === 0) {
      res = runEngine(engine.cmd, [tmp], 15000);
    } else {
      res = runEngine(engine.cmd, engine.args.concat([tmp]), 15000);
    }
    fs.unlinkSync(tmp);
    var chk = checkOutcome(res, c.negative);
    if (chk.ok) passed++;
    else {
      failures.push({ file: c.file, variant: c.variant, reason: chk.reason });
      reasons[chk.reason] = (reasons[chk.reason] || 0) + 1;
    }
  }
  var end = process.hrtime.bigint();
  return {
    name: engine.name,
    total: cases.length,
    passed: passed,
    failed: cases.length - passed,
    ratio: cases.length ? passed / cases.length : 0,
    ms: Number(end - start) / 1e6,
    reasons: reasons,
    failures: failures
  };
}

var results = [];
for (var ei = 0; ei < engines.length; ei++) {
  results.push(runSuite(engines[ei]));
}
try { fs.rmdirSync(tmpDir); } catch (e) {}

var commit = cp.spawnSync("git", ["-C", suite, "rev-parse", "HEAD"], { encoding: "utf8" });
commit = (commit.stdout || "").trim();
var nodeVer = cp.spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
var date = new Date().toISOString().slice(0, 10);

var lines = [];
lines.push("# Test262 conformance comparison (2026-12-30)".replace("2026-12-30", date));
lines.push("");
lines.push("Run with: `sh test262/run.sh`");
lines.push("");
lines.push("| Engine | Passed | Total | Pass ratio | Time (s) |");
lines.push("|---|---:|---:|---:|---:|");
for (var ri = 0; ri < results.length; ri++) {
  var r = results[ri];
  lines.push("| " + r.name + " | " + r.passed + " | " + r.total + " | " +
    (r.ratio * 100).toFixed(2) + "% | " + (r.ms / 1000).toFixed(2) + " |");
}
lines.push("");
lines.push("## Selection and harness");
lines.push("");
lines.push("- Test262 checkout: `test262/suite` at commit `" + commit + "`.");
lines.push("- Node.js: " + nodeVer + "; Raiton binary: `" + path.relative(root, raitonBin) + "`.");
lines.push("- Subset directories (explicit): " + SUBSET_DIRS.map(function (d) {
  return "`" + d + "`";
}).join(", ") + ".");
lines.push("- Why this subset: core arithmetic, modulus and comparison expressions exercise the interpreter numeric/string fast paths and give a fast, repeatable conformance signal on one machine.");
lines.push("- Harness includes loaded for every case: " + BASE_INCLUDES.map(function (n) {
  return "`harness/" + n + "`";
}).join(", ") + ", plus each test's frontmatter `includes` (for example `propertyHelper.js`, `compareArray.js`).");
lines.push("- Flags: tests with `onlyStrict` run once strict; `noStrict` once sloppy; all other tests run twice (sloppy and strict prefix).");
lines.push("- Skipped outside harness scope (" + skipped.length + " tests): tests with flags `async`, `module` or `raw`.");
lines.push("- Negative tests: parse-phase and runtime-phase negative tests pass only when the engine fails with the expected error type. Parse failures on normal tests and unsupported feature errors count as failures.");
lines.push("- Cases counted: " + cases.length + " (" + files.length + " source files after skips and strict variants).");
lines.push("");
lines.push("## Failure reasons");
lines.push("");
lines.push("| Engine | " + Object.keys(results[0].reasons).concat(Object.keys(results[1].reasons).filter(function (k) {
  return !(k in results[0].reasons);
})).join(" | ") + " |");
lines.push("|---|" + (function () {
  var keys = Object.keys(results[0].reasons).concat(Object.keys(results[1].reasons).filter(function (k) {
    return !(k in results[0].reasons);
  }));
  return keys.map(function () { return "---:"; }).join("|") + "|";
})());
(function () {
  var keys = Object.keys(results[0].reasons).concat(Object.keys(results[1].reasons).filter(function (k) {
    return !(k in results[0].reasons);
  }));
  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    lines.push("| " + r.name + " | " + keys.map(function (k) {
      return String(r.reasons[k] || 0);
    }).join(" | ") + " |");
  }
})();
lines.push("");
var md = lines.join("\n") + "\n";
fs.writeFileSync(outFile, md);
process.stdout.write(md);
console.log("\nSaved results to " + outFile);
