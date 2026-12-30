# css — raikou.css

CSS tokenizer and parser (CSS Syntax Module Level 3), producing the
token stream and rule/declaration AST for the style engine (§3.2).

Status: Implemented (tokenizer + parser subset). Tokenizer covers all
spec token types including unicode-range (behind the descriptor-only
flag). Parser implements the unified consume-block-contents model
(§5.5.5) with declarations, nested rules, and at-rules. Serialization
is a documented subset (see CONTRACT.md). Slice 45 adds
`stylesheet_rule_count` for rule-list consumers.

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline `test` blocks in
`tokenizer.blood` / `parser.blood` (spec-derived cases), plus
`tests/property/` (seeded soup + fixed-point serialization) and
`tests/fuzz/` (every-prefix). WPT `css/css-syntax/` browser tests are
NOTRUN (no browser harness yet) — see `tests/wpt/css/README.md`.

Slice 134: custom-property component values now preserve raw whitespace, interior comments and original string quote bytes from tokenization through `serialize_custom.blood` (`Whitespace`, `Comment`, `String(value, quote)` token variants; comment-preserving tokenizer path used by the parser; var substitution still strips comments as specified). `css/css-syntax` baseline floor 510.
