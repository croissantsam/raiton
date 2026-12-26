# Contract — raiton.paint

Status: IMPLEMENTED (subset). Milestone: M3.
Specs: CSS 2.1 §9.4 painting order (normal-flow subset); SVG 2
serialization target for the raster stub.

- Inputs: `raiton.layout.LayoutTree`, `raiton.dom.Document`,
  `raiton.style.ComputedStyles`.
- Outputs: `DisplayList` of `Fill` rects and `Text` runs in paint
  order (parent background/borders before children, in tree order);
  `damage_rect(old, new)` geometry diff; `clip_to_damage` filtered
  lists; `to_svg` raster-stub serialization.
- Errors: none — generation is total over layout trees (missing
  computed values fall back to initials upstream).
- Ownership: list owns items/strings; inputs borrowed for the call.
- Lifetimes: document lifetime; lists are rebuilt per frame from
  the current tree (retained-mode caching is compositor work).
- Allocations: one item per painted rect/text run; SVG allocates
  its output buffer only.
- Effects: none (pure). CLI `paint` writes the SVG to stdout.
- Invariants: every non-whitespace text box contributes exactly
  one Text item; transparent backgrounds emit no Fill; border
  edges emit only when style is not none/hidden and used width
  > 0; damage(t, t) is None.
- Deviations: square border corners (horizontal edges span full
  width); no images/gradients/opacity/clipping stacks/stacking
  contexts; system colors mapped for SVG (canvastext→black,
  linktext→blue, canvas→white); damage is geometry-only (style
  changes without geometry change report no damage — repaint
  invalidation on style change is compositor work); text baseline
  in SVG is rect.y + font_size (stub metrics from layout).
- Required tests: order/rect/color assertions, transparency,
  currentcolor resolution, SVG content, damage/clip geometry,
  seeded property (SVG well-formed wrapper + self-damage None).
