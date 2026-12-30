# External JavaScript benchmarks

Reproducible ARM64 run of published JavaScript suites against Raikou and Node
(V8) on the same machine:

- Octane 2.0 (`chromium/octane` @ `570ad1ccfe86e3eecba0636c8f932ac08edec517`)
- JetStream 2.2 (`WebKit/JetStream` @ `332d8ee1e4d5c40d9492c56f6865e64a9525ee9f`)
- Speedometer 3.1 (`WebKit/Speedometer` @ `1386415be8fef2f6b6bbdbe1828872471c5d802a`)
- Mozilla Kraken 1.1 (`vvuk/kraken` @ `a7b62c46e3d8aa8311e1e1949d23aa3e71d0bb07`, tests/kraken-1.1)

```sh
# Build the native ARM64 Raikou binary first, then:
node benchmarks/external/run.js --raikou raikou/raikou --reps 1
```

The runner fetches each pinned commit tarball into `benchmarks/external/.cache/`,
runs each subtest in its own process for Raikou and Node with `/usr/bin/time -l`
(peak RSS) and parent wall-clock timing, and writes:

- `docs/EXTERNAL_BENCHMARKS.md`
- `benchmarks/external/results/arm64-darwin.json`

Useful options: `--only octane,jetstream,kraken`, `--timeout 30000`,
`--no-report`, `--cache DIR`, `--raikou PATH`. Per-subtest causes live in
`causes.json`; `--from-json benchmarks/external/results/arm64-darwin.json`
re-applies causes and re-renders the report without re-running suites.

Speedometer is browser-only (DOM pages); it is enumerated from
`resources/tests.mjs` but not executed, and no DOM shim is added. JetStream
subtests are run in the JS harness with the official benchmark files and
`DefaultBenchmark`/`WSLBenchmark`/`AsyncBenchmark` semantics; WebAssembly and
browser Worker plans are reported as impossible in Raikou rather than faked.
The runner refuses non-ARM64 hosts and requires `raikou info` to report
`arch=arm64 path=arm64-jit`.
