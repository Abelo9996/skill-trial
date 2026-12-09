"use strict";
const {test} = require("node:test");
const path = require("node:path");
const {execFileSync} = require("node:child_process");

test("published answers reproduce original grades and the separate formatting diagnostic", () => {
  execFileSync(process.execPath, [path.resolve(__dirname, "../scripts/regrade-popular.js"), "--check"], {stdio:"pipe"});
});

for (const [slug, count] of [["defuddle", 12], ["defuddle-title", 6]]) {
  test(slug + " tool records reproduce each blind verdict", () => {
    const assert = require("node:assert/strict");
    const {grade} = require("../studies/2026-12-defuddle/grade");
    const trial = require("../docs/studies/" + slug + "/trial.json");
    const answers = require("../docs/studies/" + slug + "/answers.json");
    const verdicts = rows => rows.map(r => [r.task, r.arm, r.repeat, r.status].join("/")).sort();
    assert.equal(answers.length, count);
    assert.deepEqual(verdicts(answers.map(r => ({...r, status: grade(r.task, r.answer) ? "pass" : "fail"}))),
      verdicts(trial.runs));
  });
}

test("FFmpeg metadata tool outputs reproduce each published observation", () => {
  const assert = require("node:assert/strict");
  const {grade} = require("../studies/2026-12-ffmpeg/grade");
  const {runs} = require("../docs/studies/ffmpeg-metadata/trial.json");
  const answers = require("../docs/studies/ffmpeg-metadata/answers.json");
  const key = r => [r.task, r.arm, r.repeat, r.status].join("/");
  assert.equal(answers.length, 12);
  assert.deepEqual(answers.map(r => key({...r, status: grade(r.task, r.answer) ? "pass" : "fail"})).sort(), runs.map(key).sort());
});
