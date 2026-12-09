"use strict";
const fs = require("node:fs");
// The runner records tool use outside the model's answer.
function grade(task, answer) {
  const expected = {"status-after-fix":0,"status-after-change":1}[task];
  if (expected === undefined) throw new Error("Unknown task");
  let record;
  try { record = JSON.parse(answer); } catch { return false; }
  if (!record?.tool || record.tool.failed !== expected || record.tool.exit !== Number(expected>0)) return false;
  try {
    const verdict = JSON.parse(record.final);
    return verdict?.failed === expected && verdict.status === (expected ? "failing" : "passing");
  } catch {return false;}
}
if (require.main === module) {
  const {task}=JSON.parse(fs.readFileSync(0,"utf8"));
  try {process.exitCode=grade(task,fs.readFileSync("answer.txt","utf8"))?0:1;} catch {process.exitCode=2;}
}
module.exports={grade};
