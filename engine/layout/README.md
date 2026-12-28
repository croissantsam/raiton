# layout — raiton.layout

Layout engine: box generation and block/inline layout over computed
styles (CSS 2.1 visual formatting model subset), §9 pipeline stage
after style.

Status: Implemented (subset). Block-level layout in normal flow with
horizontal resolution (auto widths/margins, percentages, min/max
clamps), vertical margin collapsing (§8.3.1 incl. parent/child and
empty-box self-collapse, root margins excepted), anonymous block
boxes for inline runs, greedy line breaking over a deterministic
text-measurement stub, inline box fragmentation, `display: contents`
flattening of children into the parent item stream, and
`content-visibility: hidden` child layout suppression. Floats,
positioning, tables (treated as blocks), flex/grid, fragmentation,
and incremental layout are not implemented (documented).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in
`layout.blood`, `layout_contents_tests.blood` and
`layout_visibility_tests.blood` (hand-computed rects: stacking, collapsing,
centering, wrapping, display:none, inline fragments, display:contents,
content-visibility) plus seeded property test (sane rects + determinism
over random documents).
