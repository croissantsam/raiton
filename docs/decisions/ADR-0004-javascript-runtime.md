# ADR-0004 — JavaScript runtime scope, isolation, and staging

Status: Accepted (M4 entry decision). Deciders: Architect role (§3.3, §12.1).
Related: instruction §10, §5.3, §5.4; `engine/javascript/CONTRACT.md`
(PLANNED, to be filled before code); `engine/webidl/CONTRACT.md`.

## Context

M4 (JavaScript/WebIDL) is the largest planned subsystem and the
blocker for three other areas:

- MutationObserver microtask delivery (M2 wiring waits on the event
  loop).
- DOM/event bindings and WebIDL glue (M4).
- The full WPT runner: browser testharness.js suites (css-syntax,
  selectors, dom, html, ranges) are NOTRUN until a JS runtime exists.

Implementing ECMAScript ad hoc would risk mixing GC-managed values
with native Blood arena ownership, which violates §5.3 (isolated JS
memory) and §3.2 (module boundaries). An architecture decision is
therefore recorded before any implementation code (§12.1, §12.4).

## Decision

1. **Isolation.** The runtime lives in `engine/javascript`
   (`namespace raiton.javascript`) and owns its own heap and roots.
   Native engine structures (Document arena, interner, style/layout
   values) are never traced by the JS GC. Values cross the boundary
   only through explicit handle types defined in the module contract.
2. **Owned memory model.** Runtime-internal static data (AST,
   bytecode, constant pools, source text) lives in runtime-owned
   arenas freed with the runtime or script (§5.2, §5.3). JS objects,
   strings, and closures live on a runtime-owned GC heap:
   - Phase M4a uses a simple mark-and-sweep heap behind a narrow
     allocator/handle API, with hard heap limits and deterministic
     GC triggers for tests (§11 resource limits).
   - No native Blood value may contain a raw JS heap reference across
     an allocation point; handles are runtime-indexed ids.
3. **Execution engine.** Front end: lexer + parser producing an AST
   in a runtime arena. Back end: bytecode compiler + stack-based
   interpreter (no JIT in M4). Exceptions are `Result` values inside
   the interpreter, with try/catch handled in bytecode.
4. **Staging** (each stage has its own contract, tests, and bench
   before the next starts):
   - **M4a — Front end + values:** lexer, parser, AST/bytecode
     disassembly, core value model (`undefined`, `null`, boolean,
     number, string, object, array, function), deterministic unit and
     property tests (no I/O, no host).
   - **M4b — Interpreter + GC:** bytecode VM, scopes/closures,
     prototypes, exceptions, property model, mark-and-sweep GC with
     bounded heap and bench/memory baselines.
   - **M4c — Event loop + Promises:** task queue + microtask queue,
     Promise jobs, `queueMicrotask`, timers through the platform
     interface, microtask checkpoint hook for MutationObserver
     delivery. DOM bindings are added later in M4d slices 2–5 (ADR-0005).
   - **M4d — WebIDL + DOM bindings:** WebIDL parser/generator in
     `engine/webidl`, explicit host interface between `dom` and
     `javascript` (events, document queries, MutationObserver), then
     WPT `testharness.js` runner enablement (§7.3).
5. **Host boundary.** The runtime must not depend on `engine/dom`
   internals. Interactions go through a host interface owned by
   `webidl`/`dom` contracts (IDs, strings, and result codes only).
   The event loop is owned by `javascript`; `dom` and later `fetch`
   enqueue work through the contract, never call into GC internals.
6. **Strings and identifiers.** Property keys use runtime-owned
   interned strings; conversion from engine `str` copies at the
   boundary (documented cost) so JS heap never aliases arena memory.
7. **Validation.** Each stage names its Test262 / WPT test
   categories in its contract before code (§2.3), documents
   unsupported syntax as known limitations, and never counts
   NOTRUN suites as passing (§7.4).

## Consequences

- Exact public API, error types, ownership, and limits stay a
  contract-first task (§12.4): fill `engine/javascript/CONTRACT.md`
  before writing M4a code.
- `tests/wpt` browser suites and `tools/wpt` testharness execution
  remain NOTRUN until M4c/M4d; the plan's WPT-runner step stays
  blocked on this work.
- Native modules keep compile-time ownership and arena lifetimes; GC
  pauses and memory budgets are isolated to the JS runtime and are
  measured separately (§5.4, §16).
- Any future change to the host boundary, GC strategy, or module
  boundaries requires a new ADR superseding this one.
