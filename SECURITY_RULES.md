# Security Rules

Summary of instruction §11, operationalized for current code.

- Never trust input: every parser has a byte limit
  (`raiton.html.tokenize_limited`, default 16 MiB) and is total —
  malformed input yields tokens/errors, never traps from user data.
- Bounds are checked in Blood itself (no unsafe memory access exists
  in the language); integer overflow traps by default.
- Same-origin/CORS/CSP/TLS/cookies are M5 work; their contracts must
  exist before implementation and receive independent review (§11).
  Do not disable checks for convenience or benchmarks, ever.
- Resource limits: bounded queues/caches, decompression and image
  size limits when those modules land; cancellation for async work.
- Cryptography: Blood's std crypto/TLS are early pre-alpha upstream;
  do not use them for production security decisions until upstream
  support matures (flagged in `blood guide packages`).
- Security-sensitive changes require reviewer sign-off in the PR
  description (§14) and a regression test for any discovered issue.
