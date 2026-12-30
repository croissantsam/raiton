#!/usr/bin/env node
// Executes a generated benchmark script as a classic script in Node's global
// context, matching `raikou js` / browser script semantics (top-level `this`
// is globalThis and top-level function declarations are global). Plain
// `node file.js` uses CommonJS, where `this` is module.exports.
'use strict';

const fs = require('fs');
const vm = require('vm');

const file = process.argv[2];
if (!file) {
  console.error('usage: node node-script-runner.js SCRIPT');
  process.exit(2);
}
const source = fs.readFileSync(file, 'utf8');
vm.runInThisContext(source, { filename: file });
