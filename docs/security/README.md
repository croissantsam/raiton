# Security

See root `SECURITY_RULES.md`. Current enforced items: parser input
limits (HTML 16 MiB default), total tokenizer (no traps on hostile
input, fuzz-tested), overflow-trap arithmetic, bounded everything.
Same-origin/CORS/CSP/TLS/cookie contracts arrive with M5 networking
and require independent review (§11).
