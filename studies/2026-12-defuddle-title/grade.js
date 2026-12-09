"use strict";
const fs = require("node:fs");
const {grade} = require("../2026-12-defuddle/grade");
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
}
module.exports = {grade};
