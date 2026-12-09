const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const input = JSON.parse(fs.readFileSync(0, "utf8"));
if (Object.keys(input).length !== 1 || input.task !== "bibtex-collection") process.exit(2);
const r = spawnSync("python3", ["-I", path.join(__dirname, "grade.py")], {stdio: "inherit"});
process.exitCode = r.status ?? 2;
