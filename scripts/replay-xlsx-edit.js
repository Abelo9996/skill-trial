"use strict";
// Offline replay of the six archived replies. Only the destination field name changes.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {execFileSync, spawnSync} = require("node:child_process");
const {createHash} = require("node:crypto");
const {request} = require("../studies/xlsx-rich-text/request");
const study = path.join(__dirname, "../studies/xlsx-rich-text");
const answers = require("../docs/studies/xlsx-rich-text/answers.json");
const out = process.argv[2];
if (!out) throw new Error("Usage: node scripts/replay-xlsx-edit.js OUTPUT_DIRECTORY");
fs.mkdirSync(out, {recursive:true});
const rows = [];
function withAlias(answer) {
  // Substitute only a top-level key after parsing. Keep the original validator for all other fields.
  let obj;
  try {
    const text = answer.trim();
    const fence = /^\x60{3}(?:json)?\s*\n([\s\S]*?)\n\x60{3}$/i.exec(text);
    obj = JSON.parse(fence ? fence[1] : text);
  } catch { return null; }
  if (!obj || Array.isArray(obj) || typeof obj !== "object") return null;
  if (Object.hasOwn(obj, "destination") && !Object.hasOwn(obj, "value")) {
    obj.value = obj.destination;
    delete obj.destination;
  }
  return request(JSON.stringify(obj));
}
for (const row of answers) {
  const item = {arm:row.arm, repeat:row.repeat};
  for (const [mode, args] of [["original",request(row.answer)],["alias",withAlias(row.answer)]]) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "packing-replay-"));
    try {
      fs.writeFileSync(path.join(cwd,"answer.txt"),row.answer);
      if (args) execFileSync("python3",[path.join(study,"workbook.py"),"edit"],{cwd,input:JSON.stringify(args)});
      const run = spawnSync(process.execPath,[path.join(study,"grade.js")],{cwd,input:JSON.stringify({task:row.task}),
        env:{...process.env,SKILL_TRIAL_RESPONSES:path.join(cwd,"responses.jsonl")}});
      if (run.status !== 0 && run.status !== 1) throw new Error(String(run.stderr));
      const id = createHash("sha256").update(row.answer).digest("hex");
      const evidence = JSON.parse(fs.readFileSync(path.join(cwd,"workbooks",id+".json")));
      const workbook = args ? mode+"-"+row.arm+"-"+row.repeat+".xlsx" : null;
      if (workbook) fs.copyFileSync(path.join(cwd,"edited.xlsx"),path.join(out,workbook));
      item[mode] = {status:run.status === 0 ? "pass":"fail",workbook,...evidence};
    } finally {fs.rmSync(cwd,{recursive:true,force:true});}
  }
  if (item.original.status !== row.status) throw new Error("Original grade differs");
  rows.push(item);
}
fs.writeFileSync(path.join(out,"inspections.json"),JSON.stringify(rows,null,2)+"\n");
