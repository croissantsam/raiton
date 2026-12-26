# Fuzzing

Deterministic adversarial corpora (`fuzz_tests.blood`):

- Prefix sweeps: every prefix of complex URL, HTML, and CSS inputs
  must parse-or-fail cleanly, tokenize to `Eof`, build, and serialize
  with the documented round-trip invariants.
- Fixed malformed corpora: adversarial URL strings and references
  (bad IPv6/hosts/ports, backslashes, dot segments, non-ASCII), HTML
  tag soup (unclosed quotes/tags/comments, bad entities, NUL/control
  bytes), and CSS error-recovery inputs (bad strings/urls, nested
  blocks, unterminated comments).
- Oversized input must fail with the documented limit; deep nesting
  is bounded by input size.
- JavaScript lexer corpus: unterminated comments/strings/templates,
  escapes, regex fragments, punctuators, and a full prefix sweep of a
  complex script; every input lexes to `Eof` or fails with
  `JsError.SyntaxError` (offset ≤ input length) / `ResourceLimit`.
- JavaScript parser corpus: valid snippets for the supported grammar plus
  malformed inputs (unterminated strings/templates/comments, bad
  bindings, unbalanced blocks) and a full prefix sweep of a complex
  script; every input parses to a `Script` or fails with
  `JsError.SyntaxError` (offset ≤ input length) / `ResourceLimit`.
- JavaScript compiler corpus: supported and unsupported snippets plus a
  full prefix sweep of a complex script; every parsed input either
  compiles to bytecode with `bytecode_bytes`/`source_bytes` within limits
  and valid jump targets, or fails with `Unsupported`/`ResourceLimit`
  (parse failures: `SyntaxError`/`ResourceLimit`). A tight bytecode limit
  reports `ResourceLimit { kind: "bytecode" }` and never traps.
- JavaScript VM corpus: valid scripts (loops, functions, closures,
  arrays/objects, `new`, templates, try/catch/finally, block scopes and
  hoisting, built-in methods and callbacks, boxed primitives/dynamic
  `Function` construction/`bind`, remaining Object/Array/String/Number
  methods, `Math`/`JSON.parse`/`JSON.stringify` (including invalid JSON
  and cycles), property descriptors/accessors/`freeze`/`seal`, `Array.sort`,
  `for...of`/iterators/Array helper methods/`Map`/`Set`/`WeakMap`/`WeakSet`, destructuring/spread/rest/switch/labels/for-in/delete/optional chaining/per-iteration let/iterator close, sparse array holes/mid-pattern iterator close/per-iteration destructuring/partial UTC Date/Date setters, Promise chains/microtasks/timers/`any`/`allSettled`/`AggregateError`, Math helpers, RegExp literals/constructor/test/exec and string regex
  methods), runtime-error, caught-
  runtime-error/SyntaxError, and uncaught-throw scripts (ReferenceError,
  TypeError, caught Error objects, invalid RegExp patterns, deep
  recursion stack limit, `JsError.Thrown`), unsupported runtime features
  (unsupported regex flags/features, array length assignment), and
  compile errors, plus a full prefix sweep of a complex script; every input
  either evaluates to a valid value with the global root intact or fails
  with a documented `JsError`; a tight stack limit reports
  `ResourceLimit { kind: "stack" }`. The corpus runs with a 64 KiB heap
  and thus exercises automatic GC and VM root synchronization.
- JavaScript value-store operation sequence: 300 deterministic
  alloc/release steps for strings, objects, and functions under small
  table limits, checking active-handle validity, stale-handle rejection,
  and live table counts.
- JavaScript runtime/GC operation sequence: 400 deterministic steps of
  heap allocation, property/array/prototype changes, unrooted garbage,
  root pop, and collect under a small heap limit; checks heap limit,
  root/pool alignment, rooted-handle validity, garbage sweep, and
  idempotent collect.
- Seeded DOM mutation fuzz (`(seed: u64, mut t: std.Tape)`): random
  append/remove/insert_before/attribute/text/Range operations with a
  subtree MutationObserver. Every step checks tree invariants (parent
  back-links, no duplicate children, no cycles), valid observer record
  targets/kinds, and total serialization.
- DOM bridge adversarial corpus: malformed tree/attribute/event/DOMException
  calls plus MutationObserver observe/disconnect and promise-ordering
  sources, valid Fragment `querySelectorAll`, live-collection access,
  illegal-brand, inline-handler (valid and invalid source) and
  invalid-selector sources run through fresh document-attached VM
  sessions; each source runs or fails with a documented `JsError`
  without trapping.
- WebIDL corpus and prefix sweep: malformed/limit/Unsupported inputs
  (comments, strings, brackets, Unicode identifiers, missing members,
  invalid argument order) and every prefix of a complex DOM-like IDL
  document; each input parses to `Definition`s or fails cleanly with
  `WebIdlError`, and each successful parse either builds a
  `BindingTable` or fails cleanly.

Run the deterministic corpus with `blood test`, and a `std.Tape`
campaign with `blood test tests/fuzz/fuzz_tests.blood --fuzz N`.
Current network/image decoder fuzzers arrive with M5/M6.
