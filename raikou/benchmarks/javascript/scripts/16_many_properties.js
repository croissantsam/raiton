// Object literal with 24 properties, read and updated in a hot loop.
var objs = [];
for (var i = 0; i < 200; i++) {
  objs.push({
    p00: i, p01: i + 1, p02: i + 2, p03: i + 3, p04: i + 4, p05: i + 5,
    p06: i + 6, p07: i + 7, p08: i + 8, p09: i + 9, p10: i + 10, p11: i + 11,
    p12: i + 12, p13: i + 13, p14: i + 14, p15: i + 15, p16: i + 16, p17: i + 17,
    p18: i + 18, p19: i + 19, p20: i + 20, p21: i + 21, p22: i + 22, p23: i + 23
  });
}
var acc = 0;
for (var s = 0; s < 150; s++) {
  for (var j = 0; j < objs.length; j++) {
    var o = objs[j];
    o.p00 = (o.p00 + o.p23) % 1009;
    o.p11 = (o.p11 + o.p00) % 1013;
    o.p23 = (o.p23 + o.p11 + s) % 1019;
    acc = (acc + o.p00 + o.p05 + o.p11 + o.p17 + o.p23) % 1000000007;
  }
}
__raikou_result = "" + acc;
