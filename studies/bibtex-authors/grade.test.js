"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {grade} = require("./grade");

test("accepts variable-length suites that catch the historical bug and protect a control", () => {
  const check = rows => grade("author-count", JSON.stringify(rows));
  const group = {record:"harbor", count:2};
  const pair = {record:"pair", count:2};
  const solo = {record:"solo", count:1};
  assert.ok(check([group, solo]));
  assert.ok(check([group, pair, solo]));
  for (const rows of [[group], [pair, solo], [group, pair, pair], [{...group, count:3}, pair],
       [group, {...solo, count:"1"}], [], [{record:"constructor", count:1}, pair]]) {
    assert.equal(check(rows), false);
  }
});
