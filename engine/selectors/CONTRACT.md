# Contract — raiton.selectors

Status: IMPLEMENTED (subset). Milestone: M3 (start).
Specs: Selectors Level 4 (§6 grammar/whitespace rules, §15
specificity, §17 matching); CSS Syntax §6.2 for <a-n-plus-b>.

- Inputs: component-value lists (CSS preludes) or selector strings
  (`parse_selector_list_str`); a `raiton.dom.Document` + element id
  (or a scoping root node id for scoped queries).
- Outputs: `SelectorList` of `ComplexSelector`s (compounds +
  combinators), `AnPlusB`, `PseudoArg`; query results are element
  ids in document (preorder) order; specificity `(a, b, c)` tuples.
- Scoped queries (M4d slice 4, `query.blood`):
  `query_selector_all_scoped(d, root, selector) -> Vec<u64>` and
  `query_selector_scoped(d, root, selector) -> Option<u64>` return
  matching descendants of `root` in tree order (the root itself is
  excluded for Element roots). Selector lists keep parsing compounds
  that start with non-token components (for example `[attr]` SimpleBlocks)
  after whitespace or a combinator, and reject leftover non-token
  components after the list. `:root` matches any element whose parent is a
  document node, including detached XML documents. `:scope` matches the
  element root for
  Element roots, the document element for Document roots, and nothing
  for other roots (e.g. DocumentFragment). `query_selector_all(d, selector)`
  and `query_selector(d, selector)` delegate with the document root.
  `query.blood` was split from `match.blood` in the same namespace to keep
  file sizes bounded.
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
  false; structural ones (:root/:empty/:nth-*/first-child…) and
  :focus-within compute from the tree (focus-within uses the DOM
  document's focused element and flat-tree ancestors through assigned
  slots and shadow hosts; unassigned light children have no flat parent).
  :dir's `auto` case matches false and a
  missing dir defaults to ltr (documented simplifications).
- Form-state pseudo-classes (slice 32, `pseudo_form.blood`):
  `:disabled`/`:enabled` cover button, input, select, textarea, option,
  optgroup and fieldset. An element is disabled with its own `disabled`
  attribute, as an option under a disabled optgroup, or as a descendant
  of a disabled fieldset that is not inside that fieldset's first
  `legend` child. Other form-state pseudo-classes still match only from
  the element's own attributes.
- State pseudo-classes (slice 72, `pseudo_state.blood`): `:modal` matches
  `dialog` elements marked modal in the DOM document state; `:popover-open`
  matches elements marked open in popover state; `:open` matches the `open`
  attribute; `:defined` matches non-custom elements and custom elements marked
  defined in DOM state (slice 101). Other dynamic pseudo-classes still
  match false.
- Pseudo-element matching (slice 75, `pseudo_match.blood`):
  `matches_pseudo(d, el, list, name)` and
  `match_specificity_pseudo(d, el, list, name)` match selectors whose
  subject compound ends in the requested pseudo-element (`::first-letter`,
  `::before`, etc.) while normal matching applies to the base compounds.
  Specificity still includes the pseudo-element type component.
- Invariants: right-to-left matching per §17.3; specificity per
  §15 including :is/:not/:has replacement and :where zeroing;
  pseudo-elements only in the last compound (followed only by
  pseudo-classes/elements) else the selector is invalid.
- Known gaps: namespaces are single (null) — named-prefix type
  selectors never match; `has_specified_namespace` exposes top-level named
  namespace prefixes so `querySelector`/`querySelectorAll` throw
  SyntaxError (slice 18). Type/attribute matching is ASCII
  case-insensitive in HTML documents and case-sensitive on local names in
  XML documents; `*|` attribute selectors match all attribute namespaces.
  :nth-col, :host/:host-context, table-column model, shadow-DOM scoping
  (:scope inside :host) not implemented (parse valid, match false/none).
- Required tests: grammar/whitespace validity cases, An+B forms,
  attribute operators/modifiers, structural/logical/:has counts,
  spec specificity examples, scoped query/`:scope` test in `query.blood`,
  `selector_s47_tests.blood` (attribute-block parsing, `:scope` in `:not`,
  detached XML `:root`), seeded determinism property.
  WPT selectors/ browser suite NOTRUN (full runner pending).

M4d slice 90 — selector fixes (2026-12-28):
  `parse_selector_list_str` rejects unknown pseudo-elements and validates
  namespace prefixes via recursive `has_specified_namespace` (skipping
  forgiving `:is`/`:where`/`:has`). `ns_matches` treats `Namespace.Empty`
  as no-namespace elements. `match_state_pseudo` handles `:link`,
  `:any-link`, `:local-link` (only `a`/`area`) and `:target` (connected
  element id equals document URL fragment, using `Document.url_of`).
  Limits: parser matching remains generic; two NodeList tampered suites
  exceed 30s and selector-heavy files take ~20s.

M4d slice 101 (2026-12-28): `:defined` consults `Document.is_custom_defined`
for tag names containing `-` or elements with an `is` attribute; other elements
still match.

M4d slice 122 (2026-12-29): `match.blood` matches `:hover` and `:active`
against `Document.hovered_elements` / `Document.active_elements` chains
set by the local testdriver action sequence and refreshed after
`moveBefore`. Limits: state changes only through those paths, not real
OS pointer motion.

M4d slice 128 (2026-12-29): `pseudo_state.blood` matches `:fullscreen` against `Document.fullscreen_element(doc)`; child fullscreen chains propagate through the JS Fullscreen bridge. Limits: no `:modal` or `::backdrop` pseudo-element yet.
