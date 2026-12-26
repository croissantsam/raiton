# ADR-0005 — DOM↔JavaScript host bridge boundary (M4d slices 2–8)

Status: Accepted (M4d slice 2; extended by slices 3, 4, 5, 6, 7 and 8). Deciders: Architect role (§3.3).
Related: ADR-0004 (JavaScript runtime isolation/host boundary),
`engine/javascript/CONTRACT.md`, `engine/dom/CONTRACT.md`,
`engine/webidl/CONTRACT.md`.

## Context

ADR-0004 requires DOM/JavaScript interaction through an explicit host
interface (ids, strings, result codes only) and an explicit bridge built
on the WebIDL binding table. M4d slice 1 landed the WebIDL parser and
`BindingTable`. This slice connects `dom`, `webidl`, and `javascript`
without exposing `Document` internals or coupling the modules
circularly.

## Decision

1. **Ownership.** The bridge lives in `engine/javascript/dom_bridge*.blood`
   (`dom_bridge.blood`, `dom_bridge_members.blood`,
   `dom_bridge_methods.blood`, `dom_bridge_mutations.blood`,
   `dom_bridge_collections.blood`, `dom_bridge_inline.blood`,
   `dom_bridge_mutation_queue.blood`, `dom_bridge_tests.blood`;
   `namespace raiton.javascript`), next to the
   VM rather than in a new
   module (the module list in instruction §3.1 is unchanged). Dependency
   direction is `javascript` → `dom` public host-facing API,
   `javascript` → `webidl` binding descriptors, and (slice 4)
   `javascript` → `selectors` scoped query helpers (`selectors` already
   depends on `dom`). `dom`, `webidl` and `selectors` do not depend on
   `javascript`; no cycle exists.
2. **Host interface.** `dom` exposes a documented host-facing surface of
   ids, strings and `DomError` results only (`Document.node_kind`,
   `character_data`, `attributes_of`, `doctype_name`, `set_comment_data`,
   `take_pending_observer`, `has_pending_observers`, plus the existing
   tree/query/attribute/mutation/event functions and `MutationRecord`
   accessors). `observe` adds the observer to the DOM pending-observer
   set (spec pending mutation observers).
   JavaScript code never reads `Document.nodes`, the interner, or listener
   storage. `webidl` exposes snapshot accessors
   (`BindingTable.interface_names`, `InterfaceBinding.interface_name`,
   `parent_name`, `operation_names`, `attribute_entries`,
   `constant_entries`, `has_constructor`) and the spec-shaped
   `DOM_IDL` subset source.
3. **Bridge activation and ownership.** A `Document` can be moved into a
   `Vm` for a script session (`Vm.with_document` /
   `Vm.with_document_config`; `Vm.take_document` returns it). While a
   document is attached, `Vm` builds interface prototypes,
   constructors, constants and member dispatch entries from
   `webidl.generate(webidl.DOM_IDL)`. `dom` remains the single owner of
   node storage; `javascript` owns the JS heap and wrappers.
4. **JS wrappers.** Each DOM node is represented by a plain JS object with
   a hidden numeric `__raiton_node` id and the prototype for its node
   kind (`Document`, `Element`, `Text`, `Comment`, `DocumentFragment`,
   `DocumentType`, `Node` chain). A rooted wrapper cache in `Vm` gives
   one-to-one identity (`getElementById('a') === getElementById('a')`).
   JS heap values never alias arena memory; strings cross by copy.
5. **Dispatch.** Every interface operation/attribute/constructor gets a
   dynamic native id (`NID_DOM_BASE + member_index * 4 + kind`). The
   mapping from id to `(interface, member)` is stored in `Vm`; generic
   dispatch calls the matching DOM host function and converts results or
   `DomError` values (to `DOMException`-style errors; `TypeError` for
   illegal invocations/arguments). `Event`/`DOMException` constructors
   create JS objects; `MutationObserver` constructs an observer wrapper;
   all other interface constructors throw TypeError ("Illegal
   constructor") while still providing `.prototype` for `instanceof`.
6. **Events.** `addEventListener`/`removeEventListener`/`dispatchEvent`
   store JS callback lists in a hidden JS property on the wrapper (so GC
   traces them), and dispatch walks node ancestors gathered through the
   DOM host API before calling back into the VM. Event state lives in
   hidden properties on the JS event object.
7. **GC and roots.** Wrapper cache, interface prototypes and any values
   held by host code are registered as VM host roots in
   `vm_sync_roots`. The wrapper cache is the only strong edge from JS to
   DOM node ids; DOM nodes never own JS values.
8. **Mutation observers (slice 3).** `MutationObserver` wrappers carry
   hidden flag/callback/observer-id properties and use prototype
   `MutationObserver`; active wrappers live in a hidden JS registry
   object on `vm.global` (`__raiton_mutation_observers`, keyed by
   observer id string), so GC roots them without adding fields to `Vm`.
   `observe` validates the options dictionary and calls DOM `observe`;
   `disconnect` removes the registry entry; `takeRecords` returns JS
   `MutationRecord` objects. At microtask checkpoints, `vm_checkpoint`
   (called from `Vm.run`, `Vm.run_microtask_checkpoint`, `Vm.advance_time`
   and `Vm.run_next_task`) drains JS microtasks, then loops
   `Document.take_pending_observer`, converting records to JS objects and
   calling each observer callback through the VM; it repeats until both
   sides are empty. Ordering is approximated (microtasks first, then
   observers, then callback-queued microtasks; repeated rounds) and is
   not the spec's interleaved notify-observers microtask ordering.
   `MutationRecord` list properties are snapshot JS arrays, not NodeList.
9. **Selector queries (slice 4).** `Document`/`DocumentFragment`/`Element`
   expose `querySelector` and `querySelectorAll`. The bridge verifies a
   ParentNode receiver kind (`document`, `documentfragment`, or `element`),
   parses the selector string with `raiton.selectors.parse_selector_list_str`
   (invalid syntax maps to DOMException `SyntaxError`), and runs
   `raiton.selectors.query_selector_scoped`/
   `query_selector_all_scoped` over the attached `Document` under the
   existing take/restore pattern. `:scope` is the element itself for
   Element queries and the document element for Document queries (no
   match for a non-element root such as DocumentFragment). Results are
   static NodeList wrappers in tree order; `querySelector` returns the
   first wrapper or `null`. Selector matching inherits the
   `raiton.selectors` subset (dynamic-state pseudo-classes match false,
   named namespace prefixes never match, no shadow scoping).
10. **Live collections (slice 5).** `NodeList` and `HTMLCollection` are
    added to `DOM_IDL`; `childNodes`/`children`/`getElementsByTagName`
    return cached live collections. Values are JS arrays with the
    interface prototype (`@@iterator` copied from `Array.prototype`)
    and hidden brand/root/mode/filter properties; live collections are
    registered on a hidden global array and refreshed after bridge tree
    mutations via existing DOM host helpers (no new DOM API).
    `getElementsByTagName` works on Document and Element (descendants
    only, `*` and case-insensitive tags); `item` and `namedItem` are
    prototype methods with brand checks. `querySelectorAll` and
    `MutationRecord.addedNodes`/`removedNodes` are static NodeList
    wrappers. Array-backed containers (`Array.isArray` true, no
    collection named properties) and eager refresh only on bridge
    mutations are documented deviations.
11. **WPT runner subset (slice 6).** `main.blood` adds `raiton js
    <file|-> [html-file]`; `tools/wpt/run_testharness.py` runs local
    WPT-style HTML through local `testharness.js`/`idlharness.js` shims
    with JSON reports and a passed-count baseline (13 local fixture tests
    pass). Upstream WPT browser suites remain NOTRUN.
12. **Inline event handlers (slice 7).** Element and Document gain 21
    `attribute any on*` IDL attributes (documented HTML subset). Element
    content attributes compile on wrapper creation and bridge
    `setAttribute`/`removeAttribute` via the Function constructor
    (`event` parameter, `this` = element, `return false` cancels);
    IDL getters return the handler or null and setters take a callable
    or clear with non-callables without changing the content attribute.
    Hidden per-wrapper handler records feed a stable generated listener
    wrapper in the existing EventTarget listener list. Syntax errors
    clear the handler; no new DOM API was added. Window handlers,
    automatic load dispatch, inline scope extras and exact ordering
    remain documented gaps. Upstream WPT compatibility remains later
    work.
13. **MutationObserver microtask ordering (slice 8).** The bridge queues
    the spec "notify mutation observers" microtask after bridge mutations
    and `observe()` when the queued flag is false. The checkpoint
    interleaves it with real JS microtasks in queue order using a hidden
    ahead-job count on the observer registry; notify clears the flag,
    snapshots pending observers in creation order, drains records and
    calls callbacks. Callback mutations queue a fresh microtask at the
    tail. This supersedes the slice 3 approximation. Observer callback
    exceptions still propagate and stop the checkpoint (no
    report-exception channel); this limit is documented in
    `KNOWN_LIMITATIONS.md`.
14. **Upstream WPT testharness support (slice 9).** The local testharness
    shim now accepts `setup(fn)` and forwards callback arguments in
    `step_func`/`step_func_done` using rest parameters (the VM has no
    `arguments` object). `tools/wpt/run_testharness.py` wraps upstream
    `.window.js`/`.any.js` testharness items with META global/script
    handling and a blank document, classifies worker-only/variant tests
    NOTRUN, and records an upstream `dom/collections` baseline (12 PASS,
    43 FAIL, 1 ERROR, 1 NOTRUN; floor 12) gated by CI job
    `wpt-testharness`. No engine runtime API changed; the remaining
    failures are documented bridge/engine gaps.

## Consequences

- `javascript` has a compile-time dependency on `dom` public types
  (`Document`, `DomError`), `webidl` descriptors, and (slice 4)
  `raiton.selectors`; `selectors` depends on `dom`, so dependency order is
  `javascript` → `selectors` → `dom` with no cycle. Changes to the dom
  host-facing API, WebIDL accessors or selectors query surface must keep
  this contract stable.
- The WebIDL `DOM_IDL` subset is now production input to the VM; its
  deviations from WHATWG DOM (e.g., array-backed collections with no
  HTMLCollection named properties, eager refresh only after bridge
  mutations, static `NodeList` wrappers for `querySelectorAll` and
  `MutationRecord` node lists, readonly `outerHTML`, `attribute any`
  inline handler attributes with the documented subset/no Window
  handlers, selector subset limits, spec-ordered MutationObserver
  delivery with propagating callback exceptions) are documented in the
  route contracts and `KNOWN_LIMITATIONS.md`.
- String copies at the boundary, wrapper-cache lookups and live
  collection refreshes are measured by `bench_dom_bridge` (now including
  one observer delivery, `querySelectorAll`/`querySelector` calls, a
  cached live collection read with append/remove refresh, inline handler
  setup/click/clear and mutation-observer queue bookkeeping per
  iteration).
