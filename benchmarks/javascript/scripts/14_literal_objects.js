// General object/array literal program: allocate and update record literals.
var items = [];
var i;
for (i = 0; i < 1200; i++) {
  items.push({ x: i, y: (i * 5) % 97, z: i - 400, v: (i % 13) + 1 });
}
var total = 0;
for (i = 0; i < 400; i++) {
  var count = items.length;
  for (var j = 0; j < count; j++) {
    var o = items[j];
    o.x = (o.x + o.v) % 1000;
    o.y = (o.y + o.x) % 997;
    o.z = (o.z + o.y - o.x) % 1000003;
    total = (total + o.x + o.y * 3 + o.z) % 1000000007;
  }
}
__raiton_result = "" + total;
