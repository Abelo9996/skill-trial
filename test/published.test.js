"use strict";
const {test} = require("node:test");
const path = require("node:path");
const {execFileSync} = require("node:child_process");

test("published answers reproduce original grades and the separate formatting diagnostic", () => {
  execFileSync(process.execPath, [path.resolve(__dirname, "../scripts/regrade-popular.js"), "--check"], {stdio:"pipe"});
});
