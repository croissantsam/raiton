# Contract — raiton.webidl

Status: IMPLEMENTED (M4d slice 1: WebIDL parser and binding table).
Milestone: M4. Specs: WebIDL Standard
(https://webidl.spec.whatwg.org/), grammar and the
interface/dictionary/enum/typedef/callback/namespace/include definition
sections.

## Responsibility

Owns WebIDL tokenization, parsing, the WebIDL model, binding-name
construction/merging, and the mapping from WebIDL types to host boundary
kinds. It does not own DOM tree/event/mutation behavior (`dom`), the JS
heap or host objects (`javascript`), or the WPT runner (`tools/wpt`).
The DOM↔JavaScript bridge that consumes this table and the WPT
`testharness.js` runner are the remaining M4d slices.

## Public surface

Files: `model.blood` (model, limits, helpers), `parser.blood`
(tokenizer, parser, parser tests, `bench_webidl_parse`), `binding.blood`
(binding table, validation, type mapping, binding tests).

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
types; async iterable; legacy `implements`, `serializer`, `jsonifier`,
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
  dispatch are not in this slice.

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
  and `bench_webidl_parse`. Total repository tests: 262; benchmarks: 27.
- WebIDL Standard grammar/definition checks are covered by the local
  tests; WPT `webidl/` + `idlharness` suites are NOTRUN because the DOM↔JS
  bridge and WPT `testharness.js` runner are not implemented yet. They
  are named here as the M4d target and must not be counted as passing.

## Performance and memory

`bench_webidl_parse` (fixed 13-definition DOM-like IDL fragment: Node
interface with members and partial, dictionary inheritance, enum,
callback) measures tokenizer+parser only: ~7824 ns/iteration median,
peak 2.2 MiB with `--samples 3` (Blood 0.0.23, release -O3, 2026-12-26;
see `engine/webidl/PERFORMANCE.md`). No optimization attempted; compare
on the same machine.

## Dependencies and next slice

Depends on Blood std only (`std.bytes`, `std.text`). Consumed by the
future DOM↔JavaScript bridge in `javascript`/`dom` via the binding table
and `HostKind`; no production module imports `raiton.webidl` yet (hence
`unwired_export` lint allowance). Next M4d work: explicit host bridge
using these descriptors (JS `Value` ↔ opaque host ids, method/attribute
dispatch, events, MutationObserver checkpoint delivery) and the WPT
`testharness.js` runner.
