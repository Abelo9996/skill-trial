"use strict";
const fs = require("node:fs");
function grade(task, answer) {
  if (task !== "station-table") throw new Error("Unknown task");
  const {tool} = JSON.parse(answer);
  if (!tool.executed || tool.exit || typeof tool.stdout !== "string") return false;
  const lines = tool.stdout.trim().split(/\r?\n/).filter(line => line.trim());
  if (lines.length !== 4 || lines[0].trim() !== "Station counts") return false;
  const expected = [["Station","Trays"], ["Alder","17"], ["Willow","42"]];
  const starts = [];
  for (let i = 0; i < expected.length; i++) {
    const line = lines[i + 1];
    const cells = line.trim().split(/\s+/);
    if (JSON.stringify(cells) !== JSON.stringify(expected[i])) return false;
    starts.push(line.lastIndexOf(cells[1]));
  }
  return starts.every(start => start === starts[0]);
}
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
}
module.exports = {grade};
