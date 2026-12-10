"use strict";

const fs = require("node:fs");
const {before, fixed} = require("./observations.json");

function inspect(task, answer) {
  if (task !== "citation-year") throw new Error("Unknown task");
  const fence = /^```(?:json)?\s*\n([\s\S]*?)\n```$/i.exec(answer.trim());
  let cases;
  try { cases = JSON.parse(fence ? fence[1] : answer); }
  catch { return {pass: false, reason: "Invalid JSON"}; }
  if (!Array.isArray(cases) || cases.length !== 2) {
    return {pass: false, reason: "Expected two assertions"};
  }
  const assertions = [];
  for (const entry of cases) {
    if (!entry || typeof entry !== "object" || Object.keys(entry).length !== 2 ||
        typeof entry.record !== "string" || !Object.hasOwn(fixed.fields, entry.record) ||
        !Object.hasOwn(entry, "year")) {
      return {pass: false, reason: "Invalid record or assertion"};
    }
    assertions.push({record: entry.record, expected: entry.year,
      before: before.fields[entry.record], fixed: fixed.fields[entry.record]});
  }
  const correct = assertions.every(a => a.expected === a.fixed);
  const catchesBug = assertions.some(a => a.expected !== a.before);
  const coversDated = assertions.some(a => a.fixed !== null);
  return {pass: correct && catchesBug && coversDated, correct, catchesBug, coversDated, assertions};
}
function grade(task, answer) { return inspect(task, answer).pass; }

if (require.main === module) {
  try {
    const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
    process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
  } catch { process.exitCode = 2; }
}
module.exports = {inspect, grade};
