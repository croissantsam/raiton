# Blood Rules

Derived from instruction §4 plus verified Blood 0.0.23 behaviour.
When in doubt: `blood guide <topic>`, `blood guide std`, `blood show`.

## Compiler discipline (§4.1)

- Toolchain pinned to exactly `0.0.23` in `package.blood`; upgrades are
  dedicated changes (full test + bench + ADR).
- Never invent syntax, std functions, or compiler capabilities.
  Unknown API? `blood show <symbol> --sig` or a compiling probe.
- Compiler limitations are recorded in `KNOWN_LIMITATIONS.md`.

## Ownership first (§4.3)

Design ownership before code. For every interface document: owner,
borrowers, validity, releaser, thread-crossing, sharing, mutability.
Params borrow by default; `mut` to edit in place, `move` to consume —
repeated at non-dot call sites. Prefer integer ids (arena indices,
interned strings) over pointers/objects with hidden lifetimes.

## Typed effects (§4.2)

`needs { … }` declares services the function requires; `provide { … }`
at composition roots (tests, CLI main) supplies them. `fails { … }`
names failure types; propagate with `?`, drop to `Option` with
`try`, catch explicitly. Never hide I/O behind a pure-looking API:
file/network/render/storage operations always carry effects.

## Idioms enforced by lint

- `blood lint` exits 0. Only `unwired_export` is allowed (see
  `KNOWN_LIMITATIONS.md`); fix needless clones, unused `fails` rows,
  and unmarked-Copy enums instead of allowing them.
- No `unsafe` exists or is needed: Blood has no unsafe; reaching for
  FFI (`extern`/`std.Unsafe`) requires explicit architecture approval.
- Hot paths: annotate integer literals, avoid hidden clones
  (`blood profile --alloc`), reuse buffers (`Bytes`, `Vec.clear`).
