"use strict";
const {run} = require("../2026-12-defuddle/tool");

function extract(raw) {
  let args;
  try {
    args = JSON.parse(raw.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, "$1"));
  } catch {
    return {executed: false, reason: "Expected a JSON argument array"};
  }
  if (!Array.isArray(args) || args[0] !== "parse" ||
      (args[1] !== "article.html" && args.at(-1) !== "article.html"))
    return {executed: false, reason: "Expected parse and one local article.html"};
  const flags = args[1] === "article.html" ? args.slice(2) : args.slice(1, -1);
  const format = flags.length === 0 || (flags.length === 1 && ["--md", "--json"].includes(flags[0]));
  const property = flags.length === 2 && ["-p", "--property"].includes(flags[0]) &&
    ["title", "description", "domain"].includes(flags[1]);
  if (!format && !property) return {executed: false, reason: "Unsupported extraction options"};
  return {executed: true, stdout: run(args)};
}
module.exports = {extract, run};
