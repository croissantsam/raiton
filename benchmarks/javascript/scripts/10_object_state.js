// General object/array program: update a list of object records in loops.
var parts = [];
for (var i = 0; i < 50; i++) {
  parts.push({ x: i * 2, y: i * 3, vx: 1, vy: 7, count: 0 });
}
var steps = 0;
for (var s = 0; s < 3000; s++) {
  for (var p = 0; p < parts.length; p++) {
    var o = parts[p];
    o.x = (o.x + o.vx) % 1000;
    o.y = (o.y + o.vy + 700) % 1000;
    o.count = o.count + 1;
    o.vx = (o.vx + (s % 3)) % 17;
    steps = (steps + o.x - o.y + o.count) % 1000000007;
  }
}
__raiton_result = "" + steps;
