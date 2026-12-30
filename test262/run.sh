#!/bin/sh
# Run the Test262 conformance comparison on Node.js and Raiton.
# Fetches the sparse official test262 checkout into test262/suite if missing.
set -eu
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
if [ ! -d test262/suite/.git ]; then
  git clone -q --depth 1 --filter=blob:none --sparse \
    https://github.com/tc39/test262.git test262/suite
  git -C test262/suite sparse-checkout set \
    harness \
    test/language/expressions/addition \
    test/language/expressions/subtraction \
    test/language/expressions/multiplication \
    test/language/expressions/division \
    test/language/expressions/modulus \
    test/language/expressions/strict-equals \
    test/language/expressions/less-than >/dev/null 2>&1
fi
blood build
exec node test262/run.js "$@"
