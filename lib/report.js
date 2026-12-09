"use strict";
const path = require("node:path");
const fs = require("node:fs");
const { analyze } = require("./analysis");
function report(data) {
  analyze(data);
  const asset = (name) =>
    fs.readFileSync(path.join(__dirname, "..", name), "utf8");
  const slots = {
    "/* STYLE */": () => asset("web/style.css"),
    TRIAL_DATA: () => JSON.stringify(data).replace(/</g, "\\u003c"),
    "/* ANALYSIS */": () => asset("lib/analysis.js"),
    "/* VIEW */": () => asset("web/view.js"),
  };
  return asset("web/layout.html").replace(
    /\/\* STYLE \*\/|TRIAL_DATA|\/\* ANALYSIS \*\/|\/\* VIEW \*\//g,
    (marker) => slots[marker](),
  );
}
module.exports = { report };
