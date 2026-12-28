# style — raiton.style

Style engine: cascade and computed values (CSS Cascade core subset),
consuming DOM trees, CSS stylesheets, and selector matching (§3.2).

Status: Implemented (subset). Origins UA/author/inline with
!important tiers, specificity + source-order tiebreaks, a 68-property
supported longhand set with inherited/initial values (including
`content-visibility`, initial `visible`), CSS-wide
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
`::before`, `::after`).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in `style.blood`
(cascade battles, importance tiers, keywords, custom properties,
media filtering, nesting, full property-set coverage), `style_shadow_tests.blood`,
`style_pseudo_tests.blood` (pseudo style matching and inheritance), plus seeded
property test over random stylesheets.
