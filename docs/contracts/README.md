# Module contracts

Canonical contracts live with the module (single source of truth, §12.5). This directory indexes them.

- [browser](../../engine/browser/CONTRACT.md) — PLANNED
- [canvas](../../engine/canvas/CONTRACT.md) — PLANNED
- [compositor](../../engine/compositor/CONTRACT.md) — PLANNED
- [core](../../engine/core/CONTRACT.md) — IMPLEMENTED
- [css](../../engine/css/CONTRACT.md) — IMPLEMENTED
- [dom](../../engine/dom/CONTRACT.md) — IMPLEMENTED
- [fetch](../../engine/fetch/CONTRACT.md) — PLANNED
- [html](../../engine/html/CONTRACT.md) — IMPLEMENTED
- [images](../../engine/images/CONTRACT.md) — PLANNED
- [javascript](../../engine/javascript/CONTRACT.md) — IN PROGRESS (M4a complete; M4b slices 1–12; M4c event loop/Promises/microtasks/virtual timers/checkpoint hook; M4d slices 2–14 DOM↔JS bridge, MutationObserver binding and spec-ordered microtask delivery, selector queries, live legacy platform object NodeList/HTMLCollection incl. getElementsByClassName, namespaces and indexed/named own properties, DOMStringMap/dataset, NamedNodeMap/attributes and Attr wrappers, partial strict property writes/deletes, local WPT testharness/idlharness subset runner, inline event handler attributes, upstream `.window.js`/`.any.js` wrapping and `dom/collections` testharness baseline 55 PASS)
- [layout](../../engine/layout/CONTRACT.md) — IMPLEMENTED
- [memory](../../engine/memory/CONTRACT.md) — IMPLEMENTED
- [network](../../engine/network/CONTRACT.md) — PLANNED
- [paint](../../engine/paint/CONTRACT.md) — IMPLEMENTED
- [platform](../../engine/platform/CONTRACT.md) — PLANNED
- [selectors](../../engine/selectors/CONTRACT.md) — IMPLEMENTED (subset; scoped query helpers for the JS DOM bridge)
- [storage](../../engine/storage/CONTRACT.md) — PLANNED
- [style](../../engine/style/CONTRACT.md) — IMPLEMENTED
- [svg](../../engine/svg/CONTRACT.md) — PLANNED
- [url](../../engine/url/CONTRACT.md) — IMPLEMENTED
- [webgl](../../engine/webgl/CONTRACT.md) — PLANNED
- [webgpu](../../engine/webgpu/CONTRACT.md) — PLANNED
- [webidl](../../engine/webidl/CONTRACT.md) — IMPLEMENTED (M4d slices 1–5: WebIDL parser + binding table/host-kind mapping + `DOM_IDL` subset incl. NodeList/HTMLCollection consumed by the JS bridge; slice 6 local idlharness subset runner; slice 7 inline `attribute any on*` handler attributes; upstream WPT pending)
- [workers](../../engine/workers/CONTRACT.md) — PLANNED
