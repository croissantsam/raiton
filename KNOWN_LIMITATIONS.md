# Known Limitations

Everything below is a real gap between current code and the target
specification. Update this file in the same change that fixes or
introduces a limitation. Compiler: Blood **0.0.23** pinned in
`package.blood`.

## URL (`engine/url`)

- **IDNA is a documented subset.** Mapping (fullwidth folding,
  ideographic dots, a Default_Ignorable subset, ASCII+Latin-1 case
  folding) + RFC 3492 punycode are implemented, and the generated
  WPT corpus passes 864/864. Not implemented: Unicode normalization
  (input assumed NFC), CONTEXTJ/joining-type validation, the full
  DISALLOWED tables (subset: replacement char, noncharacters,
  private-use ranges), and full case-folding for scripts beyond
  Latin-1. Non-NFC or exotic-script labels may therefore differ
  from UTS46-conformant browsers (the browser idna test suite is
  NOTRUN — it needs the full WPT runner).
- Percent-encoding is applied at parse time to stored components;
  there is no mutation API, so re-encoding on set is not applicable yet.
- Username/password `set` operations and `canParse`/`createObjectURL`
  style APIs do not exist yet.

## HTML tokenizer (`engine/html`)

Implemented: data/tag/attribute/comment/doctype/bogus-comment states,
character references, RAWTEXT (script/style), RCDATA (title/textarea).
Missing, documented simplifications:

- Script-data escaped states (`<!--` inside script, double-escaped
  transitions) — content is scanned raw to the matching end tag.
- PLAINTEXT state and CDATA sections (foreign content).
- Full named character reference table: ~55 names implemented of the
  ~2200-entry HTML table. Numeric references are complete (including
  the Windows-1252 C1 remapping).
- Doctype token carries only the name (no public/system identifiers,
  quirks detection).
- Tokenizer errors are not reported (WHATWG parse errors are advisory;
  the tree builder has no error channel yet).

## CSS (`engine/css`)

- Parser implements CSS Syntax §5 only: "valid in the current
  context" CSSOM checks (unknown properties/at-rules in context,
  selector validity) are not performed.
- §5.5.5 as written drops the pending declaration list at block end;
  we flush it (browser behavior) — a documented spec deviation.
- Custom-property original text is not retained; values are stored
  as decoded component lists.
- Serialization is a subset (§9): hash tokens serialize their value
  raw, url tokens serialize in quoted `url("...")` form (reparsing
  yields a function token, stable from the second round).
- WPT `css/css-syntax/` tests are browser testharness files and are
  NOTRUN; current evidence is spec-derived tests + property/fuzz.

## Selectors (`engine/selectors`)

- Dynamic-state pseudo-classes (:hover, :focus, :visited, …) and
  validation-state pseudo-classes parse as valid but match false:
  there is no browsing context, interaction state, or constraint
  validation yet. :target likewise (no document URL/fragment).
- :dir `auto` matches false (no bidi algorithm); missing dir
  defaults to ltr. :nth-col/:nth-last-col match false (no table
  column model). :host/:host-context match false (no shadow trees).
- Named namespace prefixes never match (single null namespace;
  `*|x` and `|x` do). :scope is the element itself for matches()
  and the document element for query_selector_all.
- Matcher recursion is proportional to compounds + ancestor depth;
  pathological deep trees with descendant combinators could exhaust
  the native stack (fuzz corpus uses bounded depth).

## Style (`engine/style`)

- var() substitution IS implemented (fallbacks, nesting, graph-based
  cycle detection making cycle members guaranteed-invalid). One
  deviation: guaranteed-invalid custom properties are stored as
  absent (get() returns None) rather than present-but-empty; this
  keeps fallback semantics correct across inheritance at the cost
  of the introspection value. @property registration is not done.
- Shorthand properties (margin, padding, border, font, background,
  flex, grid, …) are not expanded; only the 67 supported longhands
  plus custom properties compute. `all` is supported for CSS-wide
  keyword values only.
- @media parenthesized conditions (min-width etc.) are treated as
  true; only the medium type (and `not`) is evaluated. @supports
  is treated as true. @layer ordering is ignored (source order).
- Relative units (em, %, vh…) are not resolved to used values;
  specified values are the computed values in this milestone.
- No incremental invalidation: compute_styles recomputes wholesale.
- UA stylesheet is a documented subset (display defaults, heading
  sizes, bold/italic, link color/underline, body margins).

## Layout (`engine/layout`)

- Text metrics are a stub: char width = font-size/2, line-height
  normal = 1.25×font-size, absolute-size keywords from the CSS2.1
  suggestion table. No font loading/shaping/kerning/bidi.
- No floats, positioning (relative offsets ignored; absolute/fixed
  laid out static), clearance, fragmentation, or multi-column.
  Table-internal display values are laid out as plain blocks.
  Flex/grid containers are treated as blocks (children laid out in
  normal flow) — their items do NOT get flex/grid layout yet.
- Percent heights are treated as auto. Inline margins/padding/
  borders do not affect inline layout. Invalid length keywords
  fall back to 0 at used-value time instead of declaration drop.
- No incremental layout: layout_document recomputes wholesale and
  recomputes horizontal resolution/effective margins per query
  (see PERFORMANCE.md in the module).

## Paint (`engine/paint`)

- Rasterization is an SVG serialization stub; there is no pixel
  rasterizer, image decoding/painting, gradients, or opacity.
- Border corners are square (horizontal edges span full width);
  no clipping stacks or stacking contexts (normal flow only).
- Damage tracking is geometry-only: style/color changes that do
  not move boxes report no damage. Style-change invalidation is
  compositor work (M6).
- System colors map to fixed SVG names (canvastext→black,
  linktext→blue, canvas→white).

## WebIDL (`engine/webidl`)

- **Grammar subset (M4d slice 1).** Supported forms are listed in
  `engine/webidl/CONTRACT.md`. Not implemented: unions `(A or B)`,
  inline callback/function types, async iterable, legacy `implements`/
  `serializer`/`jsonifier`/`legacycaller`/`creator`, repeated extended
  attribute groups, non-identifier/number/string/parenthesized extended
  attribute values, `record` key restrictions, and multiple `includes`
  ordering beyond partials-then-includes. Default compound values lose
  whitespace and string quotes (decoded tokens are concatenated); a
  grammar form outside the subset fails cleanly with `Syntax`/
  `Unsupported`, never silently.
- **Binding validation gaps.** Interface/dictionary parents must be
  defined in the same binding input (no external IDL imports);
  dictionary parent fields are not flattened by `BindingTable.dictionary`
  (callers walk `parent`); overload signatures are preserved but not
  checked for ambiguity; collection conflicts (multiple iterable/maplike/
  setlike declarations) and required/optional dictionary-member
  inheritance conflicts are not validated; enum/typedef/callback names
  share one namespace only within the parsed input.
- **DOM↔JavaScript bridge is partial (M4d slices 2–8).**
  `engine/javascript/dom_bridge*.blood` consumes `raiton.webidl`
  (`DOM_IDL` and snapshot accessors) to create interface prototypes,
  constructors, constants and member dispatch for a DOM subset
  (EventTarget/Node/CharacterData/Text/Comment/DocumentType/
  DocumentFragment/Element/Document/Event/DOMException/MutationObserver/
  MutationRecord). `MutationObserver` supports `new MutationObserver(cb)`,
  `observe(target, options)` (empty options throw; old-value/filter
  members imply their flags unless explicitly false), `disconnect()`,
  `takeRecords()`, and `MutationRecord` readonly attributes (`type`,
  `target`, `addedNodes`, `removedNodes`, `previousSibling`,
  `nextSibling`, `attributeName`, `attributeNamespace`, `oldValue`);
  replace algorithms queue combined childList records; delivery runs
  automatically at VM microtask checkpoints
  (`Vm.run`, `Vm.run_microtask_checkpoint`, `Vm.advance_time`,
  `Vm.run_next_task`). `querySelector`/`querySelectorAll` work on
  Document, DocumentFragment and Element through `raiton.selectors`
  scoped queries (`engine/selectors/query.blood`): invalid selector
  syntax throws DOMException `SyntaxError`, `:scope` is the element
  itself for Element queries and the document element for Document
  queries (no match for a non-element root such as DocumentFragment),
  and results are `NodeList` wrappers in tree order. Live collections
  (M4d slice 5): `childNodes` returns a live `NodeList`, `children` and
  `getElementsByTagName` (Document, descendants for Element, `*`
  wildcard, case-insensitive) return live `HTMLCollection`s with
  `item()` and `namedItem()` (first element whose `id` or `name` equals
  the argument); wrapper identity and collection identity are cached on
  the node wrapper. `querySelectorAll` and `MutationRecord.addedNodes`/
  `removedNodes` return static `NodeList` wrappers (the spec's
  `querySelectorAll` result is static). Live collections are refreshed
  eagerly by the bridge after tree mutations (`insertBefore`,
  `removeChild`, `innerHTML`); a collection held across an engine-side
  document mutation made outside the VM stays stale until the next
  bridge mutation. M4d slice 13 implements collections as legacy platform
  objects: plain JS objects (`Array.isArray(collection)` false) with the
  `NodeList`/`HTMLCollection` prototype; indexed properties `0..length-1`
  are enumerable, non-writable, configurable own properties; HTMLCollection
  named properties (non-empty `id`/`name` of HTML-namespace elements, tree
  order without duplicates, numeric indices excluded) are non-enumerable,
  non-writable, configurable own properties; `Object.getOwnPropertyNames`,
  `Object.getOwnPropertyDescriptor`, expandos, named-property shadowing,
  `delete` and `Object.defineProperty` follow WebIDL legacy platform
  object rules (assignment/define/delete of virtual properties fail or
  throw TypeError in strict code; expandos shadow later named properties
  and deleting an expando reveals them). Internal `__raiton_*` slots are
  filtered from enumeration/descriptors. `item()` applies WebIDL
  `unsigned long` modulo-2^32 conversion; `namedItem()` name lookup is
  HTML-namespace only. M4d slice 14 adds `DOMStringMap` (`Element.dataset`,
  camelCase/`data-*` mapping, live attribute name refresh) and
  `NamedNodeMap` (`Element.attributes`); M4d slice 17 makes `Attr` a
  full arena `Node` (`nodeType` 2, `nodeName`/`name`, live `value`,
  `nodeValue`/`textContent`, `namespaceURI`, `prefix`, `localName`,
  `ownerElement`, `specified`) with `createAttribute`/`createAttributeNS`,
  Element attribute-node/namespace methods, `NamedNodeMap` `item`/
  `getNamedItem`/`getNamedItemNS`/`removeNamedItem`/`removeNamedItemNS`/
  `setNamedItem`/`setNamedItemNS`, node identity through `setAttributeNode`
  (adopts attributes across documents, rejects in-use attributes with
  `InUseAttributeError`), and XML documents from `createDocument`/
  `new Document()` (preserve attribute name case, `contentType`
  `application/xml`). Remaining limits: `Object.defineProperty` on
  `dataset` creates an ordinary expando rather than a data attribute,
  attribute maps refresh only after bridge mutations (host-side
  document mutations made outside the VM leave them stale until the next
  bridge mutation); the HTML parser switches namespaces for `svg`/`math`
  foreign content as of slice 28 and fragment parsing uses the target
  element as context as of slice 29. M4d slice 18 adds
  `DOMParser` (`text/html`, `text/xml`, `application/xml`,
  `application/xhtml+xml`, `image/svg+xml`; unsupported types throw
  TypeError), an XML parser (`xml_parser.blood`: XML declaration/PIs,
  comments, doctypes, elements, attributes, namespace declarations,
  character references, CDATA, matching end tags, parsererror document in
  the Mozilla parsererror namespace), per-document `contentType`,
  `createDocument` XHTML/SVG content types, `Document.importNode`,
  `Node.normalize` (mutation records included), `createCDATASection` for
  XML documents (`]]>` rejects with InvalidCharacterError), doctype
  public/system ids and document clone. Remaining limits: the XML parser is
  a well-formedness subset, not a validating XML 1.0 processor (attribute
  normalization/whitespace rules and external DTD content are not
  modeled); slice 19 adds document interface storage (`HTMLDocument`,
  `XMLDocument`, `Document`) and clone copy; HTML element interface
  classes exist, but their element APIs are not implemented; slice 20
  validates qualified names and exposes prefixes, while `tagName` still
  uppercases HTML-namespace names in HTML documents; named namespace
  prefixes in `querySelector` throw
  SyntaxError (matching keeps any-namespace/empty behavior for
  unprefixed selectors and supports `*|`); XML documents use
  case-sensitive selector matching, while HTML documents compare type and
  attribute names ASCII-insensitively.
  Inline event handlers (M4d slice 7): 21 element/document `on*`
  attributes (`onblur`, `onchange`, `onclick`, `oncontextmenu`,
  `ondblclick`, `onfocus`, `oninput`, `onkeydown`, `onkeypress`,
  `onkeyup`, `onload`, `onmousedown`, `onmouseenter`, `onmouseleave`,
  `onmousemove`, `onmouseout`, `onmouseover`, `onmouseup`, `onreset`,
  `onscroll`, `onsubmit`) are `attribute any` IDL properties on Element
  and Document. Content attributes compile through the Function
  constructor as `function(event) { source }`, run with `this` = the
  element and `return false` cancels a cancelable event; IDL getters
  return the function or null, IDL setters take a callable or clear with
  any non-callable value, and setting the IDL property does not change
  the content attribute. Syntax errors in content attributes clear the
  handler (no console exists to report them). Limits: no Window event
  handler properties (`window.onload` etc.) and no automatic
  load/DOMContentLoaded dispatch (handlers run only through
  `dispatchEvent`); inline-handler scope extras (named element/form
  variables) are absent; non-callable IDL assignments clear instead of
  throwing; listener registration order relative to
  `addEventListener` is approximated; unsupported `on*` attributes are
  ordinary attributes only. Known gaps: selector matching inherits the
  `raiton.selectors` subset (dynamic pseudo-classes match false, named
  namespace prefixes never match, no shadow scoping), `DOMTokenList` has no
  `supports()`, inline event handlers do not introduce element scopes, no
  shadow DOM/retargeting or passive listeners, node
  adoption/reparenting is not implemented (`dom` `HasParent` errors map to
  `HierarchyRequestError`), argument/return conversions are limited to
  string/number/boolean/node coercions (no full WebIDL union/dictionary/
  sequence handling), and listener exceptions propagate out of
  `dispatchEvent`. MutationObserver delivery uses the spec's microtask
  ordering (M4d slice 8): `observe()` and records queue one
  mutation-observer microtask when the flag is false; at that microtask
  the flag clears, pending observers are snapshotted in creation order
  and emptied, records are drained and callbacks invoked. It interleaves
  with Promise/`queueMicrotask` jobs in queue order, and a mutation made
  by a callback queues a new microtask at the tail. Observer callback
  exceptions still propagate and stop the checkpoint (there is no
  report-exception channel). Parser-time script execution and
  parser-inserted mutation records are not modeled, and JS `arguments`
  objects/async arrow functions are absent (these block some
  MutationObserver WPT files). M4d slice 6 adds a local WPT
  `testharness.js`/`idlharness.js` subset runner (now 15 local fixture
  tests pass); M4d slice 9 adds upstream `.window.js`/`.any.js` wrapping
  and an upstream `dom/collections` baseline; slice 10 adds live
  `getElementsByClassName` on Document/Element and empty-string
  `namedItem` returning null; slice 11 adds implied `html`/`head`/`body`
  elements in the tree builder; slice 12 adds namespace support
  (`createElementNS`, `getElementsByTagNameNS`, `namespaceURI`,
  `localName`); slice 13 adds legacy platform object own properties and
  strict property writes; slice 14 adds `DOMStringMap`/`dataset`,
  `NamedNodeMap`/`attributes` and `Attr` wrappers: 55 PASS, 0 FAIL,
  1 ERROR, 1 NOTRUN (file status 11 PASS, 1 ERROR, 1 NOTRUN), floor 55.
  All runnable tests in `dom/collections` pass; one file is ERROR (async
  arrow syntax in `common/gc.js`) and one is NOTRUN (registers no tests).
  M4d slice 15 adds pre-insert move semantics and spec validity ordering
  (`engine/dom/tree_ops.blood`), per-node owner documents (multiple
  Document nodes in one arena), `Text`/`Comment`/`DocumentFragment`
  constructors, `ChildNode` `before`/`after`/`replaceWith`, `ParentNode`
  `append`/`prepend`/`replaceChildren`, `children`/
  `firstElementChild`/`lastElementChild`/`childElementCount` on
  Document/DocumentFragment, `CharacterData` data operations and
  `remove`, `Node.isSameNode`, `Element.closest` and `DOMImplementation`
  (`hasFeature` always true, `createDocumentType`, `createDocument`,
  `createHTMLDocument`); M4d slice 16 adds `ProcessingInstruction` and
  `CDATASection` node kinds (`Document.createProcessingInstruction` with
  XML Name validation, CharacterData data operations, clone, Range and
  serializer support; `Document.createCDATASection` throws
  `NotSupportedError` in HTML documents and is supported in XML
  documents), `Document.set_character_data`,
  JS `ProcessingInstruction`/`CDATASection` interfaces with `target`,
  `nodeType`, `nodeName`, `nodeValue`/`data`/`length` and CharacterData
  `remove()`, plus the `textContent` setter on CharacterData nodes, and
  splits `dom_bridge_util.blood`/`range_data.blood` out of oversized
  files. M4d slice 17 makes `Attr` a full `Node` with attribute
  namespaces/prefixes, adds `createAttribute`/`createAttributeNS`,
  Element attribute-node/namespace methods (`toggleAttribute`,
  `hasAttributes`, `getAttributeNames`, `setAttributeNS`,
  `setAttributeNode*`, `getAttributeNode*`, `removeAttribute*`),
  `NamedNodeMap` NS methods and node-backed wrappers, XML documents via
  `createDocument`/`new Document()` with `contentType` metadata getters,
  and generic `Array.prototype.map` over array-like objects. M4d slice 18
  adds `DOMParser` (`text/html` and XML types), the XML parser subset,
  per-document `contentType`, `Document.importNode`, `Node.normalize`,
  XML `createCDATASection`, doctype public/system ids and XML-aware
  selector matching. M4d slice 19 adds `HTMLDocument`/`XMLDocument` and
  HTML element interfaces (`HTMLAnchorElement` through `HTMLVideoElement`,
  `HTMLElement`, `HTMLUnknownElement`), with interface selection by
  document type and HTML-namespace local name, plus `Document.title`.
  M4d slice 20 adds modern qualified-name validation (valid element and
  attribute local names, valid namespace prefixes, doctype names),
  `Element.prefix`, first-colon local names, XML/XMLNS namespace rules,
  `createDocument` doctype argument checks and owner update, and
  case-preserving `createElementNS` with XHTML `createElement`.
  M4d slice 21 adds basic HTML element reflected properties (`title`,
  `lang`, `dir`, `hidden`) and `HTMLAnchorElement` content/URL
  properties (`href` parsing/encoding, component getters/setters, `text`).
  M4d slice 22 adds legacy event interface classes for
  `Document.createEvent` (aliases, case-insensitive lookup,
  `NotSupportedError` for unknown/non-createable names and unexposed
  `TouchEvent`), constructors, base event properties (`composed`), and
  legacy init methods for Event/UIEvent/MouseEvent/CustomEvent/
  KeyboardEvent/FocusEvent/CompositionEvent/DragEvent/MessageEvent/
  HashChangeEvent/StorageEvent/TextEvent/DeviceMotionEvent/
  DeviceOrientationEvent. TouchEvent remains an unsupported optional
  feature; legacy event properties `cancelBubble`, `returnValue`,
  `keyCode`/`charCode`, `timeStamp`, and keyboard modifiers-list parsing
  are not implemented.
  M4d slice 23 adds `Node.lookupNamespaceURI`, `Node.lookupPrefix`, and
  `Node.isDefaultNamespace` using the DOM locate-namespace algorithms
  (XML/XMLNS namespaces, element prefix/namespace, `xmlns`/`xmlns:*`
  attributes, parent-element inheritance, and connected/disconnected Attr handling).
  M4d slice 24 adds ProcessingInstruction pseudo-attributes (`getAttribute`,
  `hasAttribute`, `getAttributeNames`, `setAttribute`, `removeAttribute`)
  as an all-or-nothing XML `PseudoAtts` parse of PI data, a JavaScript
  `Range` interface/bridge with tracked live wrappers and PI boundary
  collapse to offset 0 on data replacement, and HTML `<?...?>` PI tokens
  plus `innerHTML` PI copy. The local WPT harness runs nested synchronous
  `test()` callbacks immediately (preserving `var` loop closures) and
  skips intermediate JSON result rebuilds while nested tests run, then
  rebuilds the report once tests finish.
  M4d slice 25 adds `engine/dom/utf16.blood`: CharacterData `length` and
  `appendData`/`insertData`/`deleteData`/`replaceData`/`substringData`
  count UTF-16 code units. M4d slice 63 stores lone surrogate halves as
  U+E100..U+E8FF sentinel scalars (see the slice 63 paragraph below), so
  `CharacterData-surrogates.html` now passes 8/8.
  M4d slice 26 adds `Text.splitText` (`Document.split_text_node` using the
  Range split helper) and `Text.wholeText` (`Document.whole_text` joins
  contiguous exclusive Text siblings), with `DOM_IDL` entries and bridge
  getter/method routing. The local WPT harness now invokes synchronous
  `setup(fn)` callbacks immediately like upstream testharness.js, so files
  that create globals before registering `testRemove` calls run correctly
  (`CharacterData-remove.html` 9/12, `Element-remove.html` 3/4, and
  `Node-textContent.html` passes fully).
  M4d slice 27 adds WebIDL-derived `length` to DOM bridge native
  functions (required arguments before optional/variadic; getters and
  setters use 0; constructors use their required arguments) and adds
  ChildNode `before`/`after`/`replaceWith`/`remove` to `DocumentType`.
  `CharacterData-remove.html` (12/12), `Element-remove.html` (4/4),
  `DocumentType-remove.html` (4/4), and `ParentNode-append.html` now pass.
  M4d slice 28 adds HTML foreign content handling in `builder.blood`: SVG
  and MathML elements get their namespaces, SVG tag/attribute name
  adjustments (for example `foreignObject`, `viewBox`), MathML
  `definitionURL` adjustment, foreign attribute namespaces (`xlink:*`,
  `xml:*`, `xmlns`, `xmlns:xlink`), MathML text/HTML integration points,
  foreign breakout tags, self-closing foreign elements, and case-insensitive
  foreign end tags. JS `Element.nodeName` now uppercases only HTML-namespace
  elements. `Attr-prefix.html`, `Node-cloneNode-svg.html`, and
  `Node-nodeName.html` pass fully.
  M4d slice 29 adds context-aware fragment parsing (`parse_fragment_in_context`,
  `tokenize_fragment`) for `innerHTML` on HTML/SVG/MathML elements and rawtext
  contexts; `innerHTML` copies element and attribute namespaces; tag queries
  use namespace-aware case rules; the local harness supports
  `setup({single_test:true})`. `Document-createCDATASection.html`,
  `Document-getElementsByTagNameNS.html`, `Element-getElementsByTagNameNS.html`,
  `DocumentFragment-querySelectorAll-after-modification.html`,
  `ParentNode-querySelectorAll-removed-elements.html`,
  `ParentNode-querySelectors-exclusive.html`, and
  `ParentNode-querySelectors-namespaces.html` now pass.
  Upstream `dom/nodes` baseline: 451 files, 2860 PASS,
  170 FAIL, 715 TIMEOUT, floor 2860
  (`tools/wpt/testharness-nodes-baseline.json`, CI job
  `wpt-testharness`). Remaining `dom/nodes` gaps: most HTML element APIs
  are not implemented beyond basic reflected properties/anchor URLs.
  Fragment parsing does not copy context attributes (for example
  MathML `annotation-xml` encoding), and rawtext fragment contexts treat
  the whole input as text. The main WPT
  `processing-instruction-attributes.html` file stays ERROR because the
  JavaScript lexer rejects its `\u{10000}` Unicode escape and lone
  surrogate string literals; `processing-instruction-attributes-greater-than.html`,
  `processing-instruction-toggleAttribute.html`, and
  `processing-instruction-attributes-clone-and-range.html` pass fully.
    `Document-createProcessingInstruction.html` passes 48/49 (one invalid
  target U+FFFD case still differs). JS `String.length` counts UTF-16
  code units, but JS string indexing and methods still count UTF-8 bytes,
  and lone surrogates use U+E100..U+E8FF sentinel scalars (slice 63).
  `Text-splitText.html` and `Text-wholeText.html` pass fully. DOM bridge
  native functions now have `length`, but core JavaScript built-ins still
  lack function `length` and `name`. `createHTMLDocument`
  nodes share one arena and have no URL/contentType/characterSet/compatMode
  properties; `DOMImplementation` objects are cached per document wrapper.
  JS Range live adjustment covers PI pseudo-attribute data replacement;
  general DOM tree mutations still do not adjust Range boundaries. Other
  upstream DOM suites remain NOTRUN.
  M4d slice 31 adds Node constants (`ENTITY_REFERENCE_NODE`,
  `ENTITY_NODE`, `NOTATION_NODE`, `DOCUMENT_POSITION_*`),
  `nextElementSibling`/`previousElementSibling` on Element and
  CharacterData, `Element.matches`/`webkitMatchesSelector`,
  `Element.insertAdjacentElement`/`insertAdjacentText`,
  `DocumentFragment.getElementById` (empty id returns null), UTF-16
  `String.length`, and sloppy-mode property assignment on primitives is a
  no-op. Limits: `Element.insertAdjacentHTML` is not implemented;
  `<template>.content` (HTMLTemplateElement) and shadow roots (`attachShadow`)
  are not implemented (tests using them still fail); `Element.style` is a
  minimal CSSStyleDeclaration object from slice 37.
  M4d slice 32 adds `ParentNode.moveBefore` (DOM §4.2.6 move validity:
  same root, ancestor, child-parent, Element/CharacterData, Text-into-
  document and document element/doctype rules, then an atomic reordering
  move), a minimal `HTMLIFrameElement.contentDocument` (lazily created
  about:blank HTML document with html/head/body; null when the iframe is
  not connected; no contentWindow, navigation or loading), and
  `:disabled`/`:enabled` inheritance from disabled fieldsets (first
  `<legend>` subtree excluded) and disabled optgroups. Limits: moveBefore
  has no state-preserving moving hooks or shadow trees; `moveBefore`
  factory/form-owner/name-map reset tests and WPT files using shadow
  roots, `class`/`async` syntax or parser-time forms still fail.
  M4d slice 33 adds `Node.baseURI` and per-document URLs (`Document.URL`/
  `documentURI` default `about:blank`); a document base URL resolves the
  first HTML-namespace `<base href>` in tree order against the document
  URL (non-HTML `<base>` ignored), and `Document.cloneNode` copies the
  computed base URL so shallow clones keep it until a `<base>` is
  inserted; `Node.isEqualNode` implements the DOM equality algorithm
  (doctypes, elements with attribute multiset ignoring attribute
  prefixes, Attr, PI, CharacterData, descendants). Limits: there is no
  JavaScript `URL` or `Blob` global, no iframe navigation/blob URL
  loading (`Document-cloneNode-base-url.window.js` relative-base and blob
  cases still fail), and DOMParser documents use URL `about:blank`.
  M4d slice 34 adds live `Element.classList`/`DOMTokenList` (validation,
  forced-toggle no-ops, indexed own properties and class attribute
  mutation records; `MutationObserver-attributes.html` and
  `remove-unscopable.html` pass, `Element-classlist.html` passes all 1420
  tests with a 60s timeout), `Symbol.unscopables` objects on DOM
  prototypes, and CSS tokenizer non-ASCII ident / CR/FF whitespace fixes
  (`ParentNode-querySelector-escapes.html` keeps two failures because lone
  surrogates map to U+FFFD). Limits: no `DOMTokenList.supports()`, no
  element scope in inline handlers, and full `dom/nodes` runs at a 10s
  per-file timeout still classify `Element-classlist.html` as TIMEOUT
  (it needs about 16s).
  M4d slice 35 adds form owner association: the HTML parser records the
  form pointer for in-table `<form>` start tags (element inserted and
  popped, pointer kept until `</form>`), the `form` IDL attribute on
  form-associated HTML elements resolves parser association, `form`
  content attribute first-ID match, or nearest ancestor form, and
  `HTMLFormElement` exposes the named getter (`form.pic`). Normal
  removal/re-parenting resets parser associations crossing the subtree;
  state-preserving `moveBefore` preserves them only when element and form
  move together. `form-owner-after-move.html` passes 24 of 28 tests and
  `listed-form-element-reset.html` passes 2 of 6; the remaining 8 tests
  need shadow roots, which are not implemented. Limits: no
  `form.elements` or named collection methods, no submission or form data,
  and no reset hook when the `form` content attribute changes after
  parsing.
  M4d slice 36 adds `Document.adoptNode` and cross-document insertion
  adoption: the node, its inclusive descendants and their Attr nodes get
  the target node document; DocumentFragments keep their own node
  document on insertion and only their children are adopted. Limits: no
  shadow roots and no `template.content` or template adopting steps, so
  `Document-adoptNode.html` passes fully while the DocumentFragment-with-host
  and adoption `.window.js` files keep only their template/shadow cases
  failing.

  M4d slice 37 adds `window.getComputedStyle(element)` and a minimal
  `Element.style` `CSSStyleDeclaration`: `getComputedStyle` snapshots
  `raiton.style` computed values for the current DOM (inline `<style>`
  sheets only; external `<link>` stylesheets are not loaded) into a
  CSSStyleDeclaration object with camelCase property getters and
  `getPropertyValue`/`setProperty`/`removeProperty`; colors serialize as
  `rgb(r, g, b)` (`rgba(...)` for transparent/alpha, named colors and
  hex normalized), `color`/`*color` properties normalize, initial
  `canvastext` maps to `rgb(0, 0, 0)`. `Element.style` is a cached inline
  declaration object backed by the `style` content attribute (camelCase
  property get/set, `cssText`, `getPropertyValue`/`setProperty`/
  `removeProperty`; empty string removes a declaration). Minimal Window
  named properties resolve missing global identifiers and
  `window.<id>` to `document.getElementById` (ids only, no `name=`
  named access or collections). Limits: the getComputedStyle second
  (pseudo-element) argument is ignored and returns element values; the
  returned declaration is a snapshot, not live; no CSSOM stylesheet
  mutation or external stylesheet loading; unsupported CSS properties
  return empty/undefined per the style-engine subset; `Element.style`
  does not validate CSS values or expand shorthands, keeps `!important`
  only through `setProperty(..., 'important')`, and has no `length`,
  `item()` or numeric index properties; `getComputedStyle` requires an
  Element; layout geometry is limited to the minimal
  `Element.getBoundingClientRect()`/`DOMRect` bridge added in slice 69
  (fixed 800px viewport, normal-flow layout subset, style and layout
  recomputed per call), and Web Animations (`Element.animate`) remain
  unimplemented, so `moveBefore-style-roots` passes 3 of 4 tests.

  M4d slice 38 adds collection conformance and iteration: `NodeList`
  exposes `keys`/`values`/`entries`/`forEach`/`@@iterator` aliased from
  `Array.prototype`, and generic `Array.prototype` methods (`forEach`,
  `map`, `indexOf`, `includes`, etc.) accept collections through
  array-like helpers. DOMString arguments run ToString (arrays join
  with commas, objects call custom `toString`); live collections
  refresh after attribute mutations; `HTMLCollection` named properties
  expose `id` for any element namespace and `name` only for
  HTML-namespace elements; class matching is ASCII case-insensitive in
  quirks mode (simplified: a document without a standards HTML5 doctype
  is treated as quirks). Minimal HTML table collections are live:
  `HTMLTableElement.tBodies`/`rows`/`deleteRow`, `HTMLTableSectionElement.rows`
  and `HTMLTableRowElement.cells`. Upstream `dom/nodes` baseline 2881
  PASS, 147 FAIL, 715 TIMEOUT, floor 2881; total tests 343. Limits:
  table collections omit `createTBody`/`insertRow` and other table
  mutation APIs; DOMString conversion is not full WebIDL (no Symbol
  rejection); `Element.closest` still fails 3 scope/`:invalid` cases;
  the two tampered NodeList length `indexOf` stress tests now run the
  real `indexOf` loop but hit the VM heap limit inside a harness
  `.call()` callback (ERROR, non-passing) because the nested sync-call
  loop has no GC scope; the other four tampered-length files remain
  ERROR.

  M4d slice 39 adds small DOM conformance gaps: the ID concept and
  `getElementById`/form association ignore `id` attributes in non-null
  namespaces (while `getAttribute`/`hasAttribute`/`removeAttribute`
  keep qualified-name matching, as the DOM spec requires);
  `Element.closest` matches every inclusive ancestor with the context
  element as explicit `:scope` and `:invalid`/`:valid` now cover
  required controls and invalid-containing fieldsets/forms;
  `Document.createTreeWalker(root, whatToShow, filter)` returns a
  `TreeWalker` with root/whatToShow/filter/currentNode and all seven
  traversal methods with accept/reject/skip filtering; minimal
  `FormData(form)` entries plus `HTMLFormElement.elements` and
  `checkValidity()` (required-only validation, no file inputs/Blob);
  `Document.defaultView` is `window` for the main document and the
  active iframe document, null for created documents;
  `HTMLIFrameElement.contentWindow` is null and `contentDocument` is
  null in documents without a browsing context;
  `HTMLBodyElement` exposes the proxied Window event handler names as
  null/ignored because Window event handlers are not implemented.
  Upstream `dom/nodes` baseline 2896 PASS, 132 FAIL, 715 TIMEOUT, floor
  2896; total tests 347. Limits: lone surrogate code units from
  `\uXXXX` escapes use U+E100..U+E8FF sentinel scalars (slice 63;
  `CharacterData-surrogates.html` passes 8/8), with a documented
  collision risk for real private-use input in that range; NodeFilter
  is not exposed as a global
  interface and filter callbacks have no legacy `null` coercion;
  FormData has no file/Blob support or iterator methods; checkValidity
  covers only required controls; `namespaced-attribute-mutations.html`
  still fails to parse with a JavaScript syntax error.

  M4d slice 40 adds a minimal Shadow DOM core: `Element.attachShadow({mode})`
  for the allowed HTML host names plus custom elements, open `shadowRoot`,
  `ShadowRoot` host/mode/delegatesFocus/slotAssignment/activeElement and
  innerHTML, shadow-including root/preorder helpers,
  `Node.getRootNode({composed})`, shadow-aware `isConnected`,
  `moveBefore` and adoption (shadow roots throw HierarchyRequestError on
  `adoptNode` and follow host adoption), `:host` matching in shadow-root
  queries, reflected `Element.slot`/`assignedSlot`, and minimal
  `HTMLSlotElement.name`/`assignedNodes`/`assignedElements` named-slot
  assignment with flatten fallback. Interfaces 109; upstream `dom/nodes`
  baseline 2921 PASS, 109 FAIL, 715 TIMEOUT, floor 2921; total tests 351.
  Limits: declarative shadow roots (`<template shadowrootmode>`) and
  `HTMLTemplateElement.content` (template contents owner documents) are
  still not implemented; scripts inserted into a shadow tree do not run
  post-connection steps; `slotchange` events are not dispatched; there is
  no event retargeting/composedPath shadow path, focus/activeElement
  tracking, CSS slot styling or layout; slot assignment is computed from
  the current light children and does not keep manual-slot state.

  M4d slice 41 adds template contents and declarative shadow roots:
  `HTMLTemplateElement.content` is an inert `DocumentFragment` with a
  template contents owner document (one per node document; a template
  contents owner document owns itself so nested templates share it); the
  HTML parser puts template children into `content`; template innerHTML,
  serialization, cloning and adoption handle contents (adoption moves
  content owner documents, including nested templates); declarative
  `<template shadowrootmode="open|closed">` under a valid host creates a
  shadow root during document parsing and `Document.write`; `write` and
  `writeln` replace the document's children from parsed HTML. Interfaces
  remain 109; upstream `dom/nodes` baseline 2934 PASS, 96 FAIL, 715
  TIMEOUT, floor 2934; total tests 354. Limits: `slotchange` events are
  still not dispatched; declarative shadow roots are not processed by
  `innerHTML` fragment parsing; custom element definitions and upgraded
  constructors are not implemented; `Document.write` only replaces the
  whole document and does not track an open parser insertion point;
  scripts inserted into shadow trees still do not run post-connection
  steps; event retargeting/focus/CSS layout remain absent.
  M4d slice 42 closes small DOM gaps: live Range boundary points update
  when `Node.normalize()` merges text nodes (points inside or at the end of
  removed text move into the surviving node) and when `moveBefore()` removes
  a node containing a range boundary (the point snaps to the old parent);
  `Node.insertBefore` requires the second argument (missing argument throws
  TypeError); `new Text()`/`new Comment()` use DOMString ToString for object
  arguments. Interfaces remain 109; upstream `dom/nodes` baseline 2942
  PASS, 88 FAIL, 715 TIMEOUT, floor 2942; total tests 356. Limits:
  lone-surrogate string escapes use sentinel scalars (slice 63;
  lone-surrogate PI target and CSS escape never-match tests now pass),
  cross-global `new iframe.contentWindow.Text()`
  async tests still time out because iframe realms are not modeled, the
  global `URL` constructor and blob URLs are absent (relative DOMParser base
  clone WPT tests fail), and MutationObserver does not deliver parser-time
  mutations because scripts run after parsing.
  M4d slice 43 closes form, select and named-map gaps: form-owner ID lookup
  now searches the element's tree root (document or shadow root), so a
  competing ID inside a shadow tree is resolved there and moving a blocker
  across a shadow boundary updates form owners; `Document.getElementsByName`
  returns a live NodeList over HTML elements with a matching name attribute;
  Window named access also finds embed/form/img/object elements by name
  attribute; `HTMLSelectElement.options`/`length`/`selectedIndex` and
  `HTMLOptionElement.selected` work, with selectedness preserved or updated
  on `moveBefore()` and optgroups; option/optgroup `label` reflect content
  attributes. Interfaces remain 109; upstream `dom/nodes` baseline 2954 PASS,
  76 FAIL, 715 TIMEOUT, floor 2954; total tests 358. Limits: optgroup visual
  rendering equality test now passes through the minimal layout box API
  (`getBoundingClientRect`) added in slice 69; Window named collections/frames and
  named-access duplicates are not modeled, and select state is kept on node
  wrappers rather than cloned option state.
  M4d slice 44 adds post-connection scripts and frame windows in
  `dom_bridge_lifecycle.blood`: inserted scripts run once in
  shadow-including tree order after DOM insertion (skipping non-JavaScript
  `type` values), connected frame/iframe elements get lightweight child
  window objects with documents, inherited top-level globals and dynamic
  `length`/indexed child windows (never in created documents without a
  browsing context, and including shadow trees), and ordinary insertion
  clears element `nonce` attributes while `moveBefore` preserves them.
  Interfaces remain 109; upstream `dom/nodes` baseline 2971 PASS, 59 FAIL,
  715 TIMEOUT, floor 2971; total tests 360. Limits: child windows share
  top-level constructors rather than separate realms, top-level window frame
  indexing is not populated, external scripts/navigation/script error
  reporting are absent, and only scripts inserted through DOM bridge
  mutations execute.
  M4d slice 45 adds script preparation on child insertion (outer before
  nested scripts, direct text children only), style sheet rule counts
  (`CSSStyleSheet.cssRules.length` from direct style text), alternate
  stylesheet selection via `<meta http-equiv=default-style>` post-connection
  (data: CSS loaded for computed style), and minimal media `<source>`
  insertion setting `HTMLMediaElement.networkState` to `NETWORK_NO_SOURCE`.
  Interfaces 110; upstream `dom/nodes` baseline 2978 PASS, 52 FAIL, 715
  TIMEOUT, floor 2978; total tests 363. Limits: CSS rule list has only
  `length` (no rule objects or CSSOM mutation), external CSS loading is
  data: only, default-style preferred title state is a single global value,
  media support is minimal, and script execution remains shared-realm and
  bridge-insertion-only.
  M4d slice 46 adds minimal focus state in `dom_bridge_focus.blood`:
  `HTMLElement.focus()`/`blur()` and `Document.activeElement` track the
  focused connected element per document wrapper (fallback body/null).
  DOM removal and `moveBefore` re-parenting do not fire blur/focusout/focus
  events, and focus()/blur() dispatch no focus events. Interfaces remain
  110; upstream `dom/nodes` baseline 2982 PASS, 48 FAIL, 715 TIMEOUT, floor
  2982; total tests 365. Limits: no focus event dispatch, disabled-fieldset
  focusability, focus-visible/focus-within state, focus copy on document
  clone, or shadow-root activeElement tracking.
  M4d slice 47 fixes selector-list parsing of compounds that start with a
  non-token component after whitespace, `:root` matching detached XML
  documents through a document parent check, `:scope` and complex
  descendant selectors inside `:not()`, and HTML paragraph closing before
  block tags with synthetic empty `<p>` for unmatched `</p>` in
  `builder.blood`. Interfaces remain 110; upstream `dom/nodes` baseline 2985
  PASS, 45 FAIL, 715 TIMEOUT, floor 2985; total tests 368. Limits:
  lone-surrogate selector escapes map to U+FFFD (not sentinel IDs), paragraph button
  scope is simplified, and foster parenting/adoption agency remain absent.
  M4d slice 48 adds dialog focus and `:focus-within` in
  `dom_bridge_dialog.blood`, `dom_bridge_focus.blood` (DOM-backed focused
  element), and `engine/selectors/focus_within.blood`: `HTMLDialogElement`
  `open`/`show()`/`close()` (non-modal), `show()` focuses the first
  `autofocus` descendant, `close()` clears contained focus,
  `HTMLElement.autofocus` reflection, `ShadowRoot.activeElement` for a
  focused plain descendant, and flat-tree `:focus-within` across assigned
  slots and shadow hosts (unassigned light children stop the chain).
  moveBefore keeps focus without events. Interfaces remain 110; upstream
  `dom/nodes` baseline 2992 PASS, 38 FAIL, 715 TIMEOUT, floor 2992; total
  tests 370. Limits: non-modal dialog only (no showModal trapping/backdrop/
  events), no focus/blur event dispatch or disabled-fieldset focusability,
  autofocus uses tree order only, and no :focus-visible state.
  M4d slice 49 adds `NodeIterator` and `NodeFilter` constants in
  `dom_bridge_node_iterator.blood`: tree-order nextNode/previousNode,
  filter/whatToShow, referenceNode/pointerBeforeReference, and pre-remove
  adjustments on moveBefore and removeChild. Interfaces 112; upstream
  `dom/nodes` baseline 2993 PASS, 37 FAIL, 715 TIMEOUT, floor 2993; total
  tests 372. Limits: pre-remove steps cover only moveBefore/removeChild,
  detach leaves the iterator registered, and other tree mutations do not
  run iterator pre-remove steps.
  M4d slice 50 adds minimal `window.open()` in
  `dom_bridge_window_open.blood`: each call returns a popup window with a
  blank HTMLDocument in the same DOM arena, so adoption into
  `popup.document.body` works. Baseline 2994 PASS, 36 FAIL, 715 TIMEOUT,
  floor 2994; total tests 374. Limits: URL, target, and features are
  ignored; no opener, no close(), no navigation, and popup windows share
  the top-level JS global as prototype.
  M4d slice 51 adds HTML DOCTYPE `PUBLIC`/`SYSTEM` literal tokenization in
  `engine/html/tokenizer.blood`, builder storage in `engine/dom/builder.blood`,
  and identifier serialization in `engine/dom/dom.blood`; JS
  `DocumentType.publicId`/`systemId` reflect the IDs. Baseline 2995 PASS, 35
  FAIL, 715 TIMEOUT, floor 2995; total tests 376. Limits: DOCTYPE parsing does
  not track force-quirks/compatMode, and malformed DOCTYPE recovery is
  simplified.
  M4d slice 52 adds global `URL` in `dom_bridge_url.blood` with
  `new URL(input, base?)`, read-only `.href` and `toString()`, DOMParser
  document URL inheritance, and a `file:` URL for CLI-loaded HTML
  documents. Baseline 2997 PASS, 33 FAIL, 715 TIMEOUT, floor 2997; total
  tests 378. Limits: no URL component setters, `searchParams`,
  `URL.canParse`/`URL.parse`, `Blob`, or `URL.createObjectURL`; no blob URL
  iframe loading; `String(url)` returns `[object Object]`.
  M4d slice 53 adds the URL component getters/setters (`protocol`,
  `username`, `password`, `host`, `hostname`, `port`, `pathname`,
  `search`, `hash`, `href`, read-only `origin`), `toJSON`, static
  `URL.canParse`/`URL.parse`, and `URLSearchParams` (new
  `dom_bridge_search_params.blood`, `dom_bridge_s53_tests.blood`) with
  string, array-of-pairs and plain-record initialization,
  `append`/`delete`/`get`/`getAll`/`has`/`set`/`sort`/`forEach`/`keys`/
  `values`/`entries`/`size`/`toString`, and a live `URL.searchParams`
  binding that rewrites the URL query. Total tests 388; upstream
  `dom/nodes` baseline stays 2997 PASS, 33 FAIL, 715 TIMEOUT (floor 2997)
  because no runnable `dom/nodes` test changes state. Limits: still no
  `Blob`/`URL.createObjectURL`/blob URL iframe loading; `String(url)`
  still returns `[object Object]`; URL setter transitions between special
  and non-special schemes and invalid-host decoding are simplified;
  `URLSearchParams` constructor ignores arbitrary iterables and `FormData`;
  `keys`/`values`/`entries` return snapshot array iterators; `sort`
  compares UTF-8 bytes rather than UTF-16 code units.
  M4d slice 54 adds `Blob` (constructor over text/Blob parts, `size`,
  `type`, `slice`, `text()` returning a Promise), `URL.createObjectURL`/
  `URL.revokeObjectURL`, reflected `HTMLIFrameElement.src`/`srcdoc`,
  and blob URL iframe loading (`dom_bridge_blob.blood`,
  `dom_bridge_s54_tests.blood`): a connected iframe whose `src` is a live
  blob URL gets the blob text written into its document, gets that blob
  URL as its document URL, and dispatches a synchronous `load` event.
  `Document-cloneNode-base-url.window.js` now passes 11/11 (targeted
  run); baseline floor updated to 2998 PASS, 32 FAIL, 715 TIMEOUT
  (the full `dom/nodes` suite was not rerun in this change); total tests
  393. Limits: Blob content is UTF-8 text only (no `File`, typed-array/
  BufferSource parts, or `arrayBuffer()`); iframe `srcdoc` is stored but
  not loaded, no network iframe navigation, and `load` fires only for
  blob URLs; `revokeObjectURL` only prevents future loads of that URL;
  object URL entries are kept in memory on the global object.
  M4d slice 55 adds iframe `srcdoc` and `about:blank` loading with the
  inherited parent base URL (`dom_bridge_frame_load.blood`, new
  `fallback_base_urls` document table, base URL resolution against the
  fallback base URL and `data:` base rejection for about:blank/about:srcdoc
  documents) plus synchronous lowering of `async` arrow functions and
  `await` (new `Expr.AsyncArrow`/`Expr.AsyncArrowPattern`/`Expr.Await`,
  `Instr.Await`/`Instr.PromiseResolve`, new
  `dom_bridge_s55_tests.blood`). `Document-cloneNode-srcdoc-base-url` and
  `Document-cloneNode-about-base-url-relative` now pass 4/4 each (targeted
  run); full `dom/nodes` suite rerun: baseline 3032 PASS, 119 FAIL,
  712 TIMEOUT (floor 3032 — async arrows unblocked 118 more tests, 34
  of them passing); total tests 398. Limits: `async`/`await` is synchronous only —
  `await` on a pending Promise throws a TypeError (no suspension);
  `await` is lexed as an operator everywhere; iframe `load`
  is synchronous and still fires only for `srcdoc`, `about:blank` and blob
  URLs, with no network navigation.
  M4d slice 56 adds `async function` declarations and expressions
  (`Stmt.AsyncFunctionDeclaration`, `Expr.AsyncFunction` and pattern
  variants) with kind `async-function` chunks, and `Instr.PromiseReject`:
  throws inside async functions and async arrows are caught by an
  implicit chunk try/catch and return a rejected Promise, and
  `await` on a rejected Promise propagates the rejection. New
  `dom_bridge_s56_tests.blood`; full `dom/nodes` baseline 3033 PASS,
  133 FAIL, 713 TIMEOUT (floor 3033 — async function syntax unblocked 16
  more tests, 1 more pass); total tests 403. Limits: `await` on a pending
  Promise was not supported yet (slice 57 adds suspension); no async
  generators, `for await`, or top-level-await rules.
  M4d slice 57 adds pending-Promise `await` suspension (new
  `vm_async.blood`, `dom_bridge_s57_tests.blood`, small edits in
  `vm.blood`): an async frame that awaits a pending Promise is saved in
  `Vm.async_waits`; a kind-4 promise reaction resumes it at the microtask
  checkpoint with the settled value or thrown rejection reason, and
  resolved continuations settle the async promise. Full `dom/nodes`
  baseline unchanged at 3033 PASS, 133 FAIL, 713 TIMEOUT (floor 3033);
  total tests 408. Limits: top-level `await` on a pending Promise still
  throws TypeError (no top-level suspension); the WPT runner advances
  virtual timers (slice 60); no async generators or `for await`.
  M4d slice 58 fixes the largest `dom/nodes` failure groups found by
  triage (133 FAIL across 57 files): `getAttribute`/`getAttributeNode`
  now match only null-namespace attributes (`engine/dom/attrs.blood`),
  so namespaced `style`/`onclick`/`src`/`type`/`selected`/`multiple`/
  `size`/`slot`/`open` attributes no longer drive HTML behavior; arrow
  block bodies hoist function declarations (`bytecode.blood`);
  `HTMLInputElement.type` defaults to `text`; select option stored
  selectedness overrides content attributes; and async functions
  invoked through native `.call` return the suspended Promise
  (`Vm.suspended_result` in `vm.blood`/`vm_async.blood`). New
  `dom_bridge_s58_tests.blood`; full `dom/nodes` baseline 3039 PASS,
  105 FAIL, 735 TIMEOUT (floor 3039 — 28 more PASS; 22 previously
  failing timer-waiting tests now suspend and time out); total tests 411.
  Remaining top failure groups after triage: timer-dependent
  MutationObserver/moveBefore promise tests (WPT harness does not
  advance timers), `MutationObserver` transient registered observers
  (fixed in slice 59), and moveBefore/focus/style-recalc tests.
  M4d slice 59 fixes transient registered observer propagation
  (`engine/dom/mutations.blood`): removing a node from a detached
  subtree that is only observed through a transient registration now
  propagates transient registrations to the removed node, and
  `observe()` removes transient registrations whose source is the
  updated target registration, cascading through transient chain nodes.
  `MutationObserver-transient-registered-observers.window.js` now has
  10 PASS, 0 FAIL, 7 TIMEOUT (targeted; the 7 remaining tests wait on
  `step_timeout` timers); full `dom/nodes` baseline 3041 PASS, 102 FAIL,
  736 TIMEOUT (floor 3041); total tests 413.
  M4d slice 60 enables virtual timers in the WPT runner
  (`--drain-timers` on `raiton js` plus `Vm.drain_timers` in
  `engine/javascript/vm_timer_drain.blood`, advancing the virtual clock
  to each pending timer deadline with checkpoints and a 100000-fire cap).
  The local harness now starts tests in a microtask (so synchronous-test
  mutation microtasks drain first) and runs `promise_test` callbacks one
  at a time like upstream testharness. `Document.observe` no longer
  queues the mutation observer microtask by itself; a microtask is queued
  only when a record or transient registration is added. Targeted
  `MutationObserver-transient-registered-observers.window.js` passes
  17/17; full `dom/nodes` baseline 3053 PASS, 98 FAIL, 728 TIMEOUT (floor
  3053); total tests 415. Remaining TIMEOUT tests wait on events,
  iframes, network resources or unresolved async steps rather than only
  timers.
  M4d slice 61 adds focus events, animation-frame focus fixup and input
  selection state (`dom_bridge_focus.blood`, `dom_bridge_methods.blood`,
  `dom_bridge_html.blood`, `dom_bridge_nodes.blood`, `dom_bridge.blood`,
  `dom_idl.blood`): `focus()`/`blur()` dispatch `focus`/`focusin` and
  `blur`/`focusout` FocusEvents; ordinary DOM removal or insertion clears
  stored focus without events; `requestAnimationFrame`/
  `cancelAnimationFrame` use virtual 16 ms timers and run focus fixup
  before callbacks (focus is cleared and `blur`/`focusout` fire when the
  focused element moves into an inert/hidden subtree, `hidden` element or
  computed `display:none` tree); `HTMLElement.inert` reflects its
  attribute; `HTMLInputElement` adds `value`, `selectionStart`,
  `selectionEnd`, `selectionDirection` and `setSelectionRange` backed by
  wrapper state so selection survives `moveBefore`. New
  `dom_bridge_s61_tests.blood`; targeted `moveBefore/focus-preserve.html`
  and `moveBefore/fire-focusin-focusout.html` pass 5/5 each; full
  `dom/nodes` baseline 3066 PASS, 87 FAIL, 728 TIMEOUT (floor 3066);
  total tests 417. Limits: focus fixup checks `hidden`, `inert` and
  computed `display:none` (no full layout/visibility/disabled-fieldset
  focusability); no selection API beyond input text range; rAF timestamp
  uses virtual clock and rAF runs only when timers advance.
  M4d slice 62 fixes qualified-name attribute lookup and ordering
  (`engine/dom/attrs.blood`): `getAttribute`/`hasAttribute`/
  `getAttributeNode`/`removeAttribute`/`setAttribute`/`toggleAttribute`
  use the first attribute in the element attribute list whose qualified
  name matches, irrespective of namespace; `setAttribute` updates that
  first matching attribute and preserves its namespace, prefix and list
  position; `setAttributeNodeNS` replacement keeps the replaced slot
  order and prefix lookup; new `get_attribute_node_null_ns`/
  `get_attribute_null_ns` helpers keep HTML reflection, CSS attribute
  selectors, stylesheets and form/shadow/focus checks on null-namespace
  attributes only. Targeted `Element-removeAttribute.html`,
  `Element-setAttributeNodeNS.html` and `attributes.html` pass 2/2, 3/3
  and 67/67; full `dom/nodes` baseline 3080 PASS, 73 FAIL, 728 TIMEOUT
  (floor 3080); total tests 418.
  M4d slice 63 adds surrogate pair preservation for CharacterData
  (`engine/dom/utf16.blood`, `tree_ops.blood`, `mutations.blood`,
  `lexer_unicode.blood` split from oversized `lexer.blood`,
  `dom_bridge_tests.blood`): lone UTF-16 surrogate halves use sentinel
  scalars U+E100..U+E8FF; `utf16_encode_surrogate` maps code units,
  `slice_utf16` emits sentinels for split halves, `utf16_normalize` joins
  adjacent high/low sentinels, and `appendData`/`insertData`/`deleteData`/
  `replaceData` route through `utf16_splice`; `set_character_data`
  normalizes stored data. Lexer `\u` escapes keep lone surrogates as
  sentinels. Targeted `CharacterData-surrogates.html` passes 8/8;
  `Document-createProcessingInstruction.html` lone-surrogate target and
  two `ParentNode-querySelector-escapes.html` never-match tests also now
  pass (no new failures); full `dom/nodes` baseline 3089 PASS, 64 FAIL,
  728 TIMEOUT (floor 3089); total tests 418. Limits: Blood UTF-8 strings
  cannot hold lone surrogates natively, so sentinel scalars collide with
  real U+E100..U+E8FF private-use input; JS string indexing and methods
  still count UTF-8 bytes, and `lexer.blood` remains oversized (code was
  only moved out, not split fully).
  M4d slice 64 adds Window EventTarget support and iframe `unload`
  dispatch (`engine/javascript/dom_bridge_unload.blood`): the top-level
  `window`/`self` global and iframe/frame content windows expose
  `addEventListener`/`removeEventListener`/`dispatchEvent` backed by the
  existing listener storage; removing a connected iframe/frame subtree
  through the DOM bridge queues removal and synchronously dispatches an
  `unload` event at the frame's window; pre-insert and replaceChildren
  paths validate first, remove through the bridge, then revalidate and
  insert against the changed tree (`Document.check_pre_insert` and
  `Document.check_replace_all`). Targeted
  `Document-insertion-mutated-in-unload.https.html` passes 8/8 and
  `ParentNode-replaceChildren-mutated-in-unload.https.html` passes 1/1;
  full `dom/nodes` baseline 3098 PASS, 52 FAIL, 731 TIMEOUT (floor 3098);
  total tests 420. Limits: unload fires only on bridge removal paths (not
  iframe navigation/reload or `src` changes), Window inline `onunload`
  handlers are not implemented, Window dispatch calls listeners on the
  window target only, and `replaceChild`/`moveBefore` removal paths do
  not dispatch unload.
  M4d slice 65 adds insertion/removing-steps WPT fixes: the top-level
  `window.frames` is a frame collection object with `length` and indexed
  frame windows refreshed on frame connection/removal and innerHTML
  removal; `HTMLIFrameElement.allow` reflects its content attribute and
  synchronous unload dispatch now requires an `allow` token containing
  `unload`; `Document.scripts` is a live collection; `HTMLScriptElement.innerText`
  reads and writes script text; and settled-Promise `await` suspends and
  resumes at the microtask checkpoint (new `vm_await.blood`; `vm_async.blood`
  pads the stack to the saved frame base) so following MutationObserver
  callbacks keep spec order. Targeted `insertion-removing-steps-iframe.window.js`
  passes 4/4 and `insertion-removing-steps-script.window.js` passes 1/1;
  full `dom/nodes` baseline 3106 PASS, 45 FAIL, 730 TIMEOUT (floor 3106);
  total tests 424. Limits: frames created by innerHTML insertion are not
  added to `window.frames` (only removal refreshes the collection);
  `await` on non-Promise values still continues synchronously; `allow`
  token parsing is a simple ASCII token scan; `Node-appendChild-script-and-style.html`
  link tests remain blocked by the local harness lacking `EventWatcher`
  and `Node-append-meta-referrer-and-script-from-fragment.html` remains
  blocked by missing `fetch` (not counted as fixed).
  M4d slice 66 adds a non-arrow function `arguments` array-like binding
  (`dom_bridge_mutation_queue` callback test now passes) and makes generic
  `Array.prototype.slice`/`join` accept any array-like object; function
  frame creation moved out of oversized `vm.blood` into new
  `vm_function_frame.blood`. `MutationObserver-callback-arguments.html`
  passes 1/1; full `dom/nodes` baseline 3107 PASS, 44 FAIL, 730 TIMEOUT
  (floor 3107); total tests 426. Limits: `arguments` is a snapshot object
  (no sloppy-mode parameter aliasing, no `callee`, no iterable protocol);
  `MutationObserver-document.html` still fails 3 parser-timing tests because
  the engine does not execute inline scripts while the HTML parser builds
  the document and the local runner parses the full document before scripts.
  M4d slice 67 adds per-window `Text`/`Comment`/`DocumentFragment`
  constructors for child iframe and popup windows so they use the child
  document as owner document (`dom_bridge_realm.blood`, wired from
  `dom_make_window_obj`). `Comment-constructor.html` and
  `Text-constructor.html` pass 16/16 each,
  `DocumentFragment-constructor.html` passes 2/2; full `dom/nodes` baseline
  3109 PASS, 42 FAIL, 730 TIMEOUT (floor 3109); total tests 427. Limits:
  other constructors stay shared through the top-level global prototype and
  child windows do not create separate DOM prototypes.
  M4d slice 68 adds `HTMLDetailsElement` and reflected `open`, plus an
  asynchronous coalesced `toggle` event when a null-namespace `open` attribute
  is added or removed through bridge attribute methods; namespaced `open`
  attributes do not change `open` or queue `toggle`. `namespaced-attribute-
  mutations.html` passes 24/24; full `dom/nodes` baseline 3110 PASS, 41 FAIL,
  730 TIMEOUT (floor 3110); total tests 428. Limits: the toggle event is a
  plain `Event` (no `ToggleEvent` `oldState`/`newState`), parser-created
  `open` attributes do not queue a toggle event, and `summary` activation,
  `name` exclusivity, and layout/rendering of details content are not
  implemented.
  M4d slice 69 adds a minimal geometry bridge: `Element.getBoundingClientRect()`
  returns a `DOMRect` object (`x`, `y`, `width`, `height`, `top`, `right`,
  `bottom`, `left`) built by recomputing document styles and layout at a
  fixed viewport width of 800px; elements with no layout boxes (such as
  `display:none` subtrees or disconnected elements) return a zero rect.
  `child-style-preserve.html`, `moveBefore-into-display-none.html` and nine
  other moveBefore geometry assertions pass; full `dom/nodes` baseline 3121
  PASS, 23 FAIL, 737 TIMEOUT (floor 3121); total tests 429. Limits: no
  `DOMRectReadOnly`, `fromRect`, `toJSON` or `getClientRects`; layout keeps
  its documented normal-flow subset (no positioning/float/flex/grid,
  transforms or scrolling); style and layout are recomputed per call, and
  external stylesheets resolve only from local `data:` CSS. Seven CSS
  transition moveBefore tests now time out waiting for transition events
  because CSS transitions/animations are not implemented.
  M4d slice 70 adds `display: contents` support to layout: contents
  elements generate no box and their children are flattened into the
  parent's block/inline item stream in tree order (new `layout_items.blood`,
  with inline formatting split into `layout_inline.blood` and
  `layout_contents_tests.blood`); `layout.blood` drops under the 1000-line
  limit. `moveBefore-display-contents-detach.html` passes and the first test
  in `moveBefore-parent-slot-changed-detach.html` passes; full `dom/nodes`
  baseline 3123 PASS, 21 FAIL, 737 TIMEOUT (floor 3123); total tests 433.
  Limits: root `display: contents` still generates a root block box;
  shadow-tree slot rendering and `content-visibility` are still absent, so
  the second test in `moveBefore-parent-slot-changed-detach.html` stays
  failing; floats/positioning/flex/grid and incremental layout remain out of
  scope.
  M4d slice 71 adds `content-visibility: hidden` support to layout: hidden
  elements skip child box generation and get an automatic height of 0, while
  explicit heights stay in effect; `content-visibility: auto` is treated as
  visible because intersection observation is not implemented. The style
  property table moved to `style_props.blood` and gained `content-visibility`
  (68 supported longhands, initial `visible`).
  `moveBefore-display-lock-preserve.html` passes; full `dom/nodes` baseline
  3124 PASS, 20 FAIL, 737 TIMEOUT (floor 3124); total tests 437. Limits:
  `content-visibility: auto` does not lock off-screen content, size
  containment from content-visibility is not otherwise modeled, and shadow
  style lookup remains absent.
  M4d slice 72 adds minimal dialog modal and popover open state stored by
  node id in `Document` (`top_layer.blood`), so `moveBefore()` preserves it.
  `HTMLDialogElement.showModal()` sets `open`, marks the dialog modal and
  focuses an autofocus descendant; `show()`/`close()` clear the modal mark.
  `HTMLElement.showPopover()`/`hidePopover()`/`togglePopover(optional force)`
  update open state; `:modal` and `:popover-open` match that state
  (`pseudo_state.blood`). `modal-dialog.html` and `popover-preserve.html`
  pass; full `dom/nodes` baseline 3126 PASS, 18 FAIL, 737 TIMEOUT (floor
  3126); total tests 438. Limits: no top-layer ordering, backdrop, focus
  trapping, inert siblings or light-dismiss behavior; state is not copied by
  clone or cleared on tree removal; `showPopover()` does not validate the
  `popover` attribute.
  M4d slice 73 makes `compute_styles` walk shadow trees via
  `Document.shadow_including_preorder` and lets direct shadow children inherit
  from the shadow host. `moveBefore-parent-slot-changed-detach.html` passes
  3/3; full `dom/nodes` baseline 3127 PASS, 17 FAIL, 737 TIMEOUT (floor 3127);
  total tests 440. Limits: document author stylesheets still apply to shadow
  elements without shadow scoping, and `<style>` elements inside shadow roots
  are not collected yet.
  M4d slice 74 makes `getBoundingClientRect()` check whether a light DOM
  element's assigned slot has a `display: none` or `content-visibility:
  hidden` shadow-tree ancestor and return a zero rect in that case.
  `moveBefore-from-light-to-shadow.html` passes; full `dom/nodes` baseline
  3128 PASS, 16 FAIL, 737 TIMEOUT (floor 3128); total tests 441. Limits: only
  assigned-slot hiding is modeled; general shadow-tree box layout, slot
  geometry and absolute positioning are not implemented.
  M4d slice 75 adds pseudo-element matching (`pseudo_match.blood`) and
  computed pseudo-element styles (`style_pseudo.blood`) for
  `getComputedStyle(el, '::first-letter')` and the other supported pseudo
  names (`::first-line`, `::before`, `::after`). `moveBefore-first-letter-detach.html`
  passes 3/3; full `dom/nodes` baseline 3129 PASS, 15 FAIL, 737 TIMEOUT
  (floor 3129); total tests 444. Limits: only style values are resolved;
  there is no pseudo-element box layout, painting or animation, pseudo
  custom properties are not applied, and unsupported pseudo names fall
  back to the element style.
  M4d slice 76 adds minimal `@container` width matching. Rule collection
  moved from `style.blood` to `style_rules.blood` (shrinking `style.blood`
  to 1131 lines), `container-type` is now a supported property (69
  longhands, initial `normal`), and `style_container.blood` evaluates
  `width =/</<=/>/>= <px>` conditions against the nearest ancestor with a
  non-normal `container-type`, using its computed `width`. `moveBefore-size-query.html`
  passes; full `dom/nodes` baseline 3130 PASS, 14 FAIL, 737 TIMEOUT
  (floor 3130); total tests 446. Limits: only integer px width conditions;
  no layout-based container sizes, height/aspect-ratio/style()/scroll
  queries or named containers, and auto or non-px widths do not match.
  M4d slice 77 adds a minimal `Element.animate(keyframes, options)` and
  `Animation` object (`currentTime`, `playState`, `cancel()`; DOM_IDL gains
  `AnimationPlayState` and `Animation`, 115 interfaces).
  `moveBefore-style-roots.html` passes 4/4; full `dom/nodes` baseline 3131
  PASS, 13 FAIL, 737 TIMEOUT (floor 3131); total tests 447. Limits: no
  animation timeline, keyframe interpolation, style effect, events or
  `finished` promise; keyframes and duration are accepted but ignored, and
  CSS animations/transitions remain unimplemented.
  M4d slice 78 adds `inset` shorthand expansion (1-4 values) into
  top/right/bottom/left, collects `<style>`/`<link>` sheets inside shadow
  roots (still applied globally, not shadow-scoped), lays out shadow-root
  children for hosts, and places absolute elements with `inset: 0` filling
  the nearest positioned ancestor's padding box. `moveBefore-shadow-inside.html`
  passes; full `dom/nodes` baseline 3132 PASS, 12 FAIL, 737 TIMEOUT
  (floor 3132); total tests 450. Limits: only direct absolute children of
  positioned ancestors are placed, only `inset: 0` fill is modeled, no
  fixed positioning or stacking order; shadow slot hosts fall back to
  laying out light children directly without slot box geometry.
  M4d slice 79 adds local linked stylesheet loading: the `raiton js` CLI preloads
  `.css` files under the loaded HTML file's directory tree (depth 2, at most 64
  files) into a VM resource map; `<link rel=stylesheet>` resolves `data:` URLs
  or these local resources against the document base URL, stores a
  `CSSStyleSheet`-like object on `link.sheet` and dispatches a deferred `load`
  (or `error`) task event after connection; `HTMLLinkElement.href`/`rel` reflect
  attributes; `style.sheet` is recreated when the style text changes; a minimal
  `performance.getEntriesByName` records one entry per fetched stylesheet URL;
  the local WPT harness adds an upstream-compatible `EventWatcher`.
  `preserve-render-blocking-style.html`, `stylesheet-cascade-order.html`,
  `stylesheet-no-refetch.html` and `Node-appendChild-script-and-style.html`
  pass; full `dom/nodes` baseline 3138 PASS, 7 FAIL, 736 TIMEOUT (floor 3138);
  total tests 453. Limits: no network/document loading, no `Fetch` or CSS
  cascade order for HTTP link headers, only stylesheet `rel` links fire load
  events, moving a link before its load timer completes is not modeled, and
  `performance` exposes only `getEntriesByName` over stylesheet entries.
  M4d slice 80 adds a CSS animation subset: `engine/style/style_animation.blood`
  parses `@keyframes`, the `animation` shorthand and `animation-delay`, and
  linearly interpolates numeric and function-wrapped frame values; computed
  style gains `transform` (initial `none`), `animation` (initial `none`) and
  `animation-delay` (initial `0s`), for 72 supported longhands. At bridge setup,
  elements with an animation and matching keyframes schedule a deferred
  `animationstart` timer at `animation-delay`; the event is trusted, bubbles on
  the element wrapper and is also dispatched on the window target.
  `getComputedStyle` overrides `left` and `transform` from the animation at
  `vm.now_ms`. Bare `addEventListener`/`removeEventListener`/`dispatchEvent`
  calls with an undefined or null receiver bind to the global window target.
  `continue-css-animation-left.html` and
  `continue-css-animation-transform.html` pass; full `dom/nodes` baseline
  3140 PASS, 6 FAIL, 735 TIMEOUT (floor 3140); total tests 457. Limits: only
  `left`/`transform` are animated; timing functions other than linear are
  treated as linear; only one shorthand animation is parsed (no comma list);
  only `from`/`to`/`0%`/`100%` keyframes are used; no fill modes, animation
  pause/cancel/end/iteration events, or linkage to `Element.animate()`;
  animations are scheduled only from the document state at bridge setup.
  M4d slice 81 adds `Element.getAnimations()` (one `Animation` object when
  the element has a parsed CSS animation with matching keyframes; empty
  array otherwise) and `Animation.commitStyles()`, which writes the current
  animated `left`/`transform` values into the element's inline style; the
  `in` operator on a `CSSStyleDeclaration` now reports supported inline
  property names and computed-style keys (`dom_css_style_has`).
  `vm_has_property` moved from oversized `vm.blood` to `vm_has_property.blood`.
  `moveBefore/css-animation-commit-styles.html` passes; full `dom/nodes`
  baseline 3141 PASS, 5 FAIL, 735 TIMEOUT (floor 3141); total tests 459.
  Limits: `getAnimations()` creates a new wrapper per call (no identity
  caching or ordering across multiple animations), and `commitStyles()`
  only handles CSS animation objects and only the `left`/`transform`
  properties; Web Animations `Element.animate()` objects do not commit.
  M4d slice 82 adds a minimal `XMLHttpRequest`: `new XMLHttpRequest()`,
  `open(method, url)`, `send(body)`, own data properties `readyState`,
  `status`, `responseType`, `response` and `responseXML`, and the `onload`
  handler. URLs resolve against the document base URL and read the VM
  resource map; the `raiton js` CLI preloads `.xml` files (in addition to
  `.css`) under the HTML file directory and under the sibling `resources`
  directory, so relative `../resources/...` targets resolve. Completion is a
  deferred zero-delay task; `responseType = "document"` parses `.xml`
  targets as `application/xml` and other targets as HTML. Missing resources
  complete with status 0. `xhr_responseType_document.html` passes; full
  `dom/nodes` baseline 3142 PASS, 4 FAIL, 735 TIMEOUT (floor 3142); total
  tests 461. Limits: no network or `data:` URL requests, request headers,
  timeouts, abort, progress/`readystatechange` events or EventTarget listener
  dispatch (only the `onload` property is called); `send` is always
  asynchronous and ignores the request body.
  M4d slice 83 adds a CSS transition subset: `engine/style/style_transition.blood`
  parses the single-property `transition` shorthand (duration, delay,
  `steps(1, jump-both)` treated as 0.5 until the end) and
  `transition_interpolate`; `transition` is a supported property (73 total).
  `engine/javascript/dom_bridge_transition.blood` snapshots computed
  `left`/`transform` before and after style/class/id attribute changes and
  `moveBefore`, starts a virtual-clock transition when a value changes, fires
  a deferred trusted `transitionstart` event on the element and window, and
  feeds interpolated values to `getComputedStyle` (element and `::before`),
  layout/`getBoundingClientRect` (including `translateX` offset) and
  `getAnimations` (one `Animation` when a transition is active). The six
  moveBefore transition files (continue-left/transform, pseudo variants,
  trigger, cross-shadow) pass; full `dom/nodes` baseline 3148 PASS, 5 FAIL,
  728 TIMEOUT (floor 3148); total tests 465. Limits: only `left`/`transform`,
  single shorthand entry, no `transitionend`/`transitioncancel`, no timing
  functions other than linear and `steps(1, jump-both)`, no transition
  retargeting or reversal, no `TransitionEvent` properties, pseudo
  transitions only for `::before` when its computed values differ from the
  element's; moving to a disconnected document failed in slice 83 and is
  fixed by slice 84.
  M4d slice 84 adds the WPT harness `assert_between_inclusive` and
  `assert_between_exclusive` shims and iframe navigation for local file URLs
  and `javascript:` URLs. Local file sources resolve against the owner base
  URL, the child document content type comes from the URL extension
  (`.htm`/`.html`, `.txt`, `.css`, `.xml`, `.bmp`, `.gif`, `.jpg`/`.jpeg`,
  `.png`, `.svg`; other extensions use `text/html`), and `.htm`/`.html` text
  is preloaded and parsed into the child document. `javascript:` sources
  evaluate the expression in the child window and write the result string as
  a `text/html` document. The CLI preload now also reads `.htm`, `.html`,
  `.txt` and `.svg` files. `moveBefore/css-transition-to-disconnected-document.html`
  and ten `Document-contentType/contentType` tests (bmp, css, gif, html, jpg,
  png, txt, xml, javascripturi, mimeheader_02) pass; full `dom/nodes` baseline 3170 PASS,
  50 FAIL, 7 TIMEOUT (floor 3170); total tests 468. Limits: no network,
  HTTP headers, redirects, `data:` URL iframe navigation, charset sniffing or
  the local Python support endpoints (`contenttype_mimeheader_01` and `_03` fail with `text/html` instead of
  `text/xml`), no image document boxes, and child inline scripts in
  local HTML iframe loads do not run.
  M4d slice 85 adds iframe XML content types: `.xhtml`/`.xht` map to
  `application/xhtml+xml` (`.xml` = `application/xml`, `.svg` =
  `image/svg+xml`). Non-HTML iframe navigations mark the child document as an
  XML document (`Document.mark_xml_document`) and set the `XMLDocument`
  interface, so `document.createElement()` returns the XHTML namespace only
  for `text/html` and `application/xhtml+xml` documents and null otherwise.
  `Document-createElement-namespace.html` passes 51/51; full `dom/nodes`
  baseline 3200 PASS, 20 FAIL, 7 TIMEOUT (floor 3200); total tests 471.
  Limits: XML iframe documents still contain the empty HTML skeleton from
  frame creation (the source text is not parsed as XML), and existing iframe
  wrappers do not change `instanceof` after the interface update.
  M4d slice 86 adds iframe loading for absolute WPT paths and inline scripts
  in loaded iframe HTML. `dom_frame_find_resource` matches `/dom/nodes/...`
  and `/resources/...` sources to preloaded resources by URL suffix; the CLI
  preload now reads `.htm`/`.html`/`.xhtml` in test directories (count limit
  1024) and `resources` directories of up to four ancestor directories.
  Inline scripts parsed into a loaded iframe document run in tree order
  before the `load` event. `getElementsByClassName-31.htm` passes; full
  `dom/nodes` baseline 3201 PASS, 16 FAIL, 7 TIMEOUT (floor 3201); total
  tests 472. `Element-matches.html`, `Element-webkitMatchesSelector.html`
  and `ParentNode-querySelector-All.html` now load their iframe content and
  report ERROR (JavaScript execution failed / timer drain failed) instead of
  FAIL. Limits: external scripts inside iframe HTML are not loaded, inline
  iframe scripts run synchronously before `load`, and the full selector
  suite needs more JS/DOM support.
  M4d slice 87 adds a global `eval` subset (`engine/javascript/vm_eval.blood`).
  String expression sources evaluate to a value in the current environment;
  compiled chunks are cached on hidden global properties keyed by source.
  Non-string arguments return unchanged. Other sources run as a function
  body and return undefined; their declarations stay in the eval function
  (no direct-eval var environment). `dom_bridge`/`dom/nodes` baseline stays
  3201 PASS/16 FAIL/7 TIMEOUT (floor 3201); total tests 476. The root
  `JavaScript execution failed` files that use `eval` (`Node-contains.html`,
  `Node-compareDocumentPosition.html`, `Node-properties.html`) still report
  ERROR: long synchronous harness runs hit the 16 MiB default heap limit.
  M4d slice 88 fixes nested GC scopes in `vm.blood` with helpers in
  `runtime_gc_scope.blood` and moved root syncing in `vm_gc_roots.blood`.
  Nested callback execution keeps outer host and temporary roots, resyncs
  nested stack/frame roots every 16 instructions and drops finished
  temporary roots, so synchronous callback loops collect garbage. Inline
  test in `vm_gc_roots_tests.blood`. `Node-contains.html` passes (1482/1482);
  previously ERROR files that now run selectors report FAIL or TIMEOUT
  instead. `dom/nodes` baseline 5895 PASS, 2240 FAIL, 7 TIMEOUT (floor
  5895); file status PASS 328, FAIL 11, ERROR 29, TIMEOUT 10, NOTRUN 73;
  total tests 477. Limits: root resync window is 16 nested instructions;
  large selector/NodeList suites exceed 10 s timeout, and
  `Node-properties.html` still reports ERROR.
  M4d slice 89 adds `Node.compareDocumentPosition()`: same node returns 0;
  ancestor returns CONTAINS+PRECEDING (10); descendant returns
  CONTAINED_BY+FOLLOWING (20); same-tree order uses shadow-including
  preorder; different roots return DISCONNECTED+IMPLEMENTATION_SPECIFIC
  (35 or 37) with deterministic order by node id. The Node IDL gains the
  operation, and the local WPT harness gains `assert_in_array`.
  `Node-compareDocumentPosition.html` passes 1444/1444. `dom/nodes` baseline
  7339 PASS, 796 FAIL, 7 TIMEOUT (floor 7339); file status PASS 329,
  FAIL 10, ERROR 29, TIMEOUT 10, NOTRUN 73; total tests 478. Limits: Attr
  node position handling and shadow-tree ordering are not separately
  handled beyond the generic tree walk.
  M4d slice 90 fixes selector suite blockers: iframe documents return the
  child window from `defaultView` (other browsing documents keep null when
  no window exists); the local WPT harness adds `assert_idl_attribute` and
  the legacy `assert_throws_dom` constructor argument; selector parsing
  rejects unknown pseudo-elements and undeclared namespace prefixes outside
  forgiving `:is`/`:where`/`:has`; `|type` and `|*` match no-namespace
  elements; `:link`/`:any-link` match only `a`/`area`; `:target` matches a
  connected element whose id equals the document URL fragment; iframe local
  URLs keep their fragment. `Element-matches` and
  `Element-webkitMatchesSelector` pass 669/669, `ParentNode-querySelector-All`
  passes 1975/1975, `Element-classlist` and two
  `NodeList-static-length-getter-tampered` files pass, and
  `ParentNode-querySelector-namespace-tagname-attribute` stays PASS.
  `dom/nodes` baseline at `--timeout 30` is 10880 PASS, 652 FAIL, 7 TIMEOUT
  (floor 10880); file status PASS 335, FAIL 8, ERROR 29, TIMEOUT 6,
  NOTRUN 73; total tests 479. Limits: full selector-heavy files take about
  20s (timeout raised from 10s to 30s); two NodeList tampered files still
  exceed 30s; selector parser files split into `selector_anb.blood` and
  `selectors_tests.blood` to keep `selectors.blood` under 1000 lines.
  M4d slice 91 adds global/window `Location` (`href`, `origin`, URL parts,
  `toString`) and `Window.origin`, synchronous `Window.postMessage` with
  `MessageEvent` and `onmessage`, iframe `name` reflection plus child window
  `parent`/`name`/`location`/`origin` and child `load` dispatch, `data:` URL
  iframe loading (HTML parsed and scripts run), local `contenttype_setter.py`
  MIME synthesis and `redirect.py` URL synthesis, and deferred iframe `load`
  when no listener or handler exists at append time. `Document-URL`,
  `contenttype_mimeheader_01/02/03` and `contenttype_datauri_02` pass,
  `Node-properties` passes 723/726; `dom/nodes` baseline at `--timeout 30`
  is 11608 PASS, 648 FAIL, 10 TIMEOUT (floor 11608); file status PASS 340,
  FAIL 6, ERROR 27, TIMEOUT 5, NOTRUN 73; total tests 480. Limits:
  `Node-properties` still fails `String(location)` (VM object conversion
  does not call `toString`) and one `nextSibling` wrapper identity check;
  `MutationObserver-document` cannot observe parser insertions because the
  harness parses HTML before scripts run; cross-origin `moveBefore` iframe
  tests need external resource loading from `.window.js` files; image-load
  and Navigation API `moveBefore` files time out or fail; two NodeList
  tampered files exceed 30s; charset decoding files (636 assertions) remain
  for slice 92; `fetch` is missing.
  M4d slice 92 adds the WHATWG encoding label table in
  `engine/dom/encoding_labels.blood` (ASCII whitespace trim, lowercase, 218
  labels mapped to 37 canonical names) and iframe document charset storage in
  `engine/javascript/dom_bridge_charset.blood`; `Document.characterSet`,
  `charset` and `inputEncoding` normalize `encoding.py?label=...` iframe
  loads. Both `Document-characterSet-normalization-1/2.html` files pass
  (315/315 and 339/339); `dom/nodes` baseline at `--timeout 30` is 12244
  PASS, 12 FAIL, 10 TIMEOUT (floor 12244); file status PASS 342, FAIL 4,
  ERROR 27, TIMEOUT 5, NOTRUN 73; total tests 482. Limits: actual byte
  decoding for non-UTF-8 encodings is not implemented; charset sniffing is
  limited to the local `encoding.py?label=` source case, not HTTP headers,
  `<meta charset>` or BOM detection.
- **WPT `webidl/` + `idlharness` suites are NOTRUN.** Local parser and
  binding tests use representative DOM-like fragments, not the full WPT
  IDL corpus. The local WPT runner subset executes a local IDL fixture
  (7 interface exposure/prototype/member checks) but not upstream WPT
  files. Do not count fixtures as upstream WPT passing.
- **WPT testharness/idlharness runner is a local subset (M4d slices 6/9).**
  `tools/wpt/run_testharness.py` runs WPT-style HTML files and upstream
  `.window.js`/`.any.js` testharness items through `raiton js` with
  `tools/wpt/harness/{testharness,idlharness}.js` (local shims, not the
  official upstream `testharness.js` file). Supported: inline/external
  local scripts, local `/resources/testharness.js`/`idlharness.js`
  mapping, sync `test`, `async_test` (`step_func`/`step_func_done` with
  forwarded arguments and optional `this_obj`, `step`, `step_timeout`,
  `done`, `add_cleanup`), `promise_test`, `setup(fn)`/`setup(props)`,
  `promise_setup`, common `assert_*`/`assert` helpers, JSON reports and
  PASS/FAIL/TIMEOUT/NOTRUN/ERROR classification. `.window.js`/`.any.js`
  wrapping reads `// META: global=`/`script=`; window tests run with a
  blank document; worker-only globals and `variant=` are NOTRUN. Limits:
  the shim avoids JS `arguments` (not implemented by the VM) by using
  rest parameters; the runner passes `--drain-timers`, so pending virtual
  timers advance at the end of the script (tests that wait on events,
  iframes or network resources still stay pending -> TIMEOUT);
  `promise_test` callbacks run one at a time and tests start after a
  microtask; `async_test(description)` without a callback is
  accepted (iframe-driven tests stay pending) and `assert_throws_dom`
  normalizes legacy DOMException names such as `HIERARCHY_REQUEST_ERR`; `idlharness` checks interface exposure, parent
  prototype chain, constants, attributes and operations only (no IDL
  type/attributes/mixins/partial/union checks); module scripts, iframes,
  external network scripts, server/HTTPS execution and screenshots are
  outside the subset (classified NOTRUN/ERROR). Upstream `dom/collections`
  results are recorded in `tools/wpt/testharness-upstream-baseline.json`
  (55 PASS, 0 FAIL, 1 ERROR, 1 NOTRUN, floor 55; slice 10 raised 12 to
  18 with live `getElementsByClassName` and empty-string `namedItem`,
  slice 11 raised it to 21 with implied `html`/`head`/`body`, slice 12
  raised it to 23 with namespace collections, slice 13 raised it to 47
  with legacy platform object own properties, strict property writes and
  collection iteration, slice 14 raised it to 55 with
  `DOMStringMap`/`NamedNodeMap` own property names)
  with the CI job `wpt-testharness`; other upstream browser suites remain
  NOTRUN. Local
  fixtures under `tools/wpt/fixtures/` (15 tests) are runner self-tests,
  not upstream WPT conformance.
- **Limits:** source 1 MiB default (`parse_limited` is caller-bounded),
  131072 tokens, 4096 definitions/members/enum values, 1024 arguments,
  256 extended attributes, type depth 32, default bracket depth 16;
  overflow returns `WebIdlError.Limit { kind, limit }`.

## JavaScript (`engine/javascript`)

- **M4a is complete; M4b slices 1–12 (Runtime/GC, bytecode/compiler/stack
  VM, exceptions and lexical scoping, built-in prototypes and core
  methods, RegExp, automatic GC, boxed primitives/Function constructor/bind, remaining core methods, Math/JSON, property descriptors/freeze/seal, Array sort, iterators/Map/Set, language completion, sparse holes/Date, WeakMap/WeakSet/Promise.any/allSettled/AggregateError/Math helpers/Date setters) are landed** (`lexer.blood`, `parser.blood`, `ast.blood`,
  `value.blood`, `runtime.blood`, `bytecode.blood`, `vm.blood`,
  `error.blood`). Source can be evaluated through `evaluate`/`Vm`,
  including `try`/`catch`/`finally`/`throw`, block scopes, and core
  built-in constructors/methods and core RegExp support, but most of
  the standard library, advanced RegExp features, unhandled rejection
  events and upstream WPT suites are still missing. M4d slices 2–8 add a
  DOM↔JS host bridge consuming the WebIDL binding table, a
  MutationObserver binding with spec-ordered microtask delivery, and
  selector queries; nothing is wired into the browser pipeline yet. Module status is
  IN PROGRESS (M4b/M4d remainder).
- Bytecode compiler subset gaps (`bytecode.blood`):
  - Compiled subset is literals (number/string/boolean/null/regexp),
    templates, arrays/objects (data/shorthand/computed/method/spread),
    identifiers/globals, `this`, `var`/`let`/`const` including
    destructuring declarations, unary/binary/conditional/sequence/
    assignment/compound/logical-identifier assignment/update
    expressions, destructuring assignment, `if`/`else`, `while`/
    `do-while`/`for`/`for-in`/`for-of`, `switch`, labeled statements and
    labeled `break`/`continue`, functions/arrows with destructuring/
    default/rest parameters, calls/methods/`new` with spread, `return`,
    `delete`, optional chaining, `try`/`catch`/`finally`/`throw`,
    `debugger`.
  - Rejected with `JsError.Unsupported { feature }` (no source offset
    yet): logical assignment to a property (`obj.x &&= 1`), compound
    destructuring assignment, optional chaining in `delete`/update
    targets, update/assignment to an invalid target, unknown break/
    continue labels, `break`/`continue` outside a loop, and class
    bodies/private names (parser may also reject).
  - `try`/`catch`/`finally`/`throw` now compile. `finally` is lowered by
    duplicating the finalizer code on normal completion, exception
    rethrow, and each abrupt exit (`return`/`break`/`continue`) that
    crosses it; nested finalizers are emitted inner-to-outer. This keeps
    the compiler simple but increases bytecode size on try-heavy code,
    so `max_bytecode_bytes` may reject scripts that a single-copy
    encoding would accept. The temporary hidden binding used by the
    exception-path finalizer has an internal name (`__raiton_fin_N`).
  - Template literals with an invalid escape (`cooked == None`) are now
    rejected by the parser with `SyntaxError { offset }` at the token
    start, matching ES2018+ template semantics; the lexer still exposes
    `cooked == None` on the token. Tagged templates remain unparsed.
  - Bytecode size is a deterministic estimate (16-byte base per
    instruction plus string/constant bytes; 24-byte base for string-
    operand instructions, constants have 8/16-byte bases plus string
    bytes), not the VM's packed encoding. `max_source_bytes` uses the
    parser's source byte count; both limits are enforced before each
    instruction/constant is appended.
  - Compilation clones portions of the AST (`Script.body()` is a clone;
    vec/member traversals clone fields/expressions), so compile cost and
    memory are higher than a move-based lowering. No optimization yet.
  - Evaluation is provided by `vm.blood` (slice 2 step 2). Compiler
    still emits name-based `GetName`/`SetName`/`DeclareName`/
    `DeclareFunction` operations, so the VM does dynamic environment
    lookup; there are no resolved slots, inline caches, or bytecode
    error offsets. RegExp pattern syntax is validated at runtime by
    `regex_compile` (not by the parser), so an invalid regex literal
    fails when evaluated rather than at parse time.
- Stack VM and evaluation gaps (`vm.blood`, `runtime.blood`):
  - Exceptions are partial: `try`/`catch`/`finally` and explicit
    `throw <value>` work (including throws across calls, rethrow after
    `finally`, and return/break/continue through finalizers). Uncaught
    throws fail with `JsError.Thrown { value }`. Runtime failures
    `TypeError`, `ReferenceError`, and `RangeError` are converted to JS
    `Error` objects and are catchable by `try`/`catch`; when uncaught
    they still return the original `JsError` variant. `ResourceLimit`,
    `Unsupported`, `InvalidHandle`, `SyntaxError`, and `HostError` are
    not catchable by JS. A `SyntaxError` constructor exists for regex
    pattern/flag errors; caught runtime errors have empty `message`
    text.
  - Built-ins are partial (M4b slices 4, 5, 7, 8, and 9). Each `Vm` builds
    fresh `Object`/`Function`/`Array`/`String`/`Number`/`Boolean`/
    `Error`/`TypeError`/`ReferenceError`/`RangeError`/`SyntaxError`/
    `RegExp`/`Map`/`Set` constructors and their `.prototype` objects, plus
    `Math`, `JSON`, and a minimal `Symbol` namespace object. Boxed `String`/`Number`/`Boolean` objects,
    `Function(...)`/`new Function(...)`, `Function.prototype.bind`,
    property descriptors/accessors, `Object.freeze`/`seal`/
    `preventExtensions`/`isFrozen`/`isSealed`/`isExtensible`,
    `Array.prototype.sort`, iterators/`for...of`, `Map`, `Set`, the Array
    iterator helpers, and the methods listed in `CONTRACT.md` slices 7–9
    are supported (plus partial UTC `Date`, partial `Promise` with
    microtasks/timers, `WeakMap`/`WeakSet` with ephemeron weak-key GC,
    `Promise.any`/`allSettled`/`AggregateError`, Math helpers, and Date
    setters below). Missing: standard-library objects
    `BigInt`, `Proxy`, `Reflect`, typed arrays,
    and generators; `Symbol` is not a first-class primitive type (only
    `Symbol.iterator` as the marker string `"@@iterator"`); Map/Set/
    string iterators snapshot their contents on creation while Array
    iterators stay live; Map/Set lack group
    helpers; `String.prototype` Unicode/locale features
    (`normalize`, `localeCompare`) and replacement functions; Number
    radix other than 10, `toPrecision`, `toExponential`,
    `toLocaleString`; bound function `name`/`length` and
    `Function.prototype.toString`. Object-literal `get`/`set` syntax is not
    parsed (use `Object.defineProperty`); defining descriptors on array
    indices/length fails `Unsupported`; failed non-strict property writes
    to frozen/non-writable properties are ignored; strict property
    assignment/member delete throw TypeError only with `"use strict"`;
    `Math.random`
    is a deterministic per-`Vm` LCG, not an OS/cryptographic source;
    `JSON.parse` has no reviver and caps nesting at 256; `JSON.stringify`
    has no context argument and keeps non-ASCII bytes unchanged.
    `Date` is a partial UTC-only implementation: constructor (no args,
    milliseconds, ISO string, components), `Date.now`/`parse`/`UTC`,
    `getTime`/`valueOf`, UTC and local getters (same values; fixed UTC
    offset), `getTimezoneOffset` (always 0), `toISOString`/`toJSON`/
    `toString`/`toDateString`/`toTimeString`/`toUTCString`, and all
    `set*`/`setUTC*` setters (local setters behave as UTC; time fields
    normalize with overflow; setters on an invalid Date return NaN and
    keep it invalid except `setTime` and `setFullYear`, which restart
    from +0 per spec). Missing: locale/format methods, timezone parsing
    and non-ISO date formats; `Date.now()` and no-argument `new Date()`
    use a fixed deterministic timestamp (`1700000000000`,
    2023-11-14T22:13:20Z), not the host clock. `WeakMap`/`WeakSet` keys
    must be objects (functions included; there are no symbol primitives),
    expose only `get`/`set`/`has`/`delete` and `add`/`has`/`delete`
    (no `size` or iteration per spec); weak keys/values are traced with
    ephemeron marking and dead entries are dropped during GC sweep.
  - String operations are UTF-8 byte based (`length`, `slice`, `charAt`,
    `indexOf`, `split` indices count bytes, not UTF-16 code units);
    `toUpperCase`/`toLowerCase` change ASCII letters only. Arrays have
    explicit `undefined` slots instead of holes, so `map`/`filter`/
    `reduce` visit every index. `Object.keys`/`values`/`entries`/`assign`
    include array indices plus own *enumerable* named properties;
    named properties track writable/enumerable/configurable and accessor
    descriptors; property order is insertion order. Array indices and
    `length` use implicit descriptor flags (indices writable/enumerable/
    configurable, `length` non-enumerable/non-configurable). `Function.prototype` is an
    ordinary prototype object, not a callable function. `String`/
    `Number`/`Boolean` called without `new` perform JS-like conversion;
    with `new` they create boxed objects whose internal value is traced
    by GC. Boxed string `length` and indexed char reads use UTF-8 byte
    positions; primitive property writes are unsupported. Bound
    functions store traced target/this/args and work with calls,
    `call`/`apply`, `new`, and `instanceof`.
  - Scoping is a subset of ECMAScript lexical scope. Blocks, try
    bodies, catch bindings, and `for` headers now get runtime block
    environments; `let`/`const` bind in the current environment and
    shadow outer names; catch parameters are scoped; `var` and function
    declarations hoist to the function/script environment (var
    declarations are created as `undefined` and initialized in place).
    Still missing: TDZ checks, redeclaration/early errors, distinct
    per-iteration bindings for `for (let ...)` (closures created in a
    loop share the loop environment), and block-level function semantics
    (block function declarations hoist to the function/script
    environment). Every block allocates an environment object at
    runtime, even when it has no lexical declarations, so tight loops
    pay allocation cost (measured in `bench_eval_js`). Unqualified
    assignment to an undeclared name creates a global property
    (sloppy-mode behavior).
  - `this` is simplified: plain calls pass `undefined` as `this` (sloppy
    mode would use the global object); strict mode is partial: a leading
    `"use strict"` directive in a script/function/arrow block enables
    strict TypeError on failed property assignment and member delete
    (`SetPropertyStrict`/`DeletePropertyStrict`), but other strict rules
    (early errors, undeclared-name assignment, `this` coercion, assign to
    frozen objects in strict mode, delete of unqualified names) are not
    implemented. `arguments`, `new.target`, `super`, and function
    `name`/`length` properties are not provided. Arrow functions capture
    the creating `this`.
  - Operators/coercions are a core subset: `+` concatenates when either
    operand is a string, otherwise both convert to number; objects and
    functions convert to `NaN` numerically (no user `valueOf`/`toString`
    calls) and to fixed placeholder strings in string contexts. Loose
    equality is approximate (no object-to-primitive conversion). String
    to number accepts trimmed decimal/scientific text (no hex/octal/
    binary string forms). Bitwise operations use 32-bit conversion on
    finite numbers; huge/Infinity values map to 0. Number to string uses
    fixed/scientific formats (10 decimals trimmed, 6 for scientific),
    not exact ECMA-262 `Number::toString`.
  - Arrays support indexed elements, `length` reads, and core
    `Array.prototype` methods; `length` assignment returns `Unsupported
    { feature: "array length assignment" }`; holes are explicit
    `Undefined` slots; numeric keys outside the array-index range become
    named properties.
  - RegExp support is a documented subset (`regexp.blood`): literals,
    `.` (not newline), `^`/`$` (`m`), classes/ranges, standard digit/
    word/space/boundary escapes, control/hex/unicode escapes, capturing
    and non-capturing `(?:...)` groups, alternation, and greedy/lazy
    quantifiers; flags `g`, `i`, `m`; `RegExp` constructor and literals,
    `test`/`exec`/`toString`, string `match`/`search`/`replace`/`split`
    with RegExp. Missing: backreferences, lookaround, named groups,
    `s/u/y/d/v` flags, control/name/property escapes, negated class
    escapes inside `[...]`, function replacers and dollar-backtick/
    dollar-quote patterns. Matching is byte based (indices are UTF-8
    byte offsets, not UTF-16 code units); each operation recompiles the
    pattern; quantifiers over 1000 are rejected; matching stops with
    `ResourceLimit { kind: "regexp" }` after 100000 steps; `split` omits
    captures; `exec` result arrays omit `groups`; RegExp own properties
    are enumerable. The `delete` operator is rejected by the compiler as
    `Unsupported { feature: "delete operator" }`.
  - Automatic GC (slice 6) runs only when heap reservation exceeds the
    limit, and is non-moving/stop-the-world (no incremental or
    generational policy). VM roots are synced before each top-level
    instruction; values allocated during an instruction are temporary
    roots, so collection is safe inside allocations but not incremental.
    Direct `Runtime` callers must keep retained values on `push_root`
    across allocations. Job-queue roots arrive with M4c.
- Runtime/GC slice 1/2/6 gaps (`runtime.blood`):
  - Automatic collection reclaims unrooted garbage and retries; a
    breached heap limit still returns `ResourceLimit { kind: "heap" }`
    when the rooted live set does not fit. Heap accounting uses
    conservative byte estimates, and roots are explicit plus VM host/temp
    root sets; job queues and live DOM bindings roots arrive with M4c/M4d.
  - Heap accounting uses conservative byte estimates, not exact
    allocator bytes. `Vm.with_config` uses `max_stack_depth`; `evaluate_with_config`
    uses `max_bytecode_bytes` and `max_source_bytes`. `compile_script`
    alone still uses the default constants rather than a runtime config.
  - Objects have a string-keyed ordered property map and a prototype
    link only. There are no property descriptors (writable/enumerable/
    configurable), getters/setters, symbols, integer/array-index
    property unification, `defineProperty`/`getOwnPropertyDescriptor`,
    or enumeration APIs. `delete_property` removes an own property.
  - Arrays store elements in a separate `Vec<Value>` with
    `array_get`/`array_set`/`array_length`/`array_pop`; there is no
    `"length"` property, no sparse-element representation (growth fills
    explicit `Undefined` slots), and numeric keys are not visible
    through `get_property` (the VM handles them at the property layer).
  - Function records now store code index, `has_code`, closure
    environment, captured `this`, properties, and a prototype link; the
    VM creates a `.prototype` object for normal functions (not arrows)
    and sets function objects' prototype to `Function.prototype`. Native
    built-ins use a code sentinel (`code >= 10^12`). Still missing:
    `name`/`length` own properties set by the engine, `arguments`,
    `caller`, `bind`, dynamic `Function` construction, and
    constructability checks beyond arrow rejection.
  - Strings are interned per `Runtime`; `string_value` copies text out.
    String operations are limited to the listed `String.prototype`
    methods and byte-based length/property lookup.
  - The M4a `ValueStore` (`value.blood`) is a standalone pre-GC table
    implementation and is not used by `Runtime`; handles from one store
    are not valid in another.
  - Slice 10/11 language limits: `for...of` and destructuring array
    patterns call iterator `return()` on abrupt exit/throw, including an
    exception raised while binding a destructuring array pattern mid-way
    (throwing default/iterator error); classic `for (let ...)` bindings,
    including destructuring patterns, are per-iteration; `delete a[i]`
    marks a sparse array hole that `in`, `hasOwn`, `Object.keys`,
    `Object.getOwnPropertyNames` and `for-in` skip; other array methods
    still treat holes as `undefined` and shift/splice do not preserve
    hole positions; `delete name` does not distinguish an implicit global
    from a declared binding; optional chaining in `delete`/update targets
    and optional-chain assignment are rejected; `continue label` only
    targets loops; duplicate labels are not rejected; rest-parameter
    metadata (`Function.prototype.toString`, function `length`) and
    pattern-parameter metadata are not reconstructed; `for-in` enumerates
    own enumerable keys and the prototype chain for objects/arrays/strings
    (no proxy traps); built-in prototype methods are non-enumerable.
  - M4c event loop/Promise limits:     subclassing/species, `async`/`await`, and generators are
    not supported; unhandled rejections are not tracked and no host
    `unhandledrejection` event fires; uncaught errors in `queueMicrotask`
    or timer callbacks propagate to the host and stop the checkpoint/
    timer advance (no `window.onerror`-style reporting); timer delays use
    the injected virtual clock (`Vm.advance_time`, starting at 0), not the
    OS clock, and `setTimeout`/`setInterval` do not apply browser nesting
    clamps; timers run in (deadline, id) order; all timers due at an
    advance run before the call returns, each followed by a microtask
    drain. Microtask checkpoints are explicit (`Vm.run_microtask_checkpoint`
    and end of `Vm.run`); no checkpoint runs automatically inside every
    host call. Since M4d slice 3 the checkpoint also delivers pending DOM
    MutationObserver records to JS callbacks in spec microtask order
    (slice 8): observer notifications interleave with Promise/
    `queueMicrotask` jobs in queue order, and callback mutations queue a
    later notification microtask. Observer callback exceptions propagate
    and stop the checkpoint.
    Queue limits: 65536 total
    jobs (`ResourceLimit { kind: "job queue" }`), 100000 microtasks per
    checkpoint, 100000 timer callbacks per advance.
  - Test262 language suites remain NOTRUN (no runner; VM/built-in
    subset incomplete).
- Value model gaps (`value.blood`):
  - Object and function tables hold empty generation-checked slots
    only: no properties, prototypes, callable/bytecode payloads, or
    closures yet (M4b).
  - No GC: string entries are interned and kept alive by a manual
    reference count; object/function slots live until `release` is
    called. Cycles, reachability, and automatic collection arrive in
    M4b.
  - No equality/coercion/operator operations on `Value` yet; only
    `type_name`, handle validation, string resolution, and release.
  - Limits are table-entry counts and string byte length
    (`string_length`, `strings`, `objects`, `functions`); the broader
    heap/bytecode/stack limits are M4b.
- Parser subset gaps (ECMA-262 grammar not yet parsed):
  - Destructuring binding/assignment patterns (array/object, nested,
    defaults, rest), default/rest parameters, and spread in calls/arrays/
    objects are parsed; object-literal shorthand defaults are accepted
    only in arrow parameter cover grammar. No `with` or `for await`.
  - No classes, generators, `async`/`await` functions or expressions,
    `yield`, modules (`import`/`export`), `with`, `super`, `new.target`,
    tagged templates, getters/setters, or `for await`.
  - Strict mode is partial (slice 13): the `"use strict"` directive
    prologue is detected for scripts/functions/arrows and enables strict
    TypeError for failed property assignment and member delete only.
    Strict-mode early errors are not enforced, and strict reserved words
    are not rejected as binding names except `let` in
    declarations/parameters.
  - Object/array/function/statement contexts: trailing commas in
    parameters/arguments/arrays/objects are accepted; holes in array
    literals are represented.
  - Early errors not enforced: top-level `return` (the VM returns the
    value); `break`/`continue` outside loops/switch (the compiler rejects
    them as `Unsupported`); unknown/duplicate labels; catch parameter
    redeclaration, `let`/`const` duplicate declarations, and TDZ use; mixing
    `??` with `&&`/`||` without parentheses; an unparenthesised unary
    expression as the left operand of `**`; duplicate object literal
    keys; duplicate `case` values; `delete` of an unqualified
    identifier; assignment to non-simple targets is rejected, and
    compound assignment to destructuring patterns is unsupported.
  - RegExp flags are validated (allowed set, duplicates, `u`+`v`);
    RegExp pattern syntax is validated at runtime by `regex_compile`,
    not by the parser.
  - Regex-vs-division is resolved by parser context (not by a general
    token-grammar re-scan); lookahead after an identifier/`)` assumes
    `/` is division, matching the ECMAScript grammar.
  - Parser recursion depth is bounded by `DEFAULT_MAX_DEPTH = 256`
    (`ResourceLimit { kind: "stack" }`); source size is bounded by the
    lexer limit.
  - `Script.body()` clones the AST (`Vec<Stmt>`); there is no view or
    move-out API yet.
- Lexical grammar subset gaps:
  - Unicode `ID_Start`/`ID_Continue` tables are not implemented: ASCII
    letters, `$`, `_` and any code point ≥ U+0080 are accepted as
    identifier start/continue; Unicode escapes are decoded.
  - BigInt literals (`1n`) are rejected with `SyntaxError`.
  - Legacy leading-zero numeric literals (`0777`) lex as decimal, not
    octal; sloppy octal string escapes are accepted and decoded.
  - Lone surrogates in strings/escapes use U+E100..U+E8FF sentinel
    scalars (strings are stored as UTF-8; slice 63), so real private-use
    characters in that range collide with lone surrogates.
  - Regex literals are scanned only when the parser passes
    `allow_regex`; pattern and flag validity are not checked yet.
  - `#` private names are rejected (`SyntaxError`); `#!` hashbang is
    accepted only at source start.
  - Keywords are emitted as `Identifier(str)` plus `is_keyword` /
    `is_strict_reserved` / `is_contextual_word` helpers; the parser
    decides their role.
- Test262 files under `test/language/` (lexical and parser suites) are
  identified in `engine/javascript/CONTRACT.md` but NOTRUN (no JS test
  runner).

## DOM (`engine/dom`)

- Tree builder is a stack-based subset: no adoption-agency algorithm,
  no active formatting elements reconstruction, no foster parenting,
  no `<template>` contents, no form-element pointer semantics.
  Misnested formatting elements are closed by popping to the matching
  end tag (diverges from spec for `<b><p></b></p>`-style cases).
- The tree builder (now `builder.blood`) inserts implied `html`/`head`/
  `body` elements: fragments get html > head + body, top-level head-only
  elements (base, link, meta, title, style, script, ...) go to head, and
  other top-level nodes go to body; explicit `<html>` without head/body
  gets the missing element(s). `innerHTML` uses `parse_fragment` (no
  implied wrappers). Elements carry an interned namespace id
  (`HTML_NAMESPACE` by default; `createElementNS` stores the given
  string, empty means null namespace); `namespace_uri` and `local_name`
  are host helpers consumed by the bridge. Namespace validation is a
  subset: no qualified-name/prefix validation, no `prefix` attribute,
  no general `xmlns` handling. HTML parsing switches namespaces for
  foreign (`svg`/`math`) content (slice 28), including SVG/MathML
  adjustments, integration points, breakout tags, and foreign attribute
  namespaces; fragment parsing uses the target element context (slice 29)
  but does not copy context attributes and rawtext contexts treat all
  input as text.
- Events are implemented at engine level (capture/target/bubble
  dispatch in `engine/dom/events.blood`); M4d slice 2 adds a JavaScript
  `EventTarget`/`Event` binding in `engine/javascript/dom_bridge.blood`
  (browser-side propagation walks the DOM host interface; engine-level
  `Document` listeners and JS listeners are separate). There are no
  passive listeners, no shadow-tree retargeting, and no
  trusted/input-generated events (no platform input yet).
  MutationObserver is implemented in `engine/dom/mutations.blood`
  (explicit `deliver_mutations`/`take_pending_observer` delivery; the JS
  `MutationObserver` binding in `dom_bridge_mutations.blood` queues and
  consumes pending records at VM microtask checkpoints in
  `dom_bridge_mutation_queue.blood`). `observe()` adds the observer to
  the pending set and `has_pending_observers` exposes pending state to
  the bridge. Delivery ordering and snapshot-list limits are documented
  under the WebIDL/JavaScript sections.
- **Range is a value object, not a live range.** Implemented
  (`range.blood`): setStart/setEnd, setStartBefore/After,
  setEndBefore/After, selectNode, selectNodeContents, collapse,
  cloneRange, detach (no-op), comparePoint, compareBoundaryPoints (all
  four constants), commonAncestorContainer, isPointInRange,
  intersectsNode, stringifier `text` (UTF-16 code unit offsets),
  deleteContents, extractContents, cloneContents, insertNode,
  surroundContents. Gaps:
  - live-range adjustment on DOM tree mutations/insertions is NOT
    done: ranges are not registered with the Document, so tree edits
    can leave a Range's boundary points out of date (insertNode still
    updates a collapsed range's end as §5.6 requires).
  - extractContents/cloneContents return a DocumentFragment node in
    the same Document arena; cloning a Document node is rejected.
  - `Document.insert_before` is a pre-insert subset (container
    parents, no cycles, Document element/doctype/text limits, fragment
    expansion); other `Document`/`DocumentType`/`DocumentFragment`
    constraint combinations are not enforced.
  - `Document.append_child` keeps its permissive child-kind contract
    but rejects cycles (self/ancestor insertion fails
    `HierarchyRequest`). Use `insert_before` when child-kind and
    Document limits must be validated.
  - WPT `dom/ranges/` is browser testharness.js and is NOTRUN until
    the M4 JS runtime.
- **NodeList is a snapshot, not live.** `Document.child_nodes` returns
  a value snapshot of child ids; per spec `Node.childNodes` is live
  (documented deviation). `querySelectorAll` lists are static per spec
  and match this model; the JS bridge resolves `querySelector`/
  `querySelectorAll` through `raiton.selectors` scoped queries and maps
  invalid selector syntax to DOMException `SyntaxError`.
- Serializer escapes attributes with `&`/`"` only (no U+00A0 special
  case) and writes raw text for script/style/xmp/iframe/noembed/
  noframes/plaintext children per HTML fragment serialization.
- `textContent` follows the DOM spec (Text descendants only; comments
  excluded).

## Memory (`engine/memory`)

- Only the region (arena) allocator exists. Slab/pool/scratch/frame
  allocators (§5.2) need benchmarks and lifetime analysis first.
- Arena copy-out copies; there is no zero-copy view API yet (ranges
  are values, bytes/text clone out).

## Toolchain / process

- `blood-lint.json` allows `unwired_export`: engine library APIs are
  not yet consumed by the binary entry point. Revisit as modules wire
  into the pipeline; other lints must stay clean.
- WPT runner phase 1 covers URL data tests (generated Blood
  tests) and reftests via strict SVG-equality (see `tools/wpt/`).
  Not implemented: testharness.js/idlharness.js execution (needs
  the M4 JS runtime), HTTPS serving, trickle pipes, print-reftests,
  and pixel comparison (no rasterizer yet). The SVG oracle is
  stricter than visual equality — text fragmentation/whitespace
  differences count as FAIL even when pixels would match.
- JavaScript has lexer/parser/AST/value model, runtime/GC slice 1, and
  M4b slices 2–8 (bytecode, compiler, stack VM/evaluation, exceptions,
  lexical scopes/hoisting, core built-in prototypes/methods and Error
  objects, subset RegExp, automatic GC with VM roots, boxed primitives,
  Function constructor/bind, remaining core methods, Math/JSON,
  WeakMap/WeakSet, Promise.any/allSettled, Math helpers, Date setters,
  property descriptors/freeze/seal, Array sort), but most of the
  standard library, advanced
  RegExp features and upstream WPT suites are still missing (the event
  loop/Promises and M4d slices 2–8 DOM bridge/spec-ordered
  MutationObserver delivery/selector queries/live collections/local WPT
  subset runner/inline event handlers are landed);
  network, canvas, WebGL and browser-API modules do
  not exist yet. Marketing-level claims about unimplemented areas are
  prohibited by §2.2.
