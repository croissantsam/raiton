# Contract — raikou.canvas

Status: Implemented (subset), milestone M7. Spec: HTML Canvas 2D.

- Responsibility: RGBA bitmap surface, Canvas 2D drawing operations and
  PNG encoding into a data URI consumed by `raikou.layout`/`raikou.paint`.
- Public surface: `Canvas2D.new(width, height)`, `pixel(x, y)`,
  `fill_rect`, `clear_rect`, `stroke_rect`, `begin_path`, `move_to`, `line_to`,
  `arc`, `close_path`, `rect`, `fill`, `stroke`, `set_fill_style`/
  `set_stroke_style`, `set_fill_gradient`/`set_stroke_gradient`,
  `set_line_width`, `set_line_cap`, `set_line_join`, `set_global_alpha`,
  `set_global_composite_operation` (stored; blending stays source-over),
  `set_shadow_blur`, `set_shadow_color`, `set_shadow_offset_x`/`y`,
  `set_font`, `create_linear_gradient`, `create_radial_gradient`
  (`CanvasGradient.add_color_stop`), `translate`, `scale`, `rotate`,
  `set_transform`, `transform`, `reset_transform`, `quadratic_curve_to`,
  `bezier_curve_to`, `clip`, `clip_rect`, `clip_path`, `fill_path`,
  `stroke_path`, `CanvasPath2D` (`move_to`, `line_to`, `close_path`, `rect`,
  `arc`, `quadratic_curve_to`, `bezier_curve_to`), `measure_text` (width),
  `fill_text`, `stroke_text`, `draw_image`, `draw_image_scaled`,
  `get_image_data`, `put_image_data`, `to_image`, `to_png_data_uri`;
  `canvas_intrinsic_size(doc, el)`, `canvas_buffer_size(doc, el)` and
  `canvas_data_uri(doc, el)` for the pipeline. Script `canvas.style.width/height`
  expressions of the form `canvas.width / N + "px"` size the layout box while
  the drawing buffer stays at the canvas width/height attributes.
- Semantics/limits: integer pixel rectangles, polygon scanline fill,
  transformed path points rounded to integer pixels before fill/stroke (stroke
  width is not scaled by the matrix; transformed `drawImage` is not scaled),
  one clip rectangle intersected with canvas bounds (`clip()`/`clip_path()`
  use the path bounding box, not an exact path mask), quarter/full `arc()`
  polyline approximation, curves flattened into short segments, nearest-
  neighbour `drawImage`, rectangular `ImageData`. Styles support basic named
  colors, `#rgb`/`#rrggbb`, `rgb()`/`rgba()` and linear/radial gradients.
  Shadows are simple offset/downsampled blur copies for rectangle/path fills
  and fillText only. `lineJoin` miter is approximated by a square dot at the
  vertex; `lineCap` supports butt/round/square. Text uses deterministic 5x7
  bitmap glyphs with `font` px size, no font loading/shaping/metrics beyond
  width. Not implemented: `save`/`restore` (state stack), exact clip paths,
  patterns, `setLineDash`, `arcTo`/`ellipse`/`roundRect`, real font shaping,
  composite blend modes beyond source-over, `ImageData` full constructor
  semantics, animation frames, offscreen canvas, advanced gradient stops,
  animated/repeated script execution.
- Script adapter (explicit limitation): there is no page JavaScript execution
  in the static paint pipeline. `canvas_render_element` tokenizes inline
  script and `on*` attribute text and replays a documented simple subset:
  numeric expressions, `ctx.fillStyle`/`strokeStyle` (strings or tracked
  gradient variables), `lineWidth`, `lineCap`, `lineJoin`, `globalAlpha`,
  `globalCompositeOperation`, shadow/font properties, `fillRect`, `clearRect`,
  `strokeRect`, path calls, `new Path2D()` variables and fill/stroke/clip with
  optional path, transform/clip/text calls, `drawImage` with the first
  `data:image/` URI in the script context and basic gradient creation/
  `addColorStop`. It does not execute general JavaScript, loops, functions,
  DOM queries or timing.
- Dependencies: `raikou.images` for PNG decode/RGBA images. No new allocator
  or ownership rules beyond Blood value/borrow defaults.
- Tests: `canvas_tests.blood` (17) and WPT pixel reftests that use
  engine-rendered canvas references (no `canvas-*` runner shims).
