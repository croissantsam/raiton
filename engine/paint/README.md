# paint — raiton.paint

Paint stage: display-list generation from the layout box tree,
geometry damage tracking, SVG serialization, and a real RGBA raster
backend (§9 pipeline: Layout → Paint → [Compositor]).

Status: Implemented (subset; M3 slice 131). Display lists contain
filled rects (backgrounds under borders, per-edge border rects with
square corners, currentcolor resolved), text runs (computed color +
stub font size), image draws (`<img src>` and CSS
`background-image: url(...)` data URIs), overflow clip markers, and
opacity groups. Traversal orders stacking contexts (root, positioned
numeric z-index, fixed/sticky, opacity < 1) by negative/zero/positive
z-index. `rasterize` produces RGBA pixels with source-over alpha
blending, clip-stack intersection, opacity groups, nearest-neighbour
image scaling, and deterministic block-glyph text fallback; `to_svg`
emits clipPath/opacity groups and `<image>` elements.

Split: `paint.blood` (items/debug/damage/bench), `paint_display.blood`
(traversal + stacking/clip/opacity), `paint_svg.blood` (SVG),
`raster.blood` (RGBA backend), `raster_color.blood` (CSS colors),
`paint_tests.blood` (inline tests). Contract: [CONTRACT.md](CONTRACT.md).
CLI: `raiton paint` (SVG), `raiton paint-list` (debug), `raiton raster`
(ASCII P6-style P3 PPM).
