"use strict";
const fs = require("node:fs");
const expected = {"frame-height": 120, "audio-clock": 44100};

function grade(task, answer) {
  if (!Object.hasOwn(expected, task)) throw new Error("Unknown media task");
  const {tool} = JSON.parse(answer);
  if (!tool?.executed) return false;
  try { return JSON.parse(tool.stdout) === expected[task]; }
  catch { return false; }
}
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
}
module.exports = {grade};
