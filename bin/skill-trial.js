#!/usr/bin/env node
"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { runTrial, read } = require("../lib/trial");
const { fromRerun } = require("../lib/rerun");
const { report } = require("../lib/report");
const help = `Skill Trial — compare a coding skill against two controls

  skill-trial demo OUTPUT_DIR
  skill-trial init DIRECTORY LOCAL_MODEL
  skill-trial run PLAN.json OUTPUT_DIR
  skill-trial report TRIAL.json REPORT.html
  skill-trial import-rerun "Trial title" SKILL_DIR NO_SKILL_DIR NEUTRAL_DIR OUTPUT_DIR

Use a fresh output directory for each experiment. Open report.html in any browser.`;
function main(args) {
  const [cmd, ...rest] = args;
  if (!cmd || cmd === "--help" || cmd === "-h") {
    console.log(help);
    return;
  }
  if (cmd === "init" && rest.length === 2) {
    const [dest, model] = rest;
    if (!model.trim())
      throw new Error("Supply the name of an installed local model.");
    fs.mkdirSync(dest);
    fs.cpSync(path.join(__dirname, "../examples/csv"), dest, {
      recursive: true,
    });
    fs.copyFileSync(
      path.join(__dirname, "../adapters/ollama.js"),
      path.join(dest, "ollama.js"),
    );
    const file = path.join(dest, "plan.json"),
      plan = read(file);
    Object.assign(plan, {
      adapter: "ollama.js",
      source: "experiment",
      model,
      timeoutSeconds: 90,
      maxOutputTokens: 1024,
      repeats: 3,
    });
    fs.writeFileSync(file, JSON.stringify(plan, null, 2) + "\n");
    console.log(
      "Edit " +
        path.resolve(file) +
        " then run skill-trial run with a fresh output directory.",
    );
    return;
  }
  if (cmd === "report" && rest.length === 2) {
    const [source, dest] = rest;
    const data = read(source);
    try {
      fs.writeFileSync(dest, report(data), { flag: "wx" });
    } catch (err) {
      if (err.code === "EEXIST") {
        throw new Error("Report destination already exists. Choose a new report path.");
      }
      throw err;
    }
    console.log(path.resolve(dest));
    return;
  }
  const outputIndex = { demo: 0, run: 1, "import-rerun": 4 };
  const output = rest[outputIndex[cmd]];
  for (const filename of ["report.html", "trial.json"]) {
    if (output && fs.existsSync(path.join(output, filename))) {
      throw new Error(filename + " already exists. Choose a fresh output directory.");
    }
  }
  let data, dir;
  if (cmd === "demo" && rest.length === 1) {
    [dir] = rest;
    data = runTrial(
      path.join(__dirname, "../examples/csv/plan.json"),
      dir,
      "scripted",
    );
  } else if (cmd === "run" && rest.length === 2) {
    dir = rest[1];
    data = runTrial(rest[0], dir);
  } else if (cmd === "import-rerun" && rest.length === 5) {
    dir = rest[4];
    data = fromRerun(rest[0], rest.slice(1, 4));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "trial.json"),
      JSON.stringify(data, null, 2) + "\n",
      { flag: "wx" },
    );
  } else throw new Error(help);
  const out = path.join(dir, "report.html");
  fs.writeFileSync(out, report(data), { flag: "wx" });
  console.log(path.resolve(out));
  if (data.runs.length && data.runs.every((r) => r.status === "error")) {
    console.error(
      "All attempts returned an error. Check the local model or adapter and verifier paths, then rerun in a new directory.",
    );
    process.exitCode = 2;
  }
}
try {
  main(process.argv.slice(2));
} catch (err) {
  console.error("Skill Trial: " + err.message);
  process.exitCode = 1;
}
