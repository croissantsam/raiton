# Contract — raiton.canvas

Status: Implemented (subset), milestone M7. Spec: HTML Canvas 2D.

- Responsibility: RGBA bitmap surface, basic Canvas 2D drawing operations and
  PNG encoding into a data URI consumed by `raiton.layout`/`raiton.paint`.
- Public surface: `Canvas2D.new(width, height)`, `pixel(x, y)`,
  `fill_rect`, `clear_rect`, `stroke_rect`, `begin_path`, `move_to`, `line_to`,
  `arc`, `close_path`, `fill`, `stroke`, `set_fill_style`/`set_stroke_style`,
  `set_fill_gradient`/`set_stroke_gradient`, `set_line_width`,
  `set_global_alpha`, `create_linear_gradient`, `create_radial_gradient`
  (`CanvasGradient.add_color_stop`), `draw_image`, `draw_image_scaled`,
  `get_image_data`, `put_image_data`, `to_image`, `to_png_data_uri`;
  `canvas_intrinsic_size(doc, el)` and `canvas_data_uri(doc, el)` for the
  pipeline.
- Semantics/limits: integer pixel rectangles, polygon scanline fill,
  butt-cap line-segment strokes (round-join-less), quarter/full `arc()`
  polyline approximation, nearest-neighbour `drawImage`, rectangular
  `ImageData`. Styles support basic named colors, `#rgb`/`#rrggbb`,
  `rgb()`/`rgba()` and linear/radial gradients. Not implemented: transforms,
  `save`/`restore`, clipping, shadows, patterns, `lineJoin`/`lineCap`/
  `setLineDash`, text, Bézier curves (`bezierCurveTo`/`quadraticCurveTo`),
  `Path2D`, `arcTo`/`ellipse`/`roundRect`, `createPattern`, `ImageData`
  full constructor semantics, animated/repeated script execution.
- Script adapter (explicit limitation): there is no page JavaScript execution
  in the static paint pipeline. `canvas_render_element` tokenizes inline
  script and `on*` attribute text and replays a documented simple subset:
  numeric expressions, `ctx.fillStyle`/`strokeStyle` (strings or tracked
  gradient variables), `lineWidth`, `globalAlpha`, `fillRect`, `clearRect`,
  `strokeRect`, path calls, `drawImage` with the first `data:image/` URI in
  the script context and basic gradient creation/`addColorStop`. It does not
  execute general JavaScript, loops, functions, DOM queries or timing.
- Dependencies: `raiton.images` for PNG decode/RGBA images. No new allocator
  or ownership rules beyond Blood value/borrow defaults.
- Tests: `canvas_tests.blood` (9) and WPT pixel reftests that now use
  engine-rendered canvas references (no `canvas-*` runner shims).
