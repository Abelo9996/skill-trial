"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const {extract} = require("./tool");
const {grade} = require("./grade");
process.chdir(path.join(__dirname, "fixture"));
const output = args => JSON.stringify({tool: extract(JSON.stringify(args))});
test("Markdown retains both paragraphs and its heading without navigation", () => {
  assert.ok(grade("clean-article", output(["parse", "article.html", "--md"])));
  assert.equal(grade("clean-article", output(["parse", "article.html"])), false);
});
test("the title property yields the title alone", () => {
  assert.ok(grade("page-title", output(["parse", "article.html", "-p", "title"])));
  assert.equal(grade("page-title", output(["parse", "article.html", "-p", "description"])), false);
});
test("only the fixture and supported read options can be submitted", () => {
  for (const args of [["parse","other.html"],["parse","article.html","-o","out"]]) {
    assert.equal(extract(JSON.stringify(args)).executed, false);
  }
});
