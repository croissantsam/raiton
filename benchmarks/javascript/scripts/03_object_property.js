// Object property access: repeated named property reads and writes.
var o = { a: 1, b: 2, c: 3 };
for (var i = 0; i < 600000; i++) {
  o.a = o.b + i;
  o.c = o.a + o.c;
}
var result = "" + o.c;
__raiton_result = result;
