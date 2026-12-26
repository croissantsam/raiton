# Testing — raiton.layout

Inline tests in `layout.blood` with hand-computed rect expectations
(sibling margin collapse = max, parent/child collapse, auto-margin
centering, auto width minus edges, percentage widths, max-width
clamp, two-line text wrapping at the stub metrics, display:none
pruning, inline fragment rects). Seeded property test in
`tests/property/` (random documents/stylesheets: root width,
non-negative rects, deterministic serialization). WPT css-layout/
visual browser suites: NOTRUN until the full §7.3 runner lands.
