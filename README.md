# Raiton Engine

An extremely fast, memory-efficient, standards-compliant web engine
written entirely in [Blood](https://github.com/anomalyco/blood)
(pinned compiler: **0.0.23**, see `package.blood`).

Development is 100% AI-agent-driven under the rules in `instruction.md`
and `AGENTS.md`: specification-first, contract-first, WPT-validated,
benchmark-measured. Nothing is documented as implemented unless tests
prove it (see `KNOWN_LIMITATIONS.md`).

## Status

| Milestone | State |
|---|---|
| M0 Foundation | Toolchain pin, CI, contracts, bench/test infra in place; WPT runner = generated-test harness for URL (see `tools/wpt/`) |
| M1 Parsing | URL parser + base resolution + IDNA subset implemented and measured against WPT `urltestdata.json`: **864/864 generated cases pass**. HTML tokenizer subset + DOM tree builder implemented with unit/property/fuzz tests. CSS tokenizer/parser implemented (Syntax 3 subset). |
| M2 DOM | Document/Node arena, tree mutations + insert_before/clone_node, DocumentFragment, events, MutationObserver, Range (boundary points + delete/extract/clone/insert/surround), NodeList (snapshot), serializer. |
| M3 Static Rendering | In progress: selectors, cascade/computed styles (subset), block/inline layout (subset), display lists + SVG stub. |
| M4 JavaScript | M4a complete; M4b slice 1 landed (`Runtime` with GC heap, properties, prototypes, arrays); M4b slice 2 landed: bytecode model, AST-to-bytecode compiler, and stack VM/evaluation; M4b slice 3 landed: `try`/`catch`/`finally`/`throw`, block scopes, and `var`/function hoisting; M4b slice 4 landed: core built-in prototypes, constructors and methods, plus catchable runtime `Error` objects; M4b slice 5 landed: RegExp values, pattern matcher, and string regex methods; M4b slice 6: automatic GC and VM GC roots; M4b slice 7: boxed primitives, Function constructor/bind, remaining core methods; M4b slice 8: Math, JSON, property descriptors/freeze/seal, Array sort; M4b slice 9: iterators and `for...of`, Array iterator helpers, Map/Set; M4b slice 10: destructuring, spread/rest, switch, labels, for-in, delete, optional chaining, per-iteration let bindings, iterator close; M4b slice 11: sparse array holes, mid-pattern iterator close, per-iteration destructuring, partial UTC Date; M4c: event loop, Promise/queueMicrotask, virtual-clock timers, microtask checkpoint hook; M4d slice 1: WebIDL parser and binding table/host-kind mapping. Remaining built-ins, DOM↔JS bindings and WPT runner not started. |
| M5–M9 | Not started. Module directories carry contracts with `PLANNED` status. |

## Quickstart

```sh
# Blood 0.0.23 (install per upstream README)
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh

blood check                    # typecheck + ownership
blood test                     # 262 tests: unit, integration, property, fuzz, model
blood lint                     # 0 findings required
blood bench --samples 3        # url/tokenize/dom/arena baselines
blood run -- url "https://user:pass@example.com:8443/a/../b?q=1#frag"
blood run -- resolve "http://example.org/foo/bar" "../baz"
printf '<p id="a">Hi &amp; bye<br>two</p>' | blood run -- parse -
printf '<p class="x">hi</p>' | blood run -- tokens -
```

CLI exit codes: `0` ok, `1` I/O or input-limit failure, `2` usage or
invalid URL.

## Layout

Single Blood package (ADR-0001): `package.blood` at the root,
entry point `raiton.main` in `main.blood`, engine modules under
`engine/<module>/` with namespaces `raiton.<module>`.
Tests live inline (Blood idiom) plus `tests/` suites
(unit/integration/wpt/property/model/fuzz/regression/performance/memory).
Benchmarks are `bench_*` functions run by `blood bench`.

Implemented modules: `core` (string interner), `memory` (region arena),
`url` (WHATWG URL + resolution), `html` (tokenizer), `dom` (tree +
builder + serializer), `css` (tokenizer + parser), `selectors`
(parser + matcher + specificity), `style` (cascade + computed
styles), `layout` (block/inline layout), `paint` (display lists + SVG
stub). `javascript` is in progress (M4a complete; M4b slice 1: runtime,
GC heap, properties/prototypes/arrays; M4b slice 2: bytecode,
compiler, stack VM/evaluation; M4b slice 3: exceptions and lexical
scoping; M4b slice 4: built-in prototypes and core methods; M4b
slice 5: RegExp and string regex methods; M4b slice 6: automatic GC and
VM GC roots; M4b slice 7: boxed primitives, Function constructor/bind,
remaining core methods; M4b slice 8: Math, JSON, property descriptors
and freeze/seal, Array sort; M4b slice 9: iterators/`for...of`, Array
iterator helpers, Map/Set; M4b slice 10: destructuring/spread/rest,
switch, labels, for-in, delete, optional chaining, per-iteration let,
iterator close; M4c: event loop, Promise/queueMicrotask, virtual-clock
timers, microtask checkpoint hook; M4d slice 1: WebIDL parser and binding
table/host-kind mapping). `webidl` is implemented for that slice; every
other `engine/` directory is a contracted stub.

## Rules

`AGENTS.md` (agent operating rules), `ARCHITECTURE.md`,
`BLOOD_RULES.md`, `MEMORY_RULES.md`, `PERFORMANCE_RULES.md`,
`TESTING_RULES.md`, `SECURITY_RULES.md`, `IMPLEMENTATION_PLAN.md`,
`KNOWN_LIMITATIONS.md`. Architectural decisions: `docs/decisions/`.
Module contracts: `engine/<module>/CONTRACT.md`.
