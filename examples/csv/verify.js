"use strict";
const fs = require("node:fs");
const { isDeepStrictEqual } = require("node:util");
const { task } = JSON.parse(fs.readFileSync(0, "utf8"));
const expected = require("./expected.json");
if (!Object.hasOwn(expected, task)) process.exit(2);
try {
  const actual = JSON.parse(fs.readFileSync("output.json", "utf8"));
  process.exitCode = isDeepStrictEqual(actual, expected[task]) ? 0 : 1;
} catch {
  process.exitCode = 1;
}
