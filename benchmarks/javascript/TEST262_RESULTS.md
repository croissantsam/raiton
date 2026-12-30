# Test262 conformance comparison (2026-12-30)

Run with: `sh test262/run.sh`

Ratios and times are cumulative per step: each step adds the listed whole directories to the previous selection. Time is the wall time for that step's new cases only (Node includes startup per test).

| Step | Added directories | New source files | New cases | Skipped (flags) | Cumulative cases | Node pass ratio | Raiton pass ratio | Node time (s) | Raiton time (s) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Custom selection | test/language/expressions/modulus | 40 | 79 | 0 | 79 | 100.00% | 100.00% | 1.74 | 0.27 |

## Selection and harness

- Test262 checkout: `test262/suite` at commit `3bdf15a6e251c469fea90cc613486b84272785a7`.
- Node.js: v24.15.0; Raiton binary: `../../../../../tmp/raiton-wt/raiton`.
- Directories: all whole directories listed in the Step column above.
- Harness includes: `harness/assert.js` and `harness/sta.js` for every case, plus each test's frontmatter `includes` (for example `propertyHelper.js`, `compareArray.js`).
- Variants: `onlyStrict` runs strict only, `noStrict` runs sloppy only, other tests run both (sloppy and strict prefix).
- Skipped: tests with flags `async`, `module` or `raw` are outside this harness and are counted in the Skipped column.
- Failures: parse failures and unsupported feature errors on normal tests count as failures. Negative tests pass only when the engine throws/fails with the expected error type and phase.
- Run date: 2026-12-30.

## Cumulative failure reasons

| Engine | Total cases | Passed | Pass ratio |  |
|---|---:|---:|---:||
| Node.js (V8) | 79 | 79 | 100.00% |  |
| Raiton | 79 | 79 | 100.00% |  |

