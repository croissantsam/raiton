# Implementation Plan

Milestones per instruction §19. A milestone advances only when its
exit criteria pass independently — never on code completion alone.

## M0 — Foundation — largely done

- [x] Blood toolchain pinned (`0.0.23` in `package.blood`)
- [x] Build infrastructure (`blood check/test/lint/bench/build`)
- [x] CI workflow (`.github/workflows/ci.yml`) + `scripts/ci.sh`
- [x] Benchmark runner: `blood bench` baselines recorded in `docs/performance/`
- [x] Memory infrastructure: region arena + interner (`engine/memory`, `engine/core`)
- [x] Module contracts for implemented modules; stubs for the rest
- [x] Agent orchestration docs (`AGENTS.md`, `docs/agents/`)
- [~] WPT runner: URL generated-test harness (`tools/wpt/`) with baseline
      tracking. Full runner (manifest, testharness.js, reftests, server)
      remains — see `docs/contracts/` plans in `KNOWN_LIMITATIONS.md`.

## M1 — Parsing — in progress

- [x] URL: absolute-URL WHATWG parser/serializer
- [x] URL: relative resolution against a base (`resolve`; 860/864 WPT-generated cases pass)
- [x] URL: IDNA/punycode for non-ASCII domains (UTS46 subset; generated WPT set now 864/864)
- [x] HTML tokenizer (documented subset: no script-data-escaped states,
      no PLAINTEXT/CDATA, partial named character references)
- [x] HTML tree builder subset (in `engine/dom`; no adoption agency)
- [x] CSS tokenizer/parser (Syntax Level 3 subset; WPT browser suite NOTRUN)

## M2 — DOM — largely done

Document/Node/Element arena, attributes, queries, mutations
(append/remove/set-attribute/set-text-data), textContent,
serializer, events (capture/target/bubble dispatch), and
MutationObserver (records + transient observers + explicit
delivery) implemented. Range in `engine/dom/range.blood` (boundary
points, compare, clone, text, and mutations deleteContents/
extractContents/cloneContents/insertNode/surroundContents),
NodeList (snapshot in `engine/dom/nodelist.blood`), DocumentFragment
nodes, `Document.insert_before`, and `Document.clone_node` implemented.
Live-range adjustment on tree mutations remains open (see
KNOWN_LIMITATIONS.md).

## M4 — JavaScript runtime — ADR accepted, M4a complete, M4b in progress

- [x] ADR-0004 (`docs/decisions/ADR-0004-javascript-runtime.md`):
      own GC heap isolated from native arenas, bytecode stack VM,
      event loop owned by `javascript`, WebIDL/DOM host boundary,
      staging M4a–M4d.
- [x] `engine/javascript/CONTRACT.md` filled (responsibility, staged
      surface, host boundary, error model, ownership/lifetimes,
      limits, invariants, Test262/WPT test requirements).
- [x] M4a front end + values: lexer (`error.blood`, `lexer.blood`),
      parser + Automatic Semicolon Insertion + AST/`Script`
      (`parser.blood`, `ast.blood`), and value model (`value.blood`:
      `Copy` `Value`, generation-checked `Handle`, `ValueStore` string/
      object/function tables) with inline tests, fuzz tests, and
      benches (`bench_lex_js`, `bench_parse_js`, `bench_value_ops`).
      ECMA-262 17th ed (ES2026) pinned and Test262 lexical/parser files
      identified in `CONTRACT.md` (NOTRUN).
- [~] M4b VM + GC: slice 1 landed (`runtime.blood`: `Runtime`,
      `RuntimeConfig`, GC heap with interned strings/objects/arrays/
      function records, property/prototype APIs, explicit root stack,
      mark-and-sweep `collect()`, `GcStats`, inline tests, runtime fuzz
      test, `bench_runtime_gc`). Slice 2 step 1 landed (`bytecode.blood`:
      stack-machine instruction set, constants/chunks/`Bytecode`, AST
      compiler for core expressions/statements/functions with source and
      bytecode limits, inline tests, compiler fuzz test,
      `bench_compile_js`; parser rejects template invalid escapes).
      Slice 2 step 2 landed (`vm.blood`: stack VM with explicit frames
      bounded by `max_stack_depth`, lexical environments/closures,
      operators/coercions, `new`/`this`/arrow `this`, `in`/`instanceof`,
      runtime `ReferenceError`/`TypeError`/`ResourceLimit`, inline
      tests, VM fuzz test, `bench_eval_js`; function records store
      code/closure metadata and GC traces them; `evaluate`/
      `evaluate_with_config`). Slice 3 landed (`PushCatch`/`PopCatch`/
      `Throw`/`EnterScope`/`ExitScope` bytecode; `try`/`catch`/`finally`/
      `throw`, uncaught `JsError.Thrown`, block/catch/for lexical
      environments, basic `var`/function hoisting, inline finalizers on
      return/break/continue; inline tests, fuzz corpus growth). Pending
      M4b slice 4 landed (built-in prototype graph, native function
      dispatch, `Object`/`Function`/`Array`/`String`/`Number`/
      `Boolean`/`Error` constructors and core methods, synchronous
      callback calls, catchable runtime `Error` objects; inline tests,
      fuzz corpus growth). M4b slice 5 landed (`regexp.blood` byte-
      oriented pattern compiler/matcher, RegExp constructor/literals and
      test/exec/toString, String match/search/replace/split with RegExp,
      catchable SyntaxError for invalid patterns/flags, `bench_regexp_js`,
      inline/fuzz tests). M4b slice 6 landed (automatic GC on heap
      pressure with retry, VM host roots for stack/frames/handlers/envs/
      built-ins and temporary roots for instruction allocations,
      closures/exceptions/RegExp GC tests under a 64 KiB heap,
      `bench_auto_gc_js`). M4b slice 7 landed (boxed `String`/`Number`/
      `Boolean` objects with GC-traced values, `Function(...)`/`new
      Function(...)` dynamic compilation, `Function.prototype.bind`
      with GC-traced target/this/args and call/new/instanceof support,
      remaining Object/Array/String/Number/Boolean methods/statics,
      `bench_builtin_js`, inline/fuzz tests). M4b slice 8 landed
      (`Math` constants/methods with deterministic `Math.random`,
      `JSON.parse`/`JSON.stringify` with replacers/indentation/cycles,
      property descriptors and accessors with GC-traced getter/setter
      edges, descriptor-aware `Object.create`, `Object.freeze`/`seal`/
      `preventExtensions`/`isFrozen`/`isSealed`/`isExtensible`,
      enumerable-only `Object.keys`/`values`/`entries`/`assign`, stable
      in-place `Array.prototype.sort`, `bench_stdlib_js`, inline/fuzz
      tests). M4b slice 9 landed (iterator protocol and `for...of` lowering
      via `GetIterator`/`IteratorNext`, minimal `Symbol.iterator` marker
      string, Array `keys`/`values`/`entries`/`fill`/`copyWithin`/`flat`/
      `flatMap`/`findLast`/`findLastIndex`, Array/String/Map/Set iterators,
      Map/Set constructors/prototypes with SameValueZero keys and GC-traced
      storage, generic `Array.from`, `bench_iter_js`, inline/fuzz tests).
      Pending M4b remainder: remaining standard-library objects/methods
      listed in `KNOWN_LIMITATIONS.md`, advanced regex features,
      per-iteration loop bindings/TDZ, Test262 language subset.
- [x] M4c event loop + Promises + microtask hook landed (FIFO microtask/task queues, deterministic virtual-clock timers, Promise constructor/then/catch/finally/resolve/reject/all/race, queueMicrotask, setTimeout/clearTimeout/setInterval/clearInterval, explicit `Vm.run_microtask_checkpoint` hook + end-of-script drain, MutationObserver delivery integration test, `bench_promise_js`);
- [ ] M4d WebIDL + DOM bindings + WPT testharness runner: slice 1 landed
      (WebIDL tokenizer/parser/model, binding table with partials/mixins/
      includes/dictionary inheritance/duplicate/cycle validation, host-kind
      type mapping, limits, unit/fuzz tests, `bench_webidl_parse`);
      remaining: DOM↔JS host bridge using the binding table, then WPT
      `testharness.js`/`idlharness` runner.

## M5–M9 — not started

Networking/fetch (M5), modern CSS/compositor/images/SVG (M6),
browser APIs (M7), WebGL/WebGPU (M8), global optimization (M9).
Each module directory carries its contract and entry criteria.

## M3 — Static Rendering — in progress

- [x] Selectors parser/matcher + specificity (subset; see contract)
- [x] Cascade + computed styles (style engine subset incl. var()
      substitution; no shorthand expansion)
- [x] Block/inline layout (subset: normal flow, margin collapsing,
      stub text metrics) — text shaping, floats, positioning, and
      flex/grid remain
- [x] Display lists + damage tracking + SVG raster stub (paint subset)
- [ ] Real rasterization, images, clipping stacks, stacking contexts

## Next concrete steps

1. Full WPT runner (§7.3) to execute browser testharness suites
   (css-syntax, selectors, dom, html suites currently NOTRUN).
2. Live-range adjustment on tree mutations (needs Document-side
   range registry; M2 remainder, design decision).
3. ~~Fuzz corpus growth under `tests/fuzz/` with `blood test --fuzz`.~~
   Done: adversarial URL/HTML/CSS/JS-lexer/JS-parser corpora,
   value-store and runtime/GC operation fuzz, JS compiler corpus/prefix
   fuzz, JS VM corpus/prefix fuzz, and seeded DOM mutation/Range tape
   fuzz (262 tests). Extend as parsers arrive (network M5, image M6).
4. JavaScript runtime (M4) — M4a complete; M4b slice 1 landed (Runtime,
   GC heap, properties/prototypes/arrays); slice 2 landed (bytecode,
   compiler, stack VM/evaluation); slice 3 landed (exceptions, lexical
   scoping, hoisting); slice 4 landed (core built-in prototypes,
   constructors, methods, catchable runtime Error objects); slice 5
   landed (RegExp engine, RegExp values/constructor/methods, string
   regex methods, SyntaxError); slice 6 landed (automatic GC and VM GC
   roots); slice 7 landed (boxed primitives, Function constructor/bind,
   remaining core methods); slice 8 landed (Math, JSON, property
   descriptors/freeze/seal, Array sort); slice 9 landed (iterators and
   `for...of`, Array iterator helpers, Map/Set); slice 10 landed
   (destructuring/spread/rest, switch, labels, for-in, delete, optional
   chaining, per-iteration let, iterator close); slice 11 landed (sparse
   array holes for delete/in/keys, mid-pattern iterator close,
   per-iteration destructuring in classic for, partial UTC Date). Next:
   M4b remainder (remaining standard-library objects/methods, first-class
   Symbol/Proxy/Reflect, Date setters/locale, advanced regex features,
   Test262 language subset). M4c landed (event loop, Promises,
   queueMicrotask, virtual-clock timers, microtask checkpoint hook and
   MutationObserver delivery integration test). M4d slice 1 landed
   (WebIDL parser + binding table + host-kind mapping, fuzz/bench). Next:
   DOM↔JS host bridge and full WPT testharness runner, then M4b remainder.
