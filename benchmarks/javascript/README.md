# Benchmarks — JavaScript: Raiton vs V8 (Node.js)

Compares the Raiton JavaScript engine (`engine/javascript`, written in Blood)
against V8 through Node.js, using the same plain ES5 scripts on both sides.

## Run

```sh
sh benchmarks/javascript/run.sh
```

This builds the `raiton` binary with `blood build`, then runs every script in
`scripts/` once with `node script.js` and once with `raiton js script.js`.

Options (passed to the runner):

```sh
node benchmarks/javascript/run.js --reps 5          # timed repetitions per engine (default 5)
node benchmarks/javascript/run.js --filter json     # only scripts whose name contains "json"
node benchmarks/javascript/run.js --raiton /path/to/raiton
```

## Scripts

| Script | Workload |
|---|---|
| `01_numeric_loop.js` | 2,000,000-iteration integer loop with modulo |
| `02_function_calls.js` | 500,000 calls to a small function |
| `03_object_property.js` | 600,000 named property reads and writes |
| `04_array_push_index.js` | 300,000 array `push` calls, then indexed reads |
| `05_string_concat.js` | 30,000 string concatenations |
| `06_json_roundtrip.js` | 200,000 `JSON.parse` + `JSON.stringify` pairs |
| `07_closures.js` | 400,000 calls to a closure |
| `08_recursion.js` | Naive recursive `fib(27)` |

Each script sets `__raiton_result` to a deterministic checksum string. `raiton js`
prints that value; Node ignores it. If `raiton js` exits nonzero or prints no
result, the runner reports the script as unsupported instead of skipping it.

## Method

- Wall-clock time per run includes process start-up (about 5-30 ms).
- One untimed run per engine checks support and warms up.
- Then each engine runs the script 5 times; the table reports best and median.
- Slowdown is Raiton median / Node median.
- Raiton has no JIT. Hot loops are expected to be much slower; the numbers are
  reported as measured, with no tuning.

Baselines and module methodology: `docs/performance/README.md`,
`PERFORMANCE_RULES.md`.
