# Test262 conformance comparison

One command runs the same official ECMAScript Test262 tests on Node.js (V8)
and Raiton, then writes the results table:

```sh
sh test262/run.sh
```

The script fetches a sparse checkout of `https://github.com/tc39/test262`
into `test262/suite` if it is missing, builds Raiton, runs the widening steps
below, prints the cumulative pass-ratio and time table, and saves it to
`benchmarks/javascript/TEST262_RESULTS.md`.

## Steps, subset and harness scope

Each step adds whole directories; the ratio is cumulative over all steps run so
far. The saved results record the Test262 commit, per-step case counts, skipped
counts and failure reasons.

- Step 0: core arithmetic expressions (`addition`, `subtraction`,
  `multiplication`, `division`, `modulus`, `strict-equals`, `less-than`).
- Step 1: statements and control flow (`if`, `for`, `while`, `do-while`,
  `try`, `switch`).
- Step 2: function basics (`statements/function`, `expressions/function`,
  `expressions/call`).
- Step 3: object and array basics (`expressions/object`,
  `expressions/array`).
- Step 4: operators beyond arithmetic (bitwise, shifts, logical, coalesce,
  comma, `delete`, `in`, `instanceof`, `typeof`, `void`).
- Step 5: string methods (`charAt`, `charCodeAt`, `indexOf`, `slice`,
  `substring`, `toUpperCase`, `toLowerCase`, `trim`, `split`, `concat`).

Harness includes: `harness/assert.js` and `harness/sta.js` for every test, plus
each test's frontmatter `includes` (for example `propertyHelper.js`,
`compareArray.js`). Variants: `onlyStrict` runs strict only, `noStrict` runs
sloppy only, other tests run both sloppy and strict. Tests with flags `async`,
`module` or `raw` are skipped and counted. Parse failures and unsupported
feature errors count as failures; negative tests pass only with the expected
error type and phase.

Use `node test262/run.js --suite DIR --raiton PATH --out FILE` to override
locations, `--dirs A,B` for a custom selection, and `--failures N --only raiton`
to list failure samples without running Node.
