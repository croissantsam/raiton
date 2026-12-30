# Contract — raikou.webidl

Status: IMPLEMENTED (M4d slices 1–5: WebIDL parser, binding table, and `DOM_IDL` source incl. NodeList/HTMLCollection consumed by the JS bridge; slice 6 local idlharness subset runner; slice 7 inline `on*` handler attributes as `attribute any`).
Milestone: M4. Specs: WebIDL Standard
(https://webidl.spec.whatwg.org/), grammar and the
interface/dictionary/enum/typedef/callback/namespace/include definition
sections.

## Responsibility

Owns WebIDL tokenization, parsing, the WebIDL model, binding-name
construction/merging, and the mapping from WebIDL types to host boundary
kinds. It does not own DOM tree/event/mutation behavior (`dom`), the JS
heap or host objects (`javascript`), or the WPT runner (`tools/wpt`).
The DOM↔JavaScript bridge that consumes this table is landed (M4d
slices 2–5); M4d slice 6 adds a local WPT `testharness.js`/`idlharness.js`
subset runner (upstream WPT suites remain NOTRUN).

## Public surface

Files: `model.blood` (model, limits, helpers), `parser.blood`
(tokenizer, parser, parser tests, `bench_webidl_parse`), `binding.blood`
(binding table, validation, type mapping, binding tests), `dom_idl.blood`
(`DOM_IDL` subset source and binding-table test).

Limits/constants:

- `MAX_SOURCE_BYTES = 1048576` (default for `parse`)
- `MAX_TOKENS = 131072`
- `MAX_DEFINITIONS = 4096`
- `MAX_MEMBERS = 4096` (members per definition, enum values)
- `MAX_ARGUMENTS = 1024`
- `MAX_EXTENDED_ATTRIBUTES = 256`
- `MAX_TYPE_DEPTH = 32`
- `MAX_DEFAULT_DEPTH = 16`

Errors: `WebIdlError` with variants `Syntax { offset, expected }`,
`Unsupported { offset, feature }`, `Limit { kind, limit }`,
`Duplicate { offset, name }`, `Unknown { offset, name }`,
`InheritCycle { name }`. Offsets are byte offsets in the input.

Parsing entry points:

- `parse(input: str) -> Vec<Definition> fails { WebIdlError }`
- `parse_limited(input: str, limit: u64) -> Vec<Definition> fails { WebIdlError }`
  (fails `Limit { kind: "source bytes", limit }` when input bytes exceed
  `limit`; token/definition/type/default limits still apply).
- `generate(source: str) -> BindingTable fails { WebIdlError }`
  (parse then `build_bindings`).
- `build_bindings(move defs: Vec<Definition>) -> BindingTable fails { WebIdlError }`

Model (all defined in `model.blood`):

- `TypeRef { name, nullable, arguments }`; `TypeKind` with `Any`,
  `Undefined`, `Void`, `Boolean`, `Byte`, `Octet`, `Short`,
  `UnsignedShort`, `Long`, `UnsignedLong`, `LongLong`,
  `UnsignedLongLong`, `Float`, `UnrestrictedFloat`, `Double`,
  `UnrestrictedDouble`, `BigInt`, `DOMString`, `ByteString`,
  `USVString`, `Object`, `Symbol`, `Sequence`, `Promise`, `Record`,
  `FrozenArray`, `ObservableArray`, `Named`;
  `TypeRef.kind()`, `TypeRef.is_nullable()`, `TypeRef.is_primitive()`,
  `TypeRef.render()` (canonical type text: no spaces after generic
  commas, `?` suffix).
- `ExtendedAttribute { name, value: Option<str> }`,
  `ExtendedAttribute.has_value()`.
- `Argument { name, ty, optional, variadic, default_value: Option<str> }`,
  `Argument.is_required()`.
- `Operation { name, return_type, arguments, static_, special,
  extended }`, `Operation.is_constructor()`.
- `Attribute { name, ty, readonly, static_, inherit, stringifier,
  extended }`.
- `Constant { name, ty, value, extended }`.
- `DictionaryField { name, ty, required, default_value, extended }`.
- `CollectionDecl { kind, key: Option<TypeRef>, value, readonly,
  arguments, extended }` (`kind`: `"iterable"`, `"maplike"`,
  `"setlike"`).
- `Member`: `Operation`, `Constructor`, `Attribute`, `Constant`,
  `Field`, `Collection`.
- `InterfaceDef { name, parent, partial, mixin, callback, members,
  extended, offset }`, `DictionaryDef { name, parent, partial, members,
  extended, offset }`, `EnumDef { name, values, extended, offset }`,
  `TypedefDef { name, ty, extended, offset }`, `NamespaceDef { name,
  partial, members, extended, offset }`, `CallbackDef { name,
  return_type, arguments, extended, offset }`, `IncludesDef { target,
  mixin, extended, offset }`.
- `Definition`: `Interface`, `Dictionary`, `Enum`, `Typedef`,
  `Namespace`, `Callback`, `Includes`; `Definition.name()` and
  `Definition.offset()`.

Binding layer (`binding.blood`):

- `InterfaceBinding { name, parent, callback, constructors, attributes,
  operations, constants, collections, extended, offset }` with
  `operation(name) -> Option<Operation>`, `attribute(name) ->
  Option<Attribute>`, `constant(name) -> Option<Constant>`,
  `has_collection(kind) -> bool`, `member_count() -> u64`.
- `DictionaryBinding { name, parent, fields, extended, offset }`.
- `NamespaceBinding { name, attributes, operations, constants, extended,
  offset }`.
- `BindingTable { interfaces, dictionaries, enums, typedefs, callbacks,
  namespaces }` with `interface(name)`, `dictionary(name)`,
  `namespace(name)`, `enum_values(name)`, `callback(name)`,
  `typedef(name)`, `*_count()`, and `host_kind(ty: TypeRef) ->
  HostKind`.
- Bridge snapshot accessors (M4d slice 2): `BindingTable.interface_names()`,
  `InterfaceBinding.interface_name()`, `parent_name()`,
  `operation_names()`, `attribute_entries() -> Vec<(str, bool)>` (name,
  readonly), `constant_entries() -> Vec<(str, str)>`, and
  `has_constructor()`. They return owned copies so consumers never read
  binding internals.
- `DOM_IDL: str` (`dom_idl.blood`): spec-shaped subset of WHATWG DOM
  (Event, EventTarget, Node, CharacterData, Text, Comment, DocumentType,
  DocumentFragment, Element, Document, DOMException, EventListener
  callback, EventInit/AddEventListenerOptions dictionaries,
  MutationObserverInit, MutationRecord, MutationCallback, MutationObserver,
  DOMStringMap, Attr, NamedNodeMap, Element `attributes`/`dataset`, and
  querySelector/querySelectorAll operations on DocumentFragment,
  Element and Document; 18 interfaces total) used by the JavaScript host bridge to build
  prototypes, constructors, constants and member dispatch. Deviations
  from the full DOM IDL: `outerHTML` is readonly, `getElementsByClassName`,
  namespace-aware `getElementsByTagNameNS`/`createElementNS` and
  `namespaceURI` are present (namespace subset), date insertion helpers
  are omitted, and
  `MutationRecord`/`MutationObserver` are a subset (snapshot arrays for
  node lists, no `attributeFilter` collection validation beyond arrays).
- `HostKind`: `Void`, `Any`, `Boolean`, `Integer`, `BigInt`, `Number`,
  `String`, `Object`, `Symbol`, `Sequence`, `Record`, `Promise`,
  `Array`, `Enum`, `Dictionary`, `Callback`, `Interface`, `Unknown`.
  Named types resolve through the table (typedef chains up to
  `MAX_TYPE_DEPTH`; unresolved external names and cycles yield
  `Unknown`).

## Grammar subset

Supported: line/block comments; identifiers and strings with `\"`,
`\\`, `\n`, `\r`, `\t` escapes; numeric literals (decimal, scientific,
hex, signed); extended attribute lists `[Name, Name=Value,
Name=(A,B), Name="text"]`; `interface` with inheritance, `partial
interface`, `interface mixin`, `partial interface mixin`, `callback
interface` (no inheritance); `dictionary` with inheritance, `partial
dictionary`, `required` members and defaults; `enum` with string
values; `typedef Type Name;`; callback function types `callback Name =
ReturnType (args);`; `namespace` and `partial namespace`; `Target
includes Mixin;`; interface members: constants, attributes
(`readonly`, `static`, `inherit`, either `inherit readonly` or
`readonly inherit`; `stringifier attribute`), constructors, regular and
`static` operations, `getter`/`setter`/`deleter` special operations
(optional operation name), `stringifier` declaration/operation,
`iterable<T>[(args)]`, `iterable<K,V>[(args)]`, `readonly? maplike<K,
V>`, `readonly? setlike<T>`; argument lists with `optional`,
variadic `...`, defaults, and required-before-optional validation;
types: primitive/unsigned/unrestricted/long long forms, `sequence<T>`,
`Promise<T>`, `FrozenArray<T>`, `ObservableArray<T>`, `record<K,V>`,
named types, nullable `?`; default values: string/number/identifier
(`true`, `false`, `null`, `NaN`, `Infinity`), signed `-Infinity`/
`+Infinity`, and bracket compounds `[...]`/`{...}` (nested up to
`MAX_DEFAULT_DEPTH`).

Deliberate grammar gaps (parse with `Syntax`/`Unsupported`, documented
in `KNOWN_LIMITATIONS.md`): unions `(A or B)`; inline callback/function
types — the DOM IDL subset therefore models inline event handler
attributes (`onclick`, etc.) as `attribute any` rather than
`EventHandler`; async iterable; legacy `implements`, `serializer`, `jsonifier`,
`legacycaller`, `creator`; extended attribute values that are not
identifiers/numbers/strings/parenthesized lists; `record` key-type
restrictions; multiple extended-attribute bracket groups on one
definition; default compound values lose original whitespace and string
quotes (tokens are concatenated without spaces, string contents are
decoded); constructor return metadata is represented as a void
constructor operation.

## Binding semantics and validation

- Top-level non-partial definition names share one name space and must
  be unique (`Duplicate`); this covers interfaces, mixins, dictionaries,
  enums, typedefs, callbacks, and namespaces.
- Partial interface/mixin/dictionary/namespace definitions are applied
  first, in source order; unknown targets fail `Unknown`. Partial
  interface members merge into a base interface, partial mixin members
  into a mixin.
- `includes` statements are applied after partials, in source order;
  target must be a base interface and the mixin must exist (`Unknown`).
  Mixin members are appended with the same duplicate checks. `includes`
  order is therefore explicit: partials, then includes. Mixins are not
  exposed in `BindingTable.interfaces`.
- Constructors may be repeated (overloads); attributes, constants, and
  dictionary fields must have unique names. Operations may overload on
  name (source order preserved); an operation may not share a name with
  an attribute or constant, and attributes/constants may not share a
  name with an operation.
- Dictionary enum values must be unique (`Duplicate`); enum values are
  checked during binding construction, not parsing.
- Interface and dictionary `parent` must name a defined interface or
  dictionary respectively (`Unknown`), and parent chains must not cycle
  (`InheritCycle`). A dictionary field may not duplicate an own or
  inherited field (`Duplicate`). Parent field flattening is not done by
  `BindingTable.dictionary`; callers walk `parent` and merge fields.
- `BindingTable.host_kind` maps primitive and generic types directly;
  named types resolve to interface/dictionary/enum/callback, otherwise
  through typedef aliases (bounded by `MAX_TYPE_DEPTH`), otherwise
  `Unknown`. Argument conversion, JS coercion, host object IDs, and DOM
  dispatch live in the `javascript` bridge (`dom_bridge.blood`), which
  consumes the binding table produced from `DOM_IDL`.

## Inputs, outputs, errors, ownership, lifetimes

- Inputs: valid UTF-8 `str` source; parser never retains a view into the
  caller's input (token strings are owned copies; string-literal
  decoding uses `std.bytes.Bytes`).
- Outputs: owned `Vec<Definition>` / `BindingTable`; accessors clone the
  requested value; no shared mutable state, no I/O, no global state.
- Errors: `WebIdlError` as above; no traps on malformed input within the
  documented limits (fuzz/prefix tests cover tokenizer+parser+binding).
- Allocation/lifetimes: all model strings are owned; `BindingTable`
  owns all merged members; dropped whole at end of lifetime.

## Required tests (per §2.3/§8/§12.4)

- Parser/tokenizer unit tests, binding/merge/validation tests, limits
  tests, fuzz prefix + malformed corpus in `tests/fuzz/fuzz_tests.blood`,
  the `DOM_IDL` binding-table test (updated for 18 interfaces in slice
  14), and `bench_webidl_parse`. Total repository tests: 294;
  benchmarks: 29.
- WebIDL Standard grammar/definition checks are covered by the local
  tests; upstream WPT `webidl/` + `idlharness` suites remain NOTRUN
  because the local harness shim covers only a subset (interface
  exposure/prototype/member checks on fixtures). Local fixtures are not
  upstream WPT and must not be counted as upstream passing.

## Performance and memory

`bench_webidl_parse` (fixed 13-definition DOM-like IDL fragment: Node
interface with members and partial, dictionary inheritance, enum,
callback) measures tokenizer+parser only: ~7824 ns/iteration median,
peak 2.2 MiB with `--samples 3` (Blood 0.0.23, release -O3, 2026-12-26;
see `engine/webidl/PERFORMANCE.md`). No optimization attempted; compare
on the same machine.

## Dependencies and next slice

Depends on Blood std only (`std.bytes`, `std.text`). Consumed by
`engine/javascript/dom_bridge*.blood` (`DOM_IDL` plus the snapshot
accessors above) to build DOM interface prototypes and dispatch entries;
`dom` and `webidl` never depend on `javascript` (ADR-0005). Next M4d
work: upstream WPT suite compatibility (slice 10 added
`getElementsByClassName` to `DOM_IDL`, slice 12 added namespace members,
slice 14 added `DOMStringMap`/`Attr`/`NamedNodeMap` and Element
`attributes`/`dataset`; slice 15 added `Text`/`Comment`/
`DocumentFragment` constructors, `DOMImplementation`, `Node.isSameNode`,
`ChildNode`/`ParentNode` methods, `CharacterData` data methods/`remove`,
`children`/`firstElementChild`/`lastElementChild`/`childElementCount` on
Document/DocumentFragment, DocumentType `publicId`/`systemId` and
Element `closest`; slice 14 raised the `dom/collections` baseline to
55 PASS, 0 FAIL, slice 15 added an upstream `dom/nodes` baseline of
939 PASS, floor 939; slice 16 adds `ProcessingInstruction : CharacterData`
(`target`), `CDATASection : Text` and Document
`createProcessingInstruction`/`createCDATASection`; slice 17 makes
`Attr : Node` with namespace/prefix/name/value/ownerElement/specified,
adds NamedNodeMap NS methods, Element attribute-node/namespace methods,
Document `createAttribute`/`createAttributeNS` and metadata getters
(21 interfaces, `dom/nodes` baseline 1333 PASS, floor 1333); slice 18
adds `DOMParser`, Document `importNode`, Node `normalize` and
MutationRecord `attributeNamespace` (22 interfaces, `dom/nodes`
baseline 1473 PASS, floor 1473); slice 19 adds `HTMLDocument`,
`XMLDocument`, `HTMLElement`, `HTMLUnknownElement` and 65 specific HTML
element interfaces (89 interfaces), `Document.title`; slice 22 adds
legacy event interfaces/dictionaries (103 interfaces, 16 dictionaries), `dom/nodes`
baseline 1675 PASS, floor 1675); slice 20 adds modern
qualified-name validation wiring, `dom/nodes` baseline 1830 PASS, floor
1830; slice 21 adds `HTMLElement`/`HTMLAnchorElement` attributes,
`dom/nodes` baseline 1832 PASS, floor 1832; slice 22 adds 14 legacy
event interfaces and 13 init dictionaries (103 interfaces, 16
dictionaries), `dom/nodes` baseline 2114 PASS, floor 2114; slice 23 adds `Node.lookupNamespaceURI`,
`Node.lookupPrefix`, and `Node.isDefaultNamespace` (Node operations 13),
`dom/nodes` baseline 2189 PASS, floor 2189; slice 24 adds 7
`ProcessingInstruction` pseudo-attribute operations and the `Range`
interface (6 attributes, 21 operations, constructor; 104 interfaces),
`dom/nodes` baseline 2402 PASS, floor 2402; slice 25 keeps the IDL surface
unchanged and raises `dom/nodes` baseline to 2428 PASS, floor 2428; slice 26 adds
`Text.wholeText` and `Text.splitText` (104 interfaces), `dom/nodes` baseline
2548 PASS, floor 2548; slice 27 adds WebIDL required-argument accessors
`operation_required_args`/`constructor_required_args` and DocumentType
ChildNode methods, `dom/nodes` baseline 2558 PASS, floor 2558; slice 28 keeps
DOM_IDL unchanged and raises `dom/nodes` baseline to 2565 PASS, floor 2565; slice 29 keeps
DOM_IDL unchanged and raises `dom/nodes` baseline to 2592 PASS, floor 2592; slice 30 makes `outerHTML` writable and adds `HTMLInputElement.type`, raising `dom/nodes` baseline to 2645 PASS, floor 2645; slice 38 adds
`HTMLTableElement` `tBodies`/`rows`/`deleteRow`,
`HTMLTableSectionElement.rows` and `HTMLTableRowElement.cells` (105
interfaces), raising `dom/nodes` baseline to 2881 PASS, floor 2881; slice 39 adds `TreeWalker` and `FormData`, Document `defaultView`/`createTreeWalker`, HTMLFormElement `elements`/`checkValidity`, HTMLInputElement `name`/`required`, HTMLIFrameElement `contentWindow` and HTMLBodyElement proxied handler attributes (107 interfaces), raising `dom/nodes` baseline to 2896 PASS, floor 2896; slice 40 adds `ShadowRoot` and `HTMLSlotElement`, Element `attachShadow`/`shadowRoot`/`slot`/`assignedSlot`, and HTMLSlotElement `name`/`assignedNodes`/`assignedElements` (109 interfaces), raising `dom/nodes` baseline to 2921 PASS, floor 2921; slice 41 adds HTMLTemplateElement `content` and HTMLDocument `write`/`writeln` (109 interfaces), raising `dom/nodes` baseline to 2934 PASS, floor 2934; slice 43 adds `Document.getElementsByName`, select `options`/`length`/`selectedIndex`, and option `selected`/`label`, raising baseline to 2954 PASS, floor 2954; slice 44 adds HTMLFrameElement `contentWindow` and HTMLScriptElement `text`/`type`, raising baseline to 2971 PASS, floor 2971; slice 45 adds `HTMLMediaElement` (network constants and `networkState`), `HTMLAudioElement`/`HTMLVideoElement` inheritance, `HTMLMetaElement.httpEquiv`/`content`, and `HTMLStyleElement.sheet` (110 interfaces), raising baseline to 2978 PASS, floor 2978; slice 46 adds `HTMLElement.focus`/`blur` and `Document.activeElement` (110 interfaces), raising baseline to 2982 PASS, floor 2982; slice 48 adds `HTMLElement.autofocus` and `HTMLDialogElement` `open`/`show`/`close` (110 interfaces), raising baseline to 2992 PASS, floor 2992; slice 49 adds `NodeFilter` constants and `NodeIterator` with `Document.createNodeIterator` (112 interfaces), raising baseline to 2993 PASS, floor 2993), with upstream suites beyond
`dom/collections` and `dom/nodes` (selectors, html) remaining. Variadic operation arguments are declared with a single
`DOMString` parameter because the IDL subset has no variadics/unions;
the bridge still accepts any number of node/string arguments.

M4d slice 61 additions (112 interfaces; `dom/nodes` baseline 3066 PASS,
floor 3066): `HTMLElement.inert` and `HTMLInputElement` `value`,
`selectionStart`, `selectionEnd`, `selectionDirection` and
`setSelectionRange`.

M4d slice 65 additions (112 interfaces; `dom/nodes` baseline 3106 PASS,
45 FAIL, 730 TIMEOUT, floor 3106): `HTMLIFrameElement.allow`,
`HTMLScriptElement.innerText` and `Document.scripts`.

M4d slice 68 additions (113 interfaces; `dom/nodes` baseline 3110 PASS,
41 FAIL, 730 TIMEOUT, floor 3110): `HTMLDetailsElement.open` writable boolean
attribute.

M4d slice 69 additions (114 interfaces; `dom/nodes` baseline 3121 PASS,
23 FAIL, 737 TIMEOUT, floor 3121): `DOMRect` constructor and readonly
`x`/`y`/`width`/`height`/`top`/`right`/`bottom`/`left`, plus
`Element.getBoundingClientRect()`.

M4d slice 72 additions (114 interfaces; `dom/nodes` baseline 3126 PASS,
18 FAIL, 737 TIMEOUT, floor 3126): `HTMLDialogElement.showModal()`, plus
`HTMLElement.showPopover()`, `hidePopover()`, and
`togglePopover(optional boolean force)`.

M4d slice 77 additions (115 interfaces; `dom/nodes` baseline 3131 PASS,
13 FAIL, 737 TIMEOUT, floor 3131): `enum AnimationPlayState`, `Animation`
(`currentTime`, readonly `playState`, `cancel()`), and
`Element.animate(any keyframes, optional any options = null)`.

M4d slice 79 additions (115 interfaces; `dom/nodes` baseline 3138 PASS,
7 FAIL, 736 TIMEOUT, floor 3138): `HTMLLinkElement.href`, `rel` and
readonly `sheet`.

M4d slice 81 additions (115 interfaces; `dom/nodes` baseline 3141 PASS,
5 FAIL, 735 TIMEOUT, floor 3141): `Animation.commitStyles()` and
`Element.getAnimations()` returning `sequence<Animation>`.

M4d slice 91 (2026-12-28): added reflected `attribute DOMString name;` to
`HTMLFrameElement` and `HTMLIFrameElement` in `dom_idl.blood` for iframe/frame
name reflection in the DOM-JS bridge.

M4d slice 99 (2026-12-28): added `ValidityState`, `ElementInternals`,
`HTMLElement.attachInternals()` and `HTMLFormElement.reset()` (117
interfaces; binding-table test updated from 115).

M4d slice 101 (2026-12-28): added `readonly attribute
CustomElementRegistry? customElementRegistry` to `Element` and `ShadowRoot`
in `dom_idl.blood` (117 interfaces; binding-table test count unchanged).

M4d slice 122 (2026-12-29): `dom_idl.blood` adds the `Selection`
interface and Element `clientWidth`/`clientHeight`/`setPointerCapture`/
`releasePointerCapture`/`hasPointerCapture` (118 interfaces). The raw
IDL string is split across `dom_idl.blood` (`DOM_IDL_BASE`) and
`dom_idl_extra.blood` (`DOM_IDL_TAIL`) to keep each file under 1000
lines; `DOM_IDL` joins both.

M4d slice 123 (2026-12-29): `dom_idl_extra.blood` adds
`HTMLMetaElement.name` and `HTMLTextAreaElement.value` attributes; the
interface count stays 118.

M4d slice 124 (2026-12-29): `dom_idl.blood`/`dom_idl_extra.blood` add
`elementFromPoint(double x, double y)` to `ShadowRoot` and `Document`;
the interface count stays 118.

M4d slices 128-129 (2026-12-29): `dom_idl_extra.blood` adds Fullscreen API IDL (`Element.requestFullscreen`, `Document.exitFullscreen`/`fullscreenElement`, fullscreen event handler attributes) and `HTMLImageElement.src`; the interface count stays 118. Upstream `webidl/` + `idlharness` remain NOTRUN.
