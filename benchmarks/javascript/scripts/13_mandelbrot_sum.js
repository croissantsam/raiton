// General floating-point program: Mandelbrot iteration count sum.
var N = 60;
var total = 0;
for (var py = 0; py < N; py++) {
  var y0 = (py / N) * 2.4 - 1.2;
  for (var px = 0; px < N; px++) {
    var x0 = (px / N) * 3.0 - 2.0;
    var x = 0.0;
    var y = 0.0;
    var it = 0;
    while (it < 60 && x * x + y * y <= 4.0) {
      var xt = x * x - y * y + x0;
      y = 2.0 * x * y + y0;
      x = xt;
      it = it + 1;
    }
    total = total + it;
  }
}
__raiton_result = "" + total;
