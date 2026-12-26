# paint — raiton.paint

Paint stage: display-list generation from the layout box tree,
geometry damage tracking, and an SVG raster stub (§9 pipeline:
Layout → Paint → [Compositor]).

Status: Implemented (subset). Display lists contain filled rects
(backgrounds under borders, per-edge border rects with square
corners, currentcolor resolved) and text runs (computed color +
stub font size), emitted in normal-flow paint order. Damage is a
geometry-only diff between two trees plus clip/filter helpers.
Rasterization is SVG serialization behind the same interface;
real raster/GPU backends arrive with the compositor (M6).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in
`paint.blood` (order/colors/rects, transparency skipping, SVG
output, damage/clip, currentcolor) plus seeded property test.
