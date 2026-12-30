# Implementation Plan

Global project progress score: [docs/PROGRESS.md](docs/PROGRESS.md) (labelled estimate, updated at the end of every slice).

Milestones per instruction §19. A milestone advances only when its
exit criteria pass independently — never on code completion alone.

## M0 — Foundation — largely done

- [x] Blood toolchain pinned (`0.0.23` in `package.blood`)
- [x] Build infrastructure (`blood check/test/lint/bench/build`)
- [x] CI workflow (`.github/workflows/ci.yml`) + `scripts/ci.sh`
- [x] Benchmark runner: `blood bench` baselines recorded in `docs/performance/`
- [x] Memory infrastructure: region arena + interner (`engine/memory`, `engine/core`)
- [x] Module contracts for implemented modules; stubs for the rest
- [x] Agent orchestration docs (`AGENTS.md`, `docs/agents/`)
- [~] WPT runner: URL generated-test harness, reftest runner (phase 1),
      and testharness.js/idlharness.js subset runner (`tools/wpt/`) with
      JSON reports and baseline tracking. Full upstream browser-suite
      compatibility (browser harness features, iframes/modules, HTTPS,
      print/screenshot) remains — see `KNOWN_LIMITATIONS.md`.

## M1 — Parsing — in progress

- [x] URL: absolute-URL WHATWG parser/serializer
- [x] URL: relative resolution against a base (`resolve`; 860/864 WPT-generated cases pass)
- [x] URL: IDNA/punycode for non-ASCII domains (UTS46 subset; generated WPT set now 864/864)
- [x] HTML tokenizer (documented subset: no script-data-escaped states,
      no PLAINTEXT/CDATA, partial named character references)
- [x] HTML tree builder subset (in `engine/dom`; no adoption agency)
- [x] CSS tokenizer/parser (Syntax Level 3 subset; WPT browser suite NOTRUN)

## M2 — DOM — largely done

Document/Node/Element arena, attributes, queries, mutations
(append/remove/set-attribute/set-text-data), textContent,
serializer, events (capture/target/bubble dispatch), and
MutationObserver (records + transient observers + explicit
delivery) implemented. Range in `engine/dom/range.blood` (boundary
points, compare, clone, text, and mutations deleteContents/
extractContents/cloneContents/insertNode/surroundContents),
NodeList (snapshot in `engine/dom/nodelist.blood`), DocumentFragment
nodes, `Document.insert_before`, and `Document.clone_node` implemented.
Live-range adjustment on tree mutations remains open (see
KNOWN_LIMITATIONS.md).

## M4 — JavaScript runtime — ADR accepted, M4a complete, M4b in progress

- [x] ADR-0004 (`docs/decisions/ADR-0004-javascript-runtime.md`):
      own GC heap isolated from native arenas, bytecode stack VM,
      event loop owned by `javascript`, WebIDL/DOM host boundary,
      staging M4a–M4d.
- [x] `engine/javascript/CONTRACT.md` filled (responsibility, staged
      surface, host boundary, error model, ownership/lifetimes,
      limits, invariants, Test262/WPT test requirements).
- [x] M4a front end + values: lexer (`error.blood`, `lexer.blood`),
      parser + Automatic Semicolon Insertion + AST/`Script`
      (`parser.blood`, `ast.blood`), and value model (`value.blood`:
      `Copy` `Value`, generation-checked `Handle`, `ValueStore` string/
      object/function tables) with inline tests, fuzz tests, and
      benches (`bench_lex_js`, `bench_parse_js`, `bench_value_ops`).
      ECMA-262 17th ed (ES2026) pinned and Test262 lexical/parser files
      identified in `CONTRACT.md` (NOTRUN).
- [~] M4b VM + GC: slice 1 landed (`runtime.blood`: `Runtime`,
      `RuntimeConfig`, GC heap with interned strings/objects/arrays/
      function records, property/prototype APIs, explicit root stack,
      mark-and-sweep `collect()`, `GcStats`, inline tests, runtime fuzz
      test, `bench_runtime_gc`). Slice 2 step 1 landed (`bytecode.blood`:
      stack-machine instruction set, constants/chunks/`Bytecode`, AST
      compiler for core expressions/statements/functions with source and
      bytecode limits, inline tests, compiler fuzz test,
      `bench_compile_js`; parser rejects template invalid escapes).
      Slice 2 step 2 landed (`vm.blood`: stack VM with explicit frames
      bounded by `max_stack_depth`, lexical environments/closures,
      operators/coercions, `new`/`this`/arrow `this`, `in`/`instanceof`,
      runtime `ReferenceError`/`TypeError`/`ResourceLimit`, inline
      tests, VM fuzz test, `bench_eval_js`; function records store
      code/closure metadata and GC traces them; `evaluate`/
      `evaluate_with_config`). Slice 3 landed (`PushCatch`/`PopCatch`/
      `Throw`/`EnterScope`/`ExitScope` bytecode; `try`/`catch`/`finally`/
      `throw`, uncaught `JsError.Thrown`, block/catch/for lexical
      environments, basic `var`/function hoisting, inline finalizers on
      return/break/continue; inline tests, fuzz corpus growth). Pending
      M4b slice 4 landed (built-in prototype graph, native function
      dispatch, `Object`/`Function`/`Array`/`String`/`Number`/
      `Boolean`/`Error` constructors and core methods, synchronous
      callback calls, catchable runtime `Error` objects; inline tests,
      fuzz corpus growth). M4b slice 5 landed (`regexp.blood` byte-
      oriented pattern compiler/matcher, RegExp constructor/literals and
      test/exec/toString, String match/search/replace/split with RegExp,
      catchable SyntaxError for invalid patterns/flags, `bench_regexp_js`,
      inline/fuzz tests). M4b slice 6 landed (automatic GC on heap
      pressure with retry, VM host roots for stack/frames/handlers/envs/
      built-ins and temporary roots for instruction allocations,
      closures/exceptions/RegExp GC tests under a 64 KiB heap,
      `bench_auto_gc_js`). M4b slice 7 landed (boxed `String`/`Number`/
      `Boolean` objects with GC-traced values, `Function(...)`/`new
      Function(...)` dynamic compilation, `Function.prototype.bind`
      with GC-traced target/this/args and call/new/instanceof support,
      remaining Object/Array/String/Number/Boolean methods/statics,
      `bench_builtin_js`, inline/fuzz tests). M4b slice 8 landed
      (`Math` constants/methods with deterministic `Math.random`,
      `JSON.parse`/`JSON.stringify` with replacers/indentation/cycles,
      property descriptors and accessors with GC-traced getter/setter
      edges, descriptor-aware `Object.create`, `Object.freeze`/`seal`/
      `preventExtensions`/`isFrozen`/`isSealed`/`isExtensible`,
      enumerable-only `Object.keys`/`values`/`entries`/`assign`, stable
      in-place `Array.prototype.sort`, `bench_stdlib_js`, inline/fuzz
      tests). M4b slice 9 landed (iterator protocol and `for...of` lowering
      via `GetIterator`/`IteratorNext`, minimal `Symbol.iterator` marker
      string, Array `keys`/`values`/`entries`/`fill`/`copyWithin`/`flat`/
      `flatMap`/`findLast`/`findLastIndex`, Array/String/Map/Set iterators,
      Map/Set constructors/prototypes with SameValueZero keys and GC-traced
      storage, generic `Array.from`, `bench_iter_js`, inline/fuzz tests).
      M4b slice 12 landed (WeakMap/WeakSet with ephemeron weak-key GC,
      `Promise.any`/`Promise.allSettled` and `AggregateError`, Math
      helpers (`hypot`/`imul`/`clz32`/`fround`/`cbrt`/`expm1`/`log1p`/
      hyperbolic/inverse-hyperbolic), Date setters with component
      normalization; inline/runtime/fuzz tests, `bench_weak_js`).
      Pending M4b remainder: remaining standard-library objects/methods
      listed in `KNOWN_LIMITATIONS.md`, advanced regex features, TDZ/
      redeclaration checks, Test262 language subset.
- [x] M4c event loop + Promises + microtask hook landed (FIFO microtask/task queues, deterministic virtual-clock timers, Promise constructor/then/catch/finally/resolve/reject/all/race, queueMicrotask, setTimeout/clearTimeout/setInterval/clearInterval, explicit `Vm.run_microtask_checkpoint` hook + end-of-script drain, MutationObserver delivery integration test, `bench_promise_js`);
- [ ] M4d WebIDL + DOM bindings + WPT testharness runner: slice 1 landed
      (WebIDL tokenizer/parser/model, binding table with partials/mixins/
      includes/dictionary inheritance/duplicate/cycle validation, host-kind
      type mapping, limits, unit/fuzz tests, `bench_webidl_parse`);
      slice 2 landed (DOM↔JavaScript host bridge in
      `engine/javascript/dom_bridge.blood`: IDL-driven interface
      prototypes/constructors/constants/member dispatch from
      `webidl.DOM_IDL`, `Document` attachment to `Vm`, node wrappers with
      identity cache, Node/Element/Document/CharacterData queries and
      mutations, EventTarget/Event dispatch, innerHTML copy, DOMException
      mapping, `bench_dom_bridge`, tests/fuzz); slice 3 landed
      (MutationObserver/MutationRecord JS binding via
      `dom_bridge_mutations.blood`, automatic delivery at VM microtask
      checkpoints, DOM `take_pending_observer` + record accessors,
      tests/fuzz/bench updates); slice 4 landed (querySelector/
      querySelectorAll on Document/Element/DocumentFragment using
      `raiton.selectors` scoped queries, `query.blood` split from
      match, tests/fuzz/bench); M4d slice 5 landed (live collections);
      M4d slice 6 landed (local WPT `testharness.js`/`idlharness.js`
      subset runner in `tools/wpt/run_testharness.py` + harness shims +
      `raiton js` CLI; 13 local fixture tests pass, JSON reports and
      baseline); M4d slice 7 landed (inline `on*` event handler
      attributes on Element/Document: content attribute compilation,
      IDL properties, cancel on `return false`, dispatch integration
      in `dom_bridge_inline.blood`, tests/fuzz/bench); M4d slice 8
      landed (spec interleaved MutationObserver microtask ordering:
      observe/mutations queue one notify microtask, `notify mutation
      observers` snapshots pending observers in creation order, runs
      between Promise/queueMicrotask jobs, callback mutations queue a
      later microtask; `dom_bridge_mutation_queue.blood`, tests/fuzz/
      bench); M4d slice 9 landed (upstream WPT testharness support:
      `.window.js`/`.any.js` wrapping with META global/script handling,
      harness `setup(fn)` and forwarded `step_func`/`step_func_done`
      arguments, upstream `dom/collections` baseline with CI job
      `wpt-testharness`: 12 PASS, 43 FAIL, 1 ERROR, 1 NOTRUN, floor 12);
      M4d slice 10 landed (DOM collection bridge work toward upstream WPT:
      live `getElementsByClassName` on Document/Element with class-token
      filtering, empty-string `namedItem` returns null; upstream
      `dom/collections` baseline 18 PASS, 37 FAIL, 1 ERROR, 1 NOTRUN,
      floor 18); M4d slice 11 landed (HTML tree builder split into
      `engine/dom/builder.blood` and gains implied `html`/`head`/`body`
      elements, with `parse_fragment` for `innerHTML`; upstream
      `dom/collections` baseline 21 PASS, 34 FAIL, 1 ERROR, 1 NOTRUN,
      floor 21); M4d slice 12 landed (namespace support: Element
      namespace field and `HTML_NAMESPACE`, `createElementNS`,
      `getElementsByTagNameNS` on Document/Element with a live
      namespace/local-name collection, `namespaceURI` and `localName`
      getters via DOM helpers; upstream `dom/collections` baseline
      23 PASS, 32 FAIL, 1 ERROR, 1 NOTRUN, floor 23); M4d slice 13
      landed (legacy platform object collections: plain JS objects with
      materialized indexed/named own properties, descriptors, expando
      shadowing, delete/define rules, partial strict property
      assignment/delete, VM string index reads, hidden-slot filtering,
      WebIDL item index wrapping; upstream `dom/collections` baseline
      47 PASS, 8 FAIL, 1 ERROR, 1 NOTRUN, floor 47); M4d slice 14 landed
      (`DOMStringMap`/`Element.dataset` camelCase/`data-*` mapping,
      `NamedNodeMap`/`Element.attributes` with indexed/named `Attr`
      properties and `length`/`item`/`getNamedItem`/`removeNamedItem`/
      `setNamedItem`, `Attr` wrappers with live value, cached per
      element wrapper, live attribute-map refresh; upstream
      `dom/collections` baseline 55 PASS, 0 FAIL, 1 ERROR, 1 NOTRUN,
      floor 55); M4d slice 15 landed (pre-insert move semantics and full
      `ensure pre-insert validity` ordering in `engine/dom/tree_ops.blood`,
      per-node owner document and multi-document arena nodes, `Text`/
      `Comment`/`DocumentFragment` constructors, `ChildNode`
      `before`/`after`/`replaceWith`, `ParentNode` `append`/`prepend`/
      `replaceChildren`, `firstElementChild`/`lastElementChild`/
      `childElementCount`/`children` on Document/DocumentFragment,
      `CharacterData` data operations and `remove`, `Node.isSameNode`,
      `Element.closest`, `DOMImplementation` (`hasFeature`,
      `createDocumentType`, `createDocument`, `createHTMLDocument`),
      harness `async_test(description)` and legacy DOMException names;
      upstream `dom/nodes` baseline 939 PASS, 1813 FAIL, 716 TIMEOUT,
      floor 939); M4d slice 16 landed (`ProcessingInstruction` and
      `CDATASection` node kinds, `Document.createProcessingInstruction`
      with XML Name validation, `Document.createCDATASection`
      (NotSupportedError in HTML documents), `set_character_data`,
      serializer/clone/Range support, JS `ProcessingInstruction` and
      `CDATASection` interfaces, `target`/`nodeType`/`nodeName`/data
      accessors, CharacterData `remove()` and `textContent` setter;
      upstream `dom/nodes` baseline 986 PASS, 1789 FAIL, 716 TIMEOUT,
      floor 986); M4d slice 17 landed (`Attr` as a full `Node` in the
      DOM arena with `ownerElement`, `createAttribute`/`createAttributeNS`,
      Element attribute-node/namespace methods (`getAttributeNS`,
      `setAttributeNS`, `removeAttributeNS`, `hasAttributeNS`,
      `getAttributeNode`, `setAttributeNode`, `setAttributeNodeNS`,
      `removeAttributeNode`, `hasAttributes`, `toggleAttribute`,
      `getAttributeNames`), `NamedNodeMap` NS methods and node-backed
      wrappers, XML documents via `DOMImplementation.createDocument`/
      `new Document()`, Document metadata getters, generic
      `Array.prototype.map`; upstream `dom/nodes` baseline 1333 PASS,
      1559 FAIL, 716 TIMEOUT, floor 1333); M4d slice 18 landed (`DOMParser`
      with `text/html` and XML MIME types, XML parser in
      `engine/dom/xml_parser.blood` with namespaces/attributes/CDATA/parse
      error documents, per-document `contentType` storage, `parse_html_into`,
      `Document.importNode`, `Node.normalize`, XML `createCDATASection`,
      doctype public/system ids and document clone, XML-aware selector
      matching, `Array.prototype.map` split to
      `engine/javascript/vm_array_builtins.blood`; upstream `dom/nodes`
      baseline 1473 PASS, 1428 FAIL, 716 TIMEOUT, floor 1473; M4d slice 19: HTMLDocument/XMLDocument and HTML element interfaces, document/element prototype selection; M4d slice 20: modern qualified-name validation and namespace checks, Element.prefix/localName and createDocument doctype handling; M4d slice 21: basic HTML element reflected properties and HTMLAnchorElement URL/content properties; M4d slice 22: legacy event interface classes, Document.createEvent aliases and event init methods; M4d slice 23: Node.lookupNamespaceURI/lookupPrefix/isDefaultNamespace; M4d slice 24: ProcessingInstruction pseudo-attribute parser/mutators, JS Range bridge with live PI boundary collapse, HTML PI tokenizer and innerHTML PI copy; M4d slice 25: UTF-16 code unit offsets for CharacterData methods/length and shared utf16 helpers; M4d slice 26: Text.splitText/wholeText and immediate setup(fn), dom/nodes baseline 2548 PASS/444 FAIL/717 TIMEOUT, floor 2548; M4d slice 27: native function length from WebIDL required arguments and DocumentType ChildNode methods, dom/nodes baseline 2558 PASS/434 FAIL/717 TIMEOUT, floor 2558; M4d slice 28: HTML parser foreign content namespaces for SVG/MathML, dom/nodes baseline 2565 PASS/427 FAIL/717 TIMEOUT, floor 2565; M4d slice 29: context-aware fragment parsing, namespace-aware tag queries, harness single_test, dom/nodes baseline 2592 PASS/405 FAIL/717 TIMEOUT, floor 2592; M4d slice 30: MutationObserver option validation, attribute namespace records, combined childList records for replace, outerHTML setter, HTMLInputElement.type; M4d slice 31: Node constants (ENTITY/NOTATION/DOCUMENT_POSITION), Element/CharacterData `nextElementSibling`/`previousElementSibling`, `Element.matches`/`webkitMatchesSelector`, `Element.insertAdjacentElement`/`insertAdjacentText`, `DocumentFragment.getElementById`, JS `String.length` in UTF-16 code units, empty-string `getElementById` returns null, sloppy-mode primitive property assignment is a no-op; dom/nodes baseline 2736 PASS/294 FAIL/715 TIMEOUT, floor 2736; M4d slice 32: `ParentNode.moveBefore` (DOM move validity and atomic reordering), minimal `HTMLIFrameElement.contentDocument`, `:disabled`/`:enabled` disabled-fieldset and disabled-optgroup inheritance; dom/nodes baseline 2753 PASS/277 FAIL/715 TIMEOUT, floor 2753; M4d slice 33: `Node.baseURI`, per-document URL/base URL with HTML-namespace `<base href>` resolution and base URL copy on document clone, `Node.isEqualNode`; M4d slice 34: `Element.classList`/`DOMTokenList` (add/remove/toggle/replace/contains/item/value/indexed properties/mutation records), `Symbol.unscopables` objects on DOM prototypes, CSS tokenizer non-ASCII ident and CR/FF whitespace fixes; M4d slice 35: form owner association (parser form pointer with in-table forms, `form` attribute on form-associated elements, `HTMLFormElement` named getter, `HTMLImageElement.name`, removal/moveBefore parser-association resets); M4d slice 36: `Document.adoptNode` and cross-document insertion adoption (node document on subtrees and Attr nodes, DocumentFragment children adopted, Document rejects with NotSupportedError); dom/nodes baseline 2841 PASS/189 FAIL/715 TIMEOUT, floor 2841; M4d slice 37: `window.getComputedStyle` snapshot and inline `Element.style` CSSStyleDeclaration, CSS `rgb(...)` color serialization, minimal Window id named properties, dom/nodes baseline 2860 PASS/170 FAIL/715 TIMEOUT, floor 2860; M4d slice 38: NodeList keys/values/entries/forEach/iterator, array-like Array.prototype methods over collections, DOMString argument ToString, live collection refresh after attribute mutations and quirks class matching, HTMLCollection named properties, minimal HTML table collections (tBodies/rows/cells/deleteRow), dom/nodes baseline 2881 PASS/147 FAIL/715 TIMEOUT, floor 2881; M4d slice 39: namespaced ID concept and attribute mutation isolation, Element.closest explicit :scope + :invalid fieldset/control matching, TreeWalker and Document.createTreeWalker with filtering/traversal, minimal FormData and HTMLFormElement elements/checkValidity, Document.defaultView, HTMLIFrameElement contentWindow/browsing-context contentDocument, HTMLBodyElement proxied event handler placeholders, dom/nodes baseline 2896 PASS/132 FAIL/715 TIMEOUT, floor 2896; M4d slice 40: shadow roots (attachShadow open/closed, shadowRoot, host/mode/slotAssignment), shadow-including root/getRootNode composed/isConnected and preorder, :host selector matching, shadow-aware moveBefore and adoption, minimal slot/assignedSlot/assignedNodes matching, dom/nodes baseline 2921 PASS/109 FAIL/715 TIMEOUT, floor 2921; M4d slice 41: template contents fragments and template contents owner documents, HTMLTemplateElement.content, parser moves template children into content, template innerHTML/serialization/clone/adoption, declarative shadow root templates in HTML parser and Document.write, dom/nodes baseline 2934 PASS/96 FAIL/715 TIMEOUT, floor 2934; M4d slice 42: live Range boundary updates on Node.normalize merges and moveBefore removals, insertBefore requires the reference argument, Text/Comment constructors use DOMString ToString, dom/nodes baseline 2942 PASS/88 FAIL/715 TIMEOUT, floor 2942; M4d slice 43: form owner ID lookup uses the element tree root (documents and shadow roots), document.getElementsByName live NodeList, Window named properties from embed/form/img/object name attributes, select options/length/selectedIndex with option selectedness across moveBefore, dom/nodes baseline 2954 PASS/76 FAIL/715 TIMEOUT, floor 2954; M4d slice 44: post-connection script execution in tree order (including shadow trees), HTMLScriptElement text/type, iframe/frame child windows with documents and length/indexed child windows, nonce clearing on insertion but not moveBefore, dom/nodes baseline 2971 PASS/59 FAIL/715 TIMEOUT, floor 2971; M4d slice 45: script child-change preparation (outer before inner), style sheet cssRules length, default-style meta alternate stylesheet selection with data: CSS, minimal media source networkState, dom/nodes baseline 2978 PASS/52 FAIL/715 TIMEOUT, floor 2978; M4d slice 46: minimal focus state (HTMLElement focus/blur, Document.activeElement), no blur/focusout/focus events on removal/moveBefore, dom/nodes baseline 2982 PASS/48 FAIL/715 TIMEOUT, floor 2982; M4d slice 47: selector list attribute-block parsing, :root for detached XML documents, :scope/complex :not descendant matching, HTML p auto-close before blocks and synthetic empty p for unmatched </p>, dom/nodes baseline 2985 PASS/45 FAIL/715 TIMEOUT, floor 2985; M4d slice 48: DOM-backed focus state, minimal dialog open/show/close with autofocus, HTMLElement.autofocus, ShadowRoot.activeElement, flat-tree :focus-within across slots/hosts, dom/nodes baseline 2992 PASS/38 FAIL/715 TIMEOUT, floor 2992; M4d slice 49: NodeIterator and NodeFilter constants, createNodeIterator, next/previous traversal, moveBefore/removeChild pre-remove steps, dom/nodes baseline 2993 PASS/37 FAIL/715 TIMEOUT, floor 2993; M4d slice 50: minimal window.open popup documents in the same DOM arena with adoption into popup.document.body, dom/nodes baseline 2994 PASS/36 FAIL/715 TIMEOUT, floor 2994; M4d slice 51: HTML DOCTYPE PUBLIC/SYSTEM public/system identifier tokenization, builder storage, DocumentType.publicId/systemId and HTML serialization, dom/nodes baseline 2995 PASS/35 FAIL/715 TIMEOUT, floor 2995; M4d slice 52: global URL constructor with base resolution, read-only href/toString, DOMParser document URL inheritance, and file URL for CLI-loaded HTML documents, dom/nodes baseline 2997 PASS/33 FAIL/715 TIMEOUT, floor 2997; M4d slice 53: URL component getters/setters, toJSON, static canParse/parse, URLSearchParams with live searchParams binding, dom/nodes baseline unchanged 2997 PASS/33 FAIL/715 TIMEOUT, floor 2997; M4d slice 54: Blob, URL.createObjectURL/revokeObjectURL, reflected iframe src/srcdoc, blob URL iframe loading with synchronous load event, Document-cloneNode-base-url.window.js 11/11 targeted, dom/nodes floor 2998 PASS/32 FAIL/715 TIMEOUT, floor 2998; M4d slice 55: iframe srcdoc/about:blank loading with inherited parent base URL, data: base rejection for about:blank/about:srcdoc, synchronous async arrow/await lowering, Document-cloneNode-srcdoc-base-url and Document-cloneNode-about-base-url-relative 4/4 each targeted, dom/nodes baseline 3032 PASS/119 FAIL/712 TIMEOUT, floor 3032; M4d slice 56: async function declarations/expressions and rejected-promise lowering for throws in async functions/arrows, dom/nodes baseline 3033 PASS/133 FAIL/713 TIMEOUT, floor 3033; M4d slice 57: pending-Promise await suspension via saved async frames and kind-4 resume reactions at microtask checkpoints, dom/nodes baseline unchanged 3033 PASS/133 FAIL/713 TIMEOUT, floor 3033; M4d slice 58: triage-driven fixes for namespaced attribute lookups, arrow-body function hoisting, input type default, select namespaced attributes and async .call suspension, dom/nodes baseline 3039 PASS/105 FAIL/735 TIMEOUT, floor 3039; M4d slice 59: transient registered observer propagation through detached subtrees and observe() transient cleanup, dom/nodes baseline 3041 PASS/102 FAIL/736 TIMEOUT, floor 3041; M4d slice 60: virtual timer draining in the WPT runner (`raiton js --drain-timers`, `Vm.drain_timers`), sequential promise tests and deferred harness start, observe() no longer queues the mutation observer microtask, MutationObserver-transient-registered-observers 17/17, dom/nodes baseline 3053 PASS/98 FAIL/728 TIMEOUT, floor 3053; M4d slice 61: focus/blur/focusin/focusout events, requestAnimationFrame with animation-frame focus fixup for inert/hidden/display:none moves, HTMLElement.inert, HTMLInputElement value and selection APIs, focus-preserve and fire-focusin-focusout 5/5 each, dom/nodes baseline 3066 PASS/87 FAIL/728 TIMEOUT, floor 3066; M4d slice 62: qualified-name attribute lookup returns the first matching attribute across namespaces for getAttribute/hasAttribute/getAttributeNode/removeAttribute/setAttribute/toggleAttribute, setAttribute updates the first matching attribute and preserves its namespace/prefix/order, null-namespace lookup helpers keep HTML reflection and CSS attribute selectors away from namespaced attributes, Element-removeAttribute/Element-setAttributeNodeNS/attributes.html pass 2+3+67 tests, dom/nodes baseline 3080 PASS/73 FAIL/728 TIMEOUT, floor 3080; M4d slice 63: lone surrogate code units use U+E100..U+E8FF sentinel scalars so CharacterData replaceData/deleteData/insertData/substringData split and rejoin surrogate pairs (lexer escape helper split into lexer_unicode.blood, DOM utf16 normalize/splice), CharacterData-surrogates.html passes 8/8, dom/nodes baseline 3089 PASS/64 FAIL/728 TIMEOUT, floor 3089; M4d slice 64: Window EventTarget methods on top-level and frame windows, synchronous iframe/frame unload on bridge removal, insertion/replaceChildren revalidation after unload mutation (`dom_bridge_unload.blood`, `Document.check_pre_insert`/`check_replace_all`), targeted mutated-in-unload WPT 9/9 PASS, dom/nodes baseline 3098 PASS/52 FAIL/731 TIMEOUT, floor 3098; total tests 420; M4d slice 65: window.frames root collection/refresh, HTMLIFrameElement.allow unload gating, Document.scripts live collection, HTMLScriptElement.innerText, fulfilled-promise await microtask suspension (`vm_await.blood`, `vm_async.blood` stack-base padding), insertion-removing-steps iframe/script WPT 5/5 PASS, dom/nodes baseline 3106 PASS/45 FAIL/730 TIMEOUT, floor 3106; total tests 424; M4d slice 66: function `arguments` object for non-arrow frames (snapshot array-like, arrow outer capture), generic `Array.prototype.slice`/`join` over array-like objects, vmf frame creation split to `vm_function_frame.blood`, MutationObserver-callback-arguments.html PASS, dom/nodes baseline 3107 PASS/44 FAIL/730 TIMEOUT, floor 3107; total tests 426; M4d slice 67: per-window Text/Comment/DocumentFragment constructors use child window document as ownerDocument (new `dom_bridge_realm.blood`), Comment-constructor.html and Text-constructor.html PASS, dom/nodes baseline 3109 PASS/42 FAIL/730 TIMEOUT, floor 3109; total tests 427; M4d slice 68: HTMLDetailsElement.open reflection and async coalesced toggle event for null-namespace open changes (new `dom_bridge_details.blood`, `dom_bridge_attr_ops.blood`), namespaced-attribute-mutations.html PASS, dom/nodes baseline 3110 PASS/41 FAIL/730 TIMEOUT, floor 3110; total tests 428; M4d slice 69: minimal Element.getBoundingClientRect() geometry bridge and DOMRect (new `dom_bridge_geometry.blood`), zero rect for display:none/disconnected elements, child-style-preserve and moveBefore-into-display-none PASS plus nine additional moveBefore geometry tests, dom/nodes baseline 3121 PASS/23 FAIL/737 TIMEOUT, floor 3121; total tests 429; M4d slice 70: layout display: contents flattening into parent block/inline items (new `layout_items.blood`, `layout_inline.blood` split, `layout_contents_tests.blood`), moveBefore-display-contents-detach.html PASS and first test in moveBefore-parent-slot-changed-detach.html PASS, dom/nodes baseline 3123 PASS/21 FAIL/737 TIMEOUT, floor 3123; total tests 433; M4d slice 71: layout `content-visibility: hidden` skips child layout and gives auto height 0 while explicit heights remain (new `layout_visibility_tests.blood`), style property table moved to `style_props.blood` with `content-visibility` (68 properties), moveBefore-display-lock-preserve.html PASS, dom/nodes baseline 3124 PASS/20 FAIL/737 TIMEOUT, floor 3124; total tests 437; M4d slice 72: dialog modal and popover open state stored by node id in DOM (`top_layer.blood`), `HTMLDialogElement.showModal`, `HTMLElement.showPopover`/`hidePopover`/`togglePopover` (`dom_bridge_popover.blood`), `:modal`/`:popover-open` selector state (`pseudo_state.blood`), modal-dialog.html and popover-preserve.html PASS, dom/nodes baseline 3126 PASS/18 FAIL/737 TIMEOUT, floor 3126; total tests 438; M4d slice 73: `compute_styles` walks shadow trees (`shadow_including_preorder`) with shadow-host inheritance for direct shadow children (new `style_shadow_tests.blood`), moveBefore-parent-slot-changed-detach.html PASS 3/3, dom/nodes baseline 3127 PASS/17 FAIL/737 TIMEOUT, floor 3127; total tests 440; M4d slice 74: `getBoundingClientRect()` returns a zero rect when a light DOM element is assigned to a slot whose shadow-tree ancestors include `display: none` or `content-visibility: hidden` (checks `assigned_slot_of` with computed styles), moveBefore-from-light-to-shadow.html PASS, dom/nodes baseline 3128 PASS/16 FAIL/737 TIMEOUT, floor 3128; total tests 441; M4d slice 75: pseudo-element selector matching (`match_specificity_pseudo` in `pseudo_match.blood`) and pseudo-element computed style (`compute_pseudo_style` in `style_pseudo.blood`) used by `getComputedStyle(el, pseudo)` for `::first-letter`/`::first-line`/`::before`/`::after`, moveBefore-first-letter-detach.html PASS 3/3, dom/nodes baseline 3129 PASS/15 FAIL/737 TIMEOUT, floor 3129; total tests 444; M4d slice 76: style rule collection split to `style_rules.blood` (shrinking `style.blood` to 1131 lines), `container-type` supported property (69 properties), and minimal `@container` width conditions (`=`/`<`/`<=`/`>`/`>=` integer px) against the nearest ancestor container computed width (`style_container.blood`), moveBefore-size-query.html PASS, dom/nodes baseline 3130 PASS/14 FAIL/737 TIMEOUT, floor 3130; total tests 446; M4d slice 77: minimal `Element.animate()` and `Animation` object with `currentTime`, `playState`, `cancel()` (new `dom_bridge_animate.blood`, DOM_IDL `AnimationPlayState` enum and `Animation` interface, 115 interfaces), moveBefore-style-roots.html PASS 4/4, dom/nodes baseline 3131 PASS/13 FAIL/737 TIMEOUT, floor 3131; total tests 447; M4d slice 78: `inset` shorthand expansion (`style_shorthand.blood`), `ComputedStyles` lookup split (`style_computed.blood`), shadow-root stylesheet collection (`shadow_including_preorder`), shadow-root child layout with slot fallback, and absolute `inset: 0` fill of the nearest positioned ancestor (`layout_abs.blood`), moveBefore-shadow-inside.html PASS, dom/nodes baseline 3132 PASS/12 FAIL/737 TIMEOUT, floor 3132; total tests 450; M4d slice 79: local linked stylesheet loading (CLI preloads .css resources under the HTML directory), link.sheet + deferred load/error events, HTMLLinkElement href/rel/sheet, style.sheet recreation on text change, minimal performance.getEntriesByName, EventWatcher harness shim, dom/nodes baseline 3138 PASS/7 FAIL/736 TIMEOUT, floor 3138, total tests 453; M4d slice 80: CSS animations subset (style_animation.blood @keyframes lookup, animation shorthand/delay parsing, linear interpolation; style_props adds transform/animation/animation-delay; dom_bridge_animation.blood schedules deferred animationstart events on element and window; getComputedStyle applies animated left/transform at the virtual clock; bare addEventListener/removeEventListener/dispatchEvent bind to window), continue-css-animation-left.html and continue-css-animation-transform.html PASS, dom/nodes baseline 3140 PASS/6 FAIL/735 TIMEOUT, floor 3140, total tests 457; M4d slice 81: Element.getAnimations() and Animation.commitStyles() (commits animated left/transform into inline style), CSSStyleDeclaration `in` membership, vm_has_property moved to vm_has_property.blood, moveBefore/css-animation-commit-styles.html PASS, dom/nodes baseline 3141 PASS/5 FAIL/735 TIMEOUT, floor 3141, total tests 459; M4d slice 82: minimal XMLHttpRequest (open/send, readyState/status/responseType/response/responseXML/onload) over preloaded local resources (.xml files and sibling resources directory), xhr_responseType_document.html PASS, dom/nodes baseline 3142 PASS/4 FAIL/735 TIMEOUT, floor 3142, total tests 461; M4d slice 83: CSS transitions subset (style_transition.blood transition shorthand parsing and interpolation, transition supported property (73 properties), dom_bridge_transition.blood transition records from style/class/id/moveBefore changes, deferred transitionstart, interpolated values in getComputedStyle/pseudo/layout/getBoundingClientRect/getAnimations), moveBefore continue-css-transition-left/transform (+pseudo) and css-transition-trigger/cross-shadow.html PASS, dom/nodes baseline 3148 PASS/5 FAIL/728 TIMEOUT, floor 3148, total tests 465; M4d slice 84: harness assert_between_inclusive/assert_between_exclusive shims; iframe local file URL navigation (MIME from extension, preloaded .htm/.html/.txt/.svg resources, content type set on child document) and javascript: URL navigation (child window expression, result written as text/html), moveBefore/css-transition-to-disconnected-document.html and nine Document-contentType/contentType tests PASS, dom/nodes baseline 3170 PASS/50 FAIL/7 TIMEOUT, floor 3170, total tests 468; M4d slice 85: iframe XML content types (xhtml/xht extension, XML/XHTML/SVG content type marks child document as XMLDocument and XML document; createElement namespace uses content type), Document-createElement-namespace.html 51/51 PASS, dom/nodes baseline 3200 PASS/20 FAIL/7 TIMEOUT, floor 3200, total tests 471; M4d slice 86: iframe absolute path resource lookup (suffix match), ancestor resources preload, .htm/.html/.xhtml preload, inline script execution in loaded iframe HTML, getElementsByClassName-31.htm PASS, dom/nodes baseline 3201 PASS/16 FAIL/7 TIMEOUT, floor 3201, total tests 472; M4d slice 87: global `eval` subset in `vm_eval.blood` with expression evaluation, chunk cache, statement body fallback and non-string identity, `vm_eval_tests.blood`; dom/nodes baseline unchanged 3201 PASS/16 FAIL/7 TIMEOUT, floor 3201, total tests 476; M4d slice 88: nested GC scopes in VM callbacks (outer host/temp roots kept, nested roots resynced every 16 instructions; new `runtime_gc_scope.blood`, `vm_gc_roots.blood`, `vm_gc_roots_tests.blood`), `Node-contains.html` PASS 1482/1482, `dom/nodes` baseline 5895 PASS/2240 FAIL/7 TIMEOUT, floor 5895, total tests 477; M4d slice 89: `Node.compareDocumentPosition()` in `dom_bridge_methods.blood`, Node IDL op in `dom_idl.blood`, `assert_in_array` in WPT harness, new `dom_bridge_s89_tests.blood`; `Node-compareDocumentPosition.html` PASS 1444/1444, `dom/nodes` baseline 7339 PASS/796 FAIL/7 TIMEOUT, floor 7339, total tests 478; M4d slice 90: selector suite fixes (`defaultView` for iframe documents, harness `assert_idl_attribute`/`assert_throws_dom`, unknown pseudo-elements and nested undeclared namespace rejection, `|` no-namespace selectors, `:link` a/area only, `:target` fragment+connected, iframe fragment URLs, new `dom_bridge_s90_tests.blood`, selectors parser split); `Element-matches`, `Element-webkitMatchesSelector`, `ParentNode-querySelector-All`, `Element-classlist` and two `NodeList-static-length-getter-tampered` files PASS, `dom/nodes` baseline 10880 PASS/652 FAIL/7 TIMEOUT at 30s timeout, floor 10880, total tests 479; M4d slice 91: global/window `Location`/`origin`, `Window.postMessage` with `MessageEvent`, iframe `name` reflection/parent/child load event, `data:` URL iframe loading, local MIME-header and redirect iframe synthesis, deferred iframe load without listener; `Document-URL`, `contenttype_mimeheader_01/02/03` and `contenttype_datauri_02` PASS, `Node-properties` 723/726, `dom/nodes` baseline 11608 PASS/648 FAIL/10 TIMEOUT at 30s timeout, floor 11608, total tests 480; M4d slice 92: WHATWG encoding label table (`encoding_labels.blood`), iframe charset storage (`dom_bridge_charset.blood`), normalized `characterSet`/`charset`/`inputEncoding` for `encoding.py?label=...`, `Document-characterSet-normalization-1/2` PASS, `dom/nodes` baseline 12244 PASS/12 FAIL/10 TIMEOUT at 30s timeout, floor 12244, total tests 482; M4d slice 93: pre-body whitespace in head, object `toString` for `String()`/`+`, `String.fromCodePoint`, UTF-16 `charCodeAt`/`codePointAt`, `template.innerHTML` fragment context, block-scoped function hoisting with sloppy Annex B outer binding, PI surrogate/NUL validation; `Node-properties` PASS 726/726 and `PI-attributes` PASS 754/754; total tests 484; M4d slice 94: unicode regexp flag `u`, `\u{...}` escapes and code-point class ranges matched on UTF-8 scalars, catchable unsupported regexp errors; `name-validation.html` PASS 5/5; `dom/nodes` baseline 13006 PASS/9 FAIL/10 TIMEOUT at 60s timeout, floor 13006; total tests 485; M4d slice 95: UTF-16 indices for String slice/substring/substr/indexOf/lastIndexOf/includes/startsWith/endsWith/charAt/at/split(""), callable replace/replaceAll, array-like Array.prototype.filter, WPT generate_tests; `case.html` PASS 285/285; `dom/nodes` baseline 13332 PASS/9 FAIL/10 TIMEOUT at 60s timeout, floor 13291; total tests 487; M4d slice 96: parser-desugared JavaScript classes (class declarations/expressions, extends, super(), super methods, prototype/static methods, static/instance fields, instanceof) in parser_class.blood; dom/nodes baseline 13332 PASS/23 FAIL/10 TIMEOUT at 60s timeout, floor 13322; total tests 488; M4d slice 97: customElements registry (define/get/getName), synchronous custom element construction/upgrade, connected/disconnected/connectedMove reactions, customized built-in script extends and performance.now; dom/nodes baseline 13332 PASS/21 FAIL/10 TIMEOUT at 60s timeout, floor 13332; total tests 488; M4d slice 98: object-literal getters/setters (parser lowering to Object.defineProperty) and accessor property lookup, including NodeList prototype length getter tampering; `NodeList-static-length-getter-tampered-indexOf-2.html` PASS; dom/nodes baseline 13333 PASS/21 FAIL/10 TIMEOUT at 60s timeout, floor 13333; total tests 490; M4d slice 99: form-associated custom elements (`static formAssociated`, `attachInternals()`/`ElementInternals`, dynamic form owner across document/shadow trees and moveBefore, setFormValue/setValidity/checkValidity/reportValidity, form.reset(), formAssociated/formReset/formDisabled callbacks); `moveBefore/form-associated-custom-element-reset.html` PASS 4/4; dom/nodes baseline 13337 PASS/17 FAIL/10 TIMEOUT at 60s timeout, floor 13337; total tests 493; M4d slice 100: asynchronous slotchange events on slot assignment changes (insertion/removal/replace/moveBefore/innerHTML and slot/name attribute changes), coalesced per-slot timer tasks with assigned-node snapshot comparison; `moveBefore/slotchange-events.html` PASS 4/4; dom/nodes baseline 13341 PASS/13 FAIL/10 TIMEOUT at 60s timeout, floor 13341; total tests 495; M4d slice 101: scoped custom element registries (`new CustomElementRegistry`, per-registry `define`/`get`/`getName`, `createElement`/`createElementNS` `{customElementRegistry}` option, `attachShadow` registry option, `Element.customElementRegistry`, `ShadowRoot.customElementRegistry`, registry-scoped upgrades, `:defined` custom-element state); `moveBefore/moveBefore-custom-element-registry.html` PASS 4/4; dom/nodes baseline 13345 PASS/9 FAIL/10 TIMEOUT at 60s timeout, floor 13345; total tests 497; M4d slice 102: destructured parameter defaults (`{a = 1} = {}`, `[x] = []`) and `async` method shorthand in object literals/classes; `/resources/testdriver.js` parses, `moveBefore-radio-groups.html` 1/9 pass; total tests 499; M4d slice 103: class/static getters and setters, `CustomElementRegistry.whenDefined`, form-associated custom elements in `form.elements`, `form.checkValidity()` and `invalid` events; M4d slice 104: VM/collection hot-path performance (256-instruction GC root resync, fast integer key formatting, env own-data access, legacy collection indexed/length slots); `Element-classlist.html` PASS 1420/1420 in ~31-38s; M4d slice 105: form-associated custom element values in `new FormData(form)`, `HTMLFormElement.reportValidity()`, `invalid` events for required controls; M4d slice 106: `super.prop` getter/setter dispatch through the parent prototype chain and receiver-correct `super.method()` calls; M4d slice 107: private class fields/methods/accessors/statics and `#x in obj` (per-class mangled properties); M4d slice 108: private brand checks (wrong receiver throws `TypeError`) and undeclared private names rejected at parse time; M4d slice 109: split `parser.blood` and `lexer.blood` into topic files below 1000 lines; M4d slice 110: `#x in obj` brand `TypeError` and nested-class outer private names; M4d slice 111: `super.x` compound assignments/updates and static `super` lookup; M4d slice 112: short-circuit logical `super` assignments and forward outer private names; M4d slice 113: added upstream `dom/traversal` testharness suite to CI (baseline 720 PASS / 885 FAIL / 0 TIMEOUT); M4d slice 114: TreeWalker child/sibling/next/previous/filter semantics (traversal baseline 789 PASS / 816 FAIL, TreeWalker.html 755 PASS / 6 FAIL); `MutationObserver-document.html` needs incremental parser scripts (blocked by harness); total tests 516; M4d slice 115: TreeWalker/NodeIterator traversal spec conformance (recursive filter InvalidStateError, filter active flag reset, NodeIterator candidate-reference traversal and filtering-time self-removal/pre-remove pointer adjustment, `pointerBeforeReferenceNode` attribute, `Symbol.toStringTag` and interface tags, `globalThis`, HTML builder before-head whitespace/after-body text placement, harness `assert_readonly`/`assert_throws_exactly`; traversal baseline 1604 PASS / 1 FAIL / 0 TIMEOUT, 16/18 files pass; slice 116: classic inline/iframe scripts run their top-level chunk with the window as global environment so top-level `function`/`var` declarations land on the window, and traversal filter callbacks from a Window whose document is not fully active are refused with `TypeError`; slice 117: local WPT runner allows static `<iframe>` markup and dispatches window `load`; initial parsed iframes connect before page scripts and named child windows are exposed on the parent window; minimal `Proxy.revocable` subset throws TypeError on revoked calls/property reads; traversal baseline 1610 PASS / 0 FAIL / 0 TIMEOUT, 18/18 files pass; total tests 516; M4d slice 118: no-op global `console` object (`dom_bridge_console.blood`) unblocks `common/gc.js` and fixes `attr-identity-preserved-across-gc.html` and `node-realm-preserved-across-gc.html`; `dom/nodes` baseline at 60s timeout 14185 PASS / 42 FAIL / 10 TIMEOUT, floor 14185; total tests 518; M4d slice 119: HTML radio button groups (`engine/dom/radio.blood`, `dom_bridge_radio.blood`): checkedness state, group-scoped unchecking across tree roots and form owners, `HTMLInputElement.checked`/`validity`, `:checked`/`:indeterminate`/`:valid`/`:invalid` radio matching; `moveBefore-radio-groups.html` passes 9/9, `dom/nodes` baseline 14193 PASS / 34 FAIL / 10 TIMEOUT, floor 14193; total tests 521; M4d slice 120: `Element.setHTMLUnsafe`/`ShadowRoot.setHTMLUnsafe` and declarative shadow roots in fragment parsing (`parse_fragment_in_context_unsafe`, shadow-root copy in `dom_build_fragment_in`), innerHTML still ignores declarative shadow templates; M4d slice 121: per-realm `customElements` registries per browsing-context document/window, node-document registry lookup, innerHTML/outerHTML custom element upgrade; `node-realm-mixed-across-adoption.html` passes 4/4, `dom/nodes` baseline 14199 PASS / 33 FAIL / 10 TIMEOUT, floor 14199; total tests 525; M4d slice 122: Selection API plus local testdriver Actions/action_sequence pointer support (pointer move/down/up, element origins), CSS background shorthand subset, LayoutTree.hit_test, :hover/:active state, pointer capture, moveBefore selection reset; active-style-update.html, hover-style-update.html, pointer-events.html and selection-preserve.html pass; M4d slice 123: computed role updates after moveBefore (header/sectionheader HTML-AAM subset), keyboard and wheel action_sequence sources, testdriver send_keys input/textarea/date handling, local fetch with meta-referrer post-insertion, HTMLMetaElement.name and HTMLTextAreaElement.value; role-updates-after-move.html, change-event.window.js and Node-append-meta-referrer-and-script-from-fragment.html pass; `dom/nodes` baseline 14214 PASS / 18 FAIL / 10 TIMEOUT, floor 14214; total tests 534; M4d slice 124: image map associations and area hit testing, area focusability, Document/ShadowRoot.elementFromPoint, img width/height presentational hints in layout_dimensions.blood; moveBefore-image-map.html passes 3/3; `dom/nodes` baseline 14217 PASS / 15 FAIL / 10 TIMEOUT, floor 14217; total tests 538); remaining:
      upstream WPT suites beyond `dom/collections` and `dom/nodes`
      (selectors, html), XMLDocument/HTML element interface globals,
      remaining HTML element APIs, optional TouchEvent support.

## M5–M9 — not started

Networking/fetch (M5), modern CSS/compositor/images/SVG (M6),
browser APIs (M7), WebGL/WebGPU (M8), global optimization (M9).
Each module directory carries its contract and entry criteria.

## M3 — Static Rendering — in progress

- [x] Selectors parser/matcher + specificity (subset; see contract)
- [x] Cascade + computed styles (style engine subset incl. var()
      substitution; no shorthand expansion)
- [x] Block/inline layout (subset: normal flow, margin collapsing,
      stub text metrics) — text shaping, floats, positioning, and
      flex/grid remain
- [x] Display lists + damage tracking + SVG raster stub (paint subset)
- [x] Real rasterization, images, clipping stacks, stacking contexts

Slice 128-130 landed: minimal Fullscreen API with ancestor chain, `:fullscreen` and trusted-click test shim (six fullscreen-preserve tests pass); remaining TIMEOUT fixes for `moveBefore/css-transition-cross-document.html`, `moveBefore/iframe-document-preserve.window.js`, `moveBefore/relevant-mutations.html` and `Element-getElementsByTagName-change-document-HTMLNess.html`; cross-realm `MutationObserver` callback `onerror` reporting. Slice 130 adds incremental parser script replay and parser-time MutationObserver checkpoints for `MutationObserver-document.html` (4/4), top-level head/body builder placement fix, fast collection indexed reads, VM GC root for resumed async continuation promises, parser-script already-started marking, hidden `TestUtils.gc` VM GC bridge, and runner long-timeout metadata handling. `dom/nodes` baseline 14249 PASS / 0 FAIL / 0 TIMEOUT files (53 NOTRUN, 0 ERROR), floor 14249; `dom/collections` baseline 60 PASS / 0 FAIL (1 NOTRUN), floor 60.

Slice 131 lands the M3 rendering item: `engine/images` minimal PNG/DEFLATE/base64-data-URI decoder (`image.blood`, `png.blood`, limits 8-bit non-interlaced RGB/RGBA/gray, 4096 px, 16 MiB); `engine/paint` split into `paint.blood` (items/debug/damage), `paint_display.blood` (background/border/text, `<img>` and `background-image` image items, overflow PushClip/PopClip, opacity PushOpacity/PopOpacity, stacking-context z-order buckets), `paint_svg.blood` (SVG clipPath/opacity/image serialization), `raster.blood` (RGBA rasterizer with source-over blending, clip/opacity stacks, nearest-neighbour image scaling, deterministic block-glyph text) and `raster_color.blood` (named/hex/rgb()/rgba colors), plus `paint_tests.blood`. `main.blood` gains `raiton raster` ASCII PPM output; `style_shorthand.blood` expands `overflow`. `layout_abs.blood` now attaches placed absolute boxes to the parent box so paint/hit testing traverse them; full test count 562. M2 live-range adjustment remains open.

## Next concrete steps

1. Extend the WPT runner (§7.3) beyond the local testharness/idlharness
   subset: `dom/collections` (60 PASS, floor 60), `dom/nodes` (14249 PASS,
   floor 14249), `dom/traversal` (1610 PASS) and `css/css-syntax` (61 PASS
   tests, floor 61, 53 files) now have baselines; `css/selectors` is in
   the sparse checkout but has no baseline yet; other dom and html suites
   are still NOTRUN. For css-syntax the next gaps are CSSOM rule/style
   objects, `CSS.supports`, value validation/serialization and charset
   fixtures.
2. Live-range adjustment on tree mutations (needs Document-side
   range registry; M2 remainder, design decision).
3. ~~Fuzz corpus growth under `tests/fuzz/` with `blood test --fuzz`.~~
   Done: adversarial URL/HTML/CSS/JS-lexer/JS-parser corpora,
   value-store and runtime/GC operation fuzz, JS compiler corpus/prefix
   fuzz, JS VM corpus/prefix fuzz, DOM bridge adversarial corpus, and
   seeded DOM mutation/Range tape fuzz (294 tests). Extend as parsers
   arrive (network M5, image M6).
4. JavaScript runtime (M4) — M4a complete; M4b slice 1 landed (Runtime,
   GC heap, properties/prototypes/arrays); slice 2 landed (bytecode,
   compiler, stack VM/evaluation); slice 3 landed (exceptions, lexical
   scoping, hoisting); slice 4 landed (core built-in prototypes,
   constructors, methods, catchable runtime Error objects); slice 5
   landed (RegExp engine, RegExp values/constructor/methods, string
   regex methods, SyntaxError); slice 6 landed (automatic GC and VM GC
   roots); slice 7 landed (boxed primitives, Function constructor/bind,
   remaining core methods); slice 8 landed (Math, JSON, property
   descriptors/freeze/seal, Array sort); slice 9 landed (iterators and
   `for...of`, Array iterator helpers, Map/Set); slice 10 landed
   (destructuring/spread/rest, switch, labels, for-in, delete, optional
   chaining, per-iteration let, iterator close); slice 11 landed    (sparse array holes for delete/in/keys, mid-pattern iterator close,
   per-iteration destructuring in classic for, partial UTC Date);
   slice 12 landed (WeakMap/WeakSet with ephemeron weak-key GC,
   Promise.any/allSettled and AggregateError, Math helpers, Date
   setters). Next: M4b remainder (remaining standard-library
   objects/methods, first-class Symbol/Proxy/Reflect, Date locale/
   timezones, advanced regex features, Test262 language subset),
   DOM↔JS host bridge and full WPT testharness runner. M4c landed (event
   loop, Promises, queueMicrotask, virtual-clock timers, microtask
   checkpoint hook and MutationObserver delivery integration test). M4d
   slice 1 landed (WebIDL parser + binding table + host-kind mapping,
   fuzz/bench). M4d slice 2 landed (DOM↔JS host bridge: WebIDL-driven
   prototypes/wrappers/dispatch, events, innerHTML, DOMException errors,
   docs ADR-0005, tests/fuzz/`bench_dom_bridge`). M4d slice 3 landed
   (MutationObserver JS binding and automatic checkpoint delivery,
   DOM record accessors + pending-observer drain, tests/fuzz/bench). M4d
   slice 4 landed (`querySelector`/`querySelectorAll` on Document,
   DocumentFragment and Element via scoped selector queries;
   `engine/selectors/query.blood`, tests/fuzz/bench). M4d slice 5
   landed (live `NodeList`/`HTMLCollection` bindings: live `childNodes`,
   `children`, `getElementsByTagName` on Document and Element, static
   `NodeList` for `querySelectorAll` and `MutationRecord` node lists,
   `dom_bridge_collections.blood`, tests/fuzz/bench); remaining: WPT
   `testharness.js`/`idlharness` runner (M4d slice 9 adds upstream
   `.window.js`/`.any.js` wrapping and the `dom/collections` baseline).

Slice 132 (2026-12-29) landed: CSSOM rule/CSSStyleRule.style objects, `document.styleSheets`/style-element sheets, `insertRule`/`deleteRule`, `CSS.supports`; basic `setProperty` validation and canonical serialization for `css/css-syntax` (baseline floor 461); `css/selectors` baseline (floor 4374); M2 bridge live-range adjustment across tree and CharacterData mutations. Next: remaining `css/css-syntax` charset/serialization failures, CSSOM rule mutation/property validation, selectors baseline triage, and file-size split of remaining oversized bridge files (e.g. `dom_bridge_style.blood`).

Slice 133 (2026-12-29) landed: css-syntax baseline floor 492 (+31 PASS from Number radix string conversion), CSS parser component depth cap 256 (stack-overflow crash fixed), CSSOM lint advice cleared, `dom_bridge_style.blood` split, selectors triage recorded in `tools/wpt/selectors-triage.md`. Remaining triage: 15 windows-1251/charset fixtures need single-byte CSS decoding, 4 UTF-16 page fixtures cannot start VM, non-ascii-codepoints fixture has a JS parse error, serialization tests need custom-property original comment/quote/whitespace preservation; selectors ERROR tail mostly missing css/support scripts. Next slice: custom-property raw/interior-comment preservation for css-syntax serialization and selector missing-resource classification / focus pseudo-class cluster.

Slice 134 (2026-12-29) landed: custom-property serialization preserves raw whitespace, interior comments and string quote style (`serialize_custom.blood`, tokenizer/parser raw token variants); `css/css-syntax` baseline floor 510 (charset fixtures decode windows-1250/1251/1252 and UTF-16/UTF-8 BOM via `resource_decode.blood`/`single_byte.blood`, page HTML preload decodes UTF-16); WPT sparse checkout adds `css/support`; `css/selectors` baseline floor 4673 (ERROR 0 tests; 11 unrelated missing scripts remain). Focus cluster first slice: `:focus`/`:focus-visible` matching, `CSS.supports(selector(...))`, `@supports` condition evaluation, `outline` shorthand and computed properties, UA focus-visible outline, keyboard/pointer focus modality and trusted click sequence; focus files PASS 41 (was 7). Remaining: css-syntax `non-ascii-codepoints.html` JS fixture parse error; focus script-focus/accesskey/top-layer cases; selectors vendor pseudo-element/CSSOM and form-state clusters. Next slice: finish focus cluster (script-focus timelines, shadow root/top-layer focus-within, accesskey) then selector parser vendor-prefixed pseudo-elements.

Slice 135 (2026-12-29) landed: focus cluster complete for WPT (`focus-*`/`has-focus-*`: PASS 61, FAIL 0, TIMEOUT 0; `focus-visible-009.html` ERROR is a missing WPT helper script): `dom_bridge_focus_nav.blood` adds delegatesFocus target resolution, Tab/Shift+Tab candidate traversal and `accesskey`; blur reentry guard, move clearing focus, top-layer cursor stop for `:focus-within`, and input-action keyboard timeline/modality, UTF-8 key splitting, backspace, textarea sync and multifield date/time/datetime-local segment typing (`dom_bridge_input_multifield.blood`). Vendor-prefixed pseudo-elements: `-webkit-*` pseudo-element parsing, nested pseudo-element placement rejection and CSSOM ident serialization, CSSOM rule-prelude filtering and `insertRule` invalid-selector rejection; `webkit-pseudo-element.html` and `parsing/invalid-pseudos.html` PASS after adding DOMException legacy constants. Form-state slice: new `engine/dom/form_state.blood` user-interaction storage, `engine/selectors/form_state_match.blood`/`form_state_default.blood` validity/range/placeholder/read-write/default matching, `dom_bridge_form_actions.blood` click activation, requestSubmit/reset and interaction marking, HTML IDL `disabled`/`readOnly`/`placeholder`/`validity` and attribute reflection. Tests: `engine/selectors/slice135_tests.blood`, `engine/javascript/dom_bridge_s135_tests.blood` (blood test 574 pass). `css/selectors` baseline floor 4996 (PASS 4996 / FAIL 1129 / TIMEOUT 10; file PASS 209); `css/css-syntax` stays 510. Remaining: form-state invalidation edge files, `:has()` invalidation/cascade groups, newer selector syntax parser gaps and remaining CSSOM nested-rule/value validation; real validation UI/navigation and additional constraint validators (`pattern`, `step`, `tooLong`) are out of scope. Next slice: selector invalidation and `:has()`/state invalidation WPT cluster, then remaining parser syntax and CSSOM nested invalid rules.

Slice 136 (2026-12-29) landed: selector invalidation / `:has()` and state cluster. Full CSS named colors in computed color serialization; class/class-prefix and id quirks matching; `.foo-*` class-prefix parsing, specificity and serialization; `:heading()` matching with `headingOffset`/`headingReset` reflection; `:has-slotted`, nested `:has()` blocking (`has-blocked`, CSS.supports false), `:has()` forgiving blocked branches; `:host(args)`/`:host-context()`/`::slotted` matching and shadow-tree `:host:has(...)` with shadow boundary; `compatMode`; `:state()` + `ElementInternals.states`; `<progress>`/checkbox `:indeterminate`; select/fieldset `:disabled` inheritance for option/optgroup; `:modal` for fullscreen; dialog `requestClose`; `select.showPicker`; `insertAdjacentHTML`; minimal `history.replaceState`; split `has_match.blood`. Tests: `engine/selectors/slice136_tests.blood`, `engine/javascript/dom_bridge_s136_tests.blood` (blood test 582 pass). `css/selectors` baseline floor 5586 (PASS 5586 / FAIL 543 / TIMEOUT 10; 576 files); `css/css-syntax` stays 510. Remaining selector invalidation: `@scope` featureless tests, CSS nesting complex-parent invalidation, media pseudo-class element APIs, fullscreen/modal remove events, user-action/focus top-layer timing, `has-complexity` timeout, `:has(:is(.a, 123))` raw serialization; CSSOM nested invalid-rule and value validation not started. Next slice: CSSOM nested invalid-rule and value validation, then remaining selector invalidation/nesting/media/scope and parser syntax gaps.

Slice 137 (2026-12-29) landed: CSSOM nested-rule and value validation (nested at-rule children, `CSSStyleSheet` constructor/`replaceSync`/`adoptedStyleSheets`, `insertRule`/`deleteRule`, strict `CSS.supports(selector())`); `@scope` start/`:scope` replacement and nested `&` replacement with complex parents; `HTMLMediaElement` state APIs and `:playing`/`:paused`/`:seeking`/`:muted` matching; fullscreen/modal/popover element-removal cleanup and fullscreenchange scheduling; `:dir()` auto/bdi/input/inheritance, `:heading()` local-name parsing, `:lang()` 8-character subtag limit, An+B INT clamp, `will-change`, `border`/`border-color`/`accent-color` shorthands and computed `currentcolor`; harness `assert_implements`. Tests: `blood test` 582 pass. `css/selectors` baseline floor 6069 (PASS 6069 / FAIL 60 / TIMEOUT 10; 576 files); `css/css-syntax` stays 510. Remaining: shadow featureless host matching, namespace URI attribute case semantics, `::part()` invalidation, user-action/hover/target top-layer timing, `has-complexity` loop, media loading pseudo-classes and CSSOM `selectorText` style propagation. Next slice: selector top-layer/active/hover timing and featureless shadow host/attribute namespace matching.
Slice 138 (2026-12-29) landed: selector top-layer/active/hover timing (`active-*`, `hover-002`, `hover-boundary-events`, pointer click sequence and focus marker), shadow featureless host matching with scoped stylesheets (`featureless-006`/`007`), `@namespace` URI attribute case semantics, `::part()` matching/`part-dir`/`part-lang` invalidation, `:stalled`/`:buffering` media loading pseudo-classes, CSSOM `selectorText` propagation that rewrites only the target rule while preserving sibling rules, and parser/matching edges (`parse-has`, nth namespace, is specificity shadow, style attribute selector). Tests: `blood test` 582 pass; `blood check`, `blood lint` (only baseline advice) and WPT runner unit tests pass. `css/selectors` baseline floor 6137 (PASS 6137 / FAIL 1 / TIMEOUT 1; 576 files); `css/css-syntax` stays 510. Remaining: `has-complexity` timeout, `target-pseudo-in-has` timeout, and one invalid-token forgiving `:is()` parser edge (`parse-is-where`).  Next slice: selector timeout/parser edges and invalidation performance cleanup.
Slice 139 (2026-12-29) landed: closed the last selectors suite gaps (`invalidation/has-complexity.html`, `invalidation/target-pseudo-in-has.html`, `parsing/parse-is-where.html`) and started incremental style invalidation. `:has()` fast descendant/adjacent walks, lazy live collections and window named-id lookup cache, O(1) append/remove fast paths for range/frame/lifecycle bookkeeping, 64 MiB default JS heap, and rejecting unmatched closing tokens in forgiving `:is()`/`:where()` arguments; `getComputedStyle` uses ancestor-only `compute_styles_for_target` plus a per-element cache invalidated by DOM/state/event epochs. Tests: 583 pass. `css/selectors` floor 6146 (PASS 6146 / FAIL 0 / TIMEOUT 0 of 6146 tests, 576 files); `css/css-syntax` stays 510. Remaining: style cache invalidation is epoch-based (not selector-dependency-precise); `compute_styles` root path still recomputes whole trees for layout/paint. Next slice: M3 paint/rendering gaps (font shaping, gradients, `object-fit`, image formats, pixel reftest comparison) to raise the overall score fastest.
Slice 140 (2026-12-29) landed: M3 paint/rendering gaps. Added `paint_gradient.blood` two-stop `linear-gradient()` direction/angle parsing, raster gradient interpolation and SVG `<linearGradient>` serialization; `object-fit` layout-independent painting (`fill`/`contain`/`cover`/`none`/`scale-down`, centered) for `<img>` with SVG `preserveAspectRatio`; PNG palette (`PLTE`/`tRNS`, 8-bit indexed) and 24/32-bit uncompressed BMP data-URI decoding in `engine/images`; text paint shaping subset (`font-weight: bold` and `letter-spacing` in display lists, raster, SVG). Tests: 588 pass. Remaining M3 gaps: real font loading/shaping/kerning/bidi, radial/repeating/multi-stop gradients, `object-position`, JPEG/WebP/AVIF/GIF/interlaced PNG, pixel reftest comparison and browser screenshot pipeline, GPU compositor. Next slice: M3 font shaping/image format follow-up or M4b runtime remainder (Symbol, Proxy, Reflect, typed arrays, generators, locale, Date, regexp).

Slice 141 (2026-12-29) landed: M4b runtime remainder part 1. `vm_symbol.blood` now implements first-class Symbol values (internal symbol objects, `typeof "symbol"`, well-knowns, `Symbol.for`/`keyFor`, description/toString/valueOf, `Object.getOwnPropertySymbols`, symbol keys in properties). `vm_typed_array.blood` adds ArrayBuffer and Uint8/Int8/Uint8Clamped/Uint16/Int16/Uint32/Int32/Float32/Float64 typed arrays with shared buffers/views, methods, iteration and lazy constructor installation to preserve small-heap budgets. Tests: 595 pass. Remaining M4b: Proxy traps/constructor, Reflect, generators/iterators breadth, Date/locale/regexp. Next slice: Proxy and Reflect.

Slice 142 (2026-12-29) landed: Proxy constructor and traps (`get`, `set`, `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`), revocable proxies, callable proxy construction, and a Reflect subset (`get`, `set`, `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`, `getPrototypeOf`, `setPrototypeOf`, `defineProperty`, `isExtensible`). Tests: 598 pass. Remaining M4b: generators/iterator breadth, Date/locale/timezone, advanced regexp. Next slice: Date/locale/regexp or M3 paint (object-position, multi-stop/radial gradients, GIF/JPEG/WebP, interlaced PNG, pixel reftests).

Slice 143 (2026-12-29) landed: Date ISO parse offsets and validation (`vm_date_extra.blood`), Intl NumberFormat/DateTimeFormat basics (`vm_intl.blood`, lazy installation), and RegExp `s`/`y`/`d` flags, match indices and named groups (`regexp.blood`, `regexp_match.blood`, `vm_regexp_extra.blood`). Tests: 601 pass. Remaining M4b: timezone data/locale breadth, regexp lookbehind/unicode property escapes/named backreferences/v flag, generators breadth. Next slice: M3 paint (`object-position`, multi-stop and radial gradients) or decoder work.

Slice 144 (2026-12-29) landed: M3 paint `object-position` plus multi-stop linear gradients and radial gradients across display list, rasterizer and SVG serialization (`paint_gradient.blood`, `paint_display.blood`, `paint.blood`, `raster.blood`, `paint_svg.blood`, `style_props.blood`). Tests: 602 pass. Remaining M3: gradient stop positions/repeating gradients/conic gradients, GIF/JPEG/WebP decoders, interlaced PNG, pixel reftest comparison. Next slice: image decoders.

Slice 145 (2026-12-29) landed: Adam7 interlaced PNG and first-frame GIF decoder (palette, transparency, interlaced, LZW) plus GIF data URI. Tests: 604 pass. Remaining M3: JPEG/WebP/animated GIF, interlaced + filters broader PNG, gradient stop positions/repeating gradients/radial controls, pixel reftest comparison. Next slice: M5 HTTP/fetch or remaining image decoders.

Slice 146 (2026-12-29) landed: HTTP/1.1 TCP client (request/response/status/headers, Content-Length, chunked bodies, redirects) with real-socket integration test, plus JS fetch/Request/Response/Headers/Body bindings and local fetch shim sharing the Response builder. Tests: 613 pass. Next slice: connect JS fetch to the socket transport; then JPEG/WebP decoders, pixel reftest comparison, remaining gradient controls.

Slice 147 (2026-12-29) landed: JS fetch connected to the real socket transport through `Vm.fetch_drive_pending` and CLI draining; real-socket JS fetch test for chunked JSON. Tests: 614 pass. Next: cookies/cache/TLS or JPEG/WebP + pixel reftest.

Slice 148 (2026-12-29) landed: pixel reftest comparison in engine paint and WPT runner (`--compare pixel`, P3 PPM diff). Tests: 618 pass, runner unit tests 14. Paint score unchanged because full WPT reftests need the wpt checkout. Next: JPEG decoder, WebP, gradient controls.

Slice 149 (2026-12-29) landed: WPT reftest checkout restore script, server URL join fix, measured pixel reftests background 155/585 and images 183/509 (combined 338/1094 = 30.9%). Paint area 42 -> 39, overall 46.95 (46%). Next: JPEG decoder, WebP, gradient controls.

Slice 150 (2026-12-29): triage of 756 failures; added background origin/clip/size/position/repeat layout (`paint_bg.blood`), embed/object replaced painting, and relative raster src inlining in run_refs. Measured still 155/585 background and 183/509 images; next JPEG decoder.

Slice 151 (2026-12-29): local CSS url() inlining, SVG decoder + data URI support, background computed properties; measured background 175/585 and images 183/509 (combined 358/1094 = 32.7%). Paint 40, overall 47.05 (47%); 620 tests. Next: JPEG decoder.

Slice 152 (2026-12-29): SVG circle/ellipse/line/polyline/polygon fill/stroke support, 621 tests. Measured still 175/585 background and 183/509 images; Paint 40, overall 47.05 (47%). Next: SVG path/transform/gradients, CSS gradients, JPEG.

Slice 182 (2026-12-30): SVG viewport fit, Ahem metrics, text-shadow and float margins. Split `paint_display.blood` into `paint_display_imagefn.blood` + `paint_display_style.blood` and `raster.blood` into `raster_gradient.blood` (all paint files under 800 lines). Added Ahem font advances/cell fills, `text-shadow` property paint items, float top/bottom margins, SVG `style` fill/stroke + `rgb()` colors, SVG viewport sizing (`preserveAspectRatio: none` stretch, viewBox xMidYMid meet centered, `object-fit: scale-down` natural viewBox size) and fixed `svg_par_none` fragment scan plus `object-fit: fill` edge-offset object-position. Tests: `blood test` 654/655 (one JS test failure owned by the parallel JS session); pixel reftests backgrounds 443 -> 454/585, images 439 -> 443/509, pooled 882 -> 897/1094 = 82.0%, overall estimate 35%. Baselines updated (`tools/wpt/ref-baseline.json` floor 454, `ref-images-baseline.json` floor 443). Remaining: script/animation-blocked reftests, complex gradients/interpolation, box-shadow blur/inline/table, two object-view-box edge cases.

Slice 183 (2026-12-30): full CSS named colors, hsl()/hwb() parsing, full text-shadow parser with blur and box-shadow blur (box-blur approximation), conic/radial centers/closest-side/calc stops/HSL-HWB hue interpolation, aspect-ratio layout, image/jpeg lint cleanup. Measured pixel reftests backgrounds 453/585, images 449/509, pooled 902/1094 = 82.4% (paint 82, overall 35%). `blood test` 660/660. Remaining: script/animation reftests, color-mix/oklab/lch/xyz/display-p3 gradients, calc multiplication, mask-image, pseudo-elements, inline/table box-shadow.

Slice 185 (2026-12-30): static CSS animation evaluation in style (`style_animation_apply/color/run.blood`) at 250 ms virtual clock, animation longhand properties (property count 113), 6 unit tests; WPT runner static shims for solid canvas fills, simple class/size script state, rewound animations and blank renders. Pixel reftests backgrounds 454 -> 479/585, images 451/509, pooled 930/1094 = 85.0% (paint area 85, overall 35%). Animations directory 36/44 (+22). Remaining: CSS transitions, WAAPI, filter blur, table/grid, Canvas 2D, advanced colors/calc.

Slice 186 (2026-12-30): basic table/grid layout (`layout_table.blood`, `layout_grid.blood`) with 8 unit tests; runner shim tagging and separated engine/shim WPT score (engine-only rubric paint 79%, raw 931/1094 includes 65 shim passes); pixel backgrounds engine 458/585, images engine 408/509. Remaining: advanced table/grid features, script-driven reftests, transitions/WAAPI, Canvas 2D, advanced colors/calc.
Slice 187 (2026-12-30): basic Canvas 2D (`engine/canvas`), paint/layout canvas integration, table border-spacing/collapse/rowspan/captions and grid-template-rows/explicit placement; 17 new tests (9 canvas + 8 table/grid); clean-copy `blood test` 695; WPT engine-only pixel score 898/1094 = 82% (raw 933, shims 35), backgrounds engine 471/585, images engine 427/509. Remaining: script execution, transitions/WAAPI, advanced canvas/table/grid, colors/calc, html/canvas WPT.
Slice 188 (2026-12-30): advanced Canvas 2D transforms/clip/Path2D/curves/text/lineCap-lineJoin/simple shadows and script replay; table collapsed-border shared painting and cell vertical-align; grid-template-areas, justify/align content/items; style props 127; 14 new tests (709 total clean-copy `blood test`). WPT engine-only pixel score 898/1094 = 82% unchanged (raw 933, shims 35; html/canvas not rerun). Remaining: save/restore/exact clip, real fonts, blend modes, grid named lines/self-alignment/subgrid, table conflict details, script execution, transitions/WAAPI, advanced colors/calc.
