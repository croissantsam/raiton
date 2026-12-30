# Testing — raikou.webidl

Unit tests are inline in `parser.blood` and `binding.blood`:
- tokenizer comments/strings/escapes/numeric defaults;
- interface members (constants, attributes, constructors, operations,
  getter/setter/deleter/stringifier, iterable/maplike/setlike,
  optional/variadic/default arguments, extended attributes);
- dictionary/partial dictionary, enum, typedef, callback, callback
  interface, namespace/partial namespace, mixin, includes, partial
  interface;
- malformed and unsupported syntax with byte offsets;
- limits (source bytes, type depth, default depth, definition count);
- binding merge order (partials, then includes), member classification,
  dictionary inheritance, namespace partial merge, overloaded
  operations;
- duplicate/unknown/cyclic validation (interfaces, dictionaries,
  namespaces, includes, enum values, attributes, fields, parents);
- `HostKind` mapping incl. typedef resolution and cycle termination.

Fuzz (`tests/fuzz/fuzz_tests.blood`): every prefix of a complex WebIDL
document must parse-or-fail cleanly and every successful parse must
build-or-fail cleanly; an adversarial corpus covers malformed comments,
strings, brackets, depth, Unicode identifiers, and unsupported forms.

WPT: upstream `webidl/` + `idlharness` suites remain NOTRUN. M4d slice 6
adds `tools/wpt/run_testharness.py` with local harness shims; local DOM/IDL
fixtures run 13 tests (7 idlharness interface checks) as a runner self-test,
not upstream conformance. Run the local tests with `blood test -k webidl`
and `python3 tools/wpt/run_testharness.py`.
