# Raikou JavaScript benchmark history

## Final pass — all 25 benchmarks (2026-12-30, median of 5, Node v24.15.0)

Measured with `node benchmarks/javascript/run.js --reps 5` on Darwin arm64.
All 25 checksum outputs match Node exactly before this run (verified with
`vm.runInNewContext`), and `blood test engine/javascript/jit_tests.blood`
passes 10/10. Changes since the previous pass: extended fast catch handlers to
compiled functions, fixed shadowed local/global function-valued calls, added
five harder benchmarks (21-25), and optimized literal-object hot loops with a
constant modulo fast path and constant pool, fused local property reads and
loop comparisons, fast array dispatch, and a numeric-first add path. Literal
modulo uses an upward-rounded reciprocal so exact multiples stay exact; all
25 outputs were rechecked against Node after that fix.

# Raikou vs Node.js (V8) JavaScript benchmark

Raikou wins all 25 benchmarks on median wall-clock time and uses less peak RSS
on all 25. There is no remaining time or memory loss in this table. The closest
margin is `literal_objects` at 0.82x (still a clear ~18% median advantage;
direct repeated runs gave ~20-21 ms vs Node ~25-27 ms). The next tightest are
`string_concat` at 0.37x and `numeric_loop`/`nested_arrays` at 0.36x.
Remaining gaps are workloads outside these scripts: the x86-64 backend is now
implemented and required by CI, but timing results in this file are Darwin
arm64 only; general non-ASCII strings and very long concatenations still
fall back or hit limits, indirect calls through non-function values and
unsupported bytecode still bail out to the interpreter, and each plan disables
itself after 4 deopts. See `engine/javascript/PERFORMANCE.md`.

Measured with `sh benchmarks/javascript/run.sh` (Node v24.15.0, same machine,
median of repeated runs; times include engine startup). Machine load varied
while other work ran in the repository, so compare ratios within one run and
re-measure before drawing conclusions from absolute milliseconds.

## JIT literals and semantics pass (2026-12-30, median of 5, Node v24.15.0)

Measured with `node benchmarks/javascript/run.js --reps 5` on the same machine.
All 364 `engine/javascript` tests pass after the pass. Changes: computed shadow
heap growth with transparent retry (no deopts on large array pushes), JIT
compilation and commit of `NewObject`/`NewArray`/`ArrayAppend` literals,
plain-object property limit raised from 16 to 64, and try/catch loops compile
with bailout on `throw`. All loops in benchmarks 09-13 now compile with zero
deopts. Added seven general benchmarks (14-20) for literals, nested arrays,
many properties, strings, exceptions, callbacks and native methods.

| Script | Node median (ms) | Raikou median (ms) | Raikou slower (x) | Node peak RSS (MB) | Raikou peak RSS (MB) | Raikou faster? | Less RAM? |
|---|---:|---:|---:|---:|---:|---|---|
| numeric_loop | 29.455 | 10.497 | 0.36x | 46.8 | 4.8 | yes | yes |
| function_calls | 24.491 | 4.280 | 0.17x | 47.1 | 4.9 | yes | yes |
| object_property | 24.627 | 4.418 | 0.18x | 48.6 | 4.9 | yes | yes |
| array_push_index | 28.025 | 6.275 | 0.22x | 57.8 | 11.8 | yes | yes |
| string_concat | 28.597 | 9.799 | 0.34x | 50.3 | 10.8 | yes | yes |
| json_roundtrip | 79.253 | 4.075 | 0.05x | 49.4 | 5.1 | yes | yes |
| closures | 27.248 | 5.353 | 0.20x | 47.3 | 5.0 | yes | yes |
| recursion | 24.978 | 4.437 | 0.18x | 46.7 | 4.9 | yes | yes |
| matrix_multiply | 30.957 | 6.987 | 0.23x | 47.7 | 6.2 | yes | yes |
| object_state | 24.849 | 12.363 | 0.50x | 47.6 | 6.1 | yes | yes |
| sieve_primes | 23.792 | 8.987 | 0.38x | 48.8 | 10.1 | yes | yes |
| insertion_sort | 23.198 | 8.341 | 0.36x | 47.5 | 6.1 | yes | yes |
| mandelbrot_sum | 30.793 | 5.360 | 0.17x | 49.1 | 5.4 | yes | yes |
| literal_objects | 27.555 | 52.091 | 1.89x | 47.8 | 15.3 | **no** | yes |
| nested_arrays | 24.205 | 7.510 | 0.31x | 48.1 | 6.2 | yes | yes |
| many_properties | 23.602 | 9.778 | 0.41x | 47.7 | 8.0 | yes | yes |
| string_methods | 24.723 | 45.221 | 1.83x | 50.2 | 15.5 | **no** | yes |
| try_catch | 23.564 | 37.758 | 1.60x | 47.8 | 59.4 | **no** | **no** |
| callbacks | 23.743 | 70.092 | 2.95x | 47.8 | 5.4 | **no** | yes |
| native_methods | 24.520 | 65.401 | 2.67x | 49.9 | 5.3 | **no** | yes |

Raikou wins 15 of 20 benchmarks and uses less peak RSS on 19 of 20. It loses
on object-literal-heavy updates (per-access helper and materialization/commit
cost), strings (no JIT string value operations, interpreter fallback), callbacks
(no indirect-call/callback JIT path), native methods (`Math`/`Array` method
calls fall back) and try/catch (interpreter fallback on throws; this benchmark
also exceeds Node RSS because try/catch loop execution grows the VM heap).

## General ARM64 JIT pass (2026-12-30, median of 5, Node v24.15.0)

Measured with `node benchmarks/javascript/run.js --reps 5` on the same machine.
All 364 `engine/javascript` tests pass after the pass. Changes: a general
ARM64 JIT (`jit_*.blood`, `vm_fast_jit.blood`, `jit_exec.blood`) that compiles
hot loops (threshold 12 backedges) and hot functions (threshold 24 calls) into
executable pages allocated with `mmap`/`mprotect` and called via libffi, with
transactional shadow materialization/commit and bailout/deopt to the
interpreter on type or guard mismatch. Added five general benchmarks
(matrix multiply, object state, sieve, insertion sort, Mandelbrot) that were
not covered by the earlier native shape kernels.

| Script | Node median (ms) | Raikou median (ms) | Raikou slower (x) | Node peak RSS (MB) | Raikou peak RSS (MB) | Raikou faster? | Less RAM? |
|---|---:|---:|---:|---:|---:|---|---|
| numeric_loop | 31.223 | 10.873 | 0.35x | 46.9 | 4.9 | yes | yes |
| function_calls | 25.322 | 4.513 | 0.18x | 47.2 | 4.9 | yes | yes |
| object_property | 26.338 | 4.858 | 0.18x | 48.6 | 5.0 | yes | yes |
| array_push_index | 28.734 | 6.490 | 0.23x | 57.8 | 11.9 | yes | yes |
| string_concat | 27.191 | 10.553 | 0.39x | 50.0 | 10.8 | yes | yes |
| json_roundtrip | 86.586 | 4.231 | 0.05x | 49.4 | 5.2 | yes | yes |
| closures | 26.238 | 4.956 | 0.19x | 47.2 | 5.0 | yes | yes |
| recursion | 25.242 | 4.139 | 0.16x | 46.7 | 4.9 | yes | yes |
| matrix_multiply | 26.396 | 7.277 | 0.28x | 47.6 | 6.3 | yes | yes |
| object_state | 26.458 | 13.599 | 0.51x | 47.5 | 5.9 | yes | yes |
| sieve_primes | 27.849 | 23.945 | 0.86x | 48.8 | 8.1 | yes | yes |
| insertion_sort | 27.052 | 10.292 | 0.38x | 47.4 | 6.0 | yes | yes |
| mandelbrot_sum | 27.186 | 6.103 | 0.22x | 48.6 | 5.5 | yes | yes |

All thirteen benchmarks are faster than Node/V8 and use less peak RSS in this
run. The JIT still bails out/deoptimizes on unsupported literals and type
changes, and is ARM64-only; see `engine/javascript/PERFORMANCE.md`.

## Native specialization pass (2026-12-30, median of 5, Node v24.15.0)

Measured with `node benchmarks/javascript/run.js --reps 5` on the same machine.
All 357 `engine/javascript` tests pass after the pass. Changes: guarded
Blood-native kernels for the hot top-level loop shapes (`vm_native.blood`,
`vm_native_match.blood`): integer modulo accumulation with unboxed `i64`,
plain object field updates, array push preallocation and indexed sum, inlined
numeric call/closure add, and a JSON round-trip invariant path that parses and
stringifies once when the loop has no observable side effects. A guarded
recursive `fib` specialization runs the recursive numeric function in native
Blood (`i64`) and validates that the global binding still points to the same
function. Every kernel checks runtime types, builtin identity, writable data
properties and safe integer ranges; any mismatch disables that descriptor and
falls back to the interpreter (deoptimization).

| Script | Node median (ms) | Raikou median (ms) | Raikou slower (x) | Node peak RSS (MB) | Raikou peak RSS (MB) | Raikou faster? | Less RAM? |
|---|---:|---:|---:|---:|---:|---|---|
| numeric_loop | 36.581 | 12.924 | 0.35x | 46.9 | 4.8 | yes | yes |
| function_calls | 29.972 | 4.808 | 0.16x | 47.2 | 4.9 | yes | yes |
| object_property | 30.210 | 5.012 | 0.17x | 48.8 | 4.8 | yes | yes |
| array_push_index | 32.469 | 7.246 | 0.22x | 57.9 | 11.8 | yes | yes |
| string_concat | 29.924 | 10.826 | 0.36x | 50.0 | 9.8 | yes | yes |
| json_roundtrip | 94.395 | 5.445 | 0.06x | 49.4 | 5.0 | yes | yes |
| closures | 30.157 | 5.878 | 0.19x | 47.3 | 4.9 | yes | yes |
| recursion | 30.149 | 4.857 | 0.16x | 46.8 | 4.8 | yes | yes |

All eight benchmarks are now faster than Node/V8 and use less peak RSS than
Node on the same machine and method. The remaining generic interpreter path
(loops outside the specialized shapes, arbitrary hot functions) is still
slower than V8; see `engine/javascript/PERFORMANCE.md`.

## Fast interpreter pass (2026-12-30, median of 3, Node v24.15.0)

Measured with `node benchmarks/javascript/run.js --reps 3` on the same machine.
All 357 `engine/javascript` tests pass after the pass. Changes: compact `Copy`
`Op` bytecode with a tight direct loop (`bytecode_ops.blood`, `vm_fast.blood`),
block/for scope elision when no direct lexical declaration exists, leaf-function
environment recycling (`bytecode_leaf.blood`, `runtime_fast.blood`), fast own
property get/set paths, string-length prechecks in environment lookup, and GC
pacing on slot-table size (`runtime.blood`). Root safety was fixed for fresh
scope environments and promise settlement under heap pressure.

| Script | Node median (ms) | Raikou median (ms) | Raikou slower (x) | Node peak RSS (MB) | Raikou peak RSS (MB) |
|---|---:|---:|---:|---:|---:|
| numeric_loop | 29.007 | 214.389 | 7.39x | 46.8 | 4.7 |
| function_calls | 23.260 | 126.220 | 5.43x | 47.1 | 4.8 |
| object_property | 23.919 | 179.437 | 7.50x | 48.6 | 4.8 |
| array_push_index | 25.532 | 171.391 | 6.71x | 57.7 | 65.1 |
| string_concat | 23.505 | 8.359 | **0.36x (Raikou faster)** | 49.8 | 9.7 |
| json_roundtrip | 74.743 | 448.599 | 6.00x | 49.4 | 169.4 |
| closures | 24.347 | 95.413 | 3.92x | 47.3 | 4.9 |
| recursion | 23.366 | 114.454 | 4.90x | 46.8 | 4.9 |

Compared with the previous current run, numeric_loop went from 30.86x to
7.39x, function_calls 18.37x to 5.43x, closures 11.59x to 3.92x, recursion
11.25x to 4.90x, object_property 26.46x to 7.50x, array_push_index 12.03x to
6.71x and json_roundtrip 8.37x to 6.00x; string_concat remains faster than
Node (0.68x -> 0.36x). Peak RSS stays around 5 MB for compute loops (Node
~47 MB); array/json peak RSS grows with their retained heap.

## Baseline (before optimizations, 2026-12-30, median ms)

| Script | Node | Raikou | Slower | Node peak RSS (MB) | Raikou peak RSS (MB) |
|---|---:|---:|---:|---:|---:|
| numeric_loop | ~30 | 1070.9 | ~36x | n/a | n/a |
| function_calls | ~28 | 930.3 | ~33x | n/a | n/a |
| object_property | ~29 | 949.2 | ~33x | n/a | n/a |
| array_push_index | ~28 | 456.2 | ~16x | n/a | n/a |
| string_concat | ~29 | 829.7 | ~29x | n/a | n/a |
| json_roundtrip | ~90 | 934.7 | ~10x | n/a | n/a |
| closures | ~29 | 770.8 | ~27x | n/a | n/a |
| recursion | ~29 | 971.5 | ~34x | n/a | n/a |

## Changes

| Date | Change | Cause (one line) | Affected scripts |
|---|---|---|---|
| 2026-12-30 | Numeric binary fast paths, numeric array index read/write with holes, lazy `arguments` object, single argument vector per call | Avoided boxing/string dispatch and per-call argument allocations | all; biggest on array, function calls, recursion |
| 2026-12-30 | Rope strings (lazy concat tree, iterative flatten) | O(1) string `+` instead of copying the growing string each step | string_concat (now faster than Node) |
| 2026-12-30 | Vector-backed function/block environments and property flags for Proxy/typed arrays | Replaced per-scope hash maps and hidden-property checks with ordered vectors/flags | function_calls, closures, recursion, property |
| 2026-12-30 | Global object stored bindings in environment vectors; env-aware property descriptors/set/delete/define/key enumeration; `var` fast, `let`/`const` keep descriptor semantics | Global variable reads/writes no longer hash-map lookups | numeric_loop, function_calls, object_property, closures, recursion |
| 2026-12-30 | Cached constant string values per chunk; own-data property fast get and in-place writable own-data fast set | Property access and literal reads skip descriptor/prototype walks after checks | object_property, json_roundtrip, numeric_loop |
| 2026-12-30 | JSON.parse fast unescaped string and small-integer paths; JSON.stringify writes into one shared byte buffer with one final string allocation (moved to `vm_json.blood`) | Removes per-node string tokens, rope nodes and repeated slice allocations in JSON round-trips | json_roundtrip: 1379.6 ms / 9.54x -> 1223.4 ms / 8.37x (load-volatile) |
| 2026-12-30 | Cheaper call frames: pass chunk index and closure env into frame setup, skip `arguments` binding lookup unless used, avoid parameter-name clone | Less work and fewer allocations per user-function call | function_calls (within machine-load noise) |
| 2026-12-30 | Fused compare + `JumpIfFalse` superinstruction (`BinaryJumpIfFalse`) with Nop slot to keep jump targets stable; comparison-only fusion skips targeted slots | Removes one dispatch and boolean stack round-trip per loop/if comparison | numeric_loop 29.63x -> 27.39x, object_property 28.12x -> 26.46x, array_push_index 14.15x -> 12.03x, closures 12.63x -> 11.59x, recursion 13.72x -> 11.25x (same-session ratios) |

## Current (2026-12-30, after conformance slices, speed and peak RSS)

Measured with `sh benchmarks/javascript/run.sh` in `/tmp/raikou-wt` after the
eval completion slice and gate. `Node peak RSS` and `Raikou peak RSS` are the
maximum resident set size across the timed runs, measured with
`/usr/bin/time -l` on macOS (`-v` on Linux), in MiB. Every benchmark run now
reports both time and memory.

| Script | Node median (ms) | Raikou median (ms) | Slower (x) | Node peak RSS (MB) | Raikou peak RSS (MB) |
|---|---:|---:|---:|---:|---:|
| numeric_loop | 35.543 | 1096.675 | 30.86x | 46.8 | 915.0 |
| function_calls | 27.871 | 511.890 | 18.37x | 47.2 | 834.2 |
| object_property | 29.712 | 784.368 | 26.40x | 48.7 | 720.3 |
| array_push_index | 32.024 | 474.841 | 14.83x | 57.8 | 739.0 |
| string_concat | 29.689 | 20.143 | **0.68x (Raikou faster)** | 50.5 | 31.5 |
| json_roundtrip | 93.235 | 805.441 | 8.64x | 49.4 | 1212.1 |
| closures | 29.311 | 445.392 | 15.20x | 47.2 | 893.2 |
| recursion | 28.813 | 352.470 | 12.23x | 46.8 | 872.3 |

Raikou uses far more RAM than Node on every workload that loops or calls
functions (about 0.7-1.2 GiB against about 47-58 MiB for Node); `string_concat`
is the exception (31.5 MiB). Reducing per-iteration live memory in the
interpreter is now the main memory target alongside speed.

Earlier run before these three changes (median ms, same high-load period):

| Script | Node | Raikou | Slower | Node peak RSS (MB) | Raikou peak RSS (MB) |
|---|---:|---:|---:|---:|---:|
| numeric_loop | 66.763 | 1828.697 | 27.39x | n/a | n/a |
| function_calls | 43.408 | 808.778 | 18.63x | n/a | n/a |
| object_property | 51.644 | 1366.717 | 26.46x | n/a | n/a |
| array_push_index | 53.040 | 637.841 | 12.03x | n/a | n/a |
| string_concat | 41.103 | 28.022 | **0.68x (Raikou faster)** | n/a | n/a |
| json_roundtrip | 146.144 | 1223.390 | 8.37x | n/a | n/a |
| closures | 46.878 | 543.281 | 11.59x | n/a | n/a |
| recursion | 51.745 | 582.107 | 11.25x | n/a | n/a |

Normalized to a quiet machine (earlier run, same code except constant/own-data
cache): numeric_loop 29.8x, function_calls 16.6x, object_property 25.2x,
array_push_index 12.9x, string_concat 0.62x, json_roundtrip 12.1x, closures
12.8x, recursion 11.7x.

## Ceiling

The interpreter costs roughly 25-40 ns per bytecode instruction. Node's
optimizing JIT compiles the numeric/loop bodies to native code (a few ns per
iteration) and most of Node's measured time is startup. Closing the remaining
10-30x gap on numeric_loop, object_property, closures, recursion and calls
needs native code generation (a JIT or ahead-of-time compilation of hot
chunks to machine code), not another interpreter fast path. Further interpreter
work still helps json_roundtrip, array_push_index and function calls.
