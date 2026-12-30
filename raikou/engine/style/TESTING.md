# Testing — raikou.style

Inline tests in `style.blood`: cascade specificity/inheritance,
(and `default_stylesheets.blood`: alternate stylesheet preferred-title filtering),
!important tiers vs inline, source-order ties, unset/initial/revert,
custom properties + unsubstituted var(), @media medium filtering,
invalid-rule dropping, nested-rule flattening, and full supported
property-set coverage for every element. Seeded property test in
`tests/property/` (random stylesheets over a fixed document:
completeness + determinism). WPT css-cascade/style browser suites:
NOTRUN until the full §7.3 runner lands.
