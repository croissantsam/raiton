# Testing — raikou.paint

Inline tests in `paint_tests.blood`: display-list order (background,
border edge, text), transparent-background skipping, SVG output
content, damage-rect geometry (identical → None, moved → union),
rect clipping, currentcolor border resolution, raster fill/color
parsing, overflow clipping stack (SVG clipPath + clipped pixels),
opacity blending, z-index stacking order, CSS background-image and
`<img>` pixel drawing, and clipped text fallback pixels. Image
decoder tests live in `engine/images/image_tests.blood`. Seeded
property test in `tests/property/` (random documents: SVG wrapper
present, self-damage empty). Bench: `bench_paint_display_list`.
