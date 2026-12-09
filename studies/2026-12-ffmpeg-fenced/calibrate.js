"use strict";
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const {grade} = require("./grade");
const {request} = require("./probe");

const streams = JSON.parse(execFileSync("ffprobe", [
  "-v", "error", "-show_streams", "-of", "json", "clip.mkv",
])).streams;
const video = streams.find(s => s.codec_type === "video");
const audio = streams.find(s => s.codec_type === "audio");
assert.deepEqual([video.width, video.height, audio.channels, Number(audio.sample_rate)], [192, 120, 1, 44100]);
for (const [task, correct, distractor] of [
  ["frame-height", "video.height", "video.width"], ["audio-clock", "audio.sample_rate", "audio.channels"],
]) {
  const probe = field => JSON.stringify({tool: request(JSON.stringify({field}))});
  assert.equal(grade(task, probe(correct)), true);
  assert.equal(grade(task, probe(distractor)), false);
  const fenced = body => "```json\n" + JSON.stringify(body) + "\n```";
  const accepted = request(fenced({field: correct}));
  assert.equal(grade(task, JSON.stringify({tool: accepted})), true);
  assert.equal(request(fenced({field: correct, extra: true})).executed, false);
  assert.equal(request("Here it is:\n" + fenced({field: correct})).executed, false);
  assert.equal(grade(task, JSON.stringify({tool: request("96")})), false);
}
console.log("Verified both streams, both target values, both distractors and missing tool evidence.");
