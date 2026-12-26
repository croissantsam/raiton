# Memory

Implemented allocators: region arena with generation-checked ranges
(`engine/memory`), string interner (`engine/core`). DOM nodes and
interned names follow the integer-id arena pattern (§5.1).

Budgets: bench peak RSS currently ~1.9 MiB process-wide for the small
bench workloads (see `docs/performance/`). Per-subsystem RSS /
allocations-per-document budgets land with their milestones (§5.4);
add entries here with the measuring command when introduced.
