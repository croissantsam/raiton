# Architecture

Raiton is a single Blood package (ADR-0001) whose namespaces are the
modules of instruction §3.1. Cross-module dependencies go through
documented contracts only; no module reaches into another's internals
beyond package-visible fields its contract exposes.

## Pipeline (implemented slice)

```text
input ──> raiton.html.tokenize ──> tokens ──> raiton.dom.build ──> Document (arena)
                                              │            │
                                              │            ├─ serialize / textContent / queries
                                              │            └─ raiton.core.Interner (tag/attr names)
raiton.url.parse ──> Url ──> serialize / origin / components ──> (future fetch/navigation)
raiton.memory.Arena ──> generation-checked ranges for document-lifetime bytes
```

Rendering pipeline per §9 (`Style → Layout → Paint → Compositor`) is
modelled by the directory layout; modules are `PLANNED` until funded.

## Module map and status

| Module | Responsibility | Status |
|---|---|---|
| `core` | Interning, ids, shared primitives | Implemented (interner) |
| `memory` | Arena/region allocators (§5.2) | Implemented (region arena) |
| `platform` | OS/GPU/window abstraction | PLANNED (M0+) |
| `browser` | Tabs, navigation, context lifecycle | PLANNED |
| `url` | WHATWG URL parser/serializer + base resolution | Implemented (IDNA subset; 864/864 generated WPT cases) |
| `html` | HTML tokenizer | Implemented (documented subset) |
| `dom` | DOM tree, mutations, serialization | Implemented (subset; no adoption agency; tree builder in `builder.blood` implies html/head/body; Element carries a namespace id) |
| `css` | CSS tokenizer/parser | Implemented (Syntax 3 subset; no context-validity checks) |
| `selectors` | Selector parsing/matching | Implemented (Level 4 subset; dynamic pseudos match false; scoped query helpers for the JS DOM bridge) |
| `style` | Cascade, computed style | Implemented (core cascade subset incl. var() substitution) |
| `layout` | Box/fragment layout | Implemented (block/inline subset; text stub metrics) |
| `javascript` | ECMAScript runtime + DOM host bridge | IN PROGRESS (M4a–M4c landed; M4b/M4d slices 2–14 DOM↔JS bridge, MutationObserver binding with spec-ordered microtask delivery, selector queries, live legacy platform object collections incl. getElementsByClassName, namespaces and indexed/named own properties, DOMStringMap/dataset, NamedNodeMap/attributes and Attr wrappers, partial strict property writes/deletes, WPT testharness/idlharness subset runner, inline event handler attributes and upstream WPT testharness support with a dom/collections baseline (55 PASS) landed; remaining built-ins, more upstream WPT suites) |
| `webidl` | WebIDL binding generation | IMPLEMENTED (M4d slices 1–5: parser + binding table + `DOM_IDL` subset incl. MutationObserver, querySelector and NodeList/HTMLCollection consumed by the JS DOM bridge; slice 6 adds a local testharness/idlharness subset runner; slice 7 adds inline event handler attributes (`attribute any on*`); slice 8 orders MutationObserver delivery in the JS bridge checkpoint; upstream WPT runner pending) |
| `network` | HTTP/TLS transport | PLANNED (M5) |
| `fetch` | Fetch API, navigation | PLANNED (M5) |
| `images` | Image decoding | PLANNED (M6) |
| `storage` | Storage APIs | PLANNED (M7) |
| `workers` | Web Workers | PLANNED (M7) |
| `paint` | Display lists, damage | Implemented (display lists + SVG stub; no rasterizer) |
| `compositor` | Layers, GPU resources | PLANNED (M6) |
| `canvas` | Canvas 2D | PLANNED (M7) |
| `svg` | SVG parsing/rendering | PLANNED (M6) |
| `webgl` | WebGL | PLANNED (M8) |
| `webgpu` | WebGPU | PLANNED (M8) |

## Boundaries and ownership

- HTML tokenizer produces tokens and knows nothing of DOM (§3.2).
- DOM builder consumes tokens; DOM owns its nodes in one arena and
  drops whole at document end.
- URL is a pure value module: owned `Url`, no I/O, no effects.
- Arena ranges are (offset, len, generation) values — never pointers —
  so stale references fail instead of dangling (§5.3).
- The JS runtime keeps its own GC isolated from native memory. ADR-0005
  bounds the DOM bridge: `javascript` depends on `dom`'s documented
  id/string host surface and `webidl` descriptors; `dom`/`webidl` never
  depend on `javascript`, and strings cross by copy.

## Decisions

`docs/decisions/ADR-0001-single-package-layout.md`,
`docs/decisions/ADR-0002-url-parser-scope.md`,
`docs/decisions/ADR-0003-url-resolution.md`,
`docs/decisions/ADR-0004-javascript-runtime.md`,
`docs/decisions/ADR-0005-dom-js-bridge.md`.
