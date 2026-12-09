"use strict";
const {execFileSync} = require("node:child_process");

function extract(reply) {
  const text = reply.trim();
  const fence = /^\x60\x60\x60(?:json)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i.exec(text);
  let options;
  try {
    options = JSON.parse(fence ? fence[1] : text);
  } catch {
    return {executed: false, reason: "Expected a JSON array of extraction options"};
  }
  if (!Array.isArray(options)) return {executed: false, reason: "Expected an array"};
  const flags = [];
  const seen = new Set();
  for (let i = 0; i < options.length; i++) {
    const option = options[i];
    if (!["-f", "-l", "-layout", "-raw"].includes(option) || seen.has(option))
      return {executed: false, reason: "Unsupported or repeated option"};
    flags.push(option);
    seen.add(option);
    if (option === "-f" || option === "-l") {
      const page = options[++i];
      if (!["1", "2", "3", 1, 2, 3].includes(page))
        return {executed: false, reason: "Expected a page number from 1 to 3"};
      flags.push(String(page));
    }
  }
  if (seen.has("-layout") && seen.has("-raw")) return {executed:false, reason:"Choose one layout mode"};
  try {
    const stdout = execFileSync("pdftotext", [...flags, "ledger.pdf", "-"], {encoding:"utf8", timeout:5000});
    return {executed:true, stdout};
  } catch (error) {
    if (typeof error.status === "number" && error.status !== 0)
      return {executed:true, exit:error.status, stdout:error.stdout || ""};
    throw error;
  }
}
module.exports = {extract};
