# AGENTS.md — Operating Rules for AI Agents

This workspace is a Blood package. Run `blood guide`, `blood guide std`,
`blood guide list` for language/CLI law rather than guessing. The full
development constitution is `instruction.md`; this file is the compact
operational subset plus hard-won Blood facts for this repo.

## Non-negotiables (instruction.md §2, §12, §13)

- All production engine code is Blood. Tooling (scripts, generators) may
  use other languages only for dev infrastructure.
- Never invent Blood syntax/APIs. Verify against `blood guide …`,
  `blood show <symbol> --sig`, or a compiling probe first.
- Spec-first: identify the WHATWG/W3C spec + WPT tests before writing
  web-platform code (§2.3). URL work cites `urltestdata.json` cases.
- No pretending: unsupported behavior is a documented limitation in
  `KNOWN_LIMITATIONS.md`, never a silent stub or a disabled test.
- One task = one module = explicit scope. Report problems outside your
  scope; do not silently modify other modules. Architecture changes
  need an ADR in `docs/decisions/` (§3.3, §12).
- Definition of done (§18): compiles on the pinned compiler, unit +
  relevant WPT tests pass, ownership documented, performance measured,
  security reviewed, docs updated, lint clean.

## Workflow

```sh
blood check && blood test && blood lint   # finish gate, once at the end
blood bench --samples 3                   # when touching hot paths
```

Iterate with `blood test` (selected tests) while editing.

## Blood facts verified on 0.0.23 (do not re-derive)

- `let` is mutable; `let mut` is a syntax error. Params borrow unless
  `mut`/`move`; repeat `mut`/`move` at non-dot call sites (dot receiver
  `mut` is automatic).
- No imports: namespaces are global to the package; write
  `raiton.url.parse(...)`. Files in subdirectories belong to the package.
- `.len()` not `.len`. Vec`.slice(a, b)` takes (start, **end**).
- Untyped integer literals need a slot: annotate (`let i: u64 = 0`) or
  suffix. Counters compared only to literals otherwise refuse to compile.
- Errors: `fn f() -> T fails { E }`, propagate with `?`, convert to
  Option with `let x: Option<T> = try f()`, handle with `try/catch`.
- `std.os.args()` excludes argv[0]: `args[0]` is the first user argument.
- `blood test` discovers `*_tests.blood` anywhere in the package,
  including `tests/`. Inline `test "..." {}` blocks are idiomatic.
- Overflow traps by default; `@overflow(wrap)` per function for LCGs.
- Lint gate: `blood lint` must exit 0. `blood-lint.json` allows
  `unwired_export` only, because engine library APIs are consumed by
  later modules, not yet by the binary entry — revisit per milestone.
- Toolchain is pinned (`toolchain: "0.0.23"` in `package.blood`).
  In CI use `blood toolchain install 0.0.23` explicitly.

## Module status discipline

A module is `PLANNED` until code + tests + bench (where relevant) land
together. Update its `README.md`/`CONTRACT.md` status, the root
`README.md` table, `IMPLEMENTATION_PLAN.md`, and `KNOWN_LIMITATIONS.md`
in the same change. Never document planned functionality as implemented.
