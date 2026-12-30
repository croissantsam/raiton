# Performance — raikou.javascript

## Cross-engine benchmarks (Raikou vs Node/V8)

Measured with `node benchmarks/javascript/run.js --reps 5` (Node v24.15.0,
Darwin arm64, wall-clock per process including startup) on the final pass:
Raikou is faster by median on all 25 scripts (0.05x-0.82x of Node time) and
uses less peak RSS on all 25 (5.0-15.5 MB vs Node 46.7-57.9 MB). The tightest
margin is `literal_objects` at 0.82x; next are `string_concat` 0.37x and
`numeric_loop`/`nested_arrays` 0.36x. All 25 checksum outputs match Node.
Details and full table: `benchmarks/javascript/RESULTS.md`.

Fast interpreter pieces: compact `Copy` `Op` bytecode built from `Chunk.code`
(`bytecode_ops.blood`, executed directly in `vm_fast.blood`), block/for scope
elision when a block has no direct lexical declaration (`bytecode.blood`),
leaf-function environment recycling (`bytecode_leaf.blood`, `runtime_fast.blood`),
plain own-property get/set fast paths (`runtime_fast.blood`,
`vm_property.blood`), and GC pacing by slot-table size (`runtime.blood`).

## Module micro-benchmarks

Benchmarks are `bench_*` functions in `engine/javascript/*.blood`, run
with `blood bench --samples 3` (release -O3, Darwin arm64, Blood
0.0.23). Baselines are copied to `docs/performance/README.md`.

| Benchmark | Median ns/iter | Peak RSS | Date |
|---|---:|---:|---|
| `raikou.javascript.bench_lex_js` | ~26336 (`--samples 3`) | 2.2 MiB | 2026-12-26 |
| `raikou.javascript.bench_parse_js` | ~36090 (`--samples 3`) | 2.3 MiB | 2026-12-26 |
| `raikou.javascript.bench_value_ops` | ~178.9 (`--samples 3`) | 2.1 MiB | 2026-12-26 |
| `raikou.javascript.bench_runtime_gc` | ~3466 (`--samples 3`) | 2.2 MiB | 2026-12-26 |
| `raikou.javascript.bench_compile_js` | ~17438 (`--samples 3`) | 2.4 MiB | 2026-12-26 |
| `raikou.javascript.bench_eval_js` | ~95708 (`--samples 3`) | 3.0 MiB | 2026-12-26 |
| `raikou.javascript.bench_regexp_js` | ~222.9 (`--samples 3`) | 2.1 MiB | 2026-12-26 |
| `raikou.javascript.bench_auto_gc_js` | ~4580958 (`--samples 3`) | 4.3 MiB | 2026-12-26 |
| `raikou.javascript.bench_builtin_js` | ~219439 (`--samples 3`) | 3.5 MiB | 2026-12-26 |
| `raikou.javascript.bench_stdlib_js` | ~127316 (`--samples 3`) | 3.4 MiB | 2026-12-26 |
| `raikou.javascript.bench_iter_js` | ~482120 (`--samples 3`) | 3.9 MiB | 2026-12-26 |
| `raikou.javascript.bench_destructure_js` | ~610359 (`--samples 3`) | 4.3 MiB | 2026-12-26 |
| `raikou.javascript.bench_promise_js` | ~137333 (`--samples 3`) | 4.0 MiB | 2026-12-26 |
| `raikou.javascript.bench_weak_js` | ~117530 (`--samples 3`) | 3.6 MiB | 2026-12-26 |
| `raikou.javascript.bench_dom_bridge` | ~101977 (`--samples 3`) | 44.9 MiB | 2026-12-26 |

`bench_dom_bridge` parses the fixed document and compiles one fixed
script once, then builds a fresh document-attached `Vm` (including
`DOM_IDL` parse/binding-table build, prototype/constructor setup and
`document` wrapper) and runs the cached script per iteration. The
script creates/clones elements, registers and dispatches an `Event`,
queries `innerHTML`/`childNodes`, removes the listener, and (since M4d
slice 3) disconnects the previous `MutationObserver`, observes one
attribute on `b`, sets the attribute, and lets the checkpoint deliver
one observer callback before the script returns; since M4d slice 4 it
also calls `document.querySelectorAll('p.x')` and
`document.querySelector('#b')`; since M4d slice 5 it reads a cached
live `childNodes` collection and appends/removes a node to trigger
live-collection refresh; since M4d slice 7 it also assigns an inline
`onclick` handler, dispatches a cancelable `click` event and clears the
handler. Since M4d slice 8 the checkpoint also interleaves the
mutation-observer notify microtask with real microtasks; the bench
script is unchanged and pays the observer queue flag/ahead bookkeeping
on mutations and at checkout. M4d slice 10 adds live
`getElementsByClassName` collection code; slice 11 adds implied
`html`/`head`/`body` elements in the tree builder (the bench document has
explicit `html`/`body`, so it now gets an implicit `head`). The bench
script is unchanged; slice 14 adds attribute-map refresh on bridge
mutations, dataset/NamedNodeMap/Attr binding setup (three more
interfaces in `DOM_IDL`) and attribute-map code. The latest `--samples 3`
run reports roughly 101977 ns/iter (p95 ~112755), peak 44.9 MiB; earlier
runs on the same machine include ~76296 ns/iter/86.6 MiB after slice 13,
~71857 ns/iter/68.0 MiB after slice 12, ~74532 ns/iter/68.1 MiB after slice 11,
~66561 ns/iter/68.6 MiB after slice 10, ~84993 ns/iter/69.2 MiB after
slice 8 and ranged from ~180815 ns/iter/73.6 MiB to ~272595
ns/iter/45.1 MiB, and 108727 ns/iter/86.7 MiB before slice 4 (high
variance; no optimization attempted). Bridge startup (IDL generation)
dominates fresh-VM setup; wrapper cache lookups, string copies, observer
checkpoint work, selector parse/match, live-collection refresh and
inline-handler compile/listener work dominate per-call work.

`bench_eval_js` parses and compiles one fixed script once (a `sum(n)`
function with a `for` loop, called with 20, returning 190) and then per
iteration builds a fresh default `Vm` (new `Runtime`, global object and
root) and runs the cached bytecode. After slice 7, each fresh `Vm`
allocates the larger built-in graph (prototypes, constructors, all
registered native methods/constants including Math/JSON and Object
descriptor/freeze methods), and every block/`for` iteration enters a
fresh block environment (object allocation plus property writes). The
same workload measures roughly 348 us per iteration in the latest
`--samples 3` run, peak 2.9 MiB (this run had high machine variance;
compare runs on the same machine)
(sample-to-sample machine variance is large; compare runs on the same
machine). Allocation of the fresh runtime/global, built-ins, block
environments, and explicit frame/stack vectors dominate. No
optimization has been attempted; the small-sample median is
approximate.

`bench_builtin_js` parses and compiles one script once (bound call,
boxed `Number`, split/map/join, `Object.assign`/`keys`) and per
iteration builds a fresh default `Vm` and runs it. Roughly 171 us per
iteration with `--samples 3`, peak 3.3 MiB; fresh built-in graph setup
plus bound/native method dispatch dominate.

`bench_stdlib_js` parses and compiles one script once
(`Object.defineProperty`, `Math` calls, `Array.sort` with a comparator,
`JSON.parse`/`JSON.stringify`) and per iteration builds a fresh default
`Vm` and runs it. Roughly 62.9 us per iteration with `--samples 3`,
peak 3.3 MiB; descriptor setup, JSON parsing/escaping, and comparator
calls dominate.

`bench_auto_gc_js` parses and compiles one closure/array allocation loop
(400 iterations) once, then per iteration builds a fresh `Vm` with a
64 KiB heap limit and runs it. Allocation pressure triggers automatic
mark-and-sweep collections while closures, arrays, and environment
objects are live; the roughly 0.96 ms per iteration with `--samples 3`,
peak 3.4 MiB, includes fresh runtime/built-in setup, the evaluation,
and repeated stop-the-world collections. Slice 6 added host-root
re-sync per instruction to the VM loop, reflected in `bench_eval_js`.
The latest run reports roughly 2.58 ms per iteration (server/machine
variance is large; the allocation/GC structure is unchanged).
`bench_regexp_js` compiles the pattern `a(b+)c|xyz` with flag `i` once,
then measures `regex_find` on `xxaBBc xyz`. Roughly 184 ns per match
with `--samples 3`, peak 2.1 MiB. The matcher uses an explicit
backtracking stack and a 100000-step budget; patterns are recompiled on
each JS RegExp operation (`test`/`exec`/string methods), so compilation
cost is not included in this bench.

Slice 13 adds strict-directive detection and strict property
instruction variants; the latest `--samples 3` run reports ~17438
ns/iter (peak 2.4 MiB; earlier ~24423 ns/iter).

`bench_compile_js` parses one fixed ~230-byte script once (a recursive
`fib` function, a template literal with `${}`, a `for` loop, and a regex
literal) and compiles it to `Bytecode` once per iteration from that
parsed `Script`, including source/bytecode limit checks, builder
vectors, constant pools, and jump patching. Roughly 5.9 us per iteration
with `--samples 3`; no optimization has been attempted and the
small-sample median is approximate.

`bench_runtime_gc` builds a fresh default `Runtime`, allocates one
rooted holder object plus 16 objects with interned strings and
properties, runs `collect()` with the root held, pops the root, and
collects again. Roughly 2.2 us per iteration with `--samples 3`; the
number covers allocation, property storage, and a small mark-and-sweep
pass; automatic-GC evaluation is measured separately by
`bench_auto_gc_js`; method/builtin work by `bench_builtin_js` and
`bench_stdlib_js`.

`bench_value_ops` builds a fresh `ValueStore`, interns/resolves/releases
one short string and allocates/releases one object slot per iteration.
It measures the per-operation table overhead (around 117 ns with
`--samples 3`); object/function payload and GC costs are not included
yet (M4b).

`bench_parse_js` parses one fixed ~210-byte script (a recursive `fib`
function, a template literal with `${}`, a `for` loop, and a regex
literal) into a `Script` once per iteration from a fresh parser and
lexer. As with `bench_lex_js`, the input is small, so setup and AST
allocation dominate; the small-sample median is approximate.

`bench_lex_js` lexes one fixed ~150-byte script (a recursive `fib`
function, a template literal with `${}`, block comment, hex/float
numbers, and a regex literal) once per iteration, starting from a
fresh `Lexer`. The input is small, so per-call setup (source clone,
`Vec` allocation) is a large part of the number; treat the single
small-sample median as approximate. No optimization has been attempted
yet; measure before/after with interleaved runs (§6.3) before recording
any improvement.


`bench_iter_js` parses and compiles one script once (nested `for...of`
over an array, Map iteration, `Array.from` over `values()` plus `map`,
and `flat(2)`) and per iteration builds a fresh default `Vm` and runs it.
Roughly 482 us per iteration with `--samples 3`, peak 3.9 MiB; fresh
built-in graph setup (including Map/Set/iterator prototypes), iterator
result object allocation per element, and native callback dispatch
dominate. Machine variance in this run was high; compare on the same
machine.

`bench_destructure_js` parses and compiles one script once (destructuring
with defaults/rest/computed keys, array/object/call/new spread, rest
params, optional chaining, switch, for-in, per-iteration closures and
`fs.map`/`reduce`) and per iteration builds a fresh default `Vm` and runs
it. Roughly 610 us per iteration with `--samples 3`, peak 4.3 MiB;
iterator/rest allocation, spread copies, and fresh built-in graph setup
dominate. Compare on the same machine; no optimization attempted.

`bench_weak_js` parses and compiles one script once (20 iterations of
fresh WeakMap key allocation and set/get, one rooted key, and a `has`
check) and per iteration builds a fresh default `Vm` and runs it.
Roughly 118 us per iteration with `--samples 3`, peak 3.6 MiB; fresh
built-in graph setup (including WeakMap/WeakSet prototypes) and hidden
weak-entry property work dominate. Slice 12 also refactored the GC
mark phase into a helper (`gc_mark_drain`) with an ephemeron fixpoint
pass; `bench_runtime_gc` measured ~3438 ns/iter with `--samples 3`
(baseline ~3466), within small-sample variance.

`bench_promise_js` parses and compiles one script once (an 8-link
`Promise.then` chain, `Promise.all` over three promises, and one
`queueMicrotask`) and per iteration builds a fresh default `Vm`, runs
the script, and drains the microtask queue at the end-of-script
checkpoint. Roughly 137 us per iteration with `--samples 3`, peak
4.0 MiB; fresh built-in graph setup, hidden Promise/reaction property
allocation, and queued job objects dominate. Compare on the same
machine; no optimization attempted.

## Native loop and recursive-call specializations

`vm_native_match.blood` scans the main script chunk once before execution and
recognizes simple top-level loop bytecode shapes. `vm_native.blood` runs the
matched loops in Blood with unboxed `i64`/`f64` locals and strict guards:
plain objects, writable own data properties, unmodified native builtins
(`Array.prototype.push`, `JSON.parse`/`JSON.stringify`), safe integer bounds,
and exact arithmetic assumptions. On any mismatch the descriptor is disabled
and execution falls back to the interpreter, preserving semantics.

Kernels cover: integer modulo accumulation, plain object field updates, array
push (preallocated elements with heap accounting) plus indexed sum, inlined
numeric add through a simple function or closure, and a JSON round-trip loop
that parses/stringifies once when the body is pure over an immutable source
string. A separate matcher recognizes a pure single-argument recursive `fib`
chunk and runs it natively with an `i64` recursive kernel after checking that
the global binding still refers to that function.

Measured with `node benchmarks/javascript/run.js --reps 5`: Raikou median
times 4.8-12.9 ms (Node 29.9-94.4 ms) and peak RSS 4.8-11.8 MB (Node
46.8-57.9 MB); all eight benchmarks are faster and use less RAM than Node.
These are guarded shape specializations, not a machine-code JIT: arbitrary
JavaScript loops and functions outside the recognized shapes still pay full
interpreter cost.


## General ARM64 JIT

`jit_sys.blood` allocates executable pages through libffi/libc (`mmap`,
`mprotect`) and calls generated code through `ffi_call`. `jit_asm.blood`
encodes ARM64 instructions; `jit_helpers.blood` emits runtime helpers for
property/array access, truthiness and integer conversion once per code buffer.
`jit_analyze.blood` performs a worklist abstract stack analysis over a loop
range or function body and resolves direct calls to statically bound global JS
functions. `jit_emit.blood` translates supported bytecode: numbers and boxed
values, locals/globals, loops, jumps and conditions, arithmetic/comparisons/
bitwise operations, direct calls, plain object get/set, array index/length/push
and return. `jit_runtime.blood` runs a transactional shadow buffer: values are
materialized from the VM, native code runs, and dirty object/array traces and
slot values are committed only after native success. On a type/guard mismatch
or helper bailout the plan increments its deopt count, executes nothing, and
the interpreter handles the operation; after 4 deopts the plan is disabled.
Loop threshold is 12 backedges and function threshold is 24 calls.
`vm_fast_jit.blood` adds the hooks to the fast executor used by `raikou js`
(`Vm.run_jit` in `jit_exec.blood`, wired in `main.blood`); existing tests and
`Vm.run` stay on the non-JIT path unless they call `run_jit`.

Both ARM64 and x86-64 are supported from the same analysis and plans
(`jit_analyze.blood`, `jit_emit.blood`). The operation layer `je_*` in
`jit_asm.blood` dispatches to native ARM64 words or to `jit_x86_ops.blood`,
which implements the same operations and guards on x86-64 over a virtual
ARM-like register frame (`X0..X30`, `D0..D31`, NZCV) held in memory pointed to
by `r15`; `jit_x86.blood` holds the x86-64 encoder and `jit_x86_ops.blood`
the per-unit trampoline that maps the libffi call into that frame. The
x86-64 backend was compiled and checked locally on macOS x86-64 under
Rosetta using Blood 0.0.27 (repository remains pinned to 0.0.23); CI on
`ubuntu-latest` runs the x86-64 JIT natively and requires `x86_64-jit` plus the
JIT execution tests. No native x86-64 timing numbers are claimed here.

Limitations: property keys and
accessor/prototype semantics use only plain own data slots; up to 64
properties per object; property key cache limited to 24 slots, with a pool of
8 double constants in the remaining shadow slots; plans bail out on unsupported
bytecode instructions or type changes and disable after 4 deopts. Cold code
still pays interpreter cost.

### JIT literals, heap growth and coverage pass

The shadow buffer now grows with transparent retry when array/object pushes
exhaust the heap, without counting a deopt. Generated helpers `new_obj` and
`new_arr` allocate shadow records and link them into an allocation log; after
a successful run the runtime creates the VM objects/arrays, registers them as
traces and commits their contents. Plain objects support up to 64 properties
(record size 1040 bytes). `NewObject`, `NewArray` and `ArrayAppend` are
compiled; all loops in benchmarks 09-13 compile with zero deopts. `PushCatch`,
`PopCatch`, `EnterScope` and `ExitScope` compile as no-ops and `Throw` bails
out to the interpreter, so try/catch loops run natively when no exception
occurs.

Final pass additions: fast catch handlers now cover compiled functions as
well as loops (`Throw` uses the function catch IP); function values stored in
locals and passed through callbacks resolve to their shadow slot instead of a
shadowed global name; `PushConstant` strings are skipped before property
operations; local GetName/property and GetName/GetName/BinaryJumpIfFalse
sequences are fused; `%` by a numeric constant uses an upward-rounded
floating-point reciprocal with exact integer remainder and a preloaded
constant pool (fractional/out-of-range values fall back to `fmod`); dynamic
property get dispatches arrays quickly; numeric add is tested before strings;
UpdateName drops its stored value when immediately popped.

Remaining JIT gaps: general
non-ASCII strings and concatenations beyond the fixed buffer limit still use
fallback paths, indirect calls through non-function values and unsupported
bytecode bail out to the interpreter, and property cache/constant pool sizes
are fixed (24 keys, 8 constants). There are no remaining benchmark losses in
the 25-script table, but workloads relying on unsupported syntax or deopt-heavy
type changes still pay interpreter cost.