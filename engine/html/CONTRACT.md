# Contract — raiton.html

Status: IMPLEMENTED (subset). Milestone: M1.
Spec: WHATWG HTML Standard (tokenizer).

- Inputs: document `str`; optional byte limit (`tokenize_limited`).
- Outputs: `Vec<Token>` ending in `Eof`: Text, StartTag{name, attrs,
  self_closing}, EndTag{name}, Comment, Doctype{name, public_id, system_id}
  (single/double-quoted PUBLIC and SYSTEM literals; slice 51), and
  ProcessingInstruction{target, data} for `<?...?>` (ends at the first `>`
  with a trailing `?` stripped; M4d slice 24). Tag/attribute
  names are ASCII-lowercased; duplicate attributes keep the first.
  `tokenize_fragment(input, context_tag)` chooses the fragment initial state
  (RCDATA for title/textarea, raw text for style/xmp/iframe/noembed/noframes/
  script/plaintext; slice 29).
- Errors: `TokenizeError.TooLarge` only. The tokenizer is otherwise
  total (HTML error recovery): EOF inside a tag emits no tag token.
- Ownership: tokens own their strings/vectors; no borrows into input.
- Lifetimes: tokens feed `raiton.dom.build` once; text is coalesced.
- Allocations: token strings own copies; text accumulates in a reused
  Bytes buffer flushed per token boundary (bench `bench_tokenize`).
- Effects: none (pure). Input size bounded by the limit (§11).
- Invariants: exactly one trailing `Eof`; script/style content is
  RAWTEXT, title/textarea is RCDATA (entities decoded, tags literal).
  DOCTYPE names are ASCII-lowercased; public/system identifiers keep case.
- Known gaps: script-data-escaped states, PLAINTEXT, CDATA, most of
  the named character-reference table (see KNOWN_LIMITATIONS.md).
  DOCTYPE parsing does not track force-quirks or compatMode.
  Rawtext fragment tokenization treats the whole fragment as text without
  scanning for the context end tag.
