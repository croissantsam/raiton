# ADR-0002 — URL parser scope: absolute URLs first, measured by WPT

Status: Accepted (M1). Deciders: Architect role (§12.1).

## Context

The WHATWG URL parser is a single state machine covering absolute
parsing, relative resolution against a base, and state-override
mutation setters. Implementing all of it before any consumer exists
delays the M1 exit criteria and risks unmeasured complexity (§20).

## Decision

Ship absolute-URL parsing/serialization first (`raiton.url.parse`),
with relative resolution deferred to a named follow-up. Conformance
is quantified by generated tests from WPT `urltestdata.json`
(`tools/wpt/`): 675/692 generated absolute cases pass at baseline;
the 17 failures are exactly 13 base-resolution cases and 4 IDNA
cases, both recorded in `KNOWN_LIMITATIONS.md` and
`tools/wpt/url-baseline.json` — not hidden.

## Consequences

- Navigation/fetch (M5) consumers get a stable absolute parser now.
- `resolve(base, input)` later reuses the same component model; the
  WPT harness automatically picks up the 13 waiting cases once the
  generator's absolute filter is extended (tracked in
  IMPLEMENTATION_PLAN.md).
- IDNA is isolated: non-ASCII special-scheme domains fail cleanly
  (`BadHost`) instead of silently producing wrong hosts.

## Alternatives rejected

- Parsing relative references as paths (wrong semantics, would
  corrupt stored components).
- Shipping without WPT measurement (violates §2.3/§7 evidence rules).
