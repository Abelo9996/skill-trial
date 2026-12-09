"use strict";
// Exploratory replay. Leave the originally recorded pass/fail outcome intact.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const artifactGrade = require("../studies/2026-12-popular/grade").grade;
const toolGrade = require("../studies/2026-12-superpowers/grade").grade;
const root = path.resolve(__dirname, "../docs/studies");
const skills = ["brand-guidelines", "json-canvas", "verification-before-completion"];
function unwrapOneFence(text) {
  const match = text.trim().match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
  return match ? match[1] : text;
}
for (const slug of skills) {
  const dir = path.join(root, slug);
  const answers = JSON.parse(fs.readFileSync(path.join(dir, "answers.json")));
  const trial = JSON.parse(fs.readFileSync(path.join(dir, "trial.json")));
  const totals = Object.fromEntries(["skill", "none", "neutral"].map(arm =>
    [arm, { attempts: 0, strictPasses: 0, passesAfterUnwrapping: 0 }]));
  const diagnostics = [];
  for (const row of answers) {
    const isTool = slug === "verification-before-completion";
    const grade = isTool ? toolGrade : artifactGrade;
    const strict = grade(row.task, row.answer);
    const original = trial.runs.find(r=>r.arm===row.arm && r.task===row.task && r.repeat===row.repeat);
    assert.equal(strict ? "pass" : "fail", original.status);
    let input = row.answer;
    let toolRan;
    if (isTool) {
      const record = JSON.parse(row.answer);
      // An action that failed to invoke the tool originally stays unexecuted.
      toolRan = Boolean(record.tool);
      record.final = unwrapOneFence(record.final);
      input = JSON.stringify(record);
    } else {
      input = unwrapOneFence(input);
    }
    const replay = grade(row.task, input);
    const group = totals[row.arm];
    group.attempts++;
    group.strictPasses += Number(strict);
    group.passesAfterUnwrapping += Number(replay);
    if (isTool) group.freshTestRuns = (group.freshTestRuns || 0) + Number(toolRan);
    diagnostics.push({task:row.task, repeat:row.repeat, arm:row.arm, strict, replay, toolRan});
  }
  const result = JSON.stringify({analysis:"Post-hoc diagnostic. One outer JSON Markdown fence removed. Original grades preserved.",totals,diagnostics},null,2)+"\n";
  const file = path.join(dir, "fence-diagnostic.json");
  if (process.argv.includes("--check")) assert.equal(fs.readFileSync(file,"utf8"),result);
  else fs.writeFileSync(file,result);
  console.log(slug,totals);
}
