// Function calls: many calls to a small user function.
function add(a, b) {
  return a + b;
}
var total = 0;
for (var i = 0; i < 500000; i++) {
  total = add(total, i % 7);
}
var result = "" + total;
__raikou_result = result;
