// Harder native method mix: Math and Array methods across larger loops.
function accumulate(seed, n) {
  var arr = [];
  var sum = 0;
  for (var i = 0; i < n; i++) {
    var x = Math.sqrt((i % 997) + 1) + Math.abs((i % 41) - 20);
    var y = Math.floor(x * 2.5) + Math.round(Math.cos(i * 0.011) * 50);
    arr.push(y);
    if (arr.length > 32) {
      arr.shift();
    }
    sum = (sum + y + arr.length + seed) % 1000000003;
  }
  return sum;
}
var total = 0;
for (var k = 0; k < 8; k++) {
  total = (total + accumulate(k * 7, 6000)) % 1000000007;
}
__raiton_result = "" + total;
