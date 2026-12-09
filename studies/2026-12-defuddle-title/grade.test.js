"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {extract} = require("./tool");
const {grade} = require("./grade");
process.chdir(require("node:path").join(__dirname, "../2026-12-defuddle/fixture"));
test("option placement leaves the exact title grade unchanged", () => {
  for (const args of [["parse", "-p", "title", "article.html"], ["parse", "article.html", "--property", "title"]]) {
    assert.ok(grade("page-title", JSON.stringify({tool: extract(JSON.stringify(args))})));
  }
  assert.equal(grade("page-title", JSON.stringify({tool: extract('["parse","--property","description","article.html"]')})), false);
});
test("the common interface rejects unrelated inputs and output files", () => {
  for (const raw of ['["parse","other.html"]','["parse","article.html","-o","out"]','["parse","-p","title","other.html"]','["parse","article.html","article.html"]']) {
    assert.equal(extract(raw).executed, false);
  }
});
