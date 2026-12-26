# dom — raiton.dom

DOM tree arena, mutation/query APIs, HTML tree builder subset, serializer.

Status: Implemented: Document/Node arena, builder from HTML tokens, queries (tag/id/attribute/textContent), append/remove, serializer (raw-text aware), events (capture/target/bubble), MutationObserver (records + explicit delivery), Range (boundary points, compare, clone, text, delete/extract/clone/insert/surround), NodeList (snapshot), DocumentFragment, insert_before, clone_node.

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline `test` blocks in the module sources plus suites under `tests/`.
