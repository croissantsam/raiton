# Testing — raiton.canvas

- Unit tests: `engine/canvas/canvas_tests.blood` (16 tests) cover solid
  `fillRect`/`clearRect`/`strokeRect`, `lineWidth`/`globalAlpha`, path
  `beginPath`/`moveTo`/`lineTo`/`closePath`/`fill`/`stroke`, `arc`, linear and
  radial gradients, `getImageData`/`putImageData`, `drawImage` placement and
  2x1 strip scaling (source-axis regression), PNG data URI output, script style width/height expressions keeping buffer size separate from layout size, transforms
  (translate/scale/rotate/setTransform/reset), clip rectangle/path, Path2D
  fill, quadratic/bezier curves, lineCap/lineJoin modes, shadowColor/offset/
  blur, fillText/strokeText/font/measureText, and script adapter replay.
- Pixel comparison: WPT reftests exercise canvas through the paint pipeline;
  references that previously used runner solid-canvas shims are now rendered
  by engine canvas code (`css/css-backgrounds/animations`,
  `css/css-images/object-fit-*canvas`, `object-view-box-*-canvas`). Run
  `python3 tools/wpt/run_refs.py --wpt-dir ./wpt --suite css/css-images/
  --compare pixel --bin ./raikou --report ...` and inspect `engine_passed` vs
  `shim_passed`.
- Runner regression tests: `python3 tools/wpt/test_runner.py`.
