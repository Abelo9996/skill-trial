"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const { request: strict } = require("../2026-12-ffmpeg/probe");
const { request: fenced } = require("../2026-12-ffmpeg-fenced/probe");
const { grade } = require("../2026-12-ffmpeg-fenced/grade");

const source = path.join(__dirname, "../../docs/studies/ffmpeg-fenced/answers.json");
const bytes = fs.readFileSync(source);
const replies = JSON.parse(bytes);
const tasks = ["audio-clock", "frame-height"];
const arms = ["skill", "none", "neutral"];
const rows = [];
for (const task of tasks) {
  for (const repeat of [1, 2]) {
    for (const arm of arms) {
      const matches = replies.filter(row => row.task === task && row.repeat === repeat && row.arm === arm);
      assert.equal(matches.length, 1, "Expected one archived reply for each matched condition");
      const original = matches[0];
      const {raw, tool} = JSON.parse(original.answer);
      const evaluate = request => {
        const output = request(raw);
        return {tool: output, pass: grade(task, JSON.stringify({tool: output}))};
      };
      const result = {task, repeat, arm, raw, strict: evaluate(strict), fenced: evaluate(fenced)};
      assert.deepEqual(result.fenced.tool, tool, "The replay must reproduce the archived tool output");
      assert.equal(result.fenced.pass, original.status === "pass");
      rows.push(result);
    }
  }
}
assert.equal(rows.length, replies.length);
console.log(JSON.stringify({
  source: "answers.json",
  sourceSHA256: crypto.createHash("sha256").update(bytes).digest("hex"),
  scope: "Parser replay of the same recorded requests on one recreated replication clip",
  rows
}, null, 2));
