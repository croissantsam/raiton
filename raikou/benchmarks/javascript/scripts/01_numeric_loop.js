// Numeric loop: integer arithmetic and modulo in a tight for loop.
var sum = 0;
for (var i = 0; i < 2000000; i++) {
  sum = (sum + i * 3) % 1000003;
}
var result = "" + sum;
__raikou_result = result;
