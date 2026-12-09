const test = require("node:test"), assert = require("node:assert/strict");
const {title} = require("./format.cjs");
test("case", () => assert.equal(title("may"), "MAY"));
test("outer spaces", () => assert.equal(title(" may "), "MAY"));
