# Testing (planned) — raikou.fetch

No tests until implementation begins. Required at promotion: unit tests, relevant WPT suite (`tests/wpt/`), regression tests per bug found. See `TESTING_RULES.md`.

Slice 146 tests: `engine/fetch/http_tests.blood` covers chunked decode, response parse, request serialization, and a real loopback socket redirect + chunked round trip. `engine/javascript/dom_bridge_fetch_tests.blood` covers Headers, Request, Response clone/json/arrayBuffer and local-resource fetch. 613 tests total.
