# Contract — raiton.url

Status: IMPLEMENTED (absolute URLs + base resolution). Milestone: M1.
Spec: WHATWG URL Standard. Tests: WPT `url/resources/urltestdata.json`
via `tools/wpt/` (baseline in `tools/wpt/url-baseline.json`).

- Inputs: `parse` takes one absolute URL `str`; `resolve` takes a
  base `Url` plus a reference `str` (absolute references ignore the
  base except the spec's same-special-scheme and file quirks).
- Outputs: owned `Url` with canonical components (lowercased
  scheme/host, default port elided at serialization, dot segments
  removed, per-component percent-encoding applied).
- Errors: `UrlError` (`EmptyInput`, `NoScheme`, `BadPort`,
  `PortTooLarge`, `MissingHost`, `BadHost`, `BadIpv4`, `BadIpv6`) and
  `std.Malformed` when percent-decoded host bytes are not UTF-8.
- Ownership: Url owns all component strings. No effects.
- Lifetimes: value semantics; safe to store across navigations.
- Allocations: several short-lived byte buffers during parse; stored
  components own their bytes (measured, `bench_parse_url`).
- Thread-safety: pure value; freely shareable by copy.
- Invariants: `parse(serialize(u))` serializes identically
  (property-tested); default ports elide; `origin()` is `"null"` for
  file and non-tuple schemes.
- IDNA: UTS46 subset implemented (mapping + punycode); known
  gaps in KNOWN_LIMITATIONS.md (no NFC normalization, subset tables).
- `resolve` invariants: empty input returns the base without its
  fragment; opaque-path bases accept only fragment-only references;
  file references follow the file-state drive-letter rules.
