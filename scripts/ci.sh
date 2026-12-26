#!/bin/sh
# Local mirror of .github/workflows/ci.yml (instruction §15 gates 1-3
# plus a benchmark smoke run). Exits nonzero on the first failure.
set -eu
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
blood check
blood test
blood lint
blood bench --samples 3
