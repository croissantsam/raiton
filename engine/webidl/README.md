# webidl — raiton.webidl

WebIDL parsing and binding construction for DOM/browser APIs.

Status: **IMPLEMENTED (M4d slices 1–5, bridge slices 6–8)** — tokenizer/parser, WebIDL
model, binding table (partials, mixins, includes, dictionaries, enums,
callbacks, namespaces, validation), host-kind type mapping, snapshot
accessors and the DOM IDL subset source (`dom_idl.blood`, including
MutationObserver/MutationRecord/MutationObserverInit/MutationCallback, ParentNode querySelector/querySelectorAll operations returning NodeList, NodeList/HTMLCollection interfaces, and the inline `on*` event handler attributes on Element/Document)
consumed by the JavaScript host bridge (`engine/javascript/dom_bridge*.blood`),
tests, fuzz corpus, and `bench_webidl_parse`. M4d slice 6 adds a local
testharness/idlharness subset runner (13 local fixture tests pass across
DOM/IDL; 7 idlharness interface checks), and slice 7 adds the inline
`on*` event handler attributes to the DOM IDL subset; upstream WPT
`webidl/` + `idlharness` remain NOTRUN.

Files: `model.blood` (model, limits), `parser.blood` (tokenizer, parser,
tests, bench), `binding.blood` (binding table, validation, type mapping,
accessor snapshots, tests), `dom_idl.blood` (`DOM_IDL` subset source and
binding-table test). See `CONTRACT.md` for public signatures, grammar
subset, limits, and `KNOWN_LIMITATIONS.md` for grammar/binding gaps.

Tests: inline `test` blocks in `parser.blood` and `binding.blood`;
prefix and adversarial corpora in `tests/fuzz/fuzz_tests.blood`.
Benchmark: `bench_webidl_parse` (~7824 ns/iter, 2.2 MiB, `--samples 3`).
