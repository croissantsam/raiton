// Harder callbacks: higher-order callbacks, multiple callees, and nested calls.
function add(a, b) { return a + b; }
function mul(a, b) { return a * b; }
function sub(a, b) { return a - b; }
function apply(fn, a, b) { return fn(a, b); }
function choose(k) {
  if ((k % 3) === 0) { return add; }
  if ((k % 3) === 1) { return mul; }
  return sub;
}
function fold(fn, x, n) {
  var r = x;
  for (var j = 0; j < n; j++) {
    r = fn(r, j + 1);
  }
  return r;
}
var total = 0;
for (var i = 0; i < 12000; i++) {
  var fn = choose(i);
  var a = apply(fn, i % 71, (i % 17) + 1);
  var b = fold(add, a % 31, 8);
  total = (total + a + b) % 1000000007;
}
__raiton_result = "" + total;
