# Performance — raikou.style

Bench: `bench_compute_styles` (per iteration: HTML parse + CSS parse
+ full compute incl. var() substitution, fixed small document/
stylesheet). Baseline 2026-12-26 (`blood bench --samples 5`,
arm64): ≈0.72 ms median, peak RSS 2.9 MiB (machine variance is
large between runs; re-measure before comparing).

Known costs: peek/interner copies in candidate application and
per-property parent lookups clone small vectors. Incremental
invalidation: slice 139 added ancestor-only `compute_styles_for_target` and a per-element `getComputedStyle` cache invalidated by style epochs; dependency-precise dirty-subtree invalidation is future work
with the layout engine; measure before/after per
PERFORMANCE_RULES.md.
