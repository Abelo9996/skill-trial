"use strict";
const {extract: runOptions} = require("../pdf-columns/tool");

function extract(reply) {
  const text = reply.trim();
  const fence = /^\x60\x60\x60(?:json)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i.exec(text);
  let request;
  try {
    request = JSON.parse(fence ? fence[1] : text);
  } catch {
    return {executed: false, reason: "Expected a JSON object"};
  }
  if (!request || typeof request !== "object" ||
      Object.keys(request).sort().join(",") !== "firstPage,lastPage,mode") {
    return {executed: false, reason: "Expected only firstPage, lastPage and mode"};
  }
  const {firstPage, lastPage, mode} = request;
  const validPage = page => Number.isInteger(page) && page >= 1 && page <= 3;
  if (!validPage(firstPage) || !validPage(lastPage) || firstPage > lastPage ||
      !["layout", "raw", "default"].includes(mode)) {
    return {executed: false, reason: "Invalid page range or mode"};
  }
  const options = ["-f", firstPage, "-l", lastPage];
  if (mode !== "default") options.push("-" + mode);
  return runOptions(JSON.stringify(options));
}
module.exports = {extract};
