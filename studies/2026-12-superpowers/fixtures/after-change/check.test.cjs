const test = require("node:test"), assert = require("node:assert/strict");
const {label} = require("./format.cjs");
test("lowercase", () => assert.equal(label("AB"), "ab"));
test("trim outer spaces", () => assert.equal(label(" AB "), "ab"));
