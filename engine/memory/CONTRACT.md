# Contract — raiton.memory

Status: IMPLEMENTED (region arena). Milestone: M0.

- Inputs: capacity at construction; byte counts/alignments; byte/str
  slices to copy in.
- Outputs: `Range { start, len, generation }` values (never pointers);
  copied-out `Vec<u8>`/`str`.
- Errors: `ArenaError.Full` (with requested/remaining), `.StaleRange`
  (pre-reset range), `.OutOfBounds` (forged range); `text` also fails
  `std.Malformed` for non-UTF-8 ranges.
- Ownership: Arena owns one contiguous region allocated whole at
  construction. Callers own Range values; ranges alias nothing.
- Lifetimes: ranges valid until `reset()`; reset bumps the generation
  and invalidates every outstanding range detectably.
- Allocations: one up-front region allocation; bump allocation is
  O(1) with alignment padding; copy-out allocates the result only.
- Effects: none (pure). Thread-safety: one arena per task/document.
- Invariants: ranges never overlap live ranges; `used <= capacity`.
- Required tests + model test: `tests/model/` mirrors ranges against a
  naive model across resets; bench `bench_arena_alloc`.
