# Testing — raikou.css

Inline spec-derived tests in `tokenizer.blood` (idents/escapes,
hash id flag, strings, numbers/dimensions, url/bad-url, comments,
unicode-range) and `parser.blood` (rules, bad-declaration recovery,
!important, custom properties, nesting materialization, EOF/CDO/CDC,
serialization stability). Property: `tests/property/` CSS soup test.
Fuzz: `tests/fuzz/` every-prefix test. WPT `css/css-syntax/` suite is
browser-testharness based and NOTRUN until the full WPT runner lands.

Run: `blood test` (filter by test name substring for css tests).
