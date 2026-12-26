# ADR-0003 — URL base resolution shipped; WPT harness v2

Status: Accepted (M1 follow-up to ADR-0002). Deciders: Architect role.

## Context

ADR-0002 deferred relative resolution. With the absolute parser
stable and measured, the remaining conformance gap was 13
base-dependent WPT cases.

## Decision

Implement `raiton.url.resolve(base, input)` following the WHATWG
no-scheme / relative / relative-slash / special-relative-or-authority
and file states (including Windows drive-letter boundary rules —
case `C|a` exposed that "starts with a drive letter" requires a
following `/`, `\`, `?`, `#`, or end). Upgrade the WPT generator to
v2: every case with a base becomes a resolve test (860/864 pass;
remaining 4 are IDNA). Absolute inputs delegate to the existing
absolute parser except where the spec's quirks apply.

## Consequences

- Navigation/fetch groundwork no longer blocked on URL resolution.
- The WPT baseline floor rises to 860; regressions in relative
  handling now fail CI via `tools/wpt/run_url_wpt.sh`.
- IDNA was the remaining gap; it has since shipped as a UTS46
  subset (mapping + punycode, no normalization), taking the
  generated set to 864/864 (see KNOWN_LIMITATIONS.md).
