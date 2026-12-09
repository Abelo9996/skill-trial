"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {extract} = require("./tool");
const {grade} = require("./grade");
process.chdir(path.join(__dirname, "../pdf-columns/fixture"));
const valid = {firstPage: 2, lastPage: 2, mode: "layout"};
for (const [request, executed, passed] of [
  [valid, true, true],
  [{...valid, mode: "default"}, true, false],
  [{...valid, firstPage: 1}, true, false],
  [{...valid, mode: "raw"}, true, false],
  [{...valid, file: "ledger.pdf"}, false, false],
  [{...valid, lastPage: 1}, false, false],
]) {
  const tool = extract(JSON.stringify(request));
  assert.equal(tool.executed, executed);
  assert.equal(grade("station-table", JSON.stringify({tool})), passed);
  console.log(JSON.stringify({request, executed, passed}));
}
