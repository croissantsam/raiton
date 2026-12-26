# ADR-0001 — Single-package layout with namespace modules

Status: Accepted (M0). Deciders: Architect role (§12.1).

## Context

instruction §3.1 prescribes `engine/<module>/` directories and §17
prescribes root documents. Blood packages are single `package.blood`
units; files in subdirectories belong to the package and declare
namespaces (`namespace raiton.url` in `engine/url/url.blood`).

## Decision

One package named `raiton` at the repository root:

- `package.blood` pins `toolchain: "0.0.23"`, entry `raiton.main`.
- `main.blood` (namespace `raiton`) is the CLI composition root and
  the only `provide { std.sys.Host }` site for now.
- Each `engine/<module>/` directory holds sources in namespace
  `raiton.<module>`. Cross-module calls use full dot paths (no imports
  exist in Blood). No circular dependencies: html knows no dom;
  dom consumes html tokens (§3.2).
- Tests: inline per module (Blood idiom) + `*_tests.blood` suites
  under `tests/` (both discovered by `blood test`).

## Consequences

- `blood check/test/lint/bench/run` work from the root with no build
  glue. Splitting into a Blood workspace of per-module packages can be
  revisited when a module needs independent publication; the namespace
  boundaries already match that future split.
- `blood lint` flags not-yet-consumed library APIs with
  `unwired_export`; allowed centrally in `blood-lint.json` until later
  milestones wire modules into the pipeline (tracked in
  KNOWN_LIMITATIONS.md).

## Alternatives rejected

- Workspace with one package per module: premature; adds manifest and
  dependency-grant overhead before any module is consumed externally,
  and would fight Blood's whole-package test discovery.
- Sources under `src/`: conflicts with the §3.1 `engine/` tree.
