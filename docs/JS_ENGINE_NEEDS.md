# JS/DOM engine needs from the WPT failures (slice 189)

This is the exact list of JavaScript/DOM capabilities the WPT suites still
need from `engine/javascript` and its DOM bindings. No new runner shims were
added in slice 189. The canvas static script adapter in
`engine/canvas/canvas_script_run.blood` is not a JavaScript engine; it only
replays a small subset of inline canvas calls.

## Measured starting point

- `wpt/html/canvas/` (limit 100, testharness runner):
  - 100 files selected, 110 tests total, **0 PASS / 110 FAIL**.
  - 73 files end in `ERROR: error: JavaScript execution failed` (the CLI
    reports `error: JavaScript syntax error` or `error: JavaScript execution
    failed` without a line/column or feature name).
  - 27 files execute far enough to run tests and fail with 110 `TypeError`
    assertions (`canvas.getContext` / context APIs are missing or return
    undefined).
- Remaining `css/css-backgrounds/` + `css/css-images/` failures that execute
  page script or wait for `reftest-wait` need the DOM/event/fetch items below;
  the rendering-only remainder does not need JavaScript.

## 1. JavaScript runtime features needed to execute WPT tests

The local testharness subset (`tools/wpt/harness/testharness.js`,
`wpt/html/canvas/resources/canvas-tests.js`), external test scripts and
`html/canvas/` tests use these language/runtime features. Missing syntax or
built-ins currently collapse to the opaque `JavaScript execution failed`.

- Language: `let`/`const` block scope, arrow functions, template literals
  (including nested `${}` expressions), default parameters, destructuring,
  rest/spread, computed properties, getters/setters, `try`/`catch`/`finally`,
  `throw`, `new`, `instanceof`, `in`, `delete` (configurable globals),
  `typeof` and optional method guards (`if (ctx.fillText)`).
- Functions/objects: closures, higher-order callbacks, `Function.prototype.call`
  /`apply`/`bind`, `Object.defineProperty`, `Object.getOwnPropertyDescriptor`,
  `Object.create`, `Object.keys`, `Object.prototype.hasOwnProperty`,
  enumerable/prototype lookup, configurable `window` properties
  (`delete window.CanvasRenderingContext2D` must work).
- Async/event loop: Promise creation and `.then` chains, microtask draining
  before process exit, `async_test`/`promise_test` callbacks, `t.step`/`t.done`,
  `setTimeout`/`clearTimeout`, `queueMicrotask`, `requestAnimationFrame` /
  `cancelAnimationFrame` (two nested rAF callbacks, virtual or real clock),
  `requestIdleCallback` where testharness uses it.
- Built-ins used by harness/tests: `Error` with `name`/`message`, `JSON.stringify`,
  `Array.isArray`, `Array.prototype.slice/map/forEach/indexOf/includes/join`,
  `String` methods (`slice`, `split`, `indexOf`, `toLowerCase`, `trim`),
  `Math.max/min/abs/floor/ceil`, typed arrays `Uint8ClampedArray`,
  `Float32Array`, `Uint8Array`, `ArrayBuffer`, `DataView`, and `Promise`.
  `Proxy`/`Reflect`/`Symbol`/`Map`/`Set`/`WeakMap`/`WeakSet` are needed by
  `idlharness.js` and object/interface-property tests.
- Dynamic code: `eval`/`Function` for generated tests and `cid`/`descriptor`
  helpers; errors must report file, line/column and missing feature instead of
  a generic execution failure.
- Module/script loading: execute inline and external classic scripts in
  document order. `type="module"` tests are currently a runner-side
  `RunnerError`; module scripts, `import`/`export` and promise-ordered module
  evaluation are needed for the `.window.js`/`.any.js` and module canvas tests.

## 2. DOM and Web IDL bindings needed by `html/canvas/`

- `window`/global: `CanvasRenderingContext2D`, `HTMLCanvasElement`,
  `OffscreenCanvas`, `ImageData`, `Path2D`, `DOMMatrix`/`DOMMatrix2DInit`,
  `CanvasGradient`, `CanvasPattern`, `ImageBitmap`, `createImageBitmap`, and
  `window.getComputedStyle`. Interfaces must be constructors on `window` with
  configurable/deleteable properties and correct prototypes for IDL tests.
- DOM: `document.createElement("canvas")`, `createElementNS`,
  `getElementById`, `querySelector`, `body.appendChild`, `canvas.width` /
  `canvas.height` IDL attributes (unsigned long reflection, setting width or
  height resets the 2D context state), `canvas.getAttribute`/`setAttribute`,
  `style`/`getComputedStyle`, `classList`, `textContent`/`innerHTML`, event
  listeners (`addEventListener`/`removeEventListener`/`dispatchEvent`) and
  `Event`/`CustomEvent` objects.
- Canvas host binding: `canvas.getContext("2d", options)` returns a live
  `CanvasRenderingContext2D` wrapper over `raiton.canvas.Canvas2D` (not a stub).
  Repeated `getContext("2d")` returns the same object; wrong context type or
  extra arguments returns `null`; context `canvas` property points back to the
  element. Support `colorSpace`, `colorType` (`float16`), `pixelFormat`
  (`rgba-float16`) options or explicitly reject them per IDL.
- Full Canvas 2D surface reachable from JS: `save`/`restore` state stack;
  `fillStyle`/`strokeStyle` (CSS colors, `CanvasGradient`, `CanvasPattern`);
  `globalAlpha`, `globalCompositeOperation` (all Porter-Duff and blend values),
  `lineWidth`, `lineCap`, `lineJoin`, `miterLimit`, `setLineDash`/
  `getLineDash`, `lineDashOffset`, `font`, `textAlign`, `textBaseline`,
  `direction`, `shadowColor`, `shadowBlur`, `shadowOffsetX/Y`, `filter`,
  `imageSmoothingEnabled`; `beginPath`, `closePath`, `moveTo`, `lineTo`,
  `quadraticCurveTo`, `bezierCurveTo`, `arc`, `arcTo`, `ellipse`, `rect`,
  `roundRect`, `fill`, `stroke`, `clip`, `clearRect`, `fillRect`, `strokeRect`,
  `translate`, `scale`, `rotate`, `transform`, `setTransform`, `resetTransform`,
  `getTransform`, `drawImage` (image/canvas/video/ImageBitmap with source and
  destination rectangles), `createLinearGradient`, `createRadialGradient`,
  `createConicGradient`, `createPattern`, `getImageData`, `putImageData`,
  `createImageData`, `ImageData` constructor and pixel array (`Uint8ClampedArray`
  for `rgba-unorm8`, float data for `rgba-float16`), `fillText`, `strokeText`,
  `measureText`, `isPointInPath`, `isPointInStroke`, `toDataURL`, `toBlob`,
  `Path2D` constructor (`new Path2D()`, `new Path2D(path)`, `new Path2D(d)`)
  with all path methods, and `OffscreenCanvas`/`OffscreenCanvasRenderingContext2D`
  (`transferToImageBitmap`, `convertToBlob`).
- Script-visible canvas resets: setting `canvas.width`/`height` clears pixels,
  resets transform/clip/state defaults and fires no stale cached bitmap; the
  paint pipeline must invalidate and re-rasterize after DOM/style mutation.
- Canvas comparison tests also use `DOMMatrix` (`toFloat32Array`,
  `is2D`, `multiply`, `inverse`, `translate/scale/rotate`),
  `structuredClone`/serialization for ImageData, and `CSS.supports`/CSS color
  serialization (`color(srgb ...)`, `rgba(...)`) in `canvas-css-random.html`
  and `color.window.js`.

## 3. DOM/event/CSS needs from the CSS background/image script failures

- `reftest-wait`: run queued rAF/setTimeout callbacks and microtasks, then
  notify the runner when `document.documentElement.classList` removes
  `reftest-wait`; the static runner must not guess final state.
- DOM mutation in tests: `element.style.<prop> = ...`, `setAttribute`,
  `classList`, `appendChild`/`removeChild`, `innerHTML`, `focus()`/`blur()`,
  `scrollTop`/`scrollLeft` assignment and layout reflow after mutation.
- CSSOM/invalidation: setting a property on a parent invalidates descendants
  using `currentColor`, `color-mix()`, custom properties and relative colors;
  `getComputedStyle` reflects the post-script value; visited-link state and
  pseudo-element invalidation work for the `*-currentcolor-*` and `*-repaint`
  tests.
- CSS transitions/animations/Web Animations API: finish transitions and
  keyframe animations at the test clock, including delay, additive/fallback
  keyframes, pseudo-element animations, `animationend`/`transitionend` events,
  and `element.getAnimations()` where used by `css/css-backgrounds/animations/`
  and `invalidation/` tests.
- Images/fetch: `Image`/`HTMLImageElement` load events, `srcset`/`sizes`,
  `new URL(..., base)`, cross-origin fetch with `fetch()`/XHR, `Blob`/`URL.createObjectURL`,
  `FileReader`, `createImageBitmap`, SVG view-fragment loading, and image
  decode callbacks. Tests that need network/CORS (image-orientation cross-origin,
  object-view-box, image-set) cannot pass until fetch/CORS and image loading
  are wired to the DOM.

## 4. Runner-facing error contract

To separate runtime gaps from test failures, `raiton js` should return a
structured error (name, message, source file, line/column, missing syntax or
binding). `testharness.js` already reports assertion failures as JSON; a
syntax/runtime failure before the harness starts must remain `ERROR`, while a
missing DOM method inside a test is a normal `FAIL`. This keeps the canvas
rubric honest and lets the next slice measure each JS/DOM capability as it
lands.
