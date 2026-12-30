# Contract — raikou.style

Status: IMPLEMENTED (subset). Milestone: M3.
Specs: CSS Cascade 5 (core cascade algorithm), CSS Values 4
(property definitions subset), HTML rendering (UA stylesheet subset).

- Inputs: `raikou.dom.Document`, author `Vec<Stylesheet>`, medium
  name for @media (e.g. "screen"/"print").
- Outputs: `ComputedStyles` — per-node property values addressable
  by interned ids; `get(el, prop)` / `get_text(el, prop)` (serialized
  component list). Every element node receives the full supported
  property set (72 longhands, `supported_properties()`; slice 71 adds
  `content-visibility` with initial `visible`, slice 76 adds `container-type`
  with initial `normal`, slice 80 adds `transform` initial `none`,
  `animation` initial `none`, `animation-delay` initial `0s`); slice 73 computes styles for
  shadow-tree elements via `Document.shadow_including_preorder` and inherits
  direct shadow children from the shadow host; plus any
  custom properties declared on it or inherited. Slice 75 adds
  `compute_pseudo_style(doc, sheets, medium, el, pseudo)`
  (`style_pseudo.blood`) which returns pseudo-element property text for
  supported pseudo-elements (`::first-letter`, `::first-line`, `::before`,
  `::after`). The pseudo style starts from the originating element's computed
  style and applies matching UA/author rules.
- Errors: none in computation (invalid selectors/rules/declarations
  are dropped upstream per CSS error handling; unknown properties
  ignored). Style computation is total over DOM inputs.
- Ownership: ComputedStyles owns the interner and all values;
  Document and stylesheets are borrowed for the call.
- Lifetimes: document lifetime; recompute wholesale after DOM or
  stylesheet mutation (incremental invalidation is future work).
- Allocations: per element per property candidate evaluation;
  values clone on store. Baseline in PERFORMANCE.md.
- Effects: none (pure). Inline `style` attributes are parsed with
  the CSS declaration-list parser (size limits apply upstream).
- Cascade: tiers UA-normal < author-normal < inline-normal <
  author-!important < inline-!important < UA-!important; then
  specificity (match_specificity: most specific *matching* selector
  in the list); then source order (UA sheet, author sheets in
  order, inline position). `all` expands only for CSS-wide keyword
  values and does not affect custom properties.
- Keywords: inherit/initial/unset per spec; revert falls back to
  the UA winner (else unset behavior); revert-layer treated as unset.
- var() substitution IS performed at computed-value time
  (fallbacks, nested var(), graph-based cycle detection;
  guaranteed-invalid customs are stored as absent — see
  KNOWN_LIMITATIONS.md). Deviations: shorthands (except `all`)
  not expanded;
  @media parenthesized conditions treated as true; @supports
  treated as true; @layer ordering ignored; relative font-size/%
  units not resolved (specified values are computed values here).
  Slice 78 expands the `inset` shorthand (1-4 values) into
  top/right/bottom/left in the same cascade slot (`style_shorthand.blood`).
- Stylesheet discovery walks shadow trees (`shadow_including_preorder`), so
  `<style>` and `<link>` elements inside shadow roots are collected in
  shadow-including tree order (slice 78). They are still applied globally,
  not scoped to the shadow tree.
- Container conditions (slice 76, `style_container.blood`): `@container`
  rules are collected by `style_rules.blood` with their prelude stack and
  evaluated per element. Supported conditions are `(width = <px>)`,
  `(width < <px>)`, `(width <= <px>)`, `(width > <px>)` and
  `(width >= <px>)`. The nearest ancestor with `container-type` other than
  `normal` supplies the width, read from its computed `width` value; no
  layout measurement or invalidation cache is used.
- Stylesheet discovery: `document_stylesheets(doc, medium)` collects
  inline `<style>` text and stylesheet `<link>` hrefs;
  `document_stylesheets_with_preferred(doc, medium, preferred)`
  (`default_stylesheets.blood`) additionally filters
  `rel="alternate stylesheet"` links to those whose `title` equals a
  non-empty preferred style sheet set title. External targets are
  returned as hrefs for the caller.
- Required tests: specificity/order/importance battles, keyword
  resolution, inheritance, UA defaults, custom property storage,
  media filtering, nesting, full-set coverage, pseudo-element styles
  (`style_pseudo_tests.blood`), container query width matching
  (`style_container_tests.blood`), inset shorthand expansion, seeded property
  (totality + determinism over random stylesheets).
- Pseudo-element limits (slice 75): no pseudo-element box generation,
  layout or painting; pseudo custom properties and animations are not
  applied; unsupported pseudo-elements fall back to element style in the
  bridge.
- Container query limits (slice 76): only integer px `width` conditions
  are evaluated; no layout-based container size, no `height`, `aspect-ratio`,
  `style()` or scroll queries, no named container selection, and auto or
  non-px widths make the condition false.
- Shorthand limits (slice 78): only `all` (CSS-wide keywords) and `inset`
  are expanded; other shorthands remain unexpanded, and shadow stylesheets
  are not shadow-scoped.
- Animation subset (slice 80, `style_animation.blood`):
  `animation_spec(styles, el, sheets)` parses the single `animation`
  shorthand (first time value is duration; `infinite`, iteration count,
  `alternate`/`alternate-reverse`/`reverse`; last non-keyword ident is the
  keyframes name) and `animation-delay` (first time value, `s`/`ms`).
  `has_keyframes(sheets, name)` checks for a top-level `@keyframes` rule.
  `animation_value_at(sheets, spec, prop, elapsed_ms)` linearly interpolates
  the `from`/`to` (or `0%`/`100%`) frame values for one property, handling
  iteration cycles, `alternate`, `reverse`, infinite and finite iteration
  counts. Numeric and function-wrapped values interpolate the first number
  (`100px` to `400px`, `translateX(100px)` to `translateX(400px)`); other
  values step at the midpoint. Limits: only single `animation` shorthand
  entries (no comma list), linear timing only (other timing functions are
  treated as linear), only `from`/`to`/percentage frame endpoints at 0 and
  1 are used for interpolation, no fill modes, no `animationend`/iteration
  events or `Animation` object linkage, and `animation`/`animation-delay`
  are not expanded into longhands.
- Transition subset (slice 83, `style_transition.blood`):
  `transition_spec(text)` parses a single `transition` shorthand entry
  (property ident, first time value duration, second time value delay,
  `steps(1, ...)` or `step-start` timing flag; returns none when the
  shorthand is empty, `none`, or duration is 0).
  `transition_interpolate(a, b, t)` interpolates the first number in
  numeric or function-wrapped values, treats `none` as 0 with the other
  side's wrapper for `transform`, and formats numbers without trailing
  zeros. `ComputedStyles.set_text` replaces one computed property value.
  Limits: only single shorthand entries, no comma lists, no longhand
  expansion, timing is linear or 0.5 (`steps(1, jump-both)`) only, no
  initial/start values from keyframes or transitions events.

M4d slice 122 (2026-12-29): `style_shorthand.blood` adds single-token
`background: <color>` expansion to `background-color` via
`apply_named_shorthand` (dispatch shared with `inset`). Limits:
multi-token `background` values (images, positions, repeat) are not
expanded.

M4d slice 128-129 (2026-12-29): `compute_styles_for_root(doc, style_root, sheets, medium)` computes styles for arbitrary document roots; `document_stylesheets_with_preferred_root(doc, style_root, medium, preferred)` scopes stylesheet collection to a child document; inline style tests moved to `style_tests.blood` keeping `style.blood` under the size limit.

M3 slice 131: `style_shorthand.blood` also expands `overflow: <x> [<y>]`
into `overflow-x` / `overflow-y` in the same cascade slot (used by paint
clipping stacks). Multi-token `overflow` values beyond one/two keywords
remain unexpanded.

Slice 132: `ComputedStyles.custom_properties` exposes serialized custom properties via `raikou.css.serialize_custom_components`.

Slice 139 (2026-12-29): `compute_styles_for_target(doc, style_root, sheets, medium, target)` computes only the ancestor path to `target`; `getComputedStyle` caches per-element declarations keyed by a JavaScript-side style epoch and dynamic state, invalidated by DOM/attribute/state/event epochs, so unchanged queries return the cached declaration and style changes recompute only the queried ancestor path.
