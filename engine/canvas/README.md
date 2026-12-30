# canvas — raiton.canvas

Canvas 2D bitmap surface and static script adapter (slice 187, subset).

Status: **Implemented (subset)**. Files:
- `canvas.blood`: `Canvas2D` RGBA surface (width/height/pixels), `fillRect`,
  `clearRect`, `strokeRect`, `beginPath`/`moveTo`/`lineTo`/`arc`/`closePath`,
  `fill`/`stroke`, `lineWidth`, `globalAlpha`, solid/gradient
  `fillStyle`/`strokeStyle` (`createLinearGradient`, `createRadialGradient`,
  `addColorStop`), `drawImage`/`drawImageScaled`, `getImageData`/`putImageData`.
- `canvas_color.blood`: basic canvas CSS colors (named subset, `#rgb`/`#rrggbb`,
  `rgb()`/`rgba()`) and gradient sampling.
- `canvas_draw.blood`: path polygon fill, line-segment strokes, rectangle
  strokes and nearest-neighbour image drawing with source-over blending.
- `canvas_png.blood`: PNG encoder (stored-deflate zlib, CRC32/Adler32), base64
  and `Canvas2D.to_png_data_uri`.
- `canvas_script.blood` + `canvas_script_run.blood`: limited static adapter
  that reads inline `<script>` and `on*` attribute text, finds the first
  image data URI, tracks `create*Gradient()` variables and replays simple
  drawing calls/expressions. It is **not** a JavaScript engine.
- `canvas_tests.blood`: 9 unit tests (pixels, alpha, paths, gradients,
  get/putImageData, drawImage scaling, PNG sign/data URI).

Wired into the engine: `raiton.canvas.canvas_intrinsic_size` supplies the
layout size of `<canvas>` without `src` (width/height attributes default
300x150, script `canvas.width/height` overrides, `object-view-box` applies);
`raiton.canvas.canvas_data_uri` supplies the painted image for `<canvas>`
without `src` through the existing `PaintItem.Image` path. See
[CONTRACT.md](CONTRACT.md) and [TESTING.md](TESTING.md).
