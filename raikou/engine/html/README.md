# html — raikou.html

WHATWG HTML tokenizer producing the token stream for the DOM builder (§3.2).

Status: Implemented: data/tag/attribute/comment/doctype/bogus-comment states, character references, RAWTEXT + RCDATA, and `<?...?>` ProcessingInstruction tokens (M4d slice 24). M4d slice 29 adds `tokenize_fragment(input, context_tag)` for fragment initial states. M4d slice 51 adds DOCTYPE `PUBLIC`/`SYSTEM` quoted public and system identifiers on `Token.Doctype { name, public_id, system_id }`. Subset documented in KNOWN_LIMITATIONS.md.

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline `test` blocks in the module sources plus suites under `tests/`.
