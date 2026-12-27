# Performance baselines

Method: `blood bench --samples 9` (release -O3), Darwin arm64,
Blood 0.0.23, 2026-12-26. Median ns/iteration; re-run before comparing.
Runs vary (a --samples 3 run the same day measured dom at 1463 ns);
treat single small-sample numbers as approximate.

| Benchmark | Median ns/iter | Peak RSS |
|---|---:|---:|
| raiton.memory.bench_arena_alloc | 17.7 | 1.9 MiB |
| raiton.html.bench_tokenize | 765.6 | 1.9 MiB |
| raiton.url.bench_parse_url | 2270.7 | 2.0 MiB |
| raiton.css.bench_tokenize_css | 1205.5 | 2.0 MiB |
| raiton.selectors.bench_match_selector | 47463 | 2.0 MiB |
| raiton.style.bench_compute_styles | 716938 | 2.9 MiB |
| raiton.layout.bench_layout | 2359375 | 2.7 MiB |
| raiton.paint.bench_paint_display_list | 308159 | 2.7 MiB |
| raiton.dom.bench_dispatch | 3006 | 1.9 MiB |
| raiton.dom.bench_mutations | 79977 | 4.6 MiB |
| raiton.dom.bench_range | ~751 (--samples 3) | 2.0 MiB |
| raiton.css.bench_parse_stylesheet | 4547.4 | 2.0 MiB |
| raiton.dom.bench_dom_build | 1197.4 | 1.9 MiB |
| raiton.javascript.bench_lex_js | ~26336 (`--samples 3`) | 2.2 MiB |
| raiton.javascript.bench_parse_js | ~36090 (`--samples 3`) | 2.3 MiB |
| raiton.javascript.bench_value_ops | ~178.9 (`--samples 3`) | 2.1 MiB |
| raiton.javascript.bench_runtime_gc | ~3466 (`--samples 3`) | 2.2 MiB |
| raiton.javascript.bench_compile_js | ~17438 (`--samples 3`) | 2.4 MiB |
| raiton.javascript.bench_eval_js | ~95708 (`--samples 3`) | 3.0 MiB |
| raiton.javascript.bench_regexp_js | ~222.9 (`--samples 3`) | 2.1 MiB |
| raiton.javascript.bench_auto_gc_js | ~4580958 (`--samples 3`) | 4.3 MiB |
| raiton.javascript.bench_builtin_js | ~219439 (`--samples 3`) | 3.5 MiB |
| raiton.javascript.bench_stdlib_js | ~127316 (`--samples 3`) | 3.4 MiB |
| raiton.javascript.bench_iter_js | ~482120 (`--samples 3`) | 3.9 MiB |
| raiton.javascript.bench_destructure_js | ~610359 (`--samples 3`) | 4.3 MiB |
| raiton.javascript.bench_promise_js | ~137333 (`--samples 3`) | 4.0 MiB |
| raiton.javascript.bench_weak_js | ~117530 (`--samples 3`) | 3.6 MiB |
| raiton.javascript.bench_dom_bridge | ~101977 (`--samples 3`) | 44.9 MiB |
| raiton.webidl.bench_webidl_parse | ~7824 (`--samples 3`) | 2.2 MiB |

Notes: workloads are fixed small inputs in each `bench_*` function
(see module sources). `bench_parse_url` includes serialization.
Optimization claims require before/after interleaved runs (§6.3);
record dated entries here when they happen. CI runs a smoke pass only.
