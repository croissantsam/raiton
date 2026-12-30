# Raikou

Raikou is the standalone JavaScript engine extracted from the raiiii browser
project. It contains the ECMAScript runtime (lexer, parser, bytecode compiler,
stack VM, GC, event loop, Promises, RegExp, built-ins) and the ARM64 JavaScript
JIT, together with the DOM/CSS/layout support needed by the DOM bridge and its
tests.

The engine lived in `engine/javascript` of the raiiii package. Raikou is now
a Blood workspace package with its own binary, tests, benchmarks,
documentation and CI. raiiii depends on this folder as a workspace dependency.

## Build

Requirements: Blood toolchain `0.0.23` and libffi (`brew install libffi` on
macOS, `libffi-dev` on Linux).

```sh
blood toolchain install 0.0.23
blood build
./raikou info
./raikou js script.js
./raikou js script.js page.html
```

`raikou info` reports the host CPU and the path used:

- `arm64-jit`: hot loops and functions compile to ARM64 machine code with a
  transactional bailout to the interpreter.
- `interpreter+native-kernels (no JIT backend for this CPU)`: on x86-64 the
  interpreter and the native Blood kernels run; the ARM64 JIT is not entered.

## Tests and benchmarks

```sh
blood check
blood test engine/javascript   # 367 engine tests
blood test                     # all tests in the package
node benchmarks/javascript/run.js --reps 5
```

The benchmark runner runs 25 plain ES5 scripts on Node and Raikou, compares
each `__raikou_result` checksum with Node, and exits nonzero if any checksum
differs or a script is unsupported. See `engine/javascript/PERFORMANCE.md` and
`benchmarks/javascript/RESULTS.md` for the latest results and limits.

## Layout and dependencies

- `main.blood`: `raikou js` and `raikou info` CLI.
- `engine/javascript`: JavaScript engine, JIT and DOM bridge.
- `engine/dom`, `engine/html`, `engine/css`, `engine/style`,
  `engine/selectors`, `engine/url`, `engine/webidl`, `engine/fetch`:
  supporting web-platform modules used by the DOM bridge.
- `engine/layout`, `engine/paint`, `engine/canvas`, `engine/images`,
  `engine/core`: dependencies of layout/paint and the DOM bridge geometry APIs.
- `benchmarks/javascript`: 25 benchmarks, scripts and runner.
- `workspace.blood`, `package.blood`: package manifest, FFI symbols and pinned
  toolchain.

Compared with raiiii, Raikou has no dependency on the browser entry point,
compositor, networking, storage, SVG, WebGL/WebGPU, workers or WPT tooling.
All namespaces use the `raikou` root, internal hidden property names use the
`__raikou_*` prefix, and scripts report their checksum in `__raikou_result`.

## Continuous integration

`.github/workflows/ci.yml` runs on `ubuntu-latest` (x86-64) and on the public
ARM64 runner `ubuntu-24.04-arm`. Both jobs install Blood 0.0.23, run checks,
the 367 engine tests, build `raikou`, print `raikou info` to state which
execution path is active, and run the benchmark checksum verification against
Node. The x86-64 job does not claim a JIT win: it asserts the interpreter path
because the x86-64 JIT backend does not exist yet.

## Remote repository

Nothing is published. To create a remote repository, copy this folder to a new
repository root (it already has its own `workspace.blood`, `package.blood`,
`.github/workflows/ci.yml` and `.gitignore`), initialize or point Git at the
remote, and push. No remote or push is done here.

## License

The parent raiiii repository has no project license file; the only license in
it covers the external WPT test fixtures. No new license is invented for
Raikou. Add one before publishing if the owner chooses a license.
