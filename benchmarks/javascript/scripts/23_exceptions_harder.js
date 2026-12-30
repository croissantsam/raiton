// Harder exceptions: throws from callbacks, nested try/catch, and recovery loops.
function inner(v) {
  if ((v % 53) === 0) {
    throw "inner:" + v;
  }
  return v * 2;
}
function outer(fn, v) {
  try {
    return fn(v) + 1;
  } catch (e) {
    return e.length;
  }
}
var total = 0;
for (var i = 0; i < 25000; i++) {
  try {
    var r = outer(inner, i);
    total = (total + r) % 1000000007;
  } catch (e2) {
    total = (total + e2.length + 3) % 1000000007;
  }
  try {
    if ((i % 131) === 0) {
      throw "skip";
    }
    total = (total + 5) % 1000000007;
  } catch (e3) {
    total = (total + e3.length) % 1000000007;
  }
}
__raiton_result = "" + total;
