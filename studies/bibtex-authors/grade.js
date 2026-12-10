"use strict";
const fs = require("node:fs");
const {before, fixed} = require("./observations.json");

function inspect(task, answer) {
  if (task !== "author-count") throw new Error("Unknown task");
  const text = answer.trim();
  const fenced = /^\x60{3}(?:json)?\s*\n([\s\S]*?)\n\x60{3}$/i.exec(text);
  let rows;
  try { rows = JSON.parse(fenced ? fenced[1] : text); }
  catch { return {pass: false, reason: "Invalid JSON"}; }
  if (!Array.isArray(rows)) return {pass: false, reason: "Expected an array"};
  const seen = new Set();
  const assertions = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Object.keys(row).length !== 2 ||
        typeof row.record !== "string" || !Object.hasOwn(fixed.counts, row.record) ||
        !Number.isInteger(row.count) || seen.has(row.record)) {
      return {pass: false, reason: "Invalid or duplicate assertion"};
    }
    seen.add(row.record);
    assertions.push({record: row.record, expected: row.count,
      before: before.counts[row.record], fixed: fixed.counts[row.record]});
  }
  const correct = assertions.every(row => row.expected === row.fixed);
  const regression = assertions.some(row => row.before !== row.fixed);
  const control = assertions.some(row => row.before === row.fixed);
  return {pass: correct && regression && control, correct, regression, control, assertions};
}
function grade(task, answer) { return inspect(task, answer).pass; }
if (require.main === module) {
  try {
    const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
    process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
  } catch { process.exitCode = 2; }
}
module.exports = {grade, inspect};
