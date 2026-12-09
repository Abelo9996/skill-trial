"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const expected = [["Primary", "D97757"], ["Tertiary", "788C5D"]];
function grade(task, answer) {
  if (task !== "swatch-fills") throw new Error("Unknown task");
  const pair = require("./request").colors(answer);
  return Boolean(pair && expected.every((row, i) => pair[i] === row[1]));
}
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  if (task !== "swatch-fills") throw new Error("Unknown task");
  const fills = fs.existsSync("swatches.pptx")
    ? JSON.parse(execFileSync("python3", [path.join(__dirname, "inspect_slide.py")], {encoding:"utf8"}))
    : null;
  const passed = JSON.stringify(fills) === JSON.stringify(expected);
  const hash = require("node:crypto").createHash("sha256").update(fs.readFileSync("answer.txt")).digest("hex");
  const evidence = path.join(path.dirname(process.env.SKILL_TRIAL_RESPONSES), "slides");
  fs.mkdirSync(evidence, {recursive:true});
  if (fills) fs.copyFileSync("swatches.pptx", path.join(evidence, hash + ".pptx"));
  fs.writeFileSync(path.join(evidence, hash + ".json"), JSON.stringify({fills, passed}) + "\n");
  process.exitCode = passed ? 0 : 1;
}
module.exports = {grade};
