# Raikou

Raikou is the standalone JavaScript engine used by Raiton, the raiiii web
engine. It contains the ECMAScript language implementation: lexer, parser,
bytecode compiler, stack VM, GC heap, event loop, Promises, RegExp, built-ins
and the ARM64/x86-64 JavaScript JIT. It has no DOM, HTML, CSS, layout, paint, canvas,
image, URL, fetch, WebIDL or selector code.

The engine lived in `engine/javascript` of the raiiii package. Raikou is a
Blood workspace package with its own binary, tests, benchmarks, documentation
and CI. raiiii depends on this folder as a workspace dependency and plugs its
web engine (DOM, layout, paint) onto Raikou through the host hook interface.

## Build

Requirements: Blood toolchain `0.0.23` and libffi (`brew install libffi` on
macOS, `libffi-dev` on Linux).

```sh
blood toolchain install 0.0.23
blood build
./raikou info
./raikou js script.js
```

`raikou info` reports the host CPU and the path used:

- `arm64-jit`: hot loops and functions compile to ARM64 machine code with a
  transactional bailout to the interpreter.
- `x86_64-jit`: the same plans compile to x86-64 machine code with the same
  guards and bailouts.
- `interpreter+native-kernels (no JIT backend for this CPU)`: fallback on
  other CPUs; the JIT is not entered.

## Tests and benchmarks

```sh
blood check
blood test engine/javascript
blood test                     # all tests in the package
node benchmarks/javascript/run.js --reps 5
```

The benchmark runner runs 25 plain ES5 scripts on Node and Raikou, compares
each `__raikou_result` checksum with Node, and exits nonzero if any checksum
differs or a script is unsupported. See `engine/javascript/PERFORMANCE.md` and
`benchmarks/javascript/RESULTS.md` for the latest results and limits.

## Layout and dependencies

- `main.blood`: `raikou js` and `raikou info` CLI (JavaScript only).
- `engine/javascript`: JavaScript language engine, VM, heap, JIT, built-ins
  and the host hook interface (`HostHooks` in `host_hooks.blood`: host object
  creation/dispatch, host property checks and external global lookup).
- `benchmarks/javascript`: 25 benchmarks, scripts and runner.
- `workspace.blood`, `package.blood`: package manifest, FFI symbols and pinned
  toolchain.

The DOM/HTML/CSS/layout/paint bridge, and all web-platform modules it uses
(`dom`, `html`, `css`, `style`, `selectors`, `url`, `webidl`, `fetch`,
`layout`, `paint`, `canvas`, `images`, `core`), live in the parent raiiii
repository. raiiii stores its Document in Raikou's opaque `host_state`, sets
`Vm.host = HostHooks`, and initializes the DOM bindings from
`engine/bridge/dom_bridge_host.blood`.

Compared with raiiii, Raikou has no dependency on the browser entry point,
DOM, layout, paint, compositor, networking, storage, SVG, WebGL/WebGPU,
workers or WPT tooling. All namespaces use the `raikou` root, internal hidden
property names use the `__raikou_*` prefix, and scripts report their checksum
in `__raikou_result`.

## Continuous integration

`.github/workflows/ci.yml` runs on `ubuntu-latest` (x86-64) and on the public
ARM64 runner `ubuntu-24.04-arm`. Both jobs install Blood 0.0.23, run checks and
engine tests, build `raikou`, print `raikou info`, and run the benchmark
checksum verification against Node. Each job requires its native JIT path
(`x86_64-jit` on x86-64, `arm64-jit` on ARM64) and the JIT tests assert that
compiled units execute, so CI fails if the JIT is not used.

## Remote repository

Nothing is published. To create a remote repository, copy this folder to a new
repository root (it already has its own `workspace.blood`, `package.blood`,
`.github/workflows/ci.yml` and `.gitignore`), initialize or point Git at the
remote, and push. No remote or push is done here.

## License

The parent raiiii repository has no project license file; the only license in
it covers the external WPT test fixtures. No new license is invented for
Raikou. Add one before publishing if the owner chooses a license.
