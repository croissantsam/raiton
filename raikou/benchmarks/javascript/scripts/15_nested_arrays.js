// General nested-array program: array literals and row indexing.
var rows = [];
var R = 50;
var C = 40;
for (var r = 0; r < R; r++) {
  var row = [r, r + 1, r * 2 % 53, r * 3 % 71, r * 5 % 89];
  rows.push(row);
}
var sum = 0;
for (var i = 0; i < 80; i++) {
  for (var j = 0; j < R; j++) {
    var x = rows[j];
    for (var k = 0; k < x.length; k++) {
      x[k] = (x[k] + i + j) % 997;
      sum = (sum + x[k] + k * 3) % 1000000007;
    }
    x.push((x[0] + x[4]) % 991);
  }
}
__raikou_result = "" + sum;
