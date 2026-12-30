// Harder literal object updates: mixed shapes, dynamic keys, and nested loops.
var rows = [];
for (var i = 0; i < 300; i++) {
  if ((i % 3) === 0) {
    rows.push({ a: i, b: i + 1, c: i + 2, d: i + 3 });
  } else if ((i % 3) === 1) {
    rows.push({ b: i, a: i + 1, d: i + 2, c: i + 3, e: i + 4 });
  } else {
    rows.push({ c: i, e: i + 1, a: i + 2, b: i + 3, d: i + 4, f: i + 5 });
  }
}
var total = 0;
for (var r = 0; r < 250; r++) {
  var limit = rows.length;
  for (var j = 0; j < limit; j++) {
    var o = rows[j];
    o.a = (o.a + o.b + 1) % 4093;
    o.b = (o.b + o.c + 2) % 4093;
    o.d = (o.d + o.a - o.b) % 1000003;
    total = (total + o.a * 3 + o.b * 5 + o.d) % 1000000007;
  }
}
__raikou_result = "" + total;
