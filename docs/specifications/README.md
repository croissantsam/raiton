# Specifications index

Work is spec-first (§2.3). Primary references and their WPT suites:

| Area | Specification | WPT |
|---|---|---|
| URL | https://url.spec.whatwg.org/ | `url/` (urltestdata.json) |
| HTML | https://html.spec.whatwg.org/ | `html/` |
| DOM | https://dom.spec.whatwg.org/ | `dom/` |
| Fetch | https://fetch.spec.whatwg.org/ | `fetch/` |
| CSS | https://drafts.csswg.org/ (Syntax, Cascade, Selectors, ...) | `css/` |
| JavaScript | ECMA-262 17th ed (ES2026), https://tc39.es/ecma262/ | Test262 `test/language/` (NOTRUN until JS runner exists) |

Per-module spec citations live in `engine/<module>/CONTRACT.md`.
Reference copies used during development are fetched on demand and
not committed (generate via the URLs above).
