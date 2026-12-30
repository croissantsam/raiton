# Testing — raiton.canvas

- Unit tests: `engine/canvas/canvas_tests.blood` (9 tests) cover solid
  `fillRect`/`clearRect`/`strokeRect`, `lineWidth`/`globalAlpha`, path
  `beginPath`/`moveTo`/`lineTo`/`closePath`/`fill`/`stroke`, `arc`, linear and
  radial gradients, `getImageData`/`putImageData`, `drawImage` placement and
  2x1 strip scaling (source-axis regression), and PNG data URI output.
- Pixel comparison: WPT reftests exercise canvas through the paint pipeline;
  references that previously used runner solid-canvas shims are now rendered
  by engine canvas code (`css/css-backgrounds/animations`,
  `css/css-images/object-fit-*canvas`, `object-view-box-*-canvas`). Run
  `python3 tools/wpt/run_refs.py --wpt-dir ./wpt --suite css/css-images/
  --compare pixel --bin ./raiton --report ...` and inspect `engine_passed` vs
  `shim_passed`.
- Runner regression tests: `python3 tools/wpt/test_runner.py`.
