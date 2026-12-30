# Performance — raikou.dom

`bench_dom_build` in `builder.blood`, `bench_mutations` in
`mutations.blood`, `bench_dispatch` in `events.blood`, `bench_range` in
`range.blood`.

Baselines: `docs/performance/README.md`. Method: `blood bench` (see `PERFORMANCE_RULES.md`).

Latest `blood bench -k dom_build --samples 3` (2026-12-26, after
slice 12 element namespace field): median ~1197.4 ns/iter, p95 ~1295.4,
peak 1.9 MiB (after slice 11 implied `html`/`head`/`body` it was
~1199.2 ns/iter/1.9 MiB; docs/performance table previously 1899.1
ns/iter, 2.0 MiB). The builder now interns the HTML namespace id per
element token. High run-to-run variance; no optimization attempted.
