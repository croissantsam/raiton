# Performance — raiton.paint

Bench: `bench_paint_display_list` (display-list build only;
document/styles/tree built once). Baseline 2026-12-26
(`blood bench --samples 5`, arm64): ≈308 µs median, peak RSS
2.7 MiB (includes the prebuilt tree in-process RSS). Slice 131
measurement 2026-12-29 (same command, arm64): ≈208 µs median,
peak RSS 2.8 MiB (stacks/opacity traversal included).

Costs: per-item string clones from computed styles; retained-mode
caching between frames is compositor work (M6) — measure with the
before/after protocol when introduced.

M3 slice 131 adds stacking-context bucket classification and image/
clip/opacity item emission in display-list traversal, plus the RGBA
raster backend. `bench_paint_display_list` remains the display-list
benchmark; `rasterize` and image decode are pure and measured with the
same before/after protocol when the compositor adds caching.
