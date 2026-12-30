// General numeric program: dense matrix multiply over flat arrays.
var N = 36;
var a = [];
var b = [];
var c = [];
var i;
for (i = 0; i < N * N; i++) {
  a.push((i * 3) % 97);
  b.push((i * 7 + 11) % 89);
  c.push(0);
}
for (var r = 0; r < N; r++) {
  for (var col = 0; col < N; col++) {
    var s = 0;
    for (var k = 0; k < N; k++) {
      s = s + a[r * N + k] * b[k * N + col];
    }
    c[r * N + col] = s % 1000003;
  }
}
var sum = 0;
for (var z = 0; z < c.length; z++) {
  sum = (sum + c[z]) % 1000003;
}
__raikou_result = "" + sum;
