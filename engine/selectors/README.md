# selectors — raiton.selectors

Selector parser, matcher, and specificity (Selectors Level 4),
consuming DOM trees and CSS rule preludes (§3.2).

Status: Implemented (subset). Parser covers type/universal with
namespace prefixes, class/id/attribute selectors, combinators,
structural pseudo-classes incl. `:nth-*` with `of S`, logical
pseudo-classes `:not`/`:is`/`:where`/`:has`, `:lang`/`:dir`,
:link-family, basic form-state pseudo-classes, and pseudo-elements
(parsed; element matching false). Dynamic-state pseudo-classes
parse as valid but match false (no browsing context yet).

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in
`selectors.blood` (parsing, An+B microsyntax, namespaces) and
`match.blood` (query counts, structural/logical pseudos,
specificity spec examples), plus seeded property test.
