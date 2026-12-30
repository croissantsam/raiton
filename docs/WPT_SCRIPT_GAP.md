# WPT page-script gap (sized note, slice 189)

The static reftest runner paints the document without executing page scripts.
A failing test below needs a script (`<script>`, `reftest-wait`, or a `dom`/`script`
meta flag) to reach its reference state. Counts are failing selected tests in
`css/css-backgrounds/` and `css/css-images/` after slice 189 (raw pooled 938/1094: 481/585 backgrounds, 457/509 images; engine-only 903/1094 after excluding 35 runner-shim-assisted passes: 10 backgrounds, 25 images; +5 image gradient passes, 0 lost). The exact JS/DOM engine needs are in `docs/JS_ENGINE_NEEDS.md`; slice 189 left the static script handling unchanged and added no shims. The per-group script triage below was done at slice 179; at slice 186 there are 105 failing backgrounds and 58 failing images, and the script-needing subset has not been re-triaged. Slice 185 reduced the animations group from 30 failing to 8 failing by evaluating CSS animations statically at a virtual clock and adding limited runner final-state shims (not JS execution). Slice 186 adds shim tagging and separate engine/shim pass reporting in `tools/wpt/run_refs.py`; shim-assisted passes are not counted in the rubric. Slice 187 removes the canvas solid/drawImage/quadrant shims (the engine now renders those references with the Canvas 2D module and a documented static script adapter) and inlines external scripts, reducing shim-assisted passes from 65 to 35 and raising engine-only passes from 866 to 898 (+32).

| Suite / failing group | What fails | Script-needing tests |
|---|---|---:|
| backgrounds: animations | CSS animation/transition timing, reftest-wait screenshots | 8 (was 30 at slice 184) |
| backgrounds: background-size | DOM/style changes and scripted scroll/canvas setup | 17 |
| backgrounds: background (misc) | body/canvas propagation and DOM mutation timing | 12 |
| backgrounds: other | scripted focus/selection/pseudoclass setup | 9 |
| backgrounds: gradients | scripted currentColor/repaint setup | 5 |
| backgrounds: background-clip | scripted border-area/text state | 1 |
| **Backgrounds subtotal (of 188 failing at slice 179)** | | **74** |
| images: other (image-orientation, image-set, object-view-box, contain-intrinsic-size, SVG/CORS/blob/data) | CORS/blob/data fetches, redirects, dynamic image/source changes | 24 |
| **Images subtotal (of 239 failing at slice 179)** | | **24** |
| **Total script-needing failing tests** | | **98** |

This is a sized later piece: a script-capable WPT runner plus DOM timing/CORS
support is needed before these tests can be measured honestly. Do not solve it
inside the static paint runner by special-casing paths.
