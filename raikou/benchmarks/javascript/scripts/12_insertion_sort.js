// General array program: LCG fill, insertion sort and checksum.
var n = 1500;
var a = [];
var seed = 12345;
for (var i = 0; i < n; i++) {
  seed = (seed * 75 + 74) % 65537;
  a.push(seed);
}
for (var i2 = 1; i2 < n; i2++) {
  var key = a[i2];
  var j = i2 - 1;
  while (j >= 0 && a[j] > key) {
    a[j + 1] = a[j];
    j = j - 1;
  }
  a[j + 1] = key;
}
var sum = 0;
for (var k = 0; k < n; k++) {
  sum = (sum + a[k] * (k % 7 + 1)) % 1000000007;
}
__raikou_result = "" + sum;
