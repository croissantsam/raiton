# Contract — raiton.paint

Status: IMPLEMENTED (subset). Milestone: M3 (slice 131).
Specs: CSS 2.1 §9.4 painting order (subset); CSS Overflow clipping
subset; SVG 2 serialization; PNG/color parsing subset for raster.

- Inputs: `raiton.layout.LayoutTree`, `raiton.dom.Document`,
  `raiton.style.ComputedStyles`; raster also consumes data URI images
  via `raiton.images`.
- Outputs: `DisplayList` of `Fill`, `Gradient`, `Text`, `Image`, `PushClip`,
  `PopClip`, `PushOpacity`, `PopOpacity` items in paint order;
  `damage_rect(old, new)` geometry diff; `clip_to_damage` filtered
  lists (clip/opacity markers retained); `to_svg` serialization;
  `rasterize(list, width, height) -> RasterImage` with `pixel`,
  `width`, `height`, and `to_ppm`; `parse_color`/`rgba` helpers.
- Errors: none — generation/rasterization are total over valid lists
  (unknown colors fall back to black; undecodable image sources draw
  nothing; out-of-range dimensions produce a zero-sized image).
- Ownership: list owns items/strings; inputs borrowed for the call;
  raster image owns its RGBA buffer.
- Lifetimes: document lifetime; lists and raster buffers are rebuilt
  per frame (retained-mode caching is compositor work).
- Allocations: one item per painted rect/text/image or clip/opacity
  boundary; raster allocates width*height*4 bytes plus decoded image
  cache; image decode is cached per rasterize call.
- Effects: none (pure). CLI `paint` writes SVG, `paint-list` debug
  lines, `raster` ASCII PPM.
- Invariants: every non-whitespace text box contributes one Text item;
  transparent backgrounds emit no Fill; border edges emit only when
  style is not none/hidden and used width > 0; overflow hidden/clip/
  scroll/auto emits balanced PushClip/PopClip around descendants;
  opacity < 1 emits balanced PushOpacity/PopOpacity around the whole
  element (including background/border); stacking-context children are
  painted negative z ascending, then normal flow, then zero z, then
  positive z ascending; clip marker stack is balanced; damage(t, t) is
  None.
- Subset deviations: square border corners (horizontal edges span full
  width); stacking contexts only hoist direct child boxes (descendants
  of non-stacking children stay in their local flow); relative offset
  and positioned paint ordering for z-index:auto non-stacking boxes are
  layout-limited; overflow clips to padding box; `background-image`
  supports a single `url(...)` source stretched to border box or a
  two-stop `linear-gradient()` (direction keywords/angles quantized to
  45-degree steps; radial/repeating/multi-stop gradients unsupported);
  `<img>` honours `object-fit` (`fill`, `contain`, `cover`, `none`,
  `scale-down`) centered in the border box (no `object-position`);
  text raster uses deterministic 5x7 block-glyph patterns with bold
  stroke and `letter-spacing` (no real font loading/shaping/kerning or
  bidi);
  SVG text baseline is rect.y + font_size; system colors map to fixed
  values; damage is geometry-only (style changes without geometry
  change report no damage — compositor work).
- Required tests: `paint_tests.blood` (order/rect/color, transparency,
  currentcolor, SVG content, damage/clip, raster fills/colors, clip
  stack, opacity blending, z-index order, image decode/draw, clipped
  text) plus seeded property test (SVG wrapper + self-damage None).

Slice 148: `compare_images(a, b, tolerance)` reports `PixelDiff` (`width`, `height`, `total_pixels`, `diff_pixels`, `max_channel_diff`, `matches`, `percent_equal`). Never traps on mismatched dimensions; returns `matches == false`.

Slice 187: `paint_display.blood` emits canvas data-URI images for `<canvas>` elements without `src` (engine `raiton.canvas` surface, PNG data URI), using the existing image/object-fit paint path; this replaces static canvas shims in the WPT runner.
