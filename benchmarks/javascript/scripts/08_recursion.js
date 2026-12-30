// Recursion: naive recursive Fibonacci.
function fib(n) {
  if (n < 2) return n;
  return fib(n - 1) + fib(n - 2);
}
var result = "" + fib(27);
__raiton_result = result;
