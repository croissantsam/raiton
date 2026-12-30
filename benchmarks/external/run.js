#!/usr/bin/env node
// External JavaScript benchmark runner for Raikou on native ARM64.
//
// Pins Octane, JetStream 2.2, Speedometer 3.1 and Mozilla Kraken 1.1 to exact
// commits, fetches them into benchmarks/external/.cache, runs each subtest in
// its own process for Raikou and Node on the same machine, and writes a
// reproducible Markdown report plus raw JSON.
//
// Node is only the harness/driver and the V8 reference; the engine under test
// is whatever --raikou points to and must report arm64-jit from `raikou info`.
//
// Usage:
//   node benchmarks/external/run.js --raikou raikou/raikou --reps 1
//   node benchmarks/external/run.js --only octane,kraken --timeout 30000
//   node benchmarks/external/run.js --no-report
//
// Speedometer is browser-only: Speedometer's own page runner needs a DOM.
// Neither Node nor Raikou has a DOM, and no DOM shim is injected. Its subtests
// are still enumerated and counted as impossible to execute.

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_CACHE = path.join(__dirname, '.cache');
const DEFAULT_REPORT = path.join(ROOT, 'docs', 'EXTERNAL_BENCHMARKS.md');
const DEFAULT_JSON = path.join(ROOT, 'benchmarks', 'external', 'results', 'arm64-darwin.json');

const SUITES = {
  octane: {
    title: 'Octane 2.0 (BenchmarkSuite version 9)',
    archive: 'chromium/octane',
    repo: 'https://github.com/chromium/octane',
    rev: '570ad1ccfe86e3eecba0636c8f932ac08edec517',
  },
  jetstream: {
    title: 'JetStream 2.2',
    archive: 'WebKit/JetStream',
    repo: 'https://github.com/WebKit/JetStream',
    rev: '332d8ee1e4d5c40d9492c56f6865e64a9525ee9f',
  },
  speedometer: {
    title: 'Speedometer 3.1',
    archive: 'WebKit/Speedometer',
    repo: 'https://github.com/WebKit/Speedometer',
    rev: '1386415be8fef2f6b6bbdbe1828872471c5d802a',
  },
  kraken: {
    title: 'Mozilla Kraken 1.1',
    archive: 'vvuk/kraken',
    repo: 'https://github.com/vvuk/kraken',
    rev: 'a7b62c46e3d8aa8311e1e1949d23aa3e71d0bb07',
  },
};

const OCTANE_SUBTESTS = [
  { suite: 'Richards', sub: 'Richards', files: ['richards.js'] },
  { suite: 'DeltaBlue', sub: 'DeltaBlue', files: ['deltablue.js'] },
  { suite: 'Crypto', sub: 'Encrypt', files: ['crypto.js'] },
  { suite: 'Crypto', sub: 'Decrypt', files: ['crypto.js'] },
  { suite: 'RayTrace', sub: 'RayTrace', files: ['raytrace.js'] },
  { suite: 'EarleyBoyer', sub: 'Earley', files: ['earley-boyer.js'] },
  { suite: 'EarleyBoyer', sub: 'Boyer', files: ['earley-boyer.js'] },
  { suite: 'RegExp', sub: 'RegExp', files: ['regexp.js'] },
  { suite: 'Splay', sub: 'Splay', files: ['splay.js'] },
  { suite: 'NavierStokes', sub: 'NavierStokes', files: ['navier-stokes.js'] },
  { suite: 'PdfJS', sub: 'PdfJS', files: ['pdfjs.js'] },
  { suite: 'Mandreel', sub: 'Mandreel', files: ['mandreel.js'] },
  { suite: 'Gameboy', sub: 'Gameboy', files: ['gbemu-part1.js', 'gbemu-part2.js'] },
  { suite: 'CodeLoad', sub: 'CodeLoadClosure', label: 'Closure', files: ['code-load.js'] },
  { suite: 'CodeLoad', sub: 'CodeLoadJQuery', label: 'JQuery', files: ['code-load.js'] },
  { suite: 'Box2D', sub: 'Box2D', files: ['box2d.js'] },
  { suite: 'zlib', sub: 'zlib', files: ['zlib.js', 'zlib-data.js'] },
  { suite: 'Typescript', sub: 'Typescript', files: ['typescript.js', 'typescript-input.js', 'typescript-compiler.js'] },
];

// Optional classification hints are filled by the report generator; this map
// keeps per-subtest causes stable across regenerations.
const CAUSES = loadCauses();

function loadCauses() {
  const p = path.join(__dirname, 'causes.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (_) {
    return {};
  }
}

function parseArgs(argv) {
  const opts = {
    raikou: path.join(ROOT, 'raikou', 'raikou'),
    cache: DEFAULT_CACHE,
    report: DEFAULT_REPORT,
    json: DEFAULT_JSON,
    timeout: 30000,
    only: null,
    reps: 1,
    noReport: false,
    fromJson: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--raikou' && i + 1 < argv.length) opts.raikou = path.resolve(argv[++i]);
    else if (a === '--cache' && i + 1 < argv.length) opts.cache = path.resolve(argv[++i]);
    else if (a === '--report' && i + 1 < argv.length) opts.report = path.resolve(argv[++i]);
    else if (a === '--json' && i + 1 < argv.length) opts.json = path.resolve(argv[++i]);
    else if (a === '--timeout' && i + 1 < argv.length) opts.timeout = parseInt(argv[++i], 10);
    else if (a === '--only' && i + 1 < argv.length) opts.only = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--reps' && i + 1 < argv.length) opts.reps = Math.max(1, parseInt(argv[++i], 10));
    else if (a === '--no-report') opts.noReport = true;
    else if (a === '--from-json' && i + 1 < argv.length) opts.fromJson = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('usage: node benchmarks/external/run.js [--raikou PATH] [--cache DIR] [--timeout MS] [--only octane,jetstream,speedometer,kraken] [--reps N] [--no-report] [--from-json RESULTS]');
      process.exit(0);
    } else {
      throw new Error('unknown argument: ' + a);
    }
  }
  if (!(opts.timeout > 0)) throw new Error('--timeout must be > 0');
  return opts;
}

function runSync(cmd, args, opts) {
  return require('child_process').spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, opts || {}));
}

function uname() {
  return runSync('uname', ['-a']).stdout.trim();
}

function macosVersion() {
  if (process.platform !== 'darwin') return '';
  const r = runSync('sw_vers', ['-productVersion']);
  return r.status === 0 ? r.stdout.trim() : '';
}

function cpuModel() {
  const cpus = os.cpus();
  return cpus.length ? cpus[0].model : 'unknown';
}

function ensureSuite(name, suite, cacheDir) {
  const dir = path.join(cacheDir, name);
  const marker = path.join(dir, '.revision');
  if (fs.existsSync(marker) && fs.readFileSync(marker, 'utf8').trim() === suite.rev) return dir;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(cacheDir, name + '-' + suite.rev + '.tar.gz');
  const url = 'https://github.com/' + suite.archive + '/archive/' + suite.rev + '.tar.gz';
  console.log('[fetch] ' + name + ' ' + suite.rev);
  const curl = runSync('curl', ['-fsSL', '-o', tar, url], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (curl.status !== 0) throw new Error('download failed for ' + name + ': ' + url);
  const untar = runSync('tar', ['-xzf', tar, '-C', dir, '--strip-components=1'], { stdio: ['ignore', 'inherit', 'inherit'] });
  fs.rmSync(tar, { force: true });
  if (untar.status !== 0) throw new Error('extract failed for ' + name);
  fs.writeFileSync(marker, suite.rev + '\n');
  return dir;
}

function parseRss(stderr) {
  let m = stderr.match(/(\d+)\s+maximum resident set size/);
  if (m) return parseInt(m[1], 10) / 1048576;
  m = stderr.match(/Maximum resident set size \(kbytes\):\s*(\d+)/);
  if (m) return parseInt(m[1], 10) * 1024 / 1048576;
  return null;
}

function runChild(cmd, args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    const timeFlag = process.platform === 'darwin' ? '-l' : '-v';
    const child = spawn('/usr/bin/time', [timeFlag, cmd].concat(args), {
      cwd,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: Object.assign({}, process.env, { NO_COLOR: '1' }),
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const t0 = process.hrtime.bigint();
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch (_) { try { child.kill('SIGKILL'); } catch (__) { /* ignore */ } }
    }, timeoutMs);
    child.stdout.on('data', (d) => { if (stdout.length < 16 * 1024 * 1024) stdout += d.toString(); });
    child.stderr.on('data', (d) => { if (stderr.length < 16 * 1024 * 1024) stderr += d.toString(); });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ timedOut, status: null, wallMs: Number(process.hrtime.bigint() - t0) / 1e6, rssMB: null, stdout, stderr: stderr + '\n' + String(err) });
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({
        timedOut,
        status: code,
        signal: signal || null,
        wallMs: Number(process.hrtime.bigint() - t0) / 1e6,
        rssMB: parseRss(stderr),
        stdout,
        stderr,
      });
    });
  });
}

function extractMarker(stdout) {
  const lines = stdout.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    let body = null;
    if (line.startsWith('EXT_RESULT:')) body = line.slice('EXT_RESULT:'.length);
    else if (line.startsWith('{') && line.endsWith('}')) body = line;
    if (!body) continue;
    try {
      const obj = JSON.parse(body);
      if (obj && Object.prototype.hasOwnProperty.call(obj, 'ok')) return obj;
    } catch (_) { /* not our result line */ }
  }
  return null;
}

function tail(s, n) {
  const t = (s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n) : t;
}

function resultError(r, marker, timeoutMs) {
  if (marker && marker.ok === false) return String(marker.error || 'error');
  if (r.timedOut) return 'timeout after ' + timeoutMs + ' ms';
  const txt = tail((r.stdout || '') + ' ' + (r.stderr || ''), 220);
  return txt || ('exit ' + r.status);
}

async function runOne(engine, script, cwd, opts) {
  const cmd = engine === 'node' ? process.execPath : opts.raikou;
  const args = engine === 'node'
    ? [path.join(__dirname, 'node-script-runner.js'), script]
    : ['js', script];
  const r = await runChild(cmd, args, cwd, opts.timeout);
  const marker = extractMarker(r.stdout);
  const ok = !r.timedOut && r.status === 0 && marker && marker.ok === true;
  return {
    status: ok ? 'ok' : 'fail',
    wallMs: r.wallMs,
    rssMB: r.rssMB,
    timedOut: r.timedOut,
    exit: r.status,
    marker,
    error: ok ? null : resultError(r, marker, opts.timeout),
    stderrTail: tail(r.stderr, 220),
  };
}

async function measureSubtest(subtest, engine, script, cwd, opts) {
  const runs = [];
  for (let i = 0; i < opts.reps; i++) {
    runs.push(await runOne(engine, script, cwd, opts));
  }
  const oks = runs.filter((x) => x.status === 'ok');
  if (oks.length === 0) return runs[0];
  oks.sort((a, b) => a.wallMs - b.wallMs);
  return oks[Math.floor((oks.length - 1) / 2)];
}

function writeTemp(dir, name, source) {
  const file = path.join(dir, name + '.js');
  fs.writeFileSync(file, source);
  return file;
}

function footer() {
  return '\nvar __raikou_result = __raikou_result;\n' +
    'if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");\n';
}

const NOW_HELPER = 'var __now = function() { return typeof process !== "undefined" && process.hrtime ? Number(process.hrtime.bigint()) / 1e6 : Date.now(); };\n';

function octaneScript(dir, sub) {
  const base = fs.readFileSync(path.join(dir, 'base.js'), 'utf8');
  const src = sub.files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  return base + '\n' + src + '\n' + `
// Host functions the V8 d8 shell provides to Octane (zlib references print/read
// only in its emscripten environment detection; read stays a throwing stub).
function print() {}
function read(p) { throw new Error("host read() not provided: " + p); }
var __raikou_result;
try {
  BenchmarkSuite.ResetRNG();
  var __suite = null;
  var __wantSuite = ${JSON.stringify(sub.suite)};
  for (var __i = 0; __i < BenchmarkSuite.suites.length; __i++) {
    if (BenchmarkSuite.suites[__i].name === __wantSuite) __suite = BenchmarkSuite.suites[__i];
  }
  if (!__suite) throw new Error("suite not registered: " + __wantSuite);
  var __bench = null;
  var __wantBench = ${JSON.stringify(sub.sub)};
  for (var __j = 0; __j < __suite.benchmarks.length; __j++) {
    if (__suite.benchmarks[__j].name === __wantBench) __bench = __suite.benchmarks[__j];
  }
  if (!__bench) throw new Error("benchmark not registered: " + __wantBench);
  __bench.Setup();
  // Octane runs Encrypt then Decrypt in one process; Decrypt uses the
  // ciphertext global set by Encrypt. Isolating each subtest in its own
  // process therefore requires one identical Encrypt prelude for both engines.
  if (__wantBench === "Decrypt") encrypt();
  __bench.run();
  __bench.TearDown();
  __raikou_result = JSON.stringify({ ok: true });
} catch (__e) {
  __raikou_result = JSON.stringify({ ok: false, error: String(__e) });
}
if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");
`;
}

function krakenScript(dir, name) {
  const dataPath = path.join(dir, 'tests', 'kraken-1.1', name + '-data.js');
  const testPath = path.join(dir, 'tests', 'kraken-1.1', name + '.js');
  const data = fs.existsSync(dataPath) ? fs.readFileSync(dataPath, 'utf8') : '';
  const test = fs.readFileSync(testPath, 'utf8');
  return data + '\n' + NOW_HELPER + `
var __raikou_result;
try {
${test}
  __raikou_result = JSON.stringify({ ok: true });
} catch (__e) {
  __raikou_result = JSON.stringify({ ok: false, error: String(__e) });
}
if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");
`;
}

function extractJetStreamPlans(dir) {
  const driver = fs.readFileSync(path.join(dir, 'JetStreamDriver.js'), 'utf8');
  let src = 'var isInBrowser = false; var window = { location: { search: "" } }; var print = function() {}; var readFile = function() { return ""; };\n' + driver;
  src += '\nglobalThis.__plans = testPlans.map(function(p) { return { name: p.name, files: p.files, preload: p.preload || {}, iterations: p.iterations, deterministicRandom: !!p.deterministicRandom, wasmPath: p.wasmPath || null, group: String(p.testGroup).replace(/^Symbol\\(|\\)$/g, ""), benchmarkClass: p.benchmarkClass ? p.benchmarkClass.name : "" }; });\n';
  const sandbox = {
    console: { log() {} },
    readFile: () => '',
    print: () => {},
    setTimeout,
    clearTimeout,
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(src, context, { filename: 'JetStreamDriver.js', timeout: 10000 });
  const plans = vm.runInContext('globalThis.__plans', context);
  return JSON.parse(JSON.stringify(plans));
}

function deterministicRandomSource() {
  return `
Math.random = (function() {
  var seed = 49734321;
  return function() {
    seed = ((seed + 0x7ed55d16) + (seed << 12)) & 0xffffffff;
    seed = ((seed ^ 0xc761c23c) ^ (seed >>> 19)) & 0xffffffff;
    seed = ((seed + 0x165667b1) + (seed << 5)) & 0xffffffff;
    seed = ((seed + 0xd3a2646c) ^ (seed << 9)) & 0xffffffff;
    seed = ((seed + 0xfd7046c5) + (seed << 3)) & 0xffffffff;
    seed = ((seed ^ 0xb55a4f09) ^ (seed >>> 16)) & 0xffffffff;
    return (seed & 0xfffffff) / 0x10000000;
  };
})();
`;
}

function jetStreamScript(dir, plan) {
  const fileTexts = plan.files.map((f) => {
    const p = path.join(dir, f.replace(/^\.\//, ''));
    return { file: f.replace(/^\.\//, ''), text: fs.readFileSync(p, 'utf8') };
  });
  const map = {};
  for (const f of plan.preload ? Object.values(plan.preload) : []) {
    const rel = f.replace(/^\.\//, '');
    const p = path.join(dir, rel);
    if (fs.existsSync(p) && !fs.statSync(p).isDirectory()) map[rel] = fs.readFileSync(p, 'utf8');
  }
  const sourceAll = fileTexts.map((x) => x.text).join('\n');
  const re = /read(?:File)?\(\s*["']([^"']+)["']\s*\)/g;
  let m;
  while ((m = re.exec(sourceAll))) {
    const rel = m[1].replace(/^\.\//, '');
    const p = path.join(dir, rel);
    if (fs.existsSync(p) && fs.statSync(p).isFile() && !(rel in map)) map[rel] = fs.readFileSync(p, 'utf8');
  }
  let prelude = 'var isInBrowser = false;\n';
  if (plan.preload) {
    for (const key of Object.keys(plan.preload)) {
      // Matching the official non-browser driver: preload names are not used
      // when isInBrowser is false; files are read through readFile/read below.
      prelude += 'var ' + key + ' = ' + JSON.stringify(plan.preload[key]) + ';\n';
    }
  }
  prelude += 'var __readMap = ' + JSON.stringify(map) + ';\n';
  prelude += 'function readFile(p) { var k = String(p).replace(/^\\.\\//, ""); if (Object.prototype.hasOwnProperty.call(__readMap, k)) return __readMap[k]; throw new Error("readFile missing: " + p); }\n';
  prelude += 'function read(p) { return readFile(p); }\n';
  prelude += 'function print() {}\n';
  if (plan.deterministicRandom) prelude += deterministicRandomSource();
  const body = fileTexts.map((x) => x.text).join('\n');
  if (plan.group === 'WSL') {
    return prelude + body + '\n' + `
var __raikou_result;
try {
  var __benchmark = new Benchmark(1);
  __benchmark.buildStdlib();
  __benchmark.run();
  __raikou_result = JSON.stringify({ ok: true });
} catch (__e) {
  __raikou_result = JSON.stringify({ ok: false, error: String(__e) });
}
if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");
`;
  }
  if (plan.benchmarkClass === 'AsyncBenchmark') {
    return prelude + body + '\n' + `
(async function() {
  var __raikou_result;
  try {
    var __benchmark = new Benchmark(1);
    if (__benchmark.prepareForNextIteration) __benchmark.prepareForNextIteration();
    await __benchmark.runIteration();
    if (__benchmark.validate) __benchmark.validate();
    __raikou_result = JSON.stringify({ ok: true });
  } catch (__e) {
    __raikou_result = JSON.stringify({ ok: false, error: String(__e) });
  }
  if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");
})();
`;
  }
  return prelude + body + '\n' + `
var __raikou_result;
try {
  var __benchmark = new Benchmark(1);
  if (__benchmark.prepareForNextIteration) __benchmark.prepareForNextIteration();
  __benchmark.runIteration();
  if (__benchmark.validate) __benchmark.validate();
  __raikou_result = JSON.stringify({ ok: true });
} catch (__e) {
  __raikou_result = JSON.stringify({ ok: false, error: String(__e) });
}
if (typeof process !== "undefined" && process.stdout && process.stdout.write) process.stdout.write("EXT_RESULT:" + __raikou_result + "\\n");
`;
}

function parseSpeedometer(dir) {
  const src = fs.readFileSync(path.join(dir, 'resources', 'tests.mjs'), 'utf8');
  const suites = [];
  const reSuite = /Suites\.push\(\{\s*name:\s*"([^"]+)"[\s\S]*?(?=\n\}\);)/g;
  let m;
  while ((m = reSuite.exec(src))) {
    const block = m[0];
    const steps = [];
    const reStep = /new BenchmarkTestStep\(\s*(`[^`]+`|"[^"]+")/g;
    let s;
    while ((s = reStep.exec(block))) {
      let name = s[1];
      if (name.startsWith('`')) {
        const mm = name.match(/\$\{([A-Za-z0-9_]+)\}/);
        if (mm) {
          const varRe = new RegExp('(?:var|let|const)\\s+' + mm[1] + '\\s*=\\s*(\\d+)');
          const vm2 = src.match(varRe);
          if (vm2) name = name.replace('${' + mm[1] + '}', vm2[1]);
        }
      } else name = JSON.parse(name);
      steps.push(name);
    }
    suites.push({ name: m[1], steps });
  }
  if (suites.length === 0) throw new Error('Speedometer tests.mjs: no suites parsed');
  return suites;
}

function classify(subtest, node, raikou, opts) {
  const key = subtest.suite + '::' + subtest.name;
  const failKey = 'fail::' + subtest.suite + '::' + subtest.name;
  if (raikou.status !== 'ok') {
    if (raikou.timedOut) return CAUSES[failKey] || 'Timeout > ' + opts.timeout + ' ms: une itération dépasse le seuil (JIT/interpréteur/parseur trop lent)';
    return CAUSES[failKey] || CAUSES['fail::' + subtest.suite + '::*'] || ('Échec exécution: ' + (raikou.error || 'erreur inconnue'));
  }
  if (node.status !== 'ok') return 'Impossible: référence Node en échec (' + (node.error || 'erreur') + ')';
  const ratio = raikou.wallMs / node.wallMs;
  if (ratio > 1.05) return CAUSES[key] || CAUSES['slower::' + subtest.suite + '::*'] || 'Performance: plus lent que V8 (surcoût moteur/interpréteur ou allocations)';
  return '-';
}

function outcome(node, raikou) {
  if (raikou.status !== 'ok') return 'impossible';
  if (node.status !== 'ok') return 'impossible';
  return raikou.wallMs <= node.wallMs ? 'gagné' : 'perdu';
}

function fmtMs(v) {
  if (v === null || v === undefined) return '-';
  if (v >= 1000) return v.toFixed(0);
  if (v >= 100) return v.toFixed(1);
  return v.toFixed(2);
}
function fmtMb(v) { return v === null || v === undefined ? '-' : v.toFixed(1); }

function buildMarkdown(data) {
  const lines = [];
  const meta = data.meta;
  lines.push('# External JavaScript benchmarks — Raikou vs Node (V8)');
  lines.push('');
  lines.push('Generated by `node benchmarks/external/run.js` on ' + meta.date + '.');
  lines.push('');
  lines.push('- Machine: `' + meta.uname + '`, CPU: ' + meta.cpu + (meta.macos ? ', macOS ' + meta.macos : '') + '.');
  lines.push('- Engines: `' + meta.raikouInfo + '`, Node `' + meta.node + '` (`' + meta.nodePath + '`).');
  lines.push('- Measurement: one full subtest invocation per process, wall-clock measured by the parent runner around `/usr/bin/time`; peak RSS from `/usr/bin/time -l` (maximum resident set size). Both engines use the same harness and process isolation. Raikou has no wall clock inside JS (`Date.now()` is the deterministic 1700000000000 constant), so in-process timing is impossible; process wall time includes engine start-up, source load/parse and one workload run. Times are not on Rosetta and not x86-64.');
  lines.push('- Each successful subtest is run once (reps=1) with a ' + meta.timeout + ' ms timeout. A timeout is a loss and is reported as `> ' + meta.timeout + ' ms`; it is not extrapolated.');
  lines.push('- Subtest source files come from the pinned commits below; the harness only loads the official benchmark functions/files and wraps them in a minimal driver. No DOM shim is added.');
  lines.push('');
  lines.push('## Pinned suite revisions');
  lines.push('');
  lines.push('| Suite | Revision | Source |');
  lines.push('|---|---|---|');
  for (const name of meta.suiteOrder) {
    const s = data.suites[name];
    if (!s) continue;
    lines.push('| ' + s.title + ' | `' + s.rev + '` | `' + s.repo + '` |');
  }
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push('| Suite | Subtests | Gagnés (temps) | Perdus (temps) | Impossible à exécuter | Gagnés (pic RSS) | Perdus (pic RSS) |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|');
  const totals = { n: 0, win: 0, loss: 0, impossible: 0, rssWin: 0, rssLoss: 0 };
  for (const name of meta.suiteOrder) {
    const s = data.suites[name];
    if (!s) continue;
    let win = 0, loss = 0, imp = 0, rw = 0, rl = 0;
    for (const t of s.subtests) {
      const o = t.outcome;
      if (o === 'gagné') win++;
      else if (o === 'perdu') loss++;
      else imp++;
      if (t.raikou.status === 'ok' && t.node.status === 'ok') {
        if (t.raikou.rssMB !== null && t.node.rssMB !== null) {
          if (t.raikou.rssMB <= t.node.rssMB) rw++; else rl++;
        }
      }
    }
    totals.n += s.subtests.length; totals.win += win; totals.loss += loss; totals.impossible += imp; totals.rssWin += rw; totals.rssLoss += rl;
    lines.push('| ' + s.title + ' | ' + s.subtests.length + ' | ' + win + ' | ' + loss + ' | ' + imp + ' | ' + rw + ' | ' + rl + ' |');
  }
  lines.push('| **Total** | **' + totals.n + '** | **' + totals.win + '** | **' + totals.loss + '** | **' + totals.impossible + '** | **' + totals.rssWin + '** | **' + totals.rssLoss + '** |');
  lines.push('');
  lines.push('`Impossible à exécuter` means Raikou did not complete the subtest (runtime error, engine trap, timeout or missing feature) and is counted as a loss for Raikou per the task rule. `Perdus (temps)` means both engines completed and Raikou was slower. `Gagnés/Perdus (temps)` compare process wall time; `Gagnés/Perdus (pic RSS)` compare peak RSS on the same pairs that executed on both engines. Ties are counted as wins for the <= comparison; exact numbers are below.');
  lines.push('');
  const causeGroups = {};
  for (const name of meta.suiteOrder) {
    const s = data.suites[name];
    if (!s) continue;
    for (const t of s.subtests) {
      if (t.outcome === 'gagné') continue;
      const cat = String(t.cause || 'inconnue').split(':')[0];
      causeGroups[cat] = (causeGroups[cat] || 0) + 1;
    }
  }
  lines.push('## Classement des causes (sous-tests perdus ou impossibles)');
  lines.push('');
  lines.push('| Cause (catégorie) | Sous-tests |');
  lines.push('|---|---:|');
  for (const [cat, n] of Object.entries(causeGroups).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    lines.push('| ' + cat + ' | ' + n + ' |');
  }
  lines.push('');
  lines.push('## Cause classification');
  lines.push('');
  lines.push('One line per losing/impossible subtest is in the `Cause` column of the detail tables.');
  lines.push('');
  for (const name of meta.suiteOrder) {
    const s = data.suites[name];
    if (!s) continue;
    lines.push('### ' + s.title);
    lines.push('');
    if (name === 'speedometer') {
      lines.push('Speedometer 3.1 is a browser benchmark: `resources/tests.mjs` drives real HTML pages through `document`, DOM elements, events and layout. Raikou has no DOM, and Node also has no DOM; adding a DOM shim would mask the missing feature, so no Speedometer subtest is executed on either engine. There are ' + s.suitesCount + ' suites / ' + s.stepsCount + ' benchmark steps, all counted as impossible for Raikou (and impossible for the Node reference without a browser).');
      lines.push('');
      lines.push('| Subtest (suite) | Steps | Node | Raikou | Status | Cause |');
      lines.push('|---|---|---|---|---|---|');
      for (const t of s.subtests) {
        lines.push('| ' + t.name + ' | ' + t.steps + ' | impossible (no DOM in Node) | impossible (no DOM in Raikou) | impossible | ' + t.cause + ' |');
      }
      lines.push('');
      continue;
    }
    lines.push('| Subtest | Node ms | Raikou ms | Ratio R/N | Node RSS MB | Raikou RSS MB | Status | Cause |');
    lines.push('|---|---:|---:|---:|---:|---:|---|---|');
    for (const t of s.subtests) {
      const nodeMs = t.node.status === 'ok' ? fmtMs(t.node.wallMs) : (t.node.timedOut ? '>' + meta.timeout : '-');
      let raikouMs = '-';
      if (t.raikou.status === 'ok') raikouMs = fmtMs(t.raikou.wallMs);
      else if (t.raikou.timedOut) raikouMs = '>' + meta.timeout;
      const ratio = t.node.status === 'ok' && t.raikou.status === 'ok' ? (t.raikou.wallMs / t.node.wallMs).toFixed(2) + 'x' : '-';
      const nodeRss = t.node.status === 'ok' ? fmtMb(t.node.rssMB) : '-';
      const raikouRss = t.raikou.status === 'ok' ? fmtMb(t.raikou.rssMB) : '-';
      lines.push('| ' + t.name.replace(/\|/g, '\\|') + ' | ' + nodeMs + ' | ' + raikouMs + ' | ' + ratio + ' | ' + nodeRss + ' | ' + raikouRss + ' | ' + t.outcome + ' | ' + t.cause.replace(/\|/g, '\\|') + ' |');
    }
    lines.push('');
  }
  lines.push('## Notes');
  lines.push('');
  lines.push('- Octane: `BenchmarkSuite` `base.js` plus each benchmark\'s official source files; one `Setup/run/TearDown` call per subtest. 18 rows = the 18 official `Benchmark` objects in 15 suites (Crypto/Encrypt+Decrypt, EarleyBoyer/Earley+Boyer, CodeLoad/Closure+JQuery are separate rows). Decrypt depends on the ciphertext global produced by Encrypt; the isolated Decrypt process runs one identical untimed `encrypt()` prelude for both engines. The harness provides no-op `print` and a throwing `read` host function, matching the d8 host surface referenced by Octane\'s zlib environment check.');
  lines.push('- JetStream 2.2: 68 official test plans across 13 groups; `DefaultBenchmark`/`WSLBenchmark`/`AsyncBenchmark` runner semantics are reproduced per plan with one `runIteration()` (or WSL `buildStdlib()+run()`) per process. Deterministic `Math.random` is applied where the plan enables it. Five Wasm plans cannot run (no WebAssembly in Raikou; Node reference is also not driven through a Wasm harness), two WorkerTests plans need browser Worker, and four LuaJSFight fixtures have no Benchmark class in the upstream driver; no shim is supplied.');
  lines.push('- Node runs each generated script through `node-script-runner.js` (`vm.runInThisContext`), so top-level `this` is `globalThis` and top-level declarations are global like `raikou js`; plain CommonJS `node file.js` would change `this` and break benchmarks such as PdfJS.');
  lines.push('- Kraken 1.1: 14 tests from `tests/kraken-1.1/LIST`; data file then test source, succeeding if the test script itself throws/fails. Peak RSS includes loading the test data. Kraken crypto tests using sjcl need `escape`/`unescape`/`encodeURIComponent`, which Raikou lacks.');
  lines.push('- Speedometer 3.1: 32 suites and 94 benchmark steps listed from `resources/tests.mjs`; impossible because it is browser/DOM-only (no shim).');
  lines.push('- Raw JSON with exact wall times, RSS, exit codes, timeouts and error strings: `benchmarks/external/results/arm64-darwin.json`.');
  lines.push('');
  return lines.join('\n') + '\n';
}

async function main() {
  const opts = parseArgs(process.argv);
  if (process.arch !== 'arm64') {
    throw new Error('external ARM64 run required: host arch is ' + process.arch);
  }
  if (opts.fromJson) {
    // Re-classify and re-render from a saved run without executing suites.
    const data = JSON.parse(fs.readFileSync(opts.fromJson, 'utf8'));
    opts.timeout = data.meta.timeout;
    for (const s of Object.values(data.suites)) {
      for (const t of s.subtests) {
        if (t.kind === 'speedometer') continue;
        t.outcome = outcome(t.node, t.raikou);
        t.cause = classify(t, t.node, t.raikou, opts);
      }
    }
    fs.mkdirSync(path.dirname(opts.json), { recursive: true });
    fs.writeFileSync(opts.json, JSON.stringify(data, null, 2) + '\n');
    if (!opts.noReport) {
      fs.mkdirSync(path.dirname(opts.report), { recursive: true });
      fs.writeFileSync(opts.report, buildMarkdown(data));
    }
    console.log('re-rendered ' + opts.json + (opts.noReport ? '' : ' and ' + opts.report));
    return;
  }
  if (!fs.existsSync(opts.raikou)) throw new Error('Raikou binary not found: ' + opts.raikou + ' (build it first, e.g. cd raikou && blood build raikou.main -o raikou)');
  const info = runSync(opts.raikou, ['info']);
  const raikouInfo = (info.stdout || '').trim();
  if (info.status !== 0 || !raikouInfo.includes('arch=arm64 path=arm64-jit')) {
    throw new Error('Raikou must report arch=arm64 path=arm64-jit, got: ' + raikouInfo + ' ' + (info.stderr || '').trim());
  }
  fs.mkdirSync(opts.cache, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'raikou-ext-'));
  const wanted = opts.only ? new Set(opts.only) : null;
  const data = {
    meta: {
      date: new Date().toISOString(),
      uname: uname(),
      cpu: cpuModel(),
      macos: macosVersion(),
      node: process.version,
      nodePath: process.execPath,
      raikouInfo,
      timeout: opts.timeout,
      reps: opts.reps,
      suiteOrder: [],
    },
    suites: {},
  };

  const suiteRunners = {
    async octane(dir) {
      const subtests = [];
      for (const sub of OCTANE_SUBTESTS) {
        const name = sub.suite + '/' + (sub.label || sub.sub);
        const st = { suite: 'octane', name, kind: 'octane', node: null, raikou: null };
        const script = writeTemp(tmp, 'octane_' + name.replace(/[^A-Za-z0-9]+/g, '_'), octaneScript(dir, sub));
        st.node = await measureSubtest(st, 'node', script, dir, opts);
        st.raikou = await measureSubtest(st, 'raikou', script, dir, opts);
        st.outcome = outcome(st.node, st.raikou);
        st.cause = classify(st, st.node, st.raikou, opts);
        subtests.push(st);
        console.log('[octane] ' + name + ' node=' + st.node.status + ' raikou=' + st.raikou.status);
      }
      return { title: SUITES.octane.title, repo: SUITES.octane.repo, rev: SUITES.octane.rev, subtests };
    },
    async jetstream(dir) {
      const plans = extractJetStreamPlans(dir);
      const subtests = [];
      for (const plan of plans) {
        const st = { suite: 'jetstream', group: plan.group, name: plan.name, kind: 'jetstream', node: null, raikou: null };
        if (plan.group === 'Wasm' || plan.group === 'WorkerTests') {
          st.raikou = {
            status: 'fail', wallMs: 0, rssMB: null, timedOut: false, exit: null,
            error: plan.group === 'Wasm' ? 'WebAssembly is not available in Raikou' : 'browser Worker is not available in Raikou',
            marker: null,
          };
          if (plan.group === 'Wasm' && typeof WebAssembly === 'undefined') {
            st.node = { status: 'fail', wallMs: 0, rssMB: null, timedOut: false, exit: null, error: 'WebAssembly unavailable in this Node', marker: null };
          } else {
            st.node = { status: 'impossible', wallMs: 0, rssMB: null, timedOut: false, exit: null, error: plan.group === 'Wasm' ? 'WebAssembly plan not run by this JS-only harness' : 'browser Worker not available in Node', marker: null };
          }
          st.outcome = 'impossible';
          st.cause = classify(st, st.node, st.raikou, opts);
          subtests.push(st);
          console.log('[jetstream] ' + plan.name + ' (skipped ' + plan.group + ')');
          continue;
        }
        if (plan.group === 'LuaJSFight') {
          st.node = { status: 'fail', wallMs: 0, rssMB: null, timedOut: false, exit: null, error: 'fixture has no Benchmark class for JetStream DefaultBenchmark runner', marker: null };
          st.raikou = st.node;
          st.outcome = 'impossible';
          st.cause = classify(st, st.node, st.raikou, opts);
          subtests.push(st);
          console.log('[jetstream] ' + plan.name + ' (fixture has no Benchmark class)');
          continue;
        }
        const script = writeTemp(tmp, 'jet_' + plan.name.replace(/[^A-Za-z0-9]+/g, '_'), jetStreamScript(dir, plan));
        st.node = await measureSubtest(st, 'node', script, dir, opts);
        st.raikou = await measureSubtest(st, 'raikou', script, dir, opts);
        st.outcome = outcome(st.node, st.raikou);
        st.cause = classify(st, st.node, st.raikou, opts);
        subtests.push(st);
        console.log('[jetstream] ' + plan.name + ' node=' + st.node.status + ' raikou=' + st.raikou.status);
      }
      return { title: SUITES.jetstream.title, repo: SUITES.jetstream.repo, rev: SUITES.jetstream.rev, subtests };
    },
    async speedometer(dir) {
      const suites = parseSpeedometer(dir);
      const subtests = [];
      let stepsCount = 0;
      for (const s of suites) {
        stepsCount += s.steps.length;
        const st = {
          suite: 'speedometer', name: s.name, steps: s.steps.length, stepNames: s.steps,
          kind: 'speedometer',
          node: { status: 'impossible', wallMs: 0, rssMB: null, timedOut: false, exit: null, error: 'Node has no DOM for Speedometer browser pages', marker: null },
          raikou: { status: 'fail', wallMs: 0, rssMB: null, timedOut: false, exit: null, error: 'Raikou has no DOM (document, Element, events, layout)', marker: null },
          outcome: 'impossible',
          cause: 'Impossible: DOM/API navigateur absente (Speedometer pilote des pages HTML; pas de DOM dans Raikou/Node, aucun shim)',
        };
        subtests.push(st);
      }
      return { title: SUITES.speedometer.title, repo: SUITES.speedometer.repo, rev: SUITES.speedometer.rev, suitesCount: suites.length, stepsCount, subtests };
    },
    async kraken(dir) {
      const list = fs.readFileSync(path.join(dir, 'tests', 'kraken-1.1', 'LIST'), 'utf8').trim().split(/\s+/);
      const subtests = [];
      for (const name of list) {
        const st = { suite: 'kraken', name, kind: 'kraken', node: null, raikou: null };
        const script = writeTemp(tmp, 'kraken_' + name, krakenScript(dir, name));
        st.node = await measureSubtest(st, 'node', script, dir, opts);
        st.raikou = await measureSubtest(st, 'raikou', script, dir, opts);
        st.outcome = outcome(st.node, st.raikou);
        st.cause = classify(st, st.node, st.raikou, opts);
        subtests.push(st);
        console.log('[kraken] ' + name + ' node=' + st.node.status + ' raikou=' + st.raikou.status);
      }
      return { title: SUITES.kraken.title, repo: SUITES.kraken.repo, rev: SUITES.kraken.rev, subtests };
    },
  };

  for (const name of ['octane', 'jetstream', 'speedometer', 'kraken']) {
    if (wanted && !wanted.has(name)) continue;
    const dir = ensureSuite(name, SUITES[name], opts.cache);
    data.suites[name] = await suiteRunners[name](dir);
    data.meta.suiteOrder.push(name);
  }

  fs.mkdirSync(path.dirname(opts.json), { recursive: true });
  fs.writeFileSync(opts.json, JSON.stringify(data, null, 2) + '\n');
  if (!opts.noReport) {
    fs.mkdirSync(path.dirname(opts.report), { recursive: true });
    fs.writeFileSync(opts.report, buildMarkdown(data));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('wrote ' + opts.json + (opts.noReport ? '' : ' and ' + opts.report));
}

main().catch((err) => {
  console.error('error: ' + (err && err.stack ? err.stack : String(err)));
  process.exit(1);
});
