# Test262 conformance comparison (2026-12-30)

Run with: `sh test262/run.sh`

Ratios and times are cumulative per step: each step adds the listed whole directories to the previous selection. Time is the wall time for that step's new cases only (Node includes startup per test).

| Step | Added directories | New source files | New cases | Skipped (flags) | Cumulative cases | Node pass ratio | Raiton pass ratio | Node time (s) | Raiton time (s) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Step 0: core arithmetic | test/language/expressions/addition<br>test/language/expressions/subtraction<br>test/language/expressions/multiplication<br>test/language/expressions/division<br>test/language/expressions/modulus<br>test/language/expressions/strict-equals<br>test/language/expressions/less-than | 287 | 567 | 0 | 567 | 100.00% | 47.09% | 13.64 | 1.92 |
| Step 1: statements and control flow | test/language/statements/if<br>test/language/statements/for<br>test/language/statements/while<br>test/language/statements/do-while<br>test/language/statements/try<br>test/language/statements/switch | 843 | 1635 | 0 | 2202 | 99.14% | 66.67% | 42.07 | 5.67 |
| Step 2: function basics | test/language/statements/function<br>test/language/expressions/function<br>test/language/expressions/call | 817 | 1456 | 0 | 3658 | 98.69% | 66.10% | 40.00 | 6.51 |
| Step 3: object and array basics | test/language/expressions/object<br>test/language/expressions/array | 1238 | 1954 | 224 | 5612 | 99.14% | 62.22% | 65.17 | 9.96 |
| Step 4: operators beyond arithmetic | test/language/expressions/bitwise-and<br>test/language/expressions/bitwise-or<br>test/language/expressions/bitwise-xor<br>test/language/expressions/bitwise-not<br>test/language/expressions/left-shift<br>test/language/expressions/right-shift<br>test/language/expressions/unsigned-right-shift<br>test/language/expressions/logical-and<br>test/language/expressions/logical-or<br>test/language/expressions/logical-not<br>test/language/expressions/coalesce<br>test/language/expressions/comma<br>test/language/expressions/delete<br>test/language/expressions/in<br>test/language/expressions/instanceof<br>test/language/expressions/typeof<br>test/language/expressions/void | 491 | 928 | 1 | 6540 | 99.01% | 63.94% | 33.53 | 6.17 |
| Step 5: string methods | test/built-ins/String/prototype/charAt<br>test/built-ins/String/prototype/charCodeAt<br>test/built-ins/String/prototype/indexOf<br>test/built-ins/String/prototype/slice<br>test/built-ins/String/prototype/substring<br>test/built-ins/String/prototype/toUpperCase<br>test/built-ins/String/prototype/toLowerCase<br>test/built-ins/String/prototype/trim<br>test/built-ins/String/prototype/split<br>test/built-ins/String/prototype/concat | 513 | 1026 | 0 | 7566 | 99.04% | 64.95% | 34.95 | 5.15 |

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

| Engine | Total cases | Passed | Pass ratio | missing expected runtime error | parse failure | runtime failure |
|---|---:|---:|---:|---:|---:|---:|
| Node.js (V8) | 7566 | 7493 | 99.04% | 0 | 6 | 67 |
| Raiton | 7566 | 4914 | 64.95% | 2 | 1185 | 1465 |

