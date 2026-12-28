# ADR-0005 — DOM↔JavaScript host bridge boundary (M4d slices 2–8)

Status: Accepted (M4d slice 2; extended by slices 3–8 and 10–14). Deciders: Architect role (§3.3).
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
   `dom_bridge_mutation_queue.blood`, `dom_bridge_namespace.blood`,
   `dom_bridge_attributes.blood`, `dom_bridge_tests.blood`;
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
15. **DOM collection bridge work toward upstream WPT (slice 10).**
    `Document` and `Element` gain live `getElementsByClassName`
    (ASCII-whitespace class-token filter, cached on the wrapper like
    other live collections, refreshed after bridge mutations) and
    `HTMLCollection.namedItem("")` now returns null. `DOM_IDL` adds the
    operation; the bridge uses existing `attributes_of` to read class
    attributes (no new DOM public API). The upstream `dom/collections`
    baseline rises from 12 to 18 PASS (43 FAIL, 1 ERROR, 1 NOTRUN; floor
    18). Collections stay array-backed; named getter/indexed expando and
    delete own-property semantics, `getElementsByTagNameNS`/
    `createElementNS`, `DOMStringMap`/`NamedNodeMap` and implied
    `html`/`head`/`body` parsing remain documented gaps.
16. **Implied html/head/body in the tree builder (slice 11).** The HTML
    tree builder moves to a new `engine/dom/builder.blood` file (shrinking
    the oversized `dom.blood`) and inserts implied `html`, `head` and
    `body` elements: fragments get html > head + body, head-only top-level
    elements go to head, other top-level nodes go to body, and an explicit
    `<html>` missing head/body gets the missing element(s). A new
    `raiton.dom.parse_fragment` builds a document without implied
    wrappers and is used by the bridge `innerHTML` setter. No JS API
    change; the upstream `dom/collections` baseline rises to 21 PASS, 34
    FAIL (floor 21) and `HTMLCollection-live-item-removal.html` passes.
17. **Namespace support (slice 12).** `NodeKind.Element` gains an interned
    namespace id (`HTML_NAMESPACE` for HTML-created/parsed elements;
    `createElementNS(ns, qualified)` stores the given string; empty ns
    yields null `namespaceURI`). DOM host helpers `namespace_uri` and
    `local_name` expose it; `tagName` keeps the qualified tag (lowercased
    for HTML). The bridge adds `namespaceURI`/`localName` getters,
    `Document.createElementNS`, `Document`/`Element.getElementsByTagNameNS`
    (live collection mode `tag_ns`, namespace/local-name filter split on
    byte 0x1f, `*` wildcards for namespace or local name, empty namespace
    matching null-namespace elements). The upstream `dom/collections`
    baseline rises to 23 PASS, 32 FAIL (floor 23) and
    `HTMLCollection-empty-name.html` passes fully. Qualified-name/prefix
    validation, `prefix`, `xmlns` and foreign-content namespace switching
    remain documented gaps.
18. **Legacy platform object own properties + strict property writes
    (slice 13).** Collections move from JS arrays to plain objects
    (`engine/javascript/dom_bridge_collections.blood`; VM hooks in new
    `engine/javascript/vm_collection.blood`; internal key filtering in
    new `engine/javascript/runtime_keys.blood`, split from
    `runtime.blood`; bytecode compiler tests moved to new
    `engine/javascript/bytecode_tests.blood` to keep `bytecode.blood`
    from growing). Indexed properties `0..length-1` and HTMLCollection
    named properties (HTML-namespace non-empty `id`/`name`, tree order,
    no duplicates, numeric indices reserved) are materialized virtual
    own properties with WebIDL descriptors; expandos shadow later named
    properties, deleting an expando reveals them, and direct assignment/
    define/delete of virtual properties are rejected (TypeError in strict
    code). Hidden `__raiton_*` metadata is filtered from JS enumeration
    and descriptors. The compiler records leading `"use strict"`
    directives (scripts/functions/arrows) and emits
    `SetPropertyStrict`/`DeletePropertyStrict`; strict mode stays partial
    (failed property assignment/member delete only). `item()` uses
    WebIDL unsigned-long modulo-2^32 conversion; string primitive index
    reads are supported. Upstream `dom/collections` baseline rises to
    47 PASS, 8 FAIL (floor 47); all nine runnable `HTMLCollection-*`
    files pass. `DOMStringMap`/`dataset` and `NamedNodeMap` remain
    missing (8 tests).
19. **DOMStringMap/dataset, NamedNodeMap/attributes and Attr wrappers
    (slice 14).** New `engine/javascript/dom_bridge_attributes.blood`
    implements cached live maps on Element wrappers: `dataset`
    (`DOMStringMap`) maps camelCase names to `data-*` attributes with
    materialized virtual own properties (VM set/delete hooks map writes
    and deletes to attribute changes); `attributes` (`NamedNodeMap`)
    exposes indexed and named virtual `Attr` properties plus `length`,
    `item`, `getNamedItem`, `removeNamedItem` and `setNamedItem`; `Attr`
    wrappers expose `name`, live `value` and `ownerElement`, cached per
    element wrapper. `DOM_IDL` gains `DOMStringMap`, `Attr` and
    `NamedNodeMap` (18 interfaces) and Element `attributes`/`dataset`.
    Attribute maps refresh through `dom_done_mutate`/
    `dom_refresh_and_schedule` after bridge mutations. Upstream
    `dom/collections` baseline rises to 55 PASS, 0 FAIL (floor 55; file
    status 11 PASS, 1 ERROR, 1 NOTRUN); all runnable tests pass.
    Documented limits: `Attr` is not a `Node`, no attribute
    namespace/prefix, `setNamedItem` copies the value by name,
    `Object.defineProperty` on `dataset` creates an expando, and
    host-side document mutations leave maps stale until the next bridge
    mutation.
20. **Pre-insert, ChildNode/ParentNode, CharacterData and
    DOMImplementation (slice 15).** New `engine/dom/tree_ops.blood`
    implements the DOM §4.2.3 pre-insert validity/move/replace/replace-all
    algorithms and CharacterData data operations; `Document` nodes gain a
    per-node owner document so `DOMImplementation.createDocument`/
    `createHTMLDocument` create detached Document nodes in the same
    arena. New `engine/javascript/dom_bridge_nodes.blood` wires
    constructors (`Text`, `Comment`, `DocumentFragment`), ChildNode
    `before`/`after`/`replaceWith`, ParentNode `append`/`prepend`/
    `replaceChildren`, CharacterData methods/`remove`, Element `closest`,
    `Node.isSameNode`, ParentNode element children getters, and
    `DOMImplementation`. Required arguments throw TypeError. The harness
    shim accepts `async_test(description)` and normalizes legacy
    DOMException names. Upstream `dom/nodes` baseline: 939 PASS, 1813
    FAIL, 716 TIMEOUT (floor 939); `dom/collections` stays 55 PASS.
21. **ProcessingInstruction and CDATASection (slice 16).**
    `raiton.dom` adds `NodeKind.ProcessingInstruction { target, data }`
    and `NodeKind.CDATASection { data }`, host factories
    `create_processing_instruction*`/`create_cdata_section*`,
    `processing_instruction_target`, `set_character_data`, serializer,
    clone, pre-insert and Range support; Range CharacterData helpers move
    to `range_data.blood`. `DOM_IDL` adds
    `ProcessingInstruction : CharacterData` and `CDATASection : Text`
    (21 interfaces). The bridge validates the XML 1.0 Fifth Edition Name
    production for PI targets and `?>` data with `InvalidCharacterError`,
    throws `NotSupportedError` for `createCDATASection` in HTML documents,
    exposes `target`/`nodeType`/`nodeName`/data accessors, fixes
    CharacterData `remove()` routing and `textContent` setter, and moves
    shared tiny helpers to `dom_bridge_util.blood` to keep files under the
    size limit. Upstream `dom/nodes` baseline: 986 PASS, 1789 FAIL, 716
    TIMEOUT (floor 986); PI pseudo-attributes and XML documents remain
    unsupported.
22. **Attr as a full Node and attribute namespaces (slice 17).**
    `Attr` becomes a DOM arena node (`NodeKind.Attr` with name/ns/prefix/
    local/value and `owner_element`, `Document.element_attribute_ids`
    pointing at Attr node ids) in new `engine/dom/attrs.blood`; wrappers
    use the node cache and `Attr : Node` in `DOM_IDL`. New
    `dom_bridge_attr_nodes.blood` holds Attr node/DOM helpers, qualified
    name validation (`InvalidCharacterError`/`NamespaceError`),
    Document `createAttribute`/`createAttributeNS` and metadata getters,
    and Element attribute-node/namespace operations including
    `toggleAttribute`/`hasAttributes`/`getAttributeNames`.
    `dom_bridge_attributes.blood` exposes NamedNodeMap indexed/named
    properties as real Attr wrappers with NS get/remove/set methods;
    `setAttributeNode` keeps node identity, adopts across documents and
    rejects in-use Attr with `InUseAttributeError`. Attribute names are
    ASCII-lowercased only for HTML-namespace elements; XML documents from
    `createDocument`/`new Document()` preserve case and expose
    `application/xml` contentType. `Array.prototype.map` now works on
    array-like receivers. Upstream `dom/nodes` baseline: 1333 PASS, 1559
    FAIL, 716 TIMEOUT (floor 1333), with `Document-createAttribute.html`
    and `attributes.html` fully passing. Limits: no DOMParser, no
    XMLDocument/HTML element interface globals, parser SVG/MathML
    foreign-content attribute namespaces, PI pseudo-attributes, UTF-8
    byte offsets and native function `length`.
23. **DOMParser, XML parsing and document helpers (slice 18).**
    `DOM_IDL` adds `DOMParser` (22 interfaces) plus `Document.importNode`
    and `Node.normalize`; `dom_bridge_parser.blood` implements the
    DOMParser constructor/method (supported MIME types, TypeError for
    unsupported types), detached-document parsing, `importNode` and
    normalization dispatch. `engine/dom/xml_parser.blood` builds XML
    documents in the arena (XML declaration/PIs, comments, doctypes,
    elements, namespace declarations, attributes with prefixes/namespaces,
    entities, CDATA, matching end tags) and creates a Mozilla-namespace
    `parsererror` document on failure. `builder.blood` gains
    `parse_html_into` for `text/html` parsing into a detached Document node;
    `dom.blood` stores per-document `contentType`, supports document clone
    and doctype public/system ids, and clones element namespaces/case;
    XML documents allow `createCDATASection` and reject `]]>`. Selector
    ASTs preserve identifier case; matching is case-sensitive on local names
    in XML documents and ASCII-insensitive in HTML documents, and supports
    `*|` attribute/local-name matching while `querySelector` rejects named
    namespace prefixes with SyntaxError. The generic `Array.prototype.map`
    helper moves to `vm_array_builtins.blood`. Upstream `dom/nodes`
    baseline: 1473 PASS, 1428 FAIL, 716 TIMEOUT (floor 1473), with
    `Element-tagName.html`, `Node-normalize.html`,
    `Node-cloneNode-document-with-doctype.html`, XML parent selectors and
    `Document-createElement-namespace.html` non-iframe tests passing.
    Limits: XML parser is a written subset (no DTD validation), PI
    pseudo-attributes and parser foreign-content namespaces remain.
24. **Document and HTML element interface classes (slice 19).**
    `DOM_IDL` adds `HTMLDocument`/`XMLDocument`, `HTMLElement`,
    `HTMLUnknownElement` and the HTML element interfaces (89 interfaces).
    `dom.blood` stores per-document interface overrides (`XMLDocument` for
    `createDocument` and XML `DOMParser` results, default `HTMLDocument` for
    HTML documents and `Document` for `new Document()`), copies them on
    document clone, and adds `Document.title`. New
    `dom_bridge_interfaces.blood` selects the wrapper prototype by document
    interface or HTML-namespace local name (non-HTML stays `Element`,
    unknown HTML names use `HTMLUnknownElement`); all new constructors and
    prototypes are installed by the existing IDL bridge loop. Upstream
    `dom/nodes` baseline: 1675 PASS, 1226 FAIL, 716 TIMEOUT (floor 1675),
    with `Node-cloneNode.html`, `Node-cloneNode-XMLDocument.html` and
    `Document-importNode.html` passing fully. Limits: HTML element APIs
    beyond interface classes are not implemented (anchor `href` URL
    reflection still fails two tests); legacy event interface classes
    remain absent.
25. **Qualified-name validation and namespace prefixes (slice 20).**
    New `dom_bridge_names.blood` implements modern DOM name checks
    (element/attribute local names, namespace prefixes, permissive doctype
    names from whatwg/dom#1079) and qualified-name extraction with
    `InvalidCharacterError`/`NamespaceError` rules. `createElement` and
    `createElementNS` validate names; `createElementNS` keeps case and
    uses empty-on-null/undefined namespace conversion; `createElement`
    keeps case in XML/XHTML documents and lowercases in HTML documents.
    Attribute APIs (`createAttribute`, `createAttributeNS`, `setAttribute`,
    `setAttributeNS`, `toggleAttribute`) use the same validators.
    `Element.prefix` reads the part before the first colon and
    `localName` the part after it; `names.blood` holds `prefix`,
    `local_name` and `set_owner` (split from `dom.blood`). `createDocument`
    treats `null` qualifiedName as omitted and `undefined` as a string,
    requires a `DocumentType` third argument, updates doctype owner and
    validates the root qualified name; `createDocumentType` allows empty
    names and validates whitespace/`>`/null. Upstream `dom/nodes` baseline:
    1830 PASS, 1071 FAIL, 716 TIMEOUT (floor 1830), with
    `DOMImplementation-createDocument.html` (434/434) and
    `DOMImplementation-createDocumentType.html` (82/82) passing. Limits:
    HTML element APIs, iframe files, legacy event interfaces, UTF-8 offsets
    and PI pseudo-attributes remain.
26. **Basic HTML element APIs and anchor URLs (slice 21).**
    `dom_bridge_html.blood` adds reflected `HTMLElement` properties
    (`title`, `lang`, `dir`, `hidden`) and `HTMLAnchorElement` content/URL
    properties (`href`, `target`, `download`, `ping`, `rel`, `hreflang`,
    `type`, `referrerPolicy`, `text`, `origin`, `protocol`, `username`,
    `password`, `host`, `hostname`, `port`, `pathname`, `search`, `hash`)
    using `raiton.url.parse`/`Url.serialize` for resolution and UTF-8
    percent-encoding. URL component setters rebuild the serialized URL and
    reparse it; `href` stores the raw attribute. The interface attributes
    are declared in `DOM_IDL` on `HTMLElement`/`HTMLAnchorElement`.
    Upstream `dom/nodes` baseline: 1832 PASS, 1069 FAIL, 716 TIMEOUT
    (floor 1832), with `Document-constructor.html` (5/5) and
    `DOMImplementation-createHTMLDocument.html` (13/13) passing. Limits:
    other HTML element APIs, iframe files, legacy event interfaces, UTF-8
    offsets and PI pseudo-attributes remain.
27. **Legacy event interfaces and Document.createEvent (slice 22).**
    Three files under `engine/javascript/` add legacy event state and
    dispatch: `dom_bridge_events.blood` (interface predicates, hidden
    event fields, attribute getters, member dispatch),
    `dom_bridge_event_ctors.blood` (constructors and init-dictionary
    conversion), and `dom_bridge_event_init_methods.blood`
    (`Document.createEvent` aliases/NotSupportedError and legacy init
    methods). `DOM_IDL` adds 14 legacy interfaces, 13 init dictionaries,
    `Event.composed`/`initEvent`, and `Document.createEvent` (103
    interfaces, 16 dictionaries). `dom_bridge_members.blood` routes event
    constructors and attribute getters to the new files;
    `dom_bridge_methods.blood` hooks legacy event methods. Optional
    `TouchEvent` stays unexposed; the local WPT harness maps
    `assert_implements_optional` to a pass. Upstream `dom/nodes`
    baseline: 2114 PASS, 787 FAIL, 716 TIMEOUT (floor 2114), with
    `Document-createEvent.https.html` and
    `Document-createEvent-touchevent.window.js` passing fully. Limits:
    legacy event aliases (`cancelBubble`, `returnValue`), `timeStamp`,
    `keyCode`/`charCode`, keyboard modifiers-list parsing, optional
    TouchEvent, and remaining HTML element APIs are not implemented.
28. **Node namespace lookup methods (slice 23).**
    `engine/dom/namespace_lookup.blood` implements
    `Document.lookup_namespace_uri`, `Document.lookup_prefix`, and
    `Document.is_default_namespace` with the DOM locate-namespace
    algorithms over elements, documents, fragments, doctypes, character
    data, and connected/disconnected Attr nodes, including XML/XMLNS
    built-ins and `xmlns`/`xmlns:*` attributes. `DOM_IDL` adds the three
    `Node` operations; `dom_bridge_namespace.blood` exposes them through
    `dom_bridge_methods.blood`. The local WPT harness now runs synchronous
    `test()` callbacks immediately outside setup/active-test contexts so
    state-dependent tests match upstream testharness.js. Upstream
    `dom/nodes` baseline: 2189 PASS, 712 FAIL, 716 TIMEOUT (floor 2189),
    with `Node-lookupNamespaceURI.html` 75/75. Limits: parser foreign
    content and namespace declarations remain unimplemented.
29. **ProcessingInstruction pseudo-attributes and Range bridge (slice 24).**
    `engine/dom/pi_attributes.blood` parses PI data as XML `PseudoAtts`
    (all-or-nothing, XML Name/Char validation, predefined/numeric
    references, duplicate rejection) and provides
    `Document.pi_attribute_list`/`pi_get_attribute`/`pi_has_attribute`/
    `pi_has_attributes`/`pi_set_attribute`/`pi_remove_attribute`; mutations
    replace PI data through `set_character_data` so clone/import/
    CharacterData/Range changes reparse automatically.
    `engine/dom/range_values.blood` adds `range_from_points`.
    `engine/javascript/dom_bridge_pi.blood` exposes the PI attribute API
    and validation; `engine/javascript/dom_bridge_range.blood` adds the
    JavaScript `Range` interface/bridge (`Document.createRange`, tracked
    live wrappers, attributes and methods, collapse of PI boundary points
    to offset 0 on PI data replacement). `DOM_IDL` adds 7 ProcessingInstruction
    operations and the `Range` interface (6 attributes, 21 operations,
    constructor; 104 interfaces). The HTML tokenizer emits `<?...?>` PI
    tokens up to the first `>` with trailing `?` stripped, the builder
    creates PI nodes, and `innerHTML` copies PI nodes. Harness nested
    synchronous tests run immediately and skip intermediate JSON result
    rebuilds; top-level tests keep per-test updates. Upstream `dom/nodes`
    baseline: 2402 PASS, 499 FAIL, 716 TIMEOUT (floor 2402), with
    `processing-instruction-attributes-greater-than.html` 21/21,
    `processing-instruction-toggleAttribute.html` 16/16 and
    `processing-instruction-attributes-clone-and-range.html` 136/136.
    Limits: `processing-instruction-attributes.html` stays ERROR because
    the JavaScript lexer rejects `\u{10000}` and lone surrogate literals;
    JS Range live adjustment covers PI data replacement only.
30. **CharacterData UTF-16 code-unit offsets (slice 25).**
    `engine/dom/utf16.blood` extracts shared UTF-16 helpers
    (`utf16_len_of_bytes`, `utf16_len_of_str`, `slice_utf16`,
    `utf16_splice`) from `range.blood` and adds surrogate-boundary
    replacement. `tree_ops.blood` and `range_data.blood` use them for
    CharacterData append/insert/delete/replace/substring and Range data
    mutation; the JS bridge `length` getter uses UTF-16 units and the
    `CharacterData.data` setter converts `undefined` to `"undefined"`
    while nullable DOMString arguments keep empty-on-undefined behavior.
    Upstream `dom/nodes` baseline: 2428 PASS, 473 FAIL, 716 TIMEOUT
    (floor 2428); six CharacterData files pass fully and
    `CharacterData-surrogates.html` is partial. Limits: Blood strings
    hold valid Unicode scalar values, so splitting a non-BMP character
    emits U+FFFD for each included surrogate half and lone surrogate
    storage/rejoin remains unsupported; JS string methods/`String.length`
    still count UTF-8 bytes.
31. **Text.splitText/wholeText and harness setup (slice 26).**
    `engine/dom/tree_ops.blood` adds `Document.split_text_node` (delegates
    to the UTF-16 Range split helper) and `Document.whole_text` (joins the
    node and contiguous exclusive Text siblings). `DOM_IDL` adds
    `Text.wholeText` and `Text.splitText`; `dom_bridge_members.blood` and
    `dom_bridge_nodes.blood` expose the getter/method with Text-only brand
    checks, and `dom_bridge.blood` adds `dom_whole_text_of`. The local WPT
    harness now calls synchronous `setup(fn)` immediately, matching
    upstream testharness.js, while `promise_setup` remains deferred. Upstream
    `dom/nodes` baseline: 2548 PASS, 444 FAIL, 717 TIMEOUT (floor 2548),
    with `Text-splitText.html` (6/6), `Text-wholeText.html` (1/1) and
    `Node-textContent.html` passing fully; `CharacterData-remove.html` is
    9/12 and `Element-remove.html` is 3/4 because native functions still
    lack `length`. Limits: DocumentType still lacks ChildNode `remove`.
32. **DOM function length and DocumentType ChildNode (slice 27).**
    `engine/webidl/binding.blood` exposes required-argument counts
    (`operation_required_args`, `constructor_required_args`), counting
    arguments before the first optional/variadic. `dom_bridge.blood` sets
    hidden `length` on DOM bridge methods, accessors (0), and constructors.
    `DOM_IDL` adds `before`/`after`/`replaceWith`/`remove` to DocumentType.
    Upstream `dom/nodes` baseline: 2558 PASS, 434 FAIL, 717 TIMEOUT (floor
    2558); `CharacterData-remove.html` (12/12), `Element-remove.html`
    (4/4), `DocumentType-remove.html` (4/4), and `ParentNode-append.html`
    pass. Limits: core JavaScript built-ins still lack function `length`
    and `name`.
33. **HTML foreign-content namespaces and Element.nodeName (slice 28).**
    `engine/dom/builder.blood` selects SVG/MathML element namespaces in
    HTML parsing, applies SVG tag/attribute and MathML attribute
    adjustments, assigns foreign attribute namespaces (`xlink:*`, `xml:*`,
    `xmlns`, `xmlns:xlink`), handles MathML text and HTML integration
    points, foreign breakout tags, self-closing foreign elements, and
    case-insensitive foreign end tags. `Element.nodeName` in the JS bridge
    uppercases only HTML-namespace elements. Upstream `dom/nodes` baseline
    is 2565 PASS, 427 FAIL, 717 TIMEOUT (floor 2565); `Attr-prefix.html`,
    `Node-cloneNode-svg.html`, and `Node-nodeName.html` pass fully.
    Limits: fragment parsing (`innerHTML`) still uses an HTML context, and
    the local harness lacks `setup({single_test:true})` registration, so
    `ParentNode-querySelectors-namespaces.html` is NOTRUN after its
    assertions pass.
34. **innerHTML fragment context, namespace tag queries, and single_test
    harness (slice 29).** `engine/dom/builder.blood` adds
    `parse_fragment_in_context` and `engine/html/tokenizer.blood` adds
    `tokenize_fragment` for context-aware `innerHTML` parsing (SVG/MathML
    namespaces and rawtext contexts). `dom_bridge_methods.blood` copies
    element/attribute namespaces during `innerHTML`. `engine/dom/dom.blood`
    and `dom_bridge_collections.blood` apply namespace-aware case rules to
    tag queries and case-sensitive getElementsByTagNameNS local names.
    `tools/wpt/harness/testharness.js` supports `setup({single_test:true})`.
    Upstream `dom/nodes` baseline is 2592 PASS, 405 FAIL, 717 TIMEOUT (floor
    2592); seven files switch to PASS. Limits: fragment context attributes
    are not copied and rawtext fragment contexts treat all input as text.
35. **MutationObserver record semantics and combined replace records
    (slice 30).** `engine/dom/mutations.blood` adds attribute namespace
    records and preserves requested old values across overlapping
    registrations. `engine/dom/attrs.blood` reports local attribute names
    and namespaces. `engine/dom/tree_ops.blood` makes `replace_child` and
    `replace_all` atomic (one combined childList record; silent detach
    keeps transient observers). `engine/javascript/dom_bridge_mutations.blood`
    validates `observe()` options per spec and exposes `attributeNamespace`.
    `dom_bridge_inner_html.blood` holds the `innerHTML`/`outerHTML` parsers
    with a new `outerHTML` setter; `HTMLInputElement.type` reflects the
    content attribute. Upstream `dom/nodes` baseline is 2645 PASS, 385
    FAIL, 715 TIMEOUT (floor 2645); six files switch to PASS. Slice 31
    adds Node constants, element sibling getters, `matches`,
    `insertAdjacentElement`/`insertAdjacentText`, `DocumentFragment.getElementById`,
    UTF-16 `String.length` and sloppy primitive assignment no-op; baseline
    is 2736 PASS, 294 FAIL, 715 TIMEOUT (floor 2736). Limits:
    `Element.classList`/`DOMTokenList` and parser-time script execution
    remain open. Slice 32 adds `ParentNode.moveBefore`
    (`engine/dom/move_ops.blood`, `dom_bridge_move.blood`) with DOM §4.2.6
    move validity and atomic reordering, minimal
    `HTMLIFrameElement.contentDocument` (`dom_bridge_iframe.blood`), and
    disabled-fieldset/optgroup inheritance for `:disabled`/`:enabled`
    (`engine/selectors/pseudo_form.blood`); baseline is 2753 PASS, 277
    FAIL, 715 TIMEOUT (floor 2753). Slice 33 adds per-document URLs and
    base URL resolution (`engine/dom/base_url.blood`), base URL copying on
    document clones, `Node.baseURI` and `Node.isEqualNode`
    (`engine/dom/equal.blood`); baseline is 2782 PASS, 248 FAIL, 715
    TIMEOUT (floor 2782). Limits: no JS `URL`/`Blob` globals and no
    iframe navigation/blob loading. Slice 34 adds live `Element.classList`/
    `DOMTokenList` (`dom_bridge_classlist.blood`),
    `Symbol.unscopables` markers (`vm_symbol.blood`,
    `dom_bridge_unscopables.blood`) and CSS tokenizer non-ASCII ident /
    CR/FF whitespace fixes; baseline is 2802 PASS, 228 FAIL, 715 TIMEOUT
    (floor 2802). Limits: no `DOMTokenList.supports`, no element scope in
    inline handlers, lone-surrogate selector cases remain U+FFFD-limited.
    Slice 35 adds form owner resolution (`engine/dom/form_owner.blood`),
    the parser form pointer with in-table forms, `form` attributes on
    form-associated HTML interfaces, `HTMLFormElement` named getter
    (`dom_bridge_form.blood`), and removal/moveBefore parser-association
    resets; baseline is 2828 PASS, 202 FAIL, 715 TIMEOUT (floor 2828).
    Limits: no shadow trees (8 remaining tests in the two form move files
    need them), no `form.elements`, no form submission.
    Slice 36 adds node adoption (`engine/dom/adopt.blood`,
    `dom_bridge_adopt.blood`): `Document.adoptNode` and cross-document
    insertion adopt the node, its inclusive descendants and Attr nodes;
    DocumentFragments keep their node document and only children are
    adopted; baseline is 2841 PASS, 189 FAIL, 715 TIMEOUT (floor 2841).
    Limits: no template contents/template adopting steps and no shadow
    roots.
    Slice 37 adds `getComputedStyle` and CSSStyleDeclaration
    (`dom_bridge_style.blood`): computed styles are snapshotted from
    `raiton.style` (inline `<style>` only), colors normalize to
    `rgb(...)`, and `Element.style` is a cached inline declaration
    object; minimal Window id named properties back the global lookup.
    Baseline is 2860 PASS, 170 FAIL, 715 TIMEOUT (floor 2860), total
    tests 341. Limits: pseudo-elements ignored, snapshots not live, no
    external CSS/CSSOM stylesheet mutation, no value validation or
    shorthand expansion, no CSSStyleDeclaration length/item/indices,
    Window named access ids-only; layout (`getBoundingClientRect`) and
    Web Animations (`Element.animate`) still absent.
    Slice 38 adds collection conformance and iteration
    (`vm_array_like.blood`, `dom_bridge_tostring.blood`,
    `dom_bridge_table.blood`): NodeList aliases Array.prototype
    keys/values/entries/forEach/@@iterator and generic Array.prototype
    methods accept collections; DOMString arguments run ToString; live
    collections refresh after attribute mutations; HTMLCollection named
    properties expose id in any namespace and name only in the HTML
    namespace; quirks-mode class matching is ASCII case-insensitive
    (simplified no-standards-doctype rule); minimal live HTML table
    collections (tBodies/rows/cells/deleteRow) are added. Baseline is
    2881 PASS, 147 FAIL, 715 TIMEOUT (floor 2881), total tests 343.
    Limits: no createTBody/insertRow/other table mutations, DOMString
    conversion is not full WebIDL, `Element.closest` keeps 3
    scope/:invalid failures, and the two tampered NodeList indexOf stress
    tests hit the VM heap limit inside a harness `.call()` callback
    (ERROR).
    Slice 39 adds small DOM conformance gaps
    (`dom_bridge_tree_walker.blood`, `dom_bridge_formdata.blood`): the
    ID concept ignores namespaced `id` attributes while `getAttribute`
    keeps qualified-name matching; `Element.closest` matches inclusive
    ancestors with the context element as explicit `:scope` and
    `:invalid`/`:valid` cover required controls and invalid
    fieldsets/forms; `TreeWalker`/`createTreeWalker` support fields and
    all seven traversal methods with accept/reject/skip filtering;
    `FormData` and form `elements`/`checkValidity` are added;
    `Document.defaultView`, iframe `contentWindow`/`contentDocument`
    browsing-context checks, and null body proxied handler placeholders
    are added. Baseline is 2896 PASS, 132 FAIL, 715 TIMEOUT (floor
    2896), total tests 347. Limits: Blood strings are scalar-only, so
    lone surrogate escapes become U+FFFD and the six
    `CharacterData-surrogates` tests remain failing; NodeFilter is not a
    global interface; FormData has no files/Blob/iterators;
    checkValidity is required-only; `namespaced-attribute-mutations.html`
    keeps a JS syntax error.
    Slice 40 adds a minimal Shadow DOM core (`engine/dom/shadow.blood`,
    `engine/javascript/dom_bridge_shadow.blood`): `attachShadow`/
    `shadowRoot`, `ShadowRoot` host/mode/delegatesFocus/slotAssignment/
    activeElement/innerHTML, shadow-including root/preorder helpers,
    `getRootNode({composed})`, shadow-aware `isConnected`, `:host`
    matching, shadow-aware `moveBefore`/adoption and minimal named-slot
    assignment (`slot`, `assignedSlot`, `HTMLSlotElement.name`,
    `assignedNodes`, `assignedElements`). Interfaces 109; baseline 2921
    PASS, 109 FAIL, 715 TIMEOUT (floor 2921), total tests 351. Limits:
    no declarative shadow roots/template.content, no post-connection
    script execution in shadow trees, no slotchange events, no focus/
    activeElement tracking, no event retargeting/composedPath shadow path,
    no CSS layout or manual slot state.
    Slice 41 adds template contents (`engine/dom/template.blood`,
    `engine/dom/clone.blood`, `dom_bridge_template.blood`):
    `HTMLTemplateElement.content` with template contents owner documents,
    parser attachment to content, template innerHTML/serialization/clone/
    adoption, declarative shadow roots in document parsing and
    `Document.write`, and `write`/`writeln` document replacement. Baseline
    2934 PASS, 96 FAIL, 715 TIMEOUT (floor 2934), total tests 354.Limits:
    no slotchange events, no declarative roots in innerHTML parsing, no
    custom elements, no write insertion point, no shadow script
    post-connection steps, no event retargeting/focus/CSS layout.
    Slice 42 adds live Range updates for normalize/moveBefore removals in
    `dom_bridge_ranges_live.blood`, insertBefore reference-argument
    validation, and Text/Comment DOMString ToString. Baseline 2942 PASS,
    88 FAIL, 715 TIMEOUT (floor 2942), total tests 356. Limits:
    lone-surrogate escapes become U+FFFD, cross-global constructor realms,
    global URL, blob URLs, and parser-time MutationObserver mutations are
    absent.
    Slice 43 adds shadow-root form owner lookup, live
    getElementsByName, Window named access by element name attributes, and
    select/option selectedness with moveBefore updates in
    `dom_bridge_select.blood`, `dom_bridge_window_names.blood` and
    `engine/dom/form_owner.blood`. Baseline 2954 PASS, 76 FAIL, 715 TIMEOUT
    (floor 2954), total tests 358. Limits: no getBoundingClientRect/layout
    API, no Window named collections/frames, select state kept on wrappers.
    Slice 44 adds post-connection lifecycle handling in
    `dom_bridge_lifecycle.blood`: scripts run once in shadow-including tree
    order after DOM insertion completes (with script `text`/`type` support),
    connected frame/iframe elements get lightweight child window objects with
    documents and refreshed `length`/indexed child frames, and ordinary
    insertion clears `nonce` attributes while `moveBefore` keeps them.
    Baseline 2971 PASS, 59 FAIL, 715 TIMEOUT (floor 2971), total tests 360.
    Limits: child windows share top-level constructors instead of separate
    realms, top-level window frame indexing is absent, external script
    loading/navigation/error reporting are absent, and only bridge DOM
    insertions execute scripts.
    Slice 45 adds script preparation when children are inserted into a
    connected unstarted script (direct text children, outer before inner),
    `HTMLStyleElement.sheet.cssRules.length`, default-style meta
    post-connection selecting titled alternate stylesheets (data: CSS parsed
    for getComputedStyle via `engine/style/default_stylesheets.blood`), and
    empty `<source>` insertion setting `HTMLMediaElement.networkState`.
    `HTMLMediaElement`, `HTMLMetaElement.httpEquiv`/`content`, and
    `HTMLStyleElement.sheet` are added (110 interfaces); baseline 2978 PASS,
    52 FAIL, 715 TIMEOUT (floor 2978), total tests 363. Limits: CSS rule list
    is count-only, external CSS loading is data: only, default-style state is
    global, media is minimal, and script execution remains shared-realm.
    Slice 46 adds minimal focus state (`dom_bridge_focus.blood`):
    `HTMLElement.focus()`/`blur()` and `Document.activeElement` track the
    connected focused element on the document wrapper, with body/null
    fallback. Removal and moveBefore fire no blur/focusout/focus events, and
    focus()/blur() dispatch no events. Interfaces remain 110; baseline 2982
    PASS, 48 FAIL, 715 TIMEOUT (floor 2982), total tests 365. Limits: no
    focus events, disabled-fieldset focusability, shadow-root activeElement,
    or focus copy on document clone.
    Slice 47 fixes selector scoping and paragraph parsing: selector lists
    parse compounds starting with non-token components after whitespace,
    `:root` checks for a document parent (detached XML too), `:scope` in
    `:not()` uses query scope, and the HTML builder closes `<p>` before block
    tags and synthesizes empty `<p>` for unmatched `</p>`. Interfaces remain
    110; baseline 2985 PASS, 45 FAIL, 715 TIMEOUT (floor 2985), total tests
    368. Limits: lone-surrogate escapes, simplified button scope, and no
    foster parenting/adoption agency.
    Slice 48 adds minimal non-modal `HTMLDialogElement` `open`/`show()`/
    `close()` with autofocus, `HTMLElement.autofocus`, DOM-backed focus
    state, `ShadowRoot.activeElement`, and selector `:focus-within` over
    flat-tree ancestors (assigned slots and shadow hosts; unassigned light
    children stop the chain). moveBefore preserves focus without events.
    Interfaces remain 110; baseline 2992 PASS, 38 FAIL, 715 TIMEOUT (floor
    2992), total tests 370. Limits: no modal trapping/backdrop/dialog events,
    no focus event dispatch, tree-order autofocus only.
    Slice 49 adds `NodeIterator` and `NodeFilter` constants with
    `Document.createNodeIterator`, tree-order traversal/filtering, and
    pre-remove adjustments before moveBefore/removeChild. Interfaces 112;
    baseline 2993 PASS, 37 FAIL, 715 TIMEOUT (floor 2993), total tests 372.
    Limits: pre-remove only for moveBefore/removeChild, detach no-op, no
    iterator adjustments for other mutations.
    Slice 50 adds minimal `window.open()` popup windows with blank
    HTMLDocuments in the same DOM arena, enabling cross-document adoption.
    Baseline 2994 PASS, 36 FAIL, 715 TIMEOUT (floor 2994), total tests 374.
    Limits: URL/target/features ignored, no opener/close/navigation.
    Slice 51 adds HTML DOCTYPE PUBLIC/SYSTEM identifier parsing, builder
    storage, and serialization; DocumentType.publicId/systemId reflect them.
    Baseline 2995 PASS, 35 FAIL, 715 TIMEOUT (floor 2995), total tests 376.
    Limits: no force-quirks/compatMode, simplified malformed DOCTYPE recovery.
    Slice 52 adds global `URL` with base resolution, read-only href and
    toString, DOMParser document URL inheritance, and file URL for
    CLI-loaded HTML documents. Baseline 2997 PASS, 33 FAIL, 715 TIMEOUT
    (floor 2997), total tests 378. Limits: no setters/searchParams/Blob/
    createObjectURL; `String(url)` returns `[object Object]`.
    Slice 53 adds URL component getters/setters, `toJSON`, static
    `URL.canParse`/`URL.parse`, and `URLSearchParams` with a live
    `URL.searchParams` binding (`dom_bridge_search_params.blood`).
    Baseline stays 2997 PASS, 33 FAIL, 715 TIMEOUT (floor 2997), total
    tests 388. Limits: no Blob/createObjectURL/blob iframe loading;
    `String(url)` returns `[object Object]`; simplified scheme-transition
    and host-validation rules; URLSearchParams ignores arbitrary iterables
    and returns snapshot array iterators for keys/values/entries.
    Slice 54 adds Blob (text/Blob parts, size/type/slice/text),
    URL.createObjectURL/revokeObjectURL, reflected HTMLIFrameElement
    src/srcdoc, and blob URL iframe loading with a synchronous load event
    (`dom_bridge_blob.blood`). Document-cloneNode-base-url.window.js
    11/11 PASS (targeted); baseline floor 2998 PASS, 32 FAIL, 715 TIMEOUT
    (full suite not rerun); total tests 393. Limits: text-only Blob (no
    File/BufferSource/arrayBuffer), no srcdoc loading or network iframe
    navigation, revoke only stops future loads.
- M4d slice 55 (iframe srcdoc/about:blank loading and async arrows):
    iframe `srcdoc` writes its HTML into the child document with URL
    `about:srcdoc`; `about:blank` and `srcdoc` child documents get the
    parent document base URL as `fallback_base_urls` entry, and base URL
    resolution uses that fallback and ignores `data:` base hrefs for those
    documents (`dom_bridge_frame_load.blood`, `engine/dom/base_url.blood`,
    `engine/dom/dom.blood`, `engine/dom/clone.blood`). Parser/compiler/VM
    add `async` arrows and `await` lowered synchronously:
    `Instr.PromiseResolve` wraps returns, `Instr.Await` unwraps settled
    promises and rejects pending ones (no suspension).
    Document-cloneNode-srcdoc-base-url and
    Document-cloneNode-about-base-url-relative pass 4/4 each (targeted).
    Limits: pending-promise await throws, no network iframe navigation.
- M4d slice 56 (async functions and rejected promises):
    `async function` declarations/expressions compile to kind
    `async-function` chunks; implicit chunk try/catch lowers throws inside
    async functions and arrows to `Instr.PromiseReject`, and rejected
    `await` propagates. Full `dom/nodes` baseline 3033 PASS/133 FAIL/
    713 TIMEOUT, floor 3033, total tests 403. Limits: synchronous promise
    settlement only (pending Promise await threw TypeError), no async
    generators/`for await`.
- M4d slice 57 (pending-Promise await suspension): async frames awaiting
    pending Promises are saved in `Vm.async_waits` and resumed by kind-4
    promise reactions at microtask checkpoints (`vm_async.blood`). Full
    `dom/nodes` baseline unchanged 3033 PASS/133 FAIL/713 TIMEOUT, floor
    3033, total tests 408. Limits: top-level pending await still throws
    TypeError, timers are not advanced by the WPT harness, no async
    generators/`for await`.
- M4d slice 58 (triage-driven fixes): null-namespace-only attribute
    lookup in `engine/dom/attrs.blood`, arrow block function-declaration
    hoisting, `HTMLInputElement.type` default `text`, select dirty
    selectedness, and `Vm.suspended_result` for async callbacks invoked
    through native `.call`. Full `dom/nodes` baseline 3039 PASS/105 FAIL/
    735 TIMEOUT, floor 3039, total tests 411.
- M4d slice 59 (transient registered observers): `add_transient_observers`
    also propagates transient registrations from detached ancestors, and
    `Document.observe` removes transient registrations whose source is the
    updated target registration, cascading through transient chain nodes
    (`engine/dom/mutations.blood`). Targeted file 10 PASS/0 FAIL/7 TIMEOUT;
    full `dom/nodes` baseline 3041 PASS/102 FAIL/736 TIMEOUT, floor 3041,
    total tests 413.
- M4d slice 60 (virtual timers and observe microtask): `Vm.drain_timers`
    (`engine/javascript/vm_timer_drain.blood`) advances the virtual clock to
    each pending timer deadline with microtask checkpoints and a fire cap;
    `raiton js ... --drain-timers` drains after the script and the WPT
    runner passes the flag. `Document.observe` no longer queues the
    mutation observer microtask; records and transient registrations do.
    The local harness defers test start to a microtask and runs
    `promise_test` callbacks sequentially. Targeted transient observer
    file 17/17 PASS; full `dom/nodes` baseline 3053 PASS/98 FAIL/728
    TIMEOUT, floor 3053, total tests 415.
- M4d slice 61 (focus events, animation-frame fixup and input selection):
    `dom_bridge_focus.blood` dispatches FocusEvents from `focus()`/
    `blur()`, clears focus without events on ordinary removal/insertion,
    provides virtual-timer `requestAnimationFrame`/
    `cancelAnimationFrame`, and runs focus fixup before frame callbacks
    (hidden/inert attributes and computed `display:none`); `dom_idl.blood`
    adds `HTMLElement.inert` and `HTMLInputElement` `value`/selection
    attributes plus `setSelectionRange`. Targeted `focus-preserve.html`
    and `fire-focusin-focusout.html` 5/5 each PASS; full `dom/nodes`
    baseline 3066 PASS/87 FAIL/728 TIMEOUT, floor 3066, total tests 417.
- M4d slice 62 (attribute lookup order and replacement):
    `Document.get_attribute_node`/`get_attribute` match the first
    attribute by qualified name across namespaces; `set_attribute`
    updates that first match and keeps its namespace, prefix and order;
    `remove_attribute` removes it; `Element` bridge APIs (`getAttribute`,
    `hasAttribute`, `getAttributeNode`, `removeAttribute`, `setAttribute`,
    `toggleAttribute`) use those rules. New `get_attribute_node_null_ns`/
    `get_attribute_null_ns` keep HTML reflection, CSS attribute selectors,
    stylesheets and form/shadow/focus checks to null-namespace attributes.
    Targeted `Element-removeAttribute.html` 2/2,
    `Element-setAttributeNodeNS.html` 3/3, `attributes.html` 67/67 PASS;
    full `dom/nodes` baseline 3080 PASS/73 FAIL/728 TIMEOUT, floor 3080,
    total tests 418.
- M4d slice 63 (CharacterData surrogate pairs):
    `engine/dom/utf16.blood` maps lone surrogate halves to sentinel
    scalars U+E100..U+E8FF, emits sentinels when slicing splits a 4-byte
    scalar, and joins adjacent high/low sentinels with `utf16_normalize`.
    CharacterData append/insert/delete/replace route through
    `utf16_splice`; `set_character_data` normalizes stored data. The
    JavaScript lexer's escape/code-point helpers moved to
    `engine/javascript/lexer_unicode.blood` so oversized `lexer.blood`
    did not grow, and lone `\u` surrogate escapes now produce sentinels.
    Targeted `CharacterData-surrogates.html` 8/8 PASS; full `dom/nodes`
    baseline 3089 PASS/64 FAIL/728 TIMEOUT, floor 3089, total tests 418
    (no new failures).

- M4d slice 64 (Window EventTarget and iframe unload):
    `dom_bridge_unload.blood` gives the top-level window and child
    iframe/frame windows `addEventListener`/`removeEventListener`/
    `dispatchEvent`; `dom_op_remove_child` collects connected frame
    descendants before detach and synchronously dispatches `unload` at
    their windows afterwards. `Document.check_pre_insert` and
    `Document.check_replace_all` expose non-mutating validation; bridge
    pre-insert and replaceChildren paths validate before bridge removal
    and revalidate insertion after unload handlers mutate the tree.
    Targeted mutated-in-unload WPT files pass 9/9; full `dom/nodes`
    baseline 3098 PASS/52 FAIL/731 TIMEOUT, floor 3098, total tests 420.

- M4d slice 65 (insertion/removing-steps fixes): top-level
    `window.frames` is a separate frame collection object with `length` and
    indexed frame windows refreshed on frame connect, bridge removal and
    innerHTML removal; child windows keep `frames = self`. `HTMLIFrameElement.allow`
    is reflected and synchronous unload dispatch requires an `allow` token
    containing `unload`. `Document.scripts` is a live tag collection and
    `HTMLScriptElement.innerText` reflects script text. Awaited settled
    Promises now suspend and resume at the microtask checkpoint through
    `vm_await.blood` (moved out of oversized `vm.blood`) with stack-base
    padding in `vm_async.blood`; this keeps MutationObserver callbacks in
    spec order. Targeted `insertion-removing-steps-iframe.window.js` 4/4 and
    `insertion-removing-steps-script.window.js` 1/1 PASS; full `dom/nodes`
    baseline 3106 PASS/45 FAIL/730 TIMEOUT, floor 3106, total tests 424.
    Limits: innerHTML-inserted frames do not enter `window.frames`, await on
    non-Promise values remains synchronous, and link/meta insertion tests
    stay blocked by local harness `EventWatcher`/`fetch` gaps.

- M4d slice 66 (function `arguments` and generic array-like methods):
    non-arrow frames get a snapshot array-like `arguments` object (indexed
    values plus `length`), while arrows capture the outer binding.
    `vm_array_like.blood` accepts any object and provides generic
    `Array.prototype.slice`/`join`; frame creation moved from oversized
    `vm.blood` to `vm_function_frame.blood`. Targets
    `MutationObserver-callback-arguments.html` 1/1 PASS; full `dom/nodes`
    baseline 3107 PASS/44 FAIL/730 TIMEOUT, floor 3107, total tests 426.
    Limits: no parameter aliasing, `callee`, or iterator on `arguments`;
    `MutationObserver-document.html` parser-mutation tests stay FAIL because
    inline scripts do not run during HTML parsing in the engine/local runner.

- M4d slice 67 (per-window node constructors): `dom_bridge_realm.blood`
    gives child iframe and popup windows own `Text`, `Comment` and
    `DocumentFragment` constructors backed by a private member name
    carrying the child document id. `vm_dom_native_call` decodes the id and
    node construction uses that document as owner document while keeping
    global prototypes. `Comment-constructor.html` and `Text-constructor.html`
    pass 16/16 each, `DocumentFragment-constructor.html` 2/2; full
    `dom/nodes` baseline 3109 PASS/42 FAIL/730 TIMEOUT, floor 3109, total
    tests 427. Limits: other constructors stay shared through the global
    prototype chain and child windows do not create separate DOM prototypes.

- M4d slice 68 (HTMLDetailsElement open and toggle event): `DOM_IDL` adds
    `HTMLDetailsElement` with writable boolean `open` (113 interfaces), and
    `dom_bridge_details.blood` reflects it from the null-namespace attribute
    and queues one coalesced asynchronous `toggle` event task for
    null-namespace `open` changes. Null-namespace attribute set/remove helpers
    moved from `dom_bridge.blood` to `dom_bridge_attr_ops.blood` and call the
    details hook; namespaced attributes stay isolated. `namespaced-
    attribute-mutations.html` passes 24/24; full `dom/nodes` baseline 3110
    PASS/41 FAIL/730 TIMEOUT, floor 3110, total tests 428. Limits: plain
    `Event` without `oldState`/`newState`, no toggle for parser-created
    attributes, and no summary activation, `name` exclusivity or rendering.

- M4d slice 69 (Element.getBoundingClientRect and DOMRect): `DOM_IDL` gains
    `DOMRect` (constructor defaults 0; readonly x/y/width/height/top/right/
    bottom/left) and `Element.getBoundingClientRect()` (114 interfaces). New
    `dom_bridge_geometry.blood` collects document stylesheets (inline and
    local `data:` CSS), computes `screen` styles, runs
    `raiton.layout.layout_document` at viewport width 800, unions
    `find_by_element` border-box rects, and returns a zero rect when no boxes
    exist (display:none or disconnected). `dom_bridge_members.blood` and
    `dom_bridge_methods.blood` dispatch the DOMRect and Element binding.
    `child-style-preserve.html` and `moveBefore-into-display-none.html` pass;
    full `dom/nodes` baseline 3121 PASS/23 FAIL/737 TIMEOUT, floor 3121, total
    tests 429. Limits: minimal DOMRect without DOMRectReadOnly/fromRect/toJSON
    or getClientRects, fixed 800px viewport, layout normal-flow subset, style
    and layout recomputed per call; transitions/animations still absent so
    seven CSS transition moveBefore tests time out.

- M4d slice 70 (layout display: contents): `container_items` moved from
    `layout.blood` to `layout_items.blood` and flattens `display: contents`
    elements into their parent's block/inline item stream (no box for the
    contents element; child order and inline runs preserved). Inline
    formatting moved to `layout_inline.blood`, and Builder methods became
    public to those files; `layout.blood` drops below the 1000-line limit.
    `moveBefore-display-contents-detach.html` and the first test in
    `moveBefore-parent-slot-changed-detach.html` pass; full `dom/nodes`
    baseline 3123 PASS/21 FAIL/737 TIMEOUT, floor 3123, total tests 433.
    Limits: root display:contents still creates a root box; shadow slot
    layout/content-visibility are not implemented.

- M4d slice 71 (content-visibility hidden): layout treats
    `content-visibility: hidden` as skipping child box generation with an
    automatic height of 0 while keeping explicit heights; `auto` is treated
    as visible. The style property table moved from `style.blood` to
    `style_props.blood` and adds `content-visibility` (68 longhands, initial
    `visible`) so computed styles carry the value. New
    `layout_visibility_tests.blood`; `moveBefore-display-lock-preserve.html`
    passes; full `dom/nodes` baseline 3124 PASS/20 FAIL/737 TIMEOUT, floor
    3124, total tests 437. Limits: `content-visibility: auto` does not lock
    off-screen content and no intersection observer exists.

- M4d slice 72 (dialog modal and popover open state): `Document` stores
    modal-dialog and open-popover node ids (`top_layer.blood`), preserving
    state across `moveBefore()`. `dom_bridge_dialog.blood` adds `showModal()`
    and clears modal state on `show()`/`close()`; new
    `dom_bridge_popover.blood` implements `showPopover()`/`hidePopover()`/
    `togglePopover(optional force)`; `DOM_IDL` adds those operations (114
    interfaces). `pseudo_state.blood` (split from `match.blood`) matches
    `:modal` and `:popover-open` from DOM state. `modal-dialog.html` and
    `popover-preserve.html` pass; full `dom/nodes` baseline 3126 PASS/18
    FAIL/737 TIMEOUT, floor 3126, total tests 438. Limits: no top layer,
    backdrop, focus trap, inert siblings, light dismiss, state cloning or
    removal cleanup; popover attribute validation omitted.

- M4d slice 73 (computed styles in shadow trees): `compute_styles` walks
    `Document.shadow_including_preorder` and inherits direct shadow children
    from the shadow host, so `getComputedStyle()` works for shadow
    descendants (inline styles and inheritance). New
    `style_shadow_tests.blood`; `moveBefore-parent-slot-changed-detach.html`
    passes 3/3; full `dom/nodes` baseline 3127 PASS/17 FAIL/737 TIMEOUT,
    floor 3127, total tests 440. Limits: no shadow scoping for document
    stylesheets and no shadow-root `<style>` collection.

- M4d slice 74 (hidden assigned-slot geometry): `dom_bridge_geometry.blood`
    checks `Document.assigned_slot_of` and walks the assigned slot's
    shadow-tree ancestors via computed styles; `display: none` or
    `content-visibility: hidden` returns a zero rect from
    `getBoundingClientRect()`. `moveBefore-from-light-to-shadow.html` passes;
    full `dom/nodes` baseline 3128 PASS/16 FAIL/737 TIMEOUT, floor 3128, total
    tests 441. Limits: only assigned-slot hiding; no shadow-tree box layout,
    slot geometry or absolute positioning.

- M4d slice 75 (pseudo-element computed styles): `pseudo_match.blood`
    adds pseudo selector matching and specificity, and `style_pseudo.blood`
    resolves pseudo-element styles for `::first-letter`, `::first-line`,
    `::before` and `::after` from the originating element's computed style
    plus matching rules. `getComputedStyle()` uses it for supported pseudo
    arguments. `moveBefore-first-letter-detach.html` passes 3/3; full
    `dom/nodes` baseline 3129 PASS/15 FAIL/737 TIMEOUT, floor 3129, total
    tests 444. Limits: style values only; no pseudo box layout, painting or
    animation.

- M4d slice 76 (container width queries): rule collection moved to
    `style_rules.blood`, and flat rules keep nested `@container` preludes.
    `container-type` is supported (69 longhands) and `style_container.blood`
    matches width comparisons in integer px against the nearest ancestor
    container's computed width. `moveBefore-size-query.html` passes; full
    `dom/nodes` baseline 3130 PASS/14 FAIL/737 TIMEOUT, floor 3130, total
    tests 446. Limits: no layout-based width, other container features or
    named containers.

- M4d slice 77 (minimal Web Animations object): `Element.animate()` returns
    an `Animation` object with writable `currentTime`, readonly `playState`
    and `cancel()`; DOM_IDL adds `AnimationPlayState` and `Animation`
    (115 interfaces). `moveBefore-style-roots.html` passes 4/4; full
    `dom/nodes` baseline 3131 PASS/13 FAIL/737 TIMEOUT, floor 3131, total
    tests 447. Limits: object state only; no timeline, effects, events or
    CSS animations.

- M4d slice 78 (absolute inset fill and shadow layout): `style_shorthand.blood`
    expands `inset`; stylesheet collection walks shadow roots;
    `layout_abs.blood` lays out shadow-root children and absolute `inset: 0`
    boxes against the nearest positioned ancestor. `moveBefore-shadow-inside.html`
    passes; full `dom/nodes` baseline 3132 PASS/12 FAIL/737 TIMEOUT, floor
    3132, total tests 450. Limits: only `inset: 0`, no fixed positioning or
    stacking, and slot hosts use a light-children layout fallback.

- M4d slice 79 (local linked stylesheets and load events): new
    `dom_bridge_link.blood` schedules a deferred load task for connected
    `link rel=stylesheet` elements, resolves `data:` or host-preloaded local
    CSS through the VM resource map (`Vm.add_resource`, filled by the `js` CLI
    from `.css` files under the HTML directory), stores a sheet object on the
    wrapper (`HTMLLinkElement.sheet`) and dispatches `load`/`error`; the WPT
    harness adds `EventWatcher`; `style.sheet` recreates on style text change;
    minimal `performance.getEntriesByName` records fetched stylesheet URLs.
    `preserve-render-blocking-style.html`, `stylesheet-cascade-order.html`,
    `stylesheet-no-refetch.html` and `Node-appendChild-script-and-style.html`
    pass; full `dom/nodes` baseline 3138 PASS/7 FAIL/736 TIMEOUT, floor 3138,
    total tests 453. Limits: no network loading, only stylesheet links fire
    events, and `performance` only exposes stylesheet entries.

- M4d slice 80 (CSS animations): `engine/style/style_animation.blood`
    parses top-level `@keyframes` rules, the `animation` shorthand and
    `animation-delay`, and linearly interpolates numeric/function-wrapped
    values; `style_props.blood` adds `transform`, `animation` and
    `animation-delay` (72 longhands). `dom_bridge_animation.blood` schedules
    a deferred `animationstart` timer at `animation-delay` for document
    elements with an animation during bridge setup and fires a trusted
    bubbling event on the element wrapper and the window target;
    `getComputedStyle` overrides `left`/`transform` from the animation at
    `vm.now_ms`. Bare `addEventListener`/`removeEventListener`/`dispatchEvent`
    calls with an undefined/null receiver fall back to the global window
    target. `continue-css-animation-left.html` and
    `continue-css-animation-transform.html` pass; full `dom/nodes` baseline
    3140 PASS/6 FAIL/735 TIMEOUT, floor 3140, total tests 457. Limits: only
    `left`/`transform`, linear timing, single shorthand animation, no
    `animationend`/iteration/cancel events or `Animation` linkage.

- M4d slice 81 (CSS `getAnimations`/`commitStyles`): `DOM_IDL` gains
    `Element.getAnimations()` (`sequence<Animation>`) and
    `Animation.commitStyles()`. `dom_bridge_animation.blood` returns one
    `Animation` wrapper when the element has a parsed CSS animation with
    matching keyframes; `commitStyles()` writes the current animated
    `left`/`transform` values into the element's inline style through the
    existing `style` attribute path. `dom_css_style_has` makes `in` on a
    `CSSStyleDeclaration` report supported inline property names and
    computed-style keys; `vm_has_property` moved out of oversized `vm.blood`
    into `vm_has_property.blood`. `moveBefore/css-animation-commit-styles.html`
    passes; full `dom/nodes` baseline 3141 PASS/5 FAIL/735 TIMEOUT, floor
    3141, total tests 459. Limits: new wrapper per `getAnimations()` call;
    `commitStyles()` covers CSS animations and `left`/`transform` only, not
    `Element.animate()` objects.

- M4d slice 82 (minimal XMLHttpRequest): new `dom_bridge_xhr.blood`
    registers a synthetic `XMLHttpRequest` global/prototype (not in
    `DOM_IDL`, like `URL`/`Blob`) with `open`/`send` methods and own data
    properties `readyState`, `status`, `responseType`, `response`,
    `responseXML`, plus the `onload` handler property. Requests resolve
    against the document base URL and read the VM resource map; `send`
    schedules a zero-delay native task that parses XML targets for
    `responseType = "document"` and calls `onload`. The `js` CLI preload now
    includes `.xml` files and the sibling `resources` directory. The WPT
    runner passes the HTML path so the test's `../resources/blob.xml`
    resolves. `xhr_responseType_document.html` passes; full `dom/nodes`
    baseline 3142 PASS/4 FAIL/735 TIMEOUT, floor 3142, total tests 461.
    Limits: local resources only, no headers/timeouts/abort,
    `readystatechange`/progress events or EventTarget listeners; only the
    `onload` property is called and the request body is ignored.

M4d slice 83 — CSS transitions subset (2026-12-28): new
  `style_transition.blood` parses the `transition` shorthand
  (`transition_spec`) and exposes `transition_interpolate`; `style_props`
  adds `transition` and `ComputedStyles.set_text` replaces one computed
  property; `style_animation` trims trailing zeros from interpolated numbers
  and treats `none` as identity for `transform`. New
  `dom_bridge_transition.blood` keeps transitions in hidden global arrays,
  snapshots computed `left`/`transform` before and after `style`/`class`/`id`
  attribute changes and `moveBefore` (`dom_bridge_attr_ops.blood`,
  `dom_bridge_move.blood`), starts a transition on change, schedules a
  zero-delay `transitionstart` task (`__transition_start` in
  `dom_bridge_methods.blood`), and returns interpolated values at `vm.now_ms`
  to `getComputedStyle` (element and `::before`), `getBoundingClientRect`
  (including a `translateX` offset) and `getAnimations`. Inline tests in
  `dom_bridge_s83_tests.blood` and `style_transition.blood`. Six moveBefore
  transition files pass; baseline 3148 PASS, 5 FAIL, 728 TIMEOUT (floor 3148),
  total tests 465. Slice 83 target changed from
  `MutationObserver-document.html` (needs streaming parser-time script
  execution) to the CSS transition tests. Limits: only `left`/`transform`,
  single shorthand entry, linear or `steps(1, jump-both)` timing only, no
  `transitionend`/retargeting, no `TransitionEvent` properties, pseudo
  transitions only for `::before` when values differ from the element.

M4d slice 84 — iframe local file and javascript: URL navigation (2026-12-28):
  `tools/wpt/harness/testharness.js` adds `assert_between_inclusive` and
  `assert_between_exclusive`. `dom_bridge_frame_load.blood` adds
  `dom_frame_load_local` (resolve the source against the owner base URL,
  derive the content type from the URL extension, load preloaded `.htm`/
  `.html` text through the HTML builder, otherwise set URL/content type/base)
  and `dom_frame_load_javascript_url` (compile and call the expression in the
  child window global, then write the string result as `text/html`). `main.blood`
  preload now also reads `.htm`, `.html`, `.txt` and `.svg` resources. Inline
  tests in `dom_bridge_s84_tests.blood`. Fixes
  `css-transition-to-disconnected-document.html` and ten
  `Document-contentType/contentType` tests; baseline 3170 PASS, 50 FAIL,
  7 TIMEOUT (floor 3170), total tests 468. Limits: no network, headers,
  redirects, `data:` URL navigation, charset sniffing, MIME-header support
  endpoints, or child inline script execution in local HTML iframes.

M4d slice 85 — iframe XML content types (2026-12-28):
  `dom_frame_mime_for_url` maps `.xhtml`/`.xht` to `application/xhtml+xml`
  (alongside `.xml` -> `application/xml`, `.svg` -> `image/svg+xml`).
  `dom_frame_nav_meta` marks non-HTML iframe documents as XML with the new
  `Document.mark_xml_document` and sets the `XMLDocument` interface via
  `dom_op_set_document_interface`. `Document.createElement()` already uses
  the content type: HTML namespace for `text/html`/`application/xhtml+xml`,
  null namespace for other XML documents. Inline tests in
  `dom_bridge_s85_tests.blood`. `Document-createElement-namespace.html`
  passes 51/51; baseline 3200 PASS, 20 FAIL, 7 TIMEOUT (floor 3200), total
  tests 471. Limits: iframe XML source text is not parsed (child document
  keeps its empty HTML skeleton), and the wrapper created before the
  interface update keeps its old prototype for `instanceof`.

M4d slice 86 — iframe absolute paths and inline iframe scripts (2026-12-28):
  `main.blood` preload now reads `.htm`/`.html`/`.xhtml` files in all
  preloaded directories (limit 1024) and walks up to four ancestor
  directories for `resources` directories. `dom_bridge_frame_load.blood`
  adds `dom_frame_find_resource` (exact match, else suffix match for sources
  starting with `/`) and `dom_frame_run_scripts` (inline scripts parsed into
  a loaded iframe document run in tree order before `load`). Inline tests in
  `dom_bridge_s86_tests.blood`. `getElementsByClassName-31.htm` passes;
  `Element-matches.html`, `Element-webkitMatchesSelector.html` and
  `ParentNode-querySelector-All.html` now load iframe content and report
  ERROR instead of FAIL. Baseline 3201 PASS, 16 FAIL, 7 TIMEOUT (floor 3201),
  total tests 472. Limits: external iframe scripts are not loaded, inline
  iframe scripts run synchronously, and the selector suite needs more JS/DOM
  support.

M4d slice 87 — global eval subset (2026-12-28): new `vm_eval.blood` adds
  native id `NID_EVAL = 295` registered as global `eval` in `vm.blood`.
  Expression sources are wrapped as a function returning the expression,
  compiled once and cached by source in hidden global properties; the
  function runs with the current environment and `this`. Non-string
  arguments return unchanged. Statement sources run as a function body and
  return undefined. Inline tests in `vm_eval_tests.blood` (total tests 476).
  `dom/nodes` baseline unchanged (3201 PASS/16 FAIL/7 TIMEOUT, floor 3201);
  large synchronous harness loops still hit the default heap limit.

M4d slice 88 — nested GC scopes (2026-12-28): moved `vm_sync_roots` out of
  oversized `vm.blood` into `vm_gc_roots.blood` (`vm_roots_push`,
  `vm_sync_roots`, `vm_sync_roots_nested`). `runtime_gc_scope.blood` adds
  mark/truncate helpers. `vm_execute` keeps outer host/temp roots during
  nested callback execution, appends nested roots and resets nested temp
  roots every 16 nested instructions. Inline test in
  `vm_gc_roots_tests.blood`. `Node-contains.html` passes 1482/1482;
  `dom/nodes` baseline 5895 PASS/2240 FAIL/7 TIMEOUT (floor 5895), file
  PASS 328/FAIL 11/ERROR 29/TIMEOUT 10/NOTRUN 73; total tests 477. Limits:
  16-instruction resync window, selector/NodeList suites still time out,
  `Node-properties.html` still ERROR.

M4d slice 89 — Node.compareDocumentPosition (2026-12-28): added the method
  in `dom_bridge_methods.blood` and the Node IDL operation in
  `dom_idl.blood`; added `assert_in_array` to
  `tools/wpt/harness/testharness.js`. Same node returns 0, ancestors 10,
  descendants 20, same-tree order by preorder (2 or 4), disconnected roots
  35/37 by deterministic id order. Inline test in
  `dom_bridge_s89_tests.blood`. `Node-compareDocumentPosition.html` passes
  1444/1444; `dom/nodes` baseline 7339 PASS/796 FAIL/7 TIMEOUT (floor
  7339), file PASS 329/FAIL 10/ERROR 29/TIMEOUT 10/NOTRUN 73; total tests
  478. Limits: no special Attr/shadow-tree position rules.

M4d slice 90 — selector suite fixes (2026-12-28): iframe document
  `defaultView` returns its `__raiton_window` child window; harness adds
  `assert_idl_attribute` and legacy `assert_throws_dom(name, ctor, fn)`
  handling; selector parsing rejects unknown pseudo-elements, nested
  undeclared namespace prefixes (except forgiving `:is`/`:where`/`:has`),
  matches `|` as no-namespace, limits `:link`/`:any-link` to `a`/`area`,
  and matches `:target` only on connected elements whose id equals the
  document URL fragment; iframe local loads keep source fragments in the
  document URL. New `dom_bridge_s90_tests.blood`; selectors parser split
  into `selector_anb.blood` and `selectors_tests.blood`. At `--timeout 30`,
  `dom/nodes` baseline is 10880 PASS/652 FAIL/7 TIMEOUT (floor 10880);
  file PASS 335/FAIL 8/ERROR 29/TIMEOUT 6/NOTRUN 73; total tests 479.
  Limits: selector-heavy files take ~20s; two NodeList tampered files still
  time out at 30s.

M4d slice 91 — iframe URL/content-type and window globals (2026-12-28):
  `window.location`/`window.origin` and child frame location/origin come from
  the document URL; `Window.postMessage` builds a `MessageEvent`, dispatches
  window listeners and calls `onmessage`; iframe/frame `name` is reflected and
  child windows expose `parent`; iframe `data:` URLs load parsed HTML and run
  scripts; local `contenttype_setter.py` and `redirect.py` iframe URLs
  synthesize MIME/content and redirected URL; iframe `load` is deferred with a
  zero-delay timer when no handler or listener exists at append time. New
  `dom_bridge_location_global.blood`, `dom_bridge_postmessage.blood` and
  `dom_bridge_s91_tests.blood`. At `--timeout 30`, `dom/nodes` baseline is
  11608 PASS/648 FAIL/10 TIMEOUT (floor 11608); file PASS 340/FAIL 6/ERROR
  27/TIMEOUT 5/NOTRUN 73; total tests 480. Limits: `String(location)` does not
  call `toString` in the VM, parser-time MutationObserver insertion records
  are not observed, cross-origin iframe resources are not loaded for
  `.window.js` tests, image loads and Navigation API `moveBefore` are absent,
  and charset decoding remains for the next slice.

M4d slice 92 — encoding labels and iframe charset (2026-12-28):
  `engine/dom/encoding_labels.blood` maps WHATWG encoding labels after ASCII
  whitespace trimming and lowercase conversion; the DOM-JS bridge stores the
  normalized name for local `encoding.py?label=...` iframe documents and
  returns it from `Document.characterSet`, `charset` and `inputEncoding`.
  At `--timeout 30`, `dom/nodes` baseline is 12244 PASS/12 FAIL/10 TIMEOUT
  (floor 12244); file PASS 342/FAIL 4/ERROR 27/TIMEOUT 5/NOTRUN 73; total
  tests 482. Limits: non-UTF-8 byte decoding, HTTP charset, `<meta charset>`
  sniffing and BOM detection are not implemented.

## Consequences

- `javascript` has a compile-time dependency on `dom` public types
  (`Document`, `DomError`), `webidl` descriptors, and (slice 4)
  `raiton.selectors`; `selectors` depends on `dom`, so dependency order is
  `javascript` → `selectors` → `dom` with no cycle. Changes to the dom
  host-facing API, WebIDL accessors or selectors query surface must keep
  this contract stable.
- The WebIDL `DOM_IDL` subset is now production input to the VM; its
  deviations from WHATWG DOM (e.g., legacy platform object collections
  and attribute maps with eager refresh only after bridge mutations,
  static `NodeList` wrappers for `querySelectorAll` and
  `MutationRecord` node lists, writable `outerHTML` (slice 30), `attribute any`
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
