// Native method calls: Math and Array helpers in a hot loop.
var arr = [];
var total = 0;
for (var i = 0; i < 40000; i++) {
  var x = Math.sqrt(i + 1) + Math.abs((i % 23) - 11);
  var y = Math.floor(x * 3.7) + Math.sin(i * 0.01) * 10;
  arr.push(y);
  if (arr.length > 20) {
    arr.shift();
  }
  total = (total + y + arr.length) % 1000000007;
}
__raiton_result = "" + Math.round(total * 1000);
