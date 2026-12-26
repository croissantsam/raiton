# Contract — raiton.selectors

Status: IMPLEMENTED (subset). Milestone: M3 (start).
Specs: Selectors Level 4 (§6 grammar/whitespace rules, §15
specificity, §17 matching); CSS Syntax §6.2 for <a-n-plus-b>.

- Inputs: component-value lists (CSS preludes) or selector strings
  (`parse_selector_list_str`); a `raiton.dom.Document` + element id.
- Outputs: `SelectorList` of `ComplexSelector`s (compounds +
  combinators), `AnPlusB`, `PseudoArg`; query results are element
  ids in document (preorder) order; specificity `(a, b, c)` tuples.
- Errors: `None` from parsers = invalid selector (whole list
  invalid per spec). Matching is total: unknown ids match nothing.
- Ownership: AST owns its strings/vectors; matcher borrows the
  Document and AST.
- Lifetimes: ASTs are document-independent values; ids refer to the
  Document arena they were matched against.
- Allocations: parsing owns decoded strings; matching allocates
  sibling/children vectors per compound evaluation (baseline in
  PERFORMANCE.md; caching candidates noted there).
- Effects: none (pure). Dynamic pseudo-classes requiring browsing
  state (hover, focus, visited) or form validation state match
  false; structural ones (:root/:empty/:nth-*/first-child…)
  compute from the tree. :dir's `auto` case matches false and a
  missing dir defaults to ltr (documented simplifications).
- Invariants: right-to-left matching per §17.3; specificity per
  §15 including :is/:not/:has replacement and :where zeroing;
  pseudo-elements only in the last compound (followed only by
  pseudo-classes/elements) else the selector is invalid.
- Known gaps: namespaces are single (null) — named-prefix type
  selectors never match; :nth-col, :host/:host-context,
  table-column model, shadow-DOM scoping (:scope inside :host)
  not implemented (parse valid, match false/none).
- Required tests: grammar/whitespace validity cases, An+B forms,
  attribute operators/modifiers, structural/logical/:has counts,
  spec specificity examples, seeded determinism property.
  WPT selectors/ browser suite NOTRUN (full runner pending).
