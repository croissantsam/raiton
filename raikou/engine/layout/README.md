# layout — raikou.layout

Layout engine: box generation and block/inline layout over computed
styles (CSS 2.1 visual formatting model subset), §9 pipeline stage
after style.

Status: Implemented (subset). Block-level layout in normal flow with
horizontal resolution (auto widths/margins, percentages, min/max
clamps), vertical margin collapsing (§8.3.1 incl. parent/child and
empty-box self-collapse, root margins excepted), anonymous block
boxes for inline runs, greedy line breaking over a deterministic
text-measurement stub, inline box fragmentation, `display: contents`
flattening of children into the parent item stream,
`content-visibility: hidden` child layout suppression, `position: absolute`
with `inset: 0` filling the nearest positioned ancestor's padding box
(placed absolute boxes are attached to parent children for paint/hit
testing, slice 131), and
shadow-root child layout (`layout_abs.blood`). Slice 186 adds basic table
layout (auto column widths, specified widths, colspan, row stretching, table
width distribution; `layout_table.blood`) and grid layout (fixed/percentage/fr/
repeat columns, gaps, auto rows, row-major placement; `layout_grid.blood`).
Slice 187 completes basic table features (border-spacing in the separate
model, border-collapse spacing removal, rowspan with occupied-column
skip/row stretching, top/bottom captions; `layout_table.blood`) and grid
features (`grid-template-rows` px/percent/fr/auto, explicit
`grid-column`/`grid-row` lines/spans and auto placement avoiding occupied
cells; `layout_grid.blood`, `layout_grid_place.blood`). Floats, other
positioning, border-width collapsing/vertical-align, named grid lines/areas,
dense packing/alignment/subgrid, fragmentation, and incremental layout are
not implemented (documented).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in
`layout.blood`, `layout_contents_tests.blood`,
`layout_visibility_tests.blood`, `layout_abs_tests.blood` and `layout_table_grid_tests.blood` (hand-computed
rects: stacking, collapsing, centering, wrapping, display:none, inline
fragments, display:contents, content-visibility, absolute fill, shadow
children) plus seeded property test (sane rects + determinism over random
documents).

Slice 183 adds `aspect-ratio` height resolution for definite widths (block, absolute, flex and inline-block), plus the style property definition.

Slice 184 inserts generated `::before`/`::after` pseudo children into layout flows (`layout_children_of`), treats pseudo ids as boxes/items in block/absolute/flex/float/inline layout, and anchors absolute `::before` boxes at the parent content start.

Slice 186 adds basic table and grid layout (`layout_table.blood`, `layout_grid.blood`) with 8 tests in `layout_table_grid_tests.blood`.

Slice 187 extends table layout with border-spacing, border-collapse spacing removal, rowspan and captions, and grid layout with grid-template-rows, explicit placement and auto-placement occupancy; `layout_table_grid_tests.blood` now has 21 tests. Slice 188 adds collapsed-border shared-border painting, cell vertical-align (top/middle/bottom), grid-template-areas/grid-area, justify-content/align-content and justify-items/align-items alignment, plus `layout_grid_areas.blood`; table/grid tests total 21.
