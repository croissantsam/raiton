# webidl — raiton.webidl

WebIDL parsing and binding construction for DOM/browser APIs.

Status: **IMPLEMENTED (M4d slices 1–5, bridge slices 6–14)** — tokenizer/parser, WebIDL
model, binding table (partials, mixins, includes, dictionaries, enums,
callbacks, namespaces, validation), host-kind type mapping, snapshot
accessors and the DOM IDL subset source (`dom_idl.blood`, including
MutationObserver/MutationRecord/MutationObserverInit/MutationCallback, ParentNode querySelector/querySelectorAll operations returning NodeList, NodeList/HTMLCollection interfaces, `DOMStringMap`/`Attr`/`NamedNodeMap`/`DOMTokenList` interfaces, `getElementsByTagName`/`getElementsByClassName`/`getElementsByTagNameNS`, `createElementNS`/`namespaceURI` and `attributes`/`dataset`/`classList` on Element/Document, and the inline `on*` event handler attributes on Element/Document)
consumed by the JavaScript host bridge (`engine/javascript/dom_bridge*.blood`),
tests, fuzz corpus, and `bench_webidl_parse`. M4d slice 6 adds a local
testharness/idlharness subset runner (13 local fixture tests pass across
DOM/IDL; 7 idlharness interface checks), slice 7 adds the inline
`on*` event handler attributes to the DOM IDL subset, slice 10 adds
`getElementsByClassName` on Element/Document, and slice 12 adds
`createElementNS`/`getElementsByTagNameNS`/`namespaceURI`, slice 34 adds
`DOMTokenList` with Element `classList`, and slice 35 adds the `form`
attribute on form-associated HTML element interfaces plus
`HTMLImageElement.name`, slice 36 adds `Document.adoptNode`, and slice 38
adds `HTMLTableElement` `tBodies`/`rows`/`deleteRow`,
`HTMLTableSectionElement.rows` and `HTMLTableRowElement.cells`, and slice 39
adds `TreeWalker`/`FormData`, Document `defaultView`/`createTreeWalker`,
HTMLFormElement `elements`/`checkValidity`, HTMLInputElement
`name`/`required`, HTMLIFrameElement `contentWindow` and the
HTMLBodyElement proxied handler names (107 interfaces), and slice 40 adds
`ShadowRoot`, `HTMLSlotElement`, Element `attachShadow`/`shadowRoot`/
`slot`/`assignedSlot`, and HTMLSlotElement `name`/`assignedNodes`/
`assignedElements` (109 interfaces), and slice 41 adds
`HTMLTemplateElement.content` and HTMLDocument `write`/`writeln`; slice 43 adds
`Document.getElementsByName`, HTMLSelectElement `options`/`length`/
`selectedIndex`, and HTMLOptionElement `selected`/`label` (109 interfaces);
slice 44 adds `HTMLFrameElement.contentWindow` and `HTMLScriptElement`
`text`/`type` attributes (109 interfaces); slice 45 adds `HTMLMediaElement`
with network constants and `networkState` (with `HTMLAudioElement` and
`HTMLVideoElement` inheriting it), `HTMLMetaElement.httpEquiv`/`content`,
and `HTMLStyleElement.sheet` (110 interfaces); slice 46 adds
`HTMLElement` `focus`/`blur` operations and `Document.activeElement`
(110 interfaces); slice 48 adds `HTMLElement.autofocus` and
`HTMLDialogElement` `open`/`show`/`close` (110 interfaces); slice 49 adds
`NodeFilter` constants and `NodeIterator` with `Document.createNodeIterator`
(112 interfaces). M4d slice 61 adds `HTMLElement.inert` and
`HTMLInputElement` `value`/`selectionStart`/`selectionEnd`/
`selectionDirection`/`setSelectionRange` (112 interfaces); M4d slice 65 adds
`HTMLIFrameElement.allow`, `HTMLScriptElement.innerText` and `Document.scripts`
(112 interfaces); M4d slice 68 adds `HTMLDetailsElement.open` (113
interfaces); M4d slice 69 adds `DOMRect` and `Element.getBoundingClientRect()`
(114 interfaces); M4d slice 72 adds `HTMLDialogElement.showModal()` and
`HTMLElement` popover methods (114 interfaces); M4d slice 77 adds
`Animation`, `AnimationPlayState`, and `Element.animate()` (115 interfaces);
M4d slice 79 adds `HTMLLinkElement.href`, `rel` and readonly `sheet` (115
interfaces); M4d slice 81 adds `Element.getAnimations()` and
`Animation.commitStyles()` (115 interfaces); M4d slice 99 adds
`ValidityState`, `ElementInternals`, `HTMLElement.attachInternals()` and
`HTMLFormElement.reset()` (117 interfaces); M4d slice 101 adds
`Element.customElementRegistry` and `ShadowRoot.customElementRegistry`
(117 interfaces); upstream WPT `webidl/` +
`idlharness` remain NOTRUN.

Files: `model.blood` (model, limits), `parser.blood` (tokenizer, parser,
tests, bench), `binding.blood` (binding table, validation, type mapping,
accessor snapshots, tests), `dom_idl.blood` (`DOM_IDL` subset source) and `dom_idl_tests.blood`
(binding-table test). See `CONTRACT.md` for public signatures, grammar
subset, limits, and `KNOWN_LIMITATIONS.md` for grammar/binding gaps.

Tests: inline `test` blocks in `parser.blood` and `binding.blood`;
prefix and adversarial corpora in `tests/fuzz/fuzz_tests.blood`.
Benchmark: `bench_webidl_parse` (~7824 ns/iter, 2.2 MiB, `--samples 3`).

M4d slice 129 (2026-12-29): `HTMLImageElement` gains `attribute DOMString src;` (still 117 interfaces); `Element.requestFullscreen`, `Document.exitFullscreen`/`fullscreenElement` and fullscreen event handler attributes from slice 128 remain in `dom_idl_extra.blood`; upstream `webidl/` + `idlharness` still NOTRUN.

Slice 135: `dom_idl_extra.blood` adds `HTMLFormElement.requestSubmit`, `HTMLElement.click`, form-control `disabled`/`readOnly`/`placeholder`/`validity` attributes and the legacy numeric `DOMException` constants (INDEX_SIZE_ERR..DATA_CLONE_ERR); interface count unchanged (117).

Slice 136: `dom_idl_extra.blood` adds `HTMLElement.headingOffset`/`headingReset`, `HTMLInputElement.indeterminate`, `HTMLDialogElement.requestClose`, `HTMLSelectElement.showPicker`, `Element.insertAdjacentHTML` and `ElementInternals.states`; interface count unchanged (117).

Slice 137: `dom_idl_extra.blood` adds `HTMLElement.innerText` and `HTMLMediaElement` `muted`/`paused`/`seeking`/`currentSrc`/`currentTime`/`src` attributes with `play`/`pause`/`load` operations; interface count unchanged (117).
