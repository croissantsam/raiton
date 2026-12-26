# Testing — raiton.paint

Inline tests in `paint.blood`: display-list order (background,
border edge, text), transparent-background skipping, SVG output
content, damage-rect geometry (identical → None, moved → union),
rect clipping, currentcolor border resolution. Seeded property
test in `tests/property/` (random documents: SVG wrapper present,
self-damage empty). Bench: `bench_paint_display_list`.
