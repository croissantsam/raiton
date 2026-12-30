# Performance — raiton.selectors

Bench: `bench_match_selector` in `match.blood` (fixed document +
two complex selectors over all elements). Scoped query functions in
`query.blood` use the same matcher; per-iteration selector parse/match
cost is included in `raikou.javascript.bench_dom_bridge` since M4d
slice 4. Baseline 2026-12-26
(`blood bench --samples 5`, arm64): ≈47 µs median per full-tree
match pass, peak RSS 2.0 MiB.

Known cost: sibling/children vectors are rebuilt per compound
evaluation. When style matching profiles hot, cache per-element
sibling lists or parent/children index arrays in the Document and
re-measure (PERFORMANCE_RULES.md before/after protocol).
