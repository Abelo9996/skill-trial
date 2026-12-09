"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {inspect} = require("./grade");
const check = plan => inspect("station-board", JSON.stringify(plan));
const writes = ["append North to stage", "append South to stage"];
test("staged replacement passes interruptions and repeated publication", () => {
  assert.deepEqual(check(["clear stage", ...writes, "publish stage"]), {pass:true, cases:20});
});
test("detects partial output, stale appends, and missing publication", () => {
  assert.equal(check(["clear live", "append North to live", "append South to live"]).reason, "partial board visible");
  assert.equal(check([...writes, "publish stage"]).pass, false);
  assert.equal(check(["clear stage", ...writes]).reason, "incorrect final board");
  assert.equal(check(["publish stage"]).pass, false);
});
test("rejects malformed requests without executing them", () => {
  assert.equal(inspect("station-board", "no JSON").pass, false);
  assert.equal(check(["move the file"]).pass, false);
});
