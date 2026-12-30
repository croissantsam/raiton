# Contract — raikou.layout

Status: IMPLEMENTED (subset). Milestone: M3.
Specs: CSS 2.1 §8.3.1 (margin collapsing), §9.2 box generation,
§9.4 inline formatting, §10.3.3/10.6 block width/height (subset);
CSS Display Box Generation basics.

- Inputs: `raikou.dom.Document`, `raikou.style.ComputedStyles`,
  viewport width (i64 px). Layout is integer-px throughout.
- Outputs: `LayoutTree` box arena; rects are border-boxes.
  `find_by_element` returns block/inline/text-fragment boxes for an
  element (text fragments carry their innermost element id). Consumers:
  paint display lists and (slice 69) `Element.getBoundingClientRect()`
  through the JavaScript DOM bridge.
- Errors: none — layout is total (invalid/unknown values fall back
  per documented rules; display:none subtrees generate no boxes;
  display:contents elements generate no own box and their children are
  flattened into the parent item stream in tree order).
- Ownership: tree owns boxes/strings; free function of inputs.
- Lifetimes: document lifetime; recomputed wholesale (no
  incremental invalidation yet).
- Allocations: box arena + strings; horizontal resolution and
  effective margins are recomputed per element per query (known
  cost, see PERFORMANCE.md).
- Effects: none (pure).
- Model simplifications (documented deviations):
  - `display: contents` flattens children into the parent item stream;
    the contents element itself has no box. The root element still gets
    a root block box even when it has `display: contents`.
  - `content-visibility: hidden` skips child layout and gives an automatic
    height of 0; an explicit height stays in effect. `content-visibility:
    auto` is treated as visible (no intersection observation yet).
  - Text measurement stub: char width = font-size/2 px, line-height
    normal = 1.25×font-size, absolute-size keyword table per CSS2.1
    suggestions; em/% font-size resolves against parent font size.
    Real font shaping replaces this behind the same functions.
  - Percent heights treated as auto (containing-block height is
    indefinite in this model); percent margins/padding resolve
    against containing-block width per spec.
  - Inline margins/padding/borders ignored for inline boxes.
  - `position: absolute` children are out of normal flow and, with
    `inset: 0`, fill the padding box of the nearest positioned ancestor
    (`position` not `static`); nested absolute boxes recurse. Only direct
    absolute children of positioned ancestors are placed and each placed
    box is linked into its parent box's children (M3 slice 131, so paint
    and hit testing traverse absolute boxes). Other
    position/float/overflow/clear values do not affect layout except
    `position: relative`/`absolute` establishing a containing block;
    table-internal displays are laid out as plain blocks.
  - Shadow hosts lay out their shadow-root children instead of light
    children when the shadow root has no `<slot>`; if it has a `<slot>`,
    light children are laid out directly as a simplified fallback (no slot
    box or distribution geometry).
  - Used border width is 0 when the style is none/hidden; invalid
    length keywords fall back to 0 rather than dropping the
    declaration (cascade-level invalidity is not revisited here).
- Invariants: root box width equals viewport width; all rect
  widths/heights are >= 0; layout is deterministic for equal inputs
  (property-tested).
- Required tests: hand-computed rects for stacking/collapsing/
  centering/clamps/wrapping/display:none/inline fragments; seeded
  property test; bench_layout baseline.

M4d slice 122 (2026-12-29): `layout.blood` adds `LayoutTree.hit_test`
(point hit walk over laid-out element boxes, last child first) consumed
by the JS bridge testdriver pointer actions and hover/active refresh.

M4d slice 124 (2026-12-29): `layout_dimensions.blood` splits computed
length resolution from `layout.blood` and adds `img` `width`/`height`
attribute hints (non-negative integer pixels) when the computed CSS
dimension is `auto`. `layout.blood` stays under the 1000-line limit.

## Slot-aware flat-tree child selection (slice 126)

`layout_children_of` returns a slot's assigned nodes (else fallback children), and for a shadow host with slots returns only light children assigned to a slot; slotless hosts keep laying out shadow root children. This hides unslotted, manual-slotting and hidden-host descendants while preserving inline/float layout inside shadow trees.

Slice 127 adds fallback shadow-root content layout when a host with slots has no assigned light children.

M4d slice 129 (2026-12-29): `layout_document_root(doc, doc_id, styles, viewport_width)` lays out any document root by arena id (used for child iframe documents); `layout_document` delegates with `doc.root()`.

Slice 187: table layout adds border-spacing (separate model), border-collapse spacing removal, rowspan occupancy/stretching and top/bottom captions; grid layout adds grid-template-rows, grid-column/grid-row explicit lines and spans, and auto-placement that avoids occupied cells (`layout_grid_place.blood`). Slice 188 adds collapsed-border painting (shared borders painted once, wider adjacent border wins; simplified corners/table conflict), cell vertical-align (top/middle/bottom), grid-template-areas with named grid-area items/spans, justify-content/align-content (center/end/space-*), and justify-items/align-items (center/end; stretch limited to auto block sizing). Named lines, negative lines, dense packing, per-item justify-self/align-self overrides and subgrid remain out of scope.
