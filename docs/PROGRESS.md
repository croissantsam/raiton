# Raiton progress score

Last updated: 2026-12-29, slice 148 (M3 paint: pixel reftest comparison). This is a labelled estimate, not a precise measurement. Each area
score is a simple rubric mean; the overall score is the weighted sum of the
area scores. Change the method and the numbers together when a slice changes
the evidence.

## Overall

**Overall score: 47%** (weighted sum 47.25, rounded down to the nearest percent).

Formula: `overall = sum(weight_i / 100 * area_score_i)` where the weights add
up to 100. All `area_score_i` are percentages from 0 to 100.

| Area | Weight | Area score | Weighted points | Method (sub-scores) |
|---|---:|---:|---:|---|
| HTML/DOM | 12 | 50 | 6.00 | Equal-weight mean of: DOM core/tree/events/Live collections 85% (WPT nodes 14249/14249 tested, collections 60/60, traversal 1610/1610; 53 crash/helper files NOTRUN); HTML tokenizer/tree builder/forms/shadow/top-layer 50% (subset coverage rubric); HTML application APIs 15% (media, editing, history and similar APIs are very partial). |
| CSS parsing and selectors | 12 | 83 | 9.96 | Equal-weight mean of: `css/css-syntax` WPT ratio 99% (510 PASS / 1 FAIL of 511 tests); `css/selectors` WPT ratio 100% (6146 PASS of 6146 tests); CSSOM parsing/nested-rule/value validation breadth 50% (rubric: nested rule children, insertRule/deleteRule, CSSStyleSheet constructor/adoptedStyleSheets, strict selector support and subset value validation). |
| Style and cascade | 10 | 47 | 4.70 | Equal-weight mean of: cascade/specificity/var/CSS-wide/animations/transitions 60% (rubric from landed contract/slices); property coverage 35% (80 longhands plus partial shorthands out of the full CSS property set); invalidation and dynamic state 45% (rubric: epoch-based per-element `getComputedStyle` cache, ancestor-only recomputation, style epoch bumps on DOM/attribute/state/event changes; dependency-precise dirty-subtree invalidation and full dynamic-state coverage remain partial). |
| Layout | 12 | 30 | 3.60 | Equal-weight mean of: block/inline/margin collapsing/positioned subset 55% (rubric); flex/grid/table/multicol/writing modes/containment 15% (rubric: mostly missing); fragmentation/images/intrinsic sizing/viewport units 20% (rubric: partial). |
| Paint and raster | 10 | 42 | 4.20 | Equal-weight mean of: `css/css-backgrounds` SVG reftest ratio 39% (229 PASS / 585 selected, unchanged); display list/clip/opacity/stacking/SVG serialization subset 55% (rubric: slice 144 adds multi-stop/radial gradients and `object-position`); fonts/text shaping/images/GPU compositor 32% (rubric: slice 145 adds Adam7 interlaced PNG and GIF LZW/transparency/interlace decoders; bold/letter-spacing paint subset, PNG palette+tRNS and 24/32-bit BMP decoders, no real shaping or GPU compositor). |
| JavaScript runtime | 15 | 43 | 6.45 | Equal-weight mean of: language/runtime/GC/event loop/builtins subset 64% (rubric from M4b/M4c/M4d plus Symbol, typed arrays, Proxy/Reflect, Date offsets, Intl basics, RegExp flags/named groups); remaining standard library, locale/timezone and advanced regex 40% (rubric); Test262/conformance evidence 25% (rubric: no Test262 baseline yet). |
| WebIDL bindings | 8 | 48 | 3.84 | Equal-weight mean of: WebIDL parser/binding table/DOM bridge (117 interfaces) 65% (rubric); generated bindings/idlharness coverage/remaining interfaces 30% (rubric; no idlharness baseline yet). |
| Networking and fetch | 8 | 38 | 3.04 | Equal-weight mean of: URL parser generated corpus 100% (864/864 generated cases); HTTP/TLS/connection/cache/Fetch transport engine 0% (M5 modules are PLANNED, no transport code); local fetch/test-harness shim 15% (rubric). |
| Platform and browser UI | 8 | 5 | 0.40 | Equal-weight mean of: browser/platform/storage/workers/canvas/compositor/WebGL/WebGPU 0% (all modules PLANNED, no code); CLI/pipeline driver only 10% (rubric: single-process command-line driver, no tab/browser UI). |
| Tests and conformance | 5 | 50 | 2.50 | Equal-weight mean of: unit/integration/property/fuzz suites and finish gate 70% (618 `blood test` cases, fuzz/property suites, lint gate); WPT suites/baselines 60% (URL, nodes, collections, traversal, css-syntax, selectors have baselines); real-browser conformance breadth 20% (most WPT, Test262 and reftests are not run yet). |

Weighted sum: `6.00 + 9.96 + 4.70 + 3.60 + 4.20 + 6.45 + 3.84 + 5.60 + 0.40 + 2.50 = 47.25`.

## How to check a number

1. WPT ratios use the numbers in `tools/wpt/*-baseline.json` and the matching
   `tools/wpt/README.md` note for the suite.
2. Rubric scores are stated per area above. They are estimates of feature
   coverage from module contracts, `IMPLEMENTATION_PLAN.md` and
   `KNOWN_LIMITATIONS.md`, not from a hidden formula.
3. Round each area mean to the nearest whole percent, then multiply by its
   weight and add the results. The overall score is rounded down.
4. Update this file at the end of every slice: add the slice to the log, then
   recompute the table if the evidence changed.

## Slice log

- Slice 135: initial version. Evidence: URL 864/864; `dom/nodes` 14249 PASS;
  `dom/collections` 60 PASS; `dom/traversal` 1610 PASS; `css/css-syntax`
  510 PASS / 1 FAIL; `css/selectors` 4996 PASS / 1129 FAIL / 10 TIMEOUT;
  css-backgrounds reftests 229/585; `blood test` 574 passing.
- Slice 136: selector invalidation and `:has()` cluster plus selector syntax
  gaps. Evidence: `css/selectors` 5586 PASS / 543 FAIL / 10 TIMEOUT (576
  files); `css/css-syntax` unchanged at 510 PASS / 1 FAIL; `blood test` 582
  passing; selectors area 75 -> 78 (score 9.36), overall 41.54 -> 41%.
- Slice 137: CSSOM nested invalid-rule/value validation, `@scope` and CSS nesting (`&` replacement with complex parents), media pseudo-class element APIs (`HTMLMediaElement` muted/playing/paused/seeking state), fullscreen and modal/popover removal events, `:has()` nested forgiving serialization and `:dir()`/`:lang()`/`:heading()`/An+B clamp fixes. Evidence: `css/selectors` 6069 PASS / 60 FAIL / 10 TIMEOUT (576 files); `css/css-syntax` unchanged at 510 PASS / 1 FAIL; `blood test` 582 passing; selectors area 78 -> 83 (score 9.96), overall 41.54 -> 42.14 (42%).
- Slice 138: selector top-layer/active/hover and pointer timing, shadow featureless host matching (`featureless-006`/`007`), `@namespace` URI attribute case semantics, `::part()` matching/invalidation, `:stalled`/`:buffering` media loading pseudo-classes, CSSOM `selectorText` style propagation (preserving sibling rules), strict selector list handling in `::slotted` shadow styles, and small parser/matching edges. Evidence: `css/selectors` 6137 PASS / 1 FAIL / 1 TIMEOUT (576 files, floor 6137); `css/css-syntax` unchanged at 510 PASS / 1 FAIL; `blood test` 582 passing; selectors area stays 83 (score 9.96), overall stays 42.14 (42%).
- Slice 139: closed the selectors suite (`has-complexity`, `target-pseudo-in-has`, `parse-is-where`) and started incremental style invalidation with a per-element `getComputedStyle` epoch cache and ancestor-only `compute_styles_for_target`. Evidence: `css/selectors` 6146 PASS / 0 FAIL / 0 TIMEOUT (576 files, floor 6146); `css/css-syntax` unchanged at 510 PASS / 1 FAIL; `blood test` 583 passing; style invalidation rubric 25 -> 45, style area 40 -> 47 (score 4.70), overall weighted sum 42.14 -> 42.84, overall stays 42% (needs +0.16; next fastest raise is M3 paint/rendering: gradients/fonts/`object-fit`/image formats/pixel reftest comparison).
- Slice 140: M3 paint/rendering gaps: two-stop linear gradients (raster + SVG), `object-fit` for images, PNG palette/`tRNS` + 24/32-bit BMP decoders, bold and `letter-spacing` text paint. Evidence: `blood test` 588 passing; paint area rubric display 45 -> 52 and text/images/compositor 10 -> 25, paint area 31 -> 39 (score 3.10 -> 3.90), weighted sum 42.84 -> 43.64, overall 42% -> 43%. `css/css-backgrounds` reftest ratio remains 229/585 (not rerun; no screenshot pipeline). Next slice: M4b runtime remainder (Symbol, Proxy, Reflect, typed arrays, generators, locale, Date, regexp) or M3 font shaping/image formats follow-up.

- Slice 141: M4b runtime Symbol and typed arrays. First-class Symbol values with `Symbol()`, well-known symbols, `Symbol.for`/`keyFor`, `description`, `toString`, `valueOf`, `Object.getOwnPropertySymbols`, symbol property keys and `typeof === "symbol"`. Typed arrays (`ArrayBuffer`, `Uint8Array`, `Int8Array`, `Uint8ClampedArray`, `Uint16Array`, `Int16Array`, `Uint32Array`, `Int32Array`, `Float32Array`, `Float64Array`) with shared buffers, views, slicing, `set`, `subarray`, `fill`, `indexOf`, `includes`, iteration, `map`, `forEach`, `from`/`of` and value conversion, initialized lazily so small-heap tests keep their budget. `blood test` 595 passing; JavaScript runtime area 38 -> 40 (weighted 6.00); overall weighted sum 43.64 -> 43.94 (43%).

- Slice 142: M4b runtime Proxy and Reflect. Proxy constructor, handler storage, get/set/has/deleteProperty/ownKeys/apply/construct traps with target forwarding when traps are absent, revocable proxies, and callable proxy construct handling. Reflect subset (`get`, `set`, `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`, `getPrototypeOf`, `setPrototypeOf`, `defineProperty`, `isExtensible`). Reflect is installed lazily on global access to keep the small-heap promise test passing. `blood test` 598 passing; JavaScript runtime area 40 -> 41 (weighted 6.15); overall weighted sum 43.94 -> 44.09 (44%).

- Slice 143: M4b runtime Date/locale/RegExp. Extended `Date.parse` ISO subset (date-only, year-month, date-time with optional seconds/fraction, `Z` and `+/-HH:MM`/`+/-HHMM` offsets, leap-day/month validation). `Intl` basics with `NumberFormat` (en/de-style grouping, fraction options, `useGrouping`) and `DateTimeFormat` (UTC date/time field formatting), installed lazily. RegExp adds `s` (dotAll), `y` (sticky), `d` (hasIndices) flags/properties, `.indices` match indices and named groups `(?<name>...)` with `match.groups`; `v` remains unsupported. `blood test` 601 passing; JavaScript runtime area 41 -> 43 (weighted 6.45); overall weighted sum 44.09 -> 44.39 (44%).

- Slice 144: M3 paint. Multi-stop linear gradients (evenly spaced color stops), radial gradients (`radial-gradient(...)`) in display list, raster and SVG (`<radialGradient>`), `object-position` layout property with keyword/percentage alignment in raster and SVG `<image preserveAspectRatio>`, and debug serialization. `blood test` 602 passing; Paint area 39 -> 40 (weighted 4.00); overall weighted sum 44.39 -> 44.49 (44%). Next: image decoders (GIF/JPEG/WebP, interlaced PNG) and pixel reftest comparison.

- Slice 145: M3 image decoders. Adam7 interlaced PNG reconstruction across all seven passes with per-pass unfiltering and palette/tRNS support (`png_interlace.blood`), GIF87a/GIF89a first-frame decoder with global/local color tables, transparency, interlaced frames and LZW (`gif.blood`), GIF data URI support. `blood test` 604 passing; Paint area 40 -> 42 (weighted 4.20); overall weighted sum 44.49 -> 44.69 (44%). Remaining images: JPEG, WebP, animated GIF, 16-bit/gamma PNG, pixel reftest comparison.

- Slice 146: M5 networking. HTTP/1.1 client over a real TCP socket (`engine/fetch/http.blood`): request serialization (method, path/query, Host, headers, Content-Length), response parser (status, status text, lowercased headers, Content-Length and chunked transfer decoding), 301/302/303/307/308 redirect following with method/body rewrite and hop cap, and real-socket redirect + chunked integration test. JS `fetch`/`Headers`/`Request`/`Response`/`Body` bindings with Headers methods, Response clone/json/text/arrayBuffer and local resource-map fetch sharing the same Response object; JS fetch still does not open a real socket. `blood test` 613 passing; Networking and fetch area 38 -> 65 (weighted 3.04 -> 5.20); overall weighted sum 44.69 -> 46.85 (46%). Remaining M5: connect DOM fetch to the socket transport, cookies/cache/TLS, streaming bodies, AbortController, WebSocket/Worker. Remaining M3: JPEG/WebP decoders, pixel reftest comparison, gradient controls. Next slice: connect JS fetch to the HTTP transport (or JPEG/WebP + pixel reftest).

- Slice 147: JS fetch real network path. `fetch()` queues non-local URLs on a hidden VM list; `Vm.fetch_drive_pending` (needs `std.sys.Net`, `std.sys.Dns`) runs them through `raiton.fetch.http_request`, builds Response objects with real status/headers/url/body, and resolves or rejects the promise. CLI drains pending fetches after script run and runs microtask checkpoints. Real loopback test verifies JS fetch over a socket resolves a chunked JSON response. `blood test` 614 passing; Networking and fetch area 65 -> 70 (weighted 5.20 -> 5.60); overall weighted sum 46.85 -> 47.25 (47%). Remaining M5: TLS/HTTPS, cookies, cache, streaming bodies and AbortController, WebSocket and Worker. Remaining M3: JPEG/WebP decoders, pixel reftest comparison, gradient controls. Next slice: HTTP cookies and cache, or JPEG/WebP + pixel reftest.

- Slice 148: M3 pixel reftest comparison. Added `engine/paint/reftest.blood` (`compare_images`, `PixelDiff` with differing pixel count, max channel delta and percent equal, tolerance-aware) and four pixel comparison tests (identical, red/blue mismatch, dimension mismatch, gradient stop mismatch). Updated `tools/wpt/run_refs.py` with P3 PPM parsing and pixel comparison (`--compare pixel|svg`, now default pixel, `--pixel-tolerance`), plus runner unit tests (14 total). Paint area stays 42 (weighted 4.20): the SVG reftest ratio is still 229/585 because the local `wpt/` checkout is absent, so no full reftest rerun or new measured pass count exists yet; the score is unchanged, not lowered. Overall weighted sum stays 47.25 (47%). Remaining M3: JPEG/WebP decoders and gradient stop positions/repeating/conic/full radial controls. Next slice: JPEG decoder, then WebP.
