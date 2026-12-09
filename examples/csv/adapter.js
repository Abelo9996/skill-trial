"use strict";
// A controlled demonstration adapter. No model is contacted.
const fs = require("node:fs");
const { instructions } = JSON.parse(fs.readFileSync(0, "utf8"));
const input = fs.readFileSync("input.txt", "utf8").replace(/\r?\n$/, "");
function quotedCsv(text) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && char === ",") {
      row.push(field);
      field = "";
    } else if (!quoted && char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  row.push(field);
  rows.push(row);
  return rows;
}
const delimiter = input.includes("\t") ? "\t" : ",";
const output = instructions.includes("quote-aware reader")
  ? quotedCsv(input)
  : input.split("\n").map((line) => line.split(delimiter));
fs.writeFileSync("output.json", JSON.stringify(output));
