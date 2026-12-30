# paint — raikou.paint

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

Slice 140 adds two-stop CSS `linear-gradient()` items (`paint_gradient.blood`
parser, raster interpolation in `raster.blood`, SVG `<linearGradient>` defs),
`object-fit` for `<img>` (`fill`/`contain`/`cover`/`none`/`scale-down`,
centered in the box), and text paint shaping subset (`font-weight: bold`,
`letter-spacing`).

Split: `paint.blood` (items/debug/damage/bench), `paint_display.blood`
(traversal + stacking/clip/opacity), `paint_gradient.blood` (linear-gradient
parser), `paint_svg.blood` (SVG),
`raster.blood` (RGBA backend), `raster_color.blood` (CSS colors),
`paint_tests.blood` (inline tests). Contract: [CONTRACT.md](CONTRACT.md).
CLI: `raikou paint` (SVG), `raikou paint-list` (debug), `raikou raster`
(ASCII P6-style P3 PPM).

Slice 144 adds multi-stop and radial gradients plus `object-position` alignment across the display list, rasterizer and SVG output.

Slice 148 adds `reftest.blood` pixel comparison (`compare_images`, `PixelDiff`).

Slice 182 splits `paint_display.blood` into `paint_display_imagefn.blood`
(image-set/cross-fade/image helpers) and `paint_display_style.blood`
(style/URL/color/radius helpers), and moves gradient/object-position
sampling into `raster_gradient.blood`. Adds Ahem square glyph cells,
`text-shadow` offset/color items, SVG viewBox meet/stretch viewport
handling for background tiles and replaced elements, and float margins
in layout.

Slice 183 adds `raster_named.blood` (148 CSS named colors), `raster_color_func.blood` (`hsl()`/`hwb()`), `paint_text_shadow.blood` (full color/blur parser), and `raster_blur.blood` (box-blur text/shadow masks). Gradients gain conic/radial centers, closest-side, stop-based repeating span, calc stop positions, and HSL/HWB hue interpolation; blurred box-shadow uses `PaintItem.ShadowBlur`.

Slice 184 adds `PaintItem.FillMask` and `raster_gradient.draw_fill_mask`: linear/radial/conic gradient `mask-image` values modulate the alpha of solid background fills. Pseudo-element boxes paint backgrounds/borders/clips and block pseudo text.

Slice 187 pipes `<canvas>` without `src` through `raikou.canvas.canvas_data_uri` as a PNG data URI on the existing image paint path (preserving object-fit/object-view-box/zoom/clip handling); solid and gradient canvas references and drawImage cases now paint from engine canvas output.
