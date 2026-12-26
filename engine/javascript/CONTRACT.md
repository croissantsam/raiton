# Contract — raiton.javascript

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
slices 2–9 landed: DOM↔JS host bridge, MutationObserver JS binding
with spec-ordered microtask delivery, selector queries via
`raiton.selectors`, live NodeList/HTMLCollection bindings, a WPT
testharness/idlharness subset runner, inline event handler attributes,
MutationObserver microtask ordering, upstream `.window.js`/`.any.js`
wrapping and a `dom/collections` baseline).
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

- Limits/constants: `DEFAULT_HEAP_LIMIT_BYTES = 16777216`,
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

Not yet landed in M4b: remaining built-in objects/methods listed in
`KNOWN_LIMITATIONS.md` (Map/Set/Date/Symbol/BigInt/Proxy/Reflect,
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
- **M4d — WebIDL and DOM bindings.** `raiton.webidl` parses WebIDL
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
  tests, bounded by `heap_limit_bytes`. No JIT, no moving GC in M4.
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

- JIT compilation, moving/incremental GC, SharedArrayBuffer/Atomics,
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
- Boundary (ADR-0005): the bridge is owned by `raiton.javascript` and
  calls `raiton.dom` only through its document host-facing id/string
  functions plus `raiton.webidl` snapshot accessors and `DOM_IDL`.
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
  hidden `__raiton_node` id and the prototype for its kind; the cache,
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
  baseline of 12 PASS, 43 FAIL; other upstream suites remain NOTRUN).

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
  object property on `vm.global` (`__raiton_mutation_observers`) maps DOM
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
  It parses the DOMString with `raiton.selectors.parse_selector_list_str`;
  `None` maps to a DOMException named `SyntaxError` with message "Invalid
  selector.". The DOM document is taken/restored around the selector
  query; results are wrapped as tree-order JS arrays (`querySelectorAll`)
  or a first node wrapper/`null` (`querySelector`).
- Boundary (ADR-0005 updated): `javascript` now depends on `dom` host
  types/functions, `webidl` descriptors, and `raiton.selectors` scoped
  query functions (`selectors` already depends on `dom`; `selectors`,
  `dom` and `webidl` never depend on `javascript`; no cycle).
- Tests/fuzz/bench: 2 `dom bridge query selector ...` tests (document,
  element, fragment queries, `:scope`, static arrays, invalid selector and
  brand errors) plus 1 selectors test, 2 querySelector fuzz sources in the
  DOM bridge adversarial corpus, and `bench_dom_bridge` adds
  `querySelectorAll('p.x')` and `querySelector('#b')` per iteration.
  Total tests: 284; 29 benchmarks.
- Deliberate limits: `querySelectorAll` returns a static JS array (not a
  NodeList object); selector matching inherits the `raiton.selectors`
  subset (dynamic-state pseudo-classes match false, named namespace
  prefixes never match, no shadow scoping; `:has()` anchor behavior as in
  selectors contract). No new DOM API was added: DOM keeps arena/tree
  ownership and the bridge uses the existing Document access.
- Collections (slice 5, `engine/javascript/dom_bridge_collections.blood`):
  NodeList/HTMLCollection values are JS arrays (`Runtime.alloc_array`)
  with the interface prototype (`@@iterator` copied from
  `Array.prototype`) and hidden brand/metadata properties on a hidden
  global registry (live) or unregistered (static). `childNodes`,
  `children`, `Document.getElementsByTagName` and
  `Element.getElementsByTagName` return cached live collections
  (`children`/tag matching excludes the root for Element; `*` wildcard;
  case-insensitive tags; `namedItem` matches `id` or `name`). `item`
  coerces the argument as WebIDL unsigned long (NaN/negative/out of
  range -> 0; missing argument -> 0) and returns `null` out of range.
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
- Deliberate limits (slice 5): collections are real JS arrays
  (`Array.isArray` true); no HTMLCollection named-property access; live
  collections refresh only after bridge tree mutations; static
  `querySelectorAll` NodeList; selector subset limits remain. No new
  DOM API was added: collection ids use existing DOM helpers. The IDL
  subset adds NodeList/HTMLCollection interfaces and types.
- WPT runner tooling (slice 6, no JS runtime API change): `main.blood`
  adds `raiton js <file|-> [html-file]` to run a script with an optional
  parsed DOM document and print its result (or global `__raiton_result`
  after the end-of-script microtask checkpoint). `tools/wpt/run_testharness.py`
  concatenates local harness shims (`tools/wpt/harness/testharness.js`,
  `idlharness.js`) and test scripts, runs them through `raiton js`, and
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
