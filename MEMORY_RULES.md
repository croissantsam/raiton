# Memory Rules

Summary of instruction §5, operationalized for current code.

- Prefer compact structures and integer identifiers: DOM nodes live in
  one `Vec` arena addressed by `u64`; tag/attribute names are interned
  `u64` ids (`raiton.core.Interner`), never duplicated strings.
- No allocation in hot loops without measurement (`blood profile
  --alloc`, `heap_allocs()` budgets via `@budget` on test wrappers).
- Lifetimes are explicit (§5.3): engine > browser context > document >
  navigation > frame > task > temporary. A document arena is dropped
  whole; navigation-scoped data must not be retained by documents.
- Allocators (§5.2) are chosen by measured lifetime patterns:
  region/arena (implemented, generation-checked) first; slab/pool/
  scratch/frame only with benchmarks + correctness tests.
- The future JS runtime's GC stays isolated from native memory (§5.3).
- Budgets: benches record peak RSS (`blood bench`); add per-subsystem
  RSS/allocation budgets to CI as subsystems land (tracked in
  `docs/memory/`). Peak memory counts as much as average (§5.4).
- Bounded caches/queues everywhere; parser input limits are security
  requirements (§11), e.g. HTML tokenization caps input bytes.
