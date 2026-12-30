// Exceptions: try/catch in loops and helper functions.
function check(n) {
  if (n % 97 === 0) {
    throw "bad";
  }
  return n * 3;
}
var total = 0;
for (var i = 0; i < 30000; i++) {
  try {
    total = (total + check(i)) % 1000000007;
  } catch (e) {
    total = (total + e.length) % 1000000007;
  }
}
for (var j = 0; j < 15000; j++) {
  try {
    total = (total + j) % 1000000007;
  } catch (e2) {
    total = total + 1;
  }
}
__raiton_result = "" + total;
