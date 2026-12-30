// Harder string operations: mixed concatenation, slicing, searching, char codes.
function build(prefix, n) {
  var out = prefix;
  var i = 0;
  while (i < n) {
    out = out + (i % 10);
    i = i + 1;
  }
  return out;
}
var base = build("head:", 20);
var total = 0;
for (var k = 0; k < 5000; k++) {
  var s = base + "-" + k;
  var n = s.length;
  var c1 = s.charCodeAt(k % n);
  var c2 = s.charCodeAt((k + 7) % n);
  var part = s.slice(2, 10);
  var cut = s.slice(5, n);
  var pos = s.indexOf("head");
  var pos2 = s.indexOf(":");
  total = (total + n * 11 + c1 + c2 * 3 + part.length + cut.length + pos + pos2) % 1000000007;
}
__raiton_result = "" + total;
