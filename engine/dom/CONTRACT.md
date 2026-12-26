# Contract — raiton.dom

Status: IMPLEMENTED (subset). Milestone: M1/M2.
Specs: WHATWG DOM Standard; HTML tree construction (subset).

- Inputs: `Vec<raiton.html.Token>` for `build`, or manual
  create/append/remove operations on a `Document`.
- Outputs: owned `Document` arena; queries return owned ids/strings.
- Errors: `DomError.NoSuchNode`/`HasParent`/`WrongNodeKind`/
  `InvalidDispatch` for mutations and dispatch; Range adds
  `IndexSizeError`/`InvalidNodeTypeError`/`WrongDocument` /
  `HierarchyRequest`/`InvalidState` (DOM Standard exception names);
  query APIs are total (unknown ids yield empty/None).
- `insert_before(parent, child, reference)` implements the §4.2.3
  pre-insert subset: container parents only (Document/Element/
  DocumentFragment), reference must be a child or null, no ancestor
  cycles, Document child limits (one element, one doctype, no Text).
  DocumentFragment children are inserted in order as one childList
  record. `append_child` keeps its older permissive kinds contract,
  but now rejects self/ancestor insertion with `HierarchyRequest`
  (cycle prevention; DOM §4.2.3 pre-insert subset).
- `clone_node(id, deep)` follows §4.4 clone subset: copies kind and
  attributes, deep copies the subtree; copy has no parent/listeners/
  observers; cloning the Document node fails `WrongNodeKind`.
- `NodeKind.DocumentFragment` is supported by the arena, serializer
  (serializes its children), Range lengths, and mutation records.
- Ownership: Document owns all nodes and its `raiton.core.Interner`.
  Nodes reference each other by `u64` arena index. A child with a
  parent cannot be re-appended (`HasParent`).
- Lifetimes: document lifetime; drop whole.
- Allocations: one node per token-ish unit; text tokens merge into a
  trailing Text sibling; serializer builds one output buffer.
- Effects: none (pure) for implemented surface.
- Invariants: node 0 is the Document root; void elements never have
  children or end tags; serializer output reparses to an identical
  serialization for the tokenizable subset (comments ending in "-"
  excepted — no round-trip-safe form exists).
- Known gaps: adoption agency, formatting reconstruction, foster
  parenting, template contents.
- Host-bridge query surface (M4d slices 2–3, consumed by
  `engine/javascript/dom_bridge*.blood`, ADR-0005; ids/strings/results
  only): `Document.node_kind(id) -> str` (`"document"`,
  `"documentfragment"`, `"doctype"`, `"element"`, `"text"`,
  `"comment"`, `""` for unknown), `Document.character_data(id) ->
  Option<str>` (Text/Comment data), `Document.attributes_of(id) ->
  Vec<(str, str)>` (resolved names in stored order),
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
  resolved in the `javascript` bridge with `raiton.selectors` scoped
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
- Not implemented (KNOWN_LIMITATIONS.md): live-range adjustment on
  DOM tree mutations (ranges are values, not registered with the
  Document), and full pre-insert validity for exotic cases (see
  `insert_before` above).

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
