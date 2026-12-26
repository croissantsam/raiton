# Testing — raiton.selectors

Inline tests in `selectors.blood` (structure, validity, An+B,
namespaces, :has relatives) and `match.blood` (query counts for
types/classes/ids/attributes/combinators, structural pseudos,
logical/:has/:lang/:link, specificity spec examples,
match_specificity). Seeded property test in `tests/property/`
(random selector strings: parse-or-fail cleanly, deterministic
matching against a fixed document). WPT `selectors/` is a browser
suite: NOTRUN until the full §7.3 runner lands.
