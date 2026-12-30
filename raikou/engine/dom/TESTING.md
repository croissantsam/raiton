# Testing — raikou.dom

Inline Blood tests in this module's sources, plus applicable suites in `tests/` (property/fuzz/integration/model where relevant). See root `TESTING_RULES.md`.

- `builder.blood`: small-document build/query, implied `html`/`head`/`body` (fragments, explicit html without head/body, doctype order), serialize round trip, misnested end tag pop, self-closing flag, adjacent text merge, script/style raw serialization, get_attribute.
- `tests/fuzz/fuzz_tests.blood`: adversarial nesting node count includes the 3 implied wrapper nodes (2004 for 2000 nested `<div>` + document root).
- `engine/selectors/match.blood`: `*` and `:lang(en)` counts include the implied `head` element when the document omits it.
- `engine/javascript/dom_bridge_tests.blood`: namespace test covers `getElementsByTagNameNS` (HTML namespace, `*` wildcards, empty namespace -> null), `createElementNS` into a custom namespace, `localName`, `tagName`, `namespaceURI`, and live collection updates after append.
