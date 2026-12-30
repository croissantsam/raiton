# Test262 conformance comparison (2026-12-30)

Run with: `sh test262/run.sh`

| Engine | Passed | Total | Pass ratio | Time (s) |
|---|---:|---:|---:|---:|
| Node.js (V8) | 567 | 567 | 100.00% | 22.45 |
| Raiton | 267 | 567 | 47.09% | 3.58 |

## Selection and harness

- Test262 checkout: `test262/suite` at commit `3bdf15a6e251c469fea90cc613486b84272785a7`.
- Node.js: v24.15.0; Raiton binary: `../../../../../tmp/raiton-wt/raiton`.
- Subset directories (explicit): `test/language/expressions/addition`, `test/language/expressions/subtraction`, `test/language/expressions/multiplication`, `test/language/expressions/division`, `test/language/expressions/modulus`, `test/language/expressions/strict-equals`, `test/language/expressions/less-than`.
- Why this subset: core arithmetic, modulus and comparison expressions exercise the interpreter numeric/string fast paths and give a fast, repeatable conformance signal on one machine.
- Harness includes loaded for every case: `harness/assert.js`, `harness/sta.js`, plus each test's frontmatter `includes` (for example `propertyHelper.js`, `compareArray.js`).
- Flags: tests with `onlyStrict` run once strict; `noStrict` once sloppy; all other tests run twice (sloppy and strict prefix).
- Skipped outside harness scope (0 tests): tests with flags `async`, `module` or `raw`.
- Negative tests: parse-phase and runtime-phase negative tests pass only when the engine fails with the expected error type. Parse failures on normal tests and unsupported feature errors count as failures.
- Cases counted: 567 (287 source files after skips and strict variants).

## Failure reasons

| Engine | runtime failure | parse failure |
|---|---:|---:|
| Node.js (V8) | 0 | 0 |
| Raiton | 212 | 88 |

