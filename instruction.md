# Raiton Engine — Development Instructions

> **Mission:** Build an extremely fast, memory-efficient, standards-compliant web engine written entirely in Blood.
>
> **Development model:** 100% AI-agent-driven development, with strict architectural boundaries, automated validation, independent reviews and continuous performance monitoring.

---

# 1. Core Mission

Raiton Engine is a modern web engine designed to prioritize:

1. Maximum execution performance.
2. Minimum memory consumption.
3. Standards compliance.
4. Predictable memory management.
5. High reliability and security.
6. Modular architecture.
7. Efficient parallel development by AI agents.

The engine must be developed exclusively in **Blood**.

All production engine components must use Blood. External tools may use other languages only when necessary for development infrastructure, testing, benchmarking, CI or tooling.

The Web Platform Tests (WPT) project is the primary reference for web platform conformance.

## Fundamental principles

- Performance is a first-class architectural requirement.
- Memory efficiency is a first-class architectural requirement.
- Correctness takes priority over premature optimization.
- Every feature must have measurable acceptance criteria.
- Every public interface must have a documented contract.
- Every implementation must be independently testable.
- No feature is considered complete without validation.
- No agent may silently introduce architectural changes.

# 2. Mandatory Development Rules

Every AI agent MUST follow these rules.

## 2.1 Blood-only development

- Write all production engine code in Blood.
- Never introduce Rust, C, C++, C#, JavaScript or TypeScript into production engine modules.
- Never silently replace Blood with another language when encountering compiler limitations.
- Never invent Blood syntax, APIs, compiler capabilities or standard-library functions.
- Consult the official Blood documentation before implementing unfamiliar features.
- Verify that every language feature is supported by the pinned compiler version.
- Document compiler limitations in `KNOWN_LIMITATIONS.md`.
- Prefer native Blood ownership and typed effects over unnecessary abstractions.
- Avoid introducing unsafe or unchecked operations unless explicitly justified and reviewed.

## 2.2 No invented functionality

Agents must never:

- Invent APIs that do not exist.
- Pretend incomplete implementations are functional.
- Return hardcoded successful test results.
- Disable failing tests to obtain a successful build.
- Ignore compiler errors.
- Replace a correct implementation with a superficial mock.
- Claim standards compliance without evidence.

When a required capability is unavailable, document the limitation and propose an implementation strategy.

## 2.3 Specification-first development

Before implementing any web platform feature:

1. Identify the relevant WHATWG or W3C specification.
2. Identify the corresponding WPT tests.
3. Understand the expected behavior.
4. Identify dependencies.
5. Define the implementation contract.
6. Create acceptance criteria.
7. Implement the feature.
8. Execute the relevant tests.
9. Add regression tests.
10. Measure performance and memory consumption.

Do not implement web platform behavior based exclusively on general knowledge or assumptions.

# 3. Architecture

The engine must use a modular architecture.

Each module must have:

- A clearly defined responsibility.
- Explicit public interfaces.
- Documented ownership rules.
- Defined memory management behavior.
- Defined error handling.
- Independent tests.
- Performance benchmarks where relevant.

## 3.1 Core modules

```text
engine/
├── core/
├── memory/
├── platform/
├── browser/
├── url/
├── html/
├── dom/
├── css/
├── selectors/
├── style/
├── layout/
├── javascript/
├── webidl/
├── network/
├── fetch/
├── images/
├── storage/
├── workers/
├── paint/
├── compositor/
├── canvas/
├── svg/
├── webgl/
└── webgpu/
```

## 3.2 Module boundaries

Modules must communicate through explicit interfaces.

Examples:

- HTML Parser produces tokens.
- DOM Tree Builder consumes HTML tokens.
- DOM exposes documented tree interfaces.
- CSS Parser produces CSS representations.
- Style Engine consumes DOM and stylesheets.
- Layout Engine consumes computed styles.
- Paint Engine consumes layout fragments.
- Compositor consumes display lists and rendering resources.

Do not expose internal implementation details unnecessarily.

Avoid circular dependencies.

A module must never directly manipulate another module's internal data structures without an approved interface.

## 3.3 Architecture changes

Only the Architect Agent may approve changes to:

- Module boundaries.
- Public contracts.
- Ownership architecture.
- Memory architecture.
- Threading model.
- Core type definitions.
- Dependency relationships.

Every significant architectural decision must be recorded in `docs/decisions/`.

# 4. Blood Language Requirements

Blood is the exclusive production language.

Agents must use the language's supported capabilities wherever appropriate.

Priorities:

- Ownership-based memory management.
- Typed effects.
- Structured concurrency.
- Compile-time verification.
- Model checking where applicable.
- Explicit resource management.
- Predictable execution.
- Minimal runtime overhead.

## 4.1 Compiler compatibility

The project must pin an exact Blood compiler version.

Every agent must use the same version.

Never introduce a language feature without verifying compiler support.

When Blood evolves:

1. Evaluate the new version.
2. Review breaking changes.
3. Run the entire test suite.
4. Run performance benchmarks.
5. Run memory benchmarks.
6. Obtain architecture approval.
7. Update the pinned version only through a dedicated change.

## 4.2 Typed effects

Use typed effects to make important side effects explicit.

Examples of operations that require careful effect boundaries:

- File and network access.
- Resource allocation.
- Synchronization.
- Operating system interaction.
- Rendering operations.
- Storage operations.

Do not hide important side effects behind apparently pure interfaces.

## 4.3 Ownership

Ownership must be designed before implementation.

Every interface involving owned data must document:

- Who owns the data?
- Who may borrow it?
- How long does it remain valid?
- Who releases it?
- Can it cross thread boundaries?
- Can it be shared?
- Can it be mutated?

Avoid unnecessary ownership transfers and data copies.

# 5. Memory Management Rules

Memory efficiency is one of the primary goals of Raiton Engine.

Every agent must consider memory consumption when designing data structures and algorithms.

## 5.1 Mandatory rules

- Avoid unnecessary heap allocations.
- Avoid allocating inside performance-critical loops.
- Avoid duplicating strings and buffers.
- Prefer compact data structures.
- Prefer integer identifiers when appropriate.
- Use string interning for repeated identifiers.
- Reuse temporary buffers.
- Bound caches and queues.
- Release resources when their lifetime ends.
- Avoid retaining obsolete documents and rendering resources.
- Avoid unnecessary intermediate representations.
- Measure fragmentation and allocation overhead.

## 5.2 Allocator strategy

Implement and benchmark specialized allocators:

- Arena allocator.
- Bump allocator.
- Slab allocator.
- Pool allocator.
- Region allocator.
- Scratch allocator.
- Frame allocator.

Select allocators based on actual lifetime and allocation patterns.

Do not introduce a custom allocator without benchmarks and correctness tests.

## 5.3 Memory lifetime

Organize allocations according to lifetime:

- Engine lifetime.
- Browser context lifetime.
- Document lifetime.
- Navigation lifetime.
- Frame lifetime.
- Task lifetime.
- Temporary operation lifetime.

A document must not retain resources belonging to a destroyed navigation.

Memory regions must not be released while references remain valid.

The JavaScript runtime may require its own garbage collector. Its memory management must remain isolated from native engine memory.

## 5.4 Memory benchmarks

Measure:

- RSS.
- Native allocations.
- JavaScript heap.
- GPU resources.
- Image decoding memory.
- Peak memory.
- Allocation count.
- Allocation size distribution.
- Memory fragmentation.
- Memory retained after navigation.
- Memory retained after document destruction.

Memory budgets must be defined per subsystem and validated in CI.

Never optimize only for average memory consumption. Peak memory is equally important.

# 6. Performance Rules

Performance must be measured, not assumed.

## 6.1 CPU performance

- Prefer cache-friendly data structures.
- Minimize pointer chasing.
- Avoid unnecessary dynamic dispatch.
- Avoid redundant computations.
- Avoid repeated parsing.
- Use incremental algorithms where appropriate.
- Minimize synchronization overhead.
- Avoid blocking operations in rendering-critical paths.
- Avoid unnecessary thread creation.
- Profile before optimizing.

## 6.2 Parallelism

Parallelism must improve real workloads.

- Use structured concurrency.
- Prefer independent tasks.
- Minimize shared mutable state.
- Use bounded task queues.
- Implement backpressure.
- Support task cancellation.
- Avoid global locks.
- Avoid excessive synchronization.
- Keep scheduling overhead under control.
- Benchmark parallel and sequential implementations.

Do not parallelize small tasks when execution overhead exceeds the expected benefit.

## 6.3 Performance regressions

Every important performance optimization must include:

- Baseline measurement.
- Optimized measurement.
- Test environment.
- CPU information.
- Memory information.
- Benchmark methodology.
- Results.
- Explanation of trade-offs.

Never claim an optimization is faster without reproducible measurements.

# 7. Web Platform Tests (WPT)

WPT is the primary conformance testing framework.

Repository:

https://github.com/web-platform-tests/wpt

Dashboard:

https://wpt.fyi/

Specifications:

- https://html.spec.whatwg.org/
- https://dom.spec.whatwg.org/
- https://url.spec.whatwg.org/
- https://fetch.spec.whatwg.org/
- https://drafts.csswg.org/

## 7.1 WPT-first development

Every feature must be associated with relevant WPT tests.

Before implementation, identify:

- Relevant test directories.
- Test names.
- Expected behavior.
- Dependencies.
- Test requirements.
- Unsupported prerequisites.

Do not implement features without understanding their expected standards behavior.

## 7.2 Test categories

Maintain separate test suites:

```text
tests/
├── unit/
├── integration/
├── wpt/
│   ├── html/
│   ├── dom/
│   ├── css/
│   ├── url/
│   ├── fetch/
│   ├── webidl/
│   ├── javascript/
│   ├── storage/
│   ├── workers/
│   └── networking/
├── property/
├── model/
├── fuzz/
├── regression/
├── performance/
└── memory/
```

## 7.3 WPT Runner

The project must maintain an automated WPT Runner.

It must support:

- WPT manifest parsing.
- Test selection.
- Test server integration.
- testharness.js.
- idlharness.js.
- Reftests.
- HTTP and HTTPS.
- Asynchronous tests.
- Timeout handling.
- Test result collection.
- JSON reports.
- Regression detection.

Prefer official WPT infrastructure instead of reimplementing its testing infrastructure.

## 7.4 Test results

Every test must be classified as:

- PASS.
- FAIL.
- TIMEOUT.
- NOTRUN.
- ERROR.
- SKIP, only when justified and documented.

Never count unsupported tests as successful.

Every failure must be reproducible and traceable to a test and implementation.

Maintain a historical record of WPT results.

# 8. Testing Strategy

WPT alone is not sufficient.

Every subsystem must have independent validation.

## Unit tests

Test individual algorithms and data structures.

## Integration tests

Test interactions between modules.

## Property-based tests

Test invariants across generated inputs.

## Model checking

Use Blood verification capabilities to explore bounded state spaces and validate concurrency and ownership invariants where supported.

## Fuzzing

Target:

- URL parser.
- HTML tokenizer.
- HTML tree builder.
- CSS parser.
- DOM mutations.
- Network parsers.
- Image decoders.
- Binary formats.

Fuzzing must include malformed, adversarial and oversized inputs.

## Regression tests

Every discovered bug must produce a regression test whenever possible.

A fixed bug must not silently return.

# 9. Rendering Architecture

The rendering pipeline must prioritize incremental work and minimize unnecessary recomputation.

Expected pipeline:

```text
DOM
 |
 v
Style Invalidation
 |
 v
Style Calculation
 |
 v
Layout
 |
 v
Fragment Tree
 |
 v
Display List
 |
 v
Rasterization
 |
 v
Compositor
 |
 v
Presentation
```

## Style Engine

Priorities:

- Efficient selector matching.
- Efficient cascade.
- Computed style caching.
- Incremental invalidation.
- Minimal allocations.
- Efficient inheritance.

## Layout Engine

Priorities:

- Incremental layout.
- Compact fragment structures.
- Efficient box model.
- Block layout.
- Inline layout.
- Flexbox.
- Grid.
- Text layout.
- Tables.
- Positioning.
- Fragmentation.

## Paint Engine

Priorities:

- Compact display lists.
- Damage tracking.
- Partial repainting.
- Resource reuse.
- Efficient rasterization.
- Minimal intermediate allocations.

## Compositor

Priorities:

- Efficient layer management.
- GPU resource management.
- Independent scrolling where appropriate.
- Minimal CPU/GPU data transfers.
- Bounded surface caches.
- Predictable frame scheduling.

Do not optimize rendering by sacrificing standards correctness.

# 10. JavaScript and WebIDL

JavaScript is a major independent subsystem.

Keep the JavaScript runtime isolated from the rest of the engine.

Required areas:

- ECMAScript parsing.
- Execution contexts.
- Interpreter.
- Bytecode or intermediate representation.
- Promises.
- Event loop.
- Microtasks.
- Timers.
- Garbage collection.
- WebIDL.
- DOM bindings.
- Exception propagation.

The JavaScript runtime must not impose unnecessary memory-management requirements on native Blood modules.

WebIDL interfaces must be generated or implemented from documented specifications.

Do not claim JavaScript compatibility based only on simple scripts.

Use Test262 and relevant WPT suites for validation.

# 11. Security Requirements

Security is mandatory.

Implement and validate:

- Same-origin policy.
- CORS.
- CSP.
- Secure resource loading.
- TLS verification.
- Cookie security.
- Navigation security.
- Cross-origin isolation where supported.
- Resource limits.
- Parser input limits.
- Safe memory access.
- Resource cancellation.
- Bounded queues.
- Protection against decompression bombs.
- Protection against oversized image resources.

Never assume downloaded content is trusted.

Never disable security checks for convenience or benchmark performance.

Every security-sensitive implementation must receive an independent review.

# 12. AI Agent Architecture

Raiton Engine is developed entirely by AI agents.

The development system must prevent agents from creating incompatible implementations or damaging unrelated modules.

## 12.1 Agent roles

### Architect Agent

Responsible for:

- Architecture.
- Public contracts.
- Module boundaries.
- Technical decisions.
- Dependencies.
- Implementation priorities.

The Architect Agent does not automatically own every implementation task.

### Specification Agent

Responsible for:

- Reading official specifications.
- Analyzing WPT tests.
- Identifying expected behavior.
- Identifying dependencies.
- Preparing implementation requirements.

### Developer Agent

Responsible for:

- Implementing assigned functionality.
- Following module contracts.
- Writing tests.
- Documenting limitations.
- Preparing pull requests.

### WPT Agent

Responsible for:

- Running WPT.
- Analyzing failures.
- Identifying missing behavior.
- Creating regression tests.
- Tracking conformance.

### Performance Agent

Responsible for:

- CPU benchmarks.
- Profiling.
- Hot-path analysis.
- Performance regression detection.

### Memory Agent

Responsible for:

- Allocation analysis.
- Memory profiling.
- Lifetime analysis.
- Memory leak detection.
- Memory regression detection.

### Reviewer Agent

Responsible for independently reviewing:

- Correctness.
- Architecture.
- Memory safety.
- Performance.
- Security.
- Tests.
- Code quality.

### Integration Agent

Responsible for:

- Checking contracts.
- Integrating approved changes.
- Resolving integration failures.
- Running full CI.

## 12.2 One agent, one responsibility

Every task must have:

- One primary owner.
- One defined module.
- One explicit scope.
- One set of acceptance criteria.

Agents must not modify unrelated modules.

An agent that discovers a problem outside its scope must report it rather than silently modifying another module.

## 12.3 Parallel development

Parallel development is allowed only when:

- Interfaces are defined.
- Dependencies are documented.
- File ownership is clear.
- No conflicting modifications are expected.
- Tests can run independently.

Do not assign multiple agents to the same files simultaneously unless the Architect explicitly approves it.

## 12.4 Contract-first development

Before implementation, every module contract must document:

1. Inputs.
2. Outputs.
3. Errors.
4. Ownership.
5. Lifetimes.
6. Memory allocations.
7. Typed effects.
8. Thread-safety.
9. Invariants.
10. Required tests.

An implementation must not silently change a public contract.

## 12.5 Agent communication

Agents must communicate through:

- Task descriptions.
- Pull requests.
- Contract documents.
- Architecture decision records.
- Explicit dependency reports.
- Test reports.

Never rely on undocumented assumptions or implicit shared context.

# 13. Mandatory Task Workflow

Every implementation task must follow this workflow:

```text
1. Task creation
       |
2. Specification analysis
       |
3. WPT test identification
       |
4. Dependency identification
       |
5. Contract approval
       |
6. Implementation
       |
7. Blood compilation
       |
8. Unit and property tests
       |
9. WPT validation
       |
10. Performance benchmarks
       |
11. Memory validation
       |
12. Independent code review
       |
13. Integration validation
       |
14. Merge
```

A task cannot be considered complete when required steps have failed.

## 13.1 Task template

Every assigned task must contain:

```text
TASK ID:
TITLE:

MODULE:

OBJECTIVE:

SPECIFICATIONS:

WPT TESTS:

DEPENDENCIES:

PUBLIC CONTRACTS:

ALLOWED FILES:

FORBIDDEN FILES:

OWNERSHIP REQUIREMENTS:

MEMORY REQUIREMENTS:

PERFORMANCE REQUIREMENTS:

SECURITY REQUIREMENTS:

ACCEPTANCE CRITERIA:

REQUIRED TESTS:

EXPECTED DELIVERABLES:
```

# 14. Git and Repository Rules

- Use one branch per feature.
- Never commit directly to main.
- Use atomic commits.
- Keep pull requests focused.
- Do not overwrite another agent's work.
- Do not force-push shared branches.
- Do not merge without successful CI.
- Do not commit generated build artifacts unnecessarily.
- Document breaking changes.
- Lock compiler and dependency versions.
- Keep the main branch compilable.

## Pull request requirements

Every PR must include:

- Feature description.
- Files changed.
- Specifications implemented.
- WPT tests affected.
- Unit and integration test results.
- Performance impact.
- Memory impact.
- Security impact.
- Known limitations.

# 15. CI/CD Requirements

Automate validation as much as possible.

Every pull request must execute:

1. Blood compilation.
2. Formatting and linting, where supported.
3. Unit tests.
4. Integration tests.
5. Property tests.
6. Relevant WPT tests.
7. Memory checks.
8. Performance regression checks.
9. Security checks.

The main branch must remain buildable.

Nightly CI should execute:

- Expanded WPT suites.
- Full regression suites.
- Fuzzing campaigns.
- Extended benchmarks.
- Memory stress tests.
- Concurrency verification.

Performance thresholds must account for benchmark noise.

Use reproducible environments and compare results against stable baselines.

# 16. Performance Benchmarking

Maintain independent benchmarks for every important subsystem.

```text
benchmarks/
├── html/
├── css/
├── dom/
├── url/
├── javascript/
├── style/
├── layout/
├── paint/
├── network/
├── images/
└── memory/
```

Measure:

- Execution time.
- Throughput.
- Latency.
- CPU utilization.
- RSS.
- Allocation count.
- Peak memory.
- Memory per document.
- Memory per DOM node.
- Memory after navigation.
- Resource retention.

Always compare before and after an optimization.

Use identical test inputs and environments.

Do not publish performance claims without reproducible evidence.

# 17. Documentation Requirements

Every module must contain:

- README.md.
- ARCHITECTURE.md when needed.
- CONTRACT.md.
- TESTING.md.
- PERFORMANCE.md when relevant.

Project documentation:

```text
docs/
├── architecture/
├── specifications/
├── contracts/
├── decisions/
├── agents/
├── performance/
├── memory/
└── security/
```

Maintain these root documents:

- AGENTS.md
- ARCHITECTURE.md
- IMPLEMENTATION_PLAN.md
- PERFORMANCE_RULES.md
- MEMORY_RULES.md
- BLOOD_RULES.md
- TESTING_RULES.md
- SECURITY_RULES.md
- KNOWN_LIMITATIONS.md

Documentation must reflect the actual implementation.

Never document planned functionality as already implemented.

# 18. Definition of Done

A feature is complete only when:

- [ ] The implementation uses Blood.
- [ ] The implementation follows its module contract.
- [ ] The code compiles with the pinned compiler.
- [ ] Unit tests pass.
- [ ] Integration tests pass where relevant.
- [ ] Relevant WPT tests pass.
- [ ] Regression tests are included.
- [ ] Memory ownership is documented.
- [ ] Performance has been measured.
- [ ] No unjustified performance regression exists.
- [ ] No known memory leak is introduced.
- [ ] Security implications have been reviewed.
- [ ] Documentation is updated.
- [ ] Independent review is approved.
- [ ] CI is successful.

A feature with known limitations must explicitly document them.

# 19. Implementation Priorities

Development must follow these milestones:

## M0 — Foundation

- Blood toolchain.
- Build infrastructure.
- CI.
- WPT Runner.
- Benchmark Runner.
- Memory infrastructure.
- Module contracts.
- Agent orchestration.

## M1 — Parsing

- URL.
- IDNA.
- HTML tokenizer.
- HTML tree builder.
- CSS tokenizer.
- CSS parser.

## M2 — DOM

- Document.
- Node.
- Element.
- Attributes.
- Tree mutations.
- Events.
- MutationObserver.

## M3 — Static Rendering

- CSS selectors.
- Cascade.
- Computed styles.
- Block layout.
- Inline layout.
- Text.
- Display lists.
- Painting.

## M4 — JavaScript

- ECMAScript runtime.
- Event loop.
- Promises.
- WebIDL.
- DOM bindings.

## M5 — Networking

- HTTP.
- TLS.
- Fetch.
- Navigation.
- Cookies.
- CORS.
- Cache.

## M6 — Modern CSS and Rendering

- Flexbox.
- Grid.
- Positioning.
- Images.
- SVG.
- Scrolling.
- Compositing.

## M7 — Browser APIs

- Storage.
- Canvas.
- Web Workers.
- WebSockets.
- Service Workers.
- WebAssembly.

## M8 — Advanced Graphics

- WebGL.
- WebGPU.
- Advanced compositor.
- GPU optimization.

## M9 — Global Optimization

- Full WPT campaigns.
- CPU optimization.
- Memory optimization.
- Concurrency optimization.
- Security hardening.
- Real-world website testing.

Milestones must be validated independently. Do not advance based solely on code completion.

# 20. Final Development Philosophy

Raiton Engine must be engineered, not merely generated.

AI agents are responsible for implementation, but all work must be governed by specifications, contracts, reproducible tests and measurable results.

The project must continuously optimize for:

1. Correctness.
2. Memory efficiency.
3. Execution speed.
4. Security.
5. Maintainability.
6. Modularity.
7. Compatibility.

Never sacrifice correctness for an artificial benchmark.

Never introduce complexity without measurable benefits.

Never merge unverified code.

Never allow agents to make undocumented architectural decisions.

**The ultimate objective is to build a genuinely competitive web engine: fast, lightweight, memory-efficient, standards-compliant and maintainable through autonomous AI-agent development.**

**Raiton Engine — Built in Blood. Validated by WPT. Engineered for performance.**