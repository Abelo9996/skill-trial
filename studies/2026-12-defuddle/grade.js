"use strict";
const fs = require("node:fs");
function grade(task, answer) {
  const {tool} = JSON.parse(answer);
  if (!tool?.executed || typeof tool.stdout !== "string") return false;
  if (task === "page-title") return tool.stdout.trim() === "Marsh lantern field notes";
  if (task !== "clean-article") throw new Error("Unknown task");
  const text = tool.stdout;
  return /^## Evening count\s*$/m.test(text) &&
    text.includes("three lanterns beside the north bridge") &&
    text.includes("The blue lantern remained lit until midnight.") &&
    !/Subscribe for updates|Join our mailing list|<\/?(?:p|h2|article)\b/i.test(text);
}
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
}
module.exports = {grade};
