// General array program: Sieve of Eratosthenes with nested loops.
var N = 50000;
var flags = [];
for (var i = 0; i < N; i++) {
  flags.push(1);
}
flags[0] = 0;
flags[1] = 0;
var count = 0;
for (var p = 2; p < N; p++) {
  if (flags[p] === 1) {
    count = count + 1;
    var m = p * p;
    while (m < N) {
      flags[m] = 0;
      m = m + p;
    }
  }
}
__raikou_result = "" + count;
