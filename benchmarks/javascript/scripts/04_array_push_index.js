// Array push and index: fill an array, then read every element by index.
var a = [];
for (var i = 0; i < 300000; i++) {
  a.push(i);
}
var sum = 0;
for (var j = 0; j < a.length; j++) {
  sum = sum + a[j];
}
var result = "" + sum;
__raiton_result = result;
