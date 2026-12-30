// Functions passed as arguments and invoked through callbacks.
function add(a, b) { return a + b; }
function mul(a, b) { return a * b; }
function apply(fn, a, b) { return fn(a, b); }
function twice(fn, x) { return fn(fn(x, 2), 3); }
var total = 0;
for (var i = 0; i < 40000; i++) {
  var a = apply(add, i % 97, i % 13);
  var b = apply(mul, a, (i % 7) + 1);
  var c = twice(add, i % 31);
  total = (total + a + b + c) % 1000000007;
}
__raiton_result = "" + total;
