# WPT page-script gap (sized note, slice 186)

The static reftest runner paints the document without executing page scripts.
A failing test below needs a script (`<script>`, `reftest-wait`, or a `dom`/`script`
meta flag) to reach its reference state. Counts are failing selected tests in
`css/css-backgrounds/` and `css/css-images/` after slice 185 (raw pooled 931/1094: 480/585 backgrounds, 451/509 images; engine-only 866/1094 after excluding 65 runner-shim-assisted passes: 22 backgrounds, 43 images). The per-group script triage below was done at slice 179; at slice 186 there are 105 failing backgrounds and 58 failing images, and the script-needing subset has not been re-triaged. Slice 185 reduced the animations group from 30 failing to 8 failing by evaluating CSS animations statically at a virtual clock and adding limited runner final-state shims (not JS execution). Slice 186 adds shim tagging and separate engine/shim pass reporting in `tools/wpt/run_refs.py`; shim-assisted passes are not counted in the rubric. The slice 186 table/grid layout work gained 2 box-shadow table-row background tests and lost 1 table-part background-clip test (raw background count +1).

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
