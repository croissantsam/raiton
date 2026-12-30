# style — raiton.style

Style engine: cascade and computed values (CSS Cascade core subset),
consuming DOM trees, CSS stylesheets, and selector matching (§3.2).

Status: Implemented (subset). Origins UA/author/inline with
!important tiers, specificity + source-order tiebreaks, a 73-property
supported longhand set with inherited/initial values (including
`content-visibility`, initial `visible`, `container-type`, initial
`normal`, the animation properties `transform`, `animation` and
`animation-delay`, and `transition`), CSS-wide
keywords (inherit/initial/unset/revert), var() substitution with
fallbacks and cycle detection, `all` shorthand expansion for
CSS-wide keywords, custom properties (stored + inherited),
@media medium filtering, CSS nesting
flattened via :is(parent) substitution, and a built-in UA stylesheet.
Slice 45 adds `default_stylesheets.blood` with
`document_stylesheets_with_preferred`, which activates titled alternate
stylesheet links for a preferred style sheet set title. Slice 71 moves the
property table to `style_props.blood` and adds `content-visibility`. Slice 73
walks shadow trees in `compute_styles` (`shadow_including_preorder`) and
inherits directly from the shadow host for direct shadow children. Slice 75
adds `style_pseudo.blood` (`compute_pseudo_style`, `pseudo_element_supported`)
for pseudo-element style values (`::first-letter`, `::first-line`,
`::before`, `::after`). Slice 76 moves rule collection to `style_rules.blood`
(shrinking `style.blood`) and adds `style_container.blood`: `@container` width
conditions match against the nearest ancestor with a non-`normal`
`container-type`, using that ancestor's computed `width` value. Slice 78
moves `ComputedStyles.get`/`get_text` to `style_computed.blood`, expands the
`inset`, single-value `background`, and `overflow` shorthands in
`style_shorthand.blood`, and collects `<style>`/`<link>`
sheets through shadow roots (`shadow_including_preorder`). Slice 80 adds
`style_animation.blood`: `@keyframes` lookup, `animation` shorthand timing
parsing, and linear interpolation of numeric and function-wrapped values at
a virtual-clock time (`animation_spec`, `has_keyframes`,
`animation_value_at`). Slice 83 adds `style_transition.blood`:
transition shorthand parsing (`transition_spec`) and
`transition_interpolate` (reusing the animation interpolation, with trailing
zeros trimmed and `none` treated as identity for `transform`).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in `style.blood`
(cascade battles, importance tiers, keywords, custom properties,
media filtering, nesting, full property-set coverage), `style_shadow_tests.blood`,
`style_pseudo_tests.blood` (pseudo style matching and inheritance),
`style_container_tests.blood` (`@container` width matching),
`style_animation.blood` (shorthand/keyframe interpolation),
`style_transition.blood` (transition shorthand and interpolation),
`layout_abs_tests.blood` (inset expansion cross-check), plus seeded
property test over random stylesheets.

Slice 134 adds `outline` shorthand expansion to `outline-color/style/width` (`style_shorthand.blood`), these three computed properties (`style_props.blood`), UA `:focus-visible { outline: auto }`, and `@supports` condition evaluation (`not`/`and`/`or`, `selector()`, known property checks) in `style_rules.blood`.
Slice 138: stylesheet shadow scope (`scope_root`) with scoped rule filtering and `::slotted` light-element/assigned-slot allowance (`style.blood`, `style_pseudo.blood`, `style_rules.blood`, `parser.blood`); `@namespace` resolution per stylesheet; `content` property; featureless enforcement only for shadow-scoped rules; CSSOM `selectorText` propagation through style source rewrite.

Slice 140: adds the `object-fit` property definition (`fill` initial) consumed by paint.

Slice 139: `style_target.blood` adds ancestor-path-only `compute_styles_for_target` for queried elements; `getComputedStyle` caches declarations per element keyed by a style mutation/state epoch so unchanged reads do not recompute, and style-affecting DOM, attribute, focus/hover/active, fullscreen, location, custom-element and event updates bump the epoch to invalidate. Root `compute_styles` remains wholesale for layout/paint; selector-dependency dirty-subtree tracking is future work.

Slice 184 adds `style_generated.blood` (`compute_generated_pseudos`, synthetic `::before`/`::after` node ids inheriting from their owner, gated by non-empty `content`), `ComputedStyles.pseudo_owners` with `pseudo_name_of`/`is_pseudo_id`/`pseudo_children_ids`, and the initial `mask-image` property.

Slice 185 adds `style_animation_apply.blood`, `style_animation_color.blood`, `style_animation_run.blood`: static CSS animation evaluation at a 250 ms virtual clock, with `cubic-bezier()`/`steps()`/ease easing, keyframe segments, per-keyframe timing, `var()`/`currentcolor` substitution, premultiplied color interpolation, multiple animation fallback/order and animation longhand properties. Documented limits: no transitions, no WAAPI timeline, no additive/accumulate keyframes, no hsl/oklch interpolation.

Slice 186 adds grid-related property definitions (`grid-template-columns`, `grid-template-rows`, `gap`, `row-gap`, `column-gap`; property count 118). Slice 187 adds grid placement definitions (`grid-column-start`, `grid-column-end`, `grid-row-start`, `grid-row-end`, `grid-column`, `grid-row`; property count 124).
