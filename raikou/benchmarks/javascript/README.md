# Benchmarks — JavaScript: Raikou vs V8 (Node.js)

Compares the Raikou JavaScript engine (`engine/javascript`, written in Blood)
against V8 through Node.js, using the same plain ES5 scripts on both sides.

## Run

```sh
sh benchmarks/javascript/run.sh
```

This builds the `raikou` binary with `blood build`, then runs every script in
`scripts/` once with `node script.js` and once with `raikou js script.js`.

Options (passed to the runner):

```sh
node benchmarks/javascript/run.js --reps 5          # timed repetitions per engine (default 5)
node benchmarks/javascript/run.js --filter json     # only scripts whose name contains "json"
node benchmarks/javascript/run.js --raikou /path/to/raikou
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
| `09_matrix_multiply.js` | 60x60 floating-point matrix multiply (nested loops, arrays) |
| `10_object_state.js` | 3,000 objects updated in nested loops (properties, modulo) |
| `11_sieve_primes.js` | Sieve of Eratosthenes up to 50,000 (array writes, booleans) |
| `12_insertion_sort.js` | Insertion sort of 4,000 pseudo-random numbers (nested loops, swaps) |
| `13_mandelbrot_sum.js` | Mandelbrot escape iterations on a 60x60 grid (floating point, `while`, `&&`) |
| `14_literal_objects.js` | Allocate/update 1,200 object literals in nested loops |
| `15_nested_arrays.js` | Nested array literals, row indexing and `push` |
| `16_many_properties.js` | 200 objects with a 24-property literal, read/update loop |
| `17_string_methods.js` | String concat, `length`, `charCodeAt`, `slice`, `indexOf` |
| `18_try_catch.js` | `try`/`catch` in loops and a throwing helper |
| `19_callbacks.js` | Functions passed as arguments and invoked via callbacks |
| `20_native_methods.js` | `Math.sqrt/abs/floor/sin/round` and `Array.push/shift` |
| `21_callbacks_harder.js` | Function values stored in locals and passed through several callback layers |
| `22_strings_harder.js` | Mixed string building, `slice`, `indexOf`, `charCodeAt`, `split`/`join` |
| `23_exceptions_harder.js` | Nested `try`/`catch`/`finally` with throws caught inside compiled functions |
| `24_object_shapes.js` | Objects with changing shapes, nested property reads and updates |
| `25_math_array_mix.js` | Mixed math calls, arrays, `push`/`pop`/`slice` and numeric loops |

Each script sets `__raikou_result` to a deterministic checksum string. `raikou js`
prints that value; Node ignores it. If `raikou js` exits nonzero or prints no
result, the runner reports the script as unsupported instead of skipping it.

## Method

- Wall-clock time per run includes process start-up (about 5-30 ms).
- One untimed run per engine checks support and warms up.
- Then each engine runs the script 5 times; the table reports best and median.
- Slowdown is Raikou median / Node median.
- Raikou compiles hot top-level loops and hot functions to native machine
  code (ARM64 or x86-64) after a warm-up threshold, executing generated pages
  directly and deoptimizing to the interpreter when type assumptions fail.
  Guarded Blood-native kernels still cover a few recognized shapes. Cold code
  runs in the fast interpreter.

Latest measured results (final `--reps 5` run, 25 scripts):
[RESULTS.md](RESULTS.md). Raikou is faster than Node by median on all 25
scripts (0.05x-0.82x of Node time, tightest on `literal_objects` at 0.82x) and
uses less peak RSS on all 25. Times include startup.

Baselines and module methodology: `docs/performance/README.md`,
`PERFORMANCE_RULES.md`.
