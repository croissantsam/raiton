#!/usr/bin/env node
// Wall-clock benchmark: Raiton (Blood JS engine) vs Node.js (V8).
// Runs each script in scripts/ with `node <script>` and `raiton js <script>`.
// Usage: node benchmarks/javascript/run.js [--reps N] [--filter NAME] [--raiton PATH]

var fs = require("fs");
var path = require("path");
var cp = require("child_process");

var here = __dirname;
var root = path.resolve(here, "..", "..");
var scriptsDir = path.join(here, "scripts");

var reps = 5;
var filter = "";
var raitonBin = process.env.RAITON_BIN || path.join(root, "raiton");

for (var a = 2; a < process.argv.length; a++) {
  if (process.argv[a] === "--reps" && a + 1 < process.argv.length) {
    reps = parseInt(process.argv[++a], 10);
  } else if (process.argv[a] === "--filter" && a + 1 < process.argv.length) {
    filter = process.argv[++a];
  } else if (process.argv[a] === "--raiton" && a + 1 < process.argv.length) {
    raitonBin = process.argv[++a];
  }
}
if (!(reps > 0)) {
  console.error("error: --reps must be a positive integer");
  process.exit(2);
}
if (!fs.existsSync(raitonBin)) {
  console.error("error: Raiton binary not found at " + raitonBin +
    " (run the build command first: sh benchmarks/javascript/run.sh)");
  process.exit(2);
}

var timeBin = "/usr/bin/time";
var timeArgs = process.platform === "darwin" ? ["-l"] : ["-v"];

function parseRss(stderr) {
  var m = stderr.match(/^\s*(\d+)\s+maximum resident set size/m);
  if (m) return parseInt(m[1], 10);
  m = stderr.match(/Maximum resident set size \(kbytes\):\s*(\d+)/);
  if (m) return parseInt(m[1], 10) * 1024;
  return null;
}

function runOnce(cmd, args) {
  var start = process.hrtime.bigint();
  var res = cp.spawnSync(timeBin, timeArgs.concat([cmd], args), { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  var end = process.hrtime.bigint();
  var rawErr = res.stderr || "";
  return {
    ms: Number(end - start) / 1e6,
    status: res.status,
    stdout: (res.stdout || "").trim(),
    stderr: rawErr.trim(),
    rss: parseRss(rawErr),
    error: res.error || null
  };
}

function median(values) {
  var sorted = values.slice().sort(function (x, y) { return x - y; });
  var mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function fmt(n) {
  return n.toFixed(3);
}

var files = fs.readdirSync(scriptsDir).filter(function (f) {
  return f.endsWith(".js") && (filter === "" || f.indexOf(filter) !== -1);
}).sort();

if (files.length === 0) {
  console.error("error: no scripts found in " + scriptsDir);
  process.exit(2);
}

var rows = [];
for (var fi = 0; fi < files.length; fi++) {
  var file = files[fi];
  var full = path.join(scriptsDir, file);
  var name = file.replace(/^\d+_/, "").replace(/\.js$/, "");

  // First run checks support and does one untimed warm-up for both engines.
  var nodeCheck = runOnce("node", [full]);
  var raitonCheck = runOnce(raitonBin, ["js", full]);
  if (nodeCheck.error || nodeCheck.status !== 0) {
    rows.push({ name: name, status: "node-error",
      detail: nodeCheck.stderr || (nodeCheck.error && nodeCheck.error.message) || "exit " + nodeCheck.status });
    continue;
  }
  if (raitonCheck.error || raitonCheck.status !== 0) {
    rows.push({ name: name, status: "unsupported",
      detail: raitonCheck.stderr || (raitonCheck.error && raitonCheck.error.message) || "exit " + raitonCheck.status });
    continue;
  }
  if (raitonCheck.stdout === "") {
    rows.push({ name: name, status: "unsupported", detail: "no result reported" });
    continue;
  }

  var nodeTimes = [];
  var raitonTimes = [];
  var nodeRss = [];
  var raitonRss = [];
  for (var r = 0; r < reps; r++) {
    var n = runOnce("node", [full]);
    if (n.status !== 0) {
      rows.push({ name: name, status: "node-error", detail: n.stderr || "exit " + n.status });
      nodeTimes = null;
      break;
    }
    nodeTimes.push(n.ms);
    if (n.rss !== null) nodeRss.push(n.rss);
    var j = runOnce(raitonBin, ["js", full]);
    if (j.status !== 0) {
      rows.push({ name: name, status: "unsupported", detail: j.stderr || "exit " + j.status });
      raitonTimes = null;
      break;
    }
    raitonTimes.push(j.ms);
    if (j.rss !== null) raitonRss.push(j.rss);
  }
  if (nodeTimes === null || raitonTimes === null) continue;

  var nodeBest = Math.min.apply(null, nodeTimes);
  var raitonBest = Math.min.apply(null, raitonTimes);
  var nodeMed = median(nodeTimes);
  var raitonMed = median(raitonTimes);
  function peakRss(values) {
    if (values.length === 0) return null;
    return Math.max.apply(null, values) / (1024 * 1024);
  }
  rows.push({
    name: name,
    status: "ok",
    result: raitonCheck.stdout,
    nodeBest: nodeBest,
    nodeMed: nodeMed,
    nodeRss: peakRss(nodeRss),
    raitonBest: raitonBest,
    raitonMed: raitonMed,
    raitonRss: peakRss(raitonRss),
    slowdown: raitonMed / nodeMed
  });
}

console.log("# Raiton vs Node.js (V8) JavaScript benchmark");
console.log("");
console.log("| Script | Node best (ms) | Node median (ms) | Node peak RSS (MB) | Raiton best (ms) | Raiton median (ms) | Raiton peak RSS (MB) | Raiton slower (x, median) |");
console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
for (var i = 0; i < rows.length; i++) {
  var row = rows[i];
  if (row.status === "ok") {
    var nr = row.nodeRss === null ? "-" : row.nodeRss.toFixed(1);
    var rr = row.raitonRss === null ? "-" : row.raitonRss.toFixed(1);
    console.log("| " + row.name + " | " + fmt(row.nodeBest) + " | " + fmt(row.nodeMed) +
      " | " + nr + " | " + fmt(row.raitonBest) + " | " + fmt(row.raitonMed) +
      " | " + rr + " | " + row.slowdown.toFixed(2) + "x |");
  } else {
    console.log("| " + row.name + " | - | - | - | " + row.status + " | - | - | - |");
  }
}
console.log("");
console.log("## Method");
console.log("");
console.log("- Wall-clock time per run, including process start-up, measured with Node's `process.hrtime.bigint()`.");
console.log("- Peak RSS per run is measured with `/usr/bin/time` (`-l` on macOS, `-v` on Linux); the table shows the maximum across timed runs in MiB (bytes / 1048576), including process start-up.");
console.log("- Each script runs once untimed as a warm-up/support check, then " + reps + " timed repetitions per engine.");
console.log("- Engines: `node script.js` (Node " + process.version + ") and `raiton js script.js` (" + raitonBin + ").");
console.log("- Both engines run the same file in `benchmarks/javascript/scripts/`. Scripts are plain ES5.");
console.log("- Each script stores a deterministic checksum string in `__raiton_result`, which `raiton js` prints.");
console.log("- `best` is the minimum time; `median` is the middle value (mean of two middle values for even counts).");
console.log("- Slowdown uses median times: Raiton median / Node median.");
console.log("- Raiton compiles hot loops and functions to ARM64 machine code with a transactional bailout; cold code runs in the interpreter.");
for (var k = 0; k < rows.length; k++) {
  if (rows[k].status !== "ok") {
    console.log("- Unsupported: `" + rows[k].name + "` (" + rows[k].status + ": " + rows[k].detail + ")");
  }
}
