# webidl — raiton.webidl

WebIDL parsing and binding construction for DOM/browser APIs.

Status: **IMPLEMENTED (M4d slice 1)** — tokenizer/parser, WebIDL model,
binding table (partials, mixins, includes, dictionaries, enums,
callbacks, namespaces, validation), host-kind type mapping, tests, fuzz
corpus, and `bench_webidl_parse`. The DOM↔JavaScript bridge and WPT
`testharness.js` runner are the remaining M4d slices; WPT `webidl/`
+ `idlharness` remain NOTRUN.

Files: `model.blood` (model, limits), `parser.blood` (tokenizer, parser,
tests, bench), `binding.blood` (binding table, validation, type mapping,
tests). See `CONTRACT.md` for public signatures, grammar subset, limits,
and `KNOWN_LIMITATIONS.md` for grammar/binding gaps.

Tests: inline `test` blocks in `parser.blood` and `binding.blood`;
prefix and adversarial corpora in `tests/fuzz/fuzz_tests.blood`.
Benchmark: `bench_webidl_parse` (~7824 ns/iter, 2.2 MiB, `--samples 3`).
