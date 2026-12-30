# Contract — raikou.core

Status: IMPLEMENTED (interner). Milestone: M0.

- Inputs: owned `str` values to intern; `u64` ids to resolve.
- Outputs: dense stable `u64` ids (0-based insertion order); borrowed
  `str` from `get` (valid while the Interner lives).
- Errors: `Interner.get` fails `std.NotFound` for out-of-range ids.
- Ownership: Interner owns every interned string (cloned on insert).
  Callers keep only ids; storing a borrowed string long-term requires
  the caller to clone.
- Lifetimes: engine-lifetime or document-lifetime; dropping the
  Interner drops all strings. Ids are never reused within one Interner.
- Allocations: one map entry + one string copy per new id; hits allocate
  nothing. No removal API by design (grow-only).
- Effects: none (pure). Thread-safety: single-threaded value; wrap
  externally if shared.
- Invariants: `get(intern(s)) == s`; `intern` is idempotent per value;
  `lookup` never inserts.
- Required tests: stability/density, miss behavior, out-of-range
  failure — in `interner.blood` test blocks.
