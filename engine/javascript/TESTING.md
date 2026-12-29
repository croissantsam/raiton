# Testing — raiton.javascript

M4a lexer (`lexer.blood`) has inline spec-derived unit tests:

- comments and hashbang (only at source start), line/block comment termination
- identifiers/keywords, `$`/`_`, escapes (`\uXXXX`, `\u{...}`), `is_keyword` / `is_strict_reserved` / `is_contextual_word`
- numeric literals (decimal, `.5`, `1.`, exponents, hex/binary/octal, numeric separators, leading-zero legacy form as decimal), BigInt rejected
- string literals and escapes (`\n`, `\xHH`, `\u`, surrogate pairs, lone surrogate → U+FFFD, line continuations)
- template literals: no-substitution, head/middle/tail with nested braces, cooked/raw, CRLF normalization
- regex literals behind the parser flag, including `[/]` and escaped `/`; invalid patterns are the parser's job
- punctuator longest match and `?.3` digit rule
- source byte limit → `ResourceLimit`; unterminated constructs → `SyntaxError { offset }`

Fuzz: deterministic adversarial JS corpus (unterminated strings/templates/comments, escapes, regex, soup) plus a full prefix sweep of a complex script; every input must either end in `Eof` or fail with `SyntaxError` offset ≤ input length (or `ResourceLimit`). See `tests/fuzz/fuzz_tests.blood` and `tests/fuzz/README.md`.

M4a parser (`parser.blood`, `ast.blood`) has inline spec-derived unit tests:

- empty programs, semicolons, hashbang handling, source byte count
- variable declarations (`var`/`let`/`const`, multiple declarators, const initializer required)
- operator precedence/associativity (binary levels, assignment and conditional right-associativity, sequence, `**`)
- Automatic Semicolon Insertion: newline insertion, no insertion when the expression continues, restricted productions for `return`, `throw`, postfix `++`/`--`, `do ... while (...)` semicolon rule, ASI before `}`, `if`/`else`
- functions, function expressions, arrows (single identifier and parenthesized params, block/expression body, regex body), parameter validation
- control flow: if/else, loops, for/for-in/for-of forms, labels, break/continue, switch cases/default, try/catch/finally, debugger
- objects/arrays (shorthand, computed keys, methods, holes, trailing comma), member/call/new/optional chains
- templates (nested templates and substitutions, invalid escapes rejected with `SyntaxError`), regex-vs-division context, regex flag validation (duplicate, unknown, `u`+`v`)
- error offsets (`JsError.SyntaxError`), source limit and nesting depth limit (`ResourceLimit`), malformed inputs

Fuzz: adversarial parser corpus plus full prefix sweep; every input either produces a `Script` or fails with `SyntaxError` offset ≤ input length (or `ResourceLimit`). See `tests/fuzz/fuzz_tests.blood` and `tests/fuzz/README.md`.

M4a value model (`value.blood`) has inline unit tests:

- primitives are `Copy` and validate; releasing primitives is a no-op
- string interning returns the same handle, resolves text, refcounts duplicate allocations, frees on last release, and reuses slots with a bumped generation
- object/function handle allocation, release, slot reuse, and stale-handle rejection
- forged (wrong generation) and out-of-range handles fail with `InvalidHandle`
- string-length and per-table entry limits return `ResourceLimit` with the right kind/limit

Fuzz: deterministic 300-step value-store operation sequence (alloc string/object/function, release random active handle, release primitives) checking that active handles validate, released-last handles are invalid, and live table counts match the active list. See `tests/fuzz/fuzz_tests.blood`.

M4b slice 1 runtime (`runtime.blood`) has inline unit tests:

- defaults/config accessors, roots push/pop, validation, basic allocation and live counts
- string interning, GC sweep of unreachable strings, slot reuse with bumped generation, invalid-handle errors
- object/function properties, prototype chains, own-property shadowing, delete, function properties, cycle rejection, forged handles and primitive targets
- array element get/set, Undefined extension, named properties on arrays, heap-limit guard on huge index growth
- GC tracing through properties, array elements, prototypes and functions; full sweep after roots drop; idempotent second collect; boxed values and bound function target/this/args traced and cleared on sweep
- heap byte limit and string length limit returning `ResourceLimit` with kind/limit; collect enabling slot reuse; forged roots ignored safely

Fuzz: deterministic 400-step runtime operation sequence (alloc string/object/array/function, property get/set/delete, array set, prototype set, unrooted garbage, root pop, collect) checking heap limit, root-count/pool alignment, rooted-handle validity, garbage sweep, and idempotent collect. See `tests/fuzz/fuzz_tests.blood`.

M4b slice 2 step 1 bytecode compiler (`bytecode.blood`) has inline unit tests:

- literals, operators, constant pool entries, chunk metadata, instruction counts
- declarations (`var`/`let`/`const`), assignment, compound assignment, member assignment (`Dup2`), updates, logical assignment and invalid logical property assignment
- if/else, while, do-while, for, break/continue patching, nested loops, and break/continue outside loops rejected
- function/arrow chunks (params, names, kinds), declarations, calls, method calls, `new`, expression and block arrow bodies
- arrays with holes, objects (shorthand/computed/method), templates, conditional, sequence
- source and bytecode limits (`ResourceLimit` kind/limit), tight-limit rejection, and every `Unsupported` feature variant

Fuzz: adversarial compiler corpus plus prefix sweep; every parsed input either compiles to bytecode with `bytecode_bytes` and `source_bytes` within limits and all jump targets in range (`Bytecode.jumps_valid`), or fails with `Unsupported`/`ResourceLimit`, and parse failures are `SyntaxError`/`ResourceLimit`. A tight bytecode limit must report `ResourceLimit { kind: "bytecode" }`. See `tests/fuzz/fuzz_tests.blood`.

M4b slice 2 step 2 stack VM (`vm.blood`, `runtime.blood`) has inline unit tests:

- literals, arithmetic/bitwise/comparison/equality/logical/conditional/sequence/assignment operators, coercion, string concatenation, `typeof`/`void`
- declarations and globals, recursion, closures capturing/mutating environments, compound and logical assignment
- arrays (indexing, `length`, holes), objects (data/shorthand/computed/method), `this` in methods, arrow lexical `this`, updates, template literals
- `new` with constructor return rules and function `prototype`, `instanceof`, `in`
- control flow: if/while/do-while/for, nested `break`/`continue`
- runtime errors (`ReferenceError`, `TypeError`, `RangeError`, caught `Error` objects), `Unsupported` features, stack-depth `ResourceLimit` with kind/limit, global root and heap accounting, GC after run
- runtime function closure metadata (`install_function`/getters), GC tracing closure env/captured `this`, and `has_own_property`/`has_property`
- M4b slice 3: try/catch/finally normal and throw paths, catch bindings and optional catch binding, rethrow after finally, nested finalizers, return/break/continue through finally, throws across calls, uncaught `JsError.Thrown`, block `let` shadowing/escape, catch/for scopes, `var`/function hoisting, block function hoisting, closure over block environment
- M4b slice 4: `Object`/`Function`/`Array`/`String`/`Number`/`Boolean`/`Error` constructors and prototypes, `Object.keys`/`values`/`hasOwnProperty`, `Function.prototype.call`/`apply`, `Array.isArray` and `push`/`pop`/`slice`/`join`/`map`/`filter`/`reduce`, string `slice`/`indexOf`/`charAt`/`split`/`trim`/case methods, number/boolean/error `toString`, catchable runtime `TypeError`/`ReferenceError`/`RangeError` as `Error` objects (and still `JsError` when uncaught), boxed primitive and `Function` constructor rejections, `Runtime.array_pop`/`own_property_keys`
- M4b slice 5: regex compile/find unit tests (`regexp.blood`); RegExp literals/constructor/properties, flags `g`/`i`/`m`, `test`/`exec`/`lastIndex`, classes/ranges/escapes/anchors/groups/alternation/greedy-lazy quantifiers, string `match`/`search`/`replace`/`split` with RegExp, `SyntaxError` constructor and catchable invalid patterns/flags, explicit unsupported-feature failures, `Runtime.alloc_regexp`/`is_regexp`
- M4b slice 6: automatic GC on heap pressure and host/temp roots (`runtime.blood`); automatic collection during VM evaluation with closures, arrays, exceptions/finally, and RegExp under a 64 KiB heap, and `ResourceLimit { kind: "heap" }` when rooted live objects exceed the heap (`vm.blood`); explicit collect and `root_count() == 1` behavior preserved
- M4b slice 10: destructuring declarations/assignments/nested/defaults/rest/params/catch/for heads, spread arrays/objects/calls/new, rest parameters, switch fallthrough/default, labeled break/continue, for-in own+prototype, delete property/name, optional chaining with short-circuit and method `this`, per-iteration let closures, iterator close on break/return/throw/normal/destructuring
- M4b slice 11: sparse array holes (`delete a[i]`, `in`, `hasOwn`, `Object.keys`/`getOwnPropertyNames`, `for-in`, re-set clears hole, frozen rejects delete), mid-pattern destructuring iterator close + rethrow, per-iteration destructuring closures in classic `for`, and partial UTC `Date` (constructor forms, `Date.now`/`parse`/`UTC`, getters, ISO/JSON/string output, invalid Date and RangeError, fixed deterministic clock)
- M4c: Promise/microtask ordering and reaction order, executor/resolving functions/throw handling, then/catch/finally, thenable assimilation, self-resolution TypeError, `Promise.resolve`/`reject`/`all`/`race`, `queueMicrotask`, job/GC rooting under heap pressure, virtual-clock `setTimeout`/`clearTimeout`/`setInterval`/`clearInterval` and trailing args, host task queue with microtask drain, explicit `Vm.run_microtask_checkpoint` hook, `Vm.call`, and DOM MutationObserver record delivery through the checkpoint hook
- M4b slice 9: `for...of` over arrays/strings/Map/Set/custom iterables, iterator protocol/`Symbol.iterator`, Array iterator helpers (`keys`/`values`/`entries`/`fill`/`copyWithin`/`flat`/`flatMap`/`findLast`/`findLastIndex`), String/Map/Set iterators, Map/Set constructors/methods/size/forEach/key equality, generic `Array.from`, runtime Map/Set GC edges and clear/delete
- M4b slice 8: `Math` constants/methods and deterministic `Math.random`; `JSON.parse`/`stringify` with escapes, replacers, indentation, `toJSON`, cycles and `SyntaxError`; property descriptors and accessors via `Object.defineProperty`/`defineProperties`/`getOwnPropertyDescriptor`/`getOwnPropertyDescriptors`, descriptor-aware `Object.create`, non-enumerable `Object.keys`/`values`/`entries`/`assign`; `Object.freeze`/`seal`/`preventExtensions`/`isFrozen`/`isSealed`/`isExtensible`; stable `Array.prototype.sort`; runtime descriptor GC tracing
- M4b slice 12: `WeakMap`/`WeakSet` methods, object-key TypeError/primitive lookup rules, constructor iterables, `[object WeakMap]`/`[object WeakSet]` tags, cross-prototype brand checks, ephemeron GC under a 64 KiB heap (unrooted keys/values collected, rooted key keeps value), and runtime weak map/set GC semantics; `Promise.any`/`Promise.allSettled`, `AggregateError` (instanceof/name/message/errors, empty cases, non-iterable rejection); Math `hypot`/`imul`/`clz32`/`fround`/`cbrt`/`expm1`/`log1p`/hyperbolic and inverse-hyperbolic helpers; Date `setTime` and `set*`/`setUTC*` setters including overflow normalization and invalid-Date rules
- M4b slice 7: boxed `String`/`Number`/`Boolean` objects, boxed coercion/equality/`length`/indexed reads/`valueOf`/`toString`, boxed GC edge tracing; `Function` constructor (nested functions and catchable `SyntaxError`) and `Function.prototype.bind` (calls, `call`, `new`, `instanceof`, bound GC edges); remaining `Object` prototype/static methods, `Array`/`String`/`Number`/`Boolean` methods and static helpers, `bench_builtin_js`

Fuzz: adversarial VM corpus (valid scripts, try/catch/finally and hoisting/scope scripts, built-in method and callback scripts, RegExp/literal/string regex scripts, runtime errors, caught runtime errors and SyntaxErrors, uncaught throws, unsupported runtime features, deep recursion, compile errors) plus prefix sweep; every parse/compile/VM result is either a valid value on the VM heap with the global root intact, or a documented `JsError`; a tight stack limit reports `ResourceLimit { kind: "stack" }`. See `tests/fuzz/fuzz_tests.blood`.

M4d slices 2–4 DOM bridge (`dom_bridge*.blood`) has inline tests:

- wrappers/queries: identity (`getElementById` returns the same wrapper), node kind/type/name, tag/local name, ids/class/attributes, snapshots, prototype chain (`instanceof Element`/`Node`/`EventTarget`), `documentElement`/`head`/`body`/`doctype`, text content, `getElementsByTagName`
- mutation/serialization: create/append/insert/remove/clone, DocumentFragment insertion, `innerHTML`/`outerHTML`, text/comment data setters and length
- events: capture/target/bubble listener order, `once` removal, `preventDefault`/`defaultPrevented`, `stopPropagation`, `stopImmediatePropagation`, `composedPath`, `target`/`currentTarget`/`eventPhase` reset, constructors and `dispatchEvent` return value
- errors: `DomError` → `DOMException` names (`HierarchyRequestError`, `NotFoundError`, `InvalidCharacterError`), real JS `TypeError` for illegal invocation/argument, `DOMException` constructor/name/message and `instanceof Error`
- owned document: script mutations visible through `Vm.take_document`; wrapper identity stays valid across explicit collection
- MutationObserver: automatic record delivery at the end of `Vm.run` (`childList`/`attributes` with old values, field values, callback `this`/observer argument, `instanceof MutationRecord`), `takeRecords`/`disconnect` + after-disconnect no callback, constructor/observe option TypeErrors and illegal invocation, spec microtask ordering (mutation/observe before Promise jobs, Promise job queued before a mutation, callback mutation queues a later microtask, observer creation-order callbacks, reentrant delivery)
- selector queries: `document.querySelectorAll` tree order and combined selector lists, `querySelector` identity/first match, Element and DocumentFragment scoping (descendants only, `:scope` behavior), static NodeList results, invalid selectors mapped to DOMException `SyntaxError`, illegal receiver TypeError, cross-interface `.call` on `Element.prototype.querySelector`
- collections: live `childNodes`/`children`/`getElementsByTagName` (Document + Element, `*`, case-insensitive) and live `getElementsByClassName` (Document + Element, class-token filter, empty/blank names return empty collection), empty-string `namedItem` returns `null`, collection/wrapper identity caching, `item()` coercion and out-of-range `null`, `namedItem` (`id`/`name`), `instanceof NodeList`/`HTMLCollection`, `for...of` iteration, liveness after append/remove/`innerHTML`/`textContent`; static NodeList for `querySelectorAll` and `MutationRecord.addedNodes`/`removedNodes`; constructor and illegal-brand TypeErrors
- inline handlers: HTML initial `onclick`, content attribute compile/update/remove, `onclick` property getter/setter identity and non-callable clearing, `return false` cancelation on cancelable events, `this`/`event` arguments, document handlers, syntax-error clearing, case-insensitive attribute names, unsupported `on*` ignored, illegal getter/setter receiver TypeErrors, innerHTML/cloneNode inline attributes, `onblur`/`onfocus`/`oncontextmenu` dispatch

Fuzz: `dom bridge adversarial corpus returns cleanly` runs malformed calls/mutations/events plus MutationObserver observe/disconnect and promise-ordering sources, querySelector valid/invalid-selector sources, live-collection access and illegal-brand sources, and invalid-constructor sources through fresh document+VM sessions; each source either runs or fails with a documented `JsError`, never traps.

DOM module tests cover `MutationRecord` accessors and `Document.take_pending_observer` draining (`engine/dom/mutations.blood`). Selector module test `scoped selector queries` covers `query_selector_all_scoped`/`query_selector_scoped` (`engine/selectors/query.blood`).

Slice 120: `engine/javascript/dom_bridge_s120_tests.blood` covers `setHTMLUnsafe` declarative shadow roots (open/closed modes on `Element` and `ShadowRoot`) and that `innerHTML` ignores declarative shadow templates.

Slice 121: `engine/javascript/dom_bridge_s121_tests.blood` covers separate iframe `customElements` registries, realm-specific constructors and node-document registry resolution across adoption and `innerHTML`.

Slice 119: `engine/javascript/dom_bridge_s119_tests.blood` covers radio group checkedness and unchecking, tree-root scoping across `moveBefore` into a shadow root, `validity.valueMissing`, and `:checked`/`:indeterminate`/`:valid`/`:invalid` matching.

Slice 118: `engine/javascript/dom_bridge_s118_tests.blood` covers the no-op `console` global (`typeof console.log`, calling all methods without throwing, `self.console === console`, and child-window inheritance).

Bench: `raiton.javascript.bench_lex_js`, `raiton.javascript.bench_parse_js`, `raiton.javascript.bench_value_ops`, `raiton.javascript.bench_runtime_gc`, `raiton.javascript.bench_compile_js`, `raiton.javascript.bench_eval_js`, `raiton.javascript.bench_regexp_js`, `raiton.javascript.bench_auto_gc_js`, `raiton.javascript.bench_builtin_js`, `raiton.javascript.bench_stdlib_js`, `raiton.javascript.bench_iter_js`, `raiton.javascript.bench_weak_js`, and `raiton.javascript.bench_dom_bridge` (slice 3 adds one observer delivery, slice 4 adds `querySelectorAll`/`querySelector` calls, slice 5 adds cached live collection reads with append/remove refresh, slice 7 adds an inline `onclick` handler setup + cancelable click dispatch + clear, and slice 8 adds mutation-observer queue bookkeeping at checkout per iteration) (recorded in `docs/performance/README.md`, details in `PERFORMANCE.md`).

Slice 14: `engine/javascript/dom_bridge_tests.blood` adds a dataset/attributes test (dataset own names/value mapping, JS assignment and deletion mapping to `data-*` attributes, element `setAttribute` reflected in `dataset`, NamedNodeMap own names order, `length`/index/named properties, `item`/`getNamedItem`/`removeNamedItem`, Attr identity and live value/ownerElement/name, `DOMStringMap`/`NamedNodeMap`/`Attr` prototype checks). `webidl/dom_idl.blood` test updated to 18 interfaces with `DOMStringMap`, `Attr` and `NamedNodeMap`. Upstream `dom/collections` has 55 PASS and 0 FAIL (one ERROR and one NOTRUN file are not runnable).

Slice 13: `engine/javascript/dom_bridge_tests.blood` adds a collection own-property/strict-write test (own keys, descriptors, blocked writes/delete, `Object.defineProperty` TypeError, strict assignment/delete TypeError, expando shadowing and reveal, `item()` wrapping, `for-of` iteration). `bytecode.blood` compiler tests moved to `engine/javascript/bytecode_tests.blood` (same tests, compiler file reduced). Upstream `dom/collections` has 9 fully passing files; the remaining 8 tests need `DOMStringMap`/`NamedNodeMap`.

Test262: lexical and parser suite paths identified in `CONTRACT.md` (M4a). No Test262 runner exists yet (M4b compiler/VM not landed), so those files are **NOTRUN**; do not count them as passing. WPT browser suites remain NOTRUN except the upstream `dom/collections` testharness baseline (55 PASS, 0 FAIL, floor 55) run by `tools/wpt/run_testharness.py` under CI job `wpt-testharness`; local fixtures pass 15 tests.

Slice 122: `engine/javascript/dom_bridge_s122_tests.blood` covers Selection API state and range access, pointer capture release across moveBefore/non-move insertion, action sequence hover/active/pointer events, and moveBefore selection reset to old-slot text. WebIDL interface count test expects 118 interfaces.

Slice 123: `engine/javascript/dom_bridge_s123_tests.blood` covers computed role before/after moveBefore, send_keys input/textarea and date ArrowUp, key/wheel action sequence sources, and meta-referrer fetch post-insertion ordering.

Slice 124: `engine/javascript/dom_bridge_s124_tests.blood` covers image map rect hit testing and moveBefore association, image moved into shadow using its shadow map, area focusability, and elementFromPoint shadow retargeting.

## Slice 125-126 tests

`dom_bridge_s125_tests.blood` covers navigation abort on removal, disconnecting-subtree moveBefore disconnect, revalidation, and adopted document reuse. `dom_bridge_s126_tests.blood` covers slot assigned/fallback layout and declarative manual slot assignment. `dom/nodes` baseline 14223 PASS / 9 FAIL / 10 TIMEOUT (floor 14223), total tests 544.

## Slice 127 tests

`dom_bridge_s127_tests.blood` covers animation opacity computed values, stable `getAnimations` identity, opacity transitions, `offsetHeight` and window `onload` dispatch. `dom/nodes` baseline 14243 PASS / 3 FAIL / 3 TIMEOUT files (floor 14243, 0 ERROR files), total tests 551.

## Slice 128-129 tests

`dom_bridge_s128_tests.blood` covers fullscreen request/exit layout/events, trusted click, named function expression binding and default parameter hoisting. `dom_bridge_s129_tests.blood` covers image load scheduling plus relevant `<picture>` moves and collection tag HTMLness across creation documents. Targeted WPT files pass: all six `moveBefore/fullscreen-preserve*` files, `MutationObserver-cross-realm-callback-report-exception.html`, `moveBefore/css-transition-cross-document.html`, `moveBefore/iframe-document-preserve.window.js` (7/7), `moveBefore/relevant-mutations.html` (2/2), `Element-getElementsByTagName-change-document-HTMLNess.html`. `dom/nodes` baseline 14243 PASS / 3 FAIL / 3 TIMEOUT files (floor 14243, 0 ERROR files), total tests 551.

## Slice 130 tests

`MutationObserver-document.html` passes 4/4 with parser replay and parser-time checkpoints. `NodeList-static-length-getter-tampered-1/2/3.html` pass under the runner's long-timeout metadata; `HTMLCollection-detached-root-gc.html` passes 5/5 with real `TestUtils.gc` collection; `remove-and-adopt-thcrash.html` passes again after parser-created scripts with source are marked started. `dom/nodes` baseline 14249 PASS / 0 FAIL / 0 TIMEOUT / 53 NOTRUN files (floor 14249), `dom/collections` 60 PASS / 0 FAIL / 1 NOTRUN (floor 60), total tests 551. Targeted regression checks also covered resumed async continuation GC roots (`vm.collect` during an awaited timer continuation).

