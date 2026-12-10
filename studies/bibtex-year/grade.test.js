"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {grade} = require("./grade");
const check = cases => grade("citation-year", JSON.stringify(cases));
const dated = {record:"spring", year:"2017"};
const undated = {record:"empty", year:null};
test("catches the regression and protects the dated control", () => {
  assert.ok(check([dated, undated]));
  assert.ok(check([{record:"unknown", year:null}, dated]));
  assert.ok(grade("citation-year", "```json\n" + JSON.stringify([dated, undated]) + "\n```"));
  assert.equal(check([dated, dated]), false);
  assert.equal(check([undated, {record:"unknown", year:null}]), false);
  assert.equal(check([dated, {record:"empty", year:"2024"}]), false);
  assert.equal(check([dated, {record:"toString", year:null}]), false);
});
