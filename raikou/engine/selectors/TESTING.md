# Testing — raikou.selectors

Inline tests in `selectors.blood` (structure, validity, An+B,
namespaces, :has relatives), `match.blood` (query counts for
types/classes/ids/attributes/combinators, structural pseudos,
logical/:has/:lang/:link, specificity spec examples,
match_specificity), `query.blood` (scoped queries and `:scope`
for Document/Element roots), and `selector_s47_tests.blood` (attribute
blocks after descendants, `:scope` in `:not`, detached XML `:root`);
`:focus-within` is covered by bridge dialog/shadow WPT tests and inline
bridge slice 48 tests.
Seeded property test in `tests/property/`
(random selector strings: parse-or-fail cleanly, deterministic
matching against a fixed document). WPT `selectors/` is a browser
suite: NOTRUN until the full §7.3 runner lands.
