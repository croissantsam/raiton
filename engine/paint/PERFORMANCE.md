# Performance — raiton.paint

Bench: `bench_paint_display_list` (display-list build only;
document/styles/tree built once). Baseline 2026-12-26
(`blood bench --samples 5`, arm64): ≈308 µs median, peak RSS
2.7 MiB (includes the prebuilt tree in-process RSS).

Costs: per-item string clones from computed styles; retained-mode
caching between frames is compositor work (M6) — measure with the
before/after protocol when introduced.
