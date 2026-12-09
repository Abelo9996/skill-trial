"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {extract} = require("./tool");
const {grade} = require("./grade");
process.chdir(path.join(__dirname, "fixture"));
for (const [options, pass] of [
  [["-f",2,"-l",2,"-layout"],true],
  [["-layout"],false],
  [["-f",2,"-l",2],false],
  [["-f",1,"-l",1,"-layout"],false],
  [["ledger.pdf","another.txt"],false],
]) {
  const tool = extract(JSON.stringify(options));
  assert.equal(grade("station-table", JSON.stringify({tool})),pass);
  console.log(JSON.stringify({options,tool,pass}));
}
