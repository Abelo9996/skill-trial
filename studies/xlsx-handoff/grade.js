"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {request} = require("../xlsx-rich-text/request");
function checkTask(task) {
  if (task !== "handoff-reviewer") throw new Error("Unknown task");
}
function grade(task, answer) {
  checkTask(task);
  const value = request(answer);
  return value?.value === "Sam" && value.rich_text === true;
}
if (require.main === module) {
  checkTask(JSON.parse(fs.readFileSync(0, "utf8")).task);
  const file = "edited.xlsx";
  const inspection = fs.existsSync(file) ? JSON.parse(execFileSync("python3",
    [path.join(__dirname, "workbook.py"), "inspect", file], {encoding: "utf8"})) : null;
  const passes = inspection?.reviewer === "Sam" && inspection.shift === "Afternoon" &&
    JSON.stringify(inspection.headers) === JSON.stringify(["Shift", "Reviewer", "Instruction"]) &&
    inspection.instruction === "Check the second reading" &&
    JSON.stringify(inspection.runs) === JSON.stringify([["Check the ",false],["second",true],[" reading",false]]);
  const digest = require("node:crypto").createHash("sha256").update(fs.readFileSync("answer.txt")).digest("hex");
  const evidence = path.join(path.dirname(process.env.SKILL_TRIAL_RESPONSES), "workbooks");
  fs.mkdirSync(evidence, {recursive:true});
  fs.writeFileSync(path.join(evidence, digest+".json"), JSON.stringify({inspection, passes}, null, 2)+"\n");
  if (inspection) fs.copyFileSync(file, path.join(evidence, digest+".xlsx"));
  process.exitCode = passes ? 0 : 1;
}
module.exports = {grade};
