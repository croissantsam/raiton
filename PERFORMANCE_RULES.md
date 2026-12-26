# Performance Rules

Summary of instruction §6/§16, operationalized.

- Measure, never assume: `blood bench` (statistical, `--save`/`--compare`
  regression gates), `blood profile` for hot paths and allocations.
- Every optimization PR records baseline vs optimized numbers, machine,
  methodology, and trade-offs in `docs/performance/` (§6.3). Current
  baselines live in `docs/performance/README.md`.
- Cache-friendly layouts first: arenas of structs, interned ids,
  SoA where profiling demands it. Avoid pointer chasing, redundant
  parsing/indexing, and allocations inside parser loops.
- Parallelism only with measured benefit, structured concurrency,
  bounded queues + backpressure, no global locks (§6.2). Blood tasks:
  `blood guide concurrency`.
- Bench functions are `pub fn bench_*` in the owning module (searchable
  by `blood bench -k <substr>`); regression gate in CI uses low sample
  counts for speed and full samples in nightly runs.
