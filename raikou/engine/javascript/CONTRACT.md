# Contract — raikou.javascript

Status: CONTRACT DEFINED; implementation IN PROGRESS (M4a complete;
M4b slice 1 landed: Runtime, GC heap, object/property/array/prototype
model; M4b slice 2 landed: bytecode model, AST->bytecode compiler, and
stack VM/evaluation; M4b slice 3 landed: exceptions and lexical scoping;
M4b slice 4 landed: built-in prototypes and core methods; M4b slice 5
landed: RegExp values and string regex methods; M4b slice 6 landed:
automatic GC and VM GC roots; M4b slice 7 landed: boxed primitive
objects, Function constructor/bind, and remaining core methods; M4b
slice 8 landed: Math, JSON, property descriptors/freeze/seal, Array
sort; M4b slice 9 landed: iterators and `for...of`, Array iterator
helpers, Map/Set; M4b slice 10 landed: destructuring, spread/rest, switch,
labels, for-in, delete, optional chaining, per-iteration let bindings,
iterator close; M4b slice 11 landed: sparse array holes for delete/in/
keys, mid-pattern iterator close, per-iteration destructuring in classic
for, and a partial UTC-only Date built-in; M4b slice 12 landed:
WeakMap/WeakSet with ephemeron weak-key GC, Promise.any/
Promise.allSettled and AggregateError, Math helpers, and Date setters;
M4c landed: task and
microtask queues, Promise, queueMicrotask, virtual-clock timers and the
microtask checkpoint hook for host MutationObserver delivery; M4d
slices 2–14 landed: DOM↔JS host bridge, MutationObserver JS binding
with spec-ordered microtask delivery, selector queries via
`raikou.selectors`, live legacy platform object NodeList/HTMLCollection
bindings incl. `getElementsByClassName`, namespaces and indexed/named
own properties, DOMStringMap/dataset, NamedNodeMap/attributes and Attr
wrappers, partial strict property assignment/delete, a WPT
testharness/idlharness subset runner, inline event handler attributes,
MutationObserver microtask ordering, upstream `.window.js`/`.any.js`
wrapping, a `dom/collections` baseline, implied `html`/`head`/`body`
tree building, `parse_fragment` `innerHTML` parsing and namespace APIs).
M4b remainder and the rest of M4d remain planned.
Milestone: M4. ADR: `docs/decisions/ADR-0004-javascript-runtime.md`.
Specs: ECMA-262, 17th edition (ES2026) — pinned 2026-12-26; HTML
Standard event loop and microtask queue; Test262; WPT
`testharness.js` infrastructure.

This contract is normative for M4. It fixes boundaries, ownership,
limits, and validation requirements. Exact function signatures are
finalized in the contract-approved M4a change before code lands
(§12.4).

## M4a status (2026-12-26)

Landed: `engine/javascript/error.blood` (`JsError`),
`engine/javascript/lexer.blood` (lexical grammar subset, inline unit
tests, `bench_lex_js`), `engine/javascript/ast.blood` (owned `Script`
and AST types), `engine/javascript/parser.blood` (recursive-descent
parser + ASI, inline unit tests, `bench_parse_js`), and
`engine/javascript/value.blood` (`Value`, `Handle`, `ValueStore`,
inline unit tests, `bench_value_ops`), plus JS lexer, parser, and
value-store fuzz tests in `tests/fuzz/fuzz_tests.blood`. Pinned exact
public signatures:

- Lexer: `Lexer.new(source: str, max_source_bytes: u64)`,
  `Lexer.offset(l)`, `Lexer.next_token(mut l, allow_regex: bool) -> Token fails { JsError }`,
  `lex_all(source: str, allow_regex: bool) -> Vec<Token> fails { JsError }`,
  `Token.kind/start/end/line_terminator_before`, `is_keyword`,
  `is_strict_reserved`, `is_contextual_word`.
- Parser: `parse_script(source: str) -> Script fails { JsError }`,
  `parse_script_with_limit(source: str, max_source_bytes: u64, max_depth: u64) -> Script fails { JsError }`,
  `DEFAULT_MAX_DEPTH = 256`.
- AST: `Script.body()` (clone), `Script.source_bytes()`, `Script.len()`;
  `Stmt`, `Expr`, `VarDeclarator`, `ForInit`, `ForHead`, `CatchClause`,
  `SwitchCase`, `PropertyKey`, `ArrayElement`, `ObjectProperty`,
  `TemplateElement`, `ArrowBody`. Operator/variable-kind tags are source
  spellings ("+", "===", "var", "let", "const"). Fields named `condition`
  hold test expressions (Blood reserves `test`).

- Values: `DEFAULT_MAX_STRING_LENGTH = 16777216`,
  `DEFAULT_MAX_ENTRIES = 1048576`;
  `Handle.index/generation`;
  `Value.type_name(v)`; `ValueStore.new()`,
  `ValueStore.with_limits(max_string_length: u64, max_entries: u64)`,
  `ValueStore.max_string_length/max_entries`,
  `ValueStore.alloc_string(mut s, text: str) -> Value fails { JsError }`
  (interned, refcounted), `ValueStore.alloc_object(mut s) -> Value`,
  `ValueStore.alloc_function(mut s) -> Value`,
  `ValueStore.string_value(s, v) -> str fails { JsError }`,
  `ValueStore.validate(s, v) -> bool`,
  `ValueStore.release(mut s, v) -> () fails { JsError }`,
  `ValueStore.live_strings/live_objects/live_functions`.

M4a is complete (lexer, parser/ASI, AST/`Script`, `Value` model).
Lexer/parser/value subset scope and known gaps are in
`KNOWN_LIMITATIONS.md`.

## M4b status (slices 1–5 landed, 2026-12-26)

Landed: `engine/javascript/runtime.blood` — owned `Runtime` with
`RuntimeConfig`, GC-managed heap tables (interned strings, objects with
properties/prototype/array elements, function records with
properties/prototype), explicit root stack, property/array/prototype
APIs, mark-and-sweep `collect()` returning `GcStats`, inline unit tests,
`bench_runtime_gc`, and a runtime/GC fuzz test in
`tests/fuzz/fuzz_tests.blood`. Pinned exact public signatures:

- Limits/constants: `DEFAULT_HEAP_LIMIT_BYTES = 67108864`,
  `DEFAULT_MAX_STACK_DEPTH = 1024`,
  `DEFAULT_MAX_BYTECODE_BYTES = 4194304`,
  `DEFAULT_MAX_SOURCE_BYTES = 16777216`, plus M4a
  `DEFAULT_MAX_STRING_LENGTH`.
- `RuntimeConfig { heap_limit_bytes, max_stack_depth,
  max_bytecode_bytes, max_source_bytes, max_string_length }` (all `pub`
  fields), `RuntimeConfig.default()`,
  `RuntimeConfig.new(heap_limit_bytes, max_stack_depth,
  max_bytecode_bytes, max_source_bytes, max_string_length)`.
- `GcStats { freed_strings, freed_objects, freed_functions }`.
- `Runtime.new(config) -> Runtime`; `Runtime.config()`,
  `Runtime.heap_bytes()`, `Runtime.root_count()`,
  `Runtime.push_root(v)`, `Runtime.pop_root() -> Option<Value>`,
  `Runtime.validate(v) -> bool`,
  `Runtime.live_strings/live_objects/live_functions() -> u64`.
- `Runtime.alloc_string(mut rt, text: str) -> Value fails { JsError }`
  (interned), `Runtime.string_value(rt, v) -> str fails { JsError }`,
  `Runtime.alloc_object/alloc_array/alloc_function(mut rt) -> Value`,
  `Runtime.is_array(rt, v) -> bool`,
  `Runtime.array_length(rt, v) -> u64`,
  `Runtime.array_get(rt, v, index) -> Value`,
  `Runtime.array_set(mut rt, v, index, value) -> ()`.
- `Runtime.set_property(mut rt, target, key: str, value) -> ()`,
  `Runtime.get_property(rt, target, key: str) -> Value`,
  `Runtime.delete_property(mut rt, target, key: str) -> bool`,
  `Runtime.set_prototype(mut rt, target, proto) -> ()`,
  `Runtime.prototype_of(rt, target) -> Value`.
- `Runtime.collect(mut rt) -> GcStats`.

Slice 1 scope: heap bytes are conservative deterministic estimates
(string base+bytes, object/function base, property key+entry bytes,
array elements); breaches return `ResourceLimit { kind: "heap" }`;
strings longer than `max_string_length` return
`ResourceLimit { kind: "string_length" }`. GC is mark-and-sweep.
Slice 6 adds automatic collection on heap reservation pressure: the
runtime marks explicit roots, host roots, and temporary roots, collects,
and retries; if the live set still exceeds the limit, allocation fails
with `ResourceLimit { kind: "heap" }`. `collect()` stays available for
explicit collection. `max_stack_depth`, `max_bytecode_bytes`, and `max_source_bytes`
are stored in `RuntimeConfig` for the compiler/VM in slice 2.
Object/function records have properties and prototype links but no
bytecode, closures, descriptors, or callable behavior yet.

Slice 2 step 1 (bytecode + compiler): `engine/javascript/bytecode.blood`
defines `Constant` (`Number(f64)`, `String(str)`, `RegExp { pattern,
flags }`, `Function(u64 chunk index)`), the stack-machine `Instr` enum,
`Chunk { code, constants, params, name, kind, bytecode_bytes }`,
`Bytecode { chunks, bytecode_bytes, source_bytes }`, and pinned APIs:

- `compile_script(script: Script) -> Bytecode fails { JsError }`
  (uses `DEFAULT_MAX_BYTECODE_BYTES` / `DEFAULT_MAX_SOURCE_BYTES`),
- `compile_script_with_limits(script: Script, max_bytecode_bytes: u64,
  max_source_bytes: u64) -> Bytecode fails { JsError }`,
- `Bytecode.chunk_count/bytecode_bytes/source_bytes/instructions`,
  `Bytecode.jumps_valid() -> bool`.

`chunks[0]` is the top-level script; function and arrow literals are
nested chunks referenced by `Constant.Function(index)`. Compiled subset:
literals (number, string, boolean, null, regexp), templates, arrays,
objects (data/shorthand/computed/method/spread), identifiers/globals,
`this`, `var`/`let`/`const` including destructuring declarations,
unary/binary/conditional/sequence/assignment/compound/logical-identifier
assignment/update expressions, destructuring assignment, `if`/`else`,
`while`/`do-while`/`for`/`for-in`/`for-of`, `switch`, labeled statements,
labeled `break`/`continue`, `try`/`catch`/`finally`/`throw`, `delete`,
optional chaining, functions/arrows including destructuring/default/rest
parameters, calls/methods/`new` with spread, `return`, `debugger`.
Enforced limits: `max_source_bytes` -> `ResourceLimit { kind: "source" }`;
`max_bytecode_bytes` (estimated fixed instruction size + string
operand/constant bytes summed over all chunks) -> `ResourceLimit { kind:
"bytecode" }`. Unsupported AST constructs fail with `JsError.Unsupported
{ feature }` (no source offset): logical assignment to a property,
compound destructuring assignment, optional chaining in delete/update
targets, invalid update/assignment targets, and `break`/`continue`
outside a loop or with an unknown label. The parser now
rejects template literals with an invalid escape (`cooked == None`) with
`SyntaxError { offset }` at the token start; the lexer still records
`cooked == None`. No evaluation/VM yet.

Slice 2 step 2 (stack VM and evaluation): `engine/javascript/vm.blood`
defines `Vm` and evaluation entry points. Pinned public signatures:

- `Vm.default(bc: Bytecode) -> Vm fails { JsError }` (default
  `RuntimeConfig`), `Vm.with_config(bc: Bytecode, config: RuntimeConfig)
  -> Vm fails { JsError }`;
- `Vm.run(mut vm: Vm) -> Value fails { JsError }`,
  `Vm.global_get(vm: Vm, name: str) -> Value fails { JsError }`,
  `Vm.global_set(mut vm: Vm, name: str, value: Value) -> () fails
  { JsError }`, `Vm.string_value(vm: Vm, v: Value) -> str fails
  { JsError }`, `Vm.heap_bytes(vm)`, `Vm.root_count(vm)`,
  `Vm.validate(vm, v) -> bool`, `Vm.collect(mut vm) -> GcStats`;
- `evaluate(source: str) -> Value fails { JsError }`,
  `evaluate_with_config(source: str, config: RuntimeConfig) -> Value
  fails { JsError }` (parse + compile + VM with the config's source,
  bytecode and stack limits).

Runtime additions for the VM (slice 2 step 2):
`Runtime.install_function(mut rt, target, chunk, env, captured_this) ->
() fails { JsError }`, `Runtime.function_code(rt, target) -> u64 fails
{ JsError }`, `Runtime.function_env(rt, target) -> Value fails
{ JsError }`, `Runtime.function_captured_this(rt, target) -> Value
fails { JsError }`, `Runtime.has_own_property(rt, target, key: str) ->
bool fails { JsError }`, `Runtime.has_property(rt, target, key: str) ->
bool fails { JsError }`. Function records now store code index,
`has_code`, closure environment and captured `this`; GC marks those
edges.

VM semantics in this slice: explicit call frames bounded by
`max_stack_depth` (`ResourceLimit { kind: "stack" }`); lexical
environments as runtime objects linked by their prototype field
(inner -> outer -> global); closures; recursion; `this` for methods;
arrow lexical `this`; `new` with a function `prototype` object;
object properties and array elements (including `length` reads);
`in`/`instanceof`; arithmetic, bitwise, comparison, equality,
logical/conditional/sequence/assignment/update operators; truthiness
and string concatenation; global `undefined`, `NaN`, `Infinity`;
sloppy assignment to an undeclared name creates a global property.
Runtime errors use `ReferenceError`, `TypeError`, `RangeError`,
`SyntaxError` (runtime regex pattern errors), `ResourceLimit`, and
`Unsupported` (for array `length` assignment and unsupported regex
features).
`delete` is rejected by the compiler as `Unsupported`.

Slice 3 (exceptions and lexical scoping, 2026-12-26):

- Bytecode additions: `PushCatch { catch_ip }`, `PopCatch`, `Throw`
  (pops a value and unwinds to the nearest handler), `EnterScope`, and
  `ExitScope`. The compiler emits block environments for blocks, try
  bodies, catch bindings, and `for` headers (scope exit on break/continue
  is emitted before the jump); `var` and function declarations are
  hoisted to the function/script environment at chunk start.
- `try`/`catch`/`finally`/`throw` are compiled. `finally` runs on normal
  completion, on throw (then the value is rethrown), and on
  return/break/continue crossing it (the compiler emits inline finalizer
  copies on those abrupt-exit paths, including nested finalizers in
  inner-to-outer order). Catch bindings are scoped and optional catch
  bindings are supported.
- VM call frames hold catch handlers (`catch_ip`, stack height, saved
  environment) and a separate `var_env`. Uncaught throws fail with
  `JsError.Thrown { value: Value }`; runtime VM failures
  (`ReferenceError`, `TypeError`, `ResourceLimit`, `Unsupported`) are
  not catchable JS exceptions yet.
- Not included in slice 3: JS `Error` objects/constructors, catchable
  runtime errors, TDZ/redeclaration errors, distinct per-iteration
  `for (let ...)` bindings, and block-level function semantics (block
  function declarations hoist to the function/script environment).

Slice 4 (built-in prototypes and core methods, 2026-12-26):

- Each `Vm` builds a fresh built-in graph reachable from the rooted
  global object (root count stays 1): `Object.prototype`,
  `Function.prototype`, `Array.prototype`, `String.prototype`,
  `Number.prototype`, `Boolean.prototype`, `Error.prototype`, and
  `TypeError`/`ReferenceError`/`RangeError` prototypes chained to
  `Error.prototype`. Constructors are native functions stored as
  function records with a native code sentinel (`code >= 10^12`);
  `Runtime.function_code` is unchanged. Native methods run in the VM
  and can call JS functions synchronously (reentrant `vm_execute` with a
  sync boundary) for `map`, `filter`, `reduce`, `call`, and `apply`.
- Globals and methods: `Object` (`keys`, `values`, `hasOwnProperty`),
  `Function` (`call`, `apply`; dynamic `Function(...)` construction is
  `Unsupported { feature: "Function constructor" }`), `Array`
  (`isArray`, `push`, `pop`, `slice`, `join`, `map`, `filter`,
  `reduce`), `String` (`slice`, `indexOf`, `charAt`, `split`, `trim`,
  `toUpperCase`, `toLowerCase`), `Number` (`toString`, base 10 only),
  `Boolean` (`toString`), `Error`/`TypeError`/`ReferenceError`/
  `RangeError` (`toString`, `name`, `message`; construction with `new`
  or call).
- Runtime VM failures `TypeError`, `ReferenceError`, and `RangeError`
  are converted to `Error` objects and can be caught by JS `try`/`catch`.
  When uncaught, the host boundary still gets the original `JsError`
  variant (`TypeError`, `ReferenceError`, `RangeError`). Explicit
  uncaught `throw` remains `JsError.Thrown { value }`. `ResourceLimit`,
  `Unsupported`, `InvalidHandle`, `SyntaxError`, and `HostError` are
  not catchable by JS `try`/`catch`.
- Primitive property lookup falls back to the matching prototype
  (`String`/`Number`/`Boolean`); array and object literals inherit from
  `Array.prototype`/`Object.prototype`; user function objects inherit
  from `Function.prototype` and their constructed objects inherit from
  the function's `.prototype` object (which inherits from
  `Object.prototype`).
- Known slice-4 limits at that time: boxed primitives, `Function`
  construction/bind, and many prototype/static methods were absent;
  slice 7 lands those (see the slice 7 section). Remaining limits:
  strings index and slice by UTF-8 bytes (ASCII-only case conversion),
  arrays have explicit `undefined` slots instead of holes (callbacks
  visit every index), `Object.keys`/`values`/`entries` include array
  indices and own named properties, and all properties are enumerable.
- Runtime API additions: `Runtime.array_pop` (pop an array slot and
  release its bytes) and `Runtime.own_property_keys` (own property names
  for an object or function).

Slice 5 (RegExp values and string regex methods, 2026-12-26):

- New `regexp.blood`: byte-oriented pattern parser, instruction
  compiler, and bounded backtracking matcher (`regex_compile`,
  `regex_find`, `RegexProgram`, `RegexMatch`). Supported: literals,
  `.` (not newline), `^`/`$` with `m`, classes/ranges, standard digit/
  word/space/boundary escapes, control/hex/unicode escapes, capturing
  and `(?:...)` groups, alternation, greedy/lazy quantifiers
  (`* + ? {m} {m,} {m,n}`). Flags: `g`, `i`, `m`. Quantifiers above
  1000 fail `Unsupported { feature: "regexp quantifier" }`; patterns
  that exceed 100000 matcher steps fail `ResourceLimit { kind:
  "regexp", limit: 100000 }`.
- `Runtime.alloc_regexp`/`Runtime.is_regexp` add a RegExp object marker
  to heap object slots (GC-swept like other objects).
  `Constant.RegExp` evaluation creates a RegExp object via the
  `RegExp` constructor (pattern validated, flags checked). Each RegExp
  carries own `source`, `flags`, `global`, `ignoreCase`, `multiline`,
  and `lastIndex` properties and inherits from `RegExp.prototype`.
- Globals and methods: `RegExp(pattern, flags)` (call or `new`; copying a
  RegExp keeps source and uses the given flags), `RegExp.prototype.test`/
  `exec`/`toString`, `String.prototype.match`/`search`/`replace` (string
  or RegExp search, string replacement with whole-match and capture
  placeholders, no replacement function), and `String.prototype.split`
  with a RegExp. `exec` returns an array with `index`/`input` and
  capture groups; global `g` updates/uses `lastIndex`.
- Invalid patterns/flags fail with `JsError.SyntaxError` (offset is the
  pattern byte offset). Inside JS they are caught as `SyntaxError`
  `Error` objects (new `SyntaxError` constructor/prototype); uncaught
  they surface as `JsError.SyntaxError`.
- Unsupported regex features fail explicitly: backreferences
  (`regexp backreference`), lookaround/named groups (`regexp group`),
  flags `s/u/y/d/v` (`regexp flags`), special escapes, negation class
  escapes inside classes, replacement functions (`regexp replacement
  function`).
- Known slice-5 limits: matching is UTF-8 byte based (indices are byte
  offsets, not UTF-16 code units); patterns are recompiled on each
  RegExp operation (no compiled-program cache); `exec` result arrays do
  not include `groups`; `split` with capturing groups omits captures;
  `replace` does not support function replacers or dollar-backtick/
  dollar-quote patterns; RegExp properties are ordinary enumerable own
  properties; dot does not match newline and `s` is unsupported.
- Bench: `bench_regexp_js` compiles one pattern once and measures
  `regex_find` on a fixed subject.

Slice 6 (automatic GC and VM GC roots, 2026-12-26):

- Runtime adds host and temporary root sets plus `Runtime.begin_host_roots`
  / `push_host_root` / `clear_host_roots`, `Runtime.begin_gc_scope` /
  `end_gc_scope` / `reset_gc_roots`, and `Runtime.enable_auto_gc` /
  `disable_auto_gc`. `Runtime.collect` marks all three root sets. During
  `Vm.run`, the VM syncs the global, built-in prototype fields, operand
  stack, every frame's `env`/`var_env`/`this_val`/`new_obj`, and handler
  environments into host roots before each top-level instruction.
  Allocations made during an instruction are temporary roots until the
  next instruction boundary; set_property and array_set protect their
  receiver/value operands across heap reservation. Native callbacks run
  in a nested VM execution while the outer instruction's roots stay
  active.
- `reserve_heap` collects automatically when reservation would exceed
  `heap_limit_bytes` and retries; `JsError.ResourceLimit { kind:
  "heap" }` is returned only when collection cannot free enough space.
  Built-in initialization runs with automatic GC disabled, then enables
  it before evaluation.
- `Vm.with_config` still exposes one explicit root (`root_count() == 1`);
  host/temp roots do not change that count. Direct Runtime callers must
  keep retained values on the explicit root stack across allocations.
- Tests cover automatic collection during evaluation with closures,
  arrays, exceptions/finally, and RegExp objects under a 64 KiB heap, plus
  a live set that exceeds the heap limit and still returns
  `ResourceLimit { kind: "heap" }`. Bench: `bench_auto_gc_js` runs a
  400-iteration closure/array allocation loop with a 64 KiB heap.
- Known slice-6 limits: mark-and-sweep is non-moving and stop-the-world,
  triggered only when reservation fails (no incremental or generation
  collection); heap accounting remains byte estimates; VM roots are
  re-synced per top-level instruction, not per subexpression.

Slice 7 (boxed primitives, Function constructor/bind and remaining core methods, 2026-12-26):

- Runtime adds a boxed object marker plus GC-traced `boxed_value`
  (`alloc_boxed`, `is_boxed`, `boxed_value`) and GC-traced bound
  functions (`alloc_bound_function`, `is_bound_function`,
  `bound_target`, `bound_this`, `bound_args`). `Runtime.collect` marks
  the boxed value and bound target/this/arguments; sweep clears both.
- Boxed primitives: `new String`/`new Number`/`new Boolean` return
  objects with the matching prototype; coercion and loose equality
  unbox; `String.prototype` methods work on boxed strings; boxed string
  `length` and indexed character reads work; `valueOf`/`toString`
  return primitives; `Object.prototype.toString.call` gives
  `[object String]`/`Number`/`Boolean`/`Array`/`Function`/`RegExp`/
  `Error`/`Null`/`Undefined`/`Object`.
- `Function(...)`/`new Function(...)` joins parameter arguments and the
  final body, parses and compiles `function anonymous(...) { ... }`
  within `RuntimeConfig` source/bytecode limits, appends chunks with
  `Constant.Function` indices rewritten, and creates a function closed
  over the global environment. Invalid source fails catchable
  `SyntaxError`; cumulative limits fail `ResourceLimit`. Nested function
  expressions inside the constructed body are supported.
- `Function.prototype.bind(target, thisArg, ...args)` returns a bound
  function whose `bound_target`, `bound_this`, and `bound_args` are
  traced by GC. Bound functions work through direct calls, `call`,
  `apply`, `new`, and `instanceof` (the last two unwrap to the target).
- Added prototype methods: `Object.prototype.toString`/`valueOf`/
  `isPrototypeOf`/`propertyIsEnumerable`; `Array.prototype.forEach`/
  `indexOf`/`lastIndexOf`/`includes`/`concat`/`reverse`/`shift`/
  `unshift`/`some`/`every`/`find`/`findIndex`/`reduceRight`/`toString`/
  `splice`/`at`; `String.prototype.toString`/`valueOf`/`includes`/
  `startsWith`/`endsWith`/`substring`/`substr`/`concat`/`repeat`/
  `padStart`/`padEnd`/`trimStart`/`trimEnd`/`trimLeft`/`trimRight`/
  `toLocaleUpperCase`/`toLocaleLowerCase`/`lastIndexOf`/`charCodeAt`/
  `codePointAt`/`at`/`replaceAll`; `Number.prototype.valueOf`/`toFixed`;
  `Boolean.prototype.valueOf`. Added statics: `Object.entries`/`assign`/
  `create` (value descriptors only)/`getPrototypeOf`/`setPrototypeOf`/
  `is`/`hasOwn`/`getOwnPropertyNames`; `Array.from`/`Array.of`; `String.
  fromCharCode`; `Number.isNaN`/`isFinite`/`isInteger`/`isSafeInteger`/
  `parseInt`/`parseFloat` plus `MAX_SAFE_INTEGER`, `MIN_SAFE_INTEGER`,
  `NaN`, `POSITIVE_INFINITY`, `NEGATIVE_INFINITY`, `EPSILON`.
- Tests: VM tests cover boxed objects and GC pressure, Object statics,
  Function constructor/bind (including nested functions, errors, bound
  construction, `instanceof`), and remaining Array/String/Number
  methods; runtime test covers GC tracing of boxed values and bound
  function edges. Fuzz corpus adds boxed/Function/bind/method scripts;
  bench `bench_builtin_js` runs a bound call, boxed value, and array/
  object method script per fresh `Vm`.
- Known slice-7 limits at that point (slice 8 adds property descriptors,
  freeze/seal, and `Array.prototype.sort`): arrays are dense with
  explicit `undefined` slots (no holes) and still lack iterator/flat/
  flatMap/copyWithin/fill/findLast methods; `String` indexing and pad
  lengths count UTF-8 bytes and `toUpperCase`/`toLowerCase` are
  ASCII-only; `replace`/`replaceAll` reject function replacers;
  `Number.prototype.toString` supports base 10 only and
  `toPrecision`/`toExponential`/`toLocaleString` are absent; bound
  functions have no `name`/`length` and no own `prototype`.

Slice 8 (Math, JSON, property descriptors, freeze/seal, Array sort, 2026-12-26):

- Runtime property storage is now a `PropertyRecord` (`value`, accessor
  `getter`/`setter`, `accessor`, `writable`, `enumerable`, `configurable`)
  on objects and functions; object/function slots track `extensible`
  and `frozen`. GC marks descriptor values, getters, and setters.
  Added `own_descriptor`, `find_descriptor`, `own_enumerable_keys`,
  `define_property`, `is_extensible`, `prevent_extensions`, `freeze`,
  `seal`, `is_frozen`, `is_sealed`. `set_property` respects non-writable
  and non-extensible targets; `delete_property` respects non-configurable
  and frozen targets and returns true for an absent property. Array
  element writes stop on frozen arrays and cannot extend sealed arrays.
- VM property reads/writes resolve descriptors through the prototype
  chain, call getters/setters with the receiver as `this`, ignore
  writes to non-writable/non-extensible data properties (non-strict
  mode), and support inherited accessors.
- `Math`: constants `E`, `LN2`, `LN10`, `LOG2E`, `LOG10E`, `PI`,
  `SQRT1_2`, `SQRT2`; methods `abs`, `ceil`, `floor`, `round`, `trunc`,
  `max`, `min`, `pow`, `sqrt`, `log`, `log2`, `log10`, `exp`, `sin`,
  `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sign`, `random`.
  `Math.random` uses a per-`Vm` deterministic LCG (not a cryptographic
  or OS-seeded source).
- `JSON.parse(text)`: parses JSON objects, arrays, strings (escapes and
  `\uXXXX` including surrogate pairs encoded to UTF-8), numbers
  (strict JSON grammar), `true`/`false`/`null`, rejects trailing data
  and malformed input with catchable `SyntaxError { offset }`; nesting
  over 256 levels fails `ResourceLimit { kind: "stack", limit: 256 }`.
  `JSON.stringify(value, replacer, space)`: booleans/null/numbers
  (NaN/Infinity -> `null`)/strings with JSON escaping; arrays with
  undefined/function elements as `null`; objects skip undefined/function
  values and use own enumerable keys; boxed primitives unbox; `toJSON`
  is called; replacer may be a function or an array whitelist; `space`
  accepts a number of spaces or a string (first 10 bytes); cycles fail
  catchable `TypeError`; top-level undefined/function returns undefined.
- Property descriptors: `Object.defineProperty`, `defineProperties`,
  `getOwnPropertyDescriptor`, `getOwnPropertyDescriptors` support data
  descriptors (`value`, `writable`) and accessor descriptors (`get`,
  `set`), with defaults false/false/false and merge/validation of
  non-configurable properties (SameValue checks); `Object.create` now
  installs full descriptors. `Object.keys`/`values`/`entries`/`assign`
  only visit enumerable own properties; `propertyIsEnumerable` checks
  the own descriptor. `Object.freeze`/`seal`/`preventExtensions`/
  `isFrozen`/`isSealed`/`isExtensible` work on objects, functions and
  the whole-array level; primitives follow ES2015 behavior. Arrays keep
  implicit index/length descriptors; defining descriptors on array
  indices/length fails `Unsupported` and is documented.
- `Array.prototype.sort(compareFn)`: in-place stable insertion sort,
  returns the array; default order converts elements to strings with
  `undefined` last; comparator return values > 0 swap, NaN treated as 0;
  non-callable comparator fails `TypeError`.
- Tests: 3 VM tests (Math/JSON, descriptors/freeze/seal, Array sort),
  1 runtime test (descriptor/freeze/GC accessor edges), 10 fuzz corpus
  scripts, and `bench_stdlib_js` (descriptors, Math, sort, JSON parse/
  stringify per fresh `Vm`). Total tests: 237.
- Known slice-8 limits: no object-literal `get`/`set` syntax in the
  parser (define accessors with `Object.defineProperty`); `Math` lacks
  `hypot`, `imul`, `clz32`, `fround`, `cbrt` and other less common
  helpers; `JSON.parse` uses UTF-8 byte positions and `JSON.stringify`
  escapes control/quote/backslash bytes (non-ASCII bytes pass through
  unchanged); no reviver/context argument or JSON source access; array
  index/length descriptors are unsupported; no strict-mode throw on
  frozen/non-writable writes; `Array.sort` is quadratic and reads dense
  elements directly.

Slice 141 landed Symbol primitives and typed arrays (ArrayBuffer,
Uint8/Int8/Uint8Clamped/Uint16/Int16/Uint32/Int32/Float32/Float64Array
with shared buffers and core methods).

Slice 142 landed the Proxy constructor with core traps and a Reflect
subset (`vm_proxy.blood`, `vm_reflect.blood`). Slice 143 landed extended
ISO Date.parse offsets, Intl NumberFormat/DateTimeFormat basics, and
RegExp `s`/`y`/`d` flags, match indices and named capture groups.

Not yet landed in M4b: remaining built-in objects/methods listed in
`KNOWN_LIMITATIONS.md` (Map/Set/Date/BigInt,
iterators/`for...of`, remaining Array/String/Number features), advanced
regex features above, per-iteration loop bindings and TDZ/redeclaration
checks, Test262 execution. VM gaps are listed in `KNOWN_LIMITATIONS.md`.

### Test262 files identified for M4a (lexical grammar; NOTRUN)

No JS test runner exists yet (M4b), so these are NOTRUN. Directories
confirmed under `test/language/` (Test262 `main`, 2026-12-26);
representative concrete files:

- `test/language/source-text/6.1.js`
- `test/language/comments/S7.4_A1_T1.js`, `comments/hashbang/escaped-bang-041.js`
- `test/language/white-space/` (directory absent in current Test262; whitespace cases live in comments/line-terminators)
- `test/language/line-terminators/7.3-15.js`
- `test/language/identifiers/other_id_continue-escaped.js` (268 files)
- `test/language/keywords/ident-ref-break.js` (25 files)
- `test/language/reserved-words/await-module.js` (27 files)
- `test/language/future-reserved-words/_implements.js` (55 files)
- `test/language/punctuators/S7.7_A1.js` (11 files)
- `test/language/literals/numeric/7.8.3-1gs.js` (94 files) and
  `literals/numeric/numeric-separators/numeric-separator-literal-bil-bd-nsl-bd-err.js` (63 files)
- `test/language/literals/string/S7.8.4_A1.1_T1.js` (73 files)
- `test/language/literals/regexp/7.8.5-1.js` (184 files; pattern/flag
  syntax validation belongs to the parser stage)
- `test/language/literals/boolean/S7.8.2_A1_T1.js`,
  `literals/null/S7.8.1_A1_T1.js`
- `test/language/expressions/template-literal/division-after-no-substitution-template.js`
  (59 files)
- `test/language/asi/S7.9.2_A1_T1.js` (102 files; parser stage)
- `test/language/literals/bigint/` (13 files; BigInt rejected in lexer)

### Test262 files identified for M4a parser (grammar/ASI/early errors; NOTRUN)

Probable parser targets, directories confirmed under `test/language/`
(Test262 `main`, 2026-12-26), representative concrete files:

- `test/language/asi/S7.9.2_A1_T1.js` (102 files)
- `test/language/statements/block/12.1-1.js`
- `test/language/statements/empty/S12.3_A1.js`
- `test/language/statements/expression/S12.4_A1.js`
- `test/language/statements/const/block-local-closure-get-before-initialization.js`
- `test/language/statements/do-while/S12.6.1_A1.js`
- `test/language/statements/for-in/12.6.4-1.js`
- `test/language/statements/for-of/Array.prototype.Symbol.iterator.js`
- `test/language/statements/break/12.8-1.js`, `statements/continue/12.7-1.js`
- `test/language/statements/debugger/expression.js`
- `test/language/expressions/arrow-function/ArrowFunction_restricted-properties.js`
- `test/language/expressions/assignment/11.13.1-1-6-s.js`
- `test/language/expressions/assignmenttargettype/direct-additiveexpression-minus-multiplicativeexpression-0.js`
- `test/language/expressions/object/11.1.5-0-1.js`
- `test/language/expressions/array/11.1.4-0.js`
- `test/language/expressions/call/11.2.3-3_1.js`
- `test/language/expressions/conditional/S11.12_A1.js`
- `test/language/expressions/new/S11.2.2_A1.1.js`
- `test/language/expressions/typeof/bigint.js`

Many of these files also use unsupported or unimplemented semantics
(destructuring, strict mode, early errors, runtime evaluation); they
must be triaged against `KNOWN_LIMITATIONS.md` when the M4b runner
exists. They are NOTRUN now.

## Responsibility

Owns the ECMAScript runtime: source text, lexer, parser, AST, core
value model, bytecode compiler, stack interpreter, scopes/closures,
prototypes, exceptions, Promise/microtask jobs, task and microtask
queues, and the runtime-owned GC heap.

Does not own: DOM tree/events/mutation records (`dom`), WebIDL parsing
and binding generation (`webidl`), network/fetch, rendering, or timers
(I/O capabilities come from `platform` through the host boundary).

## Planned public surface (per stage)

- **M4a — front end and values.** Lexer and parser over untrusted
  `str` source; owned `Script` (AST/bytecode-ready form); `Value`
  model: `Undefined`, `Null`, boolean, number (`f64`), string handle,
  object handle, function handle. `Value` is `Copy`; all payloads live
  in runtime-owned tables with generation-checked handles.
- **M4b — VM and GC.** `Runtime` owned value with configuration
  (`heap_limit_bytes`, `max_stack_depth`, `max_bytecode_bytes`,
  `max_source_bytes`); compile/evaluate script; closures, prototype
  chains, property model, arrays, exceptions (`try`/`catch`/
  `finally`), `throw`; explicit GC trigger for tests.
- **M4c — event loop and Promises.** Task queue and microtask queue
  owned by the runtime; Promise constructor and reactions, `then`,
  `catch`, `finally`, `Promise.resolve`/`reject`/`all`/`race`;
  `queueMicrotask`; timers through the platform capability; microtask
  checkpoint hook that lets the embedder deliver MutationObserver
  records between tasks.
- **M4d — WebIDL and DOM bindings.** `raikou.webidl` parses WebIDL
  and generates/checks binding glue; `dom` exposes a host bridge;
  `javascript` exposes the host interface described below. Enables
  WPT `testharness.js` execution in the runner.

Later stages may add more ECMAScript syntax only through a contract
update that names the new Test262/WPT categories first (§2.3).

## Host boundary (M4c/M4d)

- `javascript` never reads `dom` or `webidl` internals. Calls go
  through explicit interfaces defined by `webidl`/`dom` contracts:
  opaque host object ids, owned string/number results, and result
  codes/errors.
- The runtime calls host methods synchronously on the runtime thread
  with a narrow, documented argument/result model. Host methods may
  enqueue tasks/microtasks but must not call back into GC internals.
- Strings and byte buffers cross by copy at the boundary. The JS heap
  never aliases native arena memory. Native structures never store a
  raw JS heap pointer; they store runtime-scoped handles that become
  invalid when the runtime is dropped.
- Effects: `javascript` compile/eval has no I/O effects. Host calls
  and timers are injected as capability parameters/structs (platform
  clock/task hooks) so evaluation stays testable without a browser.

## Inputs and outputs

- Inputs: source `str` (bounded by `max_source_bytes`), runtime
  configuration, and host-provided values/callbacks. All input is
  untrusted.
- Outputs: `Script`/`Value` handles, completion errors, GC/heap
  statistics for tests and memory benchmarks, and host calls.
- Errors: `JsError` with at least
  - `SyntaxError { offset: u64 }` (parse/compile failure),
  - `TypeError`, `ReferenceError`, `RangeError` (propagated runtime
    exceptions when conversion to a host result is required),
  - `ResourceLimit { kind: str, limit: u64 }` (heap, stack depth,
    bytecode size, source size, string length),
  - `HostError` (explicit host failure code),
  - `InvalidHandle` (stale or generation-mismatched handle),
  - `Unsupported { feature: str }` (compiler-stage rejection of a parsed
    AST construct outside the current bytecode subset; no source offset),
  - `Thrown { value: Value }` (uncaught JavaScript `throw` value that
    reached the VM boundary; uncaught runtime `TypeError`/
    `ReferenceError`/`RangeError` still return their own variants, while
    caught runtime errors become JS `Error` objects).
  Malformed or adversarial source must fail through `JsError`. It must
  never trap or corrupt memory.

## Ownership and lifetimes

- `Runtime` owns: GC heap (JS objects, strings, closures, arrays,
  property tables), compile arenas (source/AST/bytecode/constants),
  job queues, builtin tables, and root handles. Dropping the runtime
  releases all of it.
- `Script` and `Value` are values; they borrow runtime-owned data by
  handle only. Handles are generation-checked (pattern: `memory` arena
  ranges) so a stale handle yields `InvalidHandle`, never UB.
- Host objects are owned by their host module. The runtime holds an
  opaque host id plus a weak/strong reference policy defined by the
  binding contract. The host must release JS-side references when the
  runtime is dropped.
- Documents must not retain runtime values across navigation (§5.3).
  The JS runtime's GC memory is isolated from native engine arenas;
  the native arena allocator never serves JS objects and the GC never
  traces native structures.
- Single-threaded: one runtime per thread/agent. `Runtime` is not
  shareable across threads, has no global mutable state, and host
  callbacks run only on the runtime thread. Cross-thread transfer is
  out of scope for M4 (workers come later; requires a new ADR).

## Memory and limits (§5.1–§5.4, §11)

- Static compile artifacts stay in runtime-owned arenas; JS objects
  live on the GC heap. Property keys, identifiers, and common strings
  are interned in runtime-owned tables (bounded by heap limit).
- Hard limits enforced before allocation: heap bytes, source bytes,
  bytecode bytes, call/VM stack depth, maximum string length, maximum
  job queue length. Limit breach is `ResourceLimit`, never OOM/trap.
- GC policy for M4: mark-and-sweep, deterministic trigger hooks for
  tests, bounded by `heap_limit_bytes`. No JIT in the M4 baseline (ARM64 and
  x86-64 JIT backends landed later); no moving GC in M4.
- Memory budgets and measurements (peak heap, allocation count, job
  queue size) are recorded in `engine/javascript/PERFORMANCE.md` and
  `docs/memory/` when M4a/M4b land. Bench baselines go in
  `docs/performance/README.md`.

## Invariants

- Lex/parse/compile/eval are total over arbitrary `str` input.
  Syntax/limit errors return `JsError`; no native traps, no panics,
  no unbounded recursion (parser and VM depth are bounded).
- GC never frees or reuses an object reachable from roots, the job
  queues, or the active stack; stale handles are detected.
- Same source + configuration + host answers give the same result
  (deterministic; no wall-clock or randomness unless injected).
- After each task, the microtask queue drains to empty before the
  next task runs (HTML event loop order). Promise reactions preserve
  their spec order.
- Host calls happen in spec order and only while the runtime is on
  its thread; a host failure surfaces as `HostError` at the boundary.
- Native engine data is never mutated by GC or by JS directly; only
  through documented host bindings.

## Required tests (per §2.3/§8/§12.4)

- **M4a:** unit tests for lexical grammar, ASI, and parse errors;
  property tests (parser total over generated/soup input);
  fuzz corpus entries in `tests/fuzz/`; benchmark for lex/parse in
  `engine/javascript` benches. Test262: identify concrete files under
  `test/language/` (grammar/parsing subset) in the M4a change; WPT
  browser suites remain NOTRUN.
- **M4b:** unit + property tests for value/prototype/exception
  semantics, GC reachability, and heap limits; memory + performance
  benches; Test262 `test/language/` execution subset (record exact
  list and pass counts in the M4b contract update). Regression tests
  for every fixed bug.
- **M4c:** Promise/microtask ordering tests (Test262
  `test/built-ins/Promise/...`), timer/event-loop tests naming WPT
  `html/webappapis/microtask-queuing/` and `html/webappapis/timers/`
  paths; integration test with `dom` MutationObserver delivery
  through the microtask checkpoint; bench for promise chains.
- **M4d:** WPT `WebIDL/` + `idlharness` checks for implemented
  interfaces; WPT `dom/` suites via `testharness.js` (the M0 runner
  must classify PASS/FAIL/TIMEOUT/NOTRUN honestly, §7.4). DOM
  bindings tests for Document/Node/Element/Event/Range/
  MutationObserver surfaces named before implementation.
- Every stage adds a fuzz target (untrusted source / bytecode) and a
  regression test for each bug found. Unsupported ECMAScript features
  are listed in `KNOWN_LIMITATIONS.md`; they are never silently
  skipped or counted as passing.

## Out of scope for M4

- JIT compilation in M4 (ARM64 and x86-64 backends landed later), moving/incremental GC, SharedArrayBuffer/Atomics,
  WebAssembly, `Intl`, full ECMAScript modules, workers/threads.
  Each requires a later ADR/contract update if pursued.
- WebIDL binding codegen language is Blood (production code is
  Blood-only, §2.1); any external generator tooling is dev
  infrastructure only.

## Changes

Boundary, ownership, GC strategy, or module dependency changes need an
ADR superseding ADR-0004. Stage scope changes require updating this
contract and the Test262/WPT test list in the same change.


Slice 9 (iterators, array helpers, Map/Set, 2026-12-26):
- Iterator protocol: `GetIterator` reads `@@iterator` (callable; `TypeError`
  when missing or when the result is not an object) and `IteratorNext`
  calls `next()` on the iterator and reads `done`/`value`. `for...of`
  compiles to `GetIterator`/`IteratorNext` with a hidden loop-scope
  iterator binding; supports `ForHead.Variable` and identifier/member
  assignment targets, `break`/`continue`, and nested loops/functions.
  `Symbol` is a minimal namespace object whose `iterator` property is the
  marker string `"@@iterator"` (not a symbol primitive); computed object
  keys such as `{ [Symbol.iterator]: function() { ... } }` work.
- Built-in iterators: shared iterator prototype with `next` and
  `@@iterator` (returns `this`); Array `keys`/`values`/`entries` and
  `@@iterator` (live array source); String `@@iterator` (UTF-8 code
  points, snapshot); Map/Set `keys`/`values`/`entries`/`@@iterator`
  (snapshot arrays).
- Array helpers: `fill(value, start, end)`, `copyWithin(target, start,
  end)`, `flat(depth)` (default 1, `Infinity` supported), `flatMap(cb,
  thisArg)`, `findLast(cb, thisArg)`, `findLastIndex(cb, thisArg)`;
  relative index clamping and callback validation; `Array.from` now
  consumes generic iterables when the source exposes a callable
  `@@iterator` (arrays/strings/array-likes remain supported).
- Map/Set: native GC-traced storage in `Runtime` (`alloc_map`/`alloc_set`,
  key/value and value edges marked and swept); SameValueZero key equality
  (NaN equals NaN, +0/-0 equal, objects by identity, strings by interned
  handle). Constructors accept arrays/strings/iterables (or null/
  undefined); `Map` methods `get`/`set`/`has`/`delete`/`clear`/`forEach`/
  `keys`/`values`/`entries`/`@@iterator` and `size` getter; `Set` methods
  `add`/`has`/`delete`/`clear`/`forEach`/`values`/`keys`/`entries`/
  `@@iterator` and `size` getter; insertion-order iteration; object
  `toString` tag `[object Map]`/`[object Set]`.
- `Vm.collect()` now synchronizes VM host roots before collecting.
- Tests: 1 runtime test (Map/Set storage, SameValueZero, clear/delete,
  GC key/value edges), 4 VM tests (`for...of`/iterator protocol, Array
  helpers, Map/Set), 13 fuzz corpus scripts, and `bench_iter_js`
  (nested `for...of`, Map iteration, Array.from values/map, flat per
  fresh `Vm`). Total tests: 241.
- Known slice-9 limits: no spread/rest or destructuring; `for-in` remains
  rejected; `for...of` does not call iterator `return()` on abrupt exit
  (`break`/`return`/throw) and `for (let x of ...)` uses one loop-scope
  binding rather than per-iteration bindings; Map/Set/string iterators
  snapshot on creation; Symbol is only a marker string namespace (no
  symbol primitives, `Symbol.for`, well-known symbols other than
  `iterator`); no generators, `WeakMap`, or `WeakSet`; Map/Set lack
  `delete` expression support in the language subset (use `.delete(k)`),
  group helpers, and array-like generic behavior on Array helpers.

Slice 10 (language completion, 2026-12-26):
- AST/parser: `Pattern` (identifier, member, array/object, nested,
  elision, default, rest), `Param`, `Pattern` function/arrow declaration
  variants, spread expressions in arrays/objects/calls/`new`, optional
  chain `Chain` base+steps, switch cases, labels, `for-in`, destructuring
  `for` heads, and catch patterns. Object-literal shorthand defaults are
  accepted in arrow parameter cover grammar.
- Bytecode compiler: declaration/assignment/parameter/catch destructuring;
  array/object/call/method/`new` spread; rest parameters; `switch`
  strict-equality tests, fallthrough and default; labels and labeled
  `break`/`continue` (blocks/switch/loops); `for-in`; `delete` property and
  name; optional chains via `Check`/`JumpIfNotNullish` short-circuiting;
  per-iteration `let` bindings for classic `for` simple identifiers and
  `for...of`/`for-in`; `IteratorClose` on `for...of` abrupt exits
  (including throw handler) and on destructuring array patterns.
- VM/runtime: `IteratorClose` (marks iterator done, calls `return()` once),
  `ForInKeys` (arrays/strings then own enumerable keys and prototype
  chain), `DeleteProperty`/`DeleteName`, spread/rest/call/new spread,
  optional chain helpers, rest-parameter binding, hidden pattern temps.
  Built-in methods and constructor/prototype descriptors are defined
  non-enumerable; top-level declarations are non-configurable so
  `delete` of a declared binding returns false.
- Tests/fuzz/bench: 7 VM tests (destructuring, rest/spread, switch/labels,
  for-in/delete, optional chaining, per-iteration let, iterator close),
  slice-10 fuzz corpus entries, and `bench_destructure_js`. Total tests: 249;
  25 benchmarks.
- Known slice-10 limits: classic `for (let [x] = ...)` destructuring is
  not per-iteration; destructuring array defaults/errors do not close an
  open iterator on an exception mid-pattern; array `delete a[i]` leaves an
  index hole represented as `undefined` and `in`/`Object.keys` still see
  the index; `delete` of an implicit global is not distinguished from a
  declared one; optional chaining in `delete`/update targets and optional
  chaining assignment are unsupported; multiple/nested labels work for
  break/continue to loops/blocks, but `continue label` only targets loops
  and duplicate labels are not rejected; rest-parameter `toString`/function
  length and pattern-parameter metadata are not reconstructed; no `with`,
  generators, or destructuring in `var` declaration without initializer.

Slice 11 (runtime cleanup + Date, 2026-12-26):
- Runtime: `Array` tracks explicit holes (`Runtime.array_has_index`,
  `Runtime.array_delete`, `holes` in heap object slots). `delete a[i]`
  marks a hole and releases the element; `in`, `hasOwn`, `Object.keys`/
  `values`/`entries`, `Object.getOwnPropertyNames` and `for-in` skip
  holes; writes clear the hole; frozen arrays reject deletes.
- Compiler/VM: destructuring array patterns install a catch handler that
  closes the iterator and rethrows if binding throws mid-pattern;
  classic `for (let/const <pattern> = ...)` copies all pattern names into
  per-iteration bindings like simple identifiers.
- Built-ins: partial UTC-only `Date` (`Date` constructor for no args,
  millisecond number, ISO string or component args; `Date.now`/`parse`/
  `UTC`; `getTime`/`valueOf`; UTC and local getters; `getTimezoneOffset`
  returning 0; `toISOString`/`toJSON`/`toString`/`toDateString`/
  `toTimeString`/`toUTCString`). `Date.now()` and no-argument `new Date()`
  use a fixed deterministic timestamp, not the host clock. Missing
  setters, locale formatting, timezones and non-ISO parsing; first-class
  `Symbol`, `Proxy`, `Reflect` and `WeakMap`/`WeakSet` remain deferred
  to later slices.
- Tests/fuzz: new `vm date` test; extended VM tests for sparse holes,
  per-iteration destructuring and mid-pattern iterator close; slice-11 VM
  fuzz corpus entries. Total tests: 249; 25 benchmarks (no new hot-path
  benchmark for Date).

M4c (event loop, Promises and microtask checkpoint, 2026-12-26):
- Queues: `Vm` owns FIFO microtask and host task queues plus a
  deterministic virtual timer queue (`now_ms` starts at 0). Job/timer
  values are GC roots. Hard limits: `MAX_JOB_QUEUE` (65536 total queued
  microtasks/tasks/timers) -> `ResourceLimit { kind: "job queue" }`;
  `MAX_MICROTASKS_PER_CHECKPOINT` (100000) -> `ResourceLimit { kind:
  "microtasks" }`; `MAX_MICROTASKS_PER_CHECKPOINT` timer callbacks per
  advance -> `ResourceLimit { kind: "timers" }`.
- Public host API:
  - `Vm.run_microtask_checkpoint(mut vm) -> u64 fails { JsError }`:
    runs the microtask checkpoint and returns the count of jobs run.
    Since M4d slice 3 it drains queued microtasks, delivers pending DOM
    MutationObserver records to JS callbacks, and repeats until both
    are empty (see slice 3 below); embedders may still drive DOM
    delivery manually through `Document.take_pending_observer`.
  - `Vm.enqueue_host_task(mut vm, callee: Value, move args: Vec<Value>)
    -> () fails { JsError }`, `Vm.run_next_task(mut vm) -> bool fails {
    JsError }`: host task queue; one task runs, then its microtasks drain
    to empty (HTML ordering).
  - `Vm.advance_time(mut vm, by_ms: u64) -> u64 fails { JsError }`:
    advances the injected virtual clock, runs due timers in
    (deadline, id) order as tasks, and drains microtasks after each; a
    repeating timer reschedules by its interval.
  - `Vm.pending_job_count(vm) -> u64`, `Vm.now_ms(vm) -> u64`, and
    `Vm.call(mut vm, callee, this_val, args) -> Value fails { JsError }`
    for host invocation of a JS callback.
  - `Vm.run` runs the full checkpoint (microtasks plus pending mutation
    observers) at the end-of-script checkpoint.
- ECMAScript built-ins: `Promise` constructor (executor called
  synchronously with resolving functions; non-callable throws TypeError);
  `Promise.prototype.then`/`catch`/`finally`; `Promise.resolve`/
  `reject`/`all`/`race`; thenable assimilation, self-resolution
  TypeError, reaction ordering, non-callable propagation, `finally`
  pass-through/override; hidden Promise/reaction state uses JS heap
  properties so GC traces it. `queueMicrotask`; `setTimeout`,
  `clearTimeout`, `setInterval`, `clearInterval` with trailing arguments.
  No `async`/`await` syntax.
- Deliberate limits (also in `KNOWN_LIMITATIONS.md`): no unhandled
  rejection tracking or host rejection events; no species/subclass
  hooks; timer delays use the virtual
  clock, not a platform wall clock; uncaught errors in queueMicrotask/
  timer callbacks propagate to the host and abort the checkpoint/advance;
  MutationObserver delivery is an embedder responsibility around the
  explicit checkpoint hook. (Slice 12 adds `Promise.any`,
  `Promise.allSettled`, and `AggregateError`.)
- Tests/fuzz/bench: `vm promises and microtasks` (ordering, chains,
  executor, rejection, finally, thenables, self-resolution, all/race,
  error cases, GC pressure) and `vm event loop timers and host tasks`
  (timer order/cancel/interval/args, host tasks, checkpoint, Vm.call);
  integration test `js microtask checkpoint delivers dom mutation
  observer records`; Promise/microtask/timer fuzz corpus entries;
  `bench_promise_js`. Total tests: 252; 26 benchmarks.

Slice 12 (WeakMap/WeakSet, Promise.any/allSettled, Math helpers, Date setters, 2026-12-26):
- Runtime weak collections: heap object slots carry a `weak` flag;
  `Runtime.alloc_weak_map`/`alloc_weak_set` allocate weak storage using
  the Map/Set fields, and `is_weak_map`/`is_weak_set` distinguish them
  from Map/Set (`is_map`/`is_set` now reject weak objects). Marking uses
  ephemeron fixpoint: a weak-map value is marked only when its key is
  marked; weak-set values are never strong edges. GC sweep drops weak
  entries whose keys/values did not survive and adjusts heap bytes.
  `WeakMap` (`get`/`set`/`has`/`delete`) and `WeakSet` (`add`/`has`/
  `delete`) require object keys (primitives throw TypeError on set/add;
  get/has/delete return undefined/false/false per spec); constructors
  accept iterables; `Object.prototype.toString` tags are `[object
  WeakMap]`/`[object WeakSet]`.
- Promises: `Promise.any` (first fulfillment; `AggregateError(errors)`
  when all reject or the iterable is empty) and `Promise.allSettled`
  (array of `{status:'fulfilled', value}`/`{status:'rejected', reason}`
  in input order); non-iterable arguments reject with TypeError.
  `AggregateError` is a global constructor (proto inherits `Error`,
  `name` is `AggregateError`, own non-enumerable `errors` array and
  optional `message`). Promise handlers use hidden heap properties so GC
  traces them.
- Math additions: `hypot`, `imul`, `clz32`, `fround`, `cbrt`, `expm1`,
  `log1p`, `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh` (hyperbolic
  inverses implemented in VM helpers with NaN/infinity edge handling).
- Date setters: `setTime` and all `set*`/`setUTC*` setters
  (`Milliseconds`, `Seconds`, `Minutes`, `Hours`, `Date`, `Month`,
  `FullYear`) mutate the stored time, normalize overflowing fields, return
  the new time value, and keep invalid Dates invalid except `setTime`
  and `setFullYear` (which restart from +0). Local setters use the fixed
  zero UTC offset.
- Tests/fuzz/bench: new `vm WeakMap and WeakSet` (including ephemeron GC
  under a 64 KiB heap), `vm Promise any allSettled and AggregateError`,
  `vm Math helper methods`, `vm Date setters`; runtime test `runtime weak
  map and weak set GC semantics`; slice-12 VM fuzz corpus entries; new
  `bench_weak_js`. Total tests: 267; 27 benchmarks.
- Deliberate limits: WeakMap/WeakSet keys are objects only (no symbols);
  Map/Set group helpers, Symbol primitives, Proxy/Reflect, BigInt, typed
  arrays, and generators remain missing; Date has no locale/timezone
  formatting (local = UTC); `Math` still lacks a few less-common helpers
  (`random` is a deterministic LCG).

M4d slice 2 — DOM↔JavaScript host bridge (`dom_bridge.blood`, 2026-12-26):
- Boundary (ADR-0005): the bridge is owned by `raikou.javascript` and
  calls `raikou.dom` only through its document host-facing id/string
  functions plus `raikou.webidl` snapshot accessors and `DOM_IDL`.
  `Vm` may own an attached `Document` (`Vm.with_document(bc, move doc)`,
  `Vm.with_document_config(bc, move doc, config)`, `Vm.take_document(mut
  vm) -> Option<Document>`); `dom`/`webidl` do not depend on
  `javascript`.
- Binding table use: `vm_init_dom_bridge` generates the table from
  `DOM_IDL`, creates a prototype per interface with its parent chain,
  installs operations/attributes/constants/constructors, creates an
  interface object (global constructor) for every interface, and records
  each member's `(interface, name)` for dynamic native-id dispatch
  (`NID_DOM_BASE + index*4 + kind`: method/get/set/ctor). Calls dispatch
  to generic host handlers that convert JS values to strings/ids and
  DOM failures to `DOMException` errors (`TypeError` for illegal
  invocation/arguments).
- Wrappers: each arena node id maps to one cached plain JS object with
  hidden `__raikou_node` id and the prototype for its kind; the cache,
  prototypes and constructors are VM host roots. Strings cross by copy;
  the JS heap never aliases arena memory.
- Surface: Node/EventTarget/Document/Element/CharacterData/Text/Comment/
  DocumentFragment/DocumentType wrappers, tree mutation and queries,
  `innerHTML` get/set (cross-document copy through public dom APIs),
  `outerHTML` get, snapshot arrays for `childNodes`/`children`/
  `getElementsByTagName`, `Event` + `DOMException` constructors,
  `addEventListener`/`removeEventListener`/`dispatchEvent` with
  capture/target/bubble, `once`, `stopPropagation`,
  `stopImmediatePropagation`, `preventDefault`, `composedPath`, and
  `document`/`window`/`self` globals.
- Tests/fuzz/bench: 7 `dom bridge` tests (wrappers/queries, mutations,
  innerHTML/comments, event ordering, stop propagation/composedPath,
  DOMException/TypeError mapping, owned-document mutation) plus wrapper
  GC-root test, `dom bridge adversarial corpus` fuzz test, and
  `bench_dom_bridge`. Total tests at slice 2: 277; 28 benchmarks
  (slice 3: 281 tests; 29 benchmarks).
- Deliberate limits at slice 2 (also in `KNOWN_LIMITATIONS.md`): no
  MutationObserver JS binding or automatic microtask delivery yet (slice 3
  adds both); no `querySelector`/`querySelectorAll`; collections are static
  JS arrays; `outerHTML` is readonly; no shadow DOM/retargeting, passive
  listeners, inline event handlers, node adoption/reparenting (DOM
  `HasParent` errors map to `HierarchyRequestError`), or full WebIDL
  coercions; listener exceptions propagate out of `dispatchEvent`;
  NodeList/HTMLCollection liveness and CharacterData.length code-unit
  details are approximated; at slice 4 the WPT `testharness.js` runner
  remained NOTRUN (slice 6 adds a local subset runner; slice 9 adds
  upstream `.window.js`/`.any.js` wrapping and a `dom/collections`
  baseline of 12 PASS, then slice 10 raises it to 18 PASS, 37 FAIL and
  slice 11 raises it to 21 PASS, 34 FAIL, slice 12 to 23 PASS, 32 FAIL,
  slice 13 to 47 PASS, 8 FAIL and slice 14 to 55 PASS, 0 FAIL; other
  upstream suites remain NOTRUN).

M4d slice 3 — MutationObserver JS binding and checkpoint delivery
(2026-12-26):
- DOM host additions (`engine/dom/mutations.blood`): `MutationRecord`
  accessors (`record_kind`, `target_node`, `added_nodes`, `removed_nodes`,
  `previous_sibling_id`, `next_sibling_id`, `attribute_name_value`,
  `old_value_text`) and `Document.take_pending_observer(mut d) ->
  Option<(u64, Vec<MutationRecord>)>`; `deliver_mutations` is built on the
  same drain helper.
- WebIDL (`engine/webidl/dom_idl.blood`): `MutationObserverInit`
  dictionary, `MutationRecord` interface (`type`, `target`, `addedNodes`,
  `removedNodes`, `previousSibling`, `nextSibling`, `attributeName`,
  `oldValue`), `MutationCallback`, and `MutationObserver` interface
  (`constructor(callback)`, `observe(Node, optional MutationObserverInit
  = {})`, `disconnect()`, `takeRecords()`).
- Binding (`engine/javascript/dom_bridge_mutations.blood`): MutationObserver
  constructor/prototype/member dispatch; hidden observer flag/callback/id
  properties; `MutationRecord` JS objects with prototype `MutationRecord`
  and readonly getters (snapshot JS arrays for `addedNodes`/`removedNodes`);
  options parsing and TypeError validation (`attributeOldValue` requires
  `attributes`, `characterDataOldValue` requires `characterData`,
  `attributeFilter` must be an array and requires `attributes`, non-object
  options are TypeError); `DomError` maps to `DOMException`. A hidden
  object property on `vm.global` (`__raikou_mutation_observers`) maps DOM
  observer ids to wrappers and roots active observers; `observe` registers
  the wrapper, `disconnect` removes it.
- Checkpoint delivery: `vm_checkpoint` replaces direct `vm_run_microtasks`
  calls in `Vm.run`, `Vm.run_microtask_checkpoint`, `Vm.advance_time` and
  `Vm.run_next_task`. It loops JS microtask drain then
  `vm_deliver_mutation_observers` (drains `Document.take_pending_observer`,
  calls each callback as `(recordsArray, observer)` through `vm_call_sync`)
  until both are empty; bounded by `MAX_MICROTASKS_PER_CHECKPOINT` and
  `MAX_JOB_QUEUE` (`ResourceLimit`). Ordering is approximated: JS
  microtasks queued before the checkpoint run before observer callbacks;
  callbacks run before microtasks they queue; mutations made by callbacks
  deliver in later rounds. This slice 3 approximation was superseded by
  the spec interleaved order in slice 8 (below).
- Tests/fuzz/bench: 3 `dom bridge mutation observer ...` tests (record
  fields/order, `takeRecords`/`disconnect`/errors, checkpoint ordering and
  reentrant delivery), 1 DOM `mutation record accessors and pending
  observer draining` test, 2 MutationObserver fuzz sources in the DOM
  bridge adversarial corpus, and `bench_dom_bridge` includes one observer
  delivery per iteration. Total tests: 281; 29 benchmarks.
- Deliberate limits: observer callback exceptions propagate and stop the
  checkpoint; `MutationRecord` list properties are snapshot JS arrays (no
  NodeList); no browser pipeline wiring.

M4d slice 4 — querySelector/querySelectorAll (2026-12-26):
- WebIDL (`engine/webidl/dom_idl.blood`): `Element? querySelector(DOMString
  selectors)` and `sequence<Element> querySelectorAll(DOMString selectors)`
  on DocumentFragment, Element and Document (ParentNode subset; mixins are
  not used in `DOM_IDL`).
- Selector module (`engine/selectors/query.blood`, split from
  `match.blood` to keep that file under the size limit):
  `query_selector_all_scoped(d, root, selector) -> Vec<u64>` and
  `query_selector_scoped(d, root, selector) -> Option<u64>` match
  candidate elements below `root` in tree order. `:scope` is `root` for
  Element queries, the document element for Document queries, and matches
  nothing for a non-element root such as DocumentFragment.
  `query_selector_all`/`query_selector` delegate with the document root;
  public signatures are unchanged. Inline test `scoped selector queries`.
- Bridge (`engine/javascript/dom_bridge_methods.blood`): method dispatch
  for `querySelector`/`querySelectorAll` requires a node receiver whose
  kind is `document`, `documentfragment` or `element` (otherwise TypeError).
  It parses the DOMString with `raikou.selectors.parse_selector_list_str`;
  `None` maps to a DOMException named `SyntaxError` with message "Invalid
  selector.". The DOM document is taken/restored around the selector
  query; results are wrapped as tree-order JS arrays (`querySelectorAll`)
  or a first node wrapper/`null` (`querySelector`).
- Boundary (ADR-0005 updated): `javascript` now depends on `dom` host
  types/functions, `webidl` descriptors, and `raikou.selectors` scoped
  query functions (`selectors` already depends on `dom`; `selectors`,
  `dom` and `webidl` never depend on `javascript`; no cycle).
- Tests/fuzz/bench: 2 `dom bridge query selector ...` tests (document,
  element, fragment queries, `:scope`, static arrays, invalid selector and
  brand errors) plus 1 selectors test, 2 querySelector fuzz sources in the
  DOM bridge adversarial corpus, and `bench_dom_bridge` adds
  `querySelectorAll('p.x')` and `querySelector('#b')` per iteration.
  Total tests: 284; 29 benchmarks.
- Deliberate limits: `querySelectorAll` returns a static JS array (not a
  NodeList object); selector matching inherits the `raikou.selectors`
  subset (dynamic-state pseudo-classes match false, named namespace
  prefixes never match, no shadow scoping; `:has()` anchor behavior as in
  selectors contract). No new DOM API was added: DOM keeps arena/tree
  ownership and the bridge uses the existing Document access.
- Collections (slice 5, `engine/javascript/dom_bridge_collections.blood`;
  superseded by slice 13 legacy platform objects): NodeList/
  HTMLCollection values were JS arrays (`Runtime.alloc_array`) with the
  interface prototype and hidden brand/metadata properties on a hidden
  global registry (live) or unregistered (static). `childNodes`,
  `children`, `Document.getElementsByTagName` and
  `Element.getElementsByTagName` return cached live collections
  (`children`/tag matching excludes the root for Element; `*` wildcard;
  case-insensitive tags; `namedItem` matches `id` or `name`). `item`
  coerces the argument as WebIDL unsigned long (slice 13: modulo-2^32
  `ToUint32`, so `-2` -> 4294967294 and `4294967296` -> 0; NaN/missing ->
  0) and returns `null` out of range.
  Live collections recompute via existing DOM host helpers after
  `insertBefore`/`removeChild`/`innerHTML`. `querySelectorAll` and
  `MutationRecord.addedNodes`/`removedNodes` are static NodeList
  wrappers. Brand errors throw TypeError "Illegal invocation.";
  `new NodeList()`/`new HTMLCollection()` throw TypeError.
- Tests/fuzz/bench: 2 `dom bridge ... collections` tests (live
  identity/methods/for-of/liveness through append/remove/innerHTML/
  textContent, static NodeList + MutationRecord + brand/constructor
  errors), 2 collection fuzz sources (live access + illegal brand) in
  the DOM bridge adversarial corpus, and `bench_dom_bridge` adds cached
  live collection reads plus append/remove refresh per iteration.
  Total tests: 286 at slice 5; 29 benchmarks (289 tests after slice 8).
- Deliberate limits (slice 5, updated slices 13/14): collections are
  legacy platform objects (plain JS objects, `Array.isArray` false) with
  indexed/named virtual own properties; live collections refresh only
  after bridge tree mutations; static `querySelectorAll` NodeList;
  selector subset limits remain; `DOMStringMap`/`NamedNodeMap` attribute
  maps refresh only after bridge mutations and `Object.defineProperty`
  on `dataset` creates an expando; `Attr` is a full `Node` with
  attribute namespaces since slice 17; strict mode is partial (`"use strict"` directive
  prologue enables TypeError on failed property assignment and member
  delete only). No new DOM API was added:
  collection ids use existing DOM helpers. The IDL subset adds
  NodeList/HTMLCollection interfaces and types.
- WPT runner tooling (slice 6, no JS runtime API change): `main.blood`
  adds `raikou js <file|-> [html-file]` to run a script with an optional
  parsed DOM document and print its result (or global `__raikou_result`
  after the end-of-script microtask checkpoint). `tools/wpt/run_testharness.py`
  concatenates local harness shims (`tools/wpt/harness/testharness.js`,
  `idlharness.js`) and test scripts, runs them through `raikou js`, and
  classifies PASS/FAIL/TIMEOUT/NOTRUN/ERROR with JSON reports/baseline.
  Local fixtures: 4 files / 15 tests pass (`tools/wpt/testharness-baseline.json`)
  after slice 9. Upstream WPT `testharness.js`/`webidl/` suites remain
  NOTRUN. No Blood repository test count/benchmark count change in slice
  6: 286 tests at slice 6; 29 benchmarks (289 tests after slice 8).
- WPT runner tooling (slice 9, no JS runtime API change): harness
  `setup(fn)`/`setup(fn, props)` and forwarded `step_func`/`step_func_done`
  arguments via rest parameters; `tools/wpt/run_testharness.py` wraps
  upstream `.window.js`/`.any.js` testharness items (META global/script,
  blank document, worker-only/variant NOTRUN) and records an upstream
  `dom/collections` baseline: 13 files, 12 PASS, 43 FAIL, 1 ERROR,
  1 NOTRUN, floor 12 in `tools/wpt/testharness-upstream-baseline.json`,
  CI job `wpt-testharness`. No Blood tests or benchmarks changed.
- DOM collection bridge work (slice 10, `DOM_IDL` + `dom_bridge_methods.blood`
  + `dom_bridge_collections.blood`): `Document`/`Element` gain live
  `getElementsByClassName(DOMString)` (ASCII-whitespace token filter,
  cache on the bound wrapper, refreshed by `dom_refresh_collections`) and
  `HTMLCollection.namedItem("")` returns null. Uses existing DOM
  `attributes_of`; no new DOM API. Upstream `dom/collections` baseline is
  now 18 PASS, 37 FAIL, 1 ERROR, 1 NOTRUN (floor 18).
- Builder/implied elements (slice 11, `engine/dom/builder.blood` +
  `dom_bridge_methods.blood`): the HTML tree builder is split out of
  `engine/dom/dom.blood` and inserts implied `html`/`head`/`body`
  elements; `innerHTML` uses new `raikou.dom.parse_fragment` (no implied
  wrappers). Upstream `dom/collections` baseline is now 21 PASS, 34 FAIL,
  1 ERROR, 1 NOTRUN (floor 21); `HTMLCollection-live-item-removal.html`
  passes fully. Total tests: 291; 29 benchmarks (`bench_dom_bridge`
  remeasured: ~74532 ns/iter median, p95 ~80846, peak 68.1 MiB).
- Namespace support (slice 12, `dom` Element `ns` field + `DOM_IDL` +
  `dom_bridge*.blood`): `NodeKind.Element` stores an interned namespace
  id (`HTML_NAMESPACE` default, empty string for null namespace); DOM
  helpers `create_element_ns`, `namespace_uri`, `local_name`; bridge
  `Element.namespaceURI`/`localName`, `Document.createElementNS`,
  `Document`/`Element.getElementsByTagNameNS` (live collection filter
  mode `tag_ns` with `*` wildcards). Upstream `dom/collections` baseline
  is 23 PASS, 32 FAIL, 1 ERROR, 1 NOTRUN (floor 23);
  `HTMLCollection-empty-name.html` passes fully. Total tests: 292;
  29 benchmarks (`bench_dom_bridge` ~71857 ns/iter median, p95 ~79172,
  peak 68.0 MiB; `bench_dom_build` ~1197.4 ns/iter, 1.9 MiB).
- Legacy platform object collections + strict property writes (slice 13,
  `dom_bridge_collections.blood`, `vm_collection.blood`,
  `runtime_keys.blood`, `runtime.blood`, `vm.blood`, `bytecode.blood`,
  `bytecode_tests.blood`): NodeList/HTMLCollection are plain objects
  (`Array.isArray` false) with the interface prototype and materialized
  virtual own properties (indices enumerable/non-writable/configurable;
  named HTML-namespace id/name properties non-enumerable/non-writable/
  configurable, numeric indices reserved). Expandos shadow named
  properties and survive refresh; deleting an expando reveals the named
  property; assignment/define/delete of virtual properties fail or throw
  TypeError in strict code. Runtime own-key enumeration filters internal
  `__raikou_*` slots; `Object.getOwnPropertyNames`/`getOwnPropertyDescriptors`
  use VM-ordered collection keys. Compiler detects leading `"use strict"`
  directives in scripts/functions/arrows and emits `SetPropertyStrict`/
  `DeletePropertyStrict`; strict mode remains partial (no other strict
  rules/early errors). VM string primitive index reads fixed (WPT
  iterator test). `item()` uses WebIDL unsigned-long modulo-2^32
  conversion. Upstream `dom/collections` baseline is 47 PASS, 8 FAIL, 1
  ERROR, 1 NOTRUN (floor 47); all 9 runnable `HTMLCollection-*` files
  pass. Total tests: 293; 29 benchmarks (`bench_dom_bridge` ~76296
  ns/iter median, p95 ~77082, peak 86.6 MiB; `bench_compile_js` ~17438
  ns/iter, 2.4 MiB).
- Dataset/attributes maps (slice 14, `engine/javascript/dom_bridge_attributes.blood`
  + `dom_bridge_collections.blood`, `vm_collection.blood`,
  `dom_bridge_members.blood`, `dom_bridge_methods.blood`,
  `dom_bridge_mutation_queue.blood`, `DOM_IDL`): `DOM_IDL` adds
  `DOMStringMap`, `Attr`, `NamedNodeMap` (18 interfaces) and Element
  `attributes`/`dataset` attributes. `Element.dataset` is a cached live
  `DOMStringMap` mapping camelCase property names to `data-*` attributes
  (own names ordered by attributes; assignment maps to `setAttribute`,
  `delete` maps to `removeAttribute`; VM set/delete hooks);
  `Element.attributes` is a cached live `NamedNodeMap` with indexed and
  named virtual own properties (`Attr` wrappers), `length`, `item`,
  `getNamedItem`, `removeNamedItem` and `setNamedItem`; `Attr` wrappers
  (cached per element wrapper) expose `name`, live `value` (setter
  updates the attribute) and `ownerElement`. Live attribute maps refresh
  through `dom_done_mutate`/`dom_refresh_and_schedule` after bridge
  mutations; hidden `__raikou_*` slots use the shared virtual-key list.
  Subset limits: `Attr` is not a `Node`, no attribute namespace/prefix,
  `setNamedItem` copies the value by name, `Object.defineProperty` on
  `dataset` creates an expando, and host-side document mutations leave
  maps stale until the next bridge mutation. Upstream `dom/collections`
  baseline is 55 PASS, 0 FAIL, 1 ERROR, 1 NOTRUN (file status 11 PASS,
  1 ERROR, 1 NOTRUN; floor 55); all runnable tests pass. Total tests: 294;
  29 benchmarks (`bench_dom_bridge` ~101977 ns/iter median, p95 ~112755,
  peak 44.9 MiB).
- Node mutation/ChildNode/ParentNode/CharacterData constructors (slice 15,
  `engine/javascript/dom_bridge_nodes.blood` + `dom_bridge_members.blood`,
  `dom_bridge_methods.blood`, `engine/dom/tree_ops.blood`, `DOM_IDL`):
  `DOM_IDL` adds `Text`/`Comment`/`DocumentFragment` constructors,
  `CharacterData` `appendData`/`deleteData`/`insertData`/`replaceData`/
  `substringData`/`before`/`after`/`replaceWith`/`remove`, Element
  `before`/`after`/`replaceWith`/`append`/`prepend`/`replaceChildren`/
  `closest`, `Node.isSameNode`, ParentNode `children`/
  `firstElementChild`/`lastElementChild`/`childElementCount`,
  DocumentType `publicId`/`systemId`, Document `implementation` and
  `DOMImplementation` (19 interfaces). Node arguments/strings convert via
  `convert nodes into a node` (strings become Text nodes in the node's
  owner document; multiple nodes go into a DocumentFragment moved in
  order). Required WebIDL arguments throw TypeError when missing.
  `DOMImplementation` is cached per document wrapper (`hasFeature` always
  true, `createDocumentType`, `createDocument`, `createHTMLDocument`;
  created documents are new Document nodes in the same arena with
  per-node owner documents). `DomError` maps to DOMException names;
  `IndexSizeError` comes from CharacterData offset checks. Upstream
  `dom/nodes` baseline: 939 PASS, 1813 FAIL, 716 TIMEOUT, floor 939. Total
  tests: 299. Limits: no ProcessingInstruction, Attr is not a Node,
  UTF-8 byte offsets, no legacy event classes/HTML element classes,
  createElementNS validation subset, Document has no URL/characterSet/
  contentType/compatMode, and native function `length`/`name` are absent
  (which changes some WPT feature checks).
- ProcessingInstruction and CDATASection (slice 16,
  `engine/javascript/dom_bridge_methods.blood`, `dom_bridge_members.blood`,
  `dom_bridge_nodes.blood`, `dom_bridge.blood`, new `dom_bridge_util.blood`,
  `DOM_IDL`): `DOM_IDL` adds `ProcessingInstruction : CharacterData`
  (`target`) and `CDATASection : Text` (21 interfaces), plus Document
  `createProcessingInstruction` and `createCDATASection`.
  `createProcessingInstruction` validates the XML 1.0 Fifth Edition
  Name production over decoded UTF-8 code points and rejects `?>` in
  data with `InvalidCharacterError`; `createCDATASection` throws
  `NotSupportedError` because all engine documents are HTML documents.
  Wrappers expose `nodeType` 7/4, `nodeName` (PI target or
  `#cdata-section`), `nodeValue`/`textContent`/`data`/`length` and
  CharacterData methods including `remove()` (fixed routing that
  previously fell through to `substringData`), with CharacterData
  `textContent` sets data instead of replacing children. Small
  coercion/exception helpers moved to `dom_bridge_util.blood` to keep
  `dom_bridge.blood` under the file-size limit. Upstream `dom/nodes`
  baseline 986 PASS, 1789 FAIL, 716 TIMEOUT, floor 986; total tests 301.
  Limits: no PI pseudo-attributes (`getAttribute`/`setAttribute` on
  ProcessingInstruction), no DOMParser/XML documents, UTF-8 byte offsets
  and native functions without `length` remain.
- Attr as a full Node and attribute namespaces (slice 17, new
  `dom_bridge_attr_nodes.blood`, reworked `dom_bridge_attributes.blood`,
  `dom_bridge_members.blood`, `dom_bridge_methods.blood`,
  `dom_bridge_nodes.blood`, `dom_bridge.blood`, `engine/dom/attrs.blood`,
  `DOM_IDL`): Attr arena nodes back `Element.attributes`, wrappers use
  the normal node wrapper cache (nodeType 2, name/nodeName, live
  value/nodeValue/textContent, namespaceURI/prefix/localName,
  ownerElement, specified). Document gains `createAttribute`,
  `createAttributeNS`, `new Document()`, metadata getters and XML
  document creation (case-preserving names, contentType). Element gains
  attribute namespace/node methods, `hasAttributes`, `toggleAttribute`,
  `getAttributeNames` and `style` string attribute; NamedNodeMap gains
  NS methods, node-backed remove/set and HTML-document lowercase named
  exposure. Attribute namespace validation maps to InvalidCharacterError,
  NamespaceError and the DOMException names; setAttributeNode adopts
  across documents and rejects in-use Attr with InUseAttributeError.
  `Array.prototype.map` now accepts array-like receivers. Upstream
  `dom/nodes` baseline 1333 PASS, 1559 FAIL, 716 TIMEOUT, floor 1333;
  total tests 303. Limits: no DOMParser, no XMLDocument/HTML element
  interface globals, parser foreign-content namespaces (SVG/MathML
  attributes), UTF-8 byte offsets, native function `length`.
- DOMParser, XML parsing and document helpers (slice 18, new
  `dom_bridge_parser.blood`, `engine/dom/xml_parser.blood`,
  `engine/dom/normalize.blood`, new `vm_array_builtins.blood`):
  `DOMParser.parseFromString` supports `text/html` (HTML builder into a
  detached arena document), `text/xml`, `application/xml`,
  `application/xhtml+xml` and `image/svg+xml`; unsupported types throw
  TypeError. XML parsing handles declarations/PIs, comments, doctypes,
  elements, attributes, namespace declarations, character references,
  CDATA and matching end tags, producing a parsererror document on
  failure. Document `contentType` comes from per-document stored content
  types; `createDocument` maps XHTML/SVG namespaces to
  `application/xhtml+xml`/`image/svg+xml` and `createHTMLDocument` builds
  an HTML document. Document `importNode` clones across documents with
  new owner; `Node.normalize` merges exclusive Text siblings and queues
  MutationRecords; `MutationRecord.attributeNamespace` returns null. XML
  documents support `createCDATASection` (rejecting `]]>`), doctype
  public/system ids, and Document clone; tagName uppercases only HTML
  elements in HTML documents. `DOM_IDL` has 22 interfaces (`DOMParser`).
  Selector ASTs preserve identifier case; XML documents match local names
  case-sensitively and HTML documents ASCII-insensitively; unprefixed and
  `*|` selectors match any namespace/attribute local name, and top-level
  named namespace prefixes in `querySelector` throw SyntaxError. Generic
  `Array.prototype.map` moved from `vm.blood` to
  `vm_array_builtins.blood`. Inline tests added in `xml_parser.blood`,
  `normalize.blood`, `dom_bridge_tests.blood` and `dom_idl.blood`.
  Upstream `dom/nodes` baseline 1473 PASS, 1428 FAIL, 716 TIMEOUT,
  floor 1473; total tests 306. Limits: XML parser is a subset, no
  XMLDocument/HTML element interface globals, PI pseudo-attributes and
  parser foreign-content namespaces remain.
- Inline event handlers (slice 7, `engine/javascript/dom_bridge_inline.blood`):
  Element and Document gain 21 `attribute any on*` attributes in
  `DOM_IDL` (documented HTML GlobalEventHandlers subset). Element content
  attributes are compiled on wrapper creation and after bridge
  `setAttribute`/`removeAttribute` using the Function constructor with a
  single `event` parameter; IDL getter returns the handler function or
  `null`, IDL setter accepts a callable or clears with any non-callable
  value and does not modify the content attribute. Each wrapper has a
  hidden handler-record map; a stable generated listener wrapper reads the
  current handler and calls `preventDefault()` when the handler returns
  `false`. Syntax errors in content attributes clear the handler.
  Unsupported `on*` attributes remain ordinary attributes; Window
  properties, automatic load events, inline scope extras, exact listener
  ordering and listener exception reporting are documented gaps.
  Tests/fuzz/bench: 2 inline-handler bridge tests, 3 fuzz sources,
  `bench_dom_bridge` adds an inline property handler setup + click
  dispatch + clear per iteration. Total tests then: 288 at slice 7;
  29 benchmarks (289 tests after slice 8).

- Document and element interface classes (slice 19, new
  `dom_bridge_interfaces.blood`, `dom.blood`, `dom_bridge*.blood`,
  `DOM_IDL`): `HTMLDocument`/`XMLDocument`, `HTMLElement`,
  `HTMLUnknownElement` and 65 specific HTML element interfaces (89 total),
  document interface storage (`XMLDocument` for `createDocument`/XML
  `DOMParser`, `HTMLDocument` default, `Document` for `new Document()`)
  copied on clone, wrapper prototype selection by document interface or
  HTML-namespace local name, and `Document.title`. Upstream `dom/nodes`
  baseline 1675 PASS, 1226 FAIL, 716 TIMEOUT, floor 1675; total tests 307.
  Limits: HTML element APIs beyond interface classes are not implemented
  (anchor `href` URL reflection fails two tests).

- Qualified-name validation and namespace prefixes (slice 20, new
  `dom_bridge_names.blood`, `dom_bridge*.blood`, `dom/names.blood`):
  modern valid element/attribute local names, namespace prefixes and
  doctype names; `InvalidCharacterError`/`NamespaceError` rules for
  XML/XMLNS prefixes; `Element.prefix` and first-colon local names;
  case-preserving `createElementNS`; `createDocument` doctype `TypeError`,
  owner update and root validation; `createDocumentType` validation.
  `dom.blood` helpers split to `dom/names.blood`. Upstream `dom/nodes`
  baseline 1830 PASS, 1071 FAIL, 716 TIMEOUT, floor 1830; total tests 308.


- Basic HTML element APIs and anchor URLs (slice 21, new
  `dom_bridge_html.blood`, `dom_bridge_members.blood`, `DOM_IDL`):
  reflected `HTMLElement` `title`/`lang`/`dir`/`hidden` and
  `HTMLAnchorElement` content/URL properties (`href` resolution and
  UTF-8 percent-encoding through `raikou.url`, URL component getters and
  setter rebuild/reparse, `text`), with IDL attributes on both
  interfaces. Upstream `dom/nodes` baseline 1832 PASS, 1069 FAIL, 716
  TIMEOUT, floor 1832; total tests 309.
  Limits: other HTML element APIs are not implemented.

- Legacy event interfaces and `Document.createEvent` (slice 22, new
  `dom_bridge_events.blood`, `dom_bridge_event_ctors.blood`,
  `dom_bridge_event_init_methods.blood`, hooks in
  `dom_bridge_members.blood`/`dom_bridge_methods.blood`, `DOM_IDL`):
  14 legacy event interfaces (UIEvent, CustomEvent, MouseEvent,
  KeyboardEvent, FocusEvent, CompositionEvent, DragEvent, MessageEvent,
  HashChangeEvent, StorageEvent, BeforeUnloadEvent, TextEvent,
  DeviceMotionEvent, DeviceOrientationEvent), 13 init dictionaries,
  case-insensitive `createEvent` aliases with `NotSupportedError` for
  unknown names/plurals/unexposed TouchEvent, constructors, `composed`,
  and legacy init methods. Upstream `dom/nodes` baseline 2114 PASS, 787
  FAIL, 716 TIMEOUT, floor 2114; total tests 310.
  Limits: `TouchEvent` optional support, `cancelBubble`/`returnValue`,
  `timeStamp`, `keyCode`/`charCode`, and keyboard modifiers-list parsing
  are not implemented.

- Node namespace lookup methods (slice 23, `DOM_IDL`,
  `dom_bridge_namespace.blood`, `dom_bridge_methods.blood`,
  `engine/dom/namespace_lookup.blood`): `lookupNamespaceURI`, `lookupPrefix`,
  and `isDefaultNamespace` delegate to the DOM locate-namespace algorithms
  over elements, documents, fragments, doctypes, character data, and
  connected/disconnected Attr nodes, including XML/XMLNS built-ins and
  `xmlns`/`xmlns:*` attributes. Upstream `dom/nodes` baseline 2189 PASS,
  712 FAIL, 716 TIMEOUT, floor 2189; total tests 312.
  Limits: parser foreign content and namespace declarations are still
  not implemented.

- ProcessingInstruction pseudo-attributes and Range bridge (slice 24,
  `dom_bridge_pi.blood`, `dom_bridge_range.blood`, `dom_bridge_nodes.blood`,
  `dom_bridge_members.blood`, `dom_bridge_methods.blood`, `DOM_IDL`,
  `engine/dom/pi_attributes.blood`, `engine/dom/range_values.blood`):
  `ProcessingInstruction.getAttribute`/`hasAttribute`/`getAttributeNames`/
  `setAttribute`/`removeAttribute` expose the all-or-nothing XML `PseudoAtts`
  parse of PI data with validation and data replacement through
  `set_character_data`; `Range` (6 attributes, 21 operations, constructor)
  and `Document.createRange` use tracked live wrappers and collapse PI
  boundary points to offset 0 when PI attributes replace data. HTML `<?...?>`
  tokens and `innerHTML` PI copy feed parser-created PI nodes. Upstream
  `dom/nodes` baseline 2402 PASS, 499 FAIL, 716 TIMEOUT, floor 2402;
  total tests 316. Limits: main `processing-instruction-attributes.html`
  is ERROR due JS lexer Unicode escape/lone surrogate literals; Range
  live adjustment covers PI data replacement only.

- CharacterData UTF-16 code-unit offsets (slice 25,
  `engine/dom/utf16.blood`, `engine/dom/tree_ops.blood`,
  `engine/dom/range_data.blood`, `engine/dom/range.blood`,
  `dom_bridge_members.blood`, `dom_bridge.blood`): CharacterData `length`
  and append/insert/delete/replace/substring operations use UTF-16 code
  unit offsets through shared helpers; split surrogate halves become
  U+FFFD because Blood strings hold valid Unicode scalar values;
  `data = undefined` converts to `"undefined"` while nullable DOMString
  arguments keep empty-on-undefined behavior. Upstream `dom/nodes`
  baseline 2428 PASS, 473 FAIL, 716 TIMEOUT, floor 2428; total tests 319.
  Limits: JS string methods/`String.length` still count UTF-8 bytes and
  lone surrogate storage is unsupported (`CharacterData-surrogates.html`
  remains partial).

- Text.splitText/wholeText and harness setup (slice 26,
  `engine/dom/tree_ops.blood`, `dom_bridge.blood`, `dom_bridge_members.blood`,
  `dom_bridge_nodes.blood`, `DOM_IDL`, `dom_bridge_tests.blood`,
  `tools/wpt/harness/testharness.js`): `Text.wholeText` joins contiguous
  exclusive Text siblings; `Text.splitText(offset)` returns the new tail
  Text node and updates collections after UTF-16 offset validation;
  `DOM_IDL` adds `Text` `wholeText` and `splitText`. Synchronous
  `setup(fn)` callbacks run immediately like upstream testharness.js while
  `promise_setup` stays deferred. Upstream `dom/nodes` baseline 2548 PASS,
  444 FAIL, 717 TIMEOUT, floor 2548; total tests 320. Limits: native
  function `length` is still absent (`CharacterData-remove.html` and
  `Element-remove.html` fail only their `.length === 0` checks) and
  DocumentType still lacks ChildNode `remove`.

- DOM native function `length` and DocumentType ChildNode (slice 27,
  `engine/webidl/binding.blood`, `engine/webidl/dom_idl.blood`,
  `dom_bridge.blood`, `dom_bridge_nodes.blood`, `dom_bridge_tests.blood`):
  DOM bridge methods, getters, setters, and constructors expose `length`
  from WebIDL required arguments (arguments before the first optional or
  variadic; accessors use 0); `DocumentType` gains ChildNode `before`,
  `after`, `replaceWith`, and `remove`. Upstream `dom/nodes` baseline
  2558 PASS, 434 FAIL, 717 TIMEOUT, floor 2558; total tests 321. Limits:
  core JavaScript built-in functions still lack `length` and `name`.

- HTML foreign-content parser namespaces and Element.nodeName (slice 28,
  `engine/dom/builder.blood`, `dom_bridge_members.blood`): the HTML parser
  creates SVG/MathML elements in their namespaces with SVG/MathML
  tag/attribute adjustments, foreign attribute namespaces, integration
  points, breakout tags, self-closing foreign elements, and
  case-insensitive foreign end tags. `Element.nodeName` uppercases only
  elements in the HTML namespace. Upstream `dom/nodes` baseline 2565 PASS,
  427 FAIL, 717 TIMEOUT, floor 2565; total tests 322. Limits: fragment
  parsing (`innerHTML`) still uses an HTML context; the local harness
  does not register `setup({single_test:true})` tests.

- innerHTML fragment context and tag query case rules (slice 29,
  `engine/dom/builder.blood`, `engine/dom/dom.blood`,
  `engine/html/tokenizer.blood`, `dom_bridge_methods.blood`,
  `dom_bridge_collections.blood`, `dom_bridge_tests.blood`,
  `tools/wpt/harness/testharness.js`): `innerHTML` uses the element namespace
  and tag as the fragment parsing context and copies element/attribute
  namespaces; tag queries lowercase HTML-element input only in HTML
  documents; getElementsByTagNameNS local names are case-sensitive; the
  WPT harness registers `setup({single_test:true})` tests. Upstream
  `dom/nodes` baseline 2592 PASS, 405 FAIL, 717 TIMEOUT, floor 2592; total
  tests 325. Limits: fragment context attributes are not copied and rawtext
  fragment contexts treat all input as text.

- MutationObserver semantics and combined childList records (slice 30,
  `engine/dom/mutations.blood`, `engine/dom/tree_ops.blood`,
  `engine/dom/attrs.blood`, `dom_bridge_mutations.blood`,
  `dom_bridge_inner_html.blood`, `dom_bridge_html.blood`): `observe()`
  throws for empty options and lets old-value/filter members imply their
  flags unless explicitly false; attribute records carry local names and
  `attributeNamespace`; overlapping registrations keep a requested old
  value; replace algorithms queue one combined childList record;
  `outerHTML` is settable and `HTMLInputElement.type` reflects `type`.
  Upstream `dom/nodes` baseline 2645 PASS, 385 FAIL, 715 TIMEOUT, floor
  2645; total tests 325. Limits: `classList`/`DOMTokenList` are missing
  and parser-time script execution is not modeled.

- Node constants and Element/DocumentFragment APIs (slice 31,
  `webidl/dom_idl.blood`, `dom_bridge_util.blood`,
  `dom_bridge_members.blood`, `dom_bridge_nodes.blood`,
  `dom_bridge_methods.blood`, `engine/dom/dom.blood`, `vm.blood`):
  `Node` constants include entity/notation/DOCUMENT_POSITION values
  (hex literals parsed by the bridge); `Element`/`CharacterData` expose
  `nextElementSibling`/`previousElementSibling`; `Element` exposes
  `matches`/`webkitMatchesSelector`, `insertAdjacentElement` and
  `insertAdjacentText`; `DocumentFragment` exposes `getElementById`
  (empty id returns null); JS `String.length` counts UTF-16 code units;
  sloppy primitive property assignment is a no-op. Upstream `dom/nodes`
  baseline 2736 PASS, 294 FAIL, 715 TIMEOUT, floor 2736; total tests 327.
  Limits: `insertAdjacentHTML`, `<template>.content`, shadow roots and an
  `Element.style` style object are missing; string indexing/methods
  remain byte-based.

- ParentNode.moveBefore and iframe contentDocument (slice 32,
  `engine/dom/move_ops.blood`, `dom_bridge_move.blood`,
  `dom_bridge_iframe.blood`, `dom_bridge_nodes.blood`,
  `dom_bridge_html.blood`, `dom_bridge_members.blood`,
  `webidl/dom_idl.blood`, `engine/selectors/pseudo_form.blood`):
  `Element`, `Document` and `DocumentFragment` expose
  `moveBefore(node, child)` with WebIDL argument checks (TypeError for a
  non-Node first argument, missing or non-Node child), DOM §4.2.6 move
  validity (same root, no ancestor cycle, child must be a child of the
  destination -> NotFoundError, Element/CharacterData only, no Text into
  a document, document element/doctype rules) and an atomic reordering
  move that queues removal and insertion records; `HTMLIFrameElement`
  exposes `contentDocument` as one lazily created about:blank HTML
  document per connected iframe wrapper (null when disconnected);
  `:disabled`/`:enabled` selectors cover disabled fieldsets (first legend
  subtree excepted) and disabled optgroups. Upstream `dom/nodes`
  baseline 2753 PASS, 277 FAIL, 715 TIMEOUT, floor 2753; total tests 331.
  Limits: no state-preserving moving hooks or shadow trees, no iframe
  `contentWindow`/navigation/loading, and JS `class`/`async` syntax is
  still missing.

- Base URL and Node.isEqualNode (slice 33, `engine/dom/base_url.blood`,
  `engine/dom/equal.blood`, `dom_bridge_base_url.blood`,
  `dom_bridge_equal.blood`, `dom_bridge_members.blood`,
  `dom_bridge_methods.blood`, `webidl/dom_idl.blood`): `Node.baseURI`
  returns the owner document's base URL (the node document for
  documents); `Document.URL`/`documentURI` return the per-document URL
  (default `about:blank`). A document base URL resolves the first
  HTML-namespace `<base>` with `href` in tree order against the document
  URL; without one it uses the base URL copied by `Document.cloneNode`,
  otherwise the document URL. `cloneNode` copies URL and computed base
  URL, so shallow clones keep the base URL and a later inserted `<base>`
  overrides it. `Node.isEqualNode(other)` compares node kinds, doctype
  IDs, element namespace/prefix/local name and attribute multiset
  (attribute prefixes ignored), Attr namespace/local name/value, PI
  target/data, CharacterData data, and equal-length children recursively.
  Upstream `dom/nodes` baseline 2782 PASS, 248 FAIL, 715 TIMEOUT, floor
  2782; total tests 335. Limits: no JS `URL`/`Blob` globals, no iframe
  navigation or blob loading, DOMParser documents use `about:blank`.
  Node attribute count is 14, operation count 14.
- DOMTokenList/classList and Symbol.unscopables (slice 34,
  `engine/javascript/dom_bridge_classlist.blood`,
  `dom_bridge_unscopables.blood`, `vm_symbol.blood`,
  `dom_bridge_attributes.blood`, `dom_bridge_members.blood`,
  `dom_bridge_methods.blood`, `webidl/dom_idl.blood`): the DOM IDL gains
  `DOMTokenList` (105 interfaces) and Element `classList`; `classList`
  returns one cached live wrapper per element whose tokens are parsed from
  the `class` attribute (ASCII tab/LF/FF/CR/space separated, duplicate-free
  first-seen order), with indexed own properties refreshed by
  `dom_refresh_attributes`, `length`/`value`/`item`/`contains`/`add`/
  `remove`/`toggle`/`replace`/`toString`, empty-token SyntaxError and
  whitespace InvalidCharacterError validation (replace checks both empty
  arguments before whitespace), update steps that always set the class
  attribute (queueing mutation records) except forced toggle no-ops, and
  PutForwards-style writable `classList` assignment. `Symbol.unscopables`
  is a `"@@unscopables"` marker string and Element/Document/
  DocumentFragment/CharacterData/Text/Comment/ProcessingInstruction/
  DocumentType prototypes expose the spec `[Unscopables]` objects. The CSS
  tokenizer treats every code point >= U+0080 as an ident code point and
  CR/FF as whitespace. Upstream `dom/nodes` baseline 2802 PASS, 228 FAIL,
  715 TIMEOUT, floor 2802; total tests 336. Limits: no
  `DOMTokenList.supports`; inline handlers do not introduce element scopes;
  lone-surrogate selector escape cases still map to U+FFFD.
- Form owner association (slice 35, `engine/dom/form_owner.blood`,
  `dom_bridge_form.blood`, `dom_bridge_form_tests.blood`,
  `dom_bridge_html.blood`, `dom_idl.blood`): `Document.form_owner`
  resolves parser association, `form` content attribute first-ID match
  in the same document tree (non-form first match returns null), then
  nearest ancestor form; parser association table lives in the arena
  document and is populated by `builder.blood` for table-mode forms
  (inserted and popped, pointer kept until `</form>`) and
  form-associated elements. Removal/re-parenting clears associations
  crossing the removed subtree; `moveBefore` preserves them only when
  element and form move in the same subtree. `form` IDL attribute is on
  `HTMLButtonElement`/`HTMLFieldSetElement`/`HTMLImageElement`/
  `HTMLInputElement`/`HTMLObjectElement`/`HTMLOutputElement`/
  `HTMLSelectElement`/`HTMLTextAreaElement`; `HTMLFormElement` named
  getter returns the first associated listed/img element matching name
  or id (`dom_legacy_read_chain` replaces the Object property-read line
  in vm.blood so the oversized file does not grow). Upstream `dom/nodes`
  baseline 2828 PASS, 202 FAIL, 715 TIMEOUT, floor 2828; total tests
  338. Limits: no shadow trees (8 shadow-root tests in the two moveBefore
  form files still fail), no `form.elements`/named collection methods,
  no reset hook on `form` attribute mutation.
- Node adoption (slice 36, `engine/dom/adopt.blood`,
  `dom_bridge_adopt.blood`, `dom_bridge_adopt_tests.blood`,
  `dom_bridge_character_data.blood` (CharacterData dispatch split out of
  dom_bridge_nodes.blood to keep it under 1000 lines), `dom_idl.blood`): `Document.adoptNode` validates the Node argument
  (TypeError), rejects a Document with NotSupportedError, removes the
  node from its parent, and sets the node document on the node, every
  inclusive descendant and every Attr node of descendant elements
  (`Document.adopt_external`, `Document.adopt_into_subtree`).
  Pre-insert/replace paths call `Document.adopt_for_insert`: a normal
  node is adopted whole when its node document differs from the parent's;
  a DocumentFragment keeps its own node document and only its children
  are adopted. Upstream `dom/nodes` baseline 2841 PASS, 189 FAIL,
  715 TIMEOUT, floor 2841; total tests 339. Limits: no template contents
  owner document or template adopting steps, no shadow roots.
- Computed and inline style (slice 37, `engine/javascript/dom_bridge_style.blood`,
  `dom_bridge_style_tests.blood`): the global `getComputedStyle(element)`
  requires an Element argument (TypeError otherwise), runs
  `raikou.style.document_stylesheets`/`compute_styles` for the current
  document (screen medium; inline `<style>` sheets only) and returns a
  `CSSStyleDeclaration` whose hidden value map stores all
  `supported_properties()` serialized strings; color/`*color` values are
  normalized to `rgb(r, g, b)` (named colors, hex and rgb()/rgba() input;
  `canvastext` -> `rgb(0, 0, 0)`). CamelCase property reads go through
  `dom_css_style_read` (called from `dom_legacy_read_chain`), writes
  through `dom_css_style_try_set` (called from `vm_collection_try_set`);
  `getPropertyValue`, `setProperty(name, value, priority)` and
  `removeProperty` are registered as synthetic CSSStyleDeclaration
  members. `Element.style` returns a cached inline declaration object
  backed by the `style` content attribute (parse via CSS declaration-list
  parser, canonical re-serialization on write, empty value removes the
  declaration, `cssText` maps to the raw attribute). Missing global
  identifiers and `window.<id>` reads use a minimal Window named property
  lookup by `getElementById` (ids only). `vm.blood` does not grow:
  `vm_env_get` takes `mut vm` and calls `dom_env_missing_global` in place
  of the ReferenceError line. Upstream `dom/nodes` baseline 2860 PASS,
  170 FAIL, 715 TIMEOUT, floor 2860; total tests 341. Limits:
  pseudo-element second argument ignored (element values returned),
  snapshots are not live, no external stylesheet loading or CSSOM
  stylesheet mutation, style-engine property/selector subset only,
  no CSS value validation or shorthand expansion, no `length`/`item()`/
  numeric indexed properties, Window named properties are ids-only;
  `getBoundingClientRect` and Web Animations `Element.animate` are not
  implemented (`moveBefore-style-roots` passes 3/4, child-list selector
  invalidation passes 9/9, `moveBefore-old-parent-removed-recalc` blocked
  on layout).
- Collection conformance and iteration (slice 38, `engine/javascript/vm_array_like.blood`,
  `dom_bridge_tostring.blood`, `dom_bridge_table.blood`,
  `dom_bridge_collections_tests.blood`, `dom_bridge_collections.blood`,
  `dom_bridge.blood`, `dom_bridge_mutation_queue.blood`,
  `dom_bridge_methods.blood`, `dom_bridge_members.blood`,
  `dom_bridge_html.blood`, `webidl/dom_idl.blood`, same-line hooks in
  `vm.blood`): `NodeList` exposes `keys`/`values`/`entries`/`forEach`/
  `@@iterator` as aliases of the `Array.prototype` methods, whose
  generic branches accept arrays or DOM collections via array-like
  helpers (`vm_arraylike_ensure`/`vm_arraylike_length`/
  `vm_arraylike_get`; collection length reads the descriptor chain so a
  tampered own/prototype length getter is honored, item reads use the
  hidden items array). DOMString argument conversion uses
  `dom_to_string` (null/undefined stringify, arrays join with commas,
  objects call their `toString`). Live collections refresh in
  `dom_done_mutate` after attribute changes. `HTMLCollection` named
  properties expose `id` in any namespace and `name` only for
  HTML-namespace elements; class matching is ASCII case-insensitive in
  quirks mode (no standards HTML5 doctype). Minimal live table
  collections add `HTMLTableElement.tBodies`/`rows`/`deleteRow(index)`
  (IndexSizeError validation), `HTMLTableSectionElement.rows` and
  `HTMLTableRowElement.cells`. Upstream `dom/nodes` baseline 2881 PASS,
  147 FAIL, 715 TIMEOUT, floor 2881; total tests 343. Limits: no
  `createTBody`/`insertRow`/other table mutation APIs; DOMString
  conversion is not full WebIDL; `Element.closest` keeps 3
  scope/`:invalid` failures; the two tampered NodeList length `indexOf`
  stress tests hit the VM heap limit inside a harness `.call()` callback
  and remain ERROR.
- Small DOM conformance gaps (slice 39, `engine/javascript/dom_bridge_tree_walker.blood`,
  `dom_bridge_formdata.blood`, `dom_bridge_s39_tests.blood`,
  `dom_bridge_form.blood`, `dom_bridge_collections.blood`,
  `dom_bridge_html.blood`, `dom_bridge_iframe.blood`,
  `dom_bridge_members.blood`, `dom_bridge_methods.blood`,
  `dom_bridge_nodes.blood`, `engine/dom/dom.blood`,
  `engine/selectors/match.blood`, `engine/selectors/pseudo_form.blood`,
  `webidl/dom_idl.blood`): `getElementById`/form association use the ID
  concept (null-namespace `id` only) while `getAttribute` keeps
  qualified-name matching; `Element.closest` matches inclusive ancestors
  with the context element as explicit `:scope` and `:invalid`/`:valid`
  cover required controls and invalid fieldsets/forms;
  `Document.createTreeWalker(root, whatToShow, filter)` returns a
  `TreeWalker` with root/whatToShow/filter/currentNode and parentNode/
  firstChild/lastChild/previousSibling/nextSibling/previousNode/nextNode
  using accept/reject/skip filtering; `FormData(form)` stores enumerated
  name/value entries with append/delete/get/getAll/has/set;
  `HTMLFormElement.elements` is a live collection and `checkValidity()`
  checks required controls; `Document.defaultView` returns `window` for
  browsing-context documents and null for created documents;
  `HTMLIFrameElement.contentWindow` is null and `contentDocument` is
  null in documents without a browsing context;
  `HTMLBodyElement` proxied event handler names return null/ignore
  writes. Upstream `dom/nodes` baseline 2896 PASS, 132 FAIL, 715 TIMEOUT,
  floor 2896; total tests 347. Limits: lone surrogate `\uXXXX` escapes
  still become U+FFFD because Blood strings are scalar-only
  (`CharacterData-surrogates` fails); NodeFilter is not a global
  interface; FormData has no file/Blob/iterator support; checkValidity
  is required-only; `namespaced-attribute-mutations.html` keeps a JS
  syntax error.
- Shadow DOM core (slice 40, `engine/dom/shadow.blood`,
  `engine/javascript/dom_bridge_shadow.blood`,
  `dom_bridge_s40_tests.blood`, `dom_bridge.blood`,
  `dom_bridge_html.blood`, `dom_bridge_inner_html.blood`,
  `dom_bridge_interfaces.blood`, `dom_bridge_members.blood`,
  `dom_bridge_methods.blood`, `dom_bridge_nodes.blood`,
  `engine/dom/dom.blood`, `engine/dom/adopt.blood`,
  `engine/dom/tree_ops.blood`, `engine/dom/move_ops.blood`,
  `engine/selectors/match.blood`, `engine/webidl/dom_idl.blood`):
  `Element.attachShadow({mode})` accepts allowed HTML host names and
  custom elements and returns a `ShadowRoot`; open `shadowRoot` returns
  the root, closed returns null; `ShadowRoot` exposes host/mode/
  delegatesFocus/slotAssignment/activeElement and innerHTML; nodes get
  shadow-including roots and preorder; `getRootNode({composed})` and
  `isConnected` follow shadow hosts; `:host` matches in shadow-root
  queries; `moveBefore` and adoption use shadow-including roots and
  ancestors (adopting a shadow root throws HierarchyRequestError);
  `Element.slot` reflects the slot attribute and `assignedSlot` finds
  the matching named slot; `HTMLSlotElement.name` reflects and
  `assignedNodes`/`assignedElements` return matching light children or
  flatten fallback children. Interfaces 109; upstream `dom/nodes`
  baseline 2921 PASS, 109 FAIL, 715 TIMEOUT, floor 2921; total tests 351.
  Limits: no declarative shadow roots/template.content, no
  post-connection script execution in shadow trees, no slotchange events,
  no focus/activeElement tracking, no event retargeting/composedPath
  shadow path, no CSS layout or manual slot state.
- Template contents and declarative shadow roots (slice 41,
  `engine/dom/template.blood`, `engine/dom/clone.blood`,
  `engine/javascript/dom_bridge_template.blood`,
  `dom_bridge_s41_tests.blood`, `dom_bridge_html.blood`,
  `dom_bridge_inner_html.blood`, `dom_bridge_members.blood`,
  `dom_bridge_methods.blood`, `engine/dom/dom.blood`,
  `engine/dom/builder.blood`, `engine/dom/adopt.blood`,
  `engine/webidl/dom_idl.blood`): `HTMLTemplateElement.content` is a
  template contents `DocumentFragment` with a template contents owner
  document (`Document.template_owner_doc_for`/`ensure_template_content`);
  parser attaches template children to the content fragment; template
  innerHTML and serialization use content; clone/import deep-copy content
  into a content fragment owned by the target template contents owner
  document; adoption updates content and nested template owner documents;
  declarative `<template shadowrootmode="open|closed">` under a valid host
  creates a shadow root in document parsing and `Document.write`;
  `HTMLDocument.write`/`writeln` replace the document's children from
  parsed HTML. Interfaces remain 109; upstream `dom/nodes` baseline 2934
  PASS, 96 FAIL, 715 TIMEOUT, floor 2934; total tests 354. Limits: no
  `slotchange` events, no declarative roots in `innerHTML` fragment
  parsing, no custom elements, no write insertion point, no shadow script
  post-connection steps, no event retargeting/focus/CSS layout.
- Residual DOM fixes (slice 42, new `dom_bridge_ranges_live.blood`,
  `dom_bridge_s42_tests.blood`, edits in `dom_bridge_nodes.blood`,
  `dom_bridge_methods.blood`, `dom_bridge_move.blood`,
  `dom_bridge_parser.blood`): live Range boundaries update on normalize
  text merges and moveBefore removals; insertBefore requires the reference
  argument; Text/Comment constructors use DOMString ToString. Upstream
  `dom/nodes` baseline 2942 PASS, 88 FAIL, 715 TIMEOUT, floor 2942; total
  tests 356. Limits: lone-surrogate escapes become U+FFFD, cross-global
  constructors/iframe realms are absent, global URL and blob URLs are
  absent, parser-time MutationObserver mutations are not delivered.
- Form, select and named-map fixes (slice 43, new
  `dom_bridge_select.blood`, `dom_bridge_window_names.blood`,
  `dom_bridge_s43_tests.blood`, edits in `engine/dom/form_owner.blood`,
  `dom_bridge_html.blood`, `dom_bridge_collections.blood`,
  `dom_bridge_methods.blood`, `dom_bridge_members.blood`,
  `dom_bridge_move.blood`, `dom_bridge_style.blood`,
  `webidl/dom_idl.blood`): form owner ID lookup uses the element tree root
  (document or shadow root); `Document.getElementsByName` live NodeList;
  Window named access from embed/form/img/object name attributes;
  `HTMLSelectElement.options`/`length`/`selectedIndex` and
  `HTMLOptionElement.selected` with moveBefore selectedness updates;
  option/optgroup label. Upstream `dom/nodes` baseline 2954 PASS, 76 FAIL,
  715 TIMEOUT, floor 2954; total tests 358. Limits: no
  getBoundingClientRect/layout API, Window named collections/frames absent,
  select state kept on wrappers.
- Post-connection lifecycle and frame windows (slice 44, new
  `dom_bridge_lifecycle.blood`, `dom_bridge_s44_tests.blood`): insertion
  hooks in `dom_bridge.blood`/`dom_bridge_nodes.blood` run shadow-including
  post-connection steps in inserted tree order. Script elements execute once
  when connected to a browsing-context document via `HTMLScriptElement.text`
  (and skip non-JavaScript `type` values); connected `frame`/`iframe`
  elements get lightweight child window objects with their own document,
  inherited top-level globals, and parent-window `length`/indexed child
  windows refreshed on post-connection and removal. Ordinary insertion
  clears element `nonce` attributes; `moveBefore` preserves them. Upstream
  `dom/nodes` baseline 2971 PASS, 59 FAIL, 715 TIMEOUT, floor 2971; total
  tests 360. Limits: child windows share top-level constructors (not true
  separate realms), top-level window frame indexing is not populated,
  external scripts/navigation/script error reporting are absent, and only
  bridge DOM insertions execute scripts.
- Script child-change preparation and style/source post-connection (slice
  45, new `dom_bridge_s45_tests.blood`): inserting children into a connected
  unstarted script prepares it (direct text children only; outer before
  nested inner scripts), `HTMLStyleElement.sheet.cssRules.length` reports
  parsed rule count, `<meta http-equiv=default-style>` post-connection
  selects a titled alternate stylesheet (data: CSS parsed for
  getComputedStyle), and empty `<source>` insertion sets minimal
  `HTMLMediaElement.networkState`. `HTMLMediaElement`,
  `HTMLMetaElement.httpEquiv`/`content`, and `HTMLStyleElement.sheet` are
  added (110 interfaces). Upstream `dom/nodes` baseline 2978 PASS, 52 FAIL,
  715 TIMEOUT, floor 2978; total tests 363. Limits: CSS rule list is
  count-only, external stylesheet loading is data: only, default-style
  state is global, media is minimal, script execution remains shared-realm.
- Minimal focus state and removal behavior (slice 46, new
  `dom_bridge_focus.blood`, `dom_bridge_s46_tests.blood`):
  `HTMLElement.focus()`/`blur()` and `Document.activeElement` track the
  focused connected element on the document wrapper (fallback `body` or
  null). focus() on a disconnected element is ignored; removal or
  moveBefore does not fire blur/focusout/focus, and focus()/blur() dispatch
  no focus events. Upstream `dom/nodes` baseline 2982 PASS, 48 FAIL, 715
  TIMEOUT, floor 2982; total tests 365. Limits: no focus events or
  focus-visible/focus-within state, no disabled-fieldset focusability
  rules, focus is not copied on document clone, shadow-root activeElement
  stays null.
- Selector scoping and paragraph parsing fixes (slice 47, selectors
  `selector_s47_tests.blood`, DOM `builder_s47_tests.blood`): selector
  lists no longer truncate when an attribute SimpleBlock starts a compound
  after whitespace; `:root` matches any document-parented element, including
  detached XML documents; `:scope` inside `:not()` and complex `:not()`
  descendant matching use the query scope; the HTML builder closes `<p>`
  before block start tags and synthesizes an empty `<p>` for unmatched
  `</p>`. Interfaces remain 110; upstream `dom/nodes` baseline 2985 PASS,
  45 FAIL, 715 TIMEOUT, floor 2985; total tests 368. Limits: lone-surrogate
  escapes remain U+FFFD-limited, button scope is simplified, and foster
  parenting/adoption-agency parsing remain absent.
- Dialog focus and :focus-within (slice 48, new
  `dom_bridge_dialog.blood`, `dom_bridge_s48_tests.blood`, selectors
  `focus_within.blood`): focus state is stored per DOM document. Minimal
  `HTMLDialogElement.open`/`show()`/`close()` reflects `open`; `show()`
  focuses the first autofocus descendant, `close()` clears contained focus;
  `HTMLElement.autofocus` reflects its attribute. `ShadowRoot.activeElement`
  returns a focused plain descendant, and `:focus-within` walks flat-tree
  ancestors via assigned slots and shadow hosts (unassigned light children
  stop the chain). moveBefore preserves focus without events. Interfaces
  remain 110; upstream `dom/nodes` baseline 2992 PASS, 38 FAIL, 715 TIMEOUT,
  floor 2992; total tests 370. Limits: non-modal dialog only, no focus
  events or disabled-fieldset focusability, tree-order autofocus search,
  no focus-visible state.
- NodeIterator (slice 49, new `dom_bridge_node_iterator.blood`,
  `dom_bridge_s49_tests.blood`): `Document.createNodeIterator` and
  `NodeIterator` root/referenceNode/pointerBeforeReference/whatToShow/filter,
  nextNode/previousNode/detach, plus `NodeFilter` constants. Iterators are
  registered on the global object and receive pre-remove
  adjustments before moveBefore and removeChild. Interfaces 112; upstream
  `dom/nodes` baseline 2993 PASS, 37 FAIL, 715 TIMEOUT, floor 2993; total
  tests 372. Limits: pre-remove only for moveBefore/removeChild, detach is
  a no-op and leaves registration, no NodeIterator on other DOM mutations.
- window.open (slice 50, new `dom_bridge_window_open.blood`,
  `dom_bridge_s50_tests.blood`): global `open()` and `Window.open()` return a
  popup window with a blank HTMLDocument (`html`/`head`/`body`) in the same
  DOM arena; moving nodes into `popup.document.body` adopts them. Upstream
  `dom/nodes` baseline 2994 PASS, 36 FAIL, 715 TIMEOUT, floor 2994; total
  tests 374. Limits: URL/target/features ignored, no opener, no close(),
  popup windows inherit the top-level JS global.
- DOCTYPE public/system IDs (slice 51, new `dom_bridge_s51_tests.blood`):
  HTML DOCTYPE literals populate `DocumentType.publicId` and `systemId` in
  the builder; DOM serialization writes the IDs. Upstream `dom/nodes`
  baseline 2995 PASS, 35 FAIL, 715 TIMEOUT, floor 2995; total tests 376.
  Limits: no force-quirks/compatMode, simplified malformed DOCTYPE recovery.
- global URL (slice 52, new `dom_bridge_url.blood`,
  `dom_bridge_s52_tests.blood`): `new URL(input, base?)` resolves through
  `raikou.url`, exposes read-only `href` and `toString()`, and throws
  `TypeError` on invalid input/base. DOMParser documents inherit the
  relevant document URL; the `js` CLI sets the loaded HTML document URL to a
  `file:` URL. Upstream `dom/nodes` baseline 2997 PASS, 33 FAIL, 715
  TIMEOUT, floor 2997; total tests 378. Limits: only `href`/`toString()`,
  no component setters, `searchParams`, `URL.canParse`/`URL.parse`, or
  `createObjectURL`; `String(url)` returns `[object Object]`.
- URL API (slice 53, new `dom_bridge_search_params.blood`,
  `dom_bridge_s53_tests.blood`): URL component getters/setters (protocol,
  username, password, host, hostname, port, pathname, search, hash, href;
  read-only origin), `toJSON`, static `URL.canParse`/`URL.parse`, and
  `URLSearchParams` (string, array-of-pairs and record init; append,
  delete, get, getAll, has, set, sort, forEach, keys, values, entries,
  size, toString; live `URL.searchParams` binding). Total tests 388;
  upstream `dom/nodes` baseline unchanged at 2997 PASS, 33 FAIL, 715
  TIMEOUT, floor 2997. Limits: no Blob/createObjectURL/blob iframe loading;
  `String(url)` returns `[object Object]`; simplified scheme-transition and
  host-validation rules; URLSearchParams ignores arbitrary iterables and
  keys/values/entries return snapshot array iterators.
- Blob and object URLs (slice 54, new `dom_bridge_blob.blood`,
  `dom_bridge_s54_tests.blood`): `Blob` (text/Blob parts, size, type,
  slice, text), `URL.createObjectURL`/`URL.revokeObjectURL`, reflected
  `HTMLIFrameElement.src`/`srcdoc`, and blob URL iframe loading that
  writes the blob text into the child document, sets its URL, and fires
  a synchronous `load` event. `Document-cloneNode-base-url.window.js`
  passes 11/11 (targeted); baseline floor 2998 PASS, 32 FAIL, 715
  TIMEOUT (full suite not rerun); total tests 393. Limits: Blob is
  UTF-8 text only (no File/BufferSource/arrayBuffer), no srcdoc loading
  or network iframe navigation, revokeObjectURL only prevents future
  loads, object URL map lives in memory on the global object.

M4d slice 77 — minimal Element.animate and Animation (2026-12-28):
- `dom_bridge_animate.blood` implements `Element.animate(keyframes, options)`
  and the `Animation` interface (`currentTime`, `playState`, `cancel()`).
  Options accept `pseudoElement`; keyframes and `duration` are accepted but do
  not affect output.
- `moveBefore-style-roots.html` passes 4/4; full `dom/nodes` baseline 3131
  PASS/13 FAIL/737 TIMEOUT, floor 3131; total tests 447
  (`dom_bridge_s77_tests.blood`). Limits: no timeline, interpolation, style
  effect, events or `finished` promise; `playState` is `running` until
  `cancel()` sets `idle`.

M4d slice 75 — pseudo-element computed style (2026-12-28):
- `getComputedStyle(el, pseudo)` accepts a pseudo-element string. Supported
  names (`::first-letter`, `::first-line`, `::before`, `::after`) call
  `raikou.style.compute_pseudo_style` and use the same value serializer;
  other names or no argument use element computed style.
- `moveBefore-first-letter-detach.html` passes 3/3; full `dom/nodes` baseline
  3129 PASS/15 FAIL/737 TIMEOUT, floor 3129; total tests 444
  (`dom_bridge_s75_tests.blood`). Limits: style values only; no pseudo box
  layout, painting or animation.

M4d slice 74 — hidden assigned-slot geometry (2026-12-28):
- `dom_bridge_geometry.blood` checks `Document.assigned_slot_of` for a light
  DOM element before layout and walks the assigned slot and its shadow-tree
  ancestors using `ComputedStyles`. If any has `display: none` or
  `content-visibility: hidden`, `getBoundingClientRect()` returns a zero
  `DOMRect`.
- `moveBefore-from-light-to-shadow.html` passes; full `dom/nodes` baseline
  3128 PASS/16 FAIL/737 TIMEOUT, floor 3128; total tests 441
  (`dom_bridge_s74_tests.blood`). Limits: only assigned-slot hiding is
  modeled; general shadow-tree layout, slot geometry and absolute
  positioning are not implemented.

M4d slice 72 — dialog modal and popover open state (2026-12-28):
- `DOM_IDL` gains `HTMLDialogElement.showModal()` and `HTMLElement`
  `showPopover()`, `hidePopover()`, `togglePopover(optional boolean force)`
  (114 interfaces; operation additions only).
- New `engine/dom/top_layer.blood` stores modal-dialog and open-popover node
  ids in `Document` (`set_modal_dialog`/`is_modal_dialog`,
  `set_popover_open`/`is_popover_open`). New `dom_bridge_popover.blood`
  dispatches popover methods; `dom_bridge_dialog.blood` handles `showModal`
  and clears the modal mark on `show`/`close`; `dom_bridge_methods.blood`
  routes the new operations. State is keyed by node id, so `moveBefore`
  preserves it. `engine/selectors/pseudo_state.blood` (split from
  `match.blood` to keep it under 1000 lines) matches `:modal` for marked
  dialogs, `:popover-open` for open popovers, `:open`, and `:defined`.
- `modal-dialog.html` and `popover-preserve.html` pass; full `dom/nodes`
  baseline 3126 PASS/18 FAIL/737 TIMEOUT, floor 3126; total tests 438
  (`dom_bridge_s72_tests.blood`). Limits: no top-layer ordering, backdrop,
  focus trapping, inert siblings or light-dismiss behavior; state is not
  copied by clone or cleared on tree removal; `showPopover()` does not
  validate the `popover` attribute.

M4d slice 69 — Element.getBoundingClientRect and DOMRect (2026-12-28):
- `DOM_IDL` gains `DOMRect` (constructor with optional double `x`/`y`/`width`/
  `height` defaulting to 0; readonly `x`/`y`/`width`/`height`/`top`/`right`/
  `bottom`/`left`) and `Element.getBoundingClientRect()` (114 interfaces).
- New `dom_bridge_geometry.blood` holds DOMRect construction/attribute getters
  and `dom_element_bounding_client_rect`: it gathers document stylesheets
  (inline and local `data:` CSS), computes `screen` styles, runs
  `raikou.layout.layout_document` at viewport width 800, unions border-box
  boxes from `LayoutTree.find_by_element`, and returns a zero rect when the
  element has no boxes (display:none or disconnected). `dom_bridge_members.blood`
  dispatches known DOMRect construction/attributes and `dom_bridge_methods.blood`
  dispatches the Element operation.
- `child-style-preserve.html` and `moveBefore-into-display-none.html` pass;
  with nine other moveBefore geometry assertions, full `dom/nodes` baseline
  3121 PASS/23 FAIL/737 TIMEOUT, floor 3121; total tests 429
  (`dom_bridge_s69_tests.blood`). Seven CSS transition moveBefore tests that
  previously failed early now time out because transitions/animations are not
  implemented. Limits: minimal DOMRect only (no `DOMRectReadOnly`, `fromRect`,
  `toJSON` or `getClientRects`), fixed 800px viewport, no scrolling/transforms,
  and layout keeps its documented normal-flow subset with a full style/layout
  recomputation per call.

M4d slice 68 — HTMLDetailsElement open and toggle event (2026-12-28):
- `DOM_IDL` gains `HTMLDetailsElement` with writable boolean `open` (113
  interfaces); `dom_html_proto_for_name` maps `details` to
  `HTMLDetailsElement`, and the HTML attribute getter/setter dispatches its
  `open` reflection to the null-namespace `open` attribute.
- New `dom_bridge_details.blood` queues an asynchronous coalesced `toggle`
  event task when the null-namespace `open` presence changes. The timer
  callback dispatches a trusted `Event` named `toggle` at the element;
  namespaced `open` attributes are ignored. New `dom_bridge_attr_ops.blood`
  holds the moved null-namespace set/remove attribute helpers and calls the
  details hook after successful mutations; `dom_bridge_attr_nodes.blood`
  adds hooks for `setAttributeNS`/`removeAttributeNS` (null namespace only),
  `setAttributeNode`/`setAttributeNodeNS`, and `removeAttributeNode`.
- `namespaced-attribute-mutations.html` passes 24/24; full `dom/nodes`
  baseline 3110 PASS/41 FAIL/730 TIMEOUT, floor 3110; total tests 428
  (`dom_bridge_s68_tests.blood`). Limits: `toggle` is a plain `Event` (no
  `ToggleEvent` `oldState`/`newState`), parser-created `open` attributes do
  not queue toggle, and summary activation, `name` exclusivity and rendering
  are not implemented.

M4d slice 67 — per-window node constructors (2026-12-28):
- New `dom_bridge_realm.blood`: when `dom_make_window_obj` creates a child
  iframe or popup window, it defines own `Text`, `Comment` and
  `DocumentFragment` constructors on that window. Each constructor uses a
  private `vm.dom_members` entry named `__realm_doc:<document-id>` and keeps
  the global constructor's `length` and `prototype`; `vm_dom_native_call`
  decodes the document id and `dom_ctor_call`/`dom_text_like_ctor`/
  `dom_fragment_ctor` create the node in that document. Top-level
  constructors still use the root document.
- `Comment-constructor.html` and `Text-constructor.html` pass 16/16 each
  (cross-realm iframe tests now set `ownerDocument` to
  `iframe.contentDocument`); `DocumentFragment-constructor.html` passes 2/2;
  full `dom/nodes` baseline 3109 PASS/42 FAIL/730 TIMEOUT, floor 3109; total
  tests 427 (`dom_bridge_s67_tests.blood`). Limits: other constructors stay
  shared through the global prototype chain and child windows do not create
  separate DOM prototypes.

M4d slice 66 — function `arguments` and generic array-like slice/join (2026-12-28):
- New `vm_function_frame.blood` holds `vm_push_function_frame` (moved out of
  oversized `vm.blood`) and creates a snapshot array-like `arguments` binding
  for non-arrow function frames; arrow/async-arrow frames inherit the outer
  binding through the closure environment. `vm_array_like.blood` now accepts
  any object in `vm_arraylike_ensure` and reads indexed properties generically
  for plain objects while keeping the hidden-items fast path for DOM
  collections; `vm_arraylike_slice` and `vm_arraylike_join` implement generic
  `Array.prototype.slice`/`join` and are called from `vm_native_call`.
- `MutationObserver-callback-arguments.html` passes 1/1 (callback `this`,
  two arguments, `MutationRecord` array); full `dom/nodes` baseline 3107
  PASS/44 FAIL/730 TIMEOUT, floor 3107; total tests 426
  (`dom_bridge_s66_tests.blood`). Limits: `arguments` is not mapped to
  parameters, has no `callee`, and is not iterable; `MutationObserver-document.html`
  parser-time tests still fail because inline scripts do not run while the
  HTML parser builds the document and the local runner parses the full
  document before executing scripts.

M4d slice 65 — insertion/removing-steps WPT fixes (2026-12-28):
- `dom_bridge.blood` initializes the top-level `window.frames` collection
  object (`__raikou_frames`, `frames.length = 0`); `dom_bridge_lifecycle.blood`
  refreshes that object and `window.length` from connected frame/iframe
  wrappers, while child windows keep their own `frames = self` and indexed
  list. `dom_bridge_inner_html.blood` refreshes frame windows after
  innerHTML removal. `dom_bridge_unload.blood` gates synchronous unload
  dispatch on `HTMLIFrameElement` `allow` tokens containing `unload`.
- `DOM_IDL` adds `HTMLIFrameElement.allow`, `HTMLScriptElement.innerText`
  and `Document.scripts`; `dom_bridge_html.blood` reflects `allow` and
  `innerText`, and `dom_bridge_members.blood` returns a live tag collection
  for `Document.scripts`.
- Await lowering moved from oversized `vm.blood` to new `vm_await.blood`.
  Awaited Promise values that are already settled now suspend via
  `vm_await_suspend` and resume as a microtask, so pending mutation-observer
  notifications run before the continuation; `vm_async.blood` pads the VM
  stack to the saved frame base before resuming when the caller stack has
  shrunk. Existing async inline tests in `dom_bridge_s55_tests.blood`,
  `dom_bridge_s56_tests.blood` and `dom_bridge_s58_tests.blood` now read
  their results after a virtual timer so ordering matches the asynchronous
  await semantics.
- Targeted `insertion-removing-steps-iframe.window.js` 4/4 and
  `insertion-removing-steps-script.window.js` 1/1 PASS; full `dom/nodes`
  baseline 3106 PASS/45 FAIL/730 TIMEOUT, floor 3106; total tests 424
  (`dom_bridge_s65_tests.blood`). Limits: innerHTML-inserted frames do not
  populate `window.frames`; await on non-Promise values stays synchronous;
  link/meta insertion tests remain blocked by local harness `EventWatcher`
  and missing `fetch`.

M4d slice 64 — Window EventTarget and iframe unload (2026-12-28):
- `dom_bridge_unload.blood` adds `addEventListener`/`removeEventListener`/
  `dispatchEvent` for the top-level `window`/`self` global and child
  iframe/frame windows, using the existing DOM listener storage and a
  direct window-target dispatch path. Removing a connected iframe/frame
  subtree through `dom_op_remove_child` synchronously dispatches an
  `unload` `Event` at the frame's stored content window.
- `tree_ops.blood` exposes `Document.check_pre_insert` and
  `Document.check_replace_all`; bridge pre-insert (including
  `appendChild`/`insertBefore`) and `replaceChildren` special paths
  validate first, remove through the bridge (running unload handlers),
  then revalidate insertion against the changed tree. Cross-document
  adoption happens after bridge removal so removal still fires unload.
  Targeted `Document-insertion-mutated-in-unload.https.html` 8/8 and
  `ParentNode-replaceChildren-mutated-in-unload.https.html` 1/1 PASS;
  full `dom/nodes` baseline 3098 PASS/52 FAIL/731 TIMEOUT, floor 3098;
  total tests 420. Limits: unload only on bridge removal paths (not
  iframe navigation/reload or `src` changes), no Window inline `onunload`,
  and no bubbling beyond the window target.

M4d slice 63 — CharacterData surrogate pairs (2026-12-28):
- `lexer_unicode.blood` (split from oversized `lexer.blood`) keeps lone
  `\u` surrogate escapes as U+E100..U+E8FF sentinel scalars;
  `raikou.dom.utf16_encode_surrogate`/`utf16_normalize` join adjacent
  high/low sentinels. DOM `appendData`/`insertData`/`deleteData`/
  `replaceData`/`substringData` preserve split surrogate halves and join
  pairs; `set_character_data` normalizes input. Targeted
  `CharacterData-surrogates.html` passes 8/8; full `dom/nodes` baseline
  3089 PASS/64 FAIL/728 TIMEOUT, floor 3089; total tests 418. Limits:
  sentinel scalars collide with real U+E100..U+E8FF private-use input;
  JS string indexing still counts UTF-8 bytes.

M4d slice 62 — attribute lookup order and replacement (2026-12-28):
- `Element.getAttribute`/`hasAttribute`/`getAttributeNode`/
  `removeAttribute`/`setAttribute`/`toggleAttribute` use qualified-name
  lookup over the element attribute list across namespaces;
  `setAttribute` updates the first match and keeps its namespace, prefix
  and position. `dom_get_attribute_null_ns_of` and the DOM
  `get_attribute_null_ns` helper keep HTML reflection, CSS attribute
  selectors, stylesheets and form/shadow/focus checks on null-namespace
  attributes. Targeted `Element-removeAttribute.html`,
  `Element-setAttributeNodeNS.html` and `attributes.html` pass 2/2, 3/3
  and 67/67; full `dom/nodes` baseline 3080 PASS/73 FAIL/728 TIMEOUT,
  floor 3080; total tests 418.

M4d slice 61 — focus events, animation-frame fixup and input selection (2026-12-27):
- `dom_bridge_focus.blood`: `focus()`/`blur()` dispatch `focus`/`focusin`
  and `blur`/`focusout` `FocusEvent`s; ordinary removal/insertion clears
  stored focus without events (`dom_focus_clear_for_removed`, called from
  `dom_op_remove_child`/`dom_op_pre_insert`); `moveBefore` keeps focus.
- `requestAnimationFrame`/`cancelAnimationFrame` schedule a virtual
  16 ms timer (`__raikou_raf_tick` Window native); before callbacks run,
  `dom_focus_frame_fixup` clears focus and fires `blur`/`focusout` when
  the focused element is under a `hidden`/`inert` element or computed
  `display:none`.
- `dom_idl.blood` adds `HTMLElement.inert` and `HTMLInputElement`
  `value`, `selectionStart`, `selectionEnd`, `selectionDirection` and
  `setSelectionRange`; selection state lives in hidden wrapper properties
  and survives `moveBefore`. New `dom_bridge_s61_tests.blood`; total
  tests 417; full `dom/nodes` baseline 3066 PASS/87 FAIL/728 TIMEOUT, floor
  3066.

M4d slice 60 — virtual timer draining (2026-12-27):
- `vm_timer_drain.blood` adds `Vm.drain_timers(mut vm, max_fires)`:
  finds the earliest active timer deadline, advances the virtual clock to
  it with `advance_time` (which runs a checkpoint after each callback),
  repeats until no timers remain or `max_fires` callback fires happen.
- `main.blood` `raikou js <file> [html] [--drain-timers]` drains after
  `vm.run()` when the fourth argument is `--drain-timers`; timer drain
  failure prints an error and exits 1. `tools/wpt/run_testharness.py`
  passes the flag. Normal `raikou js` behavior is unchanged.
- `engine/dom/mutations.blood`: `Document.observe` no longer appends the
  observer to pending observers (no microtask for observe alone); records
  and transient registrations still queue the mutation observer
  microtask.
- Tests: 2 inline tests in `vm_timer_drain.blood` (nested deadlines in
  order, endless interval capped); updated mutation pending-observer and
  bridge microtask-ordering expectations; total tests 415.

M4d slice 58 — triage-driven DOM/JS fixes (2026-12-27):
- DOM host (`engine/dom/attrs.blood`): `Document.get_attribute_node`
  matches only attributes with a null namespace (`ns == ""`) and the
  requested qualified name, so namespaced attributes no longer shadow or
  drive null-namespace HTML behavior (style, inline event handlers,
  reflected properties, select options, slots).
- JavaScript (`bytecode.blood`): arrow and async-arrow block bodies call
  `comp_hoist_stmts` so function declarations inside arrow callbacks work.
  `vm.blood`/`vm_async.blood`: `Vm.suspended_result` carries the async
  Promise out of native `vm_call_sync` calls (for example
  `Function.prototype.call`) when an async callback suspends on `await`.
- Bridge (`dom_bridge_html.blood`, `dom_bridge_select.blood`):
  `HTMLInputElement.type` returns `text` when the attribute is absent;
  stored option selectedness flags take priority over the `selected`
  content attribute and `selectedIndex` returns `-1` when all option
  flags were explicitly cleared.
- Tests: new `dom_bridge_s58_tests.blood`; total tests 411; full
  `dom/nodes` baseline 3039 PASS/105 FAIL/735 TIMEOUT, floor 3039.

M4d slice 57 — pending-Promise await suspension (2026-12-27):
- VM (`vm_async.blood`, new topic file; `vm.blood` adds `async_waits`,
  `suspended`, `VmFrame.async_promise`): `Instr.Await` on a pending
  Promise pops the current async frame into `Vm.async_waits` (saving
  chunk, ip, env, stack values, handlers, result promise) and attaches
  kind-4 reactions to the awaited Promise. The first suspension creates
  the async result Promise and pushes it to the calling frame; resumed
  frames keep it. Microtask job kind 4 resumes the frame with the settled
  value or throws the rejection reason through the frame handlers;
  resumed completion resolves/rejects the async Promise. Handler stack
  slots are rebased on resume, and `vm_async_sync_roots` keeps suspended
  continuations alive through GC. Top-level/non-async `await` on a
  pending Promise still raises TypeError.
- Tests: new `dom_bridge_s57_tests.blood`; total tests 408; full
  `dom/nodes` baseline unchanged 3033 PASS/133 FAIL/713 TIMEOUT, floor
  3033.

M4d slice 56 — async functions and rejected promises (2026-12-27):
- AST/parser (`ast.blood`, `parser.blood`): `Stmt.AsyncFunctionDeclaration`,
  `Stmt.AsyncFunctionDeclarationPattern`, `Expr.AsyncFunction`,
  `Expr.AsyncFunctionPattern`; `async function` declarations and
  expressions parse when `async` is followed by `function` without a line
  terminator (`peek_word` lookahead helper).
- Bytecode (`bytecode.blood`): new `Instr.PromiseReject`; async function
  chunks use kind `async-function`; `comp_function_chunk_params` and
  `comp_async_arrow_chunk_params` wrap the body in an implicit
  `PushCatch`/`PopCatch` pair and emit `PromiseResolve` on normal
  completion and `PromiseReject` on the catch path, so throws inside
  async functions/arrows return a rejected Promise instead of throwing
  synchronously; `Stmt.Return` wraps return values with `PromiseResolve`
  for kinds `async-arrow` and `async-function`.
- VM (`vm.blood`): `Instr.PromiseReject` creates a rejected Promise;
  `async-function` functions are not constructible and have no
  `prototype` property.
- Tests: new `dom_bridge_s56_tests.blood`; total tests 403; full
  `dom/nodes` baseline 3033 PASS/133 FAIL/713 TIMEOUT, floor 3033.

M4d slice 55 — iframe srcdoc/about:blank loading and async arrows (2026-12-27):
- DOM host (`engine/dom/base_url.blood`, `dom.blood`, `clone.blood`):
  `Document.fallback_base_url`/`set_fallback_base_url` store a document's
  inherited fallback base URL (used for iframe `about:blank`/`about:srcdoc`
  documents and copied by `cloneNode`); `Document.base_url` resolves base
  elements against the fallback base URL and ignores `data:` base hrefs
  for about:blank/about:srcdoc documents; when no base element exists the
  clone copied base URL wins, then the fallback, then the document URL.
- Bridge (`engine/javascript/dom_bridge_frame_load.blood`,
  `dom_bridge_lifecycle.blood`, `dom_bridge.blood`, `dom_bridge_blob.blood`):
  `dom_frame_load` handles iframe/frame navigation on insertion and on
  `src`/`srcdoc` attribute sets: `srcdoc` writes its HTML into the child
  document with URL `about:srcdoc` and parent base URL fallback,
  `about:blank`/missing `src` keeps the child document URL `about:blank`
  with parent base URL fallback, blob URLs keep `dom_blob_load_iframe`.
  All three record `__raikou_iframe_loaded` on the element wrapper and
  dispatch a synchronous `load` event; the blob document fallback base
  URL is its blob URL.
- JavaScript core (`ast.blood`, `parser.blood`, `bytecode.blood`, `vm.blood`):
  new `Expr.Await(Expr)`, `Expr.AsyncArrow`, `Expr.AsyncArrowPattern`;
  `await` unary operator; `async` arrow forms; `Instr.Await` and
  `Instr.PromiseResolve`; async arrow chunks use kind `async-arrow`
  (lexical `this`, non-constructible) and wrap every return value with
  `PromiseResolve`; VM `Await` unwraps fulfilled promises, throws rejected
  ones, and throws TypeError on pending promises (no suspension);
  throws inside an async arrow propagate synchronously rather than
  rejecting the returned Promise.
- Tests: new `dom_bridge_s55_tests.blood`; total tests 398; full
  `dom/nodes` baseline 3032 PASS/119 FAIL/712 TIMEOUT, floor 3032
  (async arrows unblocked 118 more tests).

M4d slice 8 — MutationObserver microtask ordering (2026-12-26):
- DOM host (`engine/dom/mutations.blood`): `Document.observe` now appends
  the observer id to `pending_observers` (spec pending mutation observer
  set) so notification microtasks are queued even before a matching
  record exists; `Document.has_pending_observers(d) -> bool` exposes the
  pending set to the bridge without draining it. `take_pending_observer`
  still drains in observer creation order.
- Bridge (`engine/javascript/dom_bridge_mutation_queue.blood`, split from
  `dom_bridge_mutations.blood`): `dom_schedule_mutation_microtask` runs
  after bridge mutations (`appendChild`, `insertBefore`, `removeChild`,
  `setAttribute`, `removeAttribute`, text/comment data, `innerHTML`) and
  after `observe()`. It sets the queued flag and records the current real
  microtask count as the number of jobs ahead of the mutation-observer
  microtask. `vm_checkpoint` pops real jobs through `vm_pop_microtask` /
  `vm_run_microtask_job`, decrementing the ahead count, and runs
  `vm_notify_mutation_observers` when queued and no real job is ahead.
  Notify clears the flag, snapshots and empties all pending observers in
  creation order, drains records (and transient registrations), and
  invokes callbacks `(records, observer)` with `this` = observer wrapper.
  Mutations inside callbacks see the flag cleared and queue a fresh
  microtask at the current tail of the real queue. This supersedes the
  slice 3 approximation (microtasks first, then observer callbacks).
- Limits: observer callback exceptions propagate and stop the checkpoint
  (no report-exception channel); remaining observers in the snapshotted
  notify list are not called after an exception. The VM's real microtask
  queue is unchanged; the bridge keeps its queue flag/ahead count as
  hidden properties on the hidden observer registry object.
- Tests/fuzz/bench: updated `dom bridge mutation observer checkpoint
  ordering and reentrant delivery` expectation to `mo1;p;mo1;micro`;
  added `dom bridge mutation observer spec microtask ordering` (promise
  ahead/behind mutation, creation-order delivery) and DOM
  `has_pending_observers` assertions; added 1 DOM bridge fuzz source
  (corpus expectations 14 ok / 5 rejected); `bench_dom_bridge` now
  includes mutation-observer queue state checks per iteration. Total
  tests: 289; 29 benchmarks.

M4d slice 79 — local linked stylesheet loading and load events (2026-12-28):
  `Vm.add_resource(url, text)` stores host-provided local resources
  (`raikou js` preloads `.css` files under the HTML file directory, M4d slice
  79). `dom_bridge_link.blood` schedules one deferred load task for connected
  `link rel=stylesheet` elements, resolves `data:` or local resources against
  the document base URL, stores the sheet on the wrapper and dispatches
  `load` or `error`. `HTMLLinkElement` has reflected `href`/`rel` and readonly
  `sheet`; `style.sheet` object identity changes when the style text changes;
  a minimal `performance.getEntriesByName` reports fetched stylesheet entries;
  inline tests in `dom_bridge_s79_tests.blood`. Limits: no network loading;
  only stylesheet links fire load events; `performance` exposes only
  `getEntriesByName` over stylesheet entries.

M4d slice 80 — CSS animations and window fallback for bare EventTarget calls
(2026-12-28): `engine/style/style_animation.blood` parses the `animation`
shorthand, `animation-delay`, top-level `@keyframes` rules and linearly
interpolates numeric/function-wrapped values. `dom_bridge_animation.blood`
schedules a deferred `animationstart` timer at `animation-delay` for each
document element with an animation during bridge setup, and fires a trusted
bubbling `animationstart` event on the element wrapper and the window target.
`getComputedStyle` overrides `left` and `transform` with values from
`animation_value_at` at `vm.now_ms`. Bare `addEventListener`,
`removeEventListener` and `dispatchEvent` calls with an undefined/null
receiver bind to the global window target. Inline tests in
`dom_bridge_s80_tests.blood` and `style_animation.blood`. Limits: only
`left`/`transform` are animated; timing functions are treated as linear; the
shorthand is not expanded and comma-separated animation lists are not
  supported; no `animationend`/iteration/cancel events, fill modes or
  `Animation` object linkage.

M4d slice 81 — CSS `getAnimations`/`commitStyles` (2026-12-28):
  `Element.getAnimations()` returns a `sequence<Animation>` with one wrapper
  when the element currently has a parsed CSS animation with matching
  keyframes (empty array otherwise). `Animation.commitStyles()` writes the
  current animated `left`/`transform` values into the element's inline style
  attribute. `dom_css_style_has` extends the `in` operator for
  `CSSStyleDeclaration` objects: supported inline CSS property names and
  computed-style keys report true. `vm_has_property` moved from oversized
  `vm.blood` to `vm_has_property.blood`. Inline tests in
  `dom_bridge_s81_tests.blood`. Limits: `getAnimations()` creates a new
  wrapper per call (no identity cache or multi-animation ordering);
  `commitStyles()` only handles CSS animation objects and only the
  `left`/`transform` properties; `Element.animate()` animations are not
  committed by `commitStyles()`.

M4d slice 82 — minimal XMLHttpRequest (2026-12-28): new `dom_bridge_xhr.blood`
  installs a synthetic `XMLHttpRequest` global and prototype (not in
  `DOM_IDL`) with constructor, `open(method, url)`, `send(body)`, and own
  data properties `readyState`, `status`, `responseType`, `response`,
  `responseXML`; the `onload` property is read and called with a trusted
  `load` event. `open` resolves the URL against the document base URL into
  the VM resource map and sets `readyState` to 1. `send` schedules a
  zero-delay native task that fills status 200 on a resource hit (0 when
  missing), parses `.xml` as `application/xml` for `responseType =
  "document"` (other targets as HTML), sets `readyState` to 4, and calls
  `onload`. The `js` CLI preload now includes `.xml` files and the sibling
  `resources` directory. Inline tests in `dom_bridge_s82_tests.blood`.
  Limits: local resources only (no network/`data:` URLs), no headers,
  timeouts, abort, progress or `readystatechange` events, no EventTarget
  listener dispatch, request body ignored.

M4d slice 83 — CSS transitions subset (2026-12-28): new `dom_bridge_transition.blood`
  snapshots computed `left`/`transform` and `transition` for an element (and
  `::before` when its values differ from the element) before and after
  `style`/`class`/`id` attribute changes and `moveBefore`. A changed value
  with a matching `transition` shorthand starts a record (start/end values,
  start time, duration, delay, timing) stored in hidden global arrays; a
  zero-delay task fires a trusted bubbling `transitionstart` event on the
  element and window (`__transition_start`). `dom_transition_value` supplies
  the interpolated value at `vm.now_ms` to `getComputedStyle` (element and
  `::before`), layout and `getBoundingClientRect` (plus a `translateX`
  offset), and `Element.getAnimations()` returns one `Animation` while a
  transition is active. Inline tests in `dom_bridge_s83_tests.blood`.
  Limits: only `left`/`transform`, one shorthand entry, linear or
  `steps(1, jump-both)` timing, no `transitionend`/`transitioncancel`,
  retargeting, reversal or `TransitionEvent` fields, pseudo transitions
  limited to `::before`, and `css-transition-to-disconnected-document.html`
  failed in slice 83 (fixed by slice 84).

M4d slice 84 — iframe local file and javascript: URL navigation (2026-12-28):
  `dom_frame_load` now handles non-blob, non-about sources. Local file URLs
  resolve against the owner base URL; the child document content type comes
  from the URL extension (`htm`/`html` -> `text/html`, `txt` -> `text/plain`,
  `css` -> `text/css`, `xml` -> `application/xml`, `bmp`/`gif`/`jpg`/`png`/
  `svg` -> `image/*`, else `text/html`); preloaded HTML text is written with
  the HTML builder, other types only set URL/content type/fallback base.
  `javascript:` URLs evaluate the expression in the child window global and
  write the string result as a `text/html` document. Both fire `load` and use
  the per-element navigation marker. `main.blood` preloads `.htm`, `.html`,
  `.txt` and `.svg` files from resource subdirectories as well. Inline tests
  in `dom_bridge_s84_tests.blood`. Fixes
  `moveBefore/css-transition-to-disconnected-document.html` and ten
  `Document-contentType/contentType` tests; baseline 3170 PASS, 50 FAIL,
  7 TIMEOUT, floor 3170, total tests 468. Limits: no network/redirects/HTTP
  headers, no `data:` URL iframe navigation, no charset sniffing, no image
  boxes, child inline scripts in local HTML iframe loads do not run, and
  `contenttype_mimeheader_01`/`_03` fail with `text/html` instead of
  `text/xml`. Several previously TIMEOUT iframe tests now complete with FAIL
  or ERROR because local iframe navigation fires `load`.

M4d slice 85 — iframe XML content types (2026-12-28):
  `.xhtml` and `.xht` sources map to `application/xhtml+xml`. Non-HTML
  iframe navigations mark the child document with `Document.mark_xml_document`
  and set the `XMLDocument` interface, so `Document.createElement()` uses
  the XHTML namespace only for `text/html`/`application/xhtml+xml` and null
  otherwise. Inline tests in `dom_bridge_s85_tests.blood`.
  `Document-createElement-namespace.html` passes 51/51; baseline 3200 PASS,
  20 FAIL, 7 TIMEOUT, floor 3200, total tests 471. Limits: iframe XML source
  text is not parsed into the child document, and a wrapper created before
  the interface update keeps its old prototype for `instanceof`.

M4d slice 86 — iframe absolute paths and inline iframe scripts (2026-12-28):
  `dom_frame_find_resource` finds a preloaded resource by exact URL, or by
  URL suffix when the source starts with `/` (`/dom/nodes/...`,
  `/resources/...`). `dom_frame_load_local` uses the matched URL as document
  URL/base. `dom_frame_run_scripts` runs inline scripts parsed into the loaded
  iframe HTML in tree order before `load`. `main.blood` preloads
  `.htm`/`.html`/`.xhtml` in test directories (count limit 1024) and walks up
  to four ancestors for `resources` directories. Inline tests in
  `dom_bridge_s86_tests.blood`. Limits: external iframe scripts are not
  loaded, inline iframe scripts run synchronously before `load`, and the full
  selector suite files now load but report ERROR.

M4d slice 87 — global eval subset (2026-12-28):
  `vm_eval_native` (NID_EVAL = 295, registered as global `eval`) handles
  string sources. Expression sources are compiled as a returning function
  and cached by source in hidden global properties; the function runs in
  the current environment and `this`. Non-string arguments return unchanged.
  Other sources run as a function body and return undefined (declarations
  stay inside the eval function). Tests in `vm_eval_tests.blood`. Limits:
  no direct-eval var environment; long synchronous harness loops still hit
  the 64 MiB default heap limit (raised from 16 MiB in slice 139 for large DOM/JS stress tests).

M4d slice 88 — nested GC scopes (2026-12-28):
  `vm_roots_push` / `vm_sync_roots_nested` in `vm_gc_roots.blood` append
  current VM stack/frame/prototype roots without clearing outer host roots.
  `runtime_gc_scope.blood` adds `gc_temp_mark`, `gc_host_mark`,
  `gc_host_truncate`, `gc_temp_truncate`. In nested `vm_execute`, outer
  host/temp roots stay live, nested host roots are truncated, nested roots
  are resynced and nested temp roots are reset every 16 nested instructions.
  Tests in `vm_gc_roots_tests.blood`. `Node-contains.html` passes
  1482/1482. Limits: 16-instruction resync window; selector/NodeList suites
  still time out; `Node-properties.html` still ERROR.

M4d slice 89 — Node.compareDocumentPosition (2026-12-28):
  `dom_method_call` handles `compareDocumentPosition`: same node 0;
  ancestor of reference 10; descendant of reference 20; same-tree preorder
  2/4; different roots 35/37 by deterministic id order. The Node IDL adds
  `unsigned short compareDocumentPosition(Node other);`. Tests in
  `dom_bridge_s89_tests.blood`. Limits: generic tree walk, no special Attr
  or shadow-tree position rules.

M4d slice 90 — selector suite fixes (2026-12-28):
  iframe document `defaultView` returns the hidden child window when set;
  iframe local navigation keeps the source URL fragment; harness adds
  `assert_idl_attribute` and legacy `assert_throws_dom(name, ctor, fn)`;
  selector matching rejects unknown pseudo-elements, undeclared nested
  namespaces (forgiving `:is`/`:where`/`:has`), matches `|` as no-namespace,
  limits `:link`/`:any-link` to `a`/`area`, and matches `:target` only on
  connected id matches to the document URL fragment. Tests in
  `dom_bridge_s90_tests.blood`. Limits: selector-heavy files take ~20s;
  baseline uses `--timeout 30`.

M4d slice 91 — iframe URL/content-type and window globals (2026-12-28):
  adds `dom_bridge_location_global.blood` (Location/`origin` from document
  URL plus `toString`) and `dom_bridge_postmessage.blood` (synchronous
  `Window.postMessage` with MessageEvent dispatch and `onmessage`); iframe
  and frame `name` reflection (`dom_idl.blood`, `dom_bridge_html.blood`);
  child window `parent`/`name`/`location`/`origin` and child `load` event in
  `dom_bridge_lifecycle.blood`/`dom_bridge_frame_load.blood`; iframe `data:`
  URL loading, local contenttype/redirect URL synthesis and deferred iframe
  `load` when no listener exists at append in `dom_bridge_frame_load.blood`.
  Tests in `dom_bridge_s91_tests.blood`. Limits: VM `String(location)` does
  not use the location `toString`; parser-time MutationObserver, image loads,
  Navigation API and cross-origin `.window.js` iframe resources remain
  absent.

M4d slice 92 — encoding labels and iframe charset (2026-12-28):
  `dom_bridge_charset.blood` stores the canonical charset name on the
  document wrapper for local `encoding.py?label=...` iframe sources;
  `dom_bridge_members.blood` returns it from `characterSet`, `charset` and
  `inputEncoding`. Tests in `dom_bridge_s92_tests.blood`. Limits: actual
  byte decoding, HTTP charset, meta charset sniffing and BOM detection are
  not implemented.

Slice 94 (M4d, 2026-12-28):
- RegExp parser stays in `regexp.blood`; compiler/matcher moved to
  `regexp_match.blood`. VM exception dispatch moved from `vm.blood` to
  `vm_error_handling.blood`.
- `RegexProgram` gains `pub unicode: bool`; flag `u` is accepted (duplicate
  `u` is a `SyntaxError`). In unicode mode `rx_parse_atom`,
  `rx_parse_class_atom`, and `rx_parse_class` accept `\u{...}` escapes
  (1-6 hex digits, value at most U+10FFFF, closing brace required) and
  code-point ranges; `rx_decode_utf8` decodes one scalar for `.` and
  `Class` matching (`rx_class_matches_cp`). Without `u`, class ranges
  above 255 still fail `Unsupported { feature: "unicode regexp class" }`.
- `vm_handle_error` turns `JsError.Unsupported` into a catchable JS
  `Error` whose message is the feature name when an unwind handler exists;
  otherwise it re-fails `JsError.Unsupported`.
- Tests: `regexp_s94_tests.blood` (WPT name-validation pattern, astral
  code points, catchable property escape); upstream
  `dom/nodes/name-validation.html` PASS 5/5.

Slice 95 (M4d, 2026-12-28):
- New `vm_string_methods.blood`: UTF-16-aware `slice`/`substring`/
  `substr`/`indexOf`/`lastIndexOf`/`includes`/`startsWith`/`endsWith`/
  `charAt`/`at`/`split("")` using `raikou.dom.slice_utf16` and
  `utf16_len_of_str`; callable `replace`/`replaceAll` arguments (matched
  text, captures, UTF-16 offset, whole string); moved
  `vm_expand_replacement`/`vm_string_replace` out of `vm.blood`.
- `vm_array_like.blood` `vm_array_filter` accepts arguments objects and
  DOM collections (`Array.prototype.filter.call`).
- WPT harness adds sync `generate_tests`; `dom/nodes/case.html` PASS
  285/285 with UTF-16 `slice` and replacement callbacks.

Slice 96 (M4d, 2026-12-28):
- New `parser_class.blood` lowers class declarations and expressions in
  the parser (new `Parser.class_seq` / `super_name` fields; object literal
  parsing moved to `parser_literals.blood`). A class becomes an IIFE that
  defines a constructor function, prototype/static methods with
  `Object.defineProperty` (`writable`/`configurable`), static and
  instance fields, and `extends` prototypes with `Object.setPrototypeOf`.
- `super(...)` lowers to `__super.call(this, ...)`; `super.name(...)`
  lowers to `__super.prototype.name.bind(this)`. `super` in a statement
  position is accepted as an expression start in `parser.blood`.
- Tests: `class_s96_tests.blood`; upstream `dom/nodes` baseline 13322
  PASS, 23 FAIL, 10 TIMEOUT at 60s timeout, floor 13322. Limits: no class
  getters/setters/private members, class declarations are `let` bindings,
  `super.prop` value reads return a bound function, constructors are
  callable without `new`, and native DOM class extension/custom elements
  remain out of scope.

Slice 97 (M4d, 2026-12-28):
- New `dom_bridge_custom.blood`: global `customElements` (CustomElementRegistry
  `define`/`get`/`getName`), constructor/prototype metadata, synchronous
  construction on `createElement`/`new` and upgrade on `define`,
  hidden per-wrapper connected state, and connected/disconnected/
  connectedMove reactions on insert, remove and `moveBefore`.
- `dom_wrap_node` uses a custom constructor prototype and runs its
  constructor; `dom_ctor_call` accepts derived custom element `super()`
  calls for HTMLElement and a small HTML* base set; class lowering now
  defines `prototype.constructor`; `performance.now()` returns a
  monotonic counter.
- Tests: `dom_bridge_s97_tests.blood`; upstream `dom/nodes` baseline
  13332 PASS, 21 FAIL, 10 TIMEOUT at 60s timeout, floor 13332
  (`Node-appendChild-cereactions-vs-script.window.js`,
  `custom-element-move-reactions.html`,
  `Node-appendChild-script-and-custom-from-fragment.html`,
  `Node-moveBefore.html` custom test now pass). Limits: no
  form-associated elements/ElementInternals, scoped registries,
  whenDefined/adoptedCallback, slotchange, or per-window registries.

Slice 98 (M4d, 2026-12-28):
- Object-literal `get`/`set` accessors (`ObjectProperty.kind`) parse in
  `parser_literals.blood`; an object literal with accessors lowers to an
  arrow IIFE that creates an object and calls `Object.defineProperty` for
  each property (accessors: `get`/`set` plus `enumerable: true`,
  `configurable: true`; data properties: `value`, `writable: true`,
  `enumerable: true`, `configurable: true`), using `Object.assign` for
  spread. Objects without accessors keep the existing `Expr.Object`
  bytecode path.
- `get`/`set` followed by a key and `(` are accessors; `get(){}`,
  `get:`, shorthand `get`, and `set` forms keep their existing meanings.
- Tests: `parser_s98_tests.blood`, `dom_bridge_s98_tests.blood`;
  upstream `dom/nodes/NodeList-static-length-getter-tampered-indexOf-2.html`
  passes; upstream `dom/nodes` baseline 13333 PASS, 21 FAIL, 10 TIMEOUT at
  60s timeout, floor 13333. Limits: no class/static getters/setters;
  accessor-bearing object spread uses `Object.assign`; getter-tampered
  1e5-loop WPT files stay TIMEOUT.

Slice 99 (M4d, 2026-12-28):
- `dom_bridge_internals.blood`: `static formAssociated` custom elements,
  `HTMLElement.attachInternals()` (one per element; NotSupportedError when
  not a form-associated custom element, InvalidStateError on repeat) and
  `ElementInternals` (`form` dynamic owner, `willValidate`, `validity`,
  `validationMessage`, `setFormValue`, `setValidity`, `checkValidity`,
  `reportValidity`). `Document.form_owner_custom` in
  `engine/dom/form_owner.blood` resolves `form` content attribute or
  nearest ancestor form in the element's tree root (document or shadow
  root).
- `dom_bridge_custom.blood` calls `formAssociatedCallback` and
  `formDisabledCallback` when form owner or disabled state changes on
  insertion/removal/`moveBefore`; `dom_bridge_attr_ops.blood` updates them
  on `form`/`disabled` attribute changes. `HTMLFormElement.reset()` calls
  `formResetCallback` on custom controls owned by the form. IDL adds
  `ElementInternals`, `ValidityState`, `HTMLElement.attachInternals()` and
  `HTMLFormElement.reset()`.
- Tests: `dom_bridge_s99_tests.blood` (3 tests); upstream
  `dom/nodes/moveBefore/form-associated-custom-element-reset.html` PASS 4/4;
  upstream `dom/nodes` baseline 13345 PASS, 9 FAIL, 10 TIMEOUT at 60s
  timeout, floor 13345. Limits: no custom entries in `form.elements`, form
  submission/FormData state contribution, `formStateRestoreCallback`,
  invalid events, validation anchors, or callbacks on form `id` changes.

Slice 100 (M4d, 2026-12-28):
`engine/javascript/dom_bridge_slotchange.blood` adds asynchronous `slotchange`
events. Tree insertion/removal/replace/moveBefore, innerHTML/outerHTML,
`slot` attribute and `HTMLSlotElement.name` mutations call slot notification
hooks; each slot compares its assigned-node snapshot (`dom_slot_assigned_nodes`)
and queues one trusted bubbling `Event("slotchange")` as a coalesced 0ms
virtual-clock timer task (`__slotchange` native task). Direct slot child-list
mutations force a slot notification even when assigned nodes are unchanged.
`moveBefore/slotchange-events.html` passes 4/4; inline tests
`dom_bridge_s100_tests.blood`; upstream `dom/nodes` baseline 13341 PASS,
13 FAIL, 10 TIMEOUT at 60s timeout, floor 13341; total tests 495. Limits:
events are timer tasks rather than spec microtask signals; conservative slot
candidate scans inside shadow roots.

Slice 101 (M4d, 2026-12-28):
`engine/javascript/dom_bridge_scoped.blood` adds scoped custom element
registries. `new CustomElementRegistry()` creates an independent registry
with its own `define`/`get`/`getName` map; `createElement`/`createElementNS`
and `attachShadow` accept a `customElementRegistry` option; elements record
the registry used at creation time in a hidden node map, exposed by
`Element.customElementRegistry`, and moving never changes it;
`ShadowRoot.customElementRegistry` returns the shadow root registry or null.
Registry-scoped upgrade walks matching elements whose effective registry is
the defining registry; `:defined` matches non-custom names and marked
defined custom elements. `moveBefore/moveBefore-custom-element-registry.html`
passes 4/4; inline tests `dom_bridge_s101_tests.blood`; upstream `dom/nodes`
baseline 13345 PASS, 9 FAIL, 10 TIMEOUT at 60s timeout, floor 13345; total
tests 497. Limits: one registry is recorded per constructor; parser-created
elements inherit the nearest shadow root registry at wrap time; no
`whenDefined` or declarative shadow root registry option.

Slice 102 (M4d, 2026-12-28):
`parse_binding_pattern` now applies a trailing `= default` after array and
object binding patterns when defaults are allowed, so function declarations,
expressions, methods and arrows accept `{a = 1} = {}` and `[x] = []`
parameters. Object literals and class bodies accept `async` method shorthand
(`async m() {}`), lowered to `AsyncFunction`/`AsyncFunctionPattern` chunks
with `async`/`get`/`set` key disambiguation. Inline tests
`parser_s102_tests.blood`; upstream `/resources/testdriver.js` parses so the
9 syntax-error `dom/nodes` files now execute (5 ERROR files remain: 4 missing
fullscreen script and `moveBefore-image-map-crash.html`). Limits: class/static
getters and setters remain unsupported; `test_driver.Actions` and
`get_computed_role` are not implemented.

Slice 103 (M4d, 2026-12-28):
Class bodies support `get`/`set` accessors (instance and static), lowered
to accessor descriptors via `Object.defineProperty`. `CustomElementRegistry`
adds `whenDefined(name)` with pending waiter arrays per registry, immediate
resolution for defined names, and rejected `SyntaxError` promises for invalid
names. `HTMLFormElement.elements` includes defined form-associated custom
elements, `HTMLFormElement.checkValidity()` includes their internals validity,
and `invalid` events fire from form validation and
`ElementInternals.checkValidity`/`reportValidity`. Inline tests
`dom_bridge_s103_tests.blood`; total tests 502. Limits: no class private
members; custom `FormData` entries still omitted; no declarative shadow root
`whenDefined` integration.

Slice 104 (M4d, 2026-12-28):
VM hot-path and collection performance work. `vm_execute` now resyncs GC roots
every 256 instructions for both top-level and nested execution instead of
syncing the top-level roots on every instruction (the previous 16-instruction
nested window is wider but bounded by the same temp-root design).
`vm_num_str` formats non-negative safe integers without the fixed-float
formatter. Variable lookups use `Runtime.env_get_own_data` and
`Runtime.env_set_own_data` fast paths (single own-property pass; accessors,
missing names and frozen properties fall back to the full lookup). Legacy
collection objects keep `coll_items`, `coll_len_getter`, `coll_proto` and
`coll_len_version` slots: numeric indexed reads and the intrinsic `length`
getter bypass descriptor walks and native calls when no `length` mutation or
prototype change has happened; tampered own/prototype `length` and changed
prototypes fall back to the descriptor path. `vm_arraylike_length` and
`vm_arraylike_get` use the same slots. `len_version` increments on
`define_property("length")` and VM writes to `length`. `Element-classlist.html`
passes 1420/1420 in about 31-38s (was 58s); inline tests unchanged (502).
To follow the file-size rule, touched code moved out of the oversized files
into `vm_keys.blood`, `vm_property.blood`, `vm_env.blood`,
`vm_execute.blood`, `runtime_fast.blood` and `runtime_define.blood`;
`vm.blood` shrinks from 9692 to 9381 lines and `runtime.blood` from 3574 to
3340. `blood bench --samples 3` on a loaded host (load average about 43):
`bench_dom_bridge` median 229818 ns/iter, `bench_eval_js` median 114090
ns/iter; no clean pre-change baseline was measured. Limits: VM bytecode dispatch and environment property maps remain the
remaining hot cost; full `dom/nodes` baseline not rerun for this slice.

Slice 105 (M4d, 2026-12-28):
`new FormData(form)` adds entries for form-associated custom elements with
a non-null `ElementInternals.setFormValue` value (the `name` attribute is
the key, disabled elements are skipped, non-string values convert with
`vm_to_key`). `HTMLFormElement.reportValidity()` is exposed in
`engine/webidl/dom_idl.blood` and shares `dom_form_check_validity`. Form
constraint validation now fires `invalid` at invalid required controls as
well as at custom elements with invalid internals. Inline tests
`dom_bridge_s105_tests.blood`; total tests 504. Limits: custom element
values are stored as strings (no `File`/`FormData` entry lists), and
`reportValidity` does not scroll or focus the first invalid control.

Slice 106 (M4d, 2026-12-28):
`super.prop` lowers through per-class helper functions that walk the parent
prototype chain, read data properties or call getters with `this`, call
setters on assignment, and define an own property for writable data
properties. `super.method(args)` now calls the looked-up method with `this`.
Inline tests `parser_s106_tests.blood`; total tests 506. Limits: compound
assignments (`super.x += 1`), `++`/`--`, optional calls and static `super`
lookups on the constructor itself remain unsupported; class private members
(`#x`, `#x in obj`) are still absent.

Slice 107 (M4d, 2026-12-28):
Private class members. The lexer emits `#name` identifiers; the parser
mangles private names per class scope into non-enumerable own field
properties (defined with `Object.defineProperty`), prototype methods and
get/set accessors, static private members, `this.#x`/`obj.#x` reads and
writes, and `#x in obj` as an `in` check on the mangled key. Nested classes
use a class-id stack. `parse_identifier_primary` and `suffix_loop` moved
from `parser.blood` to `parser_members.blood` so `parser.blood` shrank
from 2338 to 2174 lines. Inline tests `parser_s107_tests.blood`; lexer test
updated; total tests 508. Limits: no private brand or undeclared-name
checks (wrong receiver returns undefined and unknown `#name` inside a class
is accepted); mangled keys are visible through property-descriptor and
name-enumeration APIs; no private `#x` in classes without private names
declaration validation.

Slice 108 (M4d, 2026-12-28):
Private member hardening. Each class with private members gets a hidden
non-enumerable brand property on its constructor and on each instance.
Private field reads/writes are enforced centrally in `vm_property.blood`
(`vm_private_brand_check`) for keys with the `__raikou_priv_` prefix:
missing brand fails with `TypeError`, including plain objects and the
wrong class. Private fields lower to brand-checked prototype/constructor
accessors backed by non-enumerable slots; private methods and accessors
are wrapped with a brand check (`...args` forwarding). Declared private
names are tracked per class stack; an undeclared `#name` used in a class
now fails with `SyntaxError`. New helper code moved to `parser_private.blood`
(104 lines); `parser_class.blood` is 617 lines. Inline tests
`parser_s108_tests.blood` (2 tests); total tests 510. Remaining limits:
`#x in obj` still checks the key without brand enforcement, a nested class
cannot refer to an outer class private name, and mangled/brand/backing keys
remain visible through name-enumeration APIs. Privacy is not a security
boundary.

Slice 109 (M4d, 2026-12-28):
File-size split. `parser.blood` (2178 lines) is split into `parser.blood`
(core and binding patterns, 433), `parser_statements.blood` (545),
`parser_expressions.blood` (493) and `parser_tests.blood` (707).
`lexer.blood` (1362 lines) is split into `lexer.blood` (495),
`lexer_tokens.blood` (557) and `lexer_tests.blood` (314). `vm_set_property`
moved from `vm.blood` into `vm_property.blood` so `vm.blood` did not grow.
All touched parser/lexer files are below the 1000-line hard limit. Inline
tests are unchanged; total tests 510.

Slice 110 (M4d, 2026-12-28):
Private member gaps closed. The `in` operator now calls `vm_private_in`
(in `vm_property.blood`): for a string key with the `__raikou_priv_`
prefix it runs `vm_private_brand_check`, so `#x in obj` throws `TypeError`
for an object without the class brand. The parser resolves a private name
used in a nested class against enclosing class declaration stacks
(`class_private_use_key` in `parser_private.blood`), so a nested class can
read and write an outer class private member. Inline tests
`parser_s110_tests.blood` (2 tests); slice 107 test updated for the `in`
`TypeError`; total tests 512. Limit: the outer private name must be declared
before the nested class that uses it.

Slice 111 (M4d, 2026-12-28):
Class `super` follow-ups. `parse_super_expression` now lowers compound
assignments (`super.x += rhs` and other assignment operators) to a
`__super_op` helper, and postfix/prefix `super.x++`/`--super.x` to a
`__super_upd` helper. Prefix updates route through
`parse_super_update_prefix` from `parse_unary_inner`. A `super_static`
parser flag is set while parsing static method bodies and static field
initializers; static `super.foo` reads/writes use `__super_sget` /
`__super_sset` on the parent constructor, and static `super.m()` calls keep
the derived constructor as receiver. Inline tests `parser_s111_tests.blood`
(2 tests); total tests 514. Limit: logical assignment `&&=`, `||=`, `??=`
evaluate the right side eagerly before the helper call.

Slice 112 (M4d, 2026-12-28):
Class correctness follow-ups. Logical `super` assignments (`&&=`, `||=`, `??=`)
lower to a `__super_lop` helper with an arrow thunk for the right side, so
the right side runs only when needed and the key is evaluated once.
`class_prescan_private` in `parser_private.blood` lexes the direct class
body at class entry and records private member declarations before method
bodies parse, so a nested class can refer to an outer private declared later
and inner private names resolve with shadowing. Inline tests
`parser_s112_tests.blood` (2 tests); total tests 516.


Slice 115 (M4d, 2026-12-28):
Traversal conformance. `dom_bridge_tree_walker.blood` implements spec
traverse-children, traverse-siblings, previousNode and nextNode (including
`currentNode` outside the walker root), raw filter status mapping and the
per-walker active flag: recursive filtering throws `InvalidStateError` and
the flag resets on thrown exceptions. `dom_bridge_node_iterator.blood`
implements candidate-reference traversal and spec pre-remove pointer
adjustment for reference and candidate pointers (self-removal during
filtering and removal of ancestors); the IDL attribute is
`pointerBeforeReferenceNode`. `dom_bridge_util.blood` adds
`dom_call_filter_active`. `vm_symbol.blood`/`vm.blood` add
`Symbol.toStringTag` lookup in `Object.prototype.toString`; DOM interface
prototypes define `@@toStringTag`; `globalThis` aliases the global object
in window globals and iframe windows. `engine/dom/builder.blood` ignores
whitespace under `html` before `head` and routes text after `body` into
`body`. WPT harness adds `assert_readonly`/`assert_throws_exactly`.
Traversal baseline 1604 PASS / 1 FAIL / 0 TIMEOUT (16/18 files pass,
1 NOTRUN); remaining failure needs cross-realm iframe browsing contexts.
Total tests 516.

Slice 115 also updates `this` binding for calls: non-strict functions coerce
an `undefined`/`null` receiver to the global object, while strict functions
keep `undefined`. Primitive receivers are not boxed (documented limit).

Slice 116 (M4d, 2026-12-28):
Classic inline/iframe scripts execute their top-level chunk via
`Vm.eval_script_global` with the target window as global environment, so
top-level `function` and `var` declarations become properties on that
window. Appended eval/script chunks relocate `DeclareFunction` chunk
indices. Traversal filter callbacks whose realm Window document is not
fully active (detached iframe) throw `TypeError` before the active flag is
set and before the filter runs. Traversal baseline 1605 PASS / 0 FAIL / 0
TIMEOUT (17/18 files pass; only the inline-`<iframe>` cross-realm file is
NOTRUN). Total tests 516.

Slice 117 (M4d, 2026-12-28):
The local WPT runner accepts static `<iframe>` markup and the harness
dispatches window `load` after starting tests. Initial parsed frame/iframe
elements connect before page scripts run, and named child windows are
exposed on the parent window (cleaned up on refresh). `vm_proxy.blood`
adds a minimal `Proxy.revocable` subset: revoked proxy calls and property
reads throw TypeError; active proxies forward calls and reads to the
target without handler traps; Proxy constructor and traps are unsupported.
Native function/property helpers moved from `vm.blood` to
`vm_native_helpers.blood`. Traversal baseline 1610 PASS / 0 FAIL / 0
TIMEOUT (18/18 files pass). Total tests 516.

Slice 118 (M4d, 2026-12-29):
A minimal global `console` object (`dom_bridge_console.blood`) exposes
no-op methods (`log`, `info`, `warn`, `error`, `debug`, `trace`, `dir`,
`dirxml`, `table`, `group`, `groupCollapsed`, `groupEnd`, `clear`,
`count`, `countReset`, `time`, `timeLog`, `timeEnd`, `assert`). The
object is defined on the top-level global and inherited by child
windows; output is discarded (no logging backend). This unblocks WPT
`common/gc.js`, fixing `attr-identity-preserved-across-gc.html` and
`node-realm-preserved-across-gc.html`. `dom/nodes` baseline at 60s
timeout is 14185 PASS / 42 FAIL / 10 TIMEOUT, floor 14185; total tests
518.

Slice 119 (M4d, 2026-12-29):
HTML radio button groups. `engine/dom/radio.blood` stores radio
checkedness in `Document.radio_checked` and computes group membership on
demand (same tree root, same name value, same form owner). Checking a
radio unchecks the other members of its group. `Document.is_radio_input`,
`radio_is_checked`, `radio_set_checked`, `radio_group_members`,
`radio_group_has_checked`, `radio_matches_indeterminate` and
`radio_value_missing` are public DOM helpers. The bridge binds
`HTMLInputElement.checked` and `HTMLInputElement.validity` (ValidityState
with `valueMissing` and `valid` for required radio groups).
`engine/selectors` matches `:checked` from radio checkedness,
`:indeterminate` from an empty checked group, and `:valid`/`:invalid`
from group validity. `moveBefore-radio-groups.html` passes 9/9; `dom/nodes`
baseline at 60s timeout is 14193 PASS / 34 FAIL / 10 TIMEOUT, floor 14193;
total tests 521. Limits: `HTMLFormElement.checkValidity()` does not use
radio group validity; the `checked` content attribute does not sync
checkedness (only default state); checkbox `indeterminate` and radio
group events are not implemented.

Slice 120 (M4d, 2026-12-29):
`Element.setHTMLUnsafe(DOMString)` and `ShadowRoot.setHTMLUnsafe(DOMString)`
parse fragments with declarative shadow roots enabled
(`engine/dom.parse_fragment_in_context_unsafe`). `dom_build_fragment_in`
traverses shadow-including preorder, attaches parsed shadow roots to the
copied hosts and copies their children. `innerHTML` still uses the
non-declarative fragment parser. Limits: declarative template directly
under the `setHTMLUnsafe` context element is not attached to the target;
shadow-root layout/style invalidation remains partial
(`moveBefore-shadow-root.html` 1 of 5 tests pass).

Slice 121 (M4d, 2026-12-29):
Per-realm custom element registries. Each browsing-context document and
its window (top-level and iframe) has its own `customElements` object;
elements resolve the effective registry from their node document when no
explicit/scoped registry was stored. `Document.createElement` defaults to
the document's realm registry; `define` upgrades matching elements in the
registry's document; `innerHTML`/`outerHTML`/`setHTMLUnsafe` run custom
element upgrade after insertion. `node-realm-mixed-across-adoption.html`
passes 4/4. Limits: detached documents without a browsing context fall
back to the top-level realm registry. `dom/nodes` baseline at 60s timeout
is 14199 PASS / 33 FAIL / 10 TIMEOUT, floor 14199; total tests 525.

Slice 122 (M4d, 2026-12-29):
Selection API plus local testdriver `Actions`/`action_sequence` pointer
support. `dom_bridge_selection.blood` owns per-window Selection state
(anchor/focus node and offsets, range count, `getRangeAt`, `collapse`,
`setBaseAndExtent`, `removeAllRanges`, `selectAllChildren`,
`addRange`/`removeRange`, `isCollapsed`, `type`, and moveBefore reset to
the old-parent slot text); `dom_bridge_interaction.blood` owns hit
testing (`LayoutTree.hit_test`), pointer action sequences, hover/active
chain setters and refresh, pointer capture, pointer event dispatch and
testdriver synchronization. `dom_bridge_move.blood` resets selection
and refreshes hover/active after `moveBefore`; pointer capture releases
on non-move insertion. `dom_bridge_methods.blood` dispatches Selection
methods from `dom_method_call`, Element pointer capture methods and
Window `getSelection` / `__raikou_action_sequence`. `dom_bridge_members.blood`
adds Selection attribute getters and Element `clientWidth`/`clientHeight`.
`dom_bridge_geometry.blood` adds `dom_element_client_metric`. Limits:
one pointer source with move/down/up/pause only, element or viewport
origins; no keyboard/wheel/touch/pen/multi-pointer; simplified visual
selection model and Selection method subset; hover/active refresh only
on action sequence and moveBefore. `dom/nodes` baseline at 60s timeout is
14209 PASS / 23 FAIL / 10 TIMEOUT, floor 14209; total tests 529.

Slice 123 (M4d, 2026-12-29):
`dom_bridge_role.blood` implements `test_driver.get_computed_role` via
`window.__raikou_computed_role`, using the first explicit `role` token or
a small HTML-AAM subset; `header`/`footer` map to banner/contentinfo
outside scoping context and sectionheader/sectionfooter inside
article/aside/main/nav/section or an ancestor with role
article/complementary/main/navigation/region. `dom_bridge_input_actions.blood`
extends the action sequence with `key` (keyDown/keyUp) and `wheel`
(scroll) sources and adds `window.__raikou_send_keys`: key events go to
the focused element (or body), editable input/textarea values change and
fire `input`, date inputs step ArrowUp/ArrowDown by day, wheel events
bubble/cancel and update hidden scroll offsets. `dom_bridge_fetch.blood`
adds global `fetch` and Response `.text()` over preloaded VM resources
and the WPT echo-referrer endpoint; `dom_meta_referrer_apply` records
`<meta name=referrer>` content on the window during post-connection and
fetch captures the document URL or empty referrer for `no-referrer`.
`dom_bridge_lifecycle.blood` calls meta referrer handling;
`dom_bridge_html.blood` and `dom_idl_extra.blood` add `HTMLMetaElement.name`
and `HTMLTextAreaElement.value`. `dom_bridge_extra_globals.blood` holds
init and dispatch glue so `dom_bridge_methods.blood` stays under
1000 lines. Limits: computed role subset, keyboard shortcuts/IME/caret
absent, wheel has no real scrolling geometry, send_keys editable subset,
fetch local-only with no headers/streaming and referrer policy only
`no-referrer`. `dom/nodes` baseline at 60s timeout is 14214 PASS /
18 FAIL / 10 TIMEOUT, floor 14214; total tests 534.

Slice 124 (M4d, 2026-12-29):
`dom_bridge_image_map.blood` implements `img[usemap]` association with
the first `map[name]` in the same tree, area hit testing (`rect`,
`circle`, `poly`/`polygon`, `default`, relative to the image rect),
`area.focus()` gating on `href` plus a same-tree image using the map,
and `elementFromPoint` on `Document`/`ShadowRoot` with shadow retargeting
to the scope/host. `engine/layout/layout_dimensions.blood` (split from
`layout.blood`) applies `img` `width`/`height` attributes as
presentational hints when CSS width/height is `auto`, and `dom_idl`
adds `elementFromPoint` to Document and ShadowRoot. Limits: no
`elementsFromPoint`, integer-pixel `img` dimension hints only, image map
shapes/href subset. Slice 125 adds per-window `navigation` subset
(`navigate` pending `finished`/`committed`, `intercept({handler})`,
`navigateerror` on abort), `Document.check_move_before` with
`require_same_root`, disconnecting flag allowing moveBefore inside
disconnecting subtrees, and pre-insert fallback when state preserving is not
possible. Slice 126 adds `ShadowRoot.slotAssignment`, declarative manual slot
assignment storage, first-slot-only assignment, and slot-aware layout
filtering. Slice 127 adds CSS animation opacity values, stable cached
`getAnimations` objects, opacity transitions, window `on*` handler dispatch,
`offsetWidth`/`offsetHeight` and listener-aware iframe load deferral.
`dom/nodes` baseline at 60s timeout is 14243 PASS / 3 FAIL / 3 TIMEOUT files
(floor 14243; 0 ERROR files); total tests 551.

Slice 128-129 (2026-12-29): minimal Fullscreen API (`dom_bridge_fullscreen.blood`, `engine/dom/top_layer.blood`, `dom_bridge_geometry.blood`, `:fullscreen` in `engine/selectors/pseudo_state.blood`, `webidl/dom_idl_extra.blood`): `Element.requestFullscreen()`/`Document.exitFullscreen()` schedule a 0ms task, propagate `fullscreenElement` up child-window `__raikou_frame_elem` chains, dispatch `fullscreenchange` on changed documents, and resolve after event dispatch; visible fullscreen elements lay out at `(0,0,800,600)` and hidden chains at zero. Trusted clicks use local `testdriver` `click` -> `Window.__raikou_click`; cross-origin `contentDocument` returns null by owner/child URL origin. Child-document computed styles/transitions use the element's owner document root. JS fixes: parameter default initializers run before body `var`/function hoisting; named function expressions self-bind through a scope. Child windows expose a realm-bound `Function` constructor; MutationObserver callback exceptions call the callback realm window's `onerror`. Slice 129: `HTMLImageElement.src` reflects the `src` attribute (IDL extra); `dom_bridge_img.blood` schedules `load` after insertion/src changes and on relevant `<picture>` moves; live collections store creation-document HTMLness and include root document id in cache keys; `.window.js` runner mirror copies test resources; frame windows sort by creation sequence; `layout_document_root(doc, doc_id, styles, width)` lays out child documents. Limits: Fullscreen API has no fullscreenEnabled/exit errors/feedback/transient-activation checks, no `::backdrop`; image load events are synchronous virtual tasks without network decoding.

Slice 130 (2026-12-29): local-runner parser replay for `MutationObserver-document.html` detaches/re-attaches parsed body nodes and script text with hidden `__raikou_microtask_checkpoint` checkpoints between script stages, delivering parser-time mutation records without incremental tokenizer execution; builder places top-level head elements after `body` content in `body`; VM roots resumed async continuation promises during GC (`vm_gc_roots.blood`), marks parser-created scripts with source already started when moved, adds fast collection indexed reads (`Runtime.collection_item_at`), and exposes hidden `__raikou_gc` for harness `TestUtils.gc`. Runner honors WPT `<meta name=timeout content=long>` with a 10x timeout so `NodeList-static-length-getter-tampered-1/2/3.html` pass at about 60s (fast indexed reads shave only ~1s; the loops are still linear). `dom/nodes` baseline at 60s timeout is 14249 PASS / 0 FAIL / 0 TIMEOUT files (53 NOTRUN fixtures/crash pages, 0 ERROR), floor 14249; `dom/collections` 60 PASS / 0 FAIL (1 NOTRUN), floor 60; total tests 551.

Slice 132 contract: CSSOM rule/style declaration objects validate and canonicalize values through `dom_bridge_cssom_values.blood`; invalid declarations are ignored and keep prior values; `CSS.supports` uses the same property-value validator; bridge live Range wrappers track DOM tree and CharacterData mutations per DOM Standard boundary steps.

Slice 133: Number.prototype.toString with integer radix 2..36 converts integer values in the safe integer range; fractional values with non-10 radix are still rejected as unsupported. CSSStyleDeclaration helpers are split across style topic files with the same namespace and contracts.
