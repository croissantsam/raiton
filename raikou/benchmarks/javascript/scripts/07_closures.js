// Closures: call a closure created by a factory function many times.
function makeAdder(x) {
  return function (y) {
    return x + y;
  };
}
var f = makeAdder(5);
var total = 0;
for (var i = 0; i < 400000; i++) {
  total = f(total % 13);
}
var result = "" + total;
__raikou_result = result;
