# Performance — raiton.css

Benches: `bench_tokenize_css`, `bench_parse_stylesheet` in module
sources. Baseline 2026-12-26 (`blood bench --samples 5`, arm64):
tokenize ≈1.2 µs, parse ≈4.5 µs on the fixed bench inputs (see
`docs/performance/README.md`).

Known cost: the parser clones tokens on every peek (Token carries
owned strings). A kind-only peek that avoids materializing string
payloads is the first optimization candidate when profiling shows
stylesheet parsing hot; measure before/after per PERFORMANCE_RULES.md.
