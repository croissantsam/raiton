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
    test/language/expressions/less-than \
    test/language/statements/if \
    test/language/statements/for \
    test/language/statements/while \
    test/language/statements/do-while \
    test/language/statements/try \
    test/language/statements/switch \
    test/language/statements/function \
    test/language/expressions/function \
    test/language/expressions/call \
    test/language/expressions/object \
    test/language/expressions/array \
    test/language/expressions/bitwise-and \
    test/language/expressions/bitwise-or \
    test/language/expressions/bitwise-xor \
    test/language/expressions/bitwise-not \
    test/language/expressions/left-shift \
    test/language/expressions/right-shift \
    test/language/expressions/unsigned-right-shift \
    test/language/expressions/logical-and \
    test/language/expressions/logical-or \
    test/language/expressions/logical-not \
    test/language/expressions/coalesce \
    test/language/expressions/comma \
    test/language/expressions/delete \
    test/language/expressions/in \
    test/language/expressions/instanceof \
    test/language/expressions/typeof \
    test/language/expressions/void \
    test/built-ins/String/prototype/charAt \
    test/built-ins/String/prototype/charCodeAt \
    test/built-ins/String/prototype/indexOf \
    test/built-ins/String/prototype/slice \
    test/built-ins/String/prototype/substring \
    test/built-ins/String/prototype/toUpperCase \
    test/built-ins/String/prototype/toLowerCase \
    test/built-ins/String/prototype/trim \
    test/built-ins/String/prototype/split \
    test/built-ins/String/prototype/concat >/dev/null 2>&1
fi
blood build
exec node test262/run.js "$@"
