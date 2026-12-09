"use strict";
const {fields, request: strictRequest} = require("../2026-12-ffmpeg/probe");

function request(raw) {
  // Accept an entire fenced object. Prose, multiple objects and extra keys
  // still face the same one-field validation as the strict interface.
  const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i.exec(raw.trim());
  return strictRequest(fenced ? fenced[1] : raw);
}

module.exports = {fields, request};
