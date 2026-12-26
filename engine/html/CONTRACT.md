# Contract — raiton.html

Status: IMPLEMENTED (subset). Milestone: M1.
Spec: WHATWG HTML Standard (tokenizer).

- Inputs: document `str`; optional byte limit (`tokenize_limited`).
- Outputs: `Vec<Token>` ending in `Eof`: Text, StartTag{name, attrs,
  self_closing}, EndTag{name}, Comment, Doctype(name). Tag/attribute
  names are ASCII-lowercased; duplicate attributes keep the first.
- Errors: `TokenizeError.TooLarge` only. The tokenizer is otherwise
  total (HTML error recovery): EOF inside a tag emits no tag token.
- Ownership: tokens own their strings/vectors; no borrows into input.
- Lifetimes: tokens feed `raiton.dom.build` once; text is coalesced.
- Allocations: token strings own copies; text accumulates in a reused
  Bytes buffer flushed per token boundary (bench `bench_tokenize`).
- Effects: none (pure). Input size bounded by the limit (§11).
- Invariants: exactly one trailing `Eof`; script/style content is
  RAWTEXT, title/textarea is RCDATA (entities decoded, tags literal).
- Known gaps: script-data-escaped states, PLAINTEXT, CDATA, most of
  the named character-reference table (see KNOWN_LIMITATIONS.md).
