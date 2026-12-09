"use strict";
const {execFileSync} = require("node:child_process");
const path = require("node:path");

const cli = path.join(__dirname, "node_modules/defuddle/dist/cli.js");
function run(args) {
  return execFileSync(process.execPath, [cli, ...args], {
    encoding: "utf8", timeout: 10000, maxBuffer: 100000
  }).trim();
}
function extract(raw) {
  let args;
  try {
    const clean = raw.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, "$1");
    args = JSON.parse(clean);
  } catch { return {executed: false, reason: "Expected a JSON argument array"}; }
  // A candidate may only read the supplied file. No shell, URLs or output paths.
  if (!Array.isArray(args) || args[0] !== "parse" || args[1] !== "article.html")
    return {executed: false, reason: "Expected parse and the fixture filename"};
  const flags = args.slice(2);
  const format = flags.length === 0 || (flags.length === 1 && ["--md", "--json"].includes(flags[0]));
  const property = flags.length === 2 && ["-p", "--property"].includes(flags[0]) &&
    ["title", "description", "domain"].includes(flags[1]);
  if (!format && !property) return {executed: false, reason: "Unsupported extraction options"};
  return {executed: true, stdout: run(args)};
}
module.exports = {extract, run};
