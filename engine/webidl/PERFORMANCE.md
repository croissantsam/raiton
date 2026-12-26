# Performance — raiton.webidl

`bench_webidl_parse` in `parser.blood` tokenizes and parses one fixed
13-definition DOM-like WebIDL fragment (interface Node with constants,
attributes, operations, getter, iterable and a partial interface;
dictionary inheritance; enum; callback).

Baseline (`blood bench --samples 3`, release -O3, Blood 0.0.23,
2026-12-26): ~7824 ns/iteration median (p95 ~7848 ns), peak 2.2 MiB.
Fresh tokenizer output, owned token strings, and model/argument/type
allocations dominate. No optimization attempted; compare on the same
machine. Method and history: `docs/performance/README.md`.
