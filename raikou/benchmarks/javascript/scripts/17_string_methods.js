// String operations: concatenation, length, charCodeAt, slice.
var text = "abc123XYZ";
var total = 0;
for (var i = 0; i < 20000; i++) {
  var s = text + i;
  var n = s.length;
  var c = s.charCodeAt(i % n);
  var part = s.slice(0, 5);
  total = (total + n * 7 + c + part.length) % 1000000007;
  if (s.indexOf("123") === 3) {
    total = total + 1;
  }
}
__raikou_result = "" + total;
