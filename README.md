# Raiton Engine

An extremely fast, memory-efficient, standards-compliant web engine
written entirely in [Blood](https://github.com/anomalyco/blood)
(pinned compiler: **0.0.23**, see `package.blood`).

Development is 100% AI-agent-driven under the rules in `instruction.md`
and `AGENTS.md`: specification-first, contract-first, WPT-validated,
benchmark-measured. Nothing is documented as implemented unless tests
prove it (see `KNOWN_LIMITATIONS.md`).

## Status

| Milestone | State |
|---|---|
| M0 Foundation | Toolchain pin, CI, contracts, bench/test infra in place; WPT runner = generated-test harness for URL (see `tools/wpt/`) |
| M1 Parsing | URL parser + base resolution + IDNA subset implemented and measured against WPT `urltestdata.json`: **864/864 generated cases pass**. HTML tokenizer subset + DOM tree builder implemented with unit/property/fuzz tests. CSS tokenizer/parser implemented (Syntax 3 subset). |
| M2 DOM | Document/Node arena, tree mutations + insert_before/clone_node, DocumentFragment, events, MutationObserver, Range (boundary points + delete/extract/clone/insert/surround), NodeList (snapshot), serializer. |
| M3 Static Rendering | In progress: selectors, cascade/computed styles (subset), block/inline layout (subset), display lists + SVG stub. |
| M4 JavaScript | M4a complete; M4b slice 1 landed (`Runtime` with GC heap, properties, prototypes, arrays); M4b slice 2 landed: bytecode model, AST-to-bytecode compiler, and stack VM/evaluation; M4b slice 3 landed: `try`/`catch`/`finally`/`throw`, block scopes, and `var`/function hoisting; M4b slice 4 landed: core built-in prototypes, constructors and methods, plus catchable runtime `Error` objects; M4b slice 5 landed: RegExp values, pattern matcher, and string regex methods; M4b slice 6: automatic GC and VM GC roots; M4b slice 7: boxed primitives, Function constructor/bind, remaining core methods; M4b slice 8: Math, JSON, property descriptors/freeze/seal, Array sort; M4b slice 9: iterators and `for...of`, Array iterator helpers, Map/Set; M4b slice 10: destructuring, spread/rest, switch, labels, for-in, delete, optional chaining, per-iteration let bindings, iterator close; M4b slice 11: sparse array holes, mid-pattern iterator close, per-iteration destructuring, partial UTC Date; M4b slice 12: WeakMap/WeakSet with weak-key GC, `Promise.any`/`allSettled` and `AggregateError`, Math helpers, Date setters; M4c: event loop, Promise/queueMicrotask, virtual-clock timers, microtask checkpoint hook; M4d slice 1: WebIDL parser and binding table/host-kind mapping; M4d slice 2: DOM↔JavaScript host bridge (IDL-driven interface prototypes, node wrappers, attributes/methods, EventTarget/Event dispatch, innerHTML, DOMException mapping; `Vm.with_document`/`take_document`); M4d slice 3: MutationObserver/MutationRecord JS binding and automatic checkpoint delivery; M4d slice 4: `querySelector`/`querySelectorAll` on Document/Element/DocumentFragment through scoped selector queries; M4d slice 5: live `NodeList`/`HTMLCollection` bindings (`childNodes`, `children`, `getElementsByTagName` on Document and Element; static `NodeList` for `querySelectorAll` and `MutationRecord` node lists); M4d slice 6: WPT `testharness.js`/`idlharness.js` subset runner (`raiton js` CLI, local harness shims, JSON reports and baseline; 13 local fixture tests pass; upstream WPT suites NOTRUN); M4d slice 7: inline `on*` event handler attributes on Element/Document (content attribute compile, `onclick` properties, `return false` cancellation, event dispatch; subset limits documented); M4d slice 8: spec interleaved MutationObserver microtask ordering (`observe`/mutations queue one notify microtask, interleaved with Promise/queueMicrotask jobs, callback mutations queue a later microtask); M4d slice 9: upstream WPT testharness support (`.window.js`/`.any.js` wrapping, harness `setup(fn)`/forwarded step arguments, upstream `dom/collections` baseline 12 PASS / 43 FAIL with CI job `wpt-testharness`); M4d slice 10: DOM collection bridge work (live `getElementsByClassName` on Document/Element, empty-string `namedItem` returns null; upstream `dom/collections` baseline 18 PASS / 37 FAIL, floor 18); M4d slice 11: implied `html`/`head`/`body` in the HTML tree builder (`engine/dom/builder.blood`) plus `parse_fragment` for `innerHTML`; upstream `dom/collections` baseline 21 PASS / 34 FAIL, floor 21; M4d slice 12: namespace support (Element namespace field, `createElementNS`/`getElementsByTagNameNS`, `namespaceURI`/`localName`, live namespace collection); upstream `dom/collections` baseline 23 PASS / 32 FAIL, floor 23; M4d slice 13: legacy platform object collections (indexed/named own properties, descriptors, expando shadowing, delete/define rules), strict property assignment/delete, VM string index reads; upstream `dom/collections` baseline 47 PASS / 8 FAIL, floor 47; M4d slice 14: `DOMStringMap`/`Element.dataset`, `NamedNodeMap`/`Element.attributes` and `Attr` wrappers; upstream `dom/collections` baseline 55 PASS / 0 FAIL, floor 55; M4d slice 15: pre-insert move semantics and spec validity ordering, per-node owner documents, `Text`/`Comment`/`DocumentFragment` constructors, `ChildNode`/`ParentNode` methods, CharacterData data operations, `Node.isSameNode`, `Element.closest`, `DOMImplementation` (`createHTMLDocument`/`createDocument`/`hasFeature`), harness `async_test(description)`/legacy DOMException names; upstream `dom/nodes` baseline 939 PASS, 1813 FAIL, 716 TIMEOUT, floor 939; M4d slice 16: `ProcessingInstruction` and `CDATASection` node kinds (`createProcessingInstruction`, character data/serializer/clone/Range support, XML Name validation, JS wrapper `target`/nodeType/nodeName), CharacterData `remove()` and `textContent` setter fixes; upstream `dom/nodes` baseline 986 PASS, 1789 FAIL, 716 TIMEOUT, floor 986; M4d slice 17: `Attr` as a full `Node` (`createAttribute`/`createAttributeNS`, Element attribute-node/namespace methods, `NamedNodeMap`/`Attr` node rework, `toggleAttribute`/`hasAttributes`/`getAttributeNames`, XML documents via `createDocument` and `new Document()`, Document metadata getters, generic `Array.prototype.map` over array-like objects; upstream `dom/nodes` baseline 1333 PASS, 1559 FAIL, 716 TIMEOUT, floor 1333; M4d slice 18: `DOMParser` (`text/html` and XML types), XML parser (`xml_parser.blood`), `Document.contentType` storage, `importNode`, `Node.normalize`, `createCDATASection` for XML documents, doctype public/system ids, XML doctype clone, `parse_html_into`, `Array.prototype.map` split to `vm_array_builtins.blood`, XML-aware selector case/namespace matching; upstream `dom/nodes` baseline 1473 PASS, 1428 FAIL, 716 TIMEOUT, floor 1473; M4d slice 19: `HTMLDocument`/`XMLDocument` and HTML element interface classes, document/element prototype selection, HTML interface IDs; upstream `dom/nodes` baseline 1675 PASS, 1226 FAIL, 716 TIMEOUT, floor 1675; M4d slice 20: modern qualified-name validation (element/attribute local names, namespace prefixes, doctypes), `Element.prefix`, first-colon local names, namespace/XMLNS checks, `createDocument` doctype checks and owner update, `createElementNS` case preservation; upstream `dom/nodes` baseline 1830 PASS, 1071 FAIL, 716 TIMEOUT, floor 1830; M4d slice 21: basic HTML element reflected properties (`title`, `lang`, `dir`, `hidden`) and `HTMLAnchorElement` URL/content properties (`href` parsing and percent-encoding, URL component getters/setters, `text`); upstream `dom/nodes` baseline 1832 PASS, 1069 FAIL, 716 TIMEOUT, floor 1832; M4d slice 22: legacy event interface classes (`UIEvent`, `MouseEvent`, `CustomEvent`, `KeyboardEvent`, `MessageEvent`, `FocusEvent`, `CompositionEvent`, `DragEvent`, `StorageEvent`, `BeforeUnloadEvent`, `HashChangeEvent`, `TextEvent`, `DeviceMotionEvent`, `DeviceOrientationEvent`) and `Document.createEvent` aliases/NotSupportedError, constructors and init methods; upstream `dom/nodes` baseline 2114 PASS, 787 FAIL, 716 TIMEOUT, floor 2114; M4d slice 23: `Node.lookupNamespaceURI`, `Node.lookupPrefix`, `Node.isDefaultNamespace` per DOM locate-namespace algorithms; M4d slice 24: `ProcessingInstruction` pseudo-attribute API (parsed XML pseudo-attributes), JavaScript `Range` bridge, HTML `<?...?>` PI tokenization and PI `innerHTML` copy; M4d slice 25: UTF-16 code unit offsets for CharacterData (length, append/insert/delete/replace/substringData) and shared `utf16.blood` helpers; M4d slice 26: `Text.splitText`/`Text.wholeText` and immediate WPT `setup(fn)` execution; upstream `dom/nodes` baseline 2548 PASS, 444 FAIL, 717 TIMEOUT, floor 2548; M4d slice 27: native function `length` from WebIDL required arguments and DocumentType ChildNode methods; upstream `dom/nodes` baseline 2558 PASS, 434 FAIL, 717 TIMEOUT, floor 2558; M4d slice 28: HTML parser foreign content namespaces for SVG/MathML, tag/attribute adjustments, integration points, and breakout tags; upstream `dom/nodes` baseline 2565 PASS, 427 FAIL, 717 TIMEOUT, floor 2565; M4d slice 29: context-aware fragment parsing for `innerHTML`, namespace-aware tag queries, and harness `setup({single_test:true})`; upstream `dom/nodes` baseline 2592 PASS, 405 FAIL, 717 TIMEOUT, floor 2592; M4d slice 30: MutationObserver option validation, attribute namespace records, combined childList records for replace, `outerHTML` setter, and `HTMLInputElement.type`; M4d slice 31: Node constants, `nextElementSibling`/`previousElementSibling` on Element/CharacterData, `Element.matches`/`webkitMatchesSelector`, `Element.insertAdjacentElement`/`insertAdjacentText`, `DocumentFragment.getElementById`, UTF-16 `String.length`, sloppy primitive assignment no-op; upstream `dom/nodes` baseline 2736 PASS, 294 FAIL, 715 TIMEOUT, floor 2736). Remaining: more upstream WPT suites (selectors, html), remaining built-ins. |
| M5–M9 | Not started. Module directories carry contracts with `PLANNED` status. |

## Quickstart

```sh
# Blood 0.0.23 (install per upstream README)
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh

blood check                    # typecheck + ownership
blood test                     # 325 tests: unit, integration, property, fuzz, model
blood lint                     # 0 findings required
blood bench --samples 3        # url/tokenize/dom/arena baselines
blood run -- url "https://user:pass@example.com:8443/a/../b?q=1#frag"
blood run -- resolve "http://example.org/foo/bar" "../baz"
printf '<p id="a">Hi &amp; bye<br>two</p>' | blood run -- parse -
printf '<p class="x">hi</p>' | blood run -- tokens -
blood run -- js script.js page.html   # run JS with a parsed DOM document
```

CLI exit codes: `0` ok, `1` I/O or input-limit failure, `2` usage or
invalid URL.

## Layout

Single Blood package (ADR-0001): `package.blood` at the root,
entry point `raiton.main` in `main.blood`, engine modules under
`engine/<module>/` with namespaces `raiton.<module>`.
Tests live inline (Blood idiom) plus `tests/` suites
(unit/integration/wpt/property/model/fuzz/regression/performance/memory).
Benchmarks are `bench_*` functions run by `blood bench`.

Implemented modules: `core` (string interner), `memory` (region arena),
`url` (WHATWG URL + resolution), `html` (tokenizer), `dom` (tree +
builder + serializer), `css` (tokenizer + parser), `selectors`
(parser + matcher + specificity), `style` (cascade + computed
styles), `layout` (block/inline layout), `paint` (display lists + SVG
stub). `javascript` is in progress (M4a complete; M4b slice 1: runtime,
GC heap, properties/prototypes/arrays; M4b slice 2: bytecode,
compiler, stack VM/evaluation; M4b slice 3: exceptions and lexical
scoping; M4b slice 4: built-in prototypes and core methods; M4b
slice 5: RegExp and string regex methods; M4b slice 6: automatic GC and
VM GC roots; M4b slice 7: boxed primitives, Function constructor/bind,
remaining core methods; M4b slice 8: Math, JSON, property descriptors
and freeze/seal, Array sort; M4b slice 9: iterators/`for...of`, Array
iterator helpers, Map/Set; M4b slice 10: destructuring/spread/rest,
switch, labels, for-in, delete, optional chaining, per-iteration let,
iterator close; M4b slice 12: WeakMap/WeakSet with weak-key GC,
Promise.any/allSettled and AggregateError, Math helpers, Date setters;
M4c: event loop, Promise/queueMicrotask, virtual-clock
timers, microtask checkpoint hook; M4d slice 1: WebIDL parser and binding
table/host-kind mapping; M4d slice 2: DOM↔JavaScript host bridge with
WebIDL-driven prototypes, node wrappers, Event/Node/Document/Element
methods, EventTarget dispatch, innerHTML and DOMException mapping;
M4d slice 3: MutationObserver/MutationRecord JS binding and checkpoint
delivery; M4d slice 4: querySelector/querySelectorAll via
`raiton.selectors` scoped queries; M4d slice 5: live NodeList and
HTMLCollection bindings refreshed after bridge tree mutations; M4d slice 6:
WPT testharness/idlharness subset runner (local fixtures, upstream WPT
suites NOTRUN); M4d slice 7: inline on* event handler attributes; M4d slice 8: spec-ordered MutationObserver microtask delivery; M4d slice 9: upstream WPT testharness support (.window.js/.any.js wrapping, harness setup(fn)/forwarded step arguments, upstream dom/collections baseline 12 PASS / 43 FAIL, CI job `wpt-testharness`); M4d slice 10: live getElementsByClassName on Document/Element, empty-string namedItem returns null, upstream dom/collections baseline 18 PASS / 37 FAIL, floor 18; M4d slice 11: implied html/head/body elements in the tree builder, parse_fragment for innerHTML, upstream dom/collections baseline 21 PASS / 34 FAIL, floor 21; M4d slice 12: namespace support (createElementNS/getElementsByTagNameNS, namespaceURI/localName, live namespace collection), upstream dom/collections baseline 23 PASS / 32 FAIL, floor 23; M4d slice 13: legacy platform object collections with indexed/named own properties and strict property writes, upstream dom/collections baseline 47 PASS / 8 FAIL, floor 47; M4d slice 14: DOMStringMap/dataset, NamedNodeMap/attributes and Attr wrappers, upstream dom/collections baseline 55 PASS / 0 FAIL, floor 55; M4d slice 15: pre-insert move semantics/spec validity, per-node owner documents, Text/Comment/DocumentFragment constructors, ChildNode before/after/replaceWith, ParentNode append/prepend/replaceChildren, CharacterData data methods/remove, children/firstElementChild/lastElementChild/childElementCount on Document/DocumentFragment, Node.isSameNode, Element.closest, DOMImplementation hasFeature/createDocument/createDocumentType/createHTMLDocument, upstream dom/nodes baseline 939 PASS/1813 FAIL/716 TIMEOUT, floor 939; M4d slice 16: ProcessingInstruction and CDATASection nodes (createProcessingInstruction/createCDATASection, XML Name validation, CharacterData/Range/serializer/clone support, JS target/nodeType/nodeName, CharacterData remove and textContent setter), dom/nodes baseline 986 PASS/1789 FAIL/716 TIMEOUT, floor 986; M4d slice 17 landed — Attr as a full Node with attribute namespace APIs, NamedNodeMap/Attr node rework, XML documents via createDocument/new Document(), Document metadata getters, generic Array.prototype.map over array-like objects, dom/nodes baseline 1333 PASS/1559 FAIL/716 TIMEOUT, floor 1333; M4d slice 18 landed — DOMParser with text/html and XML content types, XML parser, Document content types, importNode, Node.normalize, createCDATASection in XML documents, doctype ids, XML selector case/namespace matching, generic Array.prototype.map split out of vm.blood, dom/nodes baseline 1473 PASS/1428 FAIL/716 TIMEOUT, floor 1473; M4d slice 19: HTMLDocument/XMLDocument and HTML element interface classes, prototype selection; M4d slice 20: qualified-name validation, namespace checks, Element.prefix and createDocument doctype handling; M4d slice 21: HTML reflected properties and HTMLAnchorElement URL properties; M4d slice 22: legacy event interfaces, Document.createEvent aliases, event constructors/init methods; M4d slice 23: Node namespace lookup methods, dom/nodes baseline 2189 PASS/712 FAIL/716 TIMEOUT, floor 2189; M4d slice 24: ProcessingInstruction pseudo-attributes, JavaScript Range bridge, HTML PI tokens and innerHTML PI copy, dom/nodes baseline 2402 PASS/499 FAIL/716 TIMEOUT, floor 2402; M4d slice 25: UTF-16 code unit offsets for CharacterData and shared utf16 helpers, dom/nodes baseline 2428 PASS/473 FAIL/716 TIMEOUT, floor 2428; M4d slice 26: Text.splitText/wholeText and immediate setup(fn), dom/nodes baseline 2548 PASS/444 FAIL/717 TIMEOUT, floor 2548; M4d slice 27: native function length from WebIDL required arguments and DocumentType ChildNode methods, dom/nodes baseline 2558 PASS/434 FAIL/717 TIMEOUT, floor 2558; M4d slice 28: HTML parser foreign content namespaces for SVG/MathML, dom/nodes baseline 2565 PASS/427 FAIL/717 TIMEOUT, floor 2565; M4d slice 29: context-aware fragment parsing, namespace-aware tag queries, and harness single_test, dom/nodes baseline 2592 PASS/405 FAIL/717 TIMEOUT, floor 2592; M4d slice 30: MutationObserver option validation, attribute namespace records, combined childList records for replace, outerHTML setter, HTMLInputElement.type; M4d slice 31: Node constants, element sibling getters, Element.matches/webkitMatchesSelector, insertAdjacentElement/insertAdjacentText, DocumentFragment.getElementById, UTF-16 String.length, dom/nodes baseline 2736 PASS/294 FAIL/715 TIMEOUT, floor 2736).
`webidl` is implemented for that slice (including the `DOM_IDL` subset
consumed by the bridge); every other `engine/` directory is a contracted
stub.

## Rules

`AGENTS.md` (agent operating rules), `ARCHITECTURE.md`,
`BLOOD_RULES.md`, `MEMORY_RULES.md`, `PERFORMANCE_RULES.md`,
`TESTING_RULES.md`, `SECURITY_RULES.md`, `IMPLEMENTATION_PLAN.md`,
`KNOWN_LIMITATIONS.md`. Architectural decisions: `docs/decisions/`.
Module contracts: `engine/<module>/CONTRACT.md`.
