# Raiton JavaScript benchmark history

Measured with `sh benchmarks/javascript/run.sh` (Node v24.15.0, same machine,
median of repeated runs; times include engine startup). Machine load varied
while other work ran in the repository, so compare ratios within one run and
re-measure before drawing conclusions from absolute milliseconds.

## Baseline (before optimizations, 2026-12-30, median ms)

| Script | Node | Raiton | Slower |
|---|---:|---:|---:|
| numeric_loop | ~30 | 1070.9 | ~36x |
| function_calls | ~28 | 930.3 | ~33x |
| object_property | ~29 | 949.2 | ~33x |
| array_push_index | ~28 | 456.2 | ~16x |
| string_concat | ~29 | 829.7 | ~29x |
| json_roundtrip | ~90 | 934.7 | ~10x |
| closures | ~29 | 770.8 | ~27x |
| recursion | ~29 | 971.5 | ~34x |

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

## Current (2026-12-30, median ms, high machine load)

Last run after JSON, call-frame and compare-jump fusion changes (load average
12-16 from other work on the machine):

| Script | Node | Raiton | Slower |
|---|---:|---:|---:|
| numeric_loop | 66.763 | 1828.697 | 27.39x |
| function_calls | 43.408 | 808.778 | 18.63x |
| object_property | 51.644 | 1366.717 | 26.46x |
| array_push_index | 53.040 | 637.841 | 12.03x |
| string_concat | 41.103 | 28.022 | **0.68x (Raiton faster)** |
| json_roundtrip | 146.144 | 1223.390 | 8.37x |
| closures | 46.878 | 543.281 | 11.59x |
| recursion | 51.745 | 582.107 | 11.25x |

Earlier run before these three changes (median ms, same high-load period):

| Script | Node | Raiton | Slower |
|---|---:|---:|---:|
| numeric_loop | 61.004 | 2048.218 | 33.58x |
| function_calls | 42.999 | 706.443 | 16.43x |
| object_property | 53.370 | 1501.804 | 28.14x |
| array_push_index | 51.628 | 708.882 | 13.73x |
| string_concat | 51.827 | 33.475 | **0.65x (Raiton faster)** |
| json_roundtrip | 144.548 | 1379.622 | 9.54x |
| closures | 49.751 | 657.723 | 13.22x |
| recursion | 44.655 | 560.445 | 12.55x |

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
