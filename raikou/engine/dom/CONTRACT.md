# Contract — raikou.dom

Status: IMPLEMENTED (subset). Milestone: M1/M2.
Specs: WHATWG DOM Standard; HTML tree construction (subset).

- Inputs: `Vec<raikou.html.Token>` for `build`, or manual
  create/append/remove operations on a `Document`. `parse_document`
  tokenizes then builds with implied elements; `parse_fragment` builds
  without implied wrappers (used for `innerHTML`). The tree builder lives
  in `builder.blood` (M4d slice 11, split out of `dom.blood`): missing
  `html`/`head`/`body` are implied, top-level head-only elements go to
  head and other top-level nodes go to body, and an explicit `<html>`
  without head/body gets the missing element(s). `NodeKind.Element`
  carries an interned namespace id; `HTML_NAMESPACE` is the default for
  parsed/`create_element` nodes, `Document.create_element_ns(ns,
  qualified)` stores the given namespace (HTML lowercases the tag),
  `Document.namespace_uri(id) -> Option<str>` (None for empty namespace),
  and `Document.local_name(id) -> Option<str>` (part after the last `:`)
  are host helpers consumed by the bridge (M4d slice 12). Slice 23 adds
  `namespace_lookup.blood`: `Document.lookup_namespace_uri(id, Option<str>)`,
  `Document.lookup_prefix(id, Option<str>)`, and
  `Document.is_default_namespace(id, Option<str>)` implement the DOM
  locate-namespace algorithms over elements/documents/fragments/doctypes/
  character data and connected/disconnected Attr nodes, with the XML and
  XMLNS built-ins and `xmlns`/`xmlns:*` attributes. Slice 24 adds
  `pi_attributes.blood`: `Document.pi_attribute_list`, `pi_get_attribute`,
  `pi_has_attribute`, `pi_has_attributes`, `pi_set_attribute`,
  `pi_remove_attribute`, `pi_xml_name_valid`, and `pi_xml_char_valid` parse
  PI data as XML `PseudoAtts` (all-or-nothing, predefined/numeric
  references, XML Name/Char validation, duplicate rejection) and replace
  data through `set_character_data`; `range_from_points` in
  `range_values.blood` builds Range values for the JS bridge. Slice 25 adds
  `utf16.blood` (`utf16_len_of_bytes`, `utf16_len_of_str`, `slice_utf16`,
  `utf16_splice`); CharacterData append/insert/delete/replace/substring and
  `node_length`/JS `length` count UTF-16 code units. Slice 63 adds
  `utf16_encode_surrogate` and `utf16_normalize`: lone surrogate halves
  use U+E100..U+E8FF sentinel scalars, split boundaries emit sentinels,
  and adjacent high/low sentinels join into real scalar values. Slice 26 adds
  `Document.split_text_node` (UTF-16 `splitText`, inserting the new tail
  Text sibling and shortening the original) and `Document.whole_text`
  (concatenates the node and contiguous exclusive Text siblings in
  document order). Slice 28 adds HTML foreign-content namespaces in
  `builder.blood`: SVG/MathML element namespaces, SVG tag/attribute
  adjustments, MathML `definitionURL`, foreign attribute namespaces
  (`xlink:*`, `xml:*`, `xmlns`, `xmlns:xlink`), MathML text and HTML
  integration points, breakout tags, self-closing foreign elements, and
  case-insensitive foreign end tags. Slice 29 adds
  `parse_fragment_in_context(html, context_ns, context_tag)` for
  `innerHTML` fragment parsing in HTML/SVG/MathML contexts with
  namespace-aware element/attribute creation and rawtext context
  tokenization;   `get_elements_by_tag_name_from` and live tag collections
  use namespace-aware case rules (HTML elements in HTML documents lowercase
  the query; other namespaces and XML documents match case-sensitively).
  Slice 30 adds `MutationRecord.attribute_namespace_text()`,
  local-name attribute records, overlapping old-value preservation, and
  combined tree mutation records in `replace_child`/`replace_all`
  (silent detach with transient observers).
- Outputs: owned `Document` arena; queries return owned ids/strings.
- Errors: `DomError.NoSuchNode`/`HasParent`/`WrongNodeKind`/
  `InvalidDispatch` for mutations and dispatch; Range adds
  `IndexSizeError`/`InvalidNodeTypeError`/`WrongDocument` /
  `HierarchyRequest`/`InvalidState` (DOM Standard exception names);
  query APIs are total (unknown ids yield empty/None).
- Document URL and base URL (slice 33, `base_url.blood`): `url_of(d, doc)`
  defaults to `"about:blank"`; `set_url` stores a URL per document node.
  `base_url(d, id)` resolves the first HTML-namespace `<base>` element with
  an `href` attribute (document preorder) against the document URL; when
  there is none it returns the copied base URL from a clone, otherwise the
  document URL. Non-HTML-namespace base elements are ignored. Nodes use
  their owner document (`owner_of`); document nodes use themselves.
  `copy_base_url_to` stores the computed base URL when `clone_node` clones
  a Document node, so shallow clones keep it and a later inserted `<base>`
  overrides it. URL setters, history, blob URLs and navigation are absent.
- Node equality (slice 33, `equal.blood`): `nodes_equal(d, a, b)` implements
  the DOM "equals" algorithm: same node kind, doctype name/public/system
  id, element namespace/prefix/local name and attribute multiset by
  namespace/local name/value (attribute prefixes ignored), Attr
  namespace/local name/value, PI target/data, CharacterData data, then
  recursive same-length child comparison; Document/DocumentFragment
  compare children only.
- `move_before(node, parent, child)` (slice 32, `move_ops.blood`) implements
  the DOM §4.2.6 "move" algorithm: same-root check, ancestor check,
  child-parent check (`NoSuchNode`), node must be Element or CharacterData,
  Text into Document rejected, and the Document element/doctype rules;
  then the node is reordered (removal record on the old parent, insertion
  record on the new parent). Old parent is always non-null for a valid
  move. Deviations: no shadow trees, no slot/custom-element/moving-step
  hooks (no state reset to preserve).
- `insert_before(parent, child, reference)` and `append_child` implement
  the §4.2.3 pre-insert algorithm in `tree_ops.blood` (M4d slice 15):
  container parents only, host-including inclusive ancestor check,
  reference-child check, node-kind check, doctype placement, Document
  child limits (one element, one doctype, no Text; fragments checked by
  content), DocumentFragment insertion in order as one record. A node
  that already has a parent is moved (`remove` from the old parent then
  insert), not rejected. `Document.pre_insert`, `replace_child`
  (childrenToExclude = child), `replace_all` (childrenToExclude = all
  children) and CharacterData operations `append_data`, `insert_data`,
  `delete_data`, `replace_data`, `substring_data` are host APIs for the
  bridge. Offsets are UTF-16 code units (slice 25) and out-of-range
  offsets fail `IndexSizeError`.
- Per-node owner document: `Document.create_element_in`/
  `create_text_node_in`/`create_comment_in`/`create_document_fragment_in`/
  `create_element_ns_in`/`create_doctype_in` stamp an owner id;
  `Document.create_document_node` creates a detached Document node in the
  same arena; `owner_of`, `document_element_of`,
  `get_element_by_id_from`, `get_elements_by_tag_name_from` and
  `next_sibling_of` support multi-document trees. `HasParent` stays in the
  error enum for source compatibility but pre-insert no longer emits it.
- `clone_node(id, deep)` follows §4.4 clone subset: copies kind and
  attributes, deep copies the subtree; copy has no parent/listeners/
  observers; cloning the Document node fails `WrongNodeKind`.
- `NodeKind.DocumentFragment` is supported by the arena, serializer
  (serializes its children), Range lengths, and mutation records.
- `NodeKind.ProcessingInstruction { target, data }` and
  `NodeKind.CDATASection { data }` (M4d slice 16): created by
  `create_processing_instruction_in`/`create_processing_instruction` and
  `create_cdata_section_in`/`create_cdata_section`; `node_kind` returns
  `"processinginstruction"`/`"cdatasection"`, `character_data` returns PI
  data, `processing_instruction_target` returns the target, and
  `set_character_data` replaces data and queues a `characterData`
  mutation record for Text, Comment, CDATASection and PI.
  `serialize` writes `<?target?>` / `<?target data?>` and
  `<![CDATA[data]]>`. Pre-insert validity allows PI and Comment children
  of a Document; CDATASection is rejected there like Text (DOM §4.2.3).
  Clone copies both node kinds. Range CharacterData helpers live in
  `range_data.blood` (`is_char_data_node`, `char_data_of`,
  `replace_char_data`, `split_text`, `clone_part`); `node_length` and
  Range text cover CDATASection, and data replacement covers PI too.
  XML Name validation for `createProcessingInstruction` and the HTML
  `NotSupportedError` for `createCDATASection` happen at the JS bridge
  (XML documents allow CDATA sections; `]]>` is rejected); slice 18 adds
  `Document.content_type`/`set_content_type`, `Document.import_node`,
  `Document.clone_node` for documents, `Document.normalize_node`, doctype
  public/system ids, slice 19 per-document interface storage
  (`Document.set_document_interface`/`document_interface`, copied by
  document clone; default `HTMLDocument` for HTML documents and
  `Document` for XML documents), slice 20 `Document.prefix`
  (first-colon prefix), first-colon `Document.local_name`,
  `Document.set_owner`, and case-preserving `create_element_ns_in`, and
  `xml_parser.blood` `parse_xml_into`
  boundary (host `create_processing_instruction*` assumes validated
  arguments).
- Ownership: Document owns all nodes and its `raikou.core.Interner`.
  Nodes reference each other by `u64` arena index. Pre-insert moves a
  parented node to the new parent (spec behavior); cloning preserves
  the source node's owner document.
- Lifetimes: document lifetime; drop whole.
- Allocations: one node per token-ish unit; text tokens merge into a
  trailing Text sibling; serializer builds one output buffer.
- Effects: none (pure) for implemented surface.
- Invariants: node 0 is the Document root; void elements never have
  children or end tags; serializer output reparses to an identical
  serialization for the tokenizable subset (comments ending in "-"
  excepted — no round-trip-safe form exists).
- Known gaps: adoption agency, formatting reconstruction, foster
  parenting, template contents. Namespace support is partial: no
  qualified-name/prefix validation or full `xmlns` namespace switching.
  HTML foreign-content parsing implements the slice 28 subset; fragment
  parsing uses the target element context (slice 29) but does not copy
  context attributes, and rawtext fragment contexts treat all input as text.
- Host-bridge query surface (M4d slices 2–3, consumed by
  `engine/javascript/dom_bridge*.blood`, ADR-0005; ids/strings/results
  only): `Document.node_kind(id) -> str` (`"document"`,
  `"documentfragment"`, `"doctype"`, `"element"`, `"text"`,
  `"comment"`, `""` for unknown), `Document.character_data(id) ->
  Option<str>` (Text/Comment data),   `Document.attributes_of(id) ->
  Vec<(str, str)>` (resolved names in stored order); M4d slice 17 adds
  `Document.element_attribute_ids`, `get_attribute_node`,
  `get_attribute_node_ns`, `get_attribute_node_null_ns` (slice 62:
  qualified-name lookup for `get_attribute_node`/`get_attribute` matches
  the first attribute across namespaces; the null-namespace variant is
  for HTML reflection and CSS attribute selectors),
  `attribute_node_*`/`attribute_owner_element`,
  `create_attribute*`, `set_attribute*`, `remove_attribute*`,
  `set_attribute_node`, `remove_attribute_node`, `has_attributes`
  (`attrs.blood`, Attr arena nodes with `ownerElement` and namespace/
  prefix/localName), XML document helpers (`create_document_node_xml`,
  `is_xml_document`, and slice 85 `mark_xml_document` to mark an existing
  document node as XML, used by XML iframe navigations),
  `Document.doctype_name(id) -> Option<str>`,
  `Document.set_comment_data(id, data)` (mirrors `set_text_data` for
  comments and queues a `characterData` mutation record), and
  `Document.take_pending_observer(mut d) -> Option<(u64,
  Vec<MutationRecord>)>` (drains the next pending observer with its
  queued records, in creation order; the JS bridge converts these to
  `MutationRecord` objects), and `Document.has_pending_observers(d) ->
  bool` (cheap pending-set query for the bridge mutation-observer
  microtask queueing; `observe` adds the observer to the pending set).
  `MutationRecord` accessors:
  `record_kind() -> str`, `target_node() -> u64`, `added_nodes() ->
  Vec<u64>`, `removed_nodes() -> Vec<u64>`, `previous_sibling_id() ->
  Option<u64>`, `next_sibling_id() -> Option<u64>`,
  `attribute_name_value() -> Option<str>`, `old_value_text() ->
  Option<str>`. JS `querySelector`/`querySelectorAll` (M4d slice 4) are
  resolved in the `javascript` bridge with `raikou.selectors` scoped
  queries over the `Document`; the DOM module adds no selector API.

## Mutation observers (`mutations.blood`, implemented subset)

- Observers are numeric ids allocated by `create_mutation_observer`
  (creation-order delivery). `observe(target, id, ObserveOptions)`
  registers childList/attributes/characterData interest with
  subtree, attributeFilter, and old-value options; re-observing the
  same target+observer replaces its options.
- Records queue on append/remove (in `append_child`/`remove_child`,
  with sibling info), `set_attribute`/`remove_attribute`, and
  `set_text_data`, per the §4.4 interested-observers algorithm
  (inclusive ancestors, dedup per observer, mapped old values).
- Transient observers track detached subtrees until the next
  delivery. `take_records` drains without delivering;
  `disconnect_observer` unregisters everywhere and clears queues.
- `deliver_mutations(handler)` invokes the embedder closure per
  pending observer in creation order with its drained records; since
  M4d slices 3 and 8 the JavaScript bridge instead drains pending
  observers through `take_pending_observer` at spec-ordered VM microtask
  checkpoints, using `has_pending_observers` when queueing the notify
  microtask (and `deliver_mutations` shares the same internal drain
  helper).
  Mid-delivery external mutation is not expressible through the
  closure API (handler cannot reach the Document).

## Range (`range.blood`, implemented subset)

- Boundary points are `(node, offset)` values over the Document arena.
  Offsets are UTF-16 code units for Text/Comment and child indices for
  Document/Element, per DOM Standard §5.2-5.6.
- `Document.create_range()` starts collapsed at `(document, 0)`.
  Implemented: `set_start`, `set_end`, `set_start_before/after`,
  `set_end_before/after`, `select_node`, `select_node_contents`,
  `collapse`, `clone_range`, `detach` (no-op), `compare_point`,
  `compare_boundary_points` (START_TO_START / START_TO_END /
  END_TO_END / END_TO_START per §5.6 switch), `root_node`,
  `common_ancestor_container`, `is_point_in_range`, `intersects_node`,
  `text` (stringifier: Text descendants with partial end nodes).
- Errors: `NoSuchNode` (unknown id), `InvalidNodeTypeError`
  (doctype node or no parent for before/after/select), `IndexSizeError`
  (offset > node length), `WrongDocument` (points from different roots).
- Ownership: `Range` owns only its two boundary points (Copy values);
  all nodes remain owned by the Document. `clone_range` is independent.
- Mutations per §5.6: `delete_contents`, `extract_contents` and
  `clone_contents` (return a DocumentFragment node id in the same
  Document arena), `insert_node`, and `surround_contents`. These use
  `Document.insert_before`, `Document.clone_node`, and internal
  replace-data/split-text helpers (split inserts the new Text tail in
  the tree). `extract_contents`/`delete_contents` collapse the range
  to the spec's `(newNode, newOffset)` target.
- Not implemented (KNOWN_LIMITATIONS.md): live-range adjustment on general
  DOM tree mutations (ranges are values, not registered with the Document);
  the JavaScript bridge tracks live Range wrappers and collapses PI boundary
  points to offset 0 when PI pseudo-attribute data is replaced (slice 24).
  Full pre-insert validity for exotic cases remains (see `insert_before`).

## NodeList (`nodelist.blood`, implemented subset)

- Value snapshot of arena node ids: `NodeList.empty`, `NodeList.from`,
  `len`, `is_empty`, `item`, `index_of`, `contains`, `to_vec`;
  `Document.child_nodes` builds one from the current children.
- Deviations: core `NodeList` is a snapshot; `childNodes` is live per
  spec (documented). The JS bridge (M4d slice 5) exposes live
  `NodeList`/`HTMLCollection` wrappers and refreshes them after bridge
  mutations using existing DOM helpers; core `Document.child_nodes` is
  unchanged. `querySelectorAll` lists are static per spec and match
  both models.

## Events (`events.blood`, implemented subset)

- `Event` value (type/bubbles/cancelable/target/currentTarget/
  phase/defaultPrevented) created via `Event.new(name, EventInit)`;
  listeners registered by numeric handler id with
  `ListenerOptions { capture, once }` (duplicates ignored).
- `dispatch_event(doc, target, mut event, handler)` implements the
  DOM two-pass propagation (capture root→target, then bubble
  target→root when bubbles; at-target capture group fires in the
  capture pass, bubble group in the bubble pass, each in
  registration order). Handler returns HandlerResult driving
  stopPropagation / stopImmediatePropagation / preventDefault.
  Returns false iff a cancelable event was default-prevented;
  the event value is mutated in place (phase/currentTarget reset,
  stop flags cleared on exit, target retained).
- Snapshot + live-registration checks per spec §2.9; `once`
  listeners are removed before invocation.
- Deviations: no shadow-tree retargeting, no passive listeners,
  no JS bindings yet (M4); mid-dispatch external listener
  mutation is not expressible through the closure API (handler
  receives the event by borrow and cannot reach the Document);
  `fire_event` convenience wrapper included.

- Form owners (slice 35/99, `form_owner.blood`): `Document.is_form_element`,
  `Document.is_form_associated`, `Document.form_owner`,
  `Document.form_owner_custom` (form-associated custom elements),
  `Document.parser_associate_form`, `Document.reset_form_owners_on_remove`,
  `Document.reset_form_owners_on_move`, `Document.form_named_element`.
  The parser records associations from the HTML form pointer (including
  in-table forms that are inserted and popped); focus state is stored per
  document (`set_focused_element(doc, element)`, `focused_element(doc)`;
  0 = none) for bridge activeElement and selector :focus-within use; block start tags (including
  `p`, `div`, `table`, headings and lists) close an open `p` in simplified
  button scope (boundaries: table, cell, template, html), and an unmatched
  `</p>` inserts an empty `p` element; removal clears parser
  associations crossing the removed subtree; `moveBefore` preserves an
  association only when element and form move in the same subtree. No
  shadow trees or form attribute mutation reset hook.

- Node adoption (slice 36, `adopt.blood`): `Document.adopt_node`,
  `Document.adopt_external`, `Document.adopt_into_subtree` and
  `Document.adopt_for_insert` update node documents on a node, its
  inclusive descendants and their Attr nodes; DocumentFragments keep
  their own node document during insertion and only their children are
  adopted. Template contents owner documents and shadow roots are not
  implemented.

- Transient registered observers (slice 59, `mutations.blood`):
  `add_transient_observers` propagates transient registrations from
  ancestors that are themselves only observed through a transient
  registration (nested removed subtrees stay observed until delivery).
  `Document.observe` removes transient registrations whose source is the
  updated target registration, cascading through transient chain nodes, so
  re-observing a target stops removed-subtree observations through that
  target while other registrations keep observing. `observe()` does not
  append the observer to pending observers; only queued mutation records
  and transient registrations queue the mutation observer microtask
  (slice 60).

- Pre-insert/replace-all validation helpers (slice 64, `tree_ops.blood`):
  `Document.check_pre_insert` and `Document.check_replace_all` run the
  same bounds, container and hierarchy validity checks without mutating
  the tree; `pre_insert` and `replace_all` call them internally. The JS
  bridge uses them to validate before removing a node from its old parent,
  then revalidates insertion after removal-side `unload` handlers run.

- HTML DOCTYPE literals (slice 51): the HTML builder calls
  `Document.set_doctype_ids` for `Token.Doctype` public/system literals, and
  `Document.serialize` emits `PUBLIC "..."`/`SYSTEM "..."` identifiers.
  `Document.doctype_public_id` and `Document.doctype_system_id` serve the JS
  bridge; clone and isEqualNode already preserve and compare the IDs. Known
  gap: no force-quirks/compatMode tracking; malformed DOCTYPE error recovery
  is simplified.

- Top-layer open state (slice 72, `top_layer.blood`):
  `Document.set_modal_dialog(d, el, on)` / `Document.is_modal_dialog(d, el)`
  and `Document.set_popover_open(d, el, on)` /
  `Document.is_popover_open(d, el)` store open state by node id in the
  Document arena for bridge methods and `:modal`/`:popover-open` matching.
  State survives `moveBefore`; it is not copied by clone and is not cleared
  on removal from the tree.

M4d slice 92 (2026-12-28): `encoding_labels.blood` adds
`canonical_encoding_label(str) -> Option<str>` with the WHATWG encoding label
table (ASCII whitespace trim, lowercase, 218 labels, 37 canonical names).
Actual byte decoding is not included.

M4d slice 120 (2026-12-29): `builder.blood` adds
`parse_fragment_in_context_unsafe` (fragment parsing with declarative
shadow roots allowed); `build_impl_into_ctx` takes an allow-declarative
flag, and declarative shadow templates attach to fragment hosts except
the synthetic context element. `innerHTML` keeps declaring them disabled.

M4d slice 121 (2026-12-29): per-realm custom element registries are
bridge-side; the DOM module adds no API.

M4d slice 119 (2026-12-29): `radio.blood` adds HTML radio button group state:
`Document.radio_checked` stores per-node checkedness; `is_radio_input`,
`radio_is_checked`, `radio_set_checked` (unchecks other group members),
`radio_group_members` (same tree root, name and form owner),
`radio_group_has_checked`, `radio_matches_indeterminate` and
`radio_value_missing` are public helpers consumed by the bridge and
`raikou.selectors`. State is not copied by `clone_node`.

M4d slice 101 (2026-12-28): `custom_state.blood` adds
`Document.mark_custom_defined(d, id)` and `Document.is_custom_defined(d, id)`
backed by `Document.custom_defined_elements`; used by `:defined` selector
matching and custom element upgrade code.

M4d slice 122 (2026-12-29): `dom.blood` adds Document hovered/active
element chains (`hovered_elements`, `active_elements`) initialised in
`Document.new`; `top_layer.blood` exposes setters/getters
(`set_hovered_elements`, `is_hovered`, `set_active_elements`,
`is_active`) consumed by `raikou.selectors` `:hover`/`:active` matching
and the JS bridge. State is driven by the local testdriver action
sequence and refreshed after `moveBefore`.

## moveBefore validation, disconnect flag and slot assignment (slices 125-126)

- `Document.check_move_before(d, node, parent, child, require_same_root)` performs pre-move validation; `Document.move_before` requires the same shadow-including root. `Document.is_disconnecting`/`set_disconnecting` expose the transient flag set while removal/unload abort callbacks run; the DOM bridge permits loose root validation only during that window, then falls back to pre-insert when a state-preserving move is not possible.
- `Document.shadow_slot_assignment(root)` defaults to `"named"`; `Document.set_shadow_slot_assignment(root, "manual")` stores manual slotting (copied by fragment parsing, exposed on `ShadowRoot`). Manual roots assign no slots/nodes; in named roots only the first slot with a given name receives assigned nodes. `assigned_slot_of` and `assigned_nodes_for_slot` honor both rules.

M4d slice 128 (2026-12-29): `Document.fullscreen_elements` storage with `set_fullscreen_element(doc, Option<u64>)` and `fullscreen_element(doc)` supplies per-document fullscreen state for the JS Fullscreen API and ancestor chain (`engine/javascript/dom_bridge_fullscreen.blood`); slice 129 adds no core DOM API beyond child-document layout/styling consumption.

Slice 130: top-level head elements (`link`, `meta`, `script`, etc.) are placed in `head` only before body content starts; later ones go to `body` (with head whitespace after a head node kept in `head`). This fixes parser-created placement for WPT document/body order tests.

