# Native hot-path design note (not implemented)

## Why

The interpreter now runs at roughly 20-35 ns per bytecode instruction. Node's
V8 spends most measured benchmark time on startup, then runs the tight loop
bodies as native machine code at a few ns per iteration. Closing the 10-30x gap
on `numeric_loop`, `object_property`, `closures`, `recursion`, and
`function_calls` needs native code for hot JavaScript, not more interpreter
fast paths.

## What to compile

Start with leaf numeric functions and loop bodies whose bytecode only uses:

- numeric constants, `GetName`/`SetName`/`UpdateName` of local environment slots;
- numeric `Binary`/`Unary` operators and comparisons;
- conditional/unconditional jumps and `Return`.

Prepared call frames for leaf functions and scalar array element access can be
added after that. Property access, strings, calls, exceptions, and generic
objects stay in the interpreter initially.

## How to detect hot code

- Give each `Chunk` and each loop backedge a saturating execution counter in
  `Vm` (for example 16-bit, increment in the existing dispatch loop).
- On reaching a threshold (start with 2,000 hits), compile the chunk or loop
  header to native code once, cache it keyed by `(chunk, bytecode version)`,
  and patch the entry/backedge to the native entry.
- Keep a per-chunk "unsupported" flag so rejected code is not retried.

## How to fall back safely

The compiled code guards every assumption it makes and never changes the
observable `Value` model:

- Guard operand tags (`Value.Number`) and integer ranges before integer ops;
  on any guard miss, save the interpreter `ip`, stack height, and environment,
  exit to the interpreter at the equivalent bytecode offset (bailout), and
  record feedback to stop compiling that site if bailouts repeat.
- Environment reads use a fixed slot index captured when compiling; if the
  environment's `env_names` length or a script-level declaration changes in a
  way that moves slots, mark the chunk's native entry invalid and recompile.
- Bail out on operations with user-observable semantics (objects, calls,
  getters, `eval`, `with`, proxies, exceptions) rather than trying to inline
  them.
- Keep values in the normal VM stack until bailout handling is implemented;
  the native code reads/writes that stack so GC root scanning still sees every
  live value at safepoints (loop backedges and calls).
- Version native entries by chunk; `eval`/new script chunks and runtime
  mutations that affect guards invalidate affected entries, and stale entries
  are dropped at GC/test boundaries.

## Staged delivery

1. Numeric arithmetic + comparison + branch + return compiler using a small
   internal x86-64/aarch64 emitter (or a C/LLVM backend behind the same
   interface).
2. Backedge counters and safe bailout to the interpreter.
3. Leaf function call frames and scalar array index access.
4. Measure each stage with `benchmarks/javascript/run.sh`; keep the interpreter
   as the correctness reference and fallback path.
