# Performance — raiton.layout

Bench: `bench_layout` (layout only; document + styles built once).
Baseline 2026-12-26 (`blood bench --samples 5`, arm64): ≈2.36 ms
median per layout of the small bench document, peak RSS 2.7 MiB.

Known cost: horizontal resolution and effective-margin queries are
recomputed per element per layout pass (no memoization), giving
super-linear behavior on deep trees. First optimization when layout
profiles hot: memoize per-element horizontal resolution and
effective margins in the LayoutTree build, then re-measure with the
PERFORMANCE_RULES.md before/after protocol.
