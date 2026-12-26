# Testing Rules

Summary of instruction §7/§8, operationalized.

- WPT is the primary conformance reference. Every web-platform feature
  names its WPT tests in its contract before implementation (§2.3).
- Layers, all present in `tests/`:
  - unit: inline `test` blocks per module (Blood idiom) + `tests/unit/`
  - integration: cross-module pipelines (`tests/integration/`)
  - wpt: harness + results history (`tools/wpt/`, `tests/wpt/`)
  - property: seeded invariants (`tests/property/`, `blood test --fuzz`)
  - model: mirrors against naive models (`tests/model/`)
  - fuzz: adversarial/prefix corpora (`tests/fuzz/`)
  - regression: a fixed bug gains a test in the same change (often the
    module's own test block, cross-referenced to the WPT case index)
  - performance/memory: `blood bench` + peak-RSS records
- Classification is honest (§7.4): PASS/FAIL/TIMEOUT/NOTRUN/ERROR/SKIP.
  Unsupported ≠ pass. Known-failure categories are counted and named
  (see `tools/wpt/url-baseline.json`), never silently excluded.
- `blood test` runs everything selected; CI gates on check + test +
  lint + bench smoke + WPT-URL regression vs baseline (§15).
- Seeded tests must be deterministic (LCG over the seed, `@overflow(wrap)`),
  never wall-clock or environment dependent unless provided via effects.
