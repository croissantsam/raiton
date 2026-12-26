# memory — raiton.memory

Allocators by lifetime (§5.2/§5.3): region arena implemented; slab/pool/scratch/frame planned.

Status: Implemented: generation-checked region arena (`Arena`, `Range`, `ArenaError`) with tests + bench.

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline `test` blocks in the module sources plus suites under `tests/`.
