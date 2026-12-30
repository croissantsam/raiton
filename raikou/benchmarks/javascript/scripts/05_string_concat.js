// String concatenation: grow a string by appending two characters each step.
var s = "";
for (var i = 0; i < 30000; i++) {
  s = s + "ab";
}
var result = "" + s.length + s.charAt(0);
__raikou_result = result;
