# Contract — raiton.css

Status: IMPLEMENTED (subset). Milestone: M1.
Spec: CSS Syntax Module Level 3 (§3 preprocessing, §4 tokenization,
§5 parsing, §9 serialization subset).

- Inputs: stylesheet/declaration/component-value `str` (bounded by
  `tokenize_limited`/`parse_stylesheet_limited`, default 16 MiB).
- Outputs: `Vec<Token>` ending in `Eof`; `Stylesheet { rules }` with
  `stylesheet_rule_count(sheet) -> u64` returning the top-level rule count;
  `Rule::Qualified` (prelude/declarations/children),
  `Rule::At` (name/prelude/block items), `Rule::NestedDeclarations`;
  `Declaration { name, value, important }` values are component-value
  lists (`Token` / `SimpleBlock` / `Function`).
- Errors: `TokenizeError.TooLarge` only. Tokenizer and parser are
  total and follow CSS error recovery (bad-string/bad-url tokens,
  dropped bad declarations, EOF auto-closing blocks).
- Ownership: tokens and AST nodes own their strings/vectors; the
  parser clones peeked tokens (measured; see PERFORMANCE.md).
- Lifetimes: value semantics, document-lifetime like DOM.
- Allocations: token strings own decoded values; parser clones tokens
  on peek (future optimization: kind-only peek).
- Effects: none (pure). `tokenize_unicode_ranges` enables the
  descriptor-only unicode-range token path (§4.3.14), used when
  parsing the `unicode-range` descriptor.
- Invariants: comments produce no tokens; duplicate handling and
  materialization follow §5.5.5 (first declaration list of a block
  becomes `declarations`, later lists become nested-declaration
  rules); serialization reaches a fixed point after one reparse
  (property-tested).
- Deviations: (1) §5.5.5 as written drops the pending declaration
  list at `}`/EOF — we flush it, matching browsers.
  (2) "Valid in the current context" (CSSOM) checks are not done.
  (3) Custom-property original text is not retained.
  (4) Serialization is a subset: hash values serialize raw, url
  tokens serialize in quoted form, ident/string escaping follows
  the CSSOM rules implemented in `serialize_ident`/`serialize_string`.
  (5) Ident code points accept every code point >= U+0080 and CSS
  whitespace includes U+000C/U+000D (slice 34).
- Required tests: spec-example token/parser cases in module test
  blocks; seeded property (total tokenization + fixed-point
  serialization); every-prefix fuzz. WPT browser harness NOTRUN.

Slice 132: custom-property computed serialization lives in `serialize_custom.blood` (inserts `/**/` between merging components, unquoted `url(...)`); parser drops ambiguous custom-property preludes and uses compact unicode-range serialization; tokenizer maps JS lone-surrogate sentinels to U+FFFD.

Slice 133: `Parser` tracks component nesting and caps it at `MAX_COMPONENT_DEPTH = 256`; deeper opening blocks/functions are consumed as plain tokens so adversarial unclosed brackets cannot overflow the native stack. Slice 133 baseline: css/css-syntax floor 492.
