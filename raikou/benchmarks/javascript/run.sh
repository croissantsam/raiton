#!/bin/sh
# Build Raikou and run the JavaScript benchmark against Node.js (V8).
set -eu
cd "$(dirname "$0")/../.."
export PATH="$HOME/.blood/bin:$PATH"
blood build raikou.main -o ./raikou
exec node benchmarks/javascript/run.js "$@"
