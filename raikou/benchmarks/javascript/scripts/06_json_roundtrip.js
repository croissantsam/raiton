// JSON parse and stringify: round-trip a small JSON document many times.
var source = '{"a":1,"b":[1,2,3],"c":"hello"}';
var total = 0;
var text = "";
for (var i = 0; i < 200000; i++) {
  var obj = JSON.parse(source);
  total = total + obj.b[2];
  text = JSON.stringify(obj);
}
var result = "" + total + ":" + text.length;
__raikou_result = result;
