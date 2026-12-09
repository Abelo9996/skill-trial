"use strict";
const {execFileSync} = require("node:child_process");
const fields = ["video.width", "video.height", "video.fps", "audio.channels", "audio.sample_rate"];

function request(raw) {
  let body;
  try { body = JSON.parse(raw.trim()); }
  catch { return {executed: false, reason: "Expected a JSON field request"}; }
  if (!body || !fields.includes(body.field) || Object.keys(body).length !== 1)
    return {executed: false, reason: "Unknown field or request shape"};
  // Model text selects one enumerated field. Everything else is a harness constant.
  const stdout = execFileSync("python3", [
    process.env.MEDIA_PROBE, "clip.mkv", "--field", body.field, "--json",
  ], {encoding: "utf8", timeout: 20000});
  return {executed: true, field: body.field, stdout};
}
module.exports = {fields, request};
