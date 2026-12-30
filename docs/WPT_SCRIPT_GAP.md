# WPT page-script gap (sized note, slice 179)

The static reftest runner paints the document without executing page scripts.
A failing test below needs a script (`<script>`, `reftest-wait`, or a `dom`/`script`
meta flag) to reach its reference state. Counts are failing selected tests in
`css/css-backgrounds/` and `css/css-images/` after slice 179 (pooled 667/1094).

| Suite / failing group | What fails | Script-needing tests |
|---|---|---:|
| backgrounds: animations | CSS animation/transition timing, reftest-wait screenshots | 30 |
| backgrounds: background-size | DOM/style changes and scripted scroll/canvas setup | 17 |
| backgrounds: background (misc) | body/canvas propagation and DOM mutation timing | 12 |
| backgrounds: other | scripted focus/selection/pseudoclass setup | 9 |
| backgrounds: gradients | scripted currentColor/repaint setup | 5 |
| backgrounds: background-clip | scripted border-area/text state | 1 |
| **Backgrounds subtotal (of 188 failing)** | | **74** |
| images: other (image-orientation, image-set, object-view-box, contain-intrinsic-size, SVG/CORS/blob/data) | CORS/blob/data fetches, redirects, dynamic image/source changes | 24 |
| **Images subtotal (of 239 failing)** | | **24** |
| **Total script-needing failing tests** | | **98** |

This is a sized later piece: a script-capable WPT runner plus DOM timing/CORS
support is needed before these tests can be measured honestly. Do not solve it
inside the static paint runner by special-casing paths.
