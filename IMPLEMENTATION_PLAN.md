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
- [~] WPT runner: URL generated-test harness, reftest runner (phase 1),
      and testharness.js/idlharness.js subset runner (`tools/wpt/`) with
      JSON reports and baseline tracking. Full upstream browser-suite
      compatibility (browser harness features, iframes/modules, HTTPS,
      print/screenshot) remains — see `KNOWN_LIMITATIONS.md`.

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
      M4b slice 12 landed (WeakMap/WeakSet with ephemeron weak-key GC,
      `Promise.any`/`Promise.allSettled` and `AggregateError`, Math
      helpers (`hypot`/`imul`/`clz32`/`fround`/`cbrt`/`expm1`/`log1p`/
      hyperbolic/inverse-hyperbolic), Date setters with component
      normalization; inline/runtime/fuzz tests, `bench_weak_js`).
      Pending M4b remainder: remaining standard-library objects/methods
      listed in `KNOWN_LIMITATIONS.md`, advanced regex features, TDZ/
      redeclaration checks, Test262 language subset.
- [x] M4c event loop + Promises + microtask hook landed (FIFO microtask/task queues, deterministic virtual-clock timers, Promise constructor/then/catch/finally/resolve/reject/all/race, queueMicrotask, setTimeout/clearTimeout/setInterval/clearInterval, explicit `Vm.run_microtask_checkpoint` hook + end-of-script drain, MutationObserver delivery integration test, `bench_promise_js`);
- [ ] M4d WebIDL + DOM bindings + WPT testharness runner: slice 1 landed
      (WebIDL tokenizer/parser/model, binding table with partials/mixins/
      includes/dictionary inheritance/duplicate/cycle validation, host-kind
      type mapping, limits, unit/fuzz tests, `bench_webidl_parse`);
      slice 2 landed (DOM↔JavaScript host bridge in
      `engine/javascript/dom_bridge.blood`: IDL-driven interface
      prototypes/constructors/constants/member dispatch from
      `webidl.DOM_IDL`, `Document` attachment to `Vm`, node wrappers with
      identity cache, Node/Element/Document/CharacterData queries and
      mutations, EventTarget/Event dispatch, innerHTML copy, DOMException
      mapping, `bench_dom_bridge`, tests/fuzz); slice 3 landed
      (MutationObserver/MutationRecord JS binding via
      `dom_bridge_mutations.blood`, automatic delivery at VM microtask
      checkpoints, DOM `take_pending_observer` + record accessors,
      tests/fuzz/bench updates); slice 4 landed (querySelector/
      querySelectorAll on Document/Element/DocumentFragment using
      `raiton.selectors` scoped queries, `query.blood` split from
      match, tests/fuzz/bench); M4d slice 5 landed (live collections);
      M4d slice 6 landed (local WPT `testharness.js`/`idlharness.js`
      subset runner in `tools/wpt/run_testharness.py` + harness shims +
      `raiton js` CLI; 13 local fixture tests pass, JSON reports and
      baseline); M4d slice 7 landed (inline `on*` event handler
      attributes on Element/Document: content attribute compilation,
      IDL properties, cancel on `return false`, dispatch integration
      in `dom_bridge_inline.blood`, tests/fuzz/bench); M4d slice 8
      landed (spec interleaved MutationObserver microtask ordering:
      observe/mutations queue one notify microtask, `notify mutation
      observers` snapshots pending observers in creation order, runs
      between Promise/queueMicrotask jobs, callback mutations queue a
      later microtask; `dom_bridge_mutation_queue.blood`, tests/fuzz/
      bench); M4d slice 9 landed (upstream WPT testharness support:
      `.window.js`/`.any.js` wrapping with META global/script handling,
      harness `setup(fn)` and forwarded `step_func`/`step_func_done`
      arguments, upstream `dom/collections` baseline with CI job
      `wpt-testharness`: 12 PASS, 43 FAIL, 1 ERROR, 1 NOTRUN, floor 12);
      remaining: more upstream WPT suites and bridge gaps they expose.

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

1. Extend the WPT runner (§7.3) beyond the local testharness/idlharness
   subset to more upstream browser testharness suites: `dom/collections`
   now has a baseline (12 PASS, floor 12); css-syntax, selectors, other
   dom and html suites are still NOTRUN, and the collection failures need
   bridge work (named/indexed own properties, missing collection APIs).
2. Live-range adjustment on tree mutations (needs Document-side
   range registry; M2 remainder, design decision).
3. ~~Fuzz corpus growth under `tests/fuzz/` with `blood test --fuzz`.~~
   Done: adversarial URL/HTML/CSS/JS-lexer/JS-parser corpora,
   value-store and runtime/GC operation fuzz, JS compiler corpus/prefix
   fuzz, JS VM corpus/prefix fuzz, DOM bridge adversarial corpus, and
   seeded DOM mutation/Range tape fuzz (289 tests). Extend as parsers
   arrive (network M5, image M6).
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
   chaining, per-iteration let, iterator close); slice 11 landed    (sparse array holes for delete/in/keys, mid-pattern iterator close,
   per-iteration destructuring in classic for, partial UTC Date);
   slice 12 landed (WeakMap/WeakSet with ephemeron weak-key GC,
   Promise.any/allSettled and AggregateError, Math helpers, Date
   setters). Next: M4b remainder (remaining standard-library
   objects/methods, first-class Symbol/Proxy/Reflect, Date locale/
   timezones, advanced regex features, Test262 language subset),
   DOM↔JS host bridge and full WPT testharness runner. M4c landed (event
   loop, Promises, queueMicrotask, virtual-clock timers, microtask
   checkpoint hook and MutationObserver delivery integration test). M4d
   slice 1 landed (WebIDL parser + binding table + host-kind mapping,
   fuzz/bench). M4d slice 2 landed (DOM↔JS host bridge: WebIDL-driven
   prototypes/wrappers/dispatch, events, innerHTML, DOMException errors,
   docs ADR-0005, tests/fuzz/`bench_dom_bridge`). M4d slice 3 landed
   (MutationObserver JS binding and automatic checkpoint delivery,
   DOM record accessors + pending-observer drain, tests/fuzz/bench). M4d
   slice 4 landed (`querySelector`/`querySelectorAll` on Document,
   DocumentFragment and Element via scoped selector queries;
   `engine/selectors/query.blood`, tests/fuzz/bench). M4d slice 5
   landed (live `NodeList`/`HTMLCollection` bindings: live `childNodes`,
   `children`, `getElementsByTagName` on Document and Element, static
   `NodeList` for `querySelectorAll` and `MutationRecord` node lists,
   `dom_bridge_collections.blood`, tests/fuzz/bench); remaining: WPT
   `testharness.js`/`idlharness` runner (M4d slice 9 adds upstream
   `.window.js`/`.any.js` wrapping and the `dom/collections` baseline).
