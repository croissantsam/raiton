#!/usr/bin/env node
// Test262 conformance comparison: Node.js (V8) vs Raiton on the same tests.
// Usage: node test262/run.js [--suite DIR] [--raiton PATH] [--out FILE]
//        [--dirs DIR,DIR] [--failures N] [--only node|raiton]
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
var showFailures = 0;
var onlyEngine = "";

// Widening steps. Each step adds whole directories; ratios are cumulative.
var STEPS = [
  {
    name: "Step 0: core arithmetic",
    dirs: [
      "test/language/expressions/addition",
      "test/language/expressions/subtraction",
      "test/language/expressions/multiplication",
      "test/language/expressions/division",
      "test/language/expressions/modulus",
      "test/language/expressions/strict-equals",
      "test/language/expressions/less-than"
    ]
  },
  {
    name: "Step 1: statements and control flow",
    dirs: [
      "test/language/statements/if",
      "test/language/statements/for",
      "test/language/statements/while",
      "test/language/statements/do-while",
      "test/language/statements/try",
      "test/language/statements/switch"
    ]
  },
  {
    name: "Step 2: function basics",
    dirs: [
      "test/language/statements/function",
      "test/language/expressions/function",
      "test/language/expressions/call"
    ]
  },
  {
    name: "Step 3: object and array basics",
    dirs: [
      "test/language/expressions/object",
      "test/language/expressions/array"
    ]
  },
  {
    name: "Step 4: operators beyond arithmetic",
    dirs: [
      "test/language/expressions/bitwise-and",
      "test/language/expressions/bitwise-or",
      "test/language/expressions/bitwise-xor",
      "test/language/expressions/bitwise-not",
      "test/language/expressions/left-shift",
      "test/language/expressions/right-shift",
      "test/language/expressions/unsigned-right-shift",
      "test/language/expressions/logical-and",
      "test/language/expressions/logical-or",
      "test/language/expressions/logical-not",
      "test/language/expressions/coalesce",
      "test/language/expressions/comma",
      "test/language/expressions/delete",
      "test/language/expressions/in",
      "test/language/expressions/instanceof",
      "test/language/expressions/typeof",
      "test/language/expressions/void"
    ]
  },
  {
    name: "Step 5: string methods",
    dirs: [
      "test/built-ins/String/prototype/charAt",
      "test/built-ins/String/prototype/charCodeAt",
      "test/built-ins/String/prototype/indexOf",
      "test/built-ins/String/prototype/slice",
      "test/built-ins/String/prototype/substring",
      "test/built-ins/String/prototype/toUpperCase",
      "test/built-ins/String/prototype/toLowerCase",
      "test/built-ins/String/prototype/trim",
      "test/built-ins/String/prototype/split",
      "test/built-ins/String/prototype/concat"
    ]
  }
];

var customDirs = [];
for (var a = 2; a < process.argv.length; a++) {
  if (process.argv[a] === "--suite" && a + 1 < process.argv.length) {
    suite = process.argv[++a];
  } else if (process.argv[a] === "--raiton" && a + 1 < process.argv.length) {
    raitonBin = process.argv[++a];
  } else if (process.argv[a] === "--out" && a + 1 < process.argv.length) {
    outFile = process.argv[++a];
  } else if (process.argv[a] === "--dirs" && a + 1 < process.argv.length) {
    customDirs = process.argv[++a].split(",").filter(function (x) { return x !== ""; });
  } else if (process.argv[a] === "--failures" && a + 1 < process.argv.length) {
    showFailures = parseInt(process.argv[++a], 10);
  } else if (process.argv[a] === "--only" && a + 1 < process.argv.length) {
    onlyEngine = process.argv[++a];
  }
}

var BASE_INCLUDES = ["assert.js", "sta.js"];
var SKIP_FLAGS = ["async", "module", "raw"];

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

function buildCases(dirs) {
  var files = [];
  for (var d = 0; d < dirs.length; d++) {
    var dir = path.join(suite, dirs[d]);
    if (!fs.existsSync(dir)) {
      console.error("error: missing directory " + dirs[d]);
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
      cases.push({ file: rel, variant: "harness", code: "", negative: null, harnessError: h.error });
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
        code: prefix + h.text + src,
        negative: meta.negative
      });
    }
  }
  return { files: files.length, cases: cases, skipped: skipped };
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

function classifyFailure(res) {
  if (res.timedOut) return "timeout";
  var msg = (res.stderr || "") + "\n" + (res.stdout || "");
  if (/SyntaxError|syntax error|Unexpected token|parse error|expected .*found|invalid token/i.test(msg)) {
    return "parse failure";
  }
  if (/Unsupported|not supported|not implemented/i.test(msg)) return "unsupported feature";
  return "runtime failure";
}

function checkOutcome(res, negative) {
  if (res.error && res.error.code !== "ETIMEDOUT") {
    return { ok: false, reason: "spawn error", detail: res.error.message || "" };
  }
  if (res.timedOut) {
    return { ok: false, reason: "timeout", detail: "timed out" };
  }
  var msg = (res.stderr || "") + "\n" + (res.stdout || "");
  if (!negative) {
    if (res.status === 0) return { ok: true, reason: "", detail: "" };
    return { ok: false, reason: classifyFailure(res), detail: msg.trim().split("\n").slice(0, 3).join(" | ") };
  }
  if (res.status === 0) {
    return { ok: false, reason: "missing expected " + negative.phase + " error", detail: "expected " + negative.type };
  }
  if (negative.type && msg.indexOf(negative.type) === -1) {
    return { ok: false, reason: "wrong error type", detail: msg.trim().split("\n").slice(0, 3).join(" | ") };
  }
  return { ok: true, reason: "", detail: "" };
}

var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "raiton-test262-"));
var engines = [
  { name: "Node.js (V8)", cmd: "node" },
  { name: "Raiton", cmd: raitonBin, jsArg: true }
];
if (onlyEngine === "node") engines = [engines[0]];
if (onlyEngine === "raiton") engines = [engines[1]];

var caseCounter = 0;
function runStepCases(engine, cases) {
  var passed = 0;
  var failures = [];
  var reasons = {};
  var start = process.hrtime.bigint();
  for (var i = 0; i < cases.length; i++) {
    var c = cases[i];
    if (c.harnessError) {
      failures.push({ file: c.file, variant: c.variant, reason: c.harnessError, detail: "" });
      reasons[c.harnessError] = (reasons[c.harnessError] || 0) + 1;
      continue;
    }
    caseCounter++;
    var tmp = path.join(tmpDir, "case-" + caseCounter + ".js");
    fs.writeFileSync(tmp, c.code);
    var res = engine.jsArg
      ? runEngine(engine.cmd, ["js", tmp], 15000)
      : runEngine(engine.cmd, [tmp], 15000);
    fs.unlinkSync(tmp);
    var chk = checkOutcome(res, c.negative);
    if (chk.ok) passed++;
    else {
      failures.push({ file: c.file, variant: c.variant, reason: chk.reason, detail: chk.detail });
      reasons[chk.reason] = (reasons[chk.reason] || 0) + 1;
    }
  }
  var end = process.hrtime.bigint();
  return { passed: passed, total: cases.length, ms: Number(end - start) / 1e6, reasons: reasons, failures: failures };
}

var stepDefs = customDirs.length > 0
  ? [{ name: "Custom selection", dirs: customDirs }]
  : STEPS;

var rows = [];
var totals = {};
for (var ei = 0; ei < engines.length; ei++) {
  totals[engines[ei].name] = { passed: 0, total: 0, ms: 0, reasons: {}, failures: [] };
}

for (var si = 0; si < stepDefs.length; si++) {
  var built = buildCases(stepDefs[si].dirs);
  var row = {
    name: stepDefs[si].name,
    dirs: stepDefs[si].dirs,
    files: built.files,
    newCases: built.cases.length,
    skipped: built.skipped.length,
    engines: {}
  };
  for (var ej = 0; ej < engines.length; ej++) {
    var eng = engines[ej];
    var r = runStepCases(eng, built.cases);
    var t = totals[eng.name];
    t.passed += r.passed;
    t.total += r.total;
    t.ms += r.ms;
    for (var rk in r.reasons) t.reasons[rk] = (t.reasons[rk] || 0) + r.reasons[rk];
    for (var fk = 0; fk < r.failures.length; fk++) t.failures.push(r.failures[fk]);
    row.engines[eng.name] = {
      stepPassed: r.passed,
      stepTotal: r.total,
      stepMs: r.ms,
      cumPassed: t.passed,
      cumTotal: t.total,
      cumMs: t.ms
    };
  }
  rows.push(row);
  console.log("step done: " + row.name + " (+" + built.files + " files, +" + built.cases.length + " cases)");
  for (var ek = 0; ek < engines.length; ek++) {
    var e = engines[ek];
    var er = row.engines[e.name];
    console.log("  " + e.name + ": " + er.cumPassed + "/" + er.cumTotal + " (" +
      (er.cumPassed / er.cumTotal * 100).toFixed(2) + "%)");
  }
}

if (showFailures > 0) {
  for (var e2 = 0; e2 < engines.length; e2++) {
    var en = engines[e2];
    var fails = totals[en.name].failures;
    var limit = Math.min(fails.length, showFailures);
    for (var ff = 0; ff < limit; ff++) {
      var f = fails[ff];
      console.log("FAIL [" + en.name + "] " + f.reason + " | " + f.file + " | " + f.variant + " | " + f.detail);
    }
  }
}

try { fs.rmdirSync(tmpDir); } catch (e) {}

var commit = cp.spawnSync("git", ["-C", suite, "rev-parse", "HEAD"], { encoding: "utf8" });
commit = (commit.stdout || "").trim();
var nodeVer = cp.spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
var date = new Date().toISOString().slice(0, 10);

var lines = [];
lines.push("# Test262 conformance comparison (" + date + ")");
lines.push("");
lines.push("Run with: `sh test262/run.sh`");
lines.push("");
lines.push("Ratios and times are cumulative per step: each step adds the listed whole directories to the previous selection. Time is the wall time for that step's new cases only (Node includes startup per test).");
lines.push("");
var nodeName = "Node.js (V8)";
var raitonName = "Raiton";
var haveNode = !!totals[nodeName];
var haveRaiton = !!totals[raitonName];
lines.push("| Step | Added directories | New source files | New cases | Skipped (flags) | Cumulative cases | Node pass ratio | Raiton pass ratio | Node time (s) | Raiton time (s) |");
lines.push("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|");
for (var ri = 0; ri < rows.length; ri++) {
  var rw = rows[ri];
  var nr = haveNode ? rw.engines[nodeName] : null;
  var rr = haveRaiton ? rw.engines[raitonName] : null;
  lines.push("| " + rw.name + " | " + rw.dirs.join("<br>") + " | " + rw.files + " | " + rw.newCases +
    " | " + rw.skipped + " | " + (nr ? nr.cumTotal : rr.cumTotal) +
    " | " + (nr ? (nr.cumPassed / nr.cumTotal * 100).toFixed(2) + "%" : "-") +
    " | " + (rr ? (rr.cumPassed / rr.cumTotal * 100).toFixed(2) + "%" : "-") +
    " | " + (nr ? (nr.stepMs / 1000).toFixed(2) : "-") +
    " | " + (rr ? (rr.stepMs / 1000).toFixed(2) : "-") + " |");
}
lines.push("");
lines.push("## Selection and harness");
lines.push("");
lines.push("- Test262 checkout: `test262/suite` at commit `" + commit + "`.");
lines.push("- Node.js: " + nodeVer + "; Raiton binary: `" + path.relative(root, raitonBin) + "`.");
lines.push("- Directories: all whole directories listed in the Step column above.");
lines.push("- Harness includes: `harness/assert.js` and `harness/sta.js` for every case, plus each test's frontmatter `includes` (for example `propertyHelper.js`, `compareArray.js`).");
lines.push("- Variants: `onlyStrict` runs strict only, `noStrict` runs sloppy only, other tests run both (sloppy and strict prefix).");
lines.push("- Skipped: tests with flags `async`, `module` or `raw` are outside this harness and are counted in the Skipped column.");
lines.push("- Failures: parse failures and unsupported feature errors on normal tests count as failures. Negative tests pass only when the engine throws/fails with the expected error type and phase.");
lines.push("- Run date: " + date + ".");
lines.push("");
if (haveNode || haveRaiton) {
  lines.push("## Cumulative failure reasons");
  lines.push("");
  var reasonKeys = [];
  var names = [];
  if (haveNode) names.push(nodeName);
  if (haveRaiton) names.push(raitonName);
  for (var ni = 0; ni < names.length; ni++) {
    for (var key in totals[names[ni]].reasons) {
      if (reasonKeys.indexOf(key) === -1) reasonKeys.push(key);
    }
  }
  reasonKeys.sort();
  lines.push("| Engine | Total cases | Passed | Pass ratio | " + reasonKeys.join(" | ") + " |");
  lines.push("|---|---:|---:|---:|" + reasonKeys.map(function () { return "---:"; }).join("|") + "|");
  for (var nk = 0; nk < names.length; nk++) {
    var nm = names[nk];
    var tr = totals[nm];
    lines.push("| " + nm + " | " + tr.total + " | " + tr.passed + " | " +
      (tr.total ? (tr.passed / tr.total * 100).toFixed(2) + "%" : "-") + " | " +
      reasonKeys.map(function (k) { return String(tr.reasons[k] || 0); }).join(" | ") + " |");
  }
  lines.push("");
}
var md = lines.join("\n") + "\n";
fs.writeFileSync(outFile, md);
process.stdout.write(md);
console.log("\nSaved results to " + outFile);
