# Test262 conformance comparison

One command runs the same official ECMAScript Test262 tests on Node.js (V8)
and Raiton, then writes the results table:

```sh
sh test262/run.sh
```

The script fetches a sparse checkout of `https://github.com/tc39/test262`
into `test262/suite` if it is missing, builds Raiton, runs the tests, prints
the pass-ratio and time table, and saves it to
`benchmarks/javascript/TEST262_RESULTS.md`.

## Subset and harness scope

- Subset directories: core arithmetic and comparison expressions under
  `test/language/expressions/`: `addition`, `subtraction`, `multiplication`,
  `division`, `modulus`, `strict-equals`, `less-than`. These exercise the
  interpreter numeric/string fast paths and keep a full Node + Raiton run
  practical on one machine.
- Harness includes: `harness/assert.js` and `harness/sta.js` for every test,
  plus the test's frontmatter `includes` (for example `propertyHelper.js`,
  `compareArray.js`).
- Variants: tests with `onlyStrict` run strict only, tests with `noStrict` run
  sloppy only, all other tests run both (sloppy and strict prefix).
- Skipped: tests with flags `async`, `module` or `raw` (outside this harness).
- Failures: parse failures and unsupported feature errors on normal tests count
  as failures. Negative tests pass only when the engine throws/fails with the
  expected error type and phase.

Use `node test262/run.js --suite DIR --raiton PATH --out FILE` to override
locations. The saved results file records the Test262 commit and test counts.
